import { fileToDataUrl } from "@/lib/academicStorage";

const MAX_SERVERLESS_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_INLINE_DATAURL_BYTES = 1.5 * 1024 * 1024;

/**
 * Téléverse un support de cours PDF de manière fiable et persistante (y compris fichiers > 4,5 Mo).
 * 1. Tente d'abord un upload direct via URL signée Supabase Storage (supporte les gros PDF).
 * 2. Fallback vers l'API serveur /api/academic/courses/upload pour les PDF <= 4 Mo.
 * 3. Fallback base64 uniquement pour les petits PDF (<= 1,5 Mo) afin d'éviter HTTP 413 / QuotaExceeded.
 */
export async function uploadCoursePdf(file: File): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Veuillez sélectionner un fichier PDF uniquement.");
  }

  // 1. Upload direct vers Supabase Storage via URL signée (contourne la limite 4,5 Mo de Vercel)
  try {
    const signRes = await fetch("/api/academic/courses/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name }),
    });

    if (signRes.ok) {
      const signData = await signRes.json();
      if (signData.success && signData.signedUrl && signData.publicUrl) {
        const fd = new FormData();
        fd.append("cacheControl", "31536000");
        fd.append("", file);

        const putRes = await fetch(signData.signedUrl, {
          method: "PUT",
          headers: {
            "x-upsert": "true",
          },
          body: fd,
        });

        if (putRes.ok) {
          return signData.publicUrl as string;
        }
      }
    }
  } catch (err) {
    console.warn("Info upload direct Supabase (passage au fallback):", err);
  }

  // 2. Fallback API Next.js classique pour fichiers <= 4 Mo
  if (file.size <= MAX_SERVERLESS_UPLOAD_BYTES) {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/academic/courses/upload", {
        method: "POST",
        body: fd,
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.fileUrl) {
          return data.fileUrl as string;
        }
      }
    } catch (err) {
      console.warn("Info upload API classique:", err);
    }
  }

  // 3. Fallback data URL uniquement si le PDF est petit (sinon HTTP 413 / blocage localStorage)
  if (file.size <= MAX_INLINE_DATAURL_BYTES) {
    return fileToDataUrl(file);
  }

  throw new Error(
    "Le téléversement de ce fichier PDF vers le serveur a échoué. Vérifiez votre connexion ou réduisez la taille du PDF."
  );
}
