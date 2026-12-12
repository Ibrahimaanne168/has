"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  AlertCircle,
  Check,
  Clock,
  Eye,
  EyeOff,
} from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import { getStoredProfesseurs } from "@/lib/academicStorage";
import { getStudentPaymentStatus } from "@/lib/paymentValidation";
import { saveBrowserCredential } from "@/lib/passwordManager";

function ConnexionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");

  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(searchParams.get("error") || null);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  useEffect(() => {
    try {
      const savedPref = localStorage.getItem("has_remember_me");
      const savedId = localStorage.getItem("has_remembered_identifier");
      if (savedPref === "false") {
        setRememberMe(false);
      } else if (savedId) {
        setRememberMe(true);
        setEmailOrUsername(savedId);
      }
    } catch { }
  }, []);

  const persistRememberPreference = (checked: boolean, identifier: string) => {
    try {
      localStorage.setItem("has_remember_me", checked ? "true" : "false");
      if (checked && identifier.trim()) {
        localStorage.setItem("has_remembered_identifier", identifier.trim());
      } else {
        localStorage.removeItem("has_remembered_identifier");
      }
    } catch { }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const cleanInput = emailOrUsername.trim().toLowerCase();

      // Nettoyer systématiquement tout ancien profil/session local avant une nouvelle connexion
      // pour éviter qu'un ancien compte (ex. étudiant mémorisé) ne prenne le dessus
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("has_current_student_profile_v2");
          localStorage.removeItem("has_current_professeur_profile_v2");
          localStorage.removeItem("has_active_admin_session");
          localStorage.removeItem("has_auth_role");
          localStorage.removeItem("has_auth_identifier");
        } catch { }
      }

      const isAdminInput =
        cleanInput === "ibou" ||
        cleanInput === "halil" ||
        cleanInput === "admin" ||
        cleanInput === "el hadji" ||
        cleanInput.startsWith("ibou@") ||
        cleanInput.startsWith("halil@") ||
        cleanInput.startsWith("direction@") ||
        cleanInput.includes("admin");

      const allProfs = getStoredProfesseurs();
      const matchedProf = !isAdminInput
        ? allProfs.find((p) =>
          (p.email && p.email.toLowerCase() === cleanInput) ||
          (p.username && p.username.toLowerCase() === cleanInput) ||
          (p.matricule && p.matricule.toLowerCase() === cleanInput) ||
          (p.full_name && p.full_name.toLowerCase() === cleanInput)
        )
        : null;

      const supabase = createClient();
      const isPlaceholder = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

      // Si le backend Supabase est actif
      if (!isPlaceholder) {
        // Purger toute ancienne session Supabase active (ex. compte étudiant mémorisé) avant de connecter le nouveau compte
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch { }

        let authEmail = emailOrUsername.trim();
        let detectedRole: string | null = null;
        let authCandidates: { email: string; role?: string | null }[] = [];

        // Résolution de l'identifiant (ex: identifiant username ou email)
        try {
          const res = await fetch(`/api/auth/resolve-identifier?identifier=${encodeURIComponent(authEmail)}`);
          if (res.ok) {
            const resolved = await res.json();
            if (Array.isArray(resolved?.candidates) && resolved.candidates.length > 0) {
              authCandidates = resolved.candidates;
            }
            if (resolved?.email) {
              authEmail = resolved.email;
            }
            if (resolved?.role) {
              detectedRole = resolved.role;
            }
          }
        } catch (fetchErr) {
          console.warn("Erreur résolution identifiant:", fetchErr);
        }

        if (authCandidates.length === 0) {
          authCandidates = [{ email: authEmail, role: detectedRole }];
        }

        let authResult: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>> | null = null;
        for (const candidate of authCandidates) {
          const attempt = await supabase.auth.signInWithPassword({
            email: candidate.email,
            password,
          });
          if (!attempt.error && attempt.data?.user) {
            authResult = attempt;
            authEmail = candidate.email;
            if (candidate.role) detectedRole = candidate.role;
            break;
          }
          authResult = attempt;
        }

        if (!authResult || authResult.error || !authResult.data?.user) {
          throw new Error("Identifiant ou mot de passe incorrect.");
        }
        const data = authResult.data;

        // Détection du rôle de l'utilisateur
        let role = detectedRole || data.user?.user_metadata?.role;
        const meta = data.user?.user_metadata || {};

        // VÉRIFICATION SYSTÉMATIQUE DU STATUT ÉTUDIANT (Validation administrative obligatoire)
        let isEtudiant = role === "etudiant" || meta.role === "etudiant";
        let isAccepted = meta.statut_inscription
          ? meta.is_active === true && meta.statut_inscription === "valide"
          : meta.is_active === true;
        let isRejected = meta.statut_inscription === "refuse";

        let fetchedProfile: Record<string, unknown> | null = null;
        try {
          let { data: profile, error: profErr } = await supabase
            .from("profiles")
            .select("role, is_active, statut_inscription, full_name")
            .eq("id", data.user.id)
            .maybeSingle();

          if (profErr) {
            const fallback = await supabase
              .from("profiles")
              .select("role, is_active, full_name")
              .eq("id", data.user.id)
              .maybeSingle();
            if (!fallback.error && fallback.data) {
              profile = { ...fallback.data, statut_inscription: null } as typeof profile;
            }
          }

          if (profile) {
            fetchedProfile = profile as Record<string, unknown>;
            if (profile.role) {
              role = profile.role;
              isEtudiant = profile.role === "etudiant";
            }
            if (profile.statut_inscription) {
              isAccepted = profile.is_active === true && profile.statut_inscription === "valide";
              isRejected = profile.statut_inscription === "refuse";
            } else if (meta.statut_inscription) {
              isAccepted =
                meta.statut_inscription === "valide" &&
                (profile.is_active === true || meta.is_active === true);
              isRejected = meta.statut_inscription === "refuse";
            } else if (profile.is_active !== undefined && profile.is_active !== null) {
              isAccepted = profile.is_active === true;
            }
          }
        } catch (profileErr) {
          console.warn("[LOGIN-PROFILE-CHECK]", profileErr);
        }

        // Si c'est un compte étudiant non encore validé : blocage et message clair
        if (isEtudiant && !isAccepted) {
          await supabase.auth.signOut();
          setErrorMsg(
            isRejected
              ? "Votre demande d'inscription a été refusée par l'administration de HAS. L'accès aux espaces académiques vous est refusé."
              : "Votre inscription est actuellement en attente de validation par l'administration de HAS. Vous recevrez un email dès que votre accès sera approuvé par la direction."
          );
          setIsLoading(false);
          return;
        }

        // Si c'est un étudiant validé mais dont le paiement mensuel a expiré (sauf si avertissement/blocage dédié actif sur /etudiant)
        const hasPaymentWarning =
          meta.payment_warning_active === true || fetchedProfile?.payment_warning_active === true;

        if (isEtudiant && !hasPaymentWarning) {
          const paymentCheck = getStudentPaymentStatus({
            created_at: data.user.created_at,
            ...meta,
            ...fetchedProfile,
          });

          if (paymentCheck.isExpired) {
            await supabase.auth.signOut();
            setErrorMsg(
              `Votre accès a expiré le ${paymentCheck.formattedExpirationDate} (échéance mensuelle de paiement). Veuillez renouveler votre paiement auprès de l'administration pour débloquer votre espace.`
            );
            setIsLoading(false);
            return;
          }
        }

        const isAuthAdmin =
          role === "admin" ||
          meta.role === "admin" ||
          isAdminInput ||
          cleanInput === "ibou" ||
          cleanInput === "halil" ||
          cleanInput === "el hadji" ||
          authEmail.toLowerCase().includes("admin") ||
          authEmail.toLowerCase().startsWith("halil@") ||
          authEmail.toLowerCase().startsWith("ibou@") ||
          authEmail.toLowerCase().startsWith("direction@") ||
          authEmail.toLowerCase().endsWith("@has-internal.local");

        if (isAuthAdmin) {
          role = "admin";
        } else if (!role) {
          if (matchedProf || authEmail.toLowerCase().includes("prof")) {
            role = "professeur";
          } else {
            role = "etudiant";
          }
        }

        if (typeof window !== "undefined") {
          try {
            localStorage.removeItem("has_current_student_profile_v2");
            localStorage.setItem("has_auth_role", role);
            localStorage.setItem("has_auth_identifier", cleanInput);
            if (role === "professeur" && matchedProf) {
              localStorage.setItem("has_current_professeur_profile_v2", JSON.stringify(matchedProf));
            } else {
              localStorage.removeItem("has_current_professeur_profile_v2");
            }
          } catch { }
        }

        persistRememberPreference(rememberMe, emailOrUsername);

        if (rememberMe) {
          await saveBrowserCredential(
            emailOrUsername.trim(),
            password,
            (data.user?.user_metadata?.full_name as string | undefined) || emailOrUsername.trim()
          );
        }

        if (role === "admin") {
          window.location.href = "/admin";
          return;
        } else if (role === "professeur") {
          window.location.href = "/professeur";
          return;
        } else if (redirectTarget && redirectTarget.startsWith("/etudiant")) {
          window.location.href = redirectTarget;
          return;
        } else {
          window.location.href = "/etudiant";
          return;
        }
      }

      // Mode démo / local si Supabase non encore connecté
      persistRememberPreference(rememberMe, emailOrUsername);
      if (emailOrUsername.toLowerCase().includes("admin") || cleanInput === "ibou" || cleanInput === "halil") {
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("has_auth_role", "admin");
            localStorage.setItem("has_auth_identifier", cleanInput);
          } catch { }
        }
        window.location.href = "/admin";
      } else if (matchedProf || emailOrUsername.toLowerCase().includes("prof")) {
        if (typeof window !== "undefined") {
          try {
            if (matchedProf) {
              localStorage.setItem("has_current_professeur_profile_v2", JSON.stringify(matchedProf));
            }
            localStorage.setItem("has_auth_role", "professeur");
            localStorage.setItem("has_auth_identifier", cleanInput);
          } catch { }
        }
        window.location.href = "/professeur";
      } else {
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("has_auth_role", "etudiant");
            localStorage.setItem("has_auth_identifier", cleanInput);
          } catch { }
        }
        window.location.href = "/etudiant";
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de connexion";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = forgotEmail.trim();
    if (!input) return;

    setForgotLoading(true);
    setForgotSuccess(null);

    try {
      let targetEmail = input.toLowerCase();

      // Résoudre si l'utilisateur a saisi son nom d'utilisateur au lieu de son email
      if (!targetEmail.includes("@")) {
        try {
          const res = await fetch(`/api/auth/resolve-identifier?identifier=${encodeURIComponent(targetEmail)}`);
          if (res.ok) {
            const resolved = await res.json();
            if (resolved?.email) targetEmail = resolved.email.toLowerCase();
          }
        } catch { }
      }

      const supabase = createClient();
      const isPlaceholder = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

      if (!isPlaceholder) {
        const origin = window.location.origin || "https://www.has-academie.online";
        await supabase.auth.resetPasswordForEmail(targetEmail, {
          redirectTo: `${origin}/reinitialisation-mot-de-passe`,
        });
      }

      setForgotSuccess(
        `Si un compte existe pour « ${input} », un lien sécurisé de réinitialisation a été envoyé par email.`
      );
    } catch (err: unknown) {
      // Protection contre l'énumération d'utilisateurs : message identique
      setForgotSuccess(
        `Si un compte existe pour « ${input} », un lien sécurisé de réinitialisation a été envoyé par email.`
      );
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <>
      <AuthShell
        maxWidthClass="sm:max-w-[440px]"
        title={
          <>
            Connexion
            <span className="block text-[#e0511b]">à l&apos;ENT</span>
          </>
        }
        subtitle="Accédez à votre espace HAS."
      >
        <div className="space-y-5">
          {errorMsg &&
            (errorMsg.includes("attente") ? (
              <div className="p-4 rounded-[14px] bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#e0511b] text-white flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" strokeWidth={1.8} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 leading-snug">
                    Dossier en cours d&apos;examen
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    {errorMsg}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-[12px] bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-900/50 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-rose-400 shrink-0 mt-0.5" strokeWidth={1.8} />
                <p className="text-xs sm:text-[13px] font-medium text-red-800 dark:text-rose-200 leading-relaxed">
                  {errorMsg}
                </p>
              </div>
            ))}

          <form method="post" autoComplete="on" onSubmit={handleLogin} className="space-y-4">
            <Input
              id="login-username"
              name="username"
              label="Login ou Email"
              required
              placeholder="Identifiant ou email"
              autoComplete="username"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
            />

            <Input
              id="login-password"
              name="password"
              label="Mot de passe"
              type={showPassword ? "text" : "password"}
              required
              placeholder="••••••••••••"
              autoComplete="current-password"
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] rounded-lg cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.8} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.8} />
                  )}
                </button>
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {/* Se souvenir de moi */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                onClick={() => {
                  const next = !rememberMe;
                  setRememberMe(next);
                  persistRememberPreference(next, emailOrUsername);
                }}
                className="min-h-[44px] inline-flex items-center gap-2.5 text-xs sm:text-[13px] font-medium text-[#0d1b2f] dark:text-[#F5F7FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] rounded-lg pr-2"
              >
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-[6px] border flex items-center justify-center transition-colors shrink-0 ${rememberMe
                    ? "bg-[#d84a14] border-[#d84a14] text-white"
                    : "bg-[#eef2f7] dark:bg-[#151D27] border-[#cdd7e5] dark:border-[#354559] text-transparent"
                    }`}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                </span>
                <span>Se souvenir de moi</span>
              </button>
            </div>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
              className="w-full min-h-[48px] lg:min-h-[52px]"
            >
              Se connecter
            </Button>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setForgotModalOpen(true)}
              className="min-h-[44px] px-2 text-xs sm:text-[13px] font-medium text-[#0d1b2f] dark:text-[#F5F7FA] hover:text-[#c2410c] dark:hover:text-[#e0511b] underline underline-offset-4 cursor-pointer transition-colors"
            >
              Mot de passe ou code oublié ?
            </button>
          </div>
        </div>

        {/* Bas de feuille : lien inscription */}
        <div className="mt-6 lg:mt-5 pt-5 lg:pt-4 border-t border-[#e6ebf2] dark:border-[#263241] space-y-2.5 text-center">
          <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0]">
            Pas encore de compte ?
          </p>
          <Link href="/inscription" className="block w-full">
            <Button
              variant="outline"
              size="lg"
              className="w-full min-h-[48px] lg:min-h-[50px] border-[#0e2643]/25 text-[#0e2643] dark:border-[#263241] dark:text-[#F5F7FA]"
            >
              Créer mon compte
            </Button>
          </Link>
        </div>
      </AuthShell>

      {/* Modal Mot de passe oublié */}
      {forgotModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-pwd-title"
        >
          <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-md w-full p-5 sm:p-6 border border-[#e6ebf2] dark:border-[#263241] space-y-4">
            <h2
              id="forgot-pwd-title"
              className="font-serif text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA]"
            >
              Réinitialisation de mot de passe
            </h2>
            <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              Saisissez l&apos;adresse email associée à votre compte. Un lien
              de réinitialisation vous sera envoyé par email.
            </p>

            {forgotSuccess ? (
              <div className="p-4 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 leading-relaxed">
                {forgotSuccess}
              </div>
            ) : (
              <form method="post" autoComplete="on" onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <Input
                  id="forgot-email"
                  name="email"
                  label="Votre adresse email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="exemple@email.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
                <div className="pt-2 flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setForgotModalOpen(false)}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    isLoading={forgotLoading}
                  >
                    Envoyer le lien
                  </Button>
                </div>
              </form>
            )}

            {forgotSuccess && (
              <div className="pt-2 text-right">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setForgotModalOpen(false);
                    setForgotSuccess(null);
                  }}
                >
                  Fermer
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0e2643] flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#e0511b]"></div>
        </div>
      }
    >
      <ConnexionForm />
    </Suspense>
  );
}
