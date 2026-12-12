"use client";

import React, { useState, useEffect } from "react";
import {
  Video,
  X,
  ExternalLink,
  Copy,
  CheckCircle2,
  Trash2,
  Save,
  Clock,
  BookOpen,
  FolderOpen,
  ShieldCheck,
  Users,
  RefreshCw,
} from "lucide-react";
import { SeanceEDT } from "@/lib/types";
import {
  saveMeetLink,
  saveSeanceEDT,
  syncSeanceMeetToServer,
} from "@/lib/academicStorage";
import { Button } from "@/components/ui/Button";
import { DRIVE_RECORDINGS } from "@/lib/driveLinks";
import { GoogleDriveIcon } from "@/components/cours/DriveRecordingsModal";

interface ProfMeetModalProps {
  seance: SeanceEDT | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (updatedSeance: SeanceEDT) => void;
  userEmail?: string;
}

interface MeetAccessLogItem {
  id: string;
  student_name: string;
  matricule: string;
  email: string;
  niveau: string;
  filiere: string;
  accessed_at: string;
}

export function ProfMeetModal({
  seance,
  isOpen,
  onClose,
  onSaved,
  userEmail,
}: ProfMeetModalProps) {
  const [meetUrl, setMeetUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [accessLogs, setAccessLogs] = useState<MeetAccessLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [copyingEmails, setCopyingEmails] = useState(false);

  const loadAccessLogs = async (seanceId: string) => {
    await Promise.resolve();
    setLoadingLogs(true);
    try {
      const res = await fetch(
        `/api/academic/seances/join?mode=logs&seanceId=${encodeURIComponent(seanceId)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.logs)) {
          setAccessLogs(data.logs);
        }
      }
    } catch {
      // Ignore network errors cleanly
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !seance) return;
    let cancelled = false;
    const syncInitialState = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setMeetUrl(seance.meet_url || "");
      setToastMessage(null);
      await loadAccessLogs(seance.id);
    };
    void syncInitialState();
    return () => {
      cancelled = true;
    };
  }, [isOpen, seance]);

  if (!isOpen || !seance) return null;

  const handleCopyAllowedEmails = async () => {
    setCopyingEmails(true);
    try {
      const res = await fetch("/api/professeur/students", { cache: "no-store" });
      if (!res.ok) throw new Error("Impossible de charger la liste des étudiants.");
      const data = await res.json();
      const allStudents = Array.isArray(data.students) ? data.students : [];

      const seanceNiveau = (seance.niveau || "L1").toUpperCase();
      const seanceFilieres = (seance.filieres || []).map((f) => f.toUpperCase());

      const emails = Array.from(
        new Set(
          allStudents
            .filter((st: { niveau?: string; filiere?: string; email?: string }) => {
              if (!st.email) return false;
              const stNiv = (st.niveau || "L1").toUpperCase();
              const stFil = (st.filiere || "MPI").toUpperCase();
              if (stNiv !== seanceNiveau) return false;
              if (seanceFilieres.length > 0 && seanceFilieres.length < 3) {
                return seanceFilieres.includes(stFil);
              }
              return true;
            })
            .map((st: { email: string }) => st.email.trim())
        )
      ) as string[];

      if (emails.length === 0) {
        setToastMessage("Aucun étudiant validé trouvé pour cette promotion.");
      } else {
        await navigator.clipboard.writeText(emails.join(", "));
        setToastMessage(
          `✓ ${emails.length} e-mail(s) d'étudiants autorisés copié(s) — collez-les dans les invités Google Meet / Calendar.`
        );
      }
      setTimeout(() => setToastMessage(null), 5000);
    } catch {
      setToastMessage("Impossible de copier les e-mails pour le moment.");
      setTimeout(() => setToastMessage(null), 3500);
    } finally {
      setCopyingEmails(false);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        setMeetUrl(text.trim());
        setToastMessage("✓ Lien collé depuis le presse-papier");
        setTimeout(() => setToastMessage(null), 3000);
      }
    } catch {
      alert("Veuillez coller le lien directement dans le champ avec Ctrl+V.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    let cleanMeet = meetUrl.trim() || null;
    if (cleanMeet && !cleanMeet.startsWith("http://") && !cleanMeet.startsWith("https://")) {
      cleanMeet = `https://${cleanMeet}`;
    }

    const updatedSeance: SeanceEDT = {
      ...seance,
      meet_url: cleanMeet,
    };

    // 1. Sauvegarder dans le cache local persistant
    saveMeetLink(seance.id, cleanMeet);
    saveSeanceEDT(updatedSeance, userEmail);

    // 2. Synchroniser sur le serveur en direct pour tous les étudiants
    await syncSeanceMeetToServer(seance.id, cleanMeet, userEmail);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("has_academic_storage_updated"));
    }

    setIsSaving(false);
    if (onSaved) {
      onSaved(updatedSeance);
    }
    onClose();
  };

  const handleClear = async () => {
    setIsSaving(true);
    setMeetUrl("");
    saveMeetLink(seance.id, null);
    const updatedSeance: SeanceEDT = {
      ...seance,
      meet_url: null,
    };
    saveSeanceEDT(updatedSeance, userEmail);

    // Synchroniser la suppression sur le serveur
    await syncSeanceMeetToServer(seance.id, null, userEmail);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("has_academic_storage_updated"));
    }

    setIsSaving(false);
    if (onSaved) {
      onSaved(updatedSeance);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#081729]/60 backdrop-blur-[2px]">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] flex items-center justify-center text-[#e0511b] shrink-0">
              <Video className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base font-serif text-[#0e2643] dark:text-[#F5F7FA] truncate">Gérer mon lien Google Meet</h3>
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">Salle virtuelle pour vos étudiants</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[10px] flex items-center justify-center hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] text-[#5a6a80] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Corps */}
        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
          {/* Récapitulatif du cours */}
          <div className="p-3.5 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              <BookOpen className="w-4 h-4 text-[#e0511b] shrink-0" strokeWidth={1.8} />
              <span>{seance.matiere_nom}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#5a6a80] dark:text-[#AAB4C0] flex-wrap">
              <span className="font-bold text-[#0e2643] dark:text-[#F5F7FA]">{seance.jour}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                {seance.heure_debut} – {seance.heure_fin}
              </span>
              <span>•</span>
              <span>Promotion {seance.niveau || "HAS"}</span>
            </div>
          </div>

          {toastMessage && (
            <div className="p-3 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.8} />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Étape 1 : Ouvrir Google Meet */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
              Étape 1 : Créer votre réunion sur Google Meet
            </label>
            <a
              href="https://meet.google.com/new"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[12px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors text-center"
            >
              <Video className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              <span>Ouvrir Google Meet (Créer la réunion)</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" strokeWidth={1.8} />
            </a>
            <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              Google Meet s&apos;ouvre dans un nouvel onglet. Copiez l&apos;adresse de votre réunion puis collez-la à l&apos;étape 2 ci-dessous.
            </p>
          </div>

          {/* Étape 2 : Coller le lien */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                Étape 2 : Coller le lien de votre réunion
              </label>
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="text-[11px] font-semibold text-[#0e2643] hover:underline dark:text-cyan-400 inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" strokeWidth={1.8} />
                Coller depuis presse-papier
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] font-mono text-xs focus:border-[#6093cb] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
              />
            </div>
            <p className="text-[11px] text-[#8a98ab] dark:text-[#687585] mt-1.5">
              Ce lien sera immédiatement affiché aux étudiants dans leur emploi du temps et leur permettra de rejoindre votre cours.
            </p>
          </div>

          {/* Contrôle anti-intrus Google Meet (Options 1 + 2) */}
          <div className="p-3.5 rounded-[14px] bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" strokeWidth={2} />
                <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                  Contrôle anti-partage Google Meet
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyAllowedEmails}
                disabled={copyingEmails}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                <Users className="w-3 h-3" />
                <span>{copyingEmails ? "Copie..." : "Copier e-mails classe"}</span>
              </button>
            </div>
            <p className="text-[11px] text-emerald-900/85 dark:text-emerald-200/80 leading-relaxed">
              Sur HAS, le lien Meet n&apos;est plus copiable ni accessible hors créneau. Dans Google Meet (cadenas → Commandes de l&apos;organisateur), activez <strong>Accès : « Restreint »</strong> et collez les e-mails ci-dessus ou n&apos;acceptez que les élèves listés ci-dessous.
            </p>

            {/* Journal des connexions HAS en direct (24h) */}
            <div className="pt-2 border-t border-emerald-200/70 dark:border-emerald-800/50 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-emerald-900 dark:text-emerald-300">
                  Élèves ayant cliqué « Rejoindre » via HAS ({accessLogs.length})
                </span>
                <button
                  type="button"
                  onClick={() => void loadAccessLogs(seance.id)}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300 hover:underline font-semibold cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingLogs ? "animate-spin" : ""}`} />
                  Actualiser
                </button>
              </div>
              {accessLogs.length > 0 ? (
                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {accessLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 text-[11px] bg-white/80 dark:bg-[#111821] px-2.5 py-1 rounded-[8px] border border-emerald-100 dark:border-emerald-900/40"
                    >
                      <span className="font-semibold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                        {log.student_name}
                        {log.matricule ? ` (${log.matricule})` : ""}
                      </span>
                      <span className="text-[10px] text-[#5a6a80] dark:text-[#AAB4C0] shrink-0">
                        {new Date(log.accessed_at).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-emerald-800/75 dark:text-emerald-300/70">
                  Aucun clic d&apos;accès enregistré pour cette séance sur les dernières 24h.
                </p>
              )}
            </div>
          </div>

          {/* Rappel Enregistrement Vidéo pour les Absents */}
          <div className="p-3.5 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] space-y-2">
            <div className="flex items-center gap-2">
              <GoogleDriveIcon className="w-3.5 h-3.5" />
              <span className="text-xs font-bold text-[#0e2643] dark:text-cyan-300">
                Enregistrement de la séance (Google Drive)
              </span>
            </div>
            <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              Pour permettre aux étudiants absents de rattraper ce cours, pensez à lancer l&apos;enregistrement dans Google Meet. Déposez ensuite le fichier vidéo dans le dossier Drive de la promotion :
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href={DRIVE_RECORDINGS.L1.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-blue-900 text-[#0e2643] dark:text-cyan-300 hover:bg-[#eef2f7] text-[11px] font-semibold"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#0e2643] dark:text-cyan-300" strokeWidth={1.8} />
                <span>Drive L1</span>
                <ExternalLink className="w-3 h-3 opacity-70" strokeWidth={1.8} />
              </a>
              <a
                href={DRIVE_RECORDINGS.L2.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] bg-white dark:bg-[#111821] border border-[#f5d5c6] dark:border-orange-900 text-[#e0511b] hover:bg-[#fdf1eb] text-[11px] font-semibold"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                <span>Drive L2</span>
                <ExternalLink className="w-3 h-3 opacity-70" strokeWidth={1.8} />
              </a>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2">
            <div>
              {seance.meet_url && (
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 dark:hover:text-red-400 font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                  Retirer
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-[42px]" onClick={onClose} disabled={isSaving}>
                Annuler
              </Button>
              <Button
                type="submit"
                variant="accent"
                size="sm"
                className="min-h-[42px]"
                isLoading={isSaving}
                leftIcon={<Save className="w-3.5 h-3.5" strokeWidth={1.8} />}
              >
                Enregistrer
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
