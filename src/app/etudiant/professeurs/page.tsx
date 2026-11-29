"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Mail,
  Phone,
  MessageSquare,
  Award,
  BookOpen,
  Users,
  Search,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { getStoredProfesseurs, normalizeClasseCode } from "@/lib/academicStorage";
import { Professeur } from "@/lib/types";
import { NouveauxBacheliersTimer } from "@/components/cours/NouveauxBacheliersTimer";

export default function EtudiantProfesseursPage() {
  const { user } = useCurrentUser();
  const [profs, setProfs] = useState<Professeur[]>([]);
  const [search, setSearch] = useState("");
  const [filterPromo, setFilterPromo] = useState<"ALL" | "NB" | "L1" | "L2">("ALL");

  const userClasseCode = user.classe?.code || "";
  const userNiveau = (user.classe?.niveau || (normalizeClasseCode(userClasseCode).startsWith("NB") ? "NB" : normalizeClasseCode(userClasseCode).startsWith("L2") ? "L2" : "L1")) as "L1" | "L2" | "NB";

  const load = () => setProfs(getStoredProfesseurs());

  useEffect(() => {
    load();
    window.addEventListener("has_academic_storage_updated", load);
    return () => window.removeEventListener("has_academic_storage_updated", load);
  }, []);

  // Recherche par nom ou spécialité et filtre par niveau
  const displayed = profs.filter((p) => {
    if (filterPromo !== "ALL") {
      const matchPromo = (p.niveaux || []).includes(filterPromo) ||
        (p.classes || []).some((c) => c.toUpperCase().includes(filterPromo)) ||
        (p.matieres || []).some((m) => m.niveau === filterPromo);
      if (!matchPromo) return false;
    }

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.full_name.toLowerCase().includes(q) ||
      (p.specialite || "").toLowerCase().includes(q) ||
      (p.matieres || []).some((m) => m.nom.toLowerCase().includes(q))
    );
  });

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={userNiveau}
    >
      <div className="space-y-6">
        {/* Timer compte à rebours Nouveaux Bacheliers si concerné */}
        {userNiveau === "NB" && (
          <NouveauxBacheliersTimer />
        )}

        {/* Bannière de présentation spéciale Nouveaux Bacheliers */}
        {userNiveau === "NB" && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#0f2744] via-[#1a385c] to-[#0f2744] text-white shadow-md border border-white/10">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#e0521c] flex items-center justify-center shrink-0 shadow-sm">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold font-serif">
                  Équipe Pédagogique — Nouveaux Bacheliers (Session 2026)
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-relaxed">
                  Voici vos enseignants référents pour la session intensive préparatoire jusqu&apos;au 27 décembre : Prof <strong>Ibrahima Anne</strong> (Algorithme & Programmation), Prof <strong>Pape Ibrahima Samb</strong> (Analyse 1), Prof <strong>Ndiogou Ndiaye</strong> (Électricité), et Prof <strong>Jean Pierre Ndong (JP)</strong> (Économie MIASS).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* En-tête */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0f2744] dark:text-[#F5F7FA] leading-snug">
              Corps Professoral
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#AAB4C0] mt-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#e0521c]" />
              {displayed.length} enseignant{displayed.length !== 1 ? "s" : ""} — HAS Académie Scientifique
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Onglets rapides de niveau */}
            <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-[#151D27] p-1 border border-slate-200/80 dark:border-[#263241]">
              <button
                type="button"
                onClick={() => setFilterPromo("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterPromo === "ALL"
                    ? "bg-[#0f2744] text-white shadow-xs"
                    : "text-slate-600 dark:text-[#AAB4C0] hover:text-slate-900"
                }`}
              >
                Tous
              </button>
              <button
                type="button"
                onClick={() => setFilterPromo("NB")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                  filterPromo === "NB"
                    ? "bg-[#e0521c] text-white shadow-xs"
                    : "text-slate-600 dark:text-[#AAB4C0] hover:text-[#e0521c]"
                }`}
              >
                <span>Profs NB</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterPromo("L1")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterPromo === "L1"
                    ? "bg-[#0f2744] text-white shadow-xs"
                    : "text-slate-600 dark:text-[#AAB4C0] hover:text-slate-900"
                }`}
              >
                Licence 1
              </button>
              <button
                type="button"
                onClick={() => setFilterPromo("L2")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterPromo === "L2"
                    ? "bg-[#0f2744] text-white shadow-xs"
                    : "text-slate-600 dark:text-[#AAB4C0] hover:text-slate-900"
                }`}
              >
                Licence 2
              </button>
            </div>

            {/* Barre de recherche */}
            <div className="relative w-full sm:w-56 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-[#687585]" />
              <input
                type="text"
                placeholder="Rechercher…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#263241] bg-white dark:bg-[#151D27] text-xs sm:text-sm text-slate-800 dark:text-[#F5F7FA] placeholder-slate-400 dark:placeholder-[#687585] focus:outline-none focus:ring-2 focus:ring-[#0f2744]/30 dark:focus:ring-[#e0521c]/40"
              />
            </div>
          </div>
        </div>

        {/* Grille */}
        {displayed.length === 0 ? (
          <div className="text-center py-16 text-slate-400 dark:text-[#687585]">
            <GraduationCap className="w-10 h-10 mx-auto mb-3 text-slate-200 dark:text-[#263241]" />
            <p className="text-sm font-semibold">Aucun enseignant trouvé</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {displayed.map((prof) => (
              <div
                key={prof.id}
                className="bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] flex flex-col justify-between hover:shadow-md transition-all duration-200"
              >
                <div>
                  {/* Avatar + identité */}
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-14 h-14 rounded-xl bg-[#0f2744] dark:bg-[#1a385c] text-white flex items-center justify-center font-serif text-xl font-bold shrink-0 shadow-xs overflow-hidden">
                      {prof.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={prof.photo} alt={prof.full_name} className="w-full h-full object-cover" />
                      ) : (
                        <GraduationCap className="w-7 h-7 text-[#e0521c]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-base sm:text-lg font-bold text-slate-900 dark:text-[#F5F7FA] truncate">
                        {prof.full_name}
                      </h3>
                      {prof.specialite && (
                        <div className="text-[11px] font-semibold text-[#e0521c] flex items-center gap-1 mt-0.5">
                          <Award className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{prof.specialite}</span>
                        </div>
                      )}
                      <div className="text-[10px] font-mono text-slate-400 dark:text-[#687585] mt-0.5">
                        {prof.matricule}
                      </div>
                    </div>
                  </div>

                  {/* Biographie */}
                  {prof.bio && (
                    <p className="text-xs text-slate-600 dark:text-[#AAB4C0] leading-relaxed bg-slate-50 dark:bg-[#151D27] p-3.5 rounded-lg border border-slate-100 dark:border-[#263241] mb-4">
                      {prof.bio}
                    </p>
                  )}

                  {/* Matières enseignées (noms seulement, sans compteur) */}
                  {prof.matieres && prof.matieres.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0f2744] dark:text-[#F5F7FA] mb-2">
                        <BookOpen className="w-3.5 h-3.5 text-[#e0521c]" />
                        <span>Matières enseignées</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {prof.matieres.map((m, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0f2744]/5 dark:bg-[#151D27] border border-[#0f2744]/10 dark:border-[#263241] text-[10px] font-semibold text-[#0f2744] dark:text-[#F5F7FA]"
                          >
                            <span className="font-mono text-[#e0521c]">{m.niveau}</span>
                            {m.nom}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Coordonnées (téléphone seulement, pas d'email) */}
                  <div className="space-y-1.5 text-xs text-slate-500 dark:text-[#AAB4C0] pt-2 border-t border-slate-100 dark:border-[#263241]">
                    {prof.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-[#687585] shrink-0" />
                        <span className="font-mono text-slate-700 dark:text-[#F5F7FA]">{prof.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer action */}
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#263241] flex items-center justify-end">
                  <Link
                    href={`/etudiant/messages?dest=${prof.id}&name=${encodeURIComponent(prof.full_name)}`}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-slate-200/90 dark:border-[#263241] text-xs rounded-lg"
                      leftIcon={<MessageSquare className="w-3.5 h-3.5 text-[#0f2744] dark:text-[#e0521c]" />}
                    >
                      Envoyer un message
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
