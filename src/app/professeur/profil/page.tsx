"use client";

import React from "react";
import { Mail } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";

export default function ProfesseurProfilPage() {
  const { prof } = useCurrentProfesseur();

  const initials = prof.full_name
    ? prof.full_name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "PR";

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      pageTitle="Profil académique"
      pageSubtitle="Carte d'identité académique."
    >
      <div className="max-w-3xl">
        <div className="bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-5 sm:p-6 lg:p-8 shadow-[0_2px_10px_rgba(13,27,47,0.03)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-20 h-20 rounded-[18px] bg-[#0e2643] flex items-center justify-center text-white text-2xl font-serif font-bold border border-[#e6ebf2] dark:border-[#263241] overflow-hidden shrink-0">
              {prof.photo || prof.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={prof.photo || prof.avatar_url || ""}
                  alt={prof.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5a6a80] dark:text-[#AAB4C0]">
                  Enseignant HAS
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA]">
                  Actif
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif leading-tight">
                {prof.full_name}
              </h1>
              <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] mt-0.5">
                {prof.specialite || "Enseignant"}
              </p>
              {prof.email && (
                <div className="flex items-center gap-1.5 text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-2">
                  <Mail className="w-3.5 h-3.5 text-[#e0511b] shrink-0" strokeWidth={1.8} />
                  <span className="truncate">{prof.email}</span>
                </div>
              )}
            </div>

            <div className="shrink-0">
              <div className="px-4 py-2.5 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5a6a80] dark:text-[#687585] mb-0.5">
                  Rôle
                </p>
                <p className="text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">Enseignant</p>
                <p className="text-[10px] text-[#5a6a80] dark:text-[#AAB4C0]">Corps Professoral</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-[#e6ebf2] dark:border-[#263241]">
            <div className="rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] py-2.5 px-2 text-center">
              <p className="text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif">HAS</p>
              <p className="text-[10px] text-[#5a6a80] dark:text-[#687585] uppercase tracking-wider">Académie</p>
            </div>
            <div className="rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] py-2.5 px-2 text-center">
              <p className="text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif">
                {(prof.niveaux && prof.niveaux.length > 0 ? prof.niveaux : ["NB", "L1", "L2"]).join(" · ")}
              </p>
              <p className="text-[10px] text-[#5a6a80] dark:text-[#687585] uppercase tracking-wider">Niveaux</p>
            </div>
            <div className="rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] py-2.5 px-2 text-center">
              <p className="text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif">Actif</p>
              <p className="text-[10px] text-[#5a6a80] dark:text-[#687585] uppercase tracking-wider">Statut</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
