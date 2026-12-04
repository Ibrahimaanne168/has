"use client";

import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Users,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ChatRoom } from "@/components/chat/ChatRoom";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { getAccessibleSalons } from "@/lib/academicStorage";
import { ChatSalon } from "@/lib/types";

export default function EtudiantChatPage() {
  const { user } = useCurrentUser();
  const userClasseCode = user.classe?.code || "";
  const niveau = user.classe?.niveau || (userClasseCode.toUpperCase().startsWith("NB") ? "NB" : userClasseCode.toUpperCase().startsWith("L2") ? "L2" : "L1");
  const defaultSalonId = niveau === "NB" ? "salon-nb" : niveau === "L2" ? "salon-l2" : "salon-l1";

  const [salons, setSalons] = useState<ChatSalon[]>([]);
  const [activeSalonId, setActiveSalonId] = useState<string>(defaultSalonId);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  useEffect(() => {
    const updateSalons = () => {
      const allowed = getAccessibleSalons("etudiant", niveau, userClasseCode);
      setSalons(allowed);
      if (!allowed.some((s) => s.id === activeSalonId) && allowed.length > 0) {
        setActiveSalonId(allowed[0].id);
      }
    };

    updateSalons();
    window.addEventListener("has_academic_storage_updated", updateSalons);
    return () => window.removeEventListener("has_academic_storage_updated", updateSalons);
  }, [niveau, userClasseCode, activeSalonId]);

  const activeSalon =
    salons.find((s) => s.id === activeSalonId) ||
    salons[0] || {
      id: defaultSalonId,
      titre: niveau === "NB" ? "Salon Nouveaux Bacheliers (NB)" : niveau === "L2" ? "Salon Licence 2 (L2)" : "Salon Licence 1 (L1)",
      description: `Échanges et discussions réservés au niveau ${niveau === "NB" ? "Nouveaux Bacheliers (NB)" : niveau}`,
      type: "niveau",
      created_at: "",
    };

  const handleOpenRoom = (salonId: string) => {
    setActiveSalonId(salonId);
    setIsPopupOpen(true);
  };

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={niveau}
      pageTitle="Salons de discussion"
      pageSubtitle="Échanges en direct avec votre promotion Halil Académie Scientifique."
    >
      <div className="space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setIsPopupOpen(true)}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[12px] bg-[#0e2643] dark:bg-[#e0511b] text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-all cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#f69562]" strokeWidth={1.8} />
            <span>Ouvrir {activeSalon.titre}</span>
          </button>
        </div>

        {/* Grille des Salons — cloisonnée à l'espace de l'étudiant */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4 lg:gap-5">
          {salons.map((salon) => {
            const isSelected = activeSalonId === salon.id;

            return (
              <div
                key={salon.id}
                onClick={() => handleOpenRoom(salon.id)}
                className={`group cursor-pointer rounded-[20px] p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] transition-colors border bg-white dark:bg-[#111821] flex flex-col justify-between ${
                  isSelected
                    ? "border-[#0e2643] dark:border-[#e0511b] ring-2 ring-[#0e2643]/15 dark:ring-[#e0511b]/20"
                    : "border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/40 dark:hover:border-[#e0511b]/50"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-11 h-11 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] flex items-center justify-center">
                      <Users className="w-5 h-5" strokeWidth={1.8} />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                        <Radio className="w-2.5 h-2.5 text-emerald-500" />
                        En direct
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#eef2f7] dark:bg-[#151D27] text-[#42526a] dark:text-[#AAB4C0]">
                        {salon.niveau || niveau}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] group-hover:text-[#c2410c] dark:group-hover:text-[#f69562] transition-colors mb-1">
                    {salon.titre}
                  </h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed mb-4">
                    {salon.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <div className="min-h-[42px] w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#f5f7fa] dark:bg-[#151D27] flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0e2643] dark:text-[#F5F7FA] group-hover:bg-[#0e2643] group-hover:text-white group-hover:border-[#0e2643] transition-colors">
                    <span>Ouvrir le chat</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>



        {/* ─── Grand Pop-up de Chat façon WhatsApp ──────────────────────────── */}
        {isPopupOpen && (
          <ChatRoom
            key={activeSalon.id}
            roomId={activeSalon.id}
            roomTitle={activeSalon.titre}
            roomDescription={activeSalon.description}
            currentUser={{
              id: user.id,
              fullName: user.full_name,
              role: "etudiant",
              email: user.email,
              avatarUrl: user.avatar_url || null,
            }}
            isAdmin={false}
            isPopup={true}
            isOpen={isPopupOpen}
            onClose={() => setIsPopupOpen(false)}
            salons={salons}
            onSelectSalon={(newId) => setActiveSalonId(newId)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
