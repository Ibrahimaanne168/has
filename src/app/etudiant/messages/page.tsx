"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  MessageSquare,
  Send,
  User,
  Inbox,
  SendHorizontal,
  Plus,
  CheckCircle2,
  Clock,
  ShieldCheck,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useCurrentUser } from "@/lib/useCurrentUser";
import {
  getStoredDirectMessages,
  saveDirectMessage,
  markDirectMessageRead,
  getAccessibleProfesseurs,
} from "@/lib/academicStorage";
import { Message, Professeur } from "@/lib/types";

function EtudiantMessagesContent() {
  const { user } = useCurrentUser();
  const searchParams = useSearchParams();
  const preDestId = searchParams.get("dest");
  const preDestName = searchParams.get("name");

  const classeCode = user.classe?.code || "L1-MPI";
  const classeUpper = classeCode.toUpperCase();
  const niveau = (
    user.classe?.niveau ||
    (classeUpper.includes("NB") ? "NB" : classeUpper.startsWith("L2") ? "L2" : "L1")
  ) as "L1" | "L2" | "NB";

  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [allMessages, setAllMessages] = useState<Message[]>([]);
  const [accessibleProfs, setAccessibleProfs] = useState<Professeur[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Formulaire nouveau message
  const [targetRecipient, setTargetRecipient] = useState(preDestId || "admin-id");
  const [newSubject, setNewSubject] = useState("");
  const [newContent, setNewContent] = useState("");
  const [sendSuccess, setSendSuccess] = useState(false);

  const loadData = () => {
    const msgs = getStoredDirectMessages();
    setAllMessages(msgs);
    const profs = getAccessibleProfesseurs(niveau, classeCode);
    setAccessibleProfs(profs);
  };

  useEffect(() => {
    loadData();
    window.addEventListener("has_academic_storage_updated", loadData);
    return () => window.removeEventListener("has_academic_storage_updated", loadData);
  }, [niveau, classeCode]);

  useEffect(() => {
    if (preDestId) {
      setTargetRecipient(preDestId);
      setModalOpen(true);
    }
  }, [preDestId]);

  // Messages reçus par l'étudiant
  const inboxMessages = allMessages.filter(
    (m) => m.receiver_id === user.id || m.receiver_id === user.email
  );

  // Messages envoyés par l'étudiant
  const sentMessages = allMessages.filter(
    (m) => m.sender_id === user.id || m.sender_id === user.email || m.sender_id === "student-me"
  );

  const displayedList = tab === "inbox" ? inboxMessages : sentMessages;

  const handleSelectMessage = (msg: Message) => {
    setSelectedMessage(msg);
    if (tab === "inbox" && !msg.is_read) {
      markDirectMessageRead(msg.id);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newContent.trim()) return;

    let receiverName = "Administration HAS";
    let receiverRole = "admin";

    if (targetRecipient !== "admin-id") {
      const foundProf = accessibleProfs.find((p) => p.id === targetRecipient);
      if (foundProf) {
        receiverName = foundProf.full_name;
        receiverRole = "professeur";
      }
    }

    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      sender_id: user.id || user.email || "student-me",
      receiver_id: targetRecipient,
      subject: newSubject.trim(),
      content: newContent.trim(),
      is_read: false,
      parent_id: null,
      created_at: new Date().toISOString(),
      sender: {
        id: user.id || "student-me",
        full_name: user.full_name,
        email: user.email,
        role: "etudiant",
        username: user.username,
        phone: user.phone,
        matricule: user.matricule,
        filiere_id: user.filiere_id,
        classe_id: user.classe_id,
        bio: user.bio,
        specialite: user.specialite,
        avatar_url: user.avatar_url,
        is_active: true,
        created_at: "",
        updated_at: "",
      },
      receiver: {
        id: targetRecipient,
        full_name: receiverName,
        email: "",
        role: receiverRole as any,
        username: null,
        phone: null,
        matricule: null,
        filiere_id: null,
        classe_id: null,
        bio: null,
        specialite: null,
        avatar_url: null,
        is_active: true,
        created_at: "",
        updated_at: "",
      },
    };

    saveDirectMessage(newMsg);
    setSendSuccess(true);

    setTimeout(() => {
      setSendSuccess(false);
      setModalOpen(false);
      setNewSubject("");
      setNewContent("");
      setTab("sent");
      setSelectedMessage(newMsg);
    }, 1200);
  };

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={niveau}
      pageTitle="Messagerie académique"
      pageSubtitle={`Échangez avec vos enseignants et l'administration · ${classeCode}.`}
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button
            variant="accent"
            size="md"
            onClick={() => setModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}
            className="w-full sm:w-auto min-h-[46px]"
          >
            Nouveau message
          </Button>
        </div>

        {/* Onglets Réception / Envoyés */}
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => {
              setTab("inbox");
              setSelectedMessage(null);
            }}
            className={`min-h-[40px] flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 ${
              tab === "inbox"
                ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
            }`}
          >
            <Inbox className="w-4 h-4" strokeWidth={1.8} />
            <span>Boîte de réception · {inboxMessages.length}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("sent");
              setSelectedMessage(null);
            }}
            className={`min-h-[40px] flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 ${
              tab === "sent"
                ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
            }`}
          >
            <SendHorizontal className="w-4 h-4" strokeWidth={1.8} />
            <span>Messages envoyés · {sentMessages.length}</span>
          </button>
        </div>

        {/* Vue 2 colonnes : Liste et Détail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Colonne Liste */}
          <div className="lg:col-span-5 space-y-2.5">
            {displayedList.length === 0 ? (
              <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-dashed border-[#e6ebf2] dark:border-[#263241] p-8 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-[#8a98ab] dark:text-[#687585] mx-auto" strokeWidth={1.6} />
                <p className="font-serif text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                  {tab === "inbox" ? "Boîte de réception vide" : "Aucun message envoyé"}
                </p>
                <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-xs mx-auto">
                  {tab === "inbox"
                    ? "Vous n'avez pas encore reçu de message direct de vos enseignants."
                    : "Vous n'avez envoyé aucun message pour le moment. Cliquez sur Nouveau message pour poser une question."}
                </p>
              </div>
            ) : (
              displayedList.map((msg) => {
                const correspondentName =
                  tab === "inbox"
                    ? msg.sender?.full_name || "Expéditeur HAS"
                    : msg.receiver?.full_name || "Destinataire";
                const isSelected = selectedMessage?.id === msg.id;

                return (
                  <div
                    key={msg.id}
                    onClick={() => handleSelectMessage(msg)}
                    className={`p-4 rounded-[16px] border cursor-pointer transition-colors ${
                      isSelected
                        ? "border-[#0e2643] dark:border-[#e0511b] bg-white dark:bg-[#151D27] ring-2 ring-[#0e2643]/15"
                        : "border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] hover:border-[#0e2643]/30 dark:hover:border-[#38495d]"
                    } ${!msg.is_read && tab === "inbox" ? "font-semibold bg-[#f5f7fa]/70 dark:bg-[#151D27] border-l-4 border-l-[#e0511b]" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-[#0d1b2f] dark:text-[#F5F7FA] truncate">
                        {correspondentName}
                      </span>
                      <span className="text-[10px] text-[#8a98ab] dark:text-[#687585] shrink-0">
                        {new Date(msg.created_at).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>

                    <h4 className="text-sm font-serif font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                      {msg.subject}
                    </h4>

                    <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-2 mt-1">
                      {msg.content}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Colonne Détail Message */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-5 sm:p-6 min-h-[360px] flex flex-col justify-between">
            {selectedMessage ? (
              <div className="space-y-5">
                <div className="border-b border-[#e6ebf2] dark:border-[#263241] pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                        {selectedMessage.subject}
                      </h2>
                      <div className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-1 flex flex-wrap items-center gap-2">
                        <span>
                          {tab === "inbox" ? "De :" : "À :"}{" "}
                          <strong className="text-[#0d1b2f] dark:text-[#F5F7FA]">
                            {tab === "inbox"
                              ? selectedMessage.sender?.full_name
                              : selectedMessage.receiver?.full_name}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(selectedMessage.created_at).toLocaleString("fr-FR", {
                            day: "numeric",
                            month: "long",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-sm text-[#0d1b2f] dark:text-[#F5F7FA] leading-relaxed whitespace-pre-line py-1">
                  {selectedMessage.content}
                </div>

                {tab === "inbox" && (
                  <div className="pt-4 border-t border-[#e6ebf2] dark:border-[#263241]">
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-[40px]"
                      onClick={() => {
                        setTargetRecipient(selectedMessage.sender_id);
                        setNewSubject(`Re: ${selectedMessage.subject}`);
                        setModalOpen(true);
                      }}
                      leftIcon={<Send className="w-3.5 h-3.5" strokeWidth={1.8} />}
                    >
                      Répondre à ce message
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-[#5a6a80] dark:text-[#687585] p-8 min-h-[280px]">
                <MessageSquare className="w-10 h-10 text-[#cbd5e1] dark:text-[#263241] mb-3" strokeWidth={1.5} />
                <p className="text-sm font-semibold text-[#0e2643] dark:text-[#AAB4C0]">Sélectionnez un message</p>
                <p className="text-xs text-[#5a6a80] dark:text-[#687585] mt-1">
                  Cliquez sur un élément de la liste pour en lire l&apos;intégralité
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Nouveau Message */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-t-[24px] sm:rounded-[20px] max-w-lg w-full max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                  Nouveau message
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <span className="sr-only">Fermer</span>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                </button>
              </div>

              <div className="p-5 overflow-y-auto">
                {sendSuccess ? (
                  <div className="p-4 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
                    <span className="text-sm font-medium">Votre message a été transmis avec succès.</span>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                        Destinataire (classe {classeCode})
                      </label>
                      <select
                        value={targetRecipient}
                        onChange={(e) => setTargetRecipient(e.target.value)}
                        className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                      >
                        <optgroup label="Administration & Scolarité">
                          <option value="admin-id">Direction Générale & Scolarité HAS</option>
                        </optgroup>
                        <optgroup label={`Vos Professeurs (${classeCode})`}>
                          {accessibleProfs.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.full_name} ({p.specialite})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    <Input
                      label="Objet du message"
                      required
                      placeholder="Ex. Précision sur le cours d'Algèbre..."
                      value={newSubject}
                      onChange={(e) => setNewSubject(e.target.value)}
                    />

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                        Contenu du message
                      </label>
                      <textarea
                        required
                        rows={5}
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        placeholder="Rédigez votre demande ou question académique..."
                        className="block w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] p-3 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80] dark:placeholder-[#687585] focus:border-[#6093cb] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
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
                        rightIcon={<Send className="w-3.5 h-3.5" strokeWidth={1.8} />}
                      >
                        Envoyer
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function EtudiantMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0f2744]"></div>
        </div>
      }
    >
      <EtudiantMessagesContent />
    </Suspense>
  );
}
