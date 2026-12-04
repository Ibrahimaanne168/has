import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { createAdminClient } from "@/lib/supabase/service-role";

export const dynamic = "force-dynamic";

/**
 * Génère une URL signée Supabase Storage pour téléverser directement un PDF depuis le navigateur.
 * Contourne la limite de 4,5 Mo des requêtes serverless Vercel pour les gros supports de cours.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const fileName = typeof body.fileName === "string" ? body.fileName.trim() : "";

    if (!fileName) {
      return NextResponse.json({ error: "Nom de fichier requis" }, { status: 400 });
    }

    const fileExt = path.extname(fileName).toLowerCase();
    if (fileExt !== ".pdf") {
      return NextResponse.json(
        { error: "Format non autorisé. Seuls les fichiers PDF sont acceptés." },
        { status: 400 }
      );
    }

    const safeBaseName = path
      .basename(fileName, fileExt)
      .replace(/[^a-zA-Z0-9_\-\.]/g, "_")
      .substring(0, 80);
    const uniqueFileName = `${Date.now()}-${safeBaseName || "cours"}.pdf`;

    const supabaseAdmin = createAdminClient();
    const { data, error } = await supabaseAdmin.storage
      .from("cours-supports")
      .createSignedUploadUrl(uniqueFileName, { upsert: true });

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: error?.message || "Impossible de préparer le téléversement cloud" },
        { status: 500 }
      );
    }

    const { data: pubData } = supabaseAdmin.storage
      .from("cours-supports")
      .getPublicUrl(uniqueFileName);

    return NextResponse.json({
      success: true,
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
      publicUrl: pubData.publicUrl,
      fileName,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur préparation upload PDF";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
