"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  UserCheck,
  UserX,
  Clock,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Mail,
  GraduationCap,
  Calendar,
  Send,
  User,
  Check,
  X,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { markAccountAsDeleted, unmarkAccountAsDeleted } from "@/lib/academicStorage";
import { StudentPaymentStatus } from "@/lib/paymentValidation";
import { Card } from "@/components/ui/Card";

interface StudentCandidate {
  id: string;
  email: string;
  full_name: string;
  username: string | null;
  telephone: string | null;
  matricule: string | null;
  is_active: boolean;
  statut_inscription: "en_attente" | "valide" | "refuse" | null;
  date_validation_paiement?: string | null;
  date_expiration_paiement?: string | null;
  statut_paiement?: string | null;
  payment_info?: StudentPaymentStatus;
  filiere?: string;
  niveau?: string;
  created_at: string;
  updated_at?: string;
  user_metadata?: {
    filiere?: string;
    niveau?: string;
  };
}

export default function AdminInscriptionsPage() {
  const [candidates, setCandidates] = useState<StudentCandidate[]>([]);
  const [counts, setCounts] = useState({ pending: 0, validated: 0, expired: 0, rejected: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState<"pending" | "valide" | "expired" | "refuse" | "all">("pending");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadCandidates = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/validation-inscriptions?status=${statusFilter}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success) {
        const list: StudentCandidate[] = Array.isArray(data.students) ? data.students : [];
        // Si un compte réinscrit apparaît en attente côté serveur, lever tout ancien marqueur local sur cet email
        list.forEach((s) => {
          if (s.statut_inscription === "en_attente" || (!s.statut_inscription && !s.is_active)) {
            unmarkAccountAsDeleted(s.id, s.email, s.username, s.full_name);
          }
        });
        list.sort((a, b) => {
          const aPending = !a.statut_inscription || a.statut_inscription === "en_attente" ? 0 : 1;
          const bPending = !b.statut_inscription || b.statut_inscription === "en_attente" ? 0 : 1;
          if (aPending !== bPending) return aPending - bPending;
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        });
        setCandidates(list);
        if (data.counts) setCounts(data.counts);
      }
    } catch (err) {
      console.warn("[LOAD-CANDIDATES-ERROR]", err);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  const handleAction = async (
    studentId: string,
    action: "accept" | "renew_payment" | "reject" | "pending" | "delete",
    email?: string | null
  ) => {
    setActionLoading(studentId);
    setNotification(null);

    // Mise à jour optimiste immédiate :
    // - En cas de suppression ou si l'action fait sortir l'étudiant de l'onglet actif (ex: accept/reject quand on est sur "pending", accept sur "expired", reject sur "valide"),
    // l'étudiant disparaît instantanément de la liste affichée sans attendre le re-fetch !
    if (action === "delete") {
      markAccountAsDeleted(studentId, email);
      setCandidates((prev) => prev.filter((c) => c.id !== studentId && (!email || c.email?.toLowerCase() !== email.toLowerCase())));
      setCounts((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
    } else if (statusFilter === "pending" && (action === "accept" || action === "reject")) {
      setCandidates((prev) => prev.filter((c) => c.id !== studentId && (!email || c.email?.toLowerCase() !== email.toLowerCase())));
      setCounts((prev) => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        validated: action === "accept" ? prev.validated + 1 : prev.validated,
        rejected: action === "reject" ? prev.rejected + 1 : prev.rejected,
      }));
    } else if (statusFilter === "expired" && (action === "renew_payment" || action === "accept")) {
      setCandidates((prev) => prev.filter((c) => c.id !== studentId && (!email || c.email?.toLowerCase() !== email.toLowerCase())));
      setCounts((prev) => ({
        ...prev,
        expired: Math.max(0, prev.expired - 1),
        validated: prev.validated + 1,
      }));
    } else if (statusFilter === "valide" && action === "reject") {
      setCandidates((prev) => prev.filter((c) => c.id !== studentId && (!email || c.email?.toLowerCase() !== email.toLowerCase())));
      setCounts((prev) => ({
        ...prev,
        validated: Math.max(0, prev.validated - 1),
        rejected: prev.rejected + 1,
      }));
    }

    try {
      const res = await fetch("/api/admin/validation-inscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, email, action }),
      });
      const data = await res.json();
      if (data.success) {
        setNotification({
          type: "success",
          message: data.message || `Action effectuée avec succès.`,
        });
        loadCandidates();
      } else {
        setNotification({
          type: "error",
          message: data.error || "Une erreur est survenue lors de l'exécution de l'action.",
        });
        loadCandidates();
      }
    } catch {
      setNotification({
        type: "error",
        message: "Erreur réseau lors de la communication avec le serveur.",
      });
      loadCandidates();
    } finally {
      setActionLoading(null);
    }
  };

  const filteredCandidates = candidates.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.full_name && c.full_name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.telephone && c.telephone.includes(q)) ||
      (c.matricule && c.matricule.toLowerCase().includes(q)) ||
      (c.username && c.username.toLowerCase().includes(q))
    );
  });

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="admin@has.sn"
      matriculeOrTitle="Directeur des Admissions"
      pageTitle="Validation des inscriptions"
      pageSubtitle="Acceptez ou refusez les demandes."
    >
      <div className="space-y-4">
        {/* Bannière de notification flash */}
        {notification && (
          <div
            className={`p-4 rounded-[16px] border flex items-start justify-between gap-3 ${notification.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
              : "bg-red-50 dark:bg-rose-950/30 border-red-200 dark:border-rose-800 text-red-900 dark:text-rose-200"
              }`}
          >
            <div className="flex items-start gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" strokeWidth={1.8} />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-rose-400 shrink-0 mt-0.5" strokeWidth={1.8} />
              )}
              <p className="text-xs sm:text-sm font-medium leading-relaxed">{notification.message}</p>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-[#5a6a80] hover:text-[#0d1b2f] dark:hover:text-slate-200 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>
        )}

        {/* Compteurs statistiques */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div
            onClick={() => setStatusFilter("pending")}
            className={`p-4 lg:p-5 rounded-[16px] lg:rounded-[20px] border transition-all cursor-pointer ${statusFilter === "pending"
              ? "bg-amber-50/45 dark:bg-amber-950/25 border-[1.5px] border-[#e0a52b] dark:border-amber-600"
              : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] hover:border-[#e0a52b]"
              }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#b45309] dark:text-amber-400">
                En attente
              </span>
              <Clock className="w-4 h-4 text-[#d97706] dark:text-amber-400" strokeWidth={1.8} />
            </div>
            <p className="text-[26px] lg:text-[29px] font-serif font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none tabular-nums">
              {counts.pending}
            </p>
            <p className="text-[11px] text-[#5a6a80] dark:text-[#687585] mt-1.5">Nouvelles inscriptions</p>
          </div>

          <div
            onClick={() => setStatusFilter("expired")}
            className={`p-4 lg:p-5 rounded-[16px] lg:rounded-[20px] border transition-all cursor-pointer ${statusFilter === "expired"
              ? "bg-orange-50/45 dark:bg-orange-950/25 border-[1.5px] border-orange-300 dark:border-orange-600"
              : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] hover:border-orange-300"
              }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#c2410c] dark:text-orange-400">
                Paiement expiré
              </span>
              <AlertCircle className="w-4 h-4 text-[#e0511b]" strokeWidth={1.8} />
            </div>
            <p className="text-[26px] lg:text-[29px] font-serif font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none tabular-nums">
              {counts.expired}
            </p>
            <p className="text-[11px] text-[#5a6a80] dark:text-[#687585] mt-1.5">À revalider (+1 mois)</p>
          </div>

          <div
            onClick={() => setStatusFilter("valide")}
            className={`p-4 lg:p-5 rounded-[16px] lg:rounded-[20px] border transition-all cursor-pointer ${statusFilter === "valide"
              ? "bg-emerald-50/45 dark:bg-emerald-950/25 border-[1.5px] border-[#7fd1a6] dark:border-emerald-600"
              : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] hover:border-[#7fd1a6]"
              }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#0d8a53] dark:text-emerald-400">
                Validés
              </span>
              <CheckCircle2 className="w-4 h-4 text-[#0d8a53] dark:text-emerald-400" strokeWidth={1.8} />
            </div>
            <p className="text-[26px] lg:text-[29px] font-serif font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none tabular-nums">
              {counts.validated}
            </p>
            <p className="text-[11px] text-[#5a6a80] dark:text-[#687585] mt-1.5">Cotisation à jour</p>
          </div>

          <div
            onClick={() => setStatusFilter("refuse")}
            className={`p-4 lg:p-5 rounded-[16px] lg:rounded-[20px] border transition-all cursor-pointer ${statusFilter === "refuse"
              ? "bg-rose-50/45 dark:bg-rose-950/25 border-[1.5px] border-rose-300 dark:border-rose-700"
              : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] hover:border-rose-300"
              }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                Refusés
              </span>
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" strokeWidth={1.8} />
            </div>
            <p className="text-[26px] lg:text-[29px] font-serif font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none tabular-nums">
              {counts.rejected}
            </p>
            <p className="text-[11px] text-[#5a6a80] dark:text-[#687585] mt-1.5">Dossiers non retenus</p>
          </div>
        </div>

        {/* Filtres pills + recherche + bouton actualiser (alignés sur PC) */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setStatusFilter("pending")}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${statusFilter === "pending"
                ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
                }`}
            >
              En attente ({counts.pending})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("expired")}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${statusFilter === "expired"
                ? "bg-[#e0511b] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#c2410c] dark:text-orange-300"
                }`}
            >
              Paiement expiré ({counts.expired})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("valide")}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${statusFilter === "valide"
                ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
                }`}
            >
              Validés ({counts.validated})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("refuse")}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${statusFilter === "refuse"
                ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
                }`}
            >
              Refusés ({counts.rejected})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${statusFilter === "all"
                ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
                }`}
            >
              Tous ({counts.total})
            </button>
          </div>

          <div className="flex items-center gap-2 lg:min-w-[320px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5a6a80] absolute left-4 top-1/2 -translate-y-1/2" strokeWidth={1.8} />
              <input
                type="text"
                placeholder="Rechercher par nom ou email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[46px] lg:min-h-[48px] pl-11 pr-4 py-2 bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] focus:border-[#6093cb] rounded-[12px] text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
              />
            </div>
            <button
              type="button"
              onClick={loadCandidates}
              disabled={isLoading}
              title="Actualiser"
              className="min-w-[46px] min-h-[46px] px-3 sm:px-4 rounded-[14px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} strokeWidth={1.8} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
          </div>
        </div>

        {/* Liste des candidatures */}
        {isLoading ? (
          <div className="p-16 text-center bg-white dark:bg-[#111821] rounded-2xl border border-slate-200 dark:border-[#263241]">
            <RefreshCw className="w-8 h-8 text-[#0f2744] dark:text-[#e0521c] animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600 dark:text-[#AAB4C0]">
              Chargement des dossiers d&apos;inscription...
            </p>
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-[#111821] rounded-2xl border border-slate-200 dark:border-[#263241] space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-[#151D27] border border-slate-200 dark:border-[#263241] flex items-center justify-center mx-auto text-[#0f2744] dark:text-[#F5F7FA]">
              <UserCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold text-slate-800 dark:text-[#F5F7FA]">
                {statusFilter === "pending"
                  ? "Toutes les demandes en attente ont été traitées"
                  : statusFilter === "valide"
                    ? "Aucun dossier validé pour l'instant"
                    : statusFilter === "refuse"
                      ? "Aucun dossier refusé pour l'instant"
                      : "Aucun dossier ne correspond à votre recherche"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#AAB4C0] max-w-lg mx-auto">
                {statusFilter === "pending"
                  ? `Aucun nouveau candidat n'attend actuellement de validation. Vous pouvez consulter les dossiers déjà traités (${counts.validated} validé(s), ${counts.rejected} refusé(s)) ci-dessous :`
                  : "Modifiez votre recherche ou utilisez les filtres d'onglets pour accéder aux autres dossiers."}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="px-4 py-2 rounded-xl bg-[#0f2744] dark:bg-[#e0521c] text-white text-xs font-bold transition-all shadow-xs cursor-pointer hover:opacity-90"
              >
                Afficher tous les dossiers ({counts.total})
              </button>
              {counts.validated > 0 && statusFilter !== "valide" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("valide")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  Voir les validés ({counts.validated})
                </button>
              )}
              {counts.rejected > 0 && statusFilter !== "refuse" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("refuse")}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  Voir les refusés ({counts.rejected})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[repeat(auto-fit,minmax(380px,1fr))] gap-4">
            {filteredCandidates.map((c) => {
              const isPending = !c.statut_inscription || c.statut_inscription === "en_attente";
              const isValidated = c.statut_inscription === "valide";
              const isRejected = c.statut_inscription === "refuse";

              return (
                <div
                  key={c.id}
                  className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] lg:rounded-[20px] p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-4 shadow-[0_2px_8px_rgba(13,27,47,0.03)] transition-colors hover:border-[#0e2643]/30 dark:hover:border-slate-700"
                >
                  {/* Informations de base — Page 24 */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#0e2643] text-white flex items-center justify-center font-bold text-base shrink-0">
                      {(c.full_name || "E").charAt(0).toUpperCase()}
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div>
                        <h3 className="font-serif text-[16px] font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                          {c.full_name}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {isPending && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 dark:bg-amber-950/60 text-[#c2410c] dark:text-amber-300">
                              En attente
                            </span>
                          )}

                          {isValidated && !c.payment_info?.isExpired && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-[#0d8a53] dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" strokeWidth={1.8} />
                              Validé · Échéance : {c.payment_info?.shortExpirationDate}
                            </span>
                          )}

                          {isValidated && c.payment_info?.isExpired && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 dark:bg-orange-950/60 text-[#c2410c] dark:text-orange-300">
                              <AlertCircle className="w-3 h-3" strokeWidth={1.8} />
                              Paiement expiré le {c.payment_info?.shortExpirationDate}
                            </span>
                          )}

                          {isRejected && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                              Refusé
                            </span>
                          )}

                          {(c.niveau || c.user_metadata?.niveau) && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#AAB4C0]">
                              {c.niveau || c.user_metadata?.niveau}
                              {(c.filiere || c.user_metadata?.filiere) ? ` · ${c.filiere || c.user_metadata?.filiere}` : ""}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] space-y-0.5">
                        <p className="font-medium text-[#42526a] dark:text-[#F5F7FA] truncate">{c.email}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          <span>
                            Créé le{" "}
                            {new Date(c.created_at).toLocaleDateString("fr-FR", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            à{" "}
                            {new Date(c.created_at).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Boutons d'action administrative — Page 24 */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isPending ? (
                      <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full lg:w-auto">
                        <button
                          type="button"
                          disabled={actionLoading === c.id}
                          onClick={() => handleAction(c.id, "accept")}
                          className="min-h-[44px] w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2 rounded-[12px] bg-[#0d8a53] hover:bg-[#0a7345] text-white text-xs sm:text-sm font-bold transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-4 h-4" strokeWidth={2} />
                          <span>{actionLoading === c.id ? "Traitement..." : "Accepter"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={actionLoading === c.id}
                          onClick={() => handleAction(c.id, "reject")}
                          className="min-h-[44px] w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2 rounded-[12px] bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs sm:text-sm font-bold transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                          <X className="w-4 h-4" strokeWidth={2} />
                          <span>Refuser</span>
                        </button>
                      </div>
                    ) : isValidated ? (
                      <>
                        {c.payment_info?.isExpired ? (
                          <button
                            type="button"
                            disabled={actionLoading === c.id}
                            onClick={() => handleAction(c.id, "renew_payment")}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                            title="Valider la cotisation mensuelle pour 1 mois"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{actionLoading === c.id ? "Validation..." : "Valider le paiement (+1 mois)"}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={actionLoading === c.id}
                            onClick={() => handleAction(c.id, "renew_payment")}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
                            title="Prolonger l'accès d'un mois supplémentaire"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Renouveler (+1 mois)</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={actionLoading === c.id}
                          onClick={() => handleAction(c.id, "reject")}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 transition-colors cursor-pointer"
                          title="Désactiver et révoquer l'accès"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>Révoquer l&apos;accès</span>
                        </button>

                        <button
                          type="button"
                          disabled={actionLoading === c.id}
                          onClick={() => handleAction(c.id, "pending")}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-[#AAB4C0] hover:bg-slate-100 dark:hover:bg-[#151D27] border border-slate-200 dark:border-[#263241] transition-colors cursor-pointer"
                          title="Remettre le dossier en attente d'examen"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Remettre en attente</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={actionLoading === c.id}
                          onClick={() => handleAction(c.id, "accept")}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 transition-colors cursor-pointer"
                          title="Réexaminer et activer le compte"
                        >
                          <UserCheck className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Réexaminer et Accepter</span>
                        </button>

                        <button
                          type="button"
                          disabled={actionLoading === c.id}
                          onClick={() => handleAction(c.id, "pending")}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-[#AAB4C0] hover:bg-slate-100 dark:hover:bg-[#151D27] border border-slate-200 dark:border-[#263241] transition-colors cursor-pointer"
                          title="Remettre le dossier en attente d'examen"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Remettre en attente</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={actionLoading === c.id}
                      onClick={() => {
                        if (window.confirm(`Supprimer définitivement le compte et dossier de ${c.full_name} ?`)) {
                          handleAction(c.id, "delete", c.email);
                        }
                      }}
                      className="flex items-center gap-1 p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-colors cursor-pointer"
                      title="Supprimer définitivement ce compte"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
