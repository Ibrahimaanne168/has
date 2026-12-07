"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { dataUrlToBlob, downloadOrOpenDocument, getCourseDownloadUrl } from "@/lib/fileDownload";

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId?: string | null;
  fileUrl: string | null;
  fileName?: string | null;
  title: string;
  matiereName?: string | null;
  professeurName?: string | null;
  allowDownload?: boolean;
}

export function PdfViewerModal({
  isOpen,
  onClose,
  courseId,
  fileUrl,
  fileName,
  title,
  matiereName,
  allowDownload = true,
}: PdfViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [directOpenUrl, setDirectOpenUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || !fileUrl) {
      setBlobUrl(null);
      setDirectOpenUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let activeBlobUrl: string | null = null;

    setLoading(true);
    setError(null);
    setBlobUrl(null);

    const params = new URLSearchParams();
    if (courseId) params.set("id", courseId);
    if (!fileUrl.startsWith("data:")) params.set("url", fileUrl);
    if (fileName) params.set("name", fileName);
    params.set("preview", "1");
    const proxyPreviewUrl = `/api/academic/courses/download?${params.toString()}`;

    const isSupabasePublic =
      fileUrl.includes("supabase.co/storage/v1/object/public/") &&
      !fileUrl.includes("default-cours.pdf");

    setDirectOpenUrl(
      fileUrl.startsWith("data:")
        ? fileUrl
        : isSupabasePublic
          ? fileUrl.split("?")[0]
          : proxyPreviewUrl
    );

    async function loadPdf() {
      try {
        if (!fileUrl) return;
        if (fileUrl.startsWith("data:")) {
          const blob = dataUrlToBlob(fileUrl);
          activeBlobUrl = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
          if (!cancelled) {
            setBlobUrl(activeBlobUrl);
            setDirectOpenUrl(activeBlobUrl);
            setLoading(false);
          }
          return;
        }

        const tryFetchBlob = async (target: string): Promise<Blob | null> => {
          try {
            const res = await fetch(target, { cache: "no-store", redirect: "follow" });
            if (!res.ok) return null;
            const cType = (res.headers.get("content-type") || "").toLowerCase();
            if (cType.includes("application/json") || cType.includes("text/html")) return null;
            const buf = await res.arrayBuffer();
            if (!buf || buf.byteLength === 0) return null;
            return new Blob([buf], { type: "application/pdf" });
          } catch {
            return null;
          }
        };

        let pdfBlob: Blob | null = null;
        if (isSupabasePublic) {
          pdfBlob = await tryFetchBlob(fileUrl);
        } else if (!fileUrl.startsWith("http")) {
          pdfBlob = await tryFetchBlob(fileUrl);
        }
        if (!pdfBlob) {
          pdfBlob = await tryFetchBlob(proxyPreviewUrl);
        }

        if (cancelled) return;

        if (pdfBlob) {
          activeBlobUrl = URL.createObjectURL(pdfBlob);
          setBlobUrl(activeBlobUrl);
        } else if (!isSupabasePublic) {
          setError("Impossible de charger l'aperçu intégré.");
        }
      } catch {
        if (!cancelled) {
          setError("Impossible de charger le document PDF.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (activeBlobUrl && activeBlobUrl.startsWith("blob:")) {
        URL.revokeObjectURL(activeBlobUrl);
      }
    };
  }, [isOpen, courseId, fileUrl, fileName]);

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

  if (!mounted || !isOpen || !fileUrl) return null;

  const downloadName = fileName || `${(title || "document").replace(/[/\\?%*:|"<>]/g, "_")}.pdf`;
  const resolvedFrameUrl = blobUrl || directOpenUrl;

  const handleOpenNewTab = () => {
    const target = directOpenUrl || blobUrl || fileUrl;
    if (target) {
      window.open(target, "_blank", "noopener,noreferrer");
    }
  };

  const handleDownload = (e?: React.MouseEvent) => {
    const targetUrl = courseId
      ? getCourseDownloadUrl({ id: courseId, file_url: fileUrl, title, file_name: fileName }, downloadName)
      : fileUrl;
    downloadOrOpenDocument(targetUrl, downloadName, e);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-2.5 sm:p-5 bg-[#081729]/75 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-5xl h-[86dvh] sm:h-[88vh] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] sm:rounded-[20px] flex flex-col overflow-hidden shadow-2xl">
        {/* Barre supérieure */}
        <div className="flex items-center justify-between gap-2.5 px-3.5 sm:px-5 py-3 border-b border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              {matiereName && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#e0511b] block truncate">
                  {matiereName}
                </span>
              )}
              <h2 className="font-serif text-sm sm:text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                {title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {allowDownload && (
              <>
                <button
                  type="button"
                  onClick={handleOpenNewTab}
                  title="Ouvrir en plein écran"
                  className="min-h-[36px] px-2.5 sm:px-3 rounded-[10px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0e2643] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#1a2533] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span className="hidden sm:inline">Ouvrir</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  title="Télécharger"
                  className="min-h-[36px] px-2.5 sm:px-3 rounded-[10px] bg-[#0e2643] dark:bg-[#e0511b] hover:bg-[#17365d] dark:hover:bg-[#c84418] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span className="hidden sm:inline">Télécharger</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Barre mobile rapide (les navigateurs mobiles bloquent souvent l'aperçu PDF en iframe) */}
        {allowDownload && (
          <div className="md:hidden px-3.5 py-2.5 bg-[#f5f7fa] dark:bg-[#151D27] border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] truncate">
              Lecture mobile :
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenNewTab}
                className="px-3 py-1.5 rounded-[8px] bg-[#0e2643] text-white text-[11px] font-semibold cursor-pointer"
              >
                Ouvrir le PDF
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 rounded-[8px] bg-[#e0511b] text-white text-[11px] font-semibold cursor-pointer"
              >
                Télécharger
              </button>
            </div>
          </div>
        )}

        {/* Zone de lecture */}
        <div
          onContextMenu={(e) => {
            if (!allowDownload) e.preventDefault();
          }}
          className="flex-1 min-h-0 w-full bg-[#f5f7fa] dark:bg-[#0B0F14] relative overflow-hidden"
        >
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-white/90 dark:bg-[#111821]/90 z-10">
              <Loader2 className="w-7 h-7 animate-spin text-[#0e2643] dark:text-[#e0511b]" strokeWidth={1.8} />
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] font-medium">
                Chargement du PDF...
              </p>
            </div>
          )}

          {resolvedFrameUrl && !error ? (
            <iframe
              src={`${resolvedFrameUrl}#toolbar=${allowDownload ? 1 : 0}&navpanes=0&scrollbar=1`}
              title={title}
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center text-[#5a6a80] dark:text-[#AAB4C0]">
              <FileText className="w-10 h-10 text-[#8a98ab] dark:text-[#263241] mb-3" strokeWidth={1.5} />
              <p className="font-semibold text-sm text-[#0e2643] dark:text-[#F5F7FA]">
                {error || "Aperçu indisponible dans ce navigateur."}
              </p>
              {allowDownload && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenNewTab}
                    className="px-4 py-2 rounded-xl bg-[#0e2643] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Ouvrir le PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="px-4 py-2 rounded-xl bg-[#e0511b] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
