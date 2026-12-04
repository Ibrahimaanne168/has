/**
 * Utilitaire universel de téléchargement / ouverture de fichiers (PDF, supports, EDT)
 * Compatible iOS Safari, iPadOS, Android, macOS et Windows.
 *
 * Résout les problèmes critiques d'iOS Safari :
 * 1. Blocage des data URLs (data:application/pdf;base64,...)
 * 2. Ignorance de l'attribut `download` sur les URLs distantes (CORS)
 * 3. Ouverture fluide dans le visualiseur PDF natif d'iOS avec option d'enregistrement
 */

export function isIOSDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function dataUrlToBlob(dataUrl: string): Blob {
  try {
    const parts = dataUrl.split(",");
    const mimeMatch = parts[0]?.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "application/pdf";
    const b64Data = parts[1] || "";
    const byteCharacters = atob(b64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mime });
  } catch {
    return new Blob([], { type: "application/pdf" });
  }
}

/**
 * Construit l'URL de téléchargement la plus fiable pour un cours en conservant à la fois l'ID et l'URL directe.
 */
export function getCourseDownloadUrl(
  course: { id?: string; file_url?: string | null; title?: string; file_name?: string | null },
  overrideName?: string
): string {
  const name =
    overrideName ||
    course.file_name ||
    `${(course.title || "cours").replace(/[/\\?%*:|"<>]/g, "_")}.pdf`;
  const fileUrl = course.file_url || "";

  if (fileUrl.startsWith("data:")) {
    return fileUrl;
  }

  const params = new URLSearchParams();
  if (course.id) params.set("id", course.id);
  if (fileUrl) params.set("url", fileUrl);
  params.set("name", name);
  return `/api/academic/courses/download?${params.toString()}`;
}

function isValidPdfBlob(blob: Blob): boolean {
  if (!blob || blob.size === 0) return false;
  const t = (blob.type || "").toLowerCase();
  if (t.includes("application/json") || t.includes("text/html") || t.includes("text/plain")) {
    return false;
  }
  return true;
}

async function fetchValidPdfBlob(url: string): Promise<Blob | null> {
  try {
    const response = await fetch(url, { cache: "no-store", redirect: "follow" });
    if (!response.ok) return null;
    const blob = await response.blob();
    return isValidPdfBlob(blob) ? blob : null;
  } catch {
    return null;
  }
}

export async function downloadOrOpenDocument(
  fileUrl: string,
  fileName: string = "document.pdf",
  e?: React.MouseEvent
): Promise<void> {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }

  if (!fileUrl) return;

  const isIOS = isIOSDevice();
  const cleanFileName = fileName.replace(/[/\\?%*:|"<>]/g, "_");
  const normalizedName = cleanFileName.toLowerCase().endsWith(".pdf") ? cleanFileName : `${cleanFileName}.pdf`;

  try {
    let blobUrl: string | null = null;
    let shouldRevoke = false;
    let directFallbackUrl = fileUrl;

    if (fileUrl.startsWith("data:")) {
      const blob = dataUrlToBlob(fileUrl);
      blobUrl = URL.createObjectURL(blob);
      shouldRevoke = true;
    } else if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
      // 1. Pour Supabase Storage public, tenter le téléchargement direct (contourne la limite 4,5 Mo de Vercel)
      let blob: Blob | null = null;
      if (fileUrl.includes("supabase.co/storage/v1/object/public/")) {
        blob = await fetchValidPdfBlob(fileUrl);
      }
      // 2. Fallback via proxy serveur Next.js (évite les blocages CORS)
      if (!blob) {
        const proxyUrl = `/api/academic/courses/download?url=${encodeURIComponent(fileUrl)}&name=${encodeURIComponent(normalizedName)}`;
        blob = await fetchValidPdfBlob(proxyUrl);
      }
      if (blob) {
        blobUrl = URL.createObjectURL(blob);
        shouldRevoke = true;
      }
    } else if (fileUrl.startsWith("/api/")) {
      // Extraire l'éventuelle URL directe transmise en paramètre
      let embeddedUrl: string | null = null;
      try {
        embeddedUrl = new URL(fileUrl, window.location.origin).searchParams.get("url");
      } catch { }
      if (embeddedUrl) directFallbackUrl = embeddedUrl;

      let blob: Blob | null = null;
      // Si l'URL directe pointe vers Supabase Storage public, tenter d'abord en direct pour supporter les gros PDF (> 4,5 Mo)
      if (
        embeddedUrl &&
        embeddedUrl.includes("supabase.co/storage/v1/object/public/") &&
        !embeddedUrl.includes("default-cours.pdf")
      ) {
        blob = await fetchValidPdfBlob(embeddedUrl);
      }
      if (!blob) {
        blob = await fetchValidPdfBlob(fileUrl);
      }
      if (!blob && embeddedUrl) {
        blob = await fetchValidPdfBlob(embeddedUrl);
      }
      if (blob) {
        blobUrl = URL.createObjectURL(blob);
        shouldRevoke = true;
      }
    } else {
      // Chemin statique local (/uploads/..., /documents/...)
      let blob = await fetchValidPdfBlob(fileUrl);
      if (!blob) {
        const proxyUrl = `/api/academic/courses/download?url=${encodeURIComponent(fileUrl)}&name=${encodeURIComponent(normalizedName)}`;
        blob = await fetchValidPdfBlob(proxyUrl);
      }
      if (blob) {
        blobUrl = URL.createObjectURL(blob);
        shouldRevoke = true;
      }
    }

    const finalUrl = blobUrl || directFallbackUrl;

    if (isIOS) {
      // Sur iOS / iPadOS, Safari ouvre le visualiseur PDF natif avec option d'enregistrement dans Fichiers
      const newTab = window.open(finalUrl, "_blank");
      if (!newTab) {
        window.location.href = finalUrl;
      }
      if (shouldRevoke && blobUrl) {
        setTimeout(() => URL.revokeObjectURL(blobUrl!), 60000);
      }
      return;
    }

    if (blobUrl) {
      // IMPORTANT : ne jamais mettre target="_blank" sur un lien <a download> avec blob:, sinon plusieurs navigateurs bloquent ou annulent le téléchargement
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = normalizedName;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (shouldRevoke) {
        setTimeout(() => URL.revokeObjectURL(blobUrl!), 15000);
      }
      return;
    }

    // Secours ultime si le blob n'a pas pu être récupéré en mémoire
    window.open(finalUrl, "_blank", "noopener,noreferrer");
  } catch (err) {
    console.warn("[DOWNLOAD ERROR - FALLBACK TO DIRECT LINK]", err);
    window.open(fileUrl, "_blank", "noopener,noreferrer");
  }
}
