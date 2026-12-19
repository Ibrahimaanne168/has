import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { loadServerSeances, PROTECTED_MEET_MARKER } from "@/lib/serverSeances";
import { getPaymentWarningState, getStudentPaymentStatus } from "@/lib/paymentValidation";

export const dynamic = "force-dynamic";

function normalizeNiveau(raw?: string | null): "NB" | "L2" | "L1" {
  const up = (raw || "").toUpperCase();
  if (up.includes("NB")) return "NB";
  if (up.includes("L2") || up === "2") return "L2";
  return "L1";
}

function redirectBackWithError(request: NextRequest, message: string, targetPath = "/etudiant/edt") {
  const url = new URL(targetPath, request.url);
  url.searchParams.set("meetError", message);
  return NextResponse.redirect(url);
}

/**
 * GET:
 * - ?mode=logs&seanceId=... : Journal des élèves ayant cliqué "Rejoindre" sur HAS (admin/professeur uniquement).
 * - ?id=... : Contrôle d'accès strict + journalisation avant redirection vers la salle Google Meet.
 */
export async function GET(request: NextRequest) {
  try {
    const mode = request.nextUrl.searchParams.get("mode");
    const format = request.nextUrl.searchParams.get("format");
    const isTrackOnly = format === "track";
    const seanceIdParam = request.nextUrl.searchParams.get("seanceId") || request.nextUrl.searchParams.get("id");

    const supabaseUser = await createServerUserClient();
    const {
      data: { user },
      error: authErr,
    } = await supabaseUser.auth.getUser();

    const isPlaceholder = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

    // Mode consultation des logs d'accès (professeur / admin)
    if (mode === "logs") {
      if (!isPlaceholder && (authErr || !user)) {
        return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
      }

      const meta = user?.user_metadata || {};
      const email = (user?.email || "").toLowerCase();
      let isStaff =
        Boolean(isPlaceholder) ||
        meta.role === "admin" ||
        meta.role === "professeur" ||
        email.includes("admin") ||
        email.startsWith("halil@") ||
        email.startsWith("ibou@") ||
        email.startsWith("direction@") ||
        email.endsWith("@has-internal.local");

      const supabaseAdmin = createAdminClient();
      if (!isStaff && user) {
        try {
          const { data: profRow } = await supabaseAdmin
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .maybeSingle();
          if (profRow?.role === "admin" || profRow?.role === "professeur") {
            isStaff = true;
          }
        } catch {}
      }

      if (!isStaff) {
        return NextResponse.json({ error: "Accès réservé aux enseignants et administrateurs." }, { status: 403 });
      }

      try {
        const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const { data: logsData } = await supabaseAdmin
          .from("audit_logs")
          .select("id, user_id, details, created_at")
          .eq("action", "ACCES_COURS_MEET")
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(200);

        const filteredLogs = (logsData || [])
          .filter((row) => {
            if (!seanceIdParam) return true;
            const d = (row.details || {}) as Record<string, unknown>;
            return d.seance_id === seanceIdParam;
          })
          .map((row) => {
            const d = (row.details || {}) as Record<string, unknown>;
            return {
              id: row.id,
              user_id: row.user_id,
              student_name: String(d.student_name || "Étudiant"),
              matricule: String(d.matricule || ""),
              email: String(d.email || ""),
              niveau: String(d.niveau || ""),
              filiere: String(d.filiere || ""),
              accessed_at: row.created_at,
            };
          });

        return NextResponse.json(
          { success: true, logs: filteredLogs },
          { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      } catch {
        return NextResponse.json({ success: true, logs: [] });
      }
    }

    // Mode redirection sécurisée vers la salle Google Meet
    if (!seanceIdParam) {
      return redirectBackWithError(request, "Séance introuvable.");
    }

    if (!user || authErr) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("error", "Veuillez vous connecter avec votre compte étudiant HAS pour accéder au cours.");
      return NextResponse.redirect(loginUrl);
    }

    const meta = user.user_metadata || {};
    const email = (user.email || "").toLowerCase();
    const supabaseAdmin = createAdminClient();

    let dbProfile: Record<string, unknown> | null = null;
    try {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (data) dbProfile = data as Record<string, unknown>;
    } catch {}

    const rawRole = ((dbProfile?.role as string) || (meta.role as string) || "").toLowerCase();
    const isAdmin =
      rawRole === "admin" ||
      email.startsWith("ibou@") ||
      email.startsWith("halil@") ||
      email.startsWith("direction@") ||
      email.includes("admin") ||
      email.endsWith("@has-internal.local");
    const isProf = rawRole === "professeur";

    const { seances } = await loadServerSeances();
    const seance = seances.find((s) => s.id === seanceIdParam);

    if (!seance || !seance.meet_url || seance.meet_url === PROTECTED_MEET_MARKER) {
      if (isTrackOnly) {
        return NextResponse.json({ success: false, error: "Lien Meet indisponible." }, { status: 404 });
      }
      return redirectBackWithError(
        request,
        "Le lien Google Meet pour cette séance n'est pas encore disponible.",
        isProf ? "/professeur/edt" : isAdmin ? "/admin/edt" : "/etudiant/edt"
      );
    }

    // Les enseignants et administrateurs peuvent rejoindre sans restriction d'horaire ni de cohorte
    if (!isAdmin && !isProf) {
      const warningState = getPaymentWarningState({
        payment_warning_active: Boolean(
          meta.payment_warning_active === true || dbProfile?.payment_warning_active === true
        ),
        payment_warning_deadline:
          (meta.payment_warning_deadline as string | null) ||
          (dbProfile?.payment_warning_deadline as string | null) ||
          null,
      });

      if (warningState.isDeadlinePassed) {
        return redirectBackWithError(request, warningState.blockedMessage);
      }

      const isWarnedWithinDeadline = warningState.isWarningActive && !warningState.isDeadlinePassed;
      const metaStatut = (meta.statut_inscription as string) || "";
      const dbStatut = (dbProfile?.statut_inscription as string) || "";
      const isRejected = metaStatut === "refuse" || dbStatut === "refuse";
      const isExplicitlyValidated = metaStatut === "valide" || dbStatut === "valide";
      const isActive =
        !isRejected &&
        (isExplicitlyValidated || meta.is_active === true || dbProfile?.is_active === true);

      if (isRejected) {
        return redirectBackWithError(
          request,
          "Votre demande d'inscription a été refusée par l'administration."
        );
      }

      if (!isWarnedWithinDeadline && !isActive) {
        return redirectBackWithError(
          request,
          "Votre compte étudiant doit être actif et validé par l'administration pour rejoindre ce cours."
        );
      }

      if (!warningState.isWarningActive) {
        const paymentCheck = getStudentPaymentStatus({
          created_at: user.created_at,
          is_active: isActive,
          statut_inscription: isExplicitlyValidated ? "valide" : metaStatut || dbStatut,
          date_validation_paiement:
            (meta.date_validation_paiement as string | null) ||
            (dbProfile?.date_validation_paiement as string | null) ||
            null,
          date_expiration_paiement:
            (meta.date_expiration_paiement as string | null) ||
            (dbProfile?.date_expiration_paiement as string | null) ||
            null,
        });
        if (paymentCheck.isExpired) {
          return redirectBackWithError(
            request,
            `Votre accès a expiré le ${paymentCheck.formattedExpirationDate}. Renouvelez votre cotisation auprès de l'administration.`
          );
        }
      }

      // Vérifier la promotion (NB, L1, L2) et la filière (MPI, SML, MIASS)
      const studentNiveau = normalizeNiveau(
        (meta.niveau as string) || (meta.classe as string) || (dbProfile?.niveau as string)
      );
      const studentFiliere = String(
        (meta.filiere as string) ||
          ((meta.classe as string)?.includes("SML")
            ? "SML"
            : (meta.classe as string)?.includes("MIASS")
            ? "MIASS"
            : "MPI")
      ).toUpperCase() as "MPI" | "SML" | "MIASS";

      const seanceNiveau = normalizeNiveau(seance.niveau);
      if (seanceNiveau !== studentNiveau) {
        return redirectBackWithError(
          request,
          `Ce cours est réservé à la promotion ${seanceNiveau} (votre dossier : ${studentNiveau}).`
        );
      }

      if (
        seance.filieres &&
        seance.filieres.length > 0 &&
        seance.filieres.length < 3 &&
        !seance.filieres.includes(studentFiliere)
      ) {
        return redirectBackWithError(
          request,
          `Ce cours est réservé à la filière ${seance.filieres.join(" / ")}.`
        );
      }

      // Journaliser l'accès authentifié de l'étudiant (accessible à tout moment en cas de décalage de séance)
      try {
        await supabaseAdmin.from("audit_logs").insert({
          user_id: user.id,
          action: "ACCES_COURS_MEET",
          details: {
            seance_id: seance.id,
            matiere: seance.matiere_nom,
            jour: seance.jour,
            horaires: `${seance.heure_debut}-${seance.heure_fin}`,
            student_name: String(dbProfile?.full_name || meta.full_name || user.email || "Étudiant"),
            matricule: String(dbProfile?.matricule || meta.matricule || ""),
            email: user.email || "",
            niveau: studentNiveau,
            filiere: studentFiliere,
          },
          ip_address: request.headers.get("x-forwarded-for") || "student",
        });
      } catch {}
    }

    if (isTrackOnly) {
      return NextResponse.json({ success: true });
    }

    return NextResponse.redirect(seance.meet_url);
  } catch (err) {
    console.error("[SEANCE-JOIN-ERR]", err);
    return redirectBackWithError(request, "Impossible d'ouvrir la séance pour le moment.");
  }
}
