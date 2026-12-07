"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import {
  X,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
} from "lucide-react";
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
  fullScreen?: boolean;
}

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  allowDownload: boolean;
  onPageVisible: (pageNumber: number) => void;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  allowDownload,
  onPageVisible,
}: PdfPageCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldRender(true);
      return;
    }

    const renderObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
        }
      },
      { rootMargin: "700px 0px" }
    );
    renderObserver.observe(el);

    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            onPageVisible(pageNumber);
          }
        }
      },
      { threshold: [0.45] }
    );
    activeObserver.observe(el);

    return () => {
      renderObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [pageNumber, onPageVisible]);

  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    async function renderPage() {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(260, containerWidth);
        const fitWidthScale = Math.min(availableWidth, 980) / baseViewport.width;
        const cssScale = fitWidthScale * zoom;
        const viewport = page.getViewport({ scale: cssScale });

        setDimensions({
          width: Math.floor(viewport.width),
          height: Math.floor(viewport.height),
        });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });

        await renderTask.promise;
      } catch (err: unknown) {
        const name = err instanceof Error ? err.name : "";
        if (name !== "RenderingCancelledException" && !cancelled) {
          console.warn(`Erreur rendu page PDF ${pageNumber}:`, err);
        }
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // Ignore cancelled task cleanup errors
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom, shouldRender]);

  return (
    <div
      ref={wrapperRef}
      style={{
        minHeight: dimensions ? `${dimensions.height}px` : "420px",
        width: dimensions ? `${dimensions.width}px` : "100%",
        maxWidth: "100%",
        WebkitTouchCallout: allowDownload ? undefined : "none",
      }}
      className="relative mx-auto bg-white shadow-[0_8px_30px_rgba(0,0,0,0.38)] rounded-[6px] sm:rounded-[10px] overflow-hidden flex items-center justify-center"
    >
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => {
          if (!allowDownload) e.preventDefault();
        }}
        onDragStart={(e) => {
          if (!allowDownload) e.preventDefault();
        }}
        className={`block bg-white ${allowDownload ? "" : "select-none"}`}
      />
      {/* Couche transparente anti-clic droit / enregistrement image lorsque le téléchargement est désactivé */}
      {!allowDownload && (
        <div
          aria-hidden="true"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          className="absolute inset-0 z-[2] bg-transparent select-none"
          style={{ WebkitTouchCallout: "none" }}
        />
      )}
    </div>
  );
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
  fullScreen,
}: PdfViewerModalProps) {
  const isFullScreenMode = fullScreen ?? !allowDownload;

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(null);
  const [directOpenUrl, setDirectOpenUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [retryNonce, setRetryNonce] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [containerWidth, setContainerWidth] = useState<number>(800);

  const modalRootRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Mesurer la largeur disponible pour ajuster chaque page à l'écran de l'appareil
  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateWidth = () => {
      const style = window.getComputedStyle(container);
      const padLeft = parseFloat(style.paddingLeft || "0");
      const padRight = parseFloat(style.paddingRight || "0");
      const innerWidth = container.clientWidth - padLeft - padRight;
      if (innerWidth > 0) setContainerWidth(innerWidth);
    };

    updateWidth();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(container);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [isOpen, isFullScreenMode]);

  useEffect(() => {
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!isOpen || !fileUrl) {
      return;
    }

    let cancelled = false;
    let activeImageUrl: string | null = null;
    let activeLoadingTask: PDFDocumentLoadingTask | null = null;

    const params = new URLSearchParams();
    if (courseId) params.set("id", courseId);
    if (!fileUrl.startsWith("data:")) params.set("url", fileUrl);
    if (fileName) params.set("name", fileName);
    params.set("preview", "1");
    const proxyPreviewUrl = `/api/academic/courses/download?${params.toString()}`;

    const isSupabasePublic =
      fileUrl.includes("supabase.co/storage/v1/object/public/") &&
      !fileUrl.includes("default-cours.pdf");

    async function fetchDocumentPayload(): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
      if (!fileUrl) return null;

      if (fileUrl.startsWith("data:")) {
        const blob = dataUrlToBlob(fileUrl);
        return { buffer: await blob.arrayBuffer(), contentType: blob.type || "application/pdf" };
      }

      const tryFetch = async (target: string): Promise<{ buffer: ArrayBuffer; contentType: string } | null> => {
        try {
          const res = await fetch(target, { cache: "no-store", redirect: "follow" });
          if (!res.ok) return null;
          const cType = (res.headers.get("content-type") || "").toLowerCase();
          if (cType.includes("application/json") || cType.includes("text/html")) return null;
          const buffer = await res.arrayBuffer();
          if (!buffer || buffer.byteLength === 0) return null;
          return { buffer, contentType: cType };
        } catch {
          return null;
        }
      };

      if (isSupabasePublic || !fileUrl.startsWith("http")) {
        const direct = await tryFetch(fileUrl);
        if (direct) return direct;
      }

      return await tryFetch(proxyPreviewUrl);
    }

    async function loadDocument() {
      await Promise.resolve();
      if (cancelled || !fileUrl) return;

      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);
      setCurrentPage(1);
      setZoom(1);
      setImageObjectUrl(null);
      if (allowDownload) {
        setDirectOpenUrl(
          fileUrl.startsWith("data:")
            ? fileUrl
            : isSupabasePublic
              ? fileUrl.split("?")[0]
              : proxyPreviewUrl
        );
      } else {
        setDirectOpenUrl(null);
      }

      try {
        const payload = await fetchDocumentPayload();
        if (cancelled) return;

        if (!payload) {
          setError("Impossible de charger le support de cours.");
          return;
        }

        const isImage =
          payload.contentType.startsWith("image/") ||
          /\.(png|jpe?g|webp|gif)$/i.test(fileName || "");

        if (isImage) {
          const imgBlob = new Blob([payload.buffer], { type: payload.contentType || "image/png" });
          activeImageUrl = URL.createObjectURL(imgBlob);
          if (!cancelled) {
            setImageObjectUrl(activeImageUrl);
          }
          return;
        }

        const pdfjs = await import("pdfjs-dist");
        if (cancelled) return;

        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        activeLoadingTask = pdfjs.getDocument({
          data: new Uint8Array(payload.buffer),
          disableAutoFetch: false,
        });

        const loadedDoc = await activeLoadingTask.promise;
        if (cancelled) {
          void activeLoadingTask.destroy();
          return;
        }

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setCurrentPage(1);
      } catch (err) {
        console.warn("Erreur chargement visionneuse PDF:", err);
        if (!cancelled) {
          setError("Impossible d'afficher ce document PDF sur cet appareil.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDocument();

    return () => {
      cancelled = true;
      if (activeLoadingTask) {
        void activeLoadingTask.destroy().catch(() => {});
      }
      if (activeImageUrl && activeImageUrl.startsWith("blob:")) {
        URL.revokeObjectURL(activeImageUrl);
      }
    };
  }, [isOpen, courseId, fileUrl, fileName, allowDownload, retryNonce]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
        return;
      }
      // Bloquer Ctrl+S / Cmd+S / Ctrl+P / Cmd+P lorsque le téléchargement est interdit
      if (!allowDownload && (e.ctrlKey || e.metaKey)) {
        const key = e.key.toLowerCase();
        if (key === "s" || key === "p") {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose, allowDownload]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (modalRootRef.current?.requestFullscreen) {
        await modalRootRef.current.requestFullscreen();
      }
    } catch {
      // Sur iOS/navigateurs sans Fullscreen API, la vue reste déjà plein écran (100dvh)
    }
  }, []);

  const handleClose = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  const handlePageVisible = useCallback((pageNumber: number) => {
    setCurrentPage(pageNumber);
  }, []);

  if (!mounted || !isOpen || !fileUrl) return null;

  const downloadName = fileName || `${(title || "document").replace(/[/\\?%*:|"<>]/g, "_")}.pdf`;

  const handleOpenNewTab = () => {
    if (!allowDownload) return;
    const target = directOpenUrl || fileUrl;
    if (target) {
      window.open(target, "_blank", "noopener,noreferrer");
    }
  };

  const handleDownload = (e?: React.MouseEvent) => {
    if (!allowDownload) return;
    const targetUrl = courseId
      ? getCourseDownloadUrl({ id: courseId, file_url: fileUrl, title, file_name: fileName }, downloadName)
      : fileUrl;
    downloadOrOpenDocument(targetUrl, downloadName, e);
  };

  return createPortal(
    <div
      ref={modalRootRef}
      onContextMenu={(e) => {
        if (!allowDownload) e.preventDefault();
      }}
      className={`fixed inset-0 z-[9999] flex items-center justify-center ${
        isFullScreenMode ? "p-0 bg-[#0b121c]" : "p-2.5 sm:p-5 bg-[#081729]/75 backdrop-blur-[2px]"
      } ${allowDownload ? "" : "has-no-print-reader select-none"}`}
      style={allowDownload ? undefined : { WebkitTouchCallout: "none" }}
      onClick={(e) => {
        if (!isFullScreenMode && e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={
          isFullScreenMode
            ? "relative w-screen h-[100dvh] bg-[#0b121c] flex flex-col overflow-hidden"
            : "relative w-full max-w-5xl h-[88dvh] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] sm:rounded-[20px] flex flex-col overflow-hidden shadow-2xl"
        }
      >
        {/* Barre supérieure compacte */}
        <div
          className={`flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b shrink-0 ${
            isFullScreenMode
              ? "bg-[#0e2643] border-white/10 text-white"
              : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                isFullScreenMode
                  ? "bg-white/10 text-white"
                  : "bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA]"
              }`}
            >
              <FileText className="w-4 h-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              {matiereName && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider block truncate ${
                    isFullScreenMode ? "text-[#ff8f61]" : "text-[#e0511b]"
                  }`}
                >
                  {matiereName}
                </span>
              )}
              <h2
                className={`font-serif text-xs sm:text-base font-bold truncate ${
                  isFullScreenMode ? "text-white" : "text-[#0e2643] dark:text-[#F5F7FA]"
                }`}
              >
                {title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {numPages > 0 && (
              <span
                className={`hidden xs:inline-flex sm:inline-flex items-center px-2 py-1 rounded-[8px] text-[11px] font-semibold tabular-nums ${
                  isFullScreenMode
                    ? "bg-white/10 text-white/90"
                    : "bg-[#f5f7fa] dark:bg-[#151D27] text-[#0e2643] dark:text-[#AAB4C0]"
                }`}
              >
                {currentPage} / {numPages}
              </span>
            )}

            {pdfDoc && (
              <div
                className={`flex items-center rounded-[10px] p-0.5 ${
                  isFullScreenMode
                    ? "bg-white/10"
                    : "bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))}
                  aria-label="Dézoomer"
                  className={`w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors cursor-pointer ${
                    isFullScreenMode
                      ? "text-white hover:bg-white/15"
                      : "text-[#0e2643] dark:text-[#AAB4C0] hover:bg-white/70"
                  }`}
                >
                  <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  title="Réinitialiser le zoom"
                  className={`hidden sm:inline-flex px-1.5 text-[11px] font-semibold tabular-nums cursor-pointer ${
                    isFullScreenMode ? "text-white/90" : "text-[#0e2643] dark:text-[#AAB4C0]"
                  }`}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}
                  aria-label="Zoomer"
                  className={`w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors cursor-pointer ${
                    isFullScreenMode
                      ? "text-white hover:bg-white/15"
                      : "text-[#0e2643] dark:text-[#AAB4C0] hover:bg-white/70"
                  }`}
                >
                  <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.8} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title={isNativeFullscreen ? "Quitter le plein écran" : "Plein écran"}
              aria-label={isNativeFullscreen ? "Quitter le plein écran" : "Plein écran"}
              className={`hidden sm:flex w-9 h-9 rounded-[10px] items-center justify-center transition-colors cursor-pointer ${
                isFullScreenMode
                  ? "text-white/90 hover:bg-white/15"
                  : "text-[#5a6a80] hover:text-[#0e2643] hover:bg-[#f5f7fa]"
              }`}
            >
              {isNativeFullscreen ? (
                <Minimize2 className="w-4 h-4" strokeWidth={1.8} />
              ) : (
                <Maximize2 className="w-4 h-4" strokeWidth={1.8} />
              )}
            </button>

            {allowDownload && (
              <>
                <button
                  type="button"
                  onClick={handleOpenNewTab}
                  title="Ouvrir dans un nouvel onglet"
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
              onClick={handleClose}
              aria-label="Fermer"
              className={`min-w-[40px] min-h-[40px] px-2.5 rounded-[10px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isFullScreenMode
                  ? "bg-white/10 hover:bg-white/20 text-white"
                  : "text-[#5a6a80] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27]"
              }`}
            >
              <X className="w-4 h-4" strokeWidth={2} />
              {isFullScreenMode && <span className="hidden sm:inline text-xs font-semibold">Fermer</span>}
            </button>
          </div>
        </div>

        {/* Zone de lecture plein écran sans possibilité de téléchargement pour les étudiants */}
        <div
          ref={scrollContainerRef}
          onContextMenu={(e) => {
            if (!allowDownload) e.preventDefault();
          }}
          className={`flex-1 min-h-0 w-full relative overflow-auto ${
            isFullScreenMode
              ? "bg-[#111927] px-1.5 sm:px-6 py-3 sm:py-6"
              : "bg-[#e9eef5] dark:bg-[#0B0F14] px-2 sm:px-6 py-4"
          }`}
        >
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10">
              <Loader2
                className={`w-8 h-8 animate-spin ${
                  isFullScreenMode ? "text-white" : "text-[#0e2643] dark:text-[#e0511b]"
                }`}
                strokeWidth={1.8}
              />
              <p
                className={`text-xs font-medium ${
                  isFullScreenMode ? "text-white/80" : "text-[#5a6a80] dark:text-[#AAB4C0]"
                }`}
              >
                Ouverture du cours en cours...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <FileText
                className={`w-10 h-10 mb-3 ${
                  isFullScreenMode ? "text-white/50" : "text-[#8a98ab] dark:text-[#263241]"
                }`}
                strokeWidth={1.5}
              />
              <p
                className={`font-semibold text-sm ${
                  isFullScreenMode ? "text-white" : "text-[#0e2643] dark:text-[#F5F7FA]"
                }`}
              >
                {error}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setRetryNonce((n) => n + 1)}
                  className="px-4 py-2 rounded-xl bg-[#e0511b] hover:bg-[#c84418] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Réessayer
                </button>
                {allowDownload && (
                  <>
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
                      className="px-4 py-2 rounded-xl bg-[#0e2643] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Télécharger
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {!loading && !error && imageObjectUrl && (
            <div className="min-h-full flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageObjectUrl}
                alt={title}
                onContextMenu={(e) => {
                  if (!allowDownload) e.preventDefault();
                }}
                onDragStart={(e) => {
                  if (!allowDownload) e.preventDefault();
                }}
                className={`max-w-full max-h-[calc(100dvh-90px)] object-contain rounded-[8px] shadow-2xl ${
                  allowDownload ? "" : "pointer-events-none select-none"
                }`}
              />
            </div>
          )}

          {!loading && !error && pdfDoc && numPages > 0 && (
            <div className="flex flex-col items-center gap-3 sm:gap-5 pb-8">
              {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
                <PdfPageCanvas
                  key={`pdf-page-${pageNum}`}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  containerWidth={containerWidth}
                  zoom={zoom}
                  allowDownload={allowDownload}
                  onPageVisible={handlePageVisible}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
