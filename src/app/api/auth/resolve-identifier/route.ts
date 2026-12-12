import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-role";
import { MOCK_PROFESSEURS } from "@/lib/data/mock-data";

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

    // Alias connus pour les enseignants (ex: "ibusaki" -> "ibrahima.anne@has-academie.online")
    const matchingMockProfs = MOCK_PROFESSEURS.filter(
      (p) =>
        (p.username && p.username.toLowerCase() === cleanId) ||
        (p.email && p.email.toLowerCase() === cleanId) ||
        (p.matricule && p.matricule.toLowerCase() === cleanId) ||
        (p.full_name && p.full_name.toLowerCase() === cleanId)
    );
    const profEmailPrefixes = new Set(
      matchingMockProfs
        .map((p) => (p.email || "").toLowerCase().split("@")[0])
        .filter(Boolean)
    );
    const profFullNames = new Set(
      matchingMockProfs.map((p) => (p.full_name || "").toLowerCase()).filter(Boolean)
    );

    const resolveUserRole = (
      uEmail: string,
      rawRole?: string | null,
      uUsername?: string,
      uFullName?: string
    ): string => {
      const role = rawRole || "";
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

      if (isAdmin) return "admin";
      if (role) return role;
      return uEmail.includes("prof") ? "professeur" : "etudiant";
    };

    // 1. Recherche prioritaire dans Supabase Auth (auth.users est la source réelle pour signInWithPassword)
    const authUsers: { email?: string; user_metadata?: Record<string, unknown> }[] = [];
    for (let page = 1; page <= 10; page++) {
      const { data: usersData, error: usersError } = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage: 1000,
      });
      if (usersError || !usersData?.users || usersData.users.length === 0) break;
      authUsers.push(...usersData.users);
      if (usersData.users.length < 1000) break;
    }

    if (authUsers.length > 0) {
      const cleanPrefix = cleanId.includes("@") ? cleanId.split("@")[0] : cleanId;
      const isInternalAliasDomain =
        cleanId.endsWith("@halil-academie.com") ||
        cleanId.endsWith("@has-academie.online") ||
        cleanId.endsWith("@has.sn");

      const candidateScores = new Map<string, { email: string; role: string; score: number }>();

      for (const u of authUsers) {
        const rawEmail = u.email || "";
        if (!rawEmail) continue;
        const email = rawEmail.toLowerCase();
        const meta = u.user_metadata || {};
        const username = String(meta.username || "").toLowerCase();
        const fullName = String(meta.full_name || "").toLowerCase();
        const matricule = String(meta.matricule || "").toLowerCase();
        const prefix = email.split("@")[0];
        const firstToken = prefix.includes(".") ? prefix.split(".")[0] : "";

        const isDirectMatch =
          email === cleanId ||
          username === cleanId ||
          prefix === cleanId ||
          (!cleanId.includes("@") && !cleanId.includes(".") && firstToken === cleanId) ||
          (matricule && matricule === cleanId) ||
          (fullName && fullName === cleanId) ||
          (isInternalAliasDomain && prefix === cleanPrefix);

        const isProfAliasMatch =
          profEmailPrefixes.has(prefix) || (fullName && profFullNames.has(fullName));

        if (!isDirectMatch && !isProfAliasMatch) continue;

        const role = resolveUserRole(email, meta.role as string | undefined, username, fullName);
        let score = 0;
        if (email === cleanId) score += 100;
        else if (username === cleanId) score += 80;
        else if (isProfAliasMatch) score += 75;
        else if (prefix === cleanId) score += 60;
        else score += 40;

        if (role === "admin" || role === "professeur") score += 20;

        const existing = candidateScores.get(email);
        if (!existing || score > existing.score) {
          candidateScores.set(email, { email: rawEmail, role, score });
        }
      }

      const candidates = Array.from(candidateScores.values())
        .sort((a, b) => b.score - a.score)
        .map(({ email, role }) => ({ email, role }));

      if (candidates.length > 0) {
        return NextResponse.json({
          email: candidates[0].email,
          role: candidates[0].role,
          candidates,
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
