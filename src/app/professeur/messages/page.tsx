"use client";

import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Inbox,
  SendHorizontal,
  Send,
  CheckCircle2,
  X,
  User,
  GraduationCap,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  getStoredProfesseurs,
  getStoredDirectMessages,
  saveDirectMessage,
  markDirectMessageRead,
} from "@/lib/academicStorage";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";
import { Message } from "@/lib/types";

export default function ProfesseurMessagesPage() {
  const { prof } = useCurrentProfesseur();

  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [allMessages, setAllMessages] = useState<Message[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [replySent, setReplySent] = useState(false);

  const loadData = () => {
    const msgs = getStoredDirectMessages();
    setAllMessages(msgs);
  };

  useEffect(() => {
    loadData();
    window.addEventListener("has_academic_storage_updated", loadData);
    return () => window.removeEventListener("has_academic_storage_updated", loadData);
  }, []);

  // Messages reçus par ce professeur
  const inboxMessages = allMessages.filter(
    (m) =>
      m.receiver_id === prof.id ||
      m.receiver_id === prof.email ||
      m.receiver_id === String(prof.user_id)
  );

  // Messages envoyés par ce professeur
  const sentMessages = allMessages.filter(
    (m) =>
      m.sender_id === prof.id ||
      m.sender_id === prof.email ||
      m.sender_id === String(prof.user_id)
  );

  const displayedList = tab === "inbox" ? inboxMessages : sentMessages;
  const unreadCount = inboxMessages.filter((m) => !m.is_read).length;

  const handleSelectMessage = (msg: Message) => {
    setSelectedMessage(msg);
    if (tab === "inbox" && !msg.is_read) {
      markDirectMessageRead(msg.id);
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMessage || !replyContent.trim()) return;

    const reply: Message = {
      id: `reply-${Date.now()}`,
      sender_id: prof.id,
      receiver_id: selectedMessage.sender_id,
      subject: `Re: ${selectedMessage.subject}`,
      content: replyContent.trim(),
      is_read: false,
      parent_id: selectedMessage.id,
      created_at: new Date().toISOString(),
      sender: {
        id: prof.id,
        full_name: prof.full_name,
        role: "professeur",
        email: prof.email,
        username: prof.username || null,
        phone: prof.phone,
        matricule: prof.matricule,
        filiere_id: null,
        classe_id: null,
        bio: prof.bio,
        specialite: prof.specialite,
        avatar_url: prof.avatar_url || null,
        is_active: true,
        created_at: "",
        updated_at: "",
      },
      receiver: selectedMessage.sender,
    };

    saveDirectMessage(reply);
    setReplySent(true);
    setReplyContent("");

    setTimeout(() => {
      setReplySent(false);
      setReplyOpen(false);
    }, 1800);
  };

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      matriculeOrTitle={prof.matricule || "PROF001"}
      pageTitle="Messagerie étudiants"
      pageSubtitle="Questions et accompagnement des étudiants de vos promotions."
    >
      <div className="space-y-5">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => {
                setTab("inbox");
                setSelectedMessage(null);
              }}
              className={`min-h-[40px] flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 ${tab === "inbox"
                ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                }`}
            >
              <Inbox className="w-4 h-4" strokeWidth={1.8} />
              <span>Boîte de réception</span>
              {unreadCount > 0 && (
                <span className="bg-[#e0511b] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("sent");
                setSelectedMessage(null);
              }}
              className={`min-h-[40px] flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 ${tab === "sent"
                ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                }`}
            >
              <SendHorizontal className="w-4 h-4" strokeWidth={1.8} />
              <span>Messages envoyés · {sentMessages.length}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Liste des messages */}
              <div className="lg:col-span-5 space-y-2.5">
                {displayedList.length === 0 ? (
                  <div className="bg-white dark:bg-[#111821] rounded-xl border border-dashed border-slate-300 dark:border-[#263241] p-8 text-center space-y-2">
                    <MessageSquare className="w-8 h-8 text-slate-300 dark:text-[#687585] mx-auto" />
                    <p className="font-serif text-sm font-bold text-slate-800 dark:text-[#F5F7FA]">
                      <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-dashed border-[#e6ebf2] dark:border-[#263241] p-8 text-center space-y-2">
                        <MessageSquare className="w-8 h-8 text-[#8a98ab] dark:text-[#687585] mx-auto" strokeWidth={1.6} />
                        <p className="font-serif text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                          {tab === "inbox" ? "Aucun message reçu" : "Aucun message envoyé"}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[#AAB4C0] max-w-xs mx-auto">
                          <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-xs mx-auto">
                            {tab === "inbox"
                              ? "Vous n'avez aucune question étudiante en attente pour le moment."
                              : "Vous n'avez envoyé aucune réponse pour l'instant."}
                          </p>
                      </div>
                      ) : (
              displayedList.map((msg) => {
                const name =
                      tab === "inbox"
                      ? msg.sender?.full_name || "Étudiant HAS"
                      : msg.receiver?.full_name || "Destinataire";
                      const isSelected = selectedMessage?.id === msg.id;

                      return (
                      <div
                        key={msg.id}
                        onClick={() => handleSelectMessage(msg)}
                        className={`p-4 rounded-[16px] border cursor-pointer transition-all ${className = {`p-4 rounded-[16px] border cursor-pointer transition-colors ${isSelected
                          ? "border-[#0e2643] dark:border-[#e0511b] bg-white dark:bg-[#151D27] ring-2 ring-[#0e2643]/15"
                          : "border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] hover:border-[#0e2643]/30 dark:hover:border-[#38495d]"
                          } ${!msg.is_read && tab === "inbox" ? "border-l-4 border-l-[#e0511b]" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F5F7FA] truncate">
                      <span className="text-xs font-bold text-[#0d1b2f] dark:text-[#F5F7FA] truncate">
                        {name}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-[#687585] shrink-0">
                      <span className="text-[10px] text-[#8a98ab] dark:text-[#687585] shrink-0">
                        {new Date(msg.created_at).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                    <h4 className="text-sm font-serif font-bold text-slate-900 dark:text-[#F5F7FA] truncate">
                    <h4 className="text-sm font-serif font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                      {msg.subject}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-[#AAB4C0] line-clamp-1 mt-0.5">
                    <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-1 mt-0.5">
                      {msg.content}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Détail du message sélectionné */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] p-6 min-h-[400px] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)]">
          <div className="lg:col-span-7 bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-5 sm:p-6 min-h-[360px]">
            {selectedMessage ? (
              <div className="space-y-5">
                <div className="border-b border-slate-100 dark:border-[#263241] pb-4">
                  <h2 className="font-serif text-lg font-bold text-[#0f2744] dark:text-[#F5F7FA]">
                <div className="border-b border-[#e6ebf2] dark:border-[#263241] pb-4">
                  <h2 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                    {selectedMessage.subject}
                  </h2>
                  <div className="text-xs text-slate-500 dark:text-[#AAB4C0] mt-1">
                  <div className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-1">
                    {tab === "inbox" ? "De" : "À"} :{" "}
                    <strong className="text-slate-800 dark:text-[#F5F7FA]">
                    <strong className="text-[#0d1b2f] dark:text-[#F5F7FA]">
                      {tab === "inbox"
                        ? selectedMessage.sender?.full_name
                        : selectedMessage.receiver?.full_name}
                    </strong>
                    {" • "}
                    {new Date(selectedMessage.created_at).toLocaleString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <div className="text-sm text-slate-700 dark:text-[#F5F7FA] leading-relaxed whitespace-pre-line">
                <div className="text-sm text-[#0d1b2f] dark:text-[#F5F7FA] leading-relaxed whitespace-pre-line">
                  {selectedMessage.content}
                </div>

                {tab === "inbox" && !replyOpen && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-[40px]"
                    onClick={() => setReplyOpen(true)}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                    leftIcon={<Send className="w-3.5 h-3.5" strokeWidth={1.8} />}
                  >
                    Répondre à cet étudiant
                  </Button>
                )}

                {replyOpen && (
                  <div className="border border-slate-200/90 dark:border-[#263241] rounded-xl p-4 space-y-3 bg-slate-50/50 dark:bg-[#151D27]">
                  <div className="border border-[#e6ebf2] dark:border-[#263241] rounded-[16px] p-4 space-y-3 bg-[#f5f7fa] dark:bg-[#151D27]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 dark:text-[#F5F7FA]">Votre réponse académique</span>
                      <span className="text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA]">Votre réponse académique</span>
                      <button
                        onClick={() => setReplyOpen(false)}
                        className="text-slate-400 dark:text-[#687585] hover:text-slate-700 dark:hover:text-[#F5F7FA]"
                        className="w-8 h-8 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#687585] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA] hover:bg-white dark:hover:bg-[#111821] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <X className="w-4 h-4" strokeWidth={1.8} />
                      </button>
                    </div>

                    {replySent ? (
                      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm py-2">
                        <CheckCircle2 className="w-4 h-4" /> Réponse transmise avec succès !
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.8} /> Réponse transmise avec succès !
                      </div>
                    ) : (
                      <form onSubmit={handleSendReply} className="space-y-3">
                        <textarea
                          required
                          rows={4}
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder="Rédigez vos explications ou consignes pour l'étudiant..."
                          className="block w-full rounded-lg border border-slate-200/90 dark:border-[#263241] bg-white dark:bg-[#111821] p-3 text-sm text-slate-900 dark:text-[#F5F7FA] focus:border-[#0f2744] dark:focus:border-[#e0521c] focus:ring-1 focus:ring-[#0f2744] dark:focus:ring-[#e0521c]"
                          className="block w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] p-3 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] focus:border-[#0e2643] dark:focus:border-[#e0511b] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
                        />
                        <Button
                          type="submit"
                          variant="accent"
                          size="sm"
                          rightIcon={<Send className="w-3.5 h-3.5" />}
                          className="min-h-[42px]"
                          rightIcon={<Send className="w-3.5 h-3.5" strokeWidth={1.8} />}
                        >
                          Envoyer la réponse
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-[#687585] p-8 text-center min-h-[300px]">
                <MessageSquare className="w-12 h-12 text-slate-200 dark:text-[#263241] mb-3" />
                <p className="text-sm font-medium text-slate-600 dark:text-[#AAB4C0]">Sélectionnez un message</p>
                <p className="text-xs text-slate-400 dark:text-[#687585] mt-1">
              <div className="h-full flex flex-col items-center justify-center text-[#5a6a80] dark:text-[#687585] p-8 text-center min-h-[280px]">
                <MessageSquare className="w-10 h-10 text-[#cbd5e1] dark:text-[#263241] mb-3" strokeWidth={1.5} />
                <p className="text-sm font-semibold text-[#0e2643] dark:text-[#AAB4C0]">Sélectionnez un message</p>
                <p className="text-xs text-[#5a6a80] dark:text-[#687585] mt-1">
                  Les messages envoyés par vos étudiants apparaîtront ici
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
