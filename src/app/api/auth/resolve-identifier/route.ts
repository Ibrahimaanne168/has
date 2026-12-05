import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-role";

// Limitation de débit en mémoire pour empêcher le scraping/l'énumération massive
const RESOLVE_RATE_LIMIT = new Map<string, { count: number; lastTime: number }>();

function isRateLimited(ip: string, maxRequests = 30, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = RESOLVE_RATE_LIMIT.get(ip);
  if (!entry) {
    RESOLVE_RATE_LIMIT.set(ip, { count: 1, lastTime: now });
    return false;
  }
  if (now - entry.lastTime > windowMs) {
    RESOLVE_RATE_LIMIT.set(ip, { count: 1, lastTime: now });
    return false;
  }
  if (entry.count >= maxRequests) {
    return true;
  }
  entry.count += 1;
  return false;
}

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Trop de requêtes. Veuillez patienter un instant." },
      { status: 429 }
    );
  }

  const identifier = request.nextUrl.searchParams.get("identifier")?.trim();

  if (!identifier) {
    return NextResponse.json({ error: "Identifiant manquant" }, { status: 400 });
  }

  const isPlaceholder = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");
  if (isPlaceholder) {
    return NextResponse.json({ email: identifier });
  }

  try {
    const supabaseAdmin = createAdminClient();
    const cleanId = identifier.toLowerCase();

    // 1. Recherche prioritaire dans Supabase Auth (auth.users est la source réelle pour signInWithPassword)
    const { data: usersData, error: usersError } = await supabaseAdmin.auth.admin.listUsers({
      perPage: 1000,
    });

    if (!usersError && usersData?.users) {
      const cleanPrefix = cleanId.includes("@") ? cleanId.split("@")[0] : cleanId;
      const isInternalAliasDomain =
        cleanId.endsWith("@halil-academie.com") ||
        cleanId.endsWith("@has-academie.online") ||
        cleanId.endsWith("@has.sn");

      const matchedUser = usersData.users.find((u) => {
        const email = (u.email || "").toLowerCase();
        const username = (u.user_metadata?.username || "").toLowerCase();
        const fullName = (u.user_metadata?.full_name || "").toLowerCase();
        const matricule = (u.user_metadata?.matricule || "").toLowerCase();
        const prefix = email.split("@")[0];
        const firstToken = prefix.includes(".") ? prefix.split(".")[0] : "";
        return (
          email === cleanId ||
          username === cleanId ||
          prefix === cleanId ||
          (!cleanId.includes("@") && !cleanId.includes(".") && firstToken === cleanId) ||
          (matricule && matricule === cleanId) ||
          (fullName && fullName === cleanId) ||
          (isInternalAliasDomain && prefix === cleanPrefix)
        );
      });

      if (matchedUser?.email) {
        const uEmail = (matchedUser.email || "").toLowerCase();
        const uUsername = (matchedUser.user_metadata?.username || "").toLowerCase();
        const uFullName = (matchedUser.user_metadata?.full_name || "").toLowerCase();

        let role = matchedUser.user_metadata?.role;
        const isAdmin =
          role === "admin" ||
          cleanId === "ibou" ||
          cleanId === "halil" ||
          cleanId === "el hadji" ||
          uUsername === "ibou" ||
          uUsername === "halil" ||
          uEmail.startsWith("ibou@") ||
          uEmail.startsWith("halil@") ||
          uEmail.startsWith("direction@") ||
          uEmail.includes("admin") ||
          uFullName === "el hadji";

        if (isAdmin) {
          role = "admin";
        } else if (!role) {
          role = uEmail.includes("prof") ? "professeur" : "etudiant";
        }

        return NextResponse.json({
          email: matchedUser.email,
          role,
        });
      }
    }

    // 2. Fallback via la table profiles si non trouvé dans auth.users
    try {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("email, role")
        .or(`username.ilike.${cleanId},email.ilike.${cleanId}`)
        .maybeSingle();

      if (profile?.email) {
        return NextResponse.json({ email: profile.email, role: profile.role });
      }
    } catch {
      // Table profiles potentiellement non encore créée
    }

    // 3. Tenter via la table users (PostgreSQL)
    try {
      const { data: dbUser } = await supabaseAdmin
        .from("users")
        .select("email, role_id, login")
        .or(`login.ilike.${cleanId},email.ilike.${cleanId}`)
        .maybeSingle();

      if (dbUser?.email) {
        const role = dbUser.role_id === 1 ? "admin" : dbUser.role_id === 2 ? "professeur" : "etudiant";
        return NextResponse.json({ email: dbUser.email, role });
      }
    } catch {}

    // Si aucune correspondance n'est trouvée, renvoyer l'identifiant brut (si déjà un email)
    return NextResponse.json({ email: identifier });
  } catch (err: unknown) {
    console.error("Erreur lors de la résolution de l'identifiant:", err);
    return NextResponse.json({ email: identifier });
  }
}
