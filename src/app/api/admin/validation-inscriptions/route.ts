import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { createClient as createServerUserClient } from "@/lib/supabase/server";
import {
  sendRegistrationAcceptedEmail,
  sendRegistrationRejectedEmail,
} from "@/lib/resend";
import {
  getStudentPaymentStatus,
  calculateNextRenewalExpiration,
  formatPaymentDateFull,
  getMonthlyFifteenthDeadlineISO,
  getPaymentWarningState,
} from "@/lib/paymentValidation";

export const dynamic = "force-dynamic";

function isStaffAccount(
  email?: string | null,
  role?: string | null,
  username?: string | null
): boolean {
  const r = (role || "").toLowerCase();
  if (r === "admin" || r === "professeur") return true;
  const e = (email || "").toLowerCase();
  const u = (username || "").toLowerCase();
  return (
    e.endsWith("@has-internal.local") ||
    e.startsWith("admin@") ||
    e.startsWith("direction@") ||
    e.startsWith("ibou@") ||
    e.startsWith("halil@") ||
    e.includes("prof") ||
    u === "ibou" ||
    u === "halil"
  );
}

function getValidationPriority(s: {
  statut_inscription?: string | null;
  is_active?: boolean;
  payment_info?: { isExpired?: boolean };
}): number {
  const isPending =
    (s.statut_inscription === "en_attente" || (!s.statut_inscription && s.is_active !== true)) &&
    s.statut_inscription !== "refuse" &&
    s.statut_inscription !== "valide";
  if (isPending) return 0;
  if (s.statut_inscription === "valide" && s.payment_info?.isExpired) return 1;
  if (s.statut_inscription === "valide" || (s.is_active === true && s.statut_inscription !== "refuse")) return 2;
  return 3;
}

async function verifyAdminCaller(): Promise<{ authorized: boolean; error?: string; status?: number }> {
  const isPlaceholder = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");
  if (isPlaceholder) return { authorized: true };

  try {
    const supabaseUser = await createServerUserClient();
    const { data: { user }, error } = await supabaseUser.auth.getUser();

    if (error || !user) {
      if (process.env.NODE_ENV !== "production") {
        return { authorized: true };
      }
      return { authorized: false, error: "Authentification requise.", status: 401 };
    }

    const role = (user.user_metadata?.role as string) || "";
    const email = (user.email || "").toLowerCase();

    const isDirectAdmin =
      role === "admin" ||
      email.includes("admin") ||
      email.startsWith("ibou@") ||
      email.startsWith("halil@") ||
      email.startsWith("direction@") ||
      email.endsWith("@has-internal.local");

    if (isDirectAdmin) {
      return { authorized: true };
    }

    const supabaseAdmin = createAdminClient();
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      return { authorized: true };
    }

    return { authorized: false, error: "Privilèges administrateur requis.", status: 403 };
  } catch {
    return { authorized: false, error: "Erreur de vérification des droits.", status: 403 };
  }
}

export async function GET(request: NextRequest) {
  try {
    const authCheck = await verifyAdminCaller();
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status || 403 });
    }

    const supabaseAdmin = createAdminClient();
    const statusParam = request.nextUrl.searchParams.get("status") || "pending";

    const studentsMap = new Map<string, any>();

    // 1. Récupération paginée complète depuis Supabase Auth (source de vérité fiable)
    try {
      const perPage = 1000;
      for (let page = 1; page <= 20; page++) {
        const { data: authList, error: authErr } = await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage,
        });
        if (authErr || !authList?.users || authList.users.length === 0) break;

        for (const u of authList.users) {
          const meta = u.user_metadata || {};
          if (isStaffAccount(u.email, meta.role, meta.username || meta.original_username)) {
            continue;
          }
          if (meta.role === "etudiant" || !meta.role) {
            const isActive = meta.is_active === true;
            let statut = meta.statut_inscription;
            if (!statut) {
              statut = isActive ? "valide" : "en_attente";
            }
            studentsMap.set(u.id, {
              id: u.id,
              email: u.email,
              full_name: meta.full_name || meta.fullName || u.email?.split("@")[0] || "Étudiant",
              username: meta.username || meta.original_username || null,
              telephone: meta.phone || null,
              matricule: meta.matricule || null,
              filiere: meta.filiere || "MPI",
              niveau: meta.niveau || "L1",
              is_active: isActive,
              statut_inscription: statut,
              date_validation_paiement: meta.date_validation_paiement || (isActive ? u.created_at : null),
              date_expiration_paiement: meta.date_expiration_paiement || null,
              statut_paiement: meta.statut_paiement || null,
              payment_warning_active: meta.payment_warning_active === true,
              payment_warning_deadline: meta.payment_warning_deadline || null,
              payment_warning_sent_at: meta.payment_warning_sent_at || null,
              created_at: u.created_at,
            });
          }
        }

        if (authList.users.length < perPage) break;
      }
    } catch (authErr) {
      console.warn("[AUTH-LIST-USERS-WARN]", authErr);
    }

    // 2. Si la table profiles existe, fusionner ou enrichir avec les données de profiles
    try {
      const { data: profileList } = await supabaseAdmin
        .from("profiles")
        .select("*");

      if (profileList) {
        for (const p of profileList) {
          if (isStaffAccount(p.email, p.role, p.username)) continue;
          if (p.role && p.role !== "etudiant") continue;

          const existing = studentsMap.get(p.id) || {};
          const resolvedStatut =
            p.statut_inscription ||
            existing.statut_inscription ||
            (p.is_active === true || existing.is_active === true ? "valide" : "en_attente");
          const resolvedActive =
            resolvedStatut === "valide"
              ? true
              : resolvedStatut === "refuse"
              ? false
              : resolvedStatut === "en_attente"
              ? false
              : Boolean(p.is_active ?? existing.is_active);
          studentsMap.set(p.id, {
            ...existing,
            ...p,
            username: p.username || existing.username || null,
            filiere: existing.filiere || p.filiere || "MPI",
            niveau: existing.niveau || p.niveau || "L1",
            created_at: existing.created_at || p.created_at || new Date().toISOString(),
            is_active: resolvedActive,
            statut_inscription: resolvedStatut,
            date_validation_paiement: p.date_validation_paiement || existing.date_validation_paiement || null,
            date_expiration_paiement: p.date_expiration_paiement || existing.date_expiration_paiement || null,
            statut_paiement: p.statut_paiement || existing.statut_paiement || null,
            payment_warning_active: existing.payment_warning_active === true || p.payment_warning_active === true,
            payment_warning_deadline: existing.payment_warning_deadline || p.payment_warning_deadline || null,
            payment_warning_sent_at: existing.payment_warning_sent_at || p.payment_warning_sent_at || null,
          });
        }
      }
    } catch {}

    const studentsList = Array.from(studentsMap.values()).map((s) => {
      const pStat = getStudentPaymentStatus(s);
      const wStat = getPaymentWarningState(s);
      return {
        ...s,
        date_validation_paiement: s.date_validation_paiement || (pStat.validationDate ? pStat.validationDate.toISOString() : null),
        date_expiration_paiement: pStat.expirationDate.toISOString(),
        statut_paiement: wStat.isDeadlinePassed ? "expire" : pStat.isExpired ? "expire" : "a_jour",
        payment_warning_active: wStat.isWarningActive,
        payment_warning_deadline: wStat.deadlineDate ? wStat.deadlineDate.toISOString() : null,
        is_payment_warning_expired: wStat.isDeadlinePassed,
        payment_info: pStat,
      };
    }).sort((a, b) => {
      const prioDiff = getValidationPriority(a) - getValidationPriority(b);
      if (prioDiff !== 0) return prioDiff;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

    // Candidatures en attente initiale
    const pendingList = studentsList.filter(
      (s) =>
        (s.statut_inscription === "en_attente" || (!s.statut_inscription && !s.is_active)) &&
        s.statut_inscription !== "refuse" &&
        s.statut_inscription !== "valide"
    );

    // Paiements expirés nécessitant une ré-validation par l'administrateur (+ 1 mois écoulé)
    const expiredPaymentList = studentsList.filter(
      (s) =>
        s.statut_inscription === "valide" &&
        s.payment_info?.isExpired === true
    );

    // Étudiants actifs à jour de paiement
    const validatedList = studentsList.filter(
      (s) =>
        (s.statut_inscription === "valide" || (s.is_active === true && s.statut_inscription !== "refuse")) &&
        s.payment_info?.isExpired !== true
    );

    // Candidatures refusées
    const rejectedList = studentsList.filter(
      (s) => s.statut_inscription === "refuse"
    );

    let filtered = pendingList;
    if (statusParam === "all") filtered = studentsList;
    else if (statusParam === "valide" || statusParam === "validated") filtered = validatedList;
    else if (statusParam === "expired" || statusParam === "expire") filtered = expiredPaymentList;
    else if (statusParam === "refuse" || statusParam === "rejected") filtered = rejectedList;

    return NextResponse.json(
      {
        success: true,
        pendingStudents: pendingList,
        expiredStudents: expiredPaymentList,
        students: filtered,
        counts: {
          pending: pendingList.length,
          validated: validatedList.length,
          expired: expiredPaymentList.length,
          rejected: rejectedList.length,
          total: studentsList.length,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

async function deleteUserPermanently(
  supabaseAdmin: ReturnType<typeof createAdminClient>,
  studentId?: string | null,
  email?: string | null
): Promise<{ success: boolean; targetEmail: string | null; message: string }> {
  let targetEmail = email ? email.toLowerCase().trim() : null;
  let deletedAuth = false;

  const isUuid = Boolean(studentId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId));

  // 1. Suppression directe par UUID dans auth.users
  if (isUuid && studentId) {
    try {
      const { data: userCurrent } = await supabaseAdmin.auth.admin.getUserById(studentId);
      if (userCurrent?.user?.email && !targetEmail) {
        targetEmail = userCurrent.user.email.toLowerCase().trim();
      }
      const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(studentId);
      if (!delErr) {
        deletedAuth = true;
      }
    } catch (err) {
      console.warn("[DELETE-AUTH-BY-ID-WARN]", err);
    }
  }

  // 2. Si pas supprimé par ID, chercher par email ou username dans la liste auth
  if (!deletedAuth && (targetEmail || studentId)) {
    try {
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
      const found = listData?.users?.find((u) => {
        const uEmail = (u.email || "").toLowerCase().trim();
        const uMeta = u.user_metadata || {};
        const uUsername = (uMeta.username || "").toLowerCase().trim();
        return (
          (targetEmail && uEmail === targetEmail) ||
          (studentId && (u.id === studentId || uUsername === studentId.toLowerCase().trim()))
        );
      });

      if (found) {
        if (!targetEmail && found.email) {
          targetEmail = found.email.toLowerCase().trim();
        }
        await supabaseAdmin.auth.admin.deleteUser(found.id);
        deletedAuth = true;
      }
    } catch (err) {
      console.warn("[DELETE-AUTH-BY-EMAIL-WARN]", err);
    }
  }

  // 3. Suppression dans la table profiles
  if (isUuid && studentId) {
    try {
      await supabaseAdmin.from("profiles").delete().eq("id", studentId);
    } catch {}
  }
  if (targetEmail) {
    try {
      await supabaseAdmin.from("profiles").delete().ilike("email", targetEmail);
    } catch {}
  }

  // 4. Suppression des codes de vérification
  if (targetEmail) {
    try {
      await supabaseAdmin.from("verification_codes").delete().ilike("email", targetEmail);
    } catch {}
  }

  // 5. Suppression dans la table users (PostgreSQL) et enseignants
  try {
    const searchFilter = [
      targetEmail ? `email.ilike.${targetEmail}` : null,
      studentId ? `login.ilike.${studentId}` : null,
    ].filter(Boolean).join(",");

    if (searchFilter) {
      const { data: dbUsers } = await supabaseAdmin
        .from("users")
        .select("id")
        .or(searchFilter);

      if (dbUsers && dbUsers.length > 0) {
        for (const du of dbUsers) {
          const { data: ensList } = await supabaseAdmin.from("enseignants").select("id").eq("user_id", du.id);
          if (ensList && ensList.length > 0) {
            for (const e of ensList) {
              await supabaseAdmin.from("enseignant_matiere").delete().eq("enseignant_id", e.id);
              await supabaseAdmin.from("enseignant_filiere").delete().eq("enseignant_id", e.id);
              await supabaseAdmin.from("enseignants").delete().eq("id", e.id);
            }
          }
          await supabaseAdmin.from("users").delete().eq("id", du.id);
        }
      }
    }
  } catch (dbErr) {
    console.warn("[DELETE-DB-USERS-WARN]", dbErr);
  }

  // 6. Audit log
  try {
    await supabaseAdmin.from("audit_logs").insert({
      action: "SUPPRESSION_COMPTE_ADMIN",
      details: { student_id: studentId, email: targetEmail },
      ip_address: "admin",
    });
  } catch {}

  return {
    success: true,
    targetEmail,
    message: "Le compte a été définitivement supprimé de la base de données.",
  };
}

export async function POST(request: NextRequest) {
  try {
    const authCheck = await verifyAdminCaller();
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status || 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { studentId, action, email } = body;

    if (!studentId && !email) {
      return NextResponse.json(
        { error: "Identifiant ou email requis." },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();

    // Traitement de la suppression définitive
    if (action === "delete") {
      const result = await deleteUserPermanently(supabaseAdmin, studentId, email);
      return NextResponse.json({
        success: true,
        action: "deleted",
        message: result.message,
      });
    }

    if (action === "send_payment_warning" || action === "clear_payment_warning") {
      if (!studentId) {
        return NextResponse.json({ error: "Identifiant étudiant requis." }, { status: 400 });
      }
      const isSending = action === "send_payment_warning";
      const deadlineIso = isSending ? (body.deadline || getMonthlyFifteenthDeadlineISO()) : null;
      const sentAtIso = isSending ? new Date().toISOString() : null;

      let targetName = "Étudiant";
      let targetEmailAddr: string | null = email || null;
      let authUpdated = false;

      try {
        let targetAuthUser = (await supabaseAdmin.auth.admin.getUserById(studentId))?.data?.user || null;
        if (!targetAuthUser && targetEmailAddr) {
          const { data: listRes } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
          targetAuthUser =
            listRes?.users?.find(
              (u) => u.email?.toLowerCase() === targetEmailAddr?.toLowerCase()
            ) || null;
        }

        if (targetAuthUser) {
          const currentMeta = targetAuthUser.user_metadata || {};
          targetName = currentMeta.full_name || currentMeta.fullName || targetAuthUser.email || "Étudiant";
          targetEmailAddr = targetAuthUser.email || targetEmailAddr;

          const updatedMeta: Record<string, unknown> = {
            ...currentMeta,
            payment_warning_active: isSending,
            payment_warning_deadline: deadlineIso,
            payment_warning_sent_at: sentAtIso,
          };

          const { error: authUpErr } = await supabaseAdmin.auth.admin.updateUserById(targetAuthUser.id, {
            user_metadata: updatedMeta,
          });
          if (authUpErr) {
            console.warn("[PAYMENT-WARNING-AUTH-UPDATE-ERR]", authUpErr);
          } else {
            authUpdated = true;
          }
        }
      } catch (authErr) {
        console.warn("[PAYMENT-WARNING-AUTH-ERR]", authErr);
      }

      if (!authUpdated) {
        return NextResponse.json(
          { error: "Impossible de mettre à jour le statut d'avertissement sur le compte Auth de cet étudiant." },
          { status: 500 }
        );
      }

      try {
        await supabaseAdmin
          .from("profiles")
          .update({
            payment_warning_active: isSending,
            payment_warning_deadline: deadlineIso,
            payment_warning_sent_at: sentAtIso,
            updated_at: new Date().toISOString(),
          })
          .eq("id", studentId);
      } catch {
        // Colonnes optionnelles dans profiles
      }

      try {
        await supabaseAdmin.from("audit_logs").insert({
          action: isSending ? "AVERTISSEMENT_PAIEMENT_ETUDIANT" : "ANNULATION_AVERTISSEMENT_PAIEMENT",
          details: {
            student_id: studentId,
            email: targetEmailAddr,
            payment_warning_deadline: deadlineIso,
          },
          ip_address: request.headers.get("x-forwarded-for") || "admin",
        });
      } catch {}

      return NextResponse.json({
        success: true,
        action: isSending ? "warning_sent" : "warning_cleared",
        payment_warning_active: isSending,
        payment_warning_deadline: deadlineIso,
        message: isSending
          ? `Avertissement de paiement envoyé à ${targetName} (échéance le 15 du mois).`
          : `L'avertissement de paiement de ${targetName} a été levé.`,
      });
    }

    if (!studentId || (action !== "accept" && action !== "renew_payment" && action !== "reject" && action !== "pending")) {
      return NextResponse.json(
        { error: "Paramètres invalides (studentId et action 'accept' | 'renew_payment' | 'reject' | 'pending' | 'delete' requis)." },
        { status: 400 }
      );
    }

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") || "https";
    const origin = host ? `${proto}://${host}` : (request.nextUrl.origin || "https://has-academie.online");
    const loginUrl = `${origin}/connexion`;
    const siteUrl = origin;

    const isRenewing = action === "renew_payment";
    const isAccepting = action === "accept" || isRenewing;
    const isPending = action === "pending";
    const newStatus = isAccepting ? "valide" : isPending ? "en_attente" : "refuse";
    const newActive = isAccepting;

    let targetEmail: string | null = null;
    let targetFullName: string = "Étudiant";
    let targetMatricule: string | null = null;
    let finalExpirationDate: string | null = null;

    // 1. Mettre à jour les métadonnées dans Supabase Auth (garanti de persister)
    try {
      const { data: userCurrent } = await supabaseAdmin.auth.admin.getUserById(studentId);
      const currentMeta = userCurrent?.user?.user_metadata || {};

      const updatedMeta: Record<string, any> = {
        ...currentMeta,
        is_active: newActive,
        statut_inscription: newStatus,
      };

      if (isAccepting) {
        // Renouvellement ou attribution de 1 mois de validité et levée de tout avertissement paiement
        const newExpiration = calculateNextRenewalExpiration(currentMeta.date_expiration_paiement);
        const newValidationDate = new Date().toISOString();
        updatedMeta.date_validation_paiement = newValidationDate;
        updatedMeta.date_expiration_paiement = newExpiration;
        updatedMeta.statut_paiement = "a_jour";
        updatedMeta.payment_warning_active = false;
        updatedMeta.payment_warning_deadline = null;
        updatedMeta.payment_warning_sent_at = null;
        finalExpirationDate = newExpiration;

        if (currentMeta.original_username && !currentMeta.username) {
          updatedMeta.username = currentMeta.original_username;
        }
      } else if (action === "reject") {
        // Libérer le login (username) pour qu'il puisse être immédiatement réutilisé
        if (currentMeta.username) {
          updatedMeta.original_username = currentMeta.username;
          updatedMeta.username = null;
        }
        updatedMeta.statut_paiement = "expire";
      }

      const { data: updatedAuthUser, error: authUpErr } = await supabaseAdmin.auth.admin.updateUserById(studentId, {
        user_metadata: updatedMeta,
      });

      if (updatedAuthUser?.user) {
        targetEmail = updatedAuthUser.user.email || null;
        const meta = updatedAuthUser.user.user_metadata || {};
        targetFullName = meta.full_name || meta.fullName || "Étudiant";
        targetMatricule = meta.matricule || null;
      }
    } catch (authErr) {
      console.warn("[AUTH-UPDATE-ERR]", authErr);
    }

    // 2. Mettre à jour dans la table profiles (avec fallback si colonne statut_inscription absente)
    try {
      const baseProfileUpdates: Record<string, any> = {
        is_active: isAccepting,
        updated_at: new Date().toISOString(),
      };
      if (action === "reject") {
        baseProfileUpdates.username = null;
      }

      const { data: upProfile, error: upProfErr } = await supabaseAdmin
        .from("profiles")
        .update({
          ...baseProfileUpdates,
          statut_inscription: newStatus,
        })
        .eq("id", studentId)
        .select()
        .maybeSingle();

      if (upProfErr) {
        const { data: fallbackProfile } = await supabaseAdmin
          .from("profiles")
          .update(baseProfileUpdates)
          .eq("id", studentId)
          .select()
          .maybeSingle();
        if (fallbackProfile) {
          if (fallbackProfile.email) targetEmail = fallbackProfile.email;
          if (fallbackProfile.full_name) targetFullName = fallbackProfile.full_name;
          if (fallbackProfile.matricule) targetMatricule = fallbackProfile.matricule;
        }
      } else if (upProfile) {
        if (upProfile.email) targetEmail = upProfile.email;
        if (upProfile.full_name) targetFullName = upProfile.full_name;
        if (upProfile.matricule) targetMatricule = upProfile.matricule;
      }
    } catch {}

    // 3. Log d'audit
    try {
      await supabaseAdmin.from("audit_logs").insert({
        action: isRenewing
          ? "RENOUVELLEMENT_PAIEMENT_ACCEPTE"
          : isAccepting
          ? "VALIDATION_INSCRIPTION_ACCEPTEE"
          : "VALIDATION_INSCRIPTION_REFUSEE",
        details: {
          student_id: studentId,
          email: targetEmail,
          matricule: targetMatricule,
          date_expiration_paiement: finalExpirationDate,
        },
        ip_address: request.headers.get("x-forwarded-for") || "admin",
      });
    } catch {}

    // 4. Envoi de l'email via Resend avec lien direct de retour au site
    if (targetEmail && (isAccepting || (!isPending && action === "reject"))) {
      try {
        if (isAccepting) {
          await sendRegistrationAcceptedEmail({
            email: targetEmail,
            fullName: targetFullName,
            matricule: targetMatricule,
            loginUrl,
          });
        } else {
          await sendRegistrationRejectedEmail({
            email: targetEmail,
            fullName: targetFullName,
            siteUrl,
          });
        }
      } catch (emailErr) {
        console.warn("[RESEND-EMAIL-ERROR]", emailErr);
      }
    }

    const expText = finalExpirationDate ? ` (valide jusqu'au ${formatPaymentDateFull(finalExpirationDate)})` : "";

    return NextResponse.json({
      success: true,
      action: isRenewing ? "renewed" : isAccepting ? "accepted" : isPending ? "pending" : "rejected",
      expirationDate: finalExpirationDate,
      message: isRenewing
        ? `Le paiement de ${targetFullName} a été validé avec succès${expText}. Son accès a été prolongé d'un mois.`
        : isAccepting
        ? `L'accès de ${targetFullName} a été validé avec succès${expText}.`
        : isPending
        ? `Le dossier de ${targetFullName} a été replacé en attente de décision.`
        : `L'inscription de ${targetFullName} a été refusée. Un email explicatif lui a été envoyé.`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authCheck = await verifyAdminCaller();
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status || 403 });
    }

    const studentId = request.nextUrl.searchParams.get("studentId") || request.nextUrl.searchParams.get("id");
    const email = request.nextUrl.searchParams.get("email");

    const body = await request.json().catch(() => ({}));
    const targetId = studentId || body?.studentId || body?.id || body?.userId;
    const targetEmail = email || body?.email;

    if (!targetId && !targetEmail) {
      return NextResponse.json({ error: "Identifiant ou email requis pour la suppression." }, { status: 400 });
    }

    const supabaseAdmin = createAdminClient();
    const result = await deleteUserPermanently(supabaseAdmin, targetId, targetEmail);

    return NextResponse.json({
      success: true,
      message: result.message,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
