"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  MessagesSquare,
  ShieldCheck,
  Users,
  BookOpen,
  CheckCircle2,
  X,
  Radio,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ChatRoom } from "@/components/chat/ChatRoom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getStoredSalons, saveSalon, deleteSalon } from "@/lib/academicStorage";
import { ChatSalon } from "@/lib/types";

export default function AdminChatPage() {
  const [salons, setSalons] = useState<ChatSalon[]>([]);
  const [selectedSalonId, setSelectedSalonId] = useState<string>("salon-l1");
  const [modalOpen, setModalOpen] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Formulaire nouveau salon
  const [formTitre, setFormTitre] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formType, setFormType] = useState<"general" | "niveau" | "classe">("niveau");
  const [formNiveau, setFormNiveau] = useState<"L1" | "L2" | "NB">("L1");
  const [formClasse, setFormClasse] = useState("L1 MPI");

  const loadSalons = () => {
    const list = getStoredSalons();
    setSalons(list);
    if (!list.some((s) => s.id === selectedSalonId) && list.length > 0) {
      setSelectedSalonId(list[0].id);
    }
  };

  useEffect(() => {
    loadSalons();
    window.addEventListener("has_academic_storage_updated", loadSalons);
    return () => window.removeEventListener("has_academic_storage_updated", loadSalons);
  }, [selectedSalonId]);

  const handleCreateSalon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitre.trim()) return;

    const slug = formTitre
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-");
    const newId = `salon-${slug}-${Date.now().toString().slice(-4)}`;

    const newSalon: ChatSalon = {
      id: newId,
      titre: formTitre.trim(),
      description:
        formDesc.trim() ||
        `Salon d'échange ${
          formType === "classe" ? formClasse : formType === "niveau" ? formNiveau : "général"
        }`,
      type: formType,
      niveau: formType === "general" ? null : formNiveau,
      classe: formType === "classe" ? formClasse : null,
      cree_par: "Administration HAS",
      created_at: new Date().toISOString(),
    };

    saveSalon(newSalon);
    setSuccessMsg(`Le salon « ${newSalon.titre} » a été créé avec succès.`);
    setModalOpen(false);
    setSelectedSalonId(newSalon.id);
    setFormTitre("");
    setFormDesc("");

    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleDeleteSalon = (id: string, titre: string) => {
    if (id === "salon-l1" || id === "salon-l2" || id === "salon-nb" || id === "general") {
      alert("Ce salon principal ne peut pas être supprimé.");
      return;
    }
    if (confirm(`Confirmez-vous la suppression du salon « ${titre} » ?`)) {
      deleteSalon(id);
      setSelectedSalonId("salon-l1");
      setSuccessMsg(`Le salon « ${titre} » a été supprimé.`);
      setTimeout(() => setSuccessMsg(null), 3500);
    }
  };

  const activeSalon =
    salons.find((s) => s.id === selectedSalonId) ||
    salons[0] || {
      id: "salon-l1",
      titre: "Salon Licence 1 (L1)",
      description: "Supervision du salon Licence 1 (L1)",
      type: "niveau",
      created_at: "",
    };

  const handleOpenRoom = (salonId: string) => {
    setSelectedSalonId(salonId);
    setIsPopupOpen(true);
  };

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@halil-academie.com"
      matriculeOrTitle="ADM001"
      pageTitle="Modération du chat"
      pageSubtitle="Créez et supervisez les salons de discussion des promotions."
    >
      <div className="space-y-5">
        {/* Actions */}
        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5">
          <Button
            variant="outline"
            size="md"
            onClick={() => setIsPopupOpen(true)}
            leftIcon={<MessagesSquare className="w-4 h-4 text-[#e0511b]" strokeWidth={1.8} />}
            className="w-full sm:w-auto min-h-[44px]"
          >
            <span className="truncate">{activeSalon.titre}</span>
          </Button>
          <Button
            variant="accent"
            size="md"
            onClick={() => setModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}
            className="w-full sm:w-auto min-h-[44px]"
          >
            Nouveau salon
          </Button>
        </div>

        {successMsg && (
          <div className="p-4 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Grille des Salons Actifs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {salons.map((s) => {
            const isSelected = selectedSalonId === s.id;
            const isDeletable = s.id !== "general" && s.id !== "salon-nb" && s.id !== "salon-l1" && s.id !== "salon-l2";

            return (
              <div
                key={s.id}
                onClick={() => handleOpenRoom(s.id)}
                className={`group cursor-pointer rounded-[18px] p-5 transition-all duration-200 border bg-white dark:bg-[#111821] relative overflow-hidden flex flex-col justify-between ${
                  isSelected
                    ? "border-[#0e2643] dark:border-[#e0511b] ring-2 ring-[#0e2643]/15 dark:ring-[#e0511b]/20"
                    : "border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/40 dark:hover:border-[#e0511b]/50"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-11 h-11 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] flex items-center justify-center">
                      {s.type === "general" ? (
                        <MessagesSquare className="w-5 h-5 text-[#e0511b]" strokeWidth={1.8} />
                      ) : s.type === "niveau" ? (
                        <Users className="w-5 h-5 text-[#0e2643] dark:text-blue-300" strokeWidth={1.8} />
                      ) : (
                        <BookOpen className="w-5 h-5 text-emerald-700 dark:text-emerald-300" strokeWidth={1.8} />
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                        <Radio className="w-2.5 h-2.5 text-emerald-500" />
                        Actif
                      </span>
                      {isDeletable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSalon(s.id, s.titre);
                          }}
                          title="Supprimer ce salon"
                          className="p-1.5 text-[#5a6a80] dark:text-[#687585] hover:text-red-600 dark:hover:text-rose-400 rounded-[8px] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] group-hover:text-[#c2410c] dark:group-hover:text-[#f69562] transition-colors mb-1 truncate">
                    {s.titre}
                  </h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed line-clamp-2 mb-4">
                    {s.description}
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

        {/* Modal création de nouveau salon */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-lg w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] text-[#e0511b] flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                      Créer un salon de discussion
                    </h3>
                    <p className="text-[11px] text-[#5a6a80] dark:text-[#687585]">
                      Définissez la portée et les étudiants autorisés
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#687585] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              <form onSubmit={handleCreateSalon} className="p-5 overflow-y-auto space-y-4">
                <Input
                  label="Titre du salon"
                  required
                  placeholder="Ex. Groupe d'entraide Algèbre L1, Projet Python..."
                  value={formTitre}
                  onChange={(e) => setFormTitre(e.target.value)}
                />

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Portée et accès
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                  >
                    <option value="niveau">Par Niveau (NB, L1 ou L2)</option>
                    <option value="classe">Par Classe Spécifique (L1 MPI, L2 SML...)</option>
                    <option value="general">Ouvert à tous (Général)</option>
                  </select>
                </div>

                {formType === "niveau" && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Niveau autorisé
                    </label>
                    <select
                      value={formNiveau}
                      onChange={(e) => setFormNiveau(e.target.value as any)}
                      className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                    >
                      <option value="NB">Nouveaux Bacheliers (NB) uniquement</option>
                      <option value="L1">Licence 1 (L1) uniquement</option>
                      <option value="L2">Licence 2 (L2) uniquement</option>
                    </select>
                  </div>
                )}

                {formType === "classe" && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Classe autorisée
                    </label>
                    <select
                      value={formClasse}
                      onChange={(e) => setFormClasse(e.target.value)}
                      className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                    >
                      <option value="NB MPI">NB MPI (Nouveaux Bacheliers — MPI)</option>
                      <option value="NB SML">NB SML (Nouveaux Bacheliers — SML)</option>
                      <option value="NB MIASS">NB MIASS (Nouveaux Bacheliers — MIASS)</option>
                      <option value="L1 MPI">L1 MPI (Mathématiques, Physique et Informatique)</option>
                      <option value="L2 MPI">L2 MPI (Mathématiques, Physique et Informatique)</option>
                      <option value="L1 SML">L1 SML (Science de la mer et du littoral)</option>
                      <option value="L2 SML">L2 SML (Science de la mer et du littoral)</option>
                      <option value="L1 MIASS">L1 MIASS (Mathématiques et informatique appliquées aux sciences sociales)</option>
                      <option value="L2 MIASS">L2 MIASS (Mathématiques et informatique appliquées aux sciences sociales)</option>
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Description ou objectif du salon
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ex. Espace d'échange et partage de ressources pédagogiques..."
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="block w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] p-3 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] focus:border-[#6093cb] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
                  />
                </div>

                <div className="border-t border-[#e6ebf2] dark:border-[#263241] pt-3 flex justify-end gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[42px]"
                    onClick={() => setModalOpen(false)}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    className="min-h-[42px]"
                    leftIcon={<Plus className="w-3.5 h-3.5" strokeWidth={1.8} />}
                  >
                    Créer le salon
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── Grand Pop-up de Chat WhatsApp avec privilèges Modérateur ──────── */}
        {isPopupOpen && (
          <ChatRoom
            key={activeSalon.id}
            roomId={activeSalon.id}
            roomTitle={activeSalon.titre}
            roomDescription={activeSalon.description}
            currentUser={{
              id: "1",
              fullName: "Administration HAS",
              role: "admin",
              email: "admin@has.sn",
              avatarUrl: "/images/logo-has.jpg",
            }}
            isAdmin={true}
            isPopup={true}
            isOpen={isPopupOpen}
            onClose={() => setIsPopupOpen(false)}
            salons={salons}
            onSelectSalon={(newId) => setSelectedSalonId(newId)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
