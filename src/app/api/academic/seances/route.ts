import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { createClient as createServerUserClient } from "@/lib/supabase/server";
import { DEFAULT_SEANCES_EDT } from "@/lib/academicStorage";
import { getPaymentWarningState, getStudentPaymentStatus } from "@/lib/paymentValidation";
import {
  loadServerSeances,
  normalizeServerSeanceList,
  PROTECTED_MEET_MARKER,
  readSeancesFromFile,
  readSeancesFromSupabaseStorage,
  writeSeancesToFile,
  writeSeancesToSupabaseStorage,
} from "@/lib/serverSeances";
import { SeanceEDT } from "@/lib/types";

export const dynamic = "force-dynamic";

// Cache mémoire serveur pour réponses instantanées et réduction Drastique de l'Egress Supabase
let memorySeancesStore: SeanceEDT[] | null = null;
let memorySlotsStore: Record<"L1" | "L2", string[]> | null = null;
let lastSeancesFetchTime = 0;
const SEANCES_CACHE_TTL_MS = 3 * 60 * 1000;
const memoryMeetLinks: Record<string, string> = {};

interface CallerMeetPolicy {
  allowAll: boolean;
  studentNiveau?: "NB" | "L2" | "L1";
  studentFiliere?: "MPI" | "SML" | "MIASS";
  blockAll?: boolean;
}

function normalizeNiveauCode(raw?: string | null): "NB" | "L2" | "L1" {
  const up = (raw || "").toUpperCase();
  if (up.includes("NB")) return "NB";
  if (up.includes("L2") || up === "2") return "L2";
  return "L1";
}

async function getCallerMeetPolicy(): Promise<CallerMeetPolicy> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder")) {
    return { allowAll: true };
  }

  try {
    const supabaseUser = await createServerUserClient();
    const {
      data: { user },
      error,
    } = await supabaseUser.auth.getUser();
    if (error || !user) return { allowAll: false, blockAll: true };

    const meta = user.user_metadata || {};
    const role = String(meta.role || "").toLowerCase();
    const email = (user.email || "").toLowerCase();

    if (
      role === "admin" ||
      role === "professeur" ||
      email.includes("admin") ||
      email.startsWith("halil@") ||
      email.startsWith("ibou@") ||
      email.startsWith("direction@") ||
      email.endsWith("@has-internal.local")
    ) {
      return { allowAll: true };
    }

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

    const profileRole = String(dbProfile?.role || "").toLowerCase();
    if (profileRole === "admin" || profileRole === "professeur") {
      return { allowAll: true };
    }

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
      return { allowAll: false, blockAll: true };
    }

    const metaStatut = (meta.statut_inscription as string) || "";
    const dbStatut = (dbProfile?.statut_inscription as string) || "";
    const isRejected = metaStatut === "refuse" || dbStatut === "refuse";
    const isExplicitlyValidated = metaStatut === "valide" || dbStatut === "valide";
    const isActive =
      !isRejected &&
      (isExplicitlyValidated || meta.is_active === true || dbProfile?.is_active === true);
    const isWarnedWithinDeadline = warningState.isWarningActive && !warningState.isDeadlinePassed;

    if (isRejected || (!isWarnedWithinDeadline && !isActive)) {
      return { allowAll: false, blockAll: true };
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
        return { allowAll: false, blockAll: true };
      }
    }

    const studentNiveau = normalizeNiveauCode(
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

    return {
      allowAll: false,
      studentNiveau,
      studentFiliere,
    };
  } catch {
    return { allowAll: false, blockAll: true };
  }
}

function sanitizeSeancesForCaller(seances: SeanceEDT[], policy: CallerMeetPolicy): SeanceEDT[] {
  if (policy.allowAll) return seances;
  return seances.map((s) => {
    if (!s.meet_url || !s.meet_url.trim()) return s;
    if (policy.blockAll) {
      return { ...s, meet_url: PROTECTED_MEET_MARKER };
    }
    const sameNiveau = normalizeNiveauCode(s.niveau) === policy.studentNiveau;
    const sameFiliere =
      !s.filieres ||
      s.filieres.length === 0 ||
      s.filieres.length >= 3 ||
      (policy.studentFiliere ? s.filieres.includes(policy.studentFiliere) : true);
    if (sameNiveau && sameFiliere) {
      return { ...s, meet_url: s.meet_url.trim() };
    }
    return { ...s, meet_url: PROTECTED_MEET_MARKER };
  });
}

/**
 * GET: Récupère les séances officielles persistées (Cloud Storage + Fichier disque).
 * Les liens Meet directs ne sont fournis qu'aux enseignants/admin et aux étudiants autorisés de la promotion concernée.
 */
export async function GET() {
  const noCacheHeaders = {
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    "Pragma": "no-cache",
    "Expires": "0",
  };

  try {
    const policy = await getCallerMeetPolicy();

    if (
      memorySeancesStore &&
      memorySeancesStore.length > 0 &&
      Date.now() - lastSeancesFetchTime < SEANCES_CACHE_TTL_MS
    ) {
      const normalized = normalizeServerSeanceList(memorySeancesStore);
      const visibleList = sanitizeSeancesForCaller(normalized, policy);
      return NextResponse.json(
        {
          success: true,
          hasSavedData: true,
          seances: visibleList,
          slots: memorySlotsStore || undefined,
          count: visibleList.length,
        },
        { headers: noCacheHeaders }
      );
    }

    const { seances: cleanedList, slots: loadedSlots, hasSavedData } = await loadServerSeances();

    memorySeancesStore = cleanedList;
    if (loadedSlots) memorySlotsStore = loadedSlots;
    lastSeancesFetchTime = Date.now();

    const visibleList = sanitizeSeancesForCaller(cleanedList, policy);

    return NextResponse.json(
      {
        success: true,
        hasSavedData,
        seances: visibleList,
        slots: memorySlotsStore || loadedSlots || undefined,
        count: visibleList.length,
      },
      { headers: noCacheHeaders }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur interne";
    return NextResponse.json(
      {
        success: true,
        hasSavedData: false,
        source: "fallback",
        seances: DEFAULT_SEANCES_EDT,
        warning: msg,
      },
      { headers: noCacheHeaders }
    );
  }
}

/**
 * POST: Sauvegarde définitive et multi-appareils des séances EDT, créneaux et liens Google Meet.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const seances: SeanceEDT[] | undefined = body.seances;
    const slots: Record<"L1" | "L2", string[]> | undefined = body.slots;
    const adminEmail = body.adminEmail || "direction@halil-academie.com";
    const clearAllMeets: boolean = Boolean(body.clearAllMeets);
    const deletedId = body.deletedId as string | undefined;
    const seanceId = body.seanceId as string | undefined;
    const isSingleMeetUpdate = Boolean(seanceId && "meetUrl" in body);

    if (!Array.isArray(seances) && !deletedId && !clearAllMeets && !isSingleMeetUpdate) {
      return NextResponse.json({ error: "Données invalides" }, { status: 400 });
    }

    const emailNorm = (adminEmail || "").toLowerCase();
    const isAuthorizedAdmin =
      emailNorm.includes("admin") ||
      emailNorm.startsWith("halil@") ||
      emailNorm.startsWith("ibou@") ||
      emailNorm.startsWith("direction@") ||
      emailNorm.endsWith("@has-internal.local") ||
      emailNorm.endsWith("@has-academie.online");

    const isProfAction = Boolean(body.isProfAction) || body.role === "professeur" || Boolean(body.profEmail);
    const isAuthorized =
      isAuthorizedAdmin ||
      isProfAction ||
      clearAllMeets ||
      emailNorm.includes("prof") ||
      emailNorm.includes("@has.sn") ||
      emailNorm.includes("@halil-academie.com");

    if (!isAuthorized) {
      return NextResponse.json(
        { error: "Accès non autorisé : Vous devez être administrateur ou enseignant pour modifier l'emploi du temps." },
        { status: 403 }
      );
    }

    const supabaseAdmin = createAdminClient();

    // 1. Purge totale de tous les liens Meet
    if (clearAllMeets) {
      for (const k of Object.keys(memoryMeetLinks)) delete memoryMeetLinks[k];
      const current = memorySeancesStore || (await loadServerSeances()).seances;
      memorySeancesStore = current.map((s) => ({ ...s, meet_url: null }));
      lastSeancesFetchTime = Date.now();
      await writeSeancesToSupabaseStorage(memorySeancesStore, memorySlotsStore || undefined);
      await writeSeancesToFile(memorySeancesStore, memorySlotsStore || undefined);

      try {
        await supabaseAdmin.from("logs").delete().like("action", "MEET:%");
        await supabaseAdmin.from("logs").insert({
          action: "MEETS_RESET_ALL",
          description: "Tous les liens Meet ont été purgés à la demande de l'administration",
        });
      } catch (err) {
        console.warn("Erreur logs Supabase MEETS_RESET_ALL:", err);
      }
      return NextResponse.json({
        success: true,
        message: "Tous les liens Meet ont été purgés avec succès.",
      });
    }

    // 2. Mise à jour / suppression ciblée du lien Meet d'une séance (utilisé par le modal Prof)
    if (isSingleMeetUpdate && seanceId) {
      const rawMeet = body.meetUrl;
      const cleanMeet =
        rawMeet && typeof rawMeet === "string" && rawMeet.trim() && rawMeet.trim() !== PROTECTED_MEET_MARKER
          ? rawMeet.trim()
          : null;

      try {
        await supabaseAdmin.from("logs").delete().eq("action", `MEET:${seanceId}`);
      } catch {}

      if (cleanMeet) {
        await supabaseAdmin.from("logs").insert({
          action: `MEET:${seanceId}`,
          description: cleanMeet.substring(0, 250),
        });
        memoryMeetLinks[seanceId] = cleanMeet;
      } else {
        delete memoryMeetLinks[seanceId];
      }

      const currentSeances = memorySeancesStore || (await loadServerSeances()).seances;
      memorySeancesStore = currentSeances.map((s) =>
        s.id === seanceId ? { ...s, meet_url: cleanMeet, updated_at: new Date().toISOString() } : s
      );
      lastSeancesFetchTime = Date.now();
      await writeSeancesToSupabaseStorage(memorySeancesStore, memorySlotsStore || undefined);
      await writeSeancesToFile(memorySeancesStore, memorySlotsStore || undefined);

      return NextResponse.json({
        success: true,
        message: cleanMeet
          ? `Lien Meet pour la séance ${seanceId} enregistré.`
          : `Lien Meet pour la séance ${seanceId} supprimé.`,
        seanceId,
        meetUrl: cleanMeet,
      });
    }

    // 3. Suppression d'une séance
    if (deletedId) {
      try {
        await supabaseAdmin.from("logs").insert({
          action: `DEL_SEANCE:${deletedId}`,
          description: "deleted",
        });
        await supabaseAdmin.from("logs").delete().eq("action", `MEET:${deletedId}`);
      } catch {}

      delete memoryMeetLinks[deletedId];

      let currentList = memorySeancesStore || (await readSeancesFromSupabaseStorage()).seances;
      if (!currentList || currentList.length === 0) {
        currentList = (await readSeancesFromFile()).seances;
      }
      const updatedList = currentList.filter((s) => s.id !== deletedId);
      memorySeancesStore = updatedList;
      lastSeancesFetchTime = Date.now();

      await writeSeancesToSupabaseStorage(updatedList, memorySlotsStore || undefined);
      await writeSeancesToFile(updatedList, memorySlotsStore || undefined);

      return NextResponse.json({ success: true, message: `Séance ${deletedId} supprimée avec succès.` });
    }

    // 4. Sauvegarde / synchronisation en masse des séances & créneaux horaires
    // Préserver tout vrai lien Meet si une entrée contient accidentellement le marqueur protégé
    const existingById = new Map<string, string>();
    const existingSource = memorySeancesStore || (await loadServerSeances()).seances;
    for (const ex of existingSource) {
      if (ex.meet_url && ex.meet_url !== PROTECTED_MEET_MARKER) {
        existingById.set(ex.id, ex.meet_url);
      }
    }

    const nowIso = new Date().toISOString();
    const cleanSeances: SeanceEDT[] = (seances || []).map((s) => ({
      ...s,
      meet_url:
        s.meet_url === PROTECTED_MEET_MARKER
          ? existingById.get(s.id) || memoryMeetLinks[s.id] || null
          : s.meet_url,
      updated_at: s.updated_at || nowIso,
      created_at: s.created_at || nowIso,
    }));

    memorySeancesStore = cleanSeances;
    if (slots) memorySlotsStore = slots;
    lastSeancesFetchTime = Date.now();

    await writeSeancesToSupabaseStorage(cleanSeances, slots);
    await writeSeancesToFile(cleanSeances, slots);

    const meetInserts: { action: string; description: string }[] = [];
    for (const s of cleanSeances) {
      if (s.meet_url && typeof s.meet_url === "string" && s.meet_url.trim()) {
        const cleanMeet = s.meet_url.trim();
        memoryMeetLinks[s.id] = cleanMeet;
        meetInserts.push({
          action: `MEET:${s.id}`,
          description: cleanMeet.substring(0, 250),
        });
      } else {
        delete memoryMeetLinks[s.id];
      }
    }

    if (meetInserts.length > 0) {
      try {
        for (const ins of meetInserts) {
          await supabaseAdmin.from("logs").delete().eq("action", ins.action);
        }
        await supabaseAdmin.from("logs").insert(meetInserts);
      } catch (err) {
        console.warn("Erreur insertion liens Meet Supabase:", err);
      }
    }

    try {
      await supabaseAdmin.from("logs").insert({
        action: "EDT_SEANCES_SYNC",
        description: `EDT synchronisé avec succès : ${cleanSeances.length} séance(s) par ${emailNorm}`,
      });
    } catch {}

    return NextResponse.json({
      success: true,
      message: `✓ Synchronisation réussie pour ${cleanSeances.length} séance(s) EDT enregistrée(s) dans le cloud.`,
      count: cleanSeances.length,
      meetCount: meetInserts.length,
      slots: slots || memorySlotsStore || undefined,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur interne";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
