"use client";

import React, { useState } from "react";
import {
  X,
  ExternalLink,
  Copy,
  CheckCircle2,
  Video,
  FolderOpen,
  UploadCloud,
  Film,
  Sparkles,
  Info,
} from "lucide-react";
import { DRIVE_RECORDINGS, DriveFolderInfo } from "@/lib/driveLinks";

export function GoogleDriveIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 87.3 78" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
      <path d="M43.65 25 29.9 1.2C28.55 2 27.4 3.1 26.6 4.5L1.2 48.55C.4 49.95 0 51.5 0 53.05h27.5z" fill="#00ac47"/>
      <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 10.1z" fill="#ea4335"/>
      <path d="M43.65 25 57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.4-4.5 1.2z" fill="#00832d"/>
      <path d="M59.8 53.05H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.4 4.5-1.2z" fill="#2684fc"/>
      <path d="M73.4 26.5 60.7 4.5c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25l16.15 28.05h27.5c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
    </svg>
  );
}

interface DriveRecordingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: "etudiant" | "professeur" | "admin";
  userNiveau?: "L1" | "L2" | string;
}

export function DriveRecordingsModal({
  isOpen,
  onClose,
  role,
  userNiveau,
}: DriveRecordingsModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const isProf = role === "professeur" || role === "admin";
  const preferredNiveau = userNiveau?.toUpperCase().includes("2") ? "L2" : "L1";

  const handleCopy = (key: string, url: string) => {
    try {
      navigator?.clipboard?.writeText(url);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      // fallback
    }
  };

  const folders: DriveFolderInfo[] = isProf
    ? [DRIVE_RECORDINGS.L1, DRIVE_RECORDINGS.L2]
    : [DRIVE_RECORDINGS[preferredNiveau]];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#111821] w-full max-w-2xl rounded-t-[24px] sm:rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] overflow-hidden max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] text-[11px] font-semibold">
              <GoogleDriveIcon className="w-3.5 h-3.5" />
              <span>Google Drive Officiel</span>
            </div>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              {isProf
                ? "Dépôt des Enregistrements de Cours"
                : `Enregistrements & Replays — Licence ${preferredNiveau === "L2" ? "2" : "1"}`}
            </h2>
            <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-xl leading-relaxed">
              {isProf
                ? "Déposez vos enregistrements vidéo des cours en ligne pour permettre aux étudiants absents de rattraper leurs séances."
                : `Retrouvez tous les enregistrements vidéo des cours en ligne de votre promotion (${DRIVE_RECORDINGS[preferredNiveau].label}) sur Google Drive.`}
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
            title="Fermer"
          >
            <X className="w-4 h-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Contenu */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Note informative */}
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 rounded-[14px] p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" strokeWidth={1.8} />
            <div className="space-y-1">
              <p className="font-semibold">
                {isProf
                  ? "Consigne de dépôt pour les enseignants :"
                  : `Accès promotionnel réservé (${DRIVE_RECORDINGS[preferredNiveau].label}) :`}
              </p>
              <p className="text-amber-800/90 dark:text-amber-300/80 text-[11px] leading-relaxed">
                {isProf
                  ? "Après chaque cours sur Google Meet, téléchargez l'enregistrement ou importez-le directement dans le dossier Drive de la promotion (L1 ou L2). Nommez idéalement le fichier : DATE_MATIERE_TITRE.mp4 (ex: 2026-10-19_Analyse_Chapitre1.mp4)."
                  : `Ce dossier contient exclusivement les cours enregistrés de votre promotion (${DRIVE_RECORDINGS[preferredNiveau].label}). Cliquez sur le bouton ci-dessous pour ouvrir Google Drive et visionner les séances passées.`}
              </p>
            </div>
          </div>

          {/* Grille des 2 dossiers L1 & L2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {folders.map((folder) => {
              const isUserNiveau = folder.niveau === preferredNiveau;
              const isCopied = copiedKey === folder.niveau;

              return (
                <div
                  key={folder.niveau}
                  className={`rounded-[16px] border p-4 flex flex-col justify-between transition-colors ${
                    isUserNiveau && !isProf
                      ? "bg-[#f5f7fa] dark:bg-[#151D27] border-[#0e2643] dark:border-[#e0511b] ring-2 ring-[#0e2643]/10 dark:ring-[#e0511b]/20"
                      : "bg-white dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] bg-[#eef2f7] dark:bg-[#e0511b]/15 text-[#0e2643] dark:text-[#e0511b] font-bold text-xs">
                        <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.8} />
                        <span>{folder.badge}</span>
                      </span>

                      {isUserNiveau && !isProf && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                          Votre Promotion
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                        {folder.label}
                      </h3>
                      <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-1 leading-relaxed">
                        {folder.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#e6ebf2] dark:border-[#263241] flex flex-col gap-2">
                    <a
                      href={folder.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[12px] font-semibold text-xs transition-colors cursor-pointer ${
                        folder.niveau === "L1"
                          ? "bg-[#0e2643] hover:bg-[#17365d] text-white"
                          : "bg-[#e0511b] hover:bg-[#c84418] text-white"
                      }`}
                    >
                      <GoogleDriveIcon className="w-4 h-4" />
                      <span>
                        {isProf ? folder.profActionText : folder.studentActionText}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" strokeWidth={1.8} />
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopy(folder.niveau, folder.url)}
                      className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#182230] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" strokeWidth={1.8} />
                          <span className="text-emerald-600 dark:text-emerald-400">Lien copié dans le presse-papier</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Copier le lien direct du Drive</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pied de boîte */}
        <div className="px-5 py-3.5 bg-[#f5f7fa] dark:bg-[#151D27] border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3 text-xs text-[#5a6a80] dark:text-[#AAB4C0]">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#e0511b]" strokeWidth={1.8} />
            <span>Accès sécurisé réservé aux membres de HAS</span>
          </div>
          <button
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-[10px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#0e2643] dark:text-[#F5F7FA] font-semibold text-xs hover:bg-[#eef2f7] dark:hover:bg-[#1c2836] transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
