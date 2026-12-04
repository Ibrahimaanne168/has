"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Shield, Clock, Activity, ChevronRight,
  UserPlus, KeyRound, BookOpen, Trash2, FileText,
  RefreshCw, Search, Calendar, CheckCircle,
  AlertTriangle, Download, X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  AuditEntry,
  getLocalAuditLogs,
  fetchServerAuditLogs,
  clearAllAuditLogs,
} from "@/lib/auditLogger";

const ACTION_TYPES: Array<{
  key: string;
  label: string;
  icon: React.ReactNode;
  color: string;
}> = [
  { key: "PUBLICATION_EDT", label: "Emploi du temps publié", icon: <Calendar className="w-4 h-4" />, color: "bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300" },
  { key: "MODIFICATION_EDT", label: "Emploi du temps modifié", icon: <Calendar className="w-4 h-4" />, color: "bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" },
  { key: "SUPPRESSION_EDT", label: "Séance EDT supprimée", icon: <Trash2 className="w-4 h-4" />, color: "bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300" },
  { key: "VALIDATION_INSCRIPTION_ACCEPTEE", label: "Inscription acceptée", icon: <CheckCircle className="w-4 h-4" />, color: "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300" },
  { key: "VALIDATION_INSCRIPTION_REFUSEE", label: "Inscription rejetée", icon: <AlertTriangle className="w-4 h-4" />, color: "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300" },
  { key: "DEMANDE_INSCRIPTION_ETUDIANT", label: "Demande inscription", icon: <UserPlus className="w-4 h-4" />, color: "bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300" },
  { key: "INSCRIPTION_ETUDIANT_2FA", label: "Inscription Étudiant 2FA", icon: <UserPlus className="w-4 h-4" />, color: "bg-teal-100 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300" },
  { key: "CONNEXION_REUSSIE", label: "Connexion réussie", icon: <Activity className="w-4 h-4" />, color: "bg-sky-100 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300" },
  { key: "MODIFICATION_MOT_DE_PASSE", label: "Changement MDP", icon: <KeyRound className="w-4 h-4" />, color: "bg-orange-100 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300" },
  { key: "PUBLICATION_COURS", label: "Cours publié", icon: <BookOpen className="w-4 h-4" />, color: "bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300" },
  { key: "SUPPRESSION_COMPTE", label: "Compte supprimé", icon: <Trash2 className="w-4 h-4" />, color: "bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300" },
  { key: "PUBLICATION_COMMUNIQUE", label: "Communiqué", icon: <FileText className="w-4 h-4" />, color: "bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300" },
  { key: "SYSTEME_INITIALISATION", label: "Initialisation système", icon: <Shield className="w-4 h-4" />, color: "bg-slate-100 dark:bg-[#151D27] text-[#0f2744] dark:text-[#F5F7FA]" },
  { key: "SECURITE_2FA_ACTIVE", label: "Sécurité 2FA active", icon: <Shield className="w-4 h-4" />, color: "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300" },
];

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedAction, setSelectedAction] = useState<string>("ALL");
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      // D'abord afficher les logs locaux instantanément
      setLogs(getLocalAuditLogs());
      // Puis rafraîchir depuis le serveur
      const serverLogs = await fetchServerAuditLogs();
      setLogs(serverLogs);
    } catch {
      setLogs(getLocalAuditLogs());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
    const handleUpdate = () => {
      setLogs(getLocalAuditLogs());
    };
    window.addEventListener("has_audit_logs_updated", handleUpdate);
    return () => window.removeEventListener("has_audit_logs_updated", handleUpdate);
  }, [loadLogs]);

  const getActionInfo = (action: string) => {
    const found = ACTION_TYPES.find((a) => a.key === action);
    if (found) return found;
    return {
      key: action,
      label: action.replace(/_/g, " "),
      icon: <Shield className="w-4 h-4" />,
      color: "bg-slate-100 dark:bg-[#151D27] text-slate-700 dark:text-[#AAB4C0]",
    };
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const diff = nowMs - new Date(dateStr).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return "À l'instant";
      if (mins < 60) return `Il y a ${mins} min`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `Il y a ${hours}h`;
      const days = Math.floor(hours / 24);
      return `Il y a ${days} jour(s)`;
    } catch {
      return dateStr;
    }
  };

  const formatExactDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchAction = selectedAction === "ALL" || log.action === selectedAction;
      if (!matchAction) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const userMatch = (log.user || "").toLowerCase().includes(q);
      const actionMatch = getActionInfo(log.action).label.toLowerCase().includes(q);
      return userMatch || actionMatch;
    });
  }, [logs, selectedAction, search]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-has-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = async () => {
    if (confirm("Confirmez-vous la réinitialisation complète du journal d'audit de sécurité ?")) {
      await clearAllAuditLogs();
      setLogs([]);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@halil-academie.com"
      matriculeOrTitle="ADM001"
      pageTitle="Journal d'audit"
      pageSubtitle="Traçabilité en temps réel des actions sensibles et opérations de gestion."
    >
      <div className="space-y-5">
        {/* Actions */}
        <div className="flex items-center justify-end gap-2">
          <Button
            onClick={loadLogs}
            variant="outline"
            size="sm"
            className="min-h-[42px]"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.8} />}
          >
            Actualiser
          </Button>
          <Button
            onClick={handleExportJson}
            variant="secondary"
            size="sm"
            className="min-h-[42px]"
            leftIcon={<Download className="w-3.5 h-3.5" strokeWidth={1.8} />}
          >
            Exporter
          </Button>
        </div>

        {/* Résumé des actions */}
        <div className="bg-white dark:bg-[#111821] rounded-[16px] border border-[#e6ebf2] dark:border-[#263241] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#f69562] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div>
              <span className="text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] block">
                Historique des actions
              </span>
              <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0]">
                {logs.length} action(s) enregistrée(s)
              </p>
            </div>
          </div>
          {logs.length > 0 && (
            <button
              onClick={handleClear}
              className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer self-start sm:self-auto"
            >
              Vider le journal
            </button>
          )}
        </div>

        {/* Filtres & Recherche */}
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6a80] dark:text-[#687585]" strokeWidth={1.8} />
              <input
                type="text"
                placeholder="Rechercher par utilisateur ou action..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-3 rounded-[12px] border border-transparent focus:border-[#6093cb] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] text-xs focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
              />
            </div>
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="min-h-[44px] px-3.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] text-xs focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
            >
              <option value="ALL">Tous les événements ({logs.length})</option>
              {ACTION_TYPES.map((a) => {
                const count = logs.filter((l) => l.action === a.key).length;
                return (
                  <option key={a.key} value={a.key}>
                    {a.label} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Pastilles d'actions rapides */}
          <div className="flex items-center gap-2 overflow-x-auto pt-2.5 border-t border-[#e6ebf2] dark:border-[#263241] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => setSelectedAction("ALL")}
              className={`min-h-[34px] px-3.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                selectedAction === "ALL"
                  ? "bg-[#0e2643] text-white dark:bg-[#e0511b]"
                  : "bg-[#f5f7fa] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
              }`}
            >
              Tous
            </button>
            {ACTION_TYPES.slice(0, 6).map((a) => (
              <button
                key={a.key}
                onClick={() => setSelectedAction(a.key)}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                  selectedAction === a.key
                    ? "ring-2 ring-[#0e2643] dark:ring-[#e0511b] font-bold"
                    : "opacity-90 hover:opacity-100"
                } ${a.color}`}
              >
                {a.icon}
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Table Journal */}
        <div className="bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] shadow-[0_2px_10px_rgba(13,27,47,0.03)] overflow-hidden">
          <div className="px-4 lg:px-5 py-3.5 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#0e2643] dark:text-[#e0511b]" strokeWidth={1.8} />
              <span className="text-xs font-bold text-[#0d1b2f] dark:text-[#F5F7FA]">
                {filteredLogs.length} entrée(s) affichée(s)
              </span>
            </div>
            {search && (
              <button
                onClick={() => setSearch("")}
                className="text-xs font-semibold text-[#5a6a80] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] cursor-pointer"
              >
                Effacer recherche
              </button>
            )}
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-full bg-[#f5f7fa] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#687585] flex items-center justify-center mx-auto">
                <Shield className="w-6 h-6" strokeWidth={1.6} />
              </div>
              <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                Aucune entrée trouvée
              </h3>
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-sm mx-auto leading-relaxed">
                {search || selectedAction !== "ALL"
                  ? "Aucun événement ne correspond à vos filtres de recherche."
                  : "Le journal d'audit est prêt. Toute nouvelle opération sensible apparaîtra automatiquement ici."}
              </p>
            </div>
          ) : (
            <>
              {/* Liste mobile */}
              <div className="md:hidden divide-y divide-[#e6ebf2] dark:divide-[#263241]">
                {filteredLogs.map((log) => {
                  const info = getActionInfo(log.action);
                  return (
                    <div
                      key={log.id}
                      onClick={() => setSelectedEntry(log)}
                      className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 hover:bg-[#f5f7fa]/70 dark:hover:bg-[#151D27]/70 transition-colors cursor-pointer group"
                    >
                      <div className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${info.color}`}>
                        {info.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#0d1b2f] dark:text-[#F5F7FA]">
                            {info.label}
                          </span>
                          <ChevronRight className="w-3 h-3 text-[#8a98ab] dark:text-[#687585]" strokeWidth={1.8} />
                          <span className="text-xs font-medium text-[#5a6a80] dark:text-[#AAB4C0] truncate max-w-xs">
                            {log.user}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] shrink-0">
                        <Clock className="w-3 h-3 text-[#8a98ab]" strokeWidth={1.8} />
                        <span>{formatRelativeTime(log.created_at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tableau pleine largeur PC */}
              <div className="hidden md:block overflow-x-auto max-h-[70vh]">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-[#f5f7fa] dark:bg-[#151D27] border-b border-[#e6ebf2] dark:border-[#263241]">
                    <tr>
                      <th className="text-left text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0] px-5 py-3.5">Action</th>
                      <th className="text-left text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0] px-5 py-3.5">Utilisateur</th>
                      <th className="text-right text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0] px-5 py-3.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6ebf2] dark:divide-[#263241]">
                    {filteredLogs.map((log) => {
                      const info = getActionInfo(log.action);
                      return (
                        <tr
                          key={`pc-audit-${log.id}`}
                          onClick={() => setSelectedEntry(log)}
                          className="group hover:bg-[#f5f7fa]/70 dark:hover:bg-[#151D27]/70 transition-colors cursor-pointer"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${info.color}`}>
                                {info.icon}
                              </div>
                              <span className="text-xs font-bold text-[#0d1b2f] dark:text-[#F5F7FA]">
                                {info.label}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-xs font-medium text-[#5a6a80] dark:text-[#AAB4C0]">
                            {log.user}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-[#5a6a80] dark:text-[#AAB4C0] whitespace-nowrap">
                            {formatRelativeTime(log.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Modal Détails */}
        {selectedEntry && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#081729]/60 backdrop-blur-[2px]">
            <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-t-[24px] sm:rounded-[20px] w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] text-[#e0511b] flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                  <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                    Détail de l&apos;événement d&apos;audit
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedEntry(null)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
                <div className="p-3 rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]">
                  <span className="text-[#5a6a80] dark:text-[#687585] block font-medium mb-0.5">Action</span>
                  <span className="font-bold text-[#0e2643] dark:text-[#F5F7FA] text-sm">
                    {getActionInfo(selectedEntry.action).label}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]">
                    <span className="text-[#5a6a80] dark:text-[#687585] block font-medium mb-0.5">Utilisateur</span>
                    <span className="font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] break-all">{selectedEntry.user}</span>
                  </div>
                  <div className="p-3 rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]">
                    <span className="text-[#5a6a80] dark:text-[#687585] block font-medium mb-0.5">Date et heure</span>
                    <span className="text-[#0d1b2f] dark:text-[#AAB4C0] font-medium">{formatExactDate(selectedEntry.created_at)}</span>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#e6ebf2] dark:border-[#263241] flex justify-end">
                <Button size="sm" variant="outline" className="min-h-[40px]" onClick={() => setSelectedEntry(null)}>
                  Fermer
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
