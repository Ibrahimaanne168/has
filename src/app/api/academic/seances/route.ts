import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { createClient as createServerUserClient } from "@/lib/supabase/server";
import { DEFAULT_SEANCES_EDT } from "@/lib/academicStorage";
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

async function isStaffSession(): Promise<boolean> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder")) {
    return true;
  }

  try {
    const supabaseUser = await createServerUserClient();
    const {
      data: { user },
      error,
    } = await supabaseUser.auth.getUser();
    if (error || !user) return false;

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
      return true;
    }

    const supabaseAdmin = createAdminClient();
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    return profile?.role === "admin" || profile?.role === "professeur";
  } catch {
    return false;
  }
}

function sanitizeSeancesForCaller(seances: SeanceEDT[], allowRawMeetUrls: boolean): SeanceEDT[] {
  if (allowRawMeetUrls) return seances;
  return seances.map((s) =>
    s.meet_url && s.meet_url.trim()
      ? { ...s, meet_url: PROTECTED_MEET_MARKER }
      : s
  );
}

/**
 * GET: Récupère les séances officielles persistées (Cloud Storage + Fichier disque).
 * Les liens bruts Google Meet ne sont exposés qu'aux enseignants et administrateurs ;
 * pour les étudiants, ils sont masqués et protégés derrière /api/academic/seances/join.
 */
export async function GET() {
  const noCacheHeaders = {
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    "Pragma": "no-cache",
    "Expires": "0",
  };

  try {
    const allowRawMeetUrls = await isStaffSession();

    if (
      memorySeancesStore &&
      memorySeancesStore.length > 0 &&
      Date.now() - lastSeancesFetchTime < SEANCES_CACHE_TTL_MS
    ) {
      const normalized = normalizeServerSeanceList(memorySeancesStore);
      const visibleList = sanitizeSeancesForCaller(normalized, allowRawMeetUrls);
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

    const visibleList = sanitizeSeancesForCaller(cleanedList, allowRawMeetUrls);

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
