"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  GraduationCap,
  Layers,
  Mail,
  MessageSquare,
  Phone,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getStoredProfesseurs, isAccountDeleted } from "@/lib/academicStorage";
import { Professeur, UserRole } from "@/lib/types";

interface ProfesseursDirectoryProps {
  viewerRole: UserRole;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function isRealPhone(phone?: string | null): boolean {
  if (!phone) return false;
  const trimmed = phone.trim();
  if (!trimmed) return false;
  return !/000[\s.-]*00[\s.-]*00/.test(trimmed);
}

export function ProfesseursDirectory({ viewerRole }: ProfesseursDirectoryProps) {
  const [profs, setProfs] = useState<Professeur[]>([]);
  const [search, setSearch] = useState("");
  const [filterPromo, setFilterPromo] = useState<"ALL" | "NB" | "L1" | "L2">("ALL");
  const [selectedProf, setSelectedProf] = useState<Professeur | null>(null);

  useEffect(() => {
    const load = () => {
      const list = getStoredProfesseurs().filter(
        (p) => !isAccountDeleted(p.id, p.email, p.username, p.full_name)
      );
      setProfs(list);
    };
    load();
    window.addEventListener("has_academic_storage_updated", load);
    return () => window.removeEventListener("has_academic_storage_updated", load);
  }, []);

  useEffect(() => {
    if (!selectedProf) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProf(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProf]);

  const displayed = profs.filter((p) => {
    if (filterPromo !== "ALL") {
      const matchPromo =
        (p.niveaux || []).includes(filterPromo) ||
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

  const canSeeDirectContact = viewerRole === "admin" || viewerRole === "professeur";

  return (
    <div className="space-y-4">
      {/* Barre filtres + recherche */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: "ALL" as const, label: `Tous (${profs.length})` },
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
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a6a80] dark:text-[#687585]"
            strokeWidth={1.8}
          />
          <input
            type="text"
            placeholder="Rechercher…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] lg:min-h-[50px] pl-10 pr-3 py-1.5 rounded-[14px] lg:rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
          />
        </div>
      </div>

      {/* Grille de cartes profils carrées simples */}
      {displayed.length === 0 ? (
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-dashed border-[#e6ebf2] dark:border-[#263241] text-center py-12 px-6 text-[#5a6a80] dark:text-[#687585]">
          <GraduationCap className="w-10 h-10 mx-auto mb-3 text-[#8a98ab] dark:text-[#263241]" strokeWidth={1.6} />
          <p className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
            Aucun enseignant trouvé
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
          {displayed.map((prof) => {
            const avatarSrc = prof.photo || prof.avatar_url;
            const initials = getInitials(prof.full_name);

            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => setSelectedProf(prof)}
                className="group aspect-square bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-4 sm:p-5 shadow-[0_2px_10px_rgba(13,27,47,0.03)] flex flex-col items-center justify-center text-center gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0e2643]/40 dark:hover:border-[#e0511b]/60 hover:shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[18px] bg-[#0e2643] text-white flex items-center justify-center font-serif text-lg sm:text-xl font-bold shrink-0 overflow-hidden ring-2 ring-[#eef2f7] dark:ring-[#263241] group-hover:scale-105 transition-transform">
                  {avatarSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarSrc}
                      alt={prof.full_name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    initials || <GraduationCap className="w-7 h-7 text-[#e0511b]" strokeWidth={1.8} />
                  )}
                </div>

                <div className="min-w-0 w-full space-y-1.5">
                  <h3 className="font-serif text-[14px] sm:text-[15px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug line-clamp-2">
                    {prof.full_name}
                  </h3>
                  {prof.specialite && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fdf1eb] dark:bg-[#151D27] text-[#c2410c] dark:text-[#f69562] text-[10px] sm:text-[11px] font-semibold max-w-full">
                      <Award className="w-3 h-3 shrink-0" strokeWidth={1.8} />
                      <span className="truncate">{prof.specialite}</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Popup Détails Professeur (données réelles uniquement) */}
      {selectedProf && (
        <div
          className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProf(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Détails de ${selectedProf.full_name}`}
            className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-t-[24px] sm:rounded-[20px] max-w-lg w-full max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-[14px] bg-[#0e2643] text-white flex items-center justify-center font-serif text-base font-bold shrink-0 overflow-hidden ring-2 ring-[#eef2f7] dark:ring-[#263241]">
                  {selectedProf.photo || selectedProf.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedProf.photo || selectedProf.avatar_url || ""}
                      alt={selectedProf.full_name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    getInitials(selectedProf.full_name)
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                    {selectedProf.full_name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                    {selectedProf.specialite && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fdf1eb] dark:bg-[#151D27] text-[#c2410c] dark:text-[#f69562] text-[11px] font-semibold">
                        <Award className="w-3 h-3 shrink-0" strokeWidth={1.8} />
                        {selectedProf.specialite}
                      </span>
                    )}
                    {canSeeDirectContact && selectedProf.matricule && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#42526a] dark:text-[#AAB4C0] text-[10px] font-mono font-semibold">
                        {selectedProf.matricule}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProf(null)}
                aria-label="Fermer"
                className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {selectedProf.bio && selectedProf.bio.trim().length > 0 && (
                <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed bg-[#f5f7fa] dark:bg-[#151D27] p-3.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241]">
                  {selectedProf.bio}
                </p>
              )}

              {canSeeDirectContact &&
                (selectedProf.email || isRealPhone(selectedProf.phone)) && (
                  <div className="space-y-2">
                    {selectedProf.email && (
                      <div className="flex items-center gap-2 text-xs text-[#42526a] dark:text-[#AAB4C0]">
                        <Mail className="w-3.5 h-3.5 text-[#e0511b] shrink-0" strokeWidth={1.8} />
                        <span className="truncate">{selectedProf.email}</span>
                      </div>
                    )}
                    {isRealPhone(selectedProf.phone) && (
                      <div className="flex items-center gap-2 text-xs text-[#42526a] dark:text-[#AAB4C0]">
                        <Phone className="w-3.5 h-3.5 text-[#e0511b] shrink-0" strokeWidth={1.8} />
                        <span>{selectedProf.phone}</span>
                      </div>
                    )}
                  </div>
                )}

              {selectedProf.niveaux && selectedProf.niveaux.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-2">
                    <Layers className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                    <span>Niveaux</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProf.niveaux.map((n) => (
                      <span
                        key={n}
                        className="px-2.5 py-1 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[11px] font-semibold text-[#0e2643] dark:text-[#F5F7FA]"
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedProf.classes && selectedProf.classes.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-2">
                    <GraduationCap className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                    <span>Classes</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProf.classes.map((cls) => (
                      <span
                        key={cls}
                        className="px-2.5 py-1 rounded-full bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[11px] font-medium text-[#42526a] dark:text-[#AAB4C0]"
                      >
                        {cls}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedProf.matieres && selectedProf.matieres.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-2">
                    <BookOpen className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                    <span>Matières enseignées</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProf.matieres.map((m, idx) => (
                      <span
                        key={`${m.code}-${idx}`}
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

            <div className="px-5 py-3.5 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-end gap-2">
              {viewerRole === "etudiant" && (
                <Link
                  href={`/etudiant/messages?dest=${selectedProf.id}&name=${encodeURIComponent(selectedProf.full_name)}`}
                  onClick={() => setSelectedProf(null)}
                >
                  <Button
                    variant="primary"
                    size="sm"
                    className="min-h-[40px] text-xs rounded-[12px]"
                    leftIcon={<MessageSquare className="w-3.5 h-3.5 text-[#f69562]" strokeWidth={1.8} />}
                  >
                    Envoyer un message
                  </Button>
                </Link>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px] text-xs rounded-[12px]"
                onClick={() => setSelectedProf(null)}
              >
                Fermer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
