import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { sendPasswordResetEmail } from "@/lib/resend";

const RESET_RATE_LIMIT = new Map<string, { count: number; lastTime: number }>();

function isRateLimited(ip: string, maxRequests = 5, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = RESET_RATE_LIMIT.get(ip);
  if (!entry || now - entry.lastTime > windowMs) {
    RESET_RATE_LIMIT.set(ip, { count: 1, lastTime: now });
    return false;
  }
  if (entry.count >= maxRequests) return true;
  entry.count += 1;
  return false;
}

function isInternalDomain(email: string): boolean {
  const e = email.toLowerCase();
  return (
    e.endsWith("@has-internal.local") ||
    e.endsWith("@halil-academie.com") ||
    e.endsWith("@has-academie.online") ||
    e.endsWith("@has.sn")
  );
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Trop de tentatives. Veuillez patienter une minute avant de réessayer." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawIdentifier = typeof body.identifier === "string" ? body.identifier.trim() : "";

    if (!rawIdentifier) {
      return NextResponse.json(
        { error: "Veuillez saisir votre adresse email ou votre identifiant." },
        { status: 400 }
      );
    }

    const isPlaceholder = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");
    if (isPlaceholder) {
      return NextResponse.json({
        success: true,
        simulated: true,
        message: `Si un compte existe pour « ${rawIdentifier} », un lien de réinitialisation a été envoyé par email.`,
      });
    }

    const supabaseAdmin = createAdminClient();
    const cleanId = rawIdentifier.toLowerCase();

    // Résoudre le compte cible dans Supabase Auth
    const allUsers: {
      email?: string;
      user_metadata?: Record<string, unknown>;
    }[] = [];

    for (let page = 1; page <= 10; page++) {
      const { data: usersData, error: usersErr } = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage: 1000,
      });
      if (usersErr || !usersData?.users || usersData.users.length === 0) break;
      allUsers.push(...usersData.users);
      if (usersData.users.length < 1000) break;
    }

    const matches = allUsers.filter((u) => {
      const email = (u.email || "").toLowerCase();
      if (!email) return false;
      const meta = u.user_metadata || {};
      const username = String(meta.username || "").toLowerCase();
      const matricule = String(meta.matricule || "").toLowerCase();
      const prefix = email.split("@")[0];
      return (
        email === cleanId ||
        username === cleanId ||
        prefix === cleanId ||
        (matricule && matricule === cleanId)
      );
    });

    // Trier : correspondance email exacte > boîte externe réelle (Gmail/etc.) > domaine interne
    matches.sort((a, b) => {
      const ea = (a.email || "").toLowerCase();
      const eb = (b.email || "").toLowerCase();
      if (ea === cleanId) return -1;
      if (eb === cleanId) return 1;
      const intA = isInternalDomain(ea) ? 1 : 0;
      const intB = isInternalDomain(eb) ? 1 : 0;
      return intA - intB;
    });

    let targetEmail: string | null = matches[0]?.email || null;
    let targetName =
      String(matches[0]?.user_metadata?.full_name || "") ||
      targetEmail?.split("@")[0] ||
      "Utilisateur";

    // Secours via table profiles si non trouvé
    if (!targetEmail) {
      try {
        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("email, full_name")
          .or(`email.ilike.${cleanId},username.ilike.${cleanId}`)
          .maybeSingle();
        if (prof?.email) {
          targetEmail = prof.email;
          targetName = prof.full_name || targetName;
        }
      } catch {}
    }

    // Ne pas révéler l'absence d'un compte inconnu (anti-énumération)
    if (!targetEmail) {
      return NextResponse.json({
        success: true,
        message: `Si un compte existe pour « ${rawIdentifier} », un lien sécurisé de réinitialisation a été envoyé par email.`,
      });
    }

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") || "https";
    const origin = host ? `${proto}://${host}` : request.nextUrl.origin || "https://www.has-academie.online";

    const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: targetEmail,
      options: {
        redirectTo: `${origin}/reinitialisation-mot-de-passe`,
      },
    });

    if (linkErr || !linkData?.properties) {
      console.error("[FORGOT-PASSWORD-GENERATE-LINK-ERR]", linkErr?.message);
      return NextResponse.json(
        { error: "Impossible de générer le lien de réinitialisation pour le moment." },
        { status: 500 }
      );
    }

    const hashedToken = linkData.properties.hashed_token;
    const resetUrl = hashedToken
      ? `${origin}/reinitialisation-mot-de-passe?token_hash=${encodeURIComponent(hashedToken)}&type=recovery`
      : linkData.properties.action_link;

    const emailRes = await sendPasswordResetEmail(targetEmail, targetName, resetUrl);

    if (!emailRes.success) {
      console.error("[FORGOT-PASSWORD-RESEND-ERR]", emailRes.error);
      return NextResponse.json(
        { error: "L'envoi de l'email a échoué. Vérifiez l'adresse email ou réessayez plus tard." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      simulated: Boolean(emailRes.simulated),
      message: `Si un compte existe pour « ${rawIdentifier} », un lien sécurisé de réinitialisation a été envoyé par email.`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Erreur interne";
    console.error("[FORGOT-PASSWORD-ERR]", msg);
    return NextResponse.json(
      { error: "Impossible de traiter votre demande pour le moment." },
      { status: 500 }
    );
  }
}
