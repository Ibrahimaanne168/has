"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Copy,
  Check,
  RefreshCw,
  Users,
  Printer,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";
import { getStoredStudents, isAccountDeleted } from "@/lib/academicStorage";

type NiveauType = "NB" | "L1" | "L2";
type FiliereFilter = "ALL" | "MPI" | "SML" | "MIASS";
type SortOption = "name-asc" | "name-desc" | "matricule";

interface StudentRow {
  id: string;
  full_name: string;
  email: string;
  matricule: string;
  niveau: NiveauType;
  filiere: "MPI" | "SML" | "MIASS";
  filiere_nom: string;
  created_at: string;
}

const FILIERE_META: Record<
  "MPI" | "SML" | "MIASS",
  { nom: string; color: string; halo: string; dot: string }
> = {
  MPI: {
    nom: "Mathématiques, Physique et Informatique",
    color: "text-blue-700 dark:text-cyan-400 border-blue-200 dark:border-cyan-800/60 bg-blue-50/70 dark:bg-cyan-950/30",
    halo: "ring-[2.5px] ring-blue-500/45 shadow-[0_0_14px_rgba(59,130,246,0.28)] dark:ring-cyan-400/50 dark:shadow-[0_0_14px_rgba(34,211,238,0.24)]",
    dot: "bg-blue-500 dark:bg-cyan-400",
  },
  SML: {
    nom: "Science de la Mer et du Littoral",
    color: "text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30",
    halo: "ring-[2.5px] ring-emerald-500/45 shadow-[0_0_14px_rgba(16,185,129,0.28)] dark:ring-emerald-400/50 dark:shadow-[0_0_14px_rgba(52,211,153,0.24)]",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
  MIASS: {
    nom: "Math. et Info. Appliquées aux Sc. Sociales",
    color: "text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/60 bg-purple-50/70 dark:bg-purple-950/30",
    halo: "ring-[2.5px] ring-violet-500/45 shadow-[0_0_14px_rgba(139,92,246,0.28)] dark:ring-violet-400/50 dark:shadow-[0_0_14px_rgba(167,139,250,0.24)]",
    dot: "bg-violet-500 dark:bg-violet-400",
  },
};

export default function ProfesseurEtudiantsPage() {
  const { prof } = useCurrentProfesseur();
  const [selectedNiveau, setSelectedNiveau] = useState<NiveauType>("NB");
  const [selectedFiliere, setSelectedFiliere] = useState<FiliereFilter>("ALL");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("name-asc");
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const normalizeStudent = useCallback((raw: Record<string, unknown>): StudentRow => {
    const meta = (raw.user_metadata as Record<string, unknown>) || {};
    const rawNiv = String(
      raw.niveau || meta.niveau || (raw.classe as Record<string, unknown>)?.niveau || raw.classe_id || ""
    ).toUpperCase();

    let niveau: NiveauType = "L1";
    if (rawNiv.includes("NB") || rawNiv.includes("BACHELIER")) niveau = "NB";
    else if (rawNiv.includes("L2") || rawNiv.includes("LICENCE 2")) niveau = "L2";

    const rawFil = String(
      raw.filiere || meta.filiere || raw.filiere_id || raw.specialite || raw.classe_id || ""
    ).toUpperCase();

    let filiere: "MPI" | "SML" | "MIASS" = "MPI";
    if (rawFil.includes("SML") || rawFil.includes("MER")) filiere = "SML";
    else if (rawFil.includes("MIASS") || rawFil.includes("SOCIALE")) filiere = "MIASS";

    const fullName = String(
      raw.full_name || meta.full_name || raw.email?.toString().split("@")[0] || "Étudiant HAS"
    ).trim();

    const matricule = String(
      raw.matricule || meta.matricule || `ETU-${String(raw.id || "").slice(0, 4).toUpperCase()}`
    );

    return {
      id: String(raw.id || Math.random()),
      full_name: fullName,
      email: String(raw.email || ""),
      matricule,
      niveau,
      filiere,
      filiere_nom: FILIERE_META[filiere].nom,
      created_at: String(raw.created_at || new Date().toISOString()),
    };
  }, []);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const local = getStoredStudents().filter(
        (s) => !isAccountDeleted(s.id, s.email) && !s.id.startsWith("s-l1-") && !s.id.startsWith("s-l2-")
      );
      const map = new Map<string, StudentRow>();

      try {
        const res = await fetch("/api/professeur/students");
        if (res.ok) {
          const data = await res.json();
          for (const raw of data.students || []) {
            if (!isAccountDeleted(raw.id, raw.email)) {
              const norm = normalizeStudent(raw);
              map.set(norm.email.toLowerCase() || norm.id, norm);
            }
          }
        }
      } catch {
        // Fallback local si hors-ligne
      }

      for (const st of local) {
        if (st.is_active === false) continue;
        const key = st.email?.toLowerCase() || st.id;
        if (!map.has(key)) {
          map.set(key, normalizeStudent(st as unknown as Record<string, unknown>));
        }
      }

      setStudents(Array.from(map.values()));
    } finally {
      setIsLoading(false);
    }
  }, [normalizeStudent]);

  useEffect(() => {
    loadStudents();
    const onUpdate = () => loadStudents();
    window.addEventListener("has_academic_storage_updated", onUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", onUpdate);
  }, [loadStudents]);

  const stats = useMemo(() => {
    const nb = students.filter((s) => s.niveau === "NB");
    const l1 = students.filter((s) => s.niveau === "L1");
    const l2 = students.filter((s) => s.niveau === "L2");
    return {
      nb: {
        total: nb.length,
        mpi: nb.filter((s) => s.filiere === "MPI").length,
        sml: nb.filter((s) => s.filiere === "SML").length,
        miass: nb.filter((s) => s.filiere === "MIASS").length,
      },
      l1: {
        total: l1.length,
        mpi: l1.filter((s) => s.filiere === "MPI").length,
        sml: l1.filter((s) => s.filiere === "SML").length,
        miass: l1.filter((s) => s.filiere === "MIASS").length,
      },
      l2: {
        total: l2.length,
        mpi: l2.filter((s) => s.filiere === "MPI").length,
        sml: l2.filter((s) => s.filiere === "SML").length,
        miass: l2.filter((s) => s.filiere === "MIASS").length,
      },
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        if (s.niveau !== selectedNiveau) return false;
        if (selectedFiliere !== "ALL" && s.filiere !== selectedFiliere) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return s.full_name.toLowerCase().includes(q) || s.matricule.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "name-desc") return b.full_name.localeCompare(a.full_name, "fr", { sensitivity: "base" });
        if (sortBy === "matricule") return a.matricule.localeCompare(b.matricule);
        return a.full_name.localeCompare(b.full_name, "fr", { sensitivity: "base" });
      });
  }, [students, selectedNiveau, selectedFiliere, search, sortBy]);

  const handleCopyList = () => {
    if (filteredStudents.length === 0) return;
    const text = filteredStudents
      .map((s) => `${s.full_name} (${s.filiere})`)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopiedMsg(`${filteredStudents.length} étudiant(s) copié(s).`);
    setTimeout(() => setCopiedMsg(null), 3000);
  };

  const currentStats = selectedNiveau === "NB" ? stats.nb : selectedNiveau === "L1" ? stats.l1 : stats.l2;

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      matriculeOrTitle={prof.matricule && prof.matricule !== "PROF-HAS" ? prof.matricule : "PRF001"}
      pageTitle="Liste des étudiants"
      pageSubtitle="Cohortes NB, L1 et L2 classées par filière."
    >
      <div className="space-y-4 pb-12">
        {copiedMsg && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-[14px] flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-200">
            <span className="flex items-center gap-2 font-medium">
              <Check className="w-4 h-4" strokeWidth={1.8} />
              {copiedMsg}
            </span>
            <button type="button" onClick={() => setCopiedMsg(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Classification NB - L1 - L2 */}
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(["NB", "L1", "L2"] as const).map((niv) => {
              const nivStats = niv === "NB" ? stats.nb : niv === "L1" ? stats.l1 : stats.l2;
              const isActive = selectedNiveau === niv;
              return (
                <button
                  key={niv}
                  type="button"
                  onClick={() => setSelectedNiveau(niv)}
                  className={`min-h-[46px] px-3 py-2 rounded-[14px] border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isActive
                      ? "bg-[#0e2643] dark:bg-[#e0511b] border-[#0e2643] dark:border-[#e0511b] text-white"
                      : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#F5F7FA] hover:border-[#0e2643]/40"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-serif text-sm font-bold block leading-tight sm:hidden">
                      {niv}
                    </span>
                    <span className="font-serif text-sm font-bold hidden sm:block leading-tight">
                      {niv === "NB" ? "NB" : niv === "L1" ? "Licence 1" : "Licence 2"}
                    </span>
                    <span className={`hidden sm:block text-[10px] truncate ${isActive ? "text-white/80" : "text-[#5a6a80] dark:text-[#AAB4C0]"}`}>
                      {niv === "NB" ? "Nouveaux Bacheliers" : niv === "L1" ? "Première année" : "Deuxième année"}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                    isActive ? "bg-white/20 text-white" : "bg-[#eef2f7] dark:bg-[#151D27] text-[#42526a] dark:text-[#AAB4C0]"
                  }`}>
                    {nivStats.total}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Pills de filière avec pastilles couleur de halo */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedFiliere("ALL")}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                selectedFiliere === "ALL"
                  ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                  : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
              }`}
            >
              Liste complète ({currentStats.total})
            </button>
            {(["MPI", "SML", "MIASS"] as const).map((fil) => {
              const count = fil === "MPI" ? currentStats.mpi : fil === "SML" ? currentStats.sml : currentStats.miass;
              const meta = FILIERE_META[fil];
              return (
                <button
                  key={fil}
                  type="button"
                  onClick={() => setSelectedFiliere(fil)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                    selectedFiliere === fil
                      ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                      : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${selectedFiliere === fil ? "bg-white" : meta.dot}`} />
                  <span>{fil} · {count}</span>
                </button>
              );
            })}
          </div>

          {/* Barre de recherche */}
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#5a6a80]" strokeWidth={1.8} />
            <input
              type="text"
              placeholder="Rechercher par nom..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[46px] lg:min-h-[50px] pl-11 pr-9 py-2 bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] focus:border-[#6093cb] rounded-[14px] lg:rounded-[12px] text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5a6a80] hover:text-[#0d1b2f] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Compteur + actions lecture seule */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="text-xs font-medium text-[#5a6a80] dark:text-[#AAB4C0]">
              {filteredStudents.length} étudiant(s) affiché(s) · {selectedNiveau}{selectedFiliere === "ALL" ? "" : ` (${selectedFiliere})`}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={loadStudents}
                disabled={isLoading}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[11px] font-semibold text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`} strokeWidth={1.8} />
                <span className="hidden sm:inline">Actualiser</span>
              </button>
              <button
                type="button"
                onClick={handleCopyList}
                disabled={filteredStudents.length === 0}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[11px] font-semibold text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] cursor-pointer disabled:opacity-50"
              >
                <Copy className="w-3 h-3" strokeWidth={1.8} />
                <span>Copier</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={filteredStudents.length === 0}
                className="hidden sm:inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[11px] font-semibold text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-3 h-3" strokeWidth={1.8} />
                <span>Imprimer</span>
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[34px] px-2.5 py-1 bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-full text-[11px] font-semibold text-[#42526a] dark:text-[#F5F7FA] focus:outline-none"
              >
                <option value="name-asc">A → Z</option>
                <option value="name-desc">Z → A</option>
              </select>
            </div>
          </div>
        </div>

        {/* Liste des étudiants */}
        {isLoading ? (
          <div className="p-12 text-center bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241]">
            <RefreshCw className="w-7 h-7 animate-spin text-[#0e2643] dark:text-[#e0511b] mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#5a6a80] dark:text-[#AAB4C0]">
              Chargement des promotions...
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-10 text-center bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] space-y-2">
            <Users className="w-8 h-8 text-[#5a6a80]/50 mx-auto" strokeWidth={1.6} />
            <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              Aucun étudiant trouvé
            </h3>
            <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">
              Aucun étudiant actif pour {selectedNiveau}{selectedFiliere === "ALL" ? "" : ` — ${selectedFiliere}`}.
            </p>
          </div>
        ) : (
          <>
            {/* Liste Mobile */}
            <div className="md:hidden bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] divide-y divide-[#e6ebf2] dark:divide-[#263241] overflow-hidden">
              {filteredStudents.map((st, idx) => {
                const filMeta = FILIERE_META[st.filiere];
                const initials = st.full_name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <div
                    key={st.id}
                    className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#f5f7fa]/60 dark:hover:bg-[#151D27]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className={`w-10 h-10 rounded-full bg-[#0e2643] text-white flex items-center justify-center font-bold text-xs shrink-0 ${filMeta.halo}`}>
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[14px] text-[#0d1b2f] dark:text-[#F5F7FA] truncate">
                          {st.full_name}
                        </p>
                        <p className="text-[11px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] mt-0.5 truncate">
                          {st.filiere}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${filMeta.color}`}>
                        {st.niveau}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tableau pleine largeur sur PC */}
            <div className="hidden md:block bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] shadow-[0_2px_10px_rgba(13,27,47,0.03)] overflow-hidden">
              <div className="overflow-x-auto max-h-[72vh]">
                <table className="w-full text-sm text-left">
                  <thead className="sticky top-0 z-10 bg-[#f5f7fa] dark:bg-[#151D27] border-b border-[#e6ebf2] dark:border-[#263241]">
                    <tr>
                      <th className="px-5 py-3.5 text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0]">Étudiant</th>
                      <th className="px-5 py-3.5 text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0]">Filière</th>
                      <th className="px-5 py-3.5 text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0] text-right">Promotion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6ebf2] dark:divide-[#263241]">
                    {filteredStudents.map((st) => {
                      const filMeta = FILIERE_META[st.filiere];
                      const initials = st.full_name
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase();

                      return (
                        <tr key={`pc-${st.id}`} className="hover:bg-[#f5f7fa]/70 dark:hover:bg-[#151D27]/70 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-full bg-[#0e2643] text-white flex items-center justify-center font-bold text-xs shrink-0 ${filMeta.halo}`}>
                                {initials}
                              </div>
                              <span className="font-serif font-bold text-[15px] text-[#0d1b2f] dark:text-[#F5F7FA]">
                                {st.full_name}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${filMeta.color}`}>
                              <span className={`w-2 h-2 rounded-full shrink-0 ${filMeta.dot}`} />
                              <span>{st.filiere}</span>
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA]">
                              {st.niveau}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
