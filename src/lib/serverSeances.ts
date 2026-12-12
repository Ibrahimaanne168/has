import { promises as fs } from "fs";
import path from "path";
import { createAdminClient } from "@/lib/supabase/service-role";
import { DEFAULT_SEANCES_EDT, normalizeNBSeance } from "@/lib/academicStorage";
import { SeanceEDT } from "@/lib/types";

export const PROTECTED_MEET_MARKER = "has-protected://meet";

const DATA_FILE = path.join(process.cwd(), "public", "uploads", "seances-data.json");
const MANIFEST_STORAGE_KEY = "seances-manifest.json";
const BUCKET_PRIMARY = "emplois-du-temps";
const BUCKET_BACKUP = "cours-supports";

export const OBSOLETE_SEANCE_IDS = new Set([
  "seance-has-l1-partage-info",
  "seance-has-l2-partage-info",
  "seance-has-l2-magneto",
  "seance-has-l2-analyse3",
  "seance-has-l1-electricite",
  "seance-has-l1-economie",
  "seance-has-nb-mecanique-mercredi",
]);

export interface SeancePayload {
  seances: SeanceEDT[];
  slots?: Record<"L1" | "L2", string[]>;
  updated_at?: string;
}

export async function readSeancesFromFile(): Promise<SeancePayload> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { seances: parsed };
    }
    if (parsed && Array.isArray(parsed.seances)) {
      return { seances: parsed.seances, slots: parsed.slots, updated_at: parsed.updated_at };
    }
  } catch {}
  return { seances: [] };
}

export async function writeSeancesToFile(
  seances: SeanceEDT[],
  slots?: Record<"L1" | "L2", string[]>
): Promise<void> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const payload: SeancePayload = {
      seances,
      slots,
      updated_at: new Date().toISOString(),
    };
    await fs.writeFile(DATA_FILE, JSON.stringify(payload, null, 2), "utf-8");
  } catch (err) {
    console.warn("Info écriture fichier local seances-data.json:", err);
  }
}

export async function readSeancesFromSupabaseStorage(): Promise<SeancePayload> {
  try {
    const supabaseAdmin = createAdminClient();

    let fileBlob: Blob | null = null;
    const { data: b1, error: e1 } = await supabaseAdmin.storage
      .from(BUCKET_PRIMARY)
      .download(MANIFEST_STORAGE_KEY);
    if (!e1 && b1) {
      fileBlob = b1;
    } else {
      const { data: b2, error: e2 } = await supabaseAdmin.storage
        .from(BUCKET_BACKUP)
        .download(MANIFEST_STORAGE_KEY);
      if (!e2 && b2) fileBlob = b2;
    }

    if (fileBlob) {
      const text = await fileBlob.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return { seances: parsed };
      }
      if (parsed && Array.isArray(parsed.seances)) {
        return { seances: parsed.seances, slots: parsed.slots, updated_at: parsed.updated_at };
      }
    }
  } catch (err) {
    console.warn("Info lecture Supabase Storage seances-manifest:", err);
  }
  return { seances: [] };
}

export async function writeSeancesToSupabaseStorage(
  seances: SeanceEDT[],
  slots?: Record<"L1" | "L2", string[]>
): Promise<void> {
  try {
    const supabaseAdmin = createAdminClient();
    const payload: SeancePayload = {
      seances,
      slots,
      updated_at: new Date().toISOString(),
    };
    const jsonBuffer = Buffer.from(JSON.stringify(payload, null, 2), "utf-8");

    await supabaseAdmin.storage.from(BUCKET_PRIMARY).upload(MANIFEST_STORAGE_KEY, jsonBuffer, {
      contentType: "application/json",
      cacheControl: "0",
      upsert: true,
    });

    supabaseAdmin.storage
      .from(BUCKET_BACKUP)
      .upload(MANIFEST_STORAGE_KEY, jsonBuffer, {
        contentType: "application/json",
        cacheControl: "0",
        upsert: true,
      })
      .catch(() => {});
  } catch (err) {
    console.warn("Info sauvegarde Supabase Storage seances-manifest:", err);
  }
}

export function normalizeServerSeanceList(list: SeanceEDT[]): SeanceEDT[] {
  const cleaned = list
    .filter((s) => s && s.id && !OBSOLETE_SEANCE_IDS.has(s.id))
    .map((s) =>
      normalizeNBSeance(
        s.professeur_id === "prof-jp-ndong" ||
          s.professeur_nom === "Jp" ||
          s.professeur_nom === "Jean Pierre Ndong (JP)"
          ? {
              ...s,
              professeur_nom: "Jean Pierre Ndong",
              professeur_id: "33787d28-ede4-4bc1-aa39-689241d3d817",
            }
          : s
      )
    );

  if (!cleaned.some((s) => s.niveau === "NB")) {
    cleaned.push(...DEFAULT_SEANCES_EDT.filter((s) => s.niveau === "NB"));
  }

  return cleaned;
}

export async function loadServerSeances(): Promise<{
  seances: SeanceEDT[];
  slots?: Record<"L1" | "L2", string[]>;
  hasSavedData: boolean;
}> {
  let loadedSeances: SeanceEDT[] = [];
  let loadedSlots: Record<"L1" | "L2", string[]> | undefined = undefined;

  const cloudData = await readSeancesFromSupabaseStorage();
  if (cloudData.seances && cloudData.seances.length > 0) {
    loadedSeances = cloudData.seances;
    loadedSlots = cloudData.slots;
  }

  if (loadedSeances.length === 0) {
    const fileData = await readSeancesFromFile();
    if (fileData.seances && fileData.seances.length > 0) {
      loadedSeances = fileData.seances;
      loadedSlots = fileData.slots;
    }
  }

  const isFirstInit = loadedSeances.length === 0;
  const cleanedList = normalizeServerSeanceList(
    isFirstInit ? DEFAULT_SEANCES_EDT : loadedSeances
  );

  // Compléter avec les liens MEET:* enregistrés dans public.logs s'ils ne sont pas dans le manifeste
  try {
    const supabaseAdmin = createAdminClient();
    const { data: meetLogs } = await supabaseAdmin
      .from("logs")
      .select("action, description")
      .like("action", "MEET:%");

    if (meetLogs && meetLogs.length > 0) {
      const meetMap = new Map<string, string>();
      for (const row of meetLogs) {
        const sId = (row.action || "").replace(/^MEET:/, "").trim();
        const url = (row.description || "").trim();
        if (sId && url && url.startsWith("http")) {
          meetMap.set(sId, url);
        }
      }
      for (const s of cleanedList) {
        if ((!s.meet_url || s.meet_url === PROTECTED_MEET_MARKER) && meetMap.has(s.id)) {
          s.meet_url = meetMap.get(s.id) || null;
        }
      }
    }
  } catch {}

  return {
    seances: cleanedList,
    slots: loadedSlots,
    hasSavedData: !isFirstInit,
  };
}
