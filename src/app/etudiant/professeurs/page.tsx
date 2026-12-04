"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  MessageSquare,
  Award,
  BookOpen,
  Search,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { getStoredProfesseurs, normalizeClasseCode } from "@/lib/academicStorage";
import { Professeur } from "@/lib/types";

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
      pageTitle="Corps professoral"
      pageSubtitle={`${displayed.length} enseignant(s) — Halil Académie Scientifique.`}
    >
      <div className="space-y-4">
        {/* Barre filtres + recherche */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {[
              { id: "ALL" as const, label: "Tous" },
              { id: "NB" as const, label: "Profs NB" },
              { id: "L1" as const, label: "Licence 1" },
              { id: "L2" as const, label: "Licence 2" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setFilterPromo(p.id)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  filterPromo === p.id
                    ? p.id === "NB"
                      ? "bg-[#e0511b] text-white"
                      : "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                    : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64 lg:w-72 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a6a80] dark:text-[#687585]" strokeWidth={1.8} />
            <input
              type="text"
              placeholder="Rechercher…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] lg:min-h-[50px] pl-10 pr-3 py-1.5 rounded-[14px] lg:rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
            />
          </div>
        </div>

        {/* Grille */}
        {displayed.length === 0 ? (
          <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-dashed border-[#e6ebf2] dark:border-[#263241] text-center py-12 px-6 text-[#5a6a80] dark:text-[#687585]">
            <GraduationCap className="w-10 h-10 mx-auto mb-3 text-[#8a98ab] dark:text-[#263241]" strokeWidth={1.6} />
            <p className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Aucun enseignant trouvé</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4 lg:gap-5">
            {displayed.map((prof) => {
              const initials = prof.full_name
                .split(" ")
                .filter(Boolean)
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={prof.id}
                  className="animate-fade-up bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0e2643]/30 dark:hover:border-[#38495d]"
                >
                  <div>
                    {/* Avatar + identité */}
                    <div className="flex items-start gap-3.5 mb-4">
                      <div className="w-13 h-13 rounded-[14px] bg-[#0e2643] text-white flex items-center justify-center font-serif text-base font-bold shrink-0 overflow-hidden ring-2 ring-[#eef2f7] dark:ring-[#263241]">
                        {prof.photo || prof.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prof.photo || prof.avatar_url || ""}
                            alt={prof.full_name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          initials || <GraduationCap className="w-6 h-6 text-[#e0511b]" strokeWidth={1.8} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-serif text-[17px] sm:text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug truncate">
                          {prof.full_name}
                        </h3>
                        {prof.specialite && (
                          <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-[#fdf1eb] dark:bg-[#151D27] text-[#c2410c] dark:text-[#f69562] text-[11px] font-semibold max-w-full">
                            <Award className="w-3 h-3 shrink-0" strokeWidth={1.8} />
                            <span className="truncate">{prof.specialite}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Biographie */}
                    {prof.bio && (
                      <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed bg-[#f5f7fa] dark:bg-[#151D27] p-3.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] mb-4">
                        {prof.bio}
                      </p>
                    )}

                    {/* Matières enseignées */}
                    {prof.matieres && prof.matieres.length > 0 && (
                      <div className="mb-4">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-2">
                          <BookOpen className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                          <span>Matières enseignées</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {prof.matieres.map((m, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[11px] font-semibold text-[#0e2643] dark:text-[#F5F7FA]"
                            >
                              <span className="text-[#e0511b] font-bold">{m.niveau}</span>
                              <span>{m.nom}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer action */}
                  <div className="mt-4 pt-3.5 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-end">
                    <Link
                      href={`/etudiant/messages?dest=${prof.id}&name=${encodeURIComponent(prof.full_name)}`}
                      className="w-full sm:w-auto"
                    >
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full sm:w-auto min-h-[40px] text-xs rounded-[12px]"
                        leftIcon={<MessageSquare className="w-3.5 h-3.5 text-[#f69562]" strokeWidth={1.8} />}
                      >
                        Envoyer un message
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
