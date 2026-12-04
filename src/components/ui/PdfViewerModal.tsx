"use client";

import React, { useEffect, useState } from "react";
import { X, Download, ExternalLink, FileText, Loader2, Maximize2 } from "lucide-react";
import { dataUrlToBlob, isIOSDevice, downloadOrOpenDocument } from "@/lib/fileDownload";

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string | null;
  fileName?: string | null;
  title: string;
  matiereName?: string | null;
  professeurName?: string | null;
}

export function PdfViewerModal({
  isOpen,
  onClose,
  fileUrl,
  fileName,
  title,
  matiereName,
  professeurName,
}: PdfViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !fileUrl) {
      setBlobUrl(null);
      return;
    }

    setLoading(true);
    setError(null);

    let activeBlobUrl: string | null = null;

    try {
      if (fileUrl.startsWith("data:")) {
        const blob = dataUrlToBlob(fileUrl);
        activeBlobUrl = URL.createObjectURL(blob);
        setBlobUrl(activeBlobUrl);
        setLoading(false);
      } else if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
        // Toutes les URLs distantes passent par notre proxy serveur pour éviter CORS Supabase
        const proxyUrl = `/api/academic/courses/download?url=${encodeURIComponent(fileUrl)}&preview=1`;
        setBlobUrl(proxyUrl);
        setLoading(false);
      } else {
        // URLs locales / API proxy déjà formées
        setBlobUrl(fileUrl);
        setLoading(false);
      }
    } catch (err) {
      console.warn("Erreur préparation visualisation PDF:", err);
      setBlobUrl(fileUrl);
      setLoading(false);
    }

    return () => {
      if (activeBlobUrl && activeBlobUrl.startsWith("blob:")) {
        URL.revokeObjectURL(activeBlobUrl);
      }
    };
  }, [isOpen, fileUrl]);

  // Fermer sur Échap
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !fileUrl) return null;

  const downloadName = fileName || `${(title || "document").replace(/[/\\?%*:|"<>]/g, "_")}.pdf`;

  const handleOpenNewTab = () => {
    if (blobUrl) {
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleDownload = () => {
    const targetUrl = fileUrl || blobUrl;
    if (!targetUrl) return;
    downloadOrOpenDocument(targetUrl, downloadName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-[#081729]/70 backdrop-blur-[2px]">
      {/* Conteneur principal de la visionneuse */}
      <div className="relative w-full max-w-5xl h-[92dvh] sm:h-[90vh] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-t-[24px] sm:rounded-[20px] flex flex-col overflow-hidden">
        
        {/* Barre d'outils supérieure */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {matiereName && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#e0511b] truncate">
                    {matiereName}
                  </span>
                )}
                {professeurName && (
                  <span className="text-[10px] text-[#5a6a80] dark:text-[#687585] hidden sm:inline">
                    • {professeurName}
                  </span>
                )}
              </div>
              <h2 className="font-serif text-sm sm:text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                {title}
              </h2>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewTab}
              title="Ouvrir dans un nouvel onglet"
              className="min-h-[38px] px-2.5 sm:px-3.5 rounded-[10px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0e2643] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#1a2533] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" strokeWidth={1.8} />
              <span className="hidden sm:inline">Plein écran</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              title="Télécharger une copie locale"
              className="min-h-[38px] px-2.5 sm:px-3.5 rounded-[10px] bg-[#0e2643] dark:bg-[#e0511b] hover:bg-[#17365d] dark:hover:bg-[#c84418] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={1.8} />
              <span className="hidden sm:inline">Télécharger</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Fermer la visionneuse"
              aria-label="Fermer"
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer ml-0.5"
            >
              <X className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Zone de lecture du PDF */}
        <div className="flex-1 w-full h-full bg-[#f5f7fa] dark:bg-[#0B0F14] relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/85 dark:bg-[#111821]/85 z-10">
              <Loader2 className="w-8 h-8 animate-spin text-[#0e2643] dark:text-[#e0511b]" strokeWidth={1.8} />
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] font-medium">
                Chargement du document PDF en cours...
              </p>
            </div>
          )}

          {blobUrl ? (
            <iframe
              src={`${blobUrl}#toolbar=1&navpanes=0&scrollbar=1`}
              title={title}
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center text-[#5a6a80] dark:text-[#AAB4C0]">
              <FileText className="w-12 h-12 text-[#8a98ab] dark:text-[#263241] mb-3" strokeWidth={1.5} />
              <p className="font-semibold text-sm text-[#0e2643] dark:text-[#F5F7FA]">
                Impossible de charger le document dans le lecteur intégré.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="mt-4 px-4 py-2 rounded-xl bg-[#0f2744] text-white text-xs font-semibold flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Télécharger le fichier directement
              </button>
            </div>
          )}
        </div>

        {/* Pied de visionneuse avec rappel discret */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-[#111821] border-t border-slate-200/80 dark:border-[#263241] flex items-center justify-between text-[11px] text-slate-400 dark:text-[#687585]">
          <span>Lecteur officiel • Halil Académie Scientifique</span>
          <span className="hidden sm:inline">Appuyez sur Échap pour fermer</span>
        </div>
      </div>
    </div>
  );
}
