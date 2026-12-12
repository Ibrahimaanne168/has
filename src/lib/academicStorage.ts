import {
  Cours,
  EmploiDuTemps,
  Communique,
  ChatSalon,
  Professeur,
  Message,
  UserRole,
  Filiere,
  Classe,
  Matiere,
  SeanceEDT,
  Profile,
  MatiereAssignee,
} from "./types";
import { MOCK_PROFESSEURS, MOCK_FILIERES, MOCK_CLASSES, MOCK_MATIERES, MOCK_STUDENT, MOCK_STUDENTS } from "./data/mock-data";
import { sendLocalNotification } from "./useNotifications";

const STORAGE_KEYS = {
  COURS: "has_academic_courses_v1",
  EDT: "has_academic_edts_v1",
  COMMUNIQUES: "has_academic_communiques_v1",
  PROFESSEURS: "has_academic_professeurs_v2",
  SALONS: "has_academic_salons_v1",
  MESSAGES: "has_academic_direct_messages_v1",
  FILIERES: "has_academic_filieres_v2",
  CLASSES: "has_academic_classes_v2",
  MATIERES: "has_academic_matieres_v3",
  SEANCES_EDT: "has_academic_seances_edt_v1",
  MEET_LINKS: "has_meet_links_v2",
  STUDENTS: "has_academic_students_v1",
  DELETED_ACCOUNTS: "has_academic_deleted_accounts_v1",
  DELETED_COURSES: "has_academic_deleted_courses_v1",
  DELETED_SEANCES: "has_academic_deleted_seances_v1",
};

export const DEFAULT_SALONS: ChatSalon[] = [
  {
    id: "salon-nb",
    titre: "Salon Nouveaux Bacheliers (NB)",
    description: "Échanges et intégration réservés aux Nouveaux Bacheliers (NB)",
    type: "niveau",
    niveau: "NB",
    classe: null,
    cree_par: "Administration HAS",
    created_at: "2026-09-01T08:00:00Z",
  },
  {
    id: "salon-l1",
    titre: "Salon Licence 1 (L1)",
    description: "Échanges et discussions réservés au niveau Licence 1 (L1)",
    type: "niveau",
    niveau: "L1",
    classe: null,
    cree_par: "Administration HAS",
    created_at: "2026-09-01T08:00:00Z",
  },
  {
    id: "salon-l2",
    titre: "Salon Licence 2 (L2)",
    description: "Échanges et discussions réservés au niveau Licence 2 (L2)",
    type: "niveau",
    niveau: "L2",
    classe: null,
    cree_par: "Administration HAS",
    created_at: "2026-09-01T08:00:00Z",
  },
];

function getStorageItem<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setStorageItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("has_academic_storage_updated"));
  } catch (err) {
    console.error("Erreur setStorageItem:", err);
  }
}

function getDeletedCourseIds(): Set<string> {
  return new Set(getStorageItem<string[]>(STORAGE_KEYS.DELETED_COURSES, []));
}

function setDeletedCourseMark(id: string, deleted: boolean): void {
  if (typeof window === "undefined" || !id) return;
  const set = getDeletedCourseIds();
  if (deleted) set.add(id);
  else set.delete(id);
  try {
    localStorage.setItem(STORAGE_KEYS.DELETED_COURSES, JSON.stringify(Array.from(set)));
  } catch { }
}

/**
 * Résout la classe principale correspondant aux classes cibles d'un cours
 * sans retomber par erreur sur L1-MPI quand il s'agit d'un cours NB ou L2.
 */
export function resolveCoursePrimaryClasse(
  targetClasses: string[],
  availableClasses: Classe[] = []
): Classe {
  const pool = [...availableClasses, ...MOCK_CLASSES];
  const matched = pool.find((c) =>
    targetClasses.some((tc) => normalizeClasseCode(tc) === normalizeClasseCode(c.code))
  );
  if (matched) return matched;

  const hasNB = targetClasses.some((tc) => normalizeClasseCode(tc).startsWith("NB"));
  const hasL2 = targetClasses.some((tc) => normalizeClasseCode(tc).startsWith("L2"));
  const niveau: "NB" | "L2" | "L1" = hasNB ? "NB" : hasL2 ? "L2" : "L1";
  return MOCK_CLASSES.find((c) => c.niveau === niveau) || MOCK_CLASSES[0];
}

export function formatNBSubjectName(name: string): string {
  const cleaned = (name || "")
    .trim()
    .replace(/\s*(?:\(\s*NB\s*\)|[-–—]\s*NB)\s*$/i, "")
    .trim();
  return cleaned ? `${cleaned} - NB` : "Matière - NB";
}

export function normalizeNBSeance(seance: SeanceEDT): SeanceEDT {
  const isNB =
    seance.niveau?.toUpperCase() === "NB" ||
    seance.id?.startsWith("seance-has-nb-") ||
    seance.classe_nom?.toLowerCase().includes("bachelier");
  if (!isNB) return seance;
  const nextName = formatNBSubjectName(seance.matiere_nom);
  if (nextName === seance.matiere_nom) return seance;
  return { ...seance, matiere_nom: nextName };
}

export function normalizeNBCourses(courses: Cours[]): Cours[] {
  return courses.map((course) => {
    const targetClasses = (course.classes || []).map(normalizeClasseCode).filter(Boolean);
    const isPurelyNBClasses = targetClasses.length > 0 && targetClasses.every((c) => c.startsWith("NB"));
    const isNB =
      course.matiere?.niveau?.toUpperCase() === "NB" ||
      (course.matiere_id || "").startsWith("nb-") ||
      isPurelyNBClasses;
    if (!isNB || !course.matiere) return course;
    const nextName = formatNBSubjectName(course.matiere.name);
    if (nextName === course.matiere.name) return course;
    return {
      ...course,
      matiere: {
        ...course.matiere,
        name: nextName,
      },
    };
  });
}

const KALIDOU_LEGACY_CUTOFF_MS = Date.parse("2026-12-07T01:00:00.000Z");

function isKalidouMechanicsCourse(course: Cours): boolean {
  if (!course) return false;
  const profId = (course.professeur_id || course.professeur?.id || "").toLowerCase();
  const profName = (course.professeur?.full_name || "").toLowerCase();
  const profEmail = (course.professeur?.email || "").toLowerCase();
  const profUsername = (course.professeur?.username || "").toLowerCase();

  const isKalidou =
    profId === "b3624bdb-2544-4995-989d-fc38e478d256" ||
    profName.includes("kalidou") ||
    profEmail.includes("kalidou") ||
    profUsername === "kalidou";

  if (!isKalidou) return false;

  const text = `${course.matiere?.name || ""} ${course.title || ""} ${course.file_name || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return text.includes("mecanique");
}

function applyCourseTargetLevel(course: Cours, targetLevel: "L1" | "NB"): Cours {
  if (targetLevel === "NB") {
    const nbMecaMat = MOCK_MATIERES.find((m) => m.id === "nb-5") || {
      id: "nb-5",
      filiere_id: "11111111-1111-1111-1111-111111111111",
      code: "MAT031",
      name: "Mécanique du point - NB",
      coefficient: 3,
      credits_ects: 5,
      description:
        "Cinématique du point matériel et lois fondamentales de Newton — programme préparatoire Nouveaux Bacheliers.",
      niveau: "NB",
      semestre: "S1",
      classes: ["NB-MPI", "NB-SML"],
    };
    const existingNbClasses = (course.classes || [])
      .map(normalizeClasseCode)
      .filter((c) => c.startsWith("NB"));
    const targetClasses = existingNbClasses.length > 0 ? existingNbClasses : ["NB-MPI", "NB-SML"];
    const primaryClasse = resolveCoursePrimaryClasse(targetClasses, MOCK_CLASSES);
    return {
      ...course,
      matiere_id: nbMecaMat.id,
      classe_id: primaryClasse.id,
      classes: targetClasses,
      matiere: { ...nbMecaMat, classes: targetClasses },
      classe: primaryClasse,
    };
  }

  const l1MecaMat = MOCK_MATIERES.find((m) => m.id === "12") || {
    id: "12",
    filiere_id: "11111111-1111-1111-1111-111111111111",
    code: "MAT012",
    name: "Mécanique du point",
    coefficient: 3,
    credits_ects: 5,
    description: "Cinématique du point matériel et lois fondamentales de Newton.",
    niveau: "L1",
    semestre: "S1",
    classes: ["L1-MPI", "L1-SML"],
  };
  const existingL1Classes = (course.classes || [])
    .map(normalizeClasseCode)
    .filter((c) => c.startsWith("L1"));
  const targetClasses = existingL1Classes.length > 0 ? existingL1Classes : ["L1-MPI", "L1-SML"];
  const primaryClasse = resolveCoursePrimaryClasse(targetClasses, MOCK_CLASSES);
  return {
    ...course,
    matiere_id: l1MecaMat.id,
    classe_id: primaryClasse.id,
    classes: targetClasses,
    matiere: { ...l1MecaMat, classes: targetClasses },
    classe: primaryClasse,
  };
}

/**
 * Pour les cours historiques de Mécanique du point saisis par Kalidou Ba :
 * - le plus ancien reste ciblé pour la L1 ;
 * - le plus récent est ciblé pour les Nouveaux Bacheliers (NB).
 */
export function normalizeKalidouMechanicsCourses(courses: Cours[]): Cours[] {
  const legacyKalidouMeca = courses
    .filter((c) => {
      if (!isKalidouMechanicsCourse(c)) return false;
      const ts = new Date(c.created_at || 0).getTime();
      return !isNaN(ts) && ts <= KALIDOU_LEGACY_CUTOFF_MS;
    })
    .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

  if (legacyKalidouMeca.length === 0) return courses;

  const newestId = legacyKalidouMeca[legacyKalidouMeca.length - 1].id;
  const legacyIds = new Set(legacyKalidouMeca.map((c) => c.id));

  return courses.map((c) => {
    if (!legacyIds.has(c.id)) return c;
    return applyCourseTargetLevel(c, c.id === newestId ? "NB" : "L1");
  });
}

// === GESTION DES COURS & CHAPITRES (ADMINISTRATION & PROFESSEURS) ===
export function getStoredCourses(): Cours[] {
  const deletedIds = getDeletedCourseIds();
  const list = getStorageItem<Cours[]>(STORAGE_KEYS.COURS, []).filter(
    (c) => c && c.id && !deletedIds.has(c.id)
  );
  return normalizeNBCourses(normalizeKalidouMechanicsCourses(list));
}

function upsertCourseInLocalStorage(course: Cours): boolean {
  setDeletedCourseMark(course.id, false);
  const courses = getStoredCourses();
  const isNew = !courses.some((c) => c.id === course.id);
  const index = courses.findIndex((c) => c.id === course.id);
  if (index >= 0) {
    courses[index] = course;
  } else {
    courses.unshift(course);
  }
  setStorageItem(STORAGE_KEYS.COURS, courses);

  if (isNew) {
    sendLocalNotification({
      type: "cours",
      title: "Nouveau cours disponible 📚",
      body: `${course.title}${course.matiere?.name ? " — " + course.matiere.name : ""}`.trim(),
      url: "/etudiant/cours",
      tag: `cours-${course.id}`,
    });
  }
  return isNew;
}

export function saveCourse(course: Cours): void {
  upsertCourseInLocalStorage(course);
  // Synchronisation serveur et Supabase immédiate pour visibilité sur tous les appareils
  void pushCourseToServer(course);
}

export async function saveCourseAndSync(course: Cours): Promise<{ synced: boolean; error?: string }> {
  upsertCourseInLocalStorage(course);
  const res = await pushCourseToServer(course);
  return { synced: res.ok, error: res.error };
}

export function deleteCourse(id: string): void {
  setDeletedCourseMark(id, true);
  const courses = getStoredCourses().filter((c) => c.id !== id);
  setStorageItem(STORAGE_KEYS.COURS, courses);
  void pushCourseDeletionToServer(id);
}

export async function pushCourseToServer(course: Cours): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined") return { ok: false, error: "Client indisponible" };
  try {
    const res = await fetch("/api/academic/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `Erreur serveur (${res.status})`;
      console.warn("Échec pushCourseToServer:", msg);
      return { ok: false, error: msg };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur réseau";
    console.warn("Info pushCourseToServer:", msg);
    return { ok: false, error: msg };
  }
}

export async function pushCourseDeletionToServer(id: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await fetch(`/api/academic/courses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch (err) {
    console.warn("Info pushCourseDeletionToServer:", err);
  }
}

/**
 * Récupère tous les cours enregistrés sur le serveur / Supabase et met à jour le cache local.
 * Garantit que les cours mis par un professeur sur un appareil sont visibles instantanément
 * sur son autre appareil et par TOUS les étudiants concernés.
 */
export async function syncCoursesWithServer(): Promise<Cours[]> {
  if (typeof window === "undefined") return getStoredCourses();
  try {
    const res = await fetch("/api/academic/courses", { cache: "no-store" });
    if (!res.ok) return getStoredCourses();
    const data = await res.json();
    if (data.success && Array.isArray(data.courses)) {
      const deletedIds = getDeletedCourseIds();
      const local = getStoredCourses();
      const map = new Map<string, Cours>();

      // 1. Initialiser avec les cours du serveur (source de vérité cloud multi-appareils)
      data.courses.forEach((sc: Cours) => {
        if (sc && sc.id && !deletedIds.has(sc.id)) {
          map.set(sc.id, sc);
        }
      });

      // 2. Préserver les créations/modifications locales plus récentes non encore propagées
      local.forEach((lc: Cours) => {
        if (!lc || !lc.id || deletedIds.has(lc.id)) return;
        const existing = map.get(lc.id);
        if (!existing) {
          map.set(lc.id, lc);
          void pushCourseToServer(lc);
        } else {
          const localTime = new Date(lc.updated_at || lc.created_at || 0).getTime();
          const serverTime = new Date(existing.updated_at || existing.created_at || 0).getTime();
          if (localTime > serverTime) {
            map.set(lc.id, lc);
            void pushCourseToServer(lc);
          }
        }
      });

      const merged = normalizeNBCourses(normalizeKalidouMechanicsCourses(Array.from(map.values()))).sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );

      try {
        localStorage.setItem(STORAGE_KEYS.COURS, JSON.stringify(merged));
      } catch {
        // En cas de dépassement de quota (par exemple anciens gros fichiers base64)
        const cleaned = merged.map((c) => {
          if (c.file_url && c.file_url.startsWith("data:")) {
            return {
              ...c,
              file_url:
                "https://dcjfjhwdfnyiwfagfcwx.supabase.co/storage/v1/object/public/cours-supports/default-cours.pdf",
            };
          }
          return c;
        });
        try {
          localStorage.setItem(STORAGE_KEYS.COURS, JSON.stringify(cleaned));
        } catch { }
      }

      window.dispatchEvent(new Event("has_academic_storage_updated"));
      return merged;
    }
  } catch (err) {
    console.warn("Info syncCoursesWithServer:", err);
  }
  return getStoredCourses();
}


// === GESTION DES EMPLOIS DU TEMPS (SEUL L'ADMIN PEUT PUBLIER/SUPPRIMER) ===
export function getStoredEDTs(): EmploiDuTemps[] {
  return getStorageItem<EmploiDuTemps[]>(STORAGE_KEYS.EDT, []);
}

export function saveEDT(edt: EmploiDuTemps): void {
  const edts = getStoredEDTs();
  const isNew = !edts.some((e) => e.id === edt.id);
  const index = edts.findIndex((e) => e.id === edt.id);
  if (index >= 0) {
    edts[index] = edt;
  } else {
    edts.unshift(edt);
  }
  setStorageItem(STORAGE_KEYS.EDT, edts);
  if (isNew) {
    sendLocalNotification({
      type: "edt",
      title: "Emploi du temps mis à jour 📅",
      body: `${edt.title || "Nouvel emploi du temps"} disponible.`,
      url: "/etudiant/edt",
      tag: `edt-${edt.id}`,
    });
  }
}

export function deleteEDT(id: string): void {
  const edts = getStoredEDTs().filter((e) => e.id !== id);
  setStorageItem(STORAGE_KEYS.EDT, edts);
}

// === GESTION DES COMMUNIQUÉS (SEUL L'ADMIN PEUT PUBLIER/SUPPRIMER) ===
export function getStoredCommuniques(): Communique[] {
  return getStorageItem<Communique[]>(STORAGE_KEYS.COMMUNIQUES, []);
}

export function saveCommunique(communique: Communique): void {
  const communiques = getStoredCommuniques();
  const isNew = !communiques.some((c) => c.id === communique.id);
  const index = communiques.findIndex((c) => c.id === communique.id);
  if (index >= 0) {
    communiques[index] = communique;
  } else {
    communiques.unshift(communique);
  }
  setStorageItem(STORAGE_KEYS.COMMUNIQUES, communiques);
  if (isNew) {
    sendLocalNotification({
      type: "communique",
      title: "Nouveau communiqué 📢",
      body: communique.title || "Un nouveau communiqué a été publié.",
      url: "/etudiant/communiques",
      tag: `communique-${communique.id}`,
    });
  }
}

export function deleteCommunique(id: string): void {
  const communiques = getStoredCommuniques().filter((c) => c.id !== id);
  setStorageItem(STORAGE_KEYS.COMMUNIQUES, communiques);
}

// === SPÉCIALITÉS OFFICIELLES (INFORMATIQUE, MATH, PHYSIQUE, ECONOMIE) ===
export type AcademicSpecialite = "Informatique" | "Math" | "Physique" | "Economie";

export function deduceSpecialiteFromMatieres(
  matieres?: { nom?: string; name?: string }[],
  existingSpecialite?: string | null
): AcademicSpecialite {
  const s = (existingSpecialite || "").trim().toLowerCase();
  if (s === "informatique" || s === "math" || s === "physique" || s === "economie" || s === "économie") {
    return s.startsWith("écon") || s.startsWith("econ") ? "Economie" : (s === "math" ? "Math" : s === "physique" ? "Physique" : "Informatique");
  }
  const text = `${existingSpecialite || ""} ${(matieres || []).map((m) => m.nom || m.name || "").join(" ")}`.toLowerCase();
  if (text.includes("écono") || text.includes("econo")) return "Economie";
  if (text.includes("math") || text.includes("analyse") || text.includes("algèbre") || text.includes("stochastique") || text.includes("numérique matricielle")) return "Math";
  if (text.includes("info") || text.includes("python") || text.includes("logiciel") || text.includes("base de données") || text.includes("programmation") || text.includes("langage c") || text.includes("système")) return "Informatique";
  if (text.includes("physique") || text.includes("mécanique") || text.includes("thermo") || text.includes("optique") || text.includes("électr") || text.includes("ondes")) return "Physique";
  return "Informatique";
}

// === SUIVI DES COMPTES SUPPRIMÉS (POUR ÉVITER LEUR RÉAPPARITION VIA LES DONNÉES PAR DÉFAUT/MOCK) ===
export function getDeletedAccounts(): string[] {
  return getStorageItem<string[]>(STORAGE_KEYS.DELETED_ACCOUNTS, []);
}

export function markAccountAsDeleted(
  id?: string | null,
  email?: string | null,
  username?: string | null,
  fullName?: string | null
): void {
  if (typeof window === "undefined") return;
  const current = getDeletedAccounts();
  const toAdd: string[] = [];
  if (id && id.trim()) toAdd.push(id.toLowerCase().trim());
  if (email && email.trim()) toAdd.push(email.toLowerCase().trim());
  if (username && username.trim()) toAdd.push(username.toLowerCase().trim());
  if (fullName && fullName.trim()) toAdd.push(fullName.toLowerCase().trim());
  if (toAdd.length === 0) return;
  const merged = Array.from(new Set([...current, ...toAdd]));
  try {
    localStorage.setItem(STORAGE_KEYS.DELETED_ACCOUNTS, JSON.stringify(merged));
  } catch (err) {
    console.error("Erreur markAccountAsDeleted:", err);
  }
}

export function unmarkAccountAsDeleted(
  id?: string | null,
  email?: string | null,
  username?: string | null,
  fullName?: string | null
): void {
  if (typeof window === "undefined") return;
  const current = getDeletedAccounts();
  const toRemove = new Set<string>();
  if (id && id.trim()) toRemove.add(id.toLowerCase().trim());
  if (email && email.trim()) toRemove.add(email.toLowerCase().trim());
  if (username && username.trim()) toRemove.add(username.toLowerCase().trim());
  if (fullName && fullName.trim()) toRemove.add(fullName.toLowerCase().trim());
  const updated = current.filter((x) => !toRemove.has(x.toLowerCase().trim()));
  try {
    localStorage.setItem(STORAGE_KEYS.DELETED_ACCOUNTS, JSON.stringify(updated));
  } catch (err) {
    console.error("Erreur unmarkAccountAsDeleted:", err);
  }
}

export function isAccountDeleted(
  id?: string | null,
  email?: string | null,
  username?: string | null,
  fullName?: string | null
): boolean {
  if (!id && !email && !username && !fullName) return false;
  const current = getDeletedAccounts();
  if (!current || current.length === 0) return false;
  const set = new Set(current.map((x) => x.toLowerCase().trim()));
  if (id && set.has(id.toLowerCase().trim())) return true;
  if (email && set.has(email.toLowerCase().trim())) return true;
  if (username && set.has(username.toLowerCase().trim())) return true;
  if (fullName && set.has(fullName.toLowerCase().trim())) return true;
  return false;
}

// === GESTION DES PROFESSEURS (L'ADMIN PEUT TOUT AJOUTER / MODIFIER) ===
export function getStoredProfesseurs(): Professeur[] {
  let list = getStorageItem<Professeur[]>(STORAGE_KEYS.PROFESSEURS, MOCK_PROFESSEURS);

  // Migration automatique de l'ancien M. Diop vers El Hadji Mamour Seynabou Diop
  const mamourOfficial = MOCK_PROFESSEURS.find((p) => p.username === "mamour") || {
    id: "prof-mamour",
    user_id: 14,
    email: "mamour@has.sn",
    username: "mamour",
    password: "professeur",
    prenom: "El Hadji Mamour Seynabou",
    nom: "Diop",
    full_name: "El Hadji Mamour Seynabou Diop",
    role: "professeur",
    phone: "+221 77 668 89 77",
    matricule: "PROF008",
    filiere_id: "33333333-3333-3333-3333-333333333333",
    classe_id: null,
    bio: "Étudiant spécialiste en Économie, Finance des entreprises et Gestion financière pour la filière MIASS.",
    specialite: "Economie",
    avatar_url: null,
    photo: null,
    is_active: true,
    created_at: "2024-01-15T08:00:00Z",
    updated_at: "2026-09-01T08:00:00Z",
    niveaux: ["L1", "L2"],
    classes: ["L1 MIASS", "L2 MIASS"],
    matieres: [
      { id: 26, nom: "Finance des entreprises", code: "MAT026", niveau: "L1", classes: ["L1 MIASS"] },
      { id: 14, nom: "Economie Générale", code: "MAT014", niveau: "L1", classes: ["L1 MIASS"] },
      { id: 8, nom: "Economie", code: "MAT008", niveau: "L2", classes: ["L2 MIASS"] },
    ],
  };

  let migrated = false;
  const jpOfficial = MOCK_PROFESSEURS.find((p) => p.username === "jp");
  list = list.map((p) => {
    if (
      p.id === "prof-m-diop" ||
      p.email?.toLowerCase() === "diop@halil-academie.com" ||
      p.full_name?.toLowerCase() === "m. diop" ||
      (p.nom?.toLowerCase() === "diop" && (!p.prenom || p.prenom.trim() === "M."))
    ) {
      migrated = true;
      return {
        ...mamourOfficial,
        ...p,
        id: "prof-mamour",
        full_name: "El Hadji Mamour Seynabou Diop",
        prenom: "El Hadji Mamour Seynabou",
        nom: "Diop",
        username: "mamour",
        email: "mamour@has.sn",
        specialite: "Economie",
      };
    }
    if (
      jpOfficial &&
      (p.id === "prof-jp-ndong" ||
        p.username === "jp" ||
        p.email?.toLowerCase() === "jp.ndong@halil-academie.com" ||
        p.full_name === "Jp" ||
        p.full_name === "Jean Pierre Ndong (JP)")
    ) {
      migrated = true;
      return {
        ...jpOfficial,
        ...p,
        id: jpOfficial.id,
        email: jpOfficial.email,
        username: "jp",
        password: jpOfficial.password || "professeur",
        prenom: "Jean Pierre",
        nom: "Ndong",
        full_name: "Jean Pierre Ndong",
        bio: jpOfficial.bio,
      };
    }
    if (p.bio && /enseignant[- ]chercheur/i.test(p.bio)) {
      migrated = true;
      return {
        ...p,
        bio: p.bio
          .replace(/Enseignant[- ]chercheur/g, "Étudiant spécialiste")
          .replace(/enseignant[- ]chercheur/g, "étudiant spécialiste"),
      };
    }
    return p;
  });

  // Fusionner les professeurs de référence SAUF ceux qui ont été explicitement supprimés
  const merged = [...list];
  let updated = migrated;
  for (const mockProf of MOCK_PROFESSEURS) {
    const isDeleted = isAccountDeleted(mockProf.id, mockProf.email, mockProf.username, mockProf.full_name);
    if (!isDeleted) {
      const exists = merged.some(
        (p) =>
          p.id?.toLowerCase() === mockProf.id.toLowerCase() ||
          p.full_name?.toLowerCase() === mockProf.full_name?.toLowerCase() ||
          (mockProf.username && p.username?.toLowerCase() === mockProf.username.toLowerCase())
      );
      if (!exists) {
        merged.push(mockProf);
        updated = true;
      }
    }
  }

  // Filtrer impérativement tous les comptes marqués comme supprimés
  const cleaned = merged.filter(
    (p) => !isAccountDeleted(p.id, p.email, p.username, p.full_name)
  );

  if ((updated || cleaned.length !== merged.length) && typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFESSEURS, JSON.stringify(cleaned));
    } catch { }
  }

  return cleaned.map((p) => {
    const normalizedMats = (p.matieres || []).map((pm) =>
      pm.niveau?.toUpperCase() === "NB" ? { ...pm, nom: formatNBSubjectName(pm.nom) } : pm
    );
    const isKalidou =
      p.id?.toLowerCase() === "b3624bdb-2544-4995-989d-fc38e478d256" ||
      p.username?.toLowerCase() === "kalidou";
    if (isKalidou) {
      const hasNbMeca = normalizedMats.some(
        (pm) => String(pm.id) === "nb-5" || pm.code?.toUpperCase() === "MAT031"
      );
      if (!hasNbMeca) {
        const nextMats = [
          ...normalizedMats,
          { id: "nb-5", nom: "Mécanique du point - NB", code: "MAT031", niveau: "NB", classes: ["NB MPI", "NB SML"] },
        ];
        const nextClasses = Array.from(new Set([...(p.classes || []), "NB MPI", "NB SML"]));
        const nextNiveaux = Array.from(new Set([...(p.niveaux || []), "NB"]));
        return {
          ...p,
          matieres: nextMats,
          classes: nextClasses,
          niveaux: nextNiveaux,
          specialite: deduceSpecialiteFromMatieres(nextMats, p.specialite),
        };
      }
    }
    return {
      ...p,
      matieres: normalizedMats,
      specialite: deduceSpecialiteFromMatieres(normalizedMats, p.specialite),
    };
  });
}

export function saveProfesseur(prof: Professeur): void {
  unmarkAccountAsDeleted(prof.id, prof.email, prof.username, prof.full_name);
  const profs = getStoredProfesseurs();
  const normalizedProf = {
    ...prof,
    specialite: deduceSpecialiteFromMatieres(prof.matieres, prof.specialite),
  };
  const index = profs.findIndex(
    (p) =>
      p.id === prof.id ||
      (prof.email && p.email?.toLowerCase() === prof.email.toLowerCase()) ||
      (prof.username && p.username?.toLowerCase() === prof.username.toLowerCase())
  );
  if (index >= 0) {
    profs[index] = normalizedProf;
  } else {
    profs.push(normalizedProf);
  }
  setStorageItem(STORAGE_KEYS.PROFESSEURS, profs);
}

export function deleteProfesseur(
  id: string,
  email?: string | null,
  username?: string | null,
  fullName?: string | null
): void {
  const currentProfs = getStorageItem<Professeur[]>(STORAGE_KEYS.PROFESSEURS, MOCK_PROFESSEURS);
  const target = currentProfs.find(
    (p) =>
      p.id === id ||
      (email && p.email?.toLowerCase() === email.toLowerCase()) ||
      (username && p.username?.toLowerCase() === username.toLowerCase()) ||
      (fullName && p.full_name?.toLowerCase() === fullName.toLowerCase())
  );

  const effId = id || target?.id;
  const effEmail = email || target?.email;
  const effUsername = username || target?.username;
  const effFullName = fullName || target?.full_name;

  markAccountAsDeleted(effId, effEmail, effUsername, effFullName);

  const profs = currentProfs.filter((p) => {
    if (effId && p.id?.toLowerCase() === effId.toLowerCase()) return false;
    if (effEmail && p.email?.toLowerCase() === effEmail.toLowerCase()) return false;
    if (effUsername && p.username?.toLowerCase() === effUsername.toLowerCase()) return false;
    if (effFullName && p.full_name?.toLowerCase() === effFullName.toLowerCase()) return false;
    return true;
  });

  setStorageItem(STORAGE_KEYS.PROFESSEURS, profs);
}

// === GESTION DES ÉTUDIANTS (EFFECTIFS RÉELS - AUCUNE FAUSSE DONNÉE) ===
export const DEFAULT_STUDENTS: Profile[] = [MOCK_STUDENT];

export function getStoredStudents(): Profile[] {
  const list = getStorageItem<Profile[]>(STORAGE_KEYS.STUDENTS, DEFAULT_STUDENTS);
  return list.filter((s) => {
    if (isAccountDeleted(s.id, s.email)) return false;
    // Supprimer tout éventuel résidu de fausse donnée ou mock temporaire
    if (s.id.startsWith("s-l1-") || s.id.startsWith("s-l2-")) return false;
    return true;
  });
}

export function saveStudent(student: Profile): void {
  unmarkAccountAsDeleted(student.id, student.email);
  const list = getStoredStudents();
  const index = list.findIndex((s) => s.id === student.id || s.email === student.email);
  if (index >= 0) {
    list[index] = student;
  } else {
    list.unshift(student);
  }
  setStorageItem(STORAGE_KEYS.STUDENTS, list);
}

export function deleteStudent(
  id: string,
  email?: string | null,
  username?: string | null,
  fullName?: string | null
): void {
  const currentList = getStoredStudents();
  const target = currentList.find(
    (s) =>
      s.id === id ||
      (email && s.email?.toLowerCase() === email.toLowerCase()) ||
      (username && s.username?.toLowerCase() === username.toLowerCase()) ||
      (fullName && s.full_name?.toLowerCase() === fullName.toLowerCase())
  );
  const effId = id || target?.id;
  const effEmail = email || target?.email;
  const effUsername = username || target?.username;
  const effFullName = fullName || target?.full_name;

  markAccountAsDeleted(effId, effEmail, effUsername, effFullName);
  const list = currentList.filter(
    (s) =>
      (!effId || s.id?.toLowerCase() !== effId.toLowerCase()) &&
      (!effEmail || s.email?.toLowerCase() !== effEmail.toLowerCase()) &&
      (!effUsername || s.username?.toLowerCase() !== effUsername.toLowerCase()) &&
      (!effFullName || s.full_name?.toLowerCase() !== effFullName.toLowerCase())
  );
  setStorageItem(STORAGE_KEYS.STUDENTS, list);
}

/**
 * Retourne les étudiants réels inscrits dans les classes ou niveaux enseignés par un professeur.
 */
export function getStudentsForProfesseur(prof: Partial<Professeur>): Profile[] {
  const allStudents = getStoredStudents();
  if (!prof) return [];

  const profClasses = (prof.classes || []).map((c) => c.toUpperCase().replace("-", " "));
  const profNiveaux = (prof.niveaux || []).map((n) => n.toUpperCase());

  return allStudents.filter((stu) => {
    const stuClasseCode = (stu.classe?.code || stu.classe_id || "").toUpperCase().replace("-", " ");
    const stuNiveau = (stu.classe?.niveau || (stuClasseCode.startsWith("L2") ? "L2" : "L1")).toUpperCase();

    const matchClasse = profClasses.some(
      (pc) => pc && (stuClasseCode.includes(pc) || pc.includes(stuClasseCode))
    );
    const matchNiveau = profNiveaux.includes(stuNiveau);

    return matchClasse || (matchNiveau && profClasses.length === 0);
  });
}

// === GESTION DES SALONS DE DISCUSSION (L'ADMIN PEUT EN CRÉER / SUPPRIMER) ===
export function getStoredSalons(): ChatSalon[] {
  return getStorageItem<ChatSalon[]>(STORAGE_KEYS.SALONS, DEFAULT_SALONS);
  const stored = getStorageItem<ChatSalon[]>(STORAGE_KEYS.SALONS, DEFAULT_SALONS);
  const missingDefaults = DEFAULT_SALONS.filter((ds) => !stored.some((s) => s.id === ds.id));
  return missingDefaults.length > 0 ? [...missingDefaults, ...stored] : stored;
}

export function saveSalon(salon: ChatSalon): void {
  const salons = getStoredSalons();
  const index = salons.findIndex((s) => s.id === salon.id);
  if (index >= 0) {
    salons[index] = salon;
  } else {
    salons.push(salon);
  }
  setStorageItem(STORAGE_KEYS.SALONS, salons);
}

export function deleteSalon(id: string): void {
  const salons = getStoredSalons().filter((s) => s.id !== id);
  setStorageItem(STORAGE_KEYS.SALONS, salons);
}

/**
 * Filtre les salons accessibles à un utilisateur selon son rôle, son niveau et sa classe.
 * L'administrateur et l'enseignant accèdent à tous les salons.
 * L'étudiant ne peut accéder QU'AU salon de son propre niveau (NB, L1 ou L2) / classe.
 */
export function getAccessibleSalons(
  role?: UserRole,
  userNiveau?: string,
  userClasseCode?: string
): ChatSalon[] {
  const stored = getStoredSalons();
  const all = stored.length > 0 ? stored : DEFAULT_SALONS;

  // Admins and professors see all salons
  if (role === "admin" || role === "professeur") return all;

  // Students only see the salon matching their own level/class
  if (role === "etudiant") {
    const classeNorm = normalizeClasseCode(userClasseCode);
    const niveau = (
      userNiveau ||
      (classeNorm.startsWith("NB") ? "NB" : classeNorm.startsWith("L2") ? "L2" : "L1")
    ).toUpperCase();

    const filtered = all.filter((s) => {
      if (s.type === "classe" && s.classe) {
        const sClasseNorm = normalizeClasseCode(s.classe);
        if (classeNorm) return sClasseNorm === classeNorm;
        return sClasseNorm.startsWith(niveau);
      }
      if (s.niveau) return s.niveau.toUpperCase() === niveau;
      return s.id.toLowerCase().includes(niveau.toLowerCase());
    });

    if (filtered.length > 0) return filtered;
    return DEFAULT_SALONS.filter((d) => d.niveau?.toUpperCase() === niveau);
  }

  return all;
}

  /**
   * Filtre les professeurs pour un étudiant selon sa classe et son niveau.
   * Un étudiant de L1 MPI ne verra que les professeurs qui enseignent en L1 MPI !
   */
  export function getAccessibleProfesseurs(
    userNiveau?: string,
    userClasse?: string
  ): Professeur[] {
    const allProfs = getStoredProfesseurs();
    if (!userClasse && !userNiveau) return allProfs;

    const targetNiveau = (userNiveau || "L1").toUpperCase();
    const targetClasse = (userClasse || "L1 MPI").toUpperCase().replace("-", " ");

    return allProfs.filter((prof) => {
      // Vérifier si le prof a au moins une matière enseignée dans la classe ou le niveau de l'étudiant
      const teachesClasse = prof.classes.some((c) => {
        const normalized = c.toUpperCase().replace("-", " ");
        return normalized === targetClasse || targetClasse.includes(normalized) || normalized.includes(targetClasse);
      });

      const teachesNiveau = prof.niveaux.some((n) => n.toUpperCase() === targetNiveau);

      const teachesMatiereInClasse = prof.matieres?.some((m) => {
        const matchNiv = m.niveau.toUpperCase() === targetNiveau;
        const matchCls = m.classes?.some((mc) => {
          const norm = mc.toUpperCase().replace("-", " ");
          return norm === targetClasse || targetClasse.includes(norm) || norm.includes(targetClasse);
        });
        return matchCls || matchNiv;
      });

      return teachesClasse || teachesMatiereInClasse || (teachesNiveau && !prof.classes.length);
    });
  }

  // === GESTION DE LA MESSAGERIE DIRECTE RÉELLE (PAS DE FAUSSES DONNÉES) ===
  export function getStoredDirectMessages(): Message[] {
    return getStorageItem<Message[]>(STORAGE_KEYS.MESSAGES, []);
  }

  export function saveDirectMessage(msg: Message): void {
    const list = getStoredDirectMessages();
    list.unshift(msg);
    setStorageItem(STORAGE_KEYS.MESSAGES, list);
  }

  export function markDirectMessageRead(id: string): void {
    const list = getStoredDirectMessages();
    const updated = list.map((m) => (m.id === id ? { ...m, is_read: true } : m));
    setStorageItem(STORAGE_KEYS.MESSAGES, updated);
  }

  // === GÉNÉRATEUR DE LIENS GOOGLE MEET (https://meet.google.com/xxx-xxxx-xxx) STRICTEMENT QUE DES LETTRES ===
  export function generateMeetLink(): string {
    // Purement des lettres minuscules de a à z (aucun chiffre)
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const seg = (n: number) =>
      Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `https://meet.google.com/${seg(3)}-${seg(4)}-${seg(3)}`;
  }

  // Convertit un fichier téléversé en Data URL Base64 pour persistance permanente dans le navigateur
  export function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  // === GESTION DES FILIÈRES (PERSISTÉ EN LOCALSTORAGE - 3 FILIÈRES OFFICIELLES) ===
  export function getStoredFilieres(): Filiere[] {
    const list = getStorageItem<Filiere[]>(STORAGE_KEYS.FILIERES, MOCK_FILIERES);
    // Filtrer impérativement toute ancienne trace de PRÉPA
    const cleaned = list.filter((f) => f.code !== "PRÉPA" && f.id !== "44444444-4444-4444-4444-444444444444");
    return cleaned.length > 0 ? cleaned : MOCK_FILIERES;
  }

  export function saveFiliere(filiere: Filiere): void {
    const list = getStoredFilieres();
    const index = list.findIndex((f) => f.id === filiere.id);
    if (index >= 0) {
      list[index] = filiere;
    } else {
      list.unshift(filiere);
    }
    setStorageItem(STORAGE_KEYS.FILIERES, list);
  }

  export function deleteFiliere(id: string): void {
    const list = getStoredFilieres().filter((f) => f.id !== id);
    setStorageItem(STORAGE_KEYS.FILIERES, list);
  }

  // === GESTION DES CLASSES (PERSISTÉ EN LOCALSTORAGE) ===
  export function getStoredClasses(): Classe[] {
    const stored = getStorageItem<Classe[]>(STORAGE_KEYS.CLASSES, MOCK_CLASSES);
    const missing = MOCK_CLASSES.filter(
      (dc) => !stored.some((c) => c.id === dc.id || normalizeClasseCode(c.code) === normalizeClasseCode(dc.code))
    );
    return missing.length > 0 ? [...stored, ...missing] : stored;
  }

  export function saveClasse(cls: Classe): void {
    const list = getStoredClasses();
    const index = list.findIndex((c) => c.id === cls.id);
    if (index >= 0) {
      list[index] = cls;
    } else {
      list.unshift(cls);
    }
    setStorageItem(STORAGE_KEYS.CLASSES, list);
  }

  export function deleteClasse(id: string): void {
    const list = getStoredClasses().filter((c) => c.id !== id);
    setStorageItem(STORAGE_KEYS.CLASSES, list);
  }

  // === GESTION DES MATIÈRES (PERSISTÉ EN LOCALSTORAGE AVEC CLASSES CONCERNÉES ET PROFESSEUR) ===
  export function getStoredMatieres(): Matiere[] {
    const list = getStorageItem<Matiere[]>(STORAGE_KEYS.MATIERES, MOCK_MATIERES);
    const inferNiveauFromClasses = (clsList?: string[] | null): "NB" | "L2" | "L1" => {
      const normalized = (clsList || []).map((c) => normalizeClasseCode(c));
      if (normalized.some((c) => c.startsWith("NB"))) return "NB";
      if (normalized.some((c) => c.startsWith("L2"))) return "L2";
      return "L1";
    };

    // Synchroniser automatiquement avec les matières officielles de référence si manquantes (en distinguant le niveau NB vs L1/L2)
    const missingDefaults = MOCK_MATIERES.filter(
      (dm) =>
        !list.some(
          (m) =>
            m.id === dm.id ||
            (m.name.toLowerCase() === dm.name.toLowerCase() &&
              (m.niveau || inferNiveauFromClasses(m.classes)) === (dm.niveau || "L1"))
        )
    );
    const fullList = missingDefaults.length > 0 ? [...list, ...missingDefaults] : list;
    const profs = getStoredProfesseurs();

    return fullList.map((m, idx) => {
      const mNiveau = m.niveau || inferNiveauFromClasses(m.classes);
      const defaultM =
        MOCK_MATIERES.find((dm) => dm.id === m.id) ||
        MOCK_MATIERES.find(
          (dm) => dm.name.toLowerCase() === m.name.toLowerCase() && (dm.niveau || "L1") === mNiveau
        ) ||
        MOCK_MATIERES.find((dm) => dm.name.toLowerCase() === m.name.toLowerCase());
      const code = m.code?.startsWith("MAT") ? m.code : (defaultM?.code || `MAT${String(idx + 1).padStart(3, "0")}`);
      const classes = m.classes && m.classes.length > 0 ? m.classes : (defaultM?.classes || ["L1-MPI"]);
      const resolvedNiveau = m.niveau || defaultM?.niveau || inferNiveauFromClasses(classes);

      // Respecter strictement le professeur choisi explicitement sur la matière
      const defaultByLevel = MOCK_MATIERES.find(
        (dm) =>
          dm.id === m.id ||
          (dm.name.toLowerCase() === m.name.toLowerCase() && (dm.niveau || "L1") === resolvedNiveau)
      );
      const targetProfId = m.professeur_id !== undefined ? m.professeur_id : defaultByLevel?.professeur_id;
      let assignedProf = targetProfId ? profs.find((p) => p.id === targetProfId) : undefined;
      if (!assignedProf && m.professeur_id === undefined) {
        assignedProf = profs.find((p) =>
          p.matieres?.some(
            (pm) =>
              pm.code === code ||
              (pm.nom.toLowerCase() === m.name.toLowerCase() && (pm.niveau || "L1") === resolvedNiveau)
          )
        );
      }

      const normalizedName = resolvedNiveau === "NB" ? formatNBSubjectName(defaultByLevel?.name || m.name) : m.name;

      return {
        ...m,
        name: normalizedName,
        code,
        classes,
        niveau: resolvedNiveau,
        professeur_id: assignedProf?.id ?? targetProfId ?? null,
        professeur: assignedProf || null,
      };
    });
  }

  export function saveMatiere(mat: Matiere): void {
    const list = getStorageItem<Matiere[]>(STORAGE_KEYS.MATIERES, MOCK_MATIERES);
    const fullList = [
      ...list,
      ...MOCK_MATIERES.filter(
        (dm) =>
          !list.some(
            (m) =>
              m.id === dm.id ||
              (m.name.toLowerCase() === dm.name.toLowerCase() && (m.niveau || "L1") === (dm.niveau || "L1"))
          )
      ),
    ];
    const index = fullList.findIndex((m) => m.id === mat.id);
    if (index >= 0) {
      fullList[index] = mat;
    } else {
      fullList.unshift(mat);
    }
    setStorageItem(STORAGE_KEYS.MATIERES, fullList);

    // Synchroniser l'enseignant assigné sans toucher aux matières d'autres niveaux
    const profs = getStoredProfesseurs();
    const matNiveau = mat.niveau || "L1";
    const updatedProfs = profs.map((p) => {
      const isTarget = Boolean(mat.professeur_id && p.id === mat.professeur_id);
      const currentMatieres = p.matieres || [];
      const alreadyHas = currentMatieres.some(
        (pm) => pm.code === mat.code || (pm.nom.toLowerCase() === mat.name.toLowerCase() && (pm.niveau || "L1") === matNiveau)
      );

      if (isTarget) {
        const newMatiereItem: MatiereAssignee = {
          id: mat.id,
          nom: mat.name,
          code: mat.code,
          niveau: matNiveau,
          classes: mat.classes || [],
        };
        const nextMatieres = alreadyHas
          ? currentMatieres.map((pm) =>
            pm.code === mat.code || (pm.nom.toLowerCase() === mat.name.toLowerCase() && (pm.niveau || "L1") === matNiveau)
              ? newMatiereItem
              : pm
          )
          : [...currentMatieres, newMatiereItem];

        const combinedClasses = Array.from(new Set([...p.classes, ...(mat.classes || [])]));
        const combinedNiveaux = Array.from(new Set([...p.niveaux, matNiveau]));

        return {
          ...p,
          matieres: nextMatieres,
          classes: combinedClasses,
          niveaux: combinedNiveaux,
          specialite: deduceSpecialiteFromMatieres(nextMatieres, p.specialite),
        };
      }

      const filtered = currentMatieres.filter(
        (pm) =>
          !(
            pm.code === mat.code ||
            (pm.nom.toLowerCase() === mat.name.toLowerCase() && (pm.niveau || "L1") === matNiveau)
          )
      );
      return {
        ...p,
        matieres: filtered,
        specialite: deduceSpecialiteFromMatieres(filtered, p.specialite),
      };
    });
    setStorageItem(STORAGE_KEYS.PROFESSEURS, updatedProfs);
  }

  export function deleteMatiere(id: string): void {
    const list = getStoredMatieres().filter((m) => m.id !== id);
    setStorageItem(STORAGE_KEYS.MATIERES, list);
  }

  /**
   * Génère automatiquement le prochain code matière au format MAT001, MAT002...
   */
  export function getNextMatiereCode(): string {
    const matieres = getStoredMatieres();
    const existingCodes = new Set(matieres.map((m) => m.code?.toUpperCase().trim()));
    let count = 1;
    while (existingCodes.has(`MAT${String(count).padStart(3, "0")}`)) {
      count++;
    }
    return `MAT${String(count).padStart(3, "0")}`;
  }

  export function normalizeClasseCode(code?: string | null): string {
    if (!code) return "";
    return code.toUpperCase().replace(/[\s\-_]/g, "");
  }

  /**
   * Vérifie avec une tolérance absolue si un cours concerne un étudiant selon sa classe (ou son niveau).
   * Résout définitivement tout décalage d'espaces ("L1 MPI"), de tirets ("L1-MPI") ou de majuscules.
   */
  export function isCourseConcernedForStudent(
    course: Cours,
    userClasseCode?: string,
    userNiveau?: string
  ): boolean {
    if (!userClasseCode && !userNiveau) return true;

    const targetCodeNorm = normalizeClasseCode(userClasseCode);
    const targetNiveau = (
      userNiveau ||
      (targetCodeNorm.startsWith("NB") ? "NB" : targetCodeNorm.startsWith("L2") ? "L2" : "L1")
    ).toUpperCase();

    const matNiveau = (course.matiere?.niveau || "").toUpperCase();
    const clsNiveau = (course.classe?.niveau || "").toUpperCase();
    const courseExplicitClasses = (course.classes || []).map(normalizeClasseCode).filter(Boolean);
    const classesNiveau = courseExplicitClasses.some((c) => c.startsWith("NB"))
      ? "NB"
      : courseExplicitClasses.some((c) => c.startsWith("L2"))
        ? "L2"
        : courseExplicitClasses.some((c) => c.startsWith("L1"))
          ? "L1"
          : "";

    // Priorité au niveau de la matière, puis aux classes explicites du cours, puis seulement au fallback classe.niveau
    const explicitNiveau = matNiveau || classesNiveau || clsNiveau;

    // 0. Cloisonnement strict du niveau explicite (un cours L1/L2 ne doit jamais fuiter dans NB et inversement)
    if (explicitNiveau && explicitNiveau !== targetNiveau) {
      return false;
    }

    // 1. Classes spécifiées sur le cours ou sur sa matière
    const rawClasses = [
      ...(course.classes || []),
      ...(course.matiere?.classes || []),
      ...(course.classe?.code ? [course.classe.code] : []),
    ];
    const normalizedClasses = rawClasses.map(normalizeClasseCode).filter(Boolean);

    // 2. Si des classes cibles existent, cloisonnement strict par niveau (NB / L1 / L2) puis par filière
    if (normalizedClasses.length > 0) {
      if (
        targetNiveau === "NB" &&
        explicitNiveau !== "NB" &&
        normalizedClasses.some((c) => c.startsWith("L1") || c.startsWith("L2"))
      ) {
        return false;
      }

      const levelClasses = normalizedClasses.filter((c) => c.startsWith(targetNiveau));
      if (levelClasses.length === 0) return false;

      const hasFiliereInTarget = ["MPI", "SML", "MIASS"].some((f) => targetCodeNorm.includes(f));
      const hasSpecificFiliereInCourse = levelClasses.some((c) =>
        ["MPI", "SML", "MIASS"].some((f) => c.includes(f))
      );

      if (hasFiliereInTarget && hasSpecificFiliereInCourse) {
        return levelClasses.some((c) => c === targetCodeNorm || c === targetNiveau);
      }
      return true;
    }

    return true;
  }


  // Emploi du temps officiel HAS (Un seul EDT par promotion L1 et L2, filières différenciées)
  // Tous les cours officiels de HAS sont dispensés en soirée sur le créneau 21h00 - 23h00
  export const DEFAULT_SEANCES_EDT: SeanceEDT[] = [
    // --- PROMOTION LICENCE 1 (Semestre 2 - Cours Officiels en Ligne) ---
    {
      id: "seance-has-l1-analyse2-lundi",
      classe_id: "promo-l1",
      classe_nom: "Licence 1",
      semestre: "Semestre 2",
      jour: "Lundi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Analyse 2",
      matiere_code: "MAT015",
      professeur_nom: "Papa Ibrahima Samb",
      professeur_id: "4ca84133-856c-4e87-8ca5-31eabe0fcc23",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L1",
      filieres: ["MPI", "SML", "MIASS"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l1-magneto",
      classe_id: "promo-l1",
      classe_nom: "Licence 1",
      semestre: "Semestre 2",
      jour: "Mardi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Magnétostatique",
      matiere_code: "MAT025",
      professeur_nom: "Ndiogou Ndiaye",
      professeur_id: "25013b47-9a78-4f97-8552-977450abdad2",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L1",
      filieres: ["MPI", "SML"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l1-langage-c",
      classe_id: "promo-l1",
      classe_nom: "Licence 1",
      semestre: "Semestre 2",
      jour: "Mercredi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Langage C",
      matiere_code: "MAT019",
      professeur_nom: "Pape Thiam",
      professeur_id: "5bfff82c-62a6-48d4-801f-9e9ac5421df5",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L1",
      filieres: ["MPI"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l1-finance",
      classe_id: "promo-l1",
      classe_nom: "Licence 1",
      semestre: "Semestre 2",
      jour: "Mercredi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Finance des entreprises",
      matiere_code: "MAT026",
      professeur_nom: "El Hadji Mamour Seynabou Diop",
      professeur_id: "prof-mamour",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L1",
      filieres: ["MIASS"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l1-algebre2-vendredi",
      classe_id: "promo-l1",
      classe_nom: "Licence 1",
      semestre: "Semestre 2",
      jour: "Vendredi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Algèbre 2",
      matiere_code: "MAT016",
      professeur_nom: "Papa Ibrahima Samb",
      professeur_id: "4ca84133-856c-4e87-8ca5-31eabe0fcc23",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L1",
      filieres: ["MPI", "SML", "MIASS"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },

    // --- PROMOTION LICENCE 2 (Semestre 4 - Cours Officiels en Ligne) ---
    {
      id: "seance-has-l2-compta-lundi",
      classe_id: "promo-l2",
      classe_nom: "Licence 2",
      semestre: "Semestre 4",
      jour: "Lundi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Comptabilité Financière",
      matiere_code: "MAT027",
      professeur_nom: "El Hadji Mamour Seynabou Diop",
      professeur_id: "prof-mamour",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L2",
      filieres: ["MIASS"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l2-analyse4",
      classe_id: "promo-l2",
      classe_nom: "Licence 2",
      semestre: "Semestre 4",
      jour: "Mardi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Analyse 4",
      matiere_code: "MAT021",
      professeur_nom: "Papa Ibrahima Samb",
      professeur_id: "4ca84133-856c-4e87-8ca5-31eabe0fcc23",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L2",
      filieres: ["MIASS", "MPI"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l2-proba",
      classe_id: "promo-l2",
      classe_nom: "Licence 2",
      semestre: "Semestre 4",
      jour: "Jeudi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Probabilité",
      matiere_code: "MAT020",
      professeur_nom: "Papa Ibrahima Samb",
      professeur_id: "4ca84133-856c-4e87-8ca5-31eabe0fcc23",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L2",
      filieres: ["MIASS", "MPI"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l2-chimie-org",
      classe_id: "promo-l2",
      classe_nom: "Licence 2",
      semestre: "Semestre 4",
      jour: "Jeudi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Chimie Organique",
      matiere_code: "MAT023",
      professeur_nom: "Ndiogou Ndiaye",
      professeur_id: "25013b47-9a78-4f97-8552-977450abdad2",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L2",
      filieres: ["SML"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l2-chimie-inorg",
      classe_id: "promo-l2",
      classe_nom: "Licence 2",
      semestre: "Semestre 4",
      jour: "Samedi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Chimie Inorganique",
      matiere_code: "MAT024",
      professeur_nom: "Ndiogou Ndiaye",
      professeur_id: "25013b47-9a78-4f97-8552-977450abdad2",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L2",
      filieres: ["SML"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },
    {
      id: "seance-has-l2-electromag",
      classe_id: "promo-l2",
      classe_nom: "Licence 2",
      semestre: "Semestre 4",
      jour: "Dimanche",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Électromagnétismes",
      matiere_code: "MAT022",
      professeur_nom: "Ndiogou Ndiaye",
      professeur_id: "25013b47-9a78-4f97-8552-977450abdad2",
      type_seance: "COURS",
      meet_url: null,
      niveau: "L2",
      filieres: ["MPI"],
      created_at: "2026-10-19T17:00:00.000Z",
      updated_at: "2026-10-19T17:00:00.000Z",
    },

    // --- PROMOTION NOUVEAUX BACHELIERS (Programme intensif de démarrage) ---
    {
      id: "seance-has-nb-algo-lundi",
      classe_id: "promo-nb",
      classe_nom: "Nouveaux Bacheliers",
      semestre: "Session Préparatoire",
      jour: "Lundi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Algorithme et programmation - NB",
      matiere_code: "MAT011",
      professeur_nom: "Ibrahima Anne",
      professeur_id: "32e74ddd-3e79-410a-8a87-4bfdff1fc099",
      type_seance: "COURS",
      meet_url: null,
      niveau: "NB",
      filieres: ["MPI", "SML", "MIASS"],
      created_at: "2026-11-27T12:00:00.000Z",
      updated_at: "2026-11-27T12:00:00.000Z",
    },
    {
      id: "seance-has-nb-analyse1-mercredi",
      classe_id: "promo-nb",
      classe_nom: "Nouveaux Bacheliers",
      semestre: "Session Préparatoire",
      jour: "Mercredi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Analyse 1 - NB",
      matiere_code: "MAT009",
      professeur_nom: "Papa Ibrahima Samb",
      professeur_id: "4ca84133-856c-4e87-8ca5-31eabe0fcc23",
      type_seance: "COURS",
      meet_url: null,
      niveau: "NB",
      filieres: ["MPI", "SML", "MIASS"],
      created_at: "2026-11-27T12:00:00.000Z",
      updated_at: "2026-11-27T12:00:00.000Z",
    },
    {
      id: "seance-has-nb-electricite-vendredi",
      classe_id: "promo-nb",
      classe_nom: "Nouveaux Bacheliers",
      semestre: "Session Préparatoire",
      jour: "Vendredi",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Electricité - NB",
      matiere_code: "MAT013",
      professeur_nom: "Ndiogou Ndiaye",
      professeur_id: "25013b47-9a78-4f97-8552-977450abdad2",
      type_seance: "COURS",
      meet_url: null,
      niveau: "NB",
      filieres: ["MPI", "SML"], // HORS MIASS
      created_at: "2026-11-27T12:00:00.000Z",
      updated_at: "2026-11-27T12:00:00.000Z",
    },
    {
      id: "seance-has-nb-economie-dimanche",
      classe_id: "promo-nb",
      classe_nom: "Nouveaux Bacheliers",
      semestre: "Session Préparatoire",
      jour: "Dimanche",
      heure_debut: "21:00",
      heure_fin: "23:00",
      matiere_nom: "Economie - NB",
      matiere_code: "MAT014",
      professeur_nom: "Jean Pierre Ndong",
      professeur_id: "33787d28-ede4-4bc1-aa39-689241d3d817",
      type_seance: "COURS",
      meet_url: null,
      niveau: "NB",
      filieres: ["MIASS"], // MIASS only
      created_at: "2026-11-27T12:00:00.000Z",
      updated_at: "2026-11-27T12:00:00.000Z",
    },
  ];

  export function getDeletedSeanceIds(): string[] {
    return getStorageItem<string[]>(STORAGE_KEYS.DELETED_SEANCES, []);
  }

  export function markSeanceAsDeleted(id: string): void {
    if (typeof window === "undefined") return;
    const current = getDeletedSeanceIds();
    if (!current.includes(id)) {
      const next = [...current, id];
      try {
        localStorage.setItem(STORAGE_KEYS.DELETED_SEANCES, JSON.stringify(next));
      } catch { }
    }
  }

  export function unmarkSeanceAsDeleted(id: string): void {
    if (typeof window === "undefined") return;
    const current = getDeletedSeanceIds();
    const next = current.filter((x) => x !== id);
    try {
      localStorage.setItem(STORAGE_KEYS.DELETED_SEANCES, JSON.stringify(next));
    } catch { }
  }

  export function getStoredMeetLinks(): Record<string, string> {
    return getStorageItem<Record<string, string>>(STORAGE_KEYS.MEET_LINKS, {});
  }

  export function saveMeetLink(seanceId: string, meetUrl?: string | null): void {
    if (typeof window === "undefined") return;
    const current = getStoredMeetLinks();
    let cleanMeet: string | null = null;
    if (meetUrl && meetUrl.trim()) {
      cleanMeet = meetUrl.trim();
      if (
        cleanMeet !== "has-protected://meet" &&
        !cleanMeet.startsWith("http://") &&
        !cleanMeet.startsWith("https://")
      ) {
        cleanMeet = `https://${cleanMeet}`;
      }
      current[seanceId] = cleanMeet;
    } else {
      delete current[seanceId];
    }
    setStorageItem(STORAGE_KEYS.MEET_LINKS, current);

    // Mettre à jour immédiatement la séance dans SEANCES_EDT local
    const seances = getStorageItem<SeanceEDT[]>(STORAGE_KEYS.SEANCES_EDT, []);
    if (Array.isArray(seances) && seances.length > 0) {
      const updated = seances.map((s) => (s.id === seanceId ? { ...s, meet_url: cleanMeet } : s));
      setStorageItem(STORAGE_KEYS.SEANCES_EDT, updated);
    }
  }

  /**
   * Synchronise en temps réel la création ou suppression d'un lien Meet par un enseignant
   */
  export async function syncSeanceMeetToServer(
    seanceId: string,
    meetUrl: string | null,
    userEmail?: string
  ): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      await fetch("/api/academic/seances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seanceId,
          meetUrl,
          adminEmail: userEmail || "professeur@has.sn",
          isProfAction: true,
        }),
      });
    } catch { }
  }

  /**
   * Supprime tous les liens Google Meet de toutes les séances.
   * Les professeurs les créeront au moment voulu (1h avant leur cours).
   */
  export async function clearAllMeetLinks(adminEmail?: string): Promise<void> {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEYS.MEET_LINKS);
        localStorage.setItem(STORAGE_KEYS.MEET_LINKS, "{}");
        const list = getStoredSeancesEDT();
        const cleaned = list.map((s) => ({ ...s, meet_url: null }));
        setStorageItem(STORAGE_KEYS.SEANCES_EDT, cleaned);
        setStorageItem(STORAGE_KEYS.MEET_LINKS, {});
        window.dispatchEvent(new Event("has_academic_storage_updated"));
      } catch { }

      try {
        await fetch("/api/academic/seances", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clearAllMeets: true,
            adminEmail: adminEmail || "direction@halil-academie.com",
          }),
        });
      } catch { }
    }
  }

  // Purge automatique pour réinitialiser le cache EDT obsolète sur tous les navigateurs étudiants & profs
  if (typeof window !== "undefined") {
    try {
      const PURGE_FLAG = "has_edt_sync_v10_nb_permanent";
      if (!localStorage.getItem(PURGE_FLAG)) {
        localStorage.setItem(PURGE_FLAG, "true");
        localStorage.removeItem(STORAGE_KEYS.MEET_LINKS);
        localStorage.setItem(STORAGE_KEYS.MEET_LINKS, "{}");
        localStorage.removeItem(STORAGE_KEYS.DELETED_SEANCES);
        localStorage.setItem(STORAGE_KEYS.DELETED_SEANCES, "[]");
        localStorage.setItem(STORAGE_KEYS.SEANCES_EDT, JSON.stringify(DEFAULT_SEANCES_EDT));
      }
    } catch { }
  }

  function ensureDefaultNBSeances(list: SeanceEDT[], deletedSet: Set<string>): void {
    const nbDefaults = DEFAULT_SEANCES_EDT.filter((s) => s.niveau === "NB" && !deletedSet.has(s.id));
    if (!list.some((s) => s.niveau === "NB")) {
      nbDefaults.forEach((nb) => list.push({ ...nb }));
    }
  }

  export function getStoredSeancesEDT(): SeanceEDT[] {
    const deletedSet = new Set(getDeletedSeanceIds());
    const list = getStorageItem<SeanceEDT[]>(STORAGE_KEYS.SEANCES_EDT, []);
    const meetLinks = getStoredMeetLinks();

    const baseList = list && Array.isArray(list) && list.length > 0 ? list : DEFAULT_SEANCES_EDT;

    // Nettoyer les anciens mocks obsolètes et les séances explicitement supprimées
    const obsoleteIds = new Set([
      "seance-has-l2-magneto",
      "seance-has-l2-analyse3",
      "seance-has-l1-electricite",
      "seance-has-l1-economie",
      "seance-has-l1-partage-info",
      "seance-has-l2-partage-info",
      "seance-has-nb-mecanique-mercredi",
    ]);

    const filtered = baseList
      .filter((s) => !obsoleteIds.has(s.id) && !deletedSet.has(s.id))
      .map(normalizeNBSeance);

    // Garantir que les séances fixes Nouveaux Bacheliers (NB) ne disparaissent jamais du cache local
    ensureDefaultNBSeances(filtered, deletedSet);

    // Migrer M. Diop et préserver les liens Meet configurés
    for (const s of filtered) {
      if (
        s.professeur_nom?.toLowerCase() === "m. diop" ||
        s.professeur_id === "prof-m-diop" ||
        (s.matiere_nom?.toLowerCase().includes("finance") && (!s.professeur_nom || s.professeur_nom.toLowerCase().includes("diop")))
      ) {
        s.professeur_nom = "El Hadji Mamour Seynabou Diop";
        s.professeur_id = "prof-mamour";
      }

      if (
        s.professeur_id === "prof-jp-ndong" ||
        s.professeur_nom === "Jp" ||
        s.professeur_nom === "Jean Pierre Ndong (JP)"
      ) {
        s.professeur_nom = "Jean Pierre Ndong";
        s.professeur_id = "33787d28-ede4-4bc1-aa39-689241d3d817";
      }

      const saved = meetLinks[s.id];
      if (saved && typeof saved === "string" && saved.trim()) {
        s.meet_url = saved.trim();
      }
    }

    return filtered;
  }

  export function resetDefaultSeancesEDT(): SeanceEDT[] {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEYS.DELETED_SEANCES);
      } catch { }
    }
    setStorageItem(STORAGE_KEYS.SEANCES_EDT, DEFAULT_SEANCES_EDT);
    return DEFAULT_SEANCES_EDT;
  }

  export function saveSeanceEDT(seance: SeanceEDT, adminEmail?: string): void {
    unmarkSeanceAsDeleted(seance.id);

    let cleanMeet = seance.meet_url ? seance.meet_url.trim() : null;
    if (
      cleanMeet &&
      cleanMeet !== "has-protected://meet" &&
      !cleanMeet.startsWith("http://") &&
      !cleanMeet.startsWith("https://")
    ) {
      cleanMeet = `https://${cleanMeet}`;
    }
    const cleanSeance: SeanceEDT = {
      ...seance,
      meet_url: cleanMeet,
      updated_at: seance.updated_at || new Date().toISOString(),
    };

    // Mémoriser de façon persistante dans le stockage protégé des liens Meet
    saveMeetLink(cleanSeance.id, cleanMeet);

    const list = getStoredSeancesEDT();
    const index = list.findIndex((s) => s.id === cleanSeance.id);
    if (index >= 0) {
      list[index] = cleanSeance;
    } else {
      list.push(cleanSeance);
    }
    setStorageItem(STORAGE_KEYS.SEANCES_EDT, list);
    pushSeancesToServer(list, adminEmail);
  }

  export function deleteSeanceEDT(id: string, adminEmail?: string): void {
    markSeanceAsDeleted(id);
    const list = getStoredSeancesEDT().filter((s) => s.id !== id);
    setStorageItem(STORAGE_KEYS.SEANCES_EDT, list);
    pushSeancesToServer(list, adminEmail);
    pushDeletionToServer(id, adminEmail);
  }

  export async function pushDeletionToServer(deletedId: string, adminEmail?: string): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      await fetch("/api/academic/seances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deletedId, adminEmail: adminEmail || "direction@halil-academie.com" }),
      });
    } catch { }
  }

  /**
   * Envoie la liste des séances au serveur pour partage instantané avec tous les comptes
   */
  export async function pushSeancesToServer(
    seances: SeanceEDT[],
    adminEmail?: string,
    slots?: Record<"L1" | "L2", string[]>
  ): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      let slotsToSend = slots;
      if (!slotsToSend) {
        try {
          const rawL1 = localStorage.getItem("has_edt_slots_L1");
          const rawL2 = localStorage.getItem("has_edt_slots_L2");
          slotsToSend = {
            L1: rawL1 ? JSON.parse(rawL1) : ["21:00–23:00"],
            L2: rawL2 ? JSON.parse(rawL2) : ["21:00–23:00"],
          };
        } catch { }
      }

      await fetch("/api/academic/seances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seances,
          slots: slotsToSend,
          adminEmail: adminEmail || "direction@halil-academie.com",
        }),
      });
    } catch (err) {
      console.warn("Info pushSeancesToServer:", err);
    }
  }

  /**
   * Récupère les séances officielles enregistrées sur le serveur Supabase Cloud Storage.
   * La base Supabase est la source de vérité absolue et universelle pour TOUS les appareils
   * (étudiants, professeurs et administration).
   */
  export async function syncSeancesWithServer(): Promise<SeanceEDT[]> {
    if (typeof window === "undefined") return DEFAULT_SEANCES_EDT;
    try {
      const res = await fetch("/api/academic/seances", {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) return getStoredSeancesEDT();
      const data = await res.json();
      if (data.success && Array.isArray(data.seances) && data.seances.length > 0) {
        const serverSeances: SeanceEDT[] = data.seances;

        const obsoleteIds = new Set([
          "seance-has-l1-partage-info",
          "seance-has-l2-partage-info",
          "seance-has-l2-magneto",
          "seance-has-l2-analyse3",
          "seance-has-l1-electricite",
          "seance-has-l1-economie",
          "seance-has-nb-mecanique-mercredi",
        ]);
        const cleaned = serverSeances
          .filter((s) => !obsoleteIds.has(s.id))
          .map(normalizeNBSeance);

        // Garantir que les séances fixes NB sont toujours préservées même si le manifeste cloud n'est pas à jour
        ensureDefaultNBSeances(cleaned, new Set(getDeletedSeanceIds()));

        // Mémoriser les liens Meet renvoyés par le serveur
        const meetLinks: Record<string, string> = {};
        cleaned.forEach((s) => {
          if (s.meet_url && typeof s.meet_url === "string" && s.meet_url.trim()) {
            meetLinks[s.id] = s.meet_url.trim();
          }
        });
        setStorageItem(STORAGE_KEYS.MEET_LINKS, meetLinks);

        // Synchroniser les créneaux slots reçus du serveur
        if (data.slots && typeof window !== "undefined") {
          try {
            if (Array.isArray(data.slots.L1) && data.slots.L1.length > 0) {
              localStorage.setItem("has_edt_slots_L1", JSON.stringify(data.slots.L1));
            }
            if (Array.isArray(data.slots.L2) && data.slots.L2.length > 0) {
              localStorage.setItem("has_edt_slots_L2", JSON.stringify(data.slots.L2));
            }
          } catch { }
        }

        // La source de vérité absolue multi-appareils est le serveur Supabase
        setStorageItem(STORAGE_KEYS.SEANCES_EDT, cleaned);
        window.dispatchEvent(new CustomEvent("has_academic_storage_updated"));
        return cleaned;
      }
    } catch (err) {
      console.warn("Info syncSeancesWithServer:", err);
    }
    return getStoredSeancesEDT();
  }

