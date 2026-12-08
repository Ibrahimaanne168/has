import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getStudentPaymentStatus, getPaymentWarningState } from "@/lib/paymentValidation";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const pathname = request.nextUrl.pathname;
  const isProtectedEtudiant = pathname.startsWith("/etudiant");
  const isProtectedProfesseur = pathname.startsWith("/professeur");
  const isProtectedAdmin = pathname.startsWith("/admin");

  if (!isProtectedEtudiant && !isProtectedProfesseur && !isProtectedAdmin) {
    return response;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Si clés non encore configurées (première installation/aperçu local)
  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("placeholder-project")) {
    return response;
  }

  // 1. Purge des anciens cookies corrompus contenant des images base64 (évite l'erreur HTTP 431)
  const allCookies = request.cookies.getAll();
  const corruptedCookies = allCookies.filter(
    (c) =>
      !c.name.startsWith("sb-") &&
      !c.name.includes("auth-token") &&
      (c.value.includes("data%3Aimage") || c.value.includes("data:image"))
  );

  if (corruptedCookies.length > 0) {
    corruptedCookies.forEach((c) => {
      response.cookies.delete(c.name);
    });
  }

  let user = null;
  let supabase;

  try {
    supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();
    if (!error && data?.user) {
      user = data.user;
    }
  } catch (authError) {
    console.warn("[Middleware] Erreur auth ou cookie corrompu:", authError);
    // En cas d'erreur de parsing JWT ou cookie corrompu, redirection propre vers /connexion avec suppression des cookies auth
    const loginUrl = new URL("/connexion", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    allCookies.forEach((c) => {
      if (c.name.includes("auth-token") || c.name.includes("sb-")) {
        redirectRes.cookies.delete(c.name);
      }
    });
    return redirectRes;
  }

  // Non authentifié -> redirection vers /connexion
  if (!user) {
    const loginUrl = new URL("/connexion", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    response.cookies.getAll().forEach((c) => {
      redirectRes.cookies.set(c.name, c.value);
    });
    return redirectRes;
  }

  // Récupération du rôle : vérification profiles si possible, avec fallback robuste sur user_metadata et email
  let userRole = (user.user_metadata?.role as string) || null;
  const meta = user.user_metadata || {};
  let profileData: Record<string, unknown> | null = null;
  let isActive = true;

  if (userRole === "etudiant") {
    isActive = meta.statut_inscription
      ? meta.is_active === true && meta.statut_inscription === "valide"
      : meta.is_active === true;
  }

  try {
    const { data: initialProfile, error: profQueryErr } = await supabase
      .from("profiles")
      .select("role, is_active, statut_inscription")
      .eq("id", user.id)
      .maybeSingle();

    let profile = initialProfile;
    if (profQueryErr) {
      const fallbackRes = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();
      if (!fallbackRes.error && fallbackRes.data) {
        profile = { ...fallbackRes.data, statut_inscription: null } as typeof profile;
      }
    }

    if (profile) {
      profileData = profile as Record<string, unknown>;
      if (profile.role) userRole = profile.role;
      if (profile.role === "etudiant") {
        if (profile.statut_inscription) {
          isActive = profile.is_active === true && profile.statut_inscription === "valide";
        } else if (meta.statut_inscription) {
          isActive =
            meta.statut_inscription === "valide" &&
            (profile.is_active === true || meta.is_active === true);
        } else if (profile.is_active !== undefined && profile.is_active !== null) {
          isActive = profile.is_active === true;
        }
      } else if (profile.is_active !== undefined && profile.is_active !== null) {
        isActive = profile.is_active;
      }
    }
  } catch {
    // Si la table profiles n'est pas accessible
  }

  // Déduction stricte et prioritaire du rôle administrateur (El Hadji / Halil / Direction)
  const email = (user.email || "").toLowerCase();
  const metaUsername = (meta.username || "").toLowerCase();
  const metaFullName = (meta.full_name || "").toLowerCase();

  const isAdmin =
    userRole === "admin" ||
    meta.role === "admin" ||
    email.startsWith("ibou@") ||
    email.startsWith("halil@") ||
    email.startsWith("direction@") ||
    email.includes("admin") ||
    email.endsWith("@has-internal.local") ||
    metaUsername === "ibou" ||
    metaUsername === "halil" ||
    metaFullName === "el hadji";

  if (isAdmin) {
    userRole = "admin";
  } else if (!userRole) {
    if (email.includes("prof")) {
      userRole = "professeur";
    } else {
      userRole = "etudiant";
    }
  }

  // Si c'est un étudiant régulier : vérification de l'activation et du paiement mensuel
  if (userRole === "etudiant" && !isAdmin) {
    // 1. Inscription en attente ou refusée
    if (!isActive) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set(
        "error",
        "Votre inscription est actuellement en attente de validation par l'administration de HAS."
      );
      const redirectRes = NextResponse.redirect(loginUrl);
      response.cookies.getAll().forEach((c) => redirectRes.cookies.set(c.name, c.value));
      return redirectRes;
    }

    // 2. Vérification de l'échéance mensuelle de paiement (1 mois révolu)
    // Si un avertissement admin ("d'ici le 15 de ce mois") est actif, on laisse accéder à /etudiant/*
    // afin d'afficher le bandeau rouge (avant échéance) ou l'écran blanc bloqué (après échéance).
    const warningState = getPaymentWarningState({
      payment_warning_active: Boolean(
        meta.payment_warning_active === true || profileData?.payment_warning_active === true
      ),
      payment_warning_deadline:
        (meta.payment_warning_deadline as string | null | undefined) ||
        (profileData?.payment_warning_deadline as string | null | undefined) ||
        null,
    });

    if (!warningState.isWarningActive) {
      const paymentCheck = getStudentPaymentStatus({
        created_at: user.created_at,
        ...meta,
        ...profileData,
      });

      if (paymentCheck.isExpired) {
        const loginUrl = new URL("/connexion", request.url);
        loginUrl.searchParams.set(
          "error",
          `Votre accès a expiré le ${paymentCheck.formattedExpirationDate} (échéance mensuelle de paiement). Veuillez renouveler votre paiement auprès de l'administration pour que l'administrateur valide votre réactivation.`
        );
        const redirectRes = NextResponse.redirect(loginUrl);
        response.cookies.getAll().forEach((c) => redirectRes.cookies.set(c.name, c.value));
        return redirectRes;
      }
    }
  }

  // Contrôle d'accès par rôle
  if (isProtectedAdmin && userRole !== "admin") {
    const targetUrl = new URL(userRole === "professeur" ? "/professeur" : "/etudiant", request.url);
    const redirectRes = NextResponse.redirect(targetUrl);
    response.cookies.getAll().forEach((c) => redirectRes.cookies.set(c.name, c.value));
    return redirectRes;
  }

  if (isProtectedProfesseur && userRole !== "professeur" && userRole !== "admin") {
    const redirectRes = NextResponse.redirect(new URL("/etudiant", request.url));
    response.cookies.getAll().forEach((c) => redirectRes.cookies.set(c.name, c.value));
    return redirectRes;
  }

  if (isProtectedEtudiant && userRole !== "etudiant" && userRole !== "admin") {
    const redirectRes = NextResponse.redirect(new URL("/professeur", request.url));
    response.cookies.getAll().forEach((c) => redirectRes.cookies.set(c.name, c.value));
    return redirectRes;
  }

  return response;
}

export const config = {
  matcher: [
    "/etudiant/:path*",
    "/professeur/:path*",
    "/admin/:path*",
  ],
};
