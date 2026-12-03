"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  XCircle,
  Clock,
  X,
  Sparkles,
  Copy,
} from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";

type SignupStep = "auth" | "identity" | "otp" | "credentials" | "done";

function GoogleLogo() {
  return (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.22 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.02 14.03c-.25-.74-.39-1.53-.39-2.34 0-.81.14-1.6.39-2.34V6.21H1.01C.37 7.49 0 8.95 0 10.69s.37 3.2 1.01 4.48l4.01-1.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.075 1.19 15.3 0 12 0 7.21 0 3.05 2.78 1.01 6.86l4.01 3.14c.98-2.95 3.73-5.25 6.98-5.25Z"
      />
    </svg>
  );
}

function InscriptionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState<SignupStep>("auth");
  const [oauthVerified, setOauthVerified] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  // Politique lors de l'inscription
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [policyModal, setPolicyModal] = useState<"terms" | "privacy" | null>(null);

  // Form State
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [filiere, setFiliere] = useState<"MPI" | "SML" | "MIASS">("MPI");
  const [niveau, setNiveau] = useState<"L1" | "L2" | "NB">("L1");
  const [code2FA, setCode2FA] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPwd, setCopiedPwd] = useState(false);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Username availability
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken" | "invalid"
  >("idle");
  const [usernameMsg, setUsernameMsg] = useState<string | null>(null);
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Messages & Loading
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [createdUser, setCreatedUser] = useState<{
    id?: string;
    email?: string;
    matricule: string;
    fullName: string;
  } | null>(null);

  // Retour depuis Google OAuth
  useEffect(() => {
    const oauthFlag = searchParams.get("oauth");
    const oauthErr = searchParams.get("oauth_error");
    if (oauthErr) {
      setErrorMsg(oauthErr);
      return;
    }
    if (oauthFlag === "1") {
      const supabase = createClient();
      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (!user || !user.email) return;
        const meta = user.user_metadata || {};

        if (meta.is_active === true && meta.statut_inscription === "valide") {
          const role = meta.role as string | undefined;
          window.location.href =
            role === "admin" ? "/admin" : role === "professeur" ? "/professeur" : "/etudiant";
          return;
        }

        if (meta.statut_inscription === "en_attente" && meta.matricule) {
          setCreatedUser({
            id: user.id,
            email: user.email,
            matricule: String(meta.matricule),
            fullName: String(meta.full_name || user.email),
          });
          if (meta.filiere === "MPI" || meta.filiere === "SML" || meta.filiere === "MIASS") {
            setFiliere(meta.filiere);
          }
          if (meta.niveau === "L1" || meta.niveau === "L2" || meta.niveau === "NB") {
            setNiveau(meta.niveau);
          }
          await supabase.auth.signOut();
          setStep("done");
          return;
        }

        setEmail(user.email);
        const metaName =
          (meta.full_name as string) ||
          (meta.name as string) ||
          "";
        if (metaName) setFullName(metaName);
        setOauthVerified(true);
        setPolicyAccepted(true);
        setStep("identity");
      });
    }
  }, [searchParams]);

  // Timer cooldown pour le renvoi de code
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Focus auto sur 1ère case OTP
  useEffect(() => {
    if (step === "otp") {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  // Vérification username en temps réel
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!username || username.length < 3) {
      setUsernameStatus("idle");
      setUsernameMsg(null);
      setUsernameSuggestions([]);
      return;
    }

    setUsernameStatus("checking");
    setUsernameMsg(null);
    setUsernameSuggestions([]);

    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/auth/check-username?username=${encodeURIComponent(
            username.trim().toLowerCase()
          )}`
        );
        const data = await res.json();

        if (data.error && !data.available) {
          setUsernameStatus("invalid");
          setUsernameMsg(data.error);
          setUsernameSuggestions([]);
        } else if (data.available) {
          setUsernameStatus("available");
          setUsernameMsg(data.message || `« ${username} » est disponible`);
          setUsernameSuggestions([]);
        } else {
          setUsernameStatus("taken");
          setUsernameMsg(data.message || `« ${username} » est déjà utilisé.`);
          setUsernameSuggestions(data.suggestions || []);
        }
      } catch {
        setUsernameStatus("idle");
      }
    }, 500);
  }, [username]);

  const passwordChecks = {
    length: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[@$!%*?&_\-#]/.test(password),
  };
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  // OAuth Google
  const handleGoogleOAuth = async () => {
    setErrorMsg(null);
    if (!policyAccepted) {
      setErrorMsg(
        "Veuillez accepter les Conditions d'utilisation et la Politique de confidentialité pour continuer."
      );
      return;
    }

    setOauthLoading(true);
    try {
      const checkRes = await fetch("/api/auth/oauth-providers", { cache: "no-store" });
      if (checkRes.ok) {
        const providers = await checkRes.json();
        if (!providers.google) {
          setErrorMsg(
            "La connexion avec Google n'est pas encore activée dans Supabase (Authentication > Providers > Google). Veuillez continuer avec votre adresse e-mail ci-dessous."
          );
          setOauthLoading(false);
          return;
        }
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/inscription?oauth=1`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        throw error;
      }
    } catch {
      setErrorMsg(
        "Impossible de démarrer la connexion avec Google. Veuillez continuer avec votre adresse e-mail ci-dessous."
      );
      setOauthLoading(false);
    }
  };

  // Étape 1 : Validation méthode e-mail + politique
  const handleEmailEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!policyAccepted) {
      setErrorMsg(
        "Veuillez accepter les Conditions d'utilisation et la Politique de confidentialité pour continuer."
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Veuillez saisir une adresse e-mail valide.");
      return;
    }

    setEmail(cleanEmail);
    setOauthVerified(false);
    setStep("identity");
  };

  // Étape 2 : Identité (nom, prénom, filière, niveau) -> OTP e-mail ou direct login/mdp si OAuth
  const handleIdentitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (fullName.trim().length < 3) {
      setErrorMsg("Veuillez renseigner votre nom complet et prénom(s).");
      return;
    }

    if (oauthVerified) {
      setStep("credentials");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/signup-step1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: fullName.trim(), email }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Impossible d'envoyer le code.");
      }

      setInfoMsg(data.message || "Code de vérification envoyé.");
      if (data.devCode) setDevCode(data.devCode);
      setResendCooldown(60);
      setStep("otp");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur réseau";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Gestion 6 cases OTP
  const otpDigits = Array.from({ length: 6 }, (_, i) => code2FA[i] || "");

  const handleOtpChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...otpDigits];
      next[index] = "";
      setCode2FA(next.join(""));
      return;
    }
    if (clean.length > 1) {
      const merged = (code2FA.slice(0, index) + clean).replace(/\D/g, "").slice(0, 6);
      setCode2FA(merged);
      otpRefs.current[Math.min(merged.length, 5)]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setCode2FA(next.join(""));
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      e.preventDefault();
      const next = [...otpDigits];
      next[index - 1] = "";
      setCode2FA(next.join(""));
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    setCode2FA(pasted);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/signup-step1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: fullName.trim(), email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de renvoi");
      setInfoMsg("Un nouveau code a été envoyé.");
      if (data.devCode) setDevCode(data.devCode);
      setResendCooldown(60);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: code2FA.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Code invalide.");

      setInfoMsg("Adresse e-mail vérifiée.");
      setStep("credentials");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur de validation");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateSecurePassword = () => {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const specials = "@$!%*?&_-";
    const all = upper + lower + digits + specials;

    const pick = (pool: string) => {
      if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        return pool[arr[0] % pool.length];
      }
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const chars = [
      pick(upper),
      pick(upper),
      pick(lower),
      pick(lower),
      pick(digits),
      pick(digits),
      pick(specials),
    ];
    while (chars.length < 14) {
      chars.push(pick(all));
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const randIdx =
        typeof window !== "undefined" && window.crypto?.getRandomValues
          ? window.crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
          : Math.floor(Math.random() * (i + 1));
      [chars[i], chars[randIdx]] = [chars[randIdx], chars[i]];
    }

    const generated = chars.join("");
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setCopiedPwd(false);
  };

  const handleCopyPassword = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopiedPwd(true);
      setTimeout(() => setCopiedPwd(false), 2000);
    } catch { }
  };

  // Finalisation Login + Mot de passe + Validation mot de passe
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordValid) {
      setErrorMsg("Veuillez respecter l'ensemble des critères du mot de passe.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    if (usernameStatus === "taken" || usernameStatus === "invalid") {
      setErrorMsg("Cet identifiant est déjà pris ou invalide. Choisissez-en un autre.");
      return;
    }
    if (usernameStatus === "checking") {
      setErrorMsg("Vérification de l'identifiant en cours, patientez un instant.");
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const endpoint = oauthVerified ? "/api/auth/oauth-complete" : "/api/auth/signup-step2";
      const payload = oauthVerified
        ? {
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          password,
          confirmPassword,
          filiere,
          niveau,
        }
        : {
          email,
          code: code2FA.trim(),
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          password,
          confirmPassword,
          filiere,
          niveau,
        };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409 && data.suggestions?.length) {
          setUsernameSuggestions(data.suggestions);
          setUsernameStatus("taken");
          setUsernameMsg(data.error);
        }
        throw new Error(data.error || "Échec de création du compte.");
      }

      setCreatedUser({
        id: data.user?.id,
        email: data.user?.email || email,
        matricule: data.user?.matricule || "ETU001",
        fullName: fullName.trim(),
      });

      // Inviter le gestionnaire de mots de passe du navigateur (Google / Apple) à enregistrer l'identifiant
      try {
        const PwdCred = (
          window as unknown as {
            PasswordCredential?: new (init: {
              id: string;
              password: string;
              name?: string;
            }) => Credential;
          }
        ).PasswordCredential;
        if (PwdCred && navigator.credentials?.store) {
          await navigator.credentials.store(
            new PwdCred({
              id: username.trim().toLowerCase(),
              password,
              name: fullName.trim(),
            })
          );
        }
      } catch { }

      setStep("done");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur");
    } finally {
      setIsLoading(false);
    }
  };

  const progressIndex: Record<SignupStep, number> = {
    auth: 1,
    identity: 2,
    otp: 2,
    credentials: 3,
    done: 4,
  };
  const currentSegment = progressIndex[step];

  const stepHeader: Record<SignupStep, { title: string; subtitle: string }> = {
    auth: {
      title: "Inscription",
      subtitle: "Créez votre compte étudiant HAS.",
    },
    identity: {
      title: "Vos informations",
      subtitle: "Renseignez votre identité et votre filière.",
    },
    otp: {
      title: "Vérifiez votre email",
      subtitle: `Code à 6 chiffres envoyé à ${email}`,
    },
    credentials: {
      title: "Identifiant et mot de passe",
      subtitle: "Choisissez votre login et sécurisez votre accès.",
    },
    done: {
      title: "Demande d'inscription transmise",
      subtitle: "Votre dossier est en cours de validation.",
    },
  };

  return (
    <>
      <AuthShell
        maxWidthClass="sm:max-w-[520px]"
        title={stepHeader[step].title}
        subtitle={stepHeader[step].subtitle}
        headerExtra={
          <div
            role="progressbar"
            aria-label="Progression de l'inscription"
            aria-valuemin={1}
            aria-valuemax={4}
            aria-valuenow={currentSegment}
            className="grid grid-cols-4 gap-2"
          >
            {[1, 2, 3, 4].map((seg) => (
              <div
                key={seg}
                className={`h-1.5 rounded-full transition-colors duration-200 ${seg <= currentSegment ? "bg-[#e0511b]" : "bg-white/20"
                  }`}
              />
            ))}
          </div>
        }
      >
        <div className="space-y-5 flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            {errorMsg && (
              <div className="p-3.5 rounded-[12px] bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-900/50 flex items-start gap-2.5">
                <AlertCircle
                  className="w-4 h-4 text-red-600 dark:text-rose-400 shrink-0 mt-0.5"
                  strokeWidth={1.8}
                />
                <p className="text-xs sm:text-[13px] font-medium text-red-800 dark:text-rose-200 leading-relaxed">
                  {errorMsg}
                </p>
              </div>
            )}

            {infoMsg && step !== "done" && (
              <div className="p-3.5 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  strokeWidth={1.8}
                />
                <p className="text-xs sm:text-[13px] font-medium text-emerald-800 dark:text-emerald-200 leading-relaxed">
                  {infoMsg}
                </p>
              </div>
            )}

            {devCode && step === "otp" && (
              <div className="p-3 rounded-[12px] bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                <strong>Code de confirmation (Test local) :</strong>{" "}
                <span className="font-mono text-sm font-bold tracking-widest text-[#c2410c]">
                  {devCode}
                </span>
              </div>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 1 : GOOGLE / OU / E-MAIL + POLITIQUE                   */}
            {/* ============================================================ */}
            {step === "auth" && (
              <div className="space-y-4">
                {/* Bouton Google OAuth */}
                <button
                  type="button"
                  onClick={handleGoogleOAuth}
                  disabled={oauthLoading}
                  className="w-full h-12 px-4 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7]/60 hover:bg-[#eef2f7] dark:bg-[#151D27] dark:hover:bg-[#1c2633] text-[#0d1b2f] dark:text-[#F5F7FA] text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
                >
                  {oauthLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.8} />
                  ) : (
                    <GoogleLogo />
                  )}
                  <span>Continuer avec Google</span>
                </button>

                {/* Séparateur OU */}
                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-[#e6ebf2] dark:bg-[#263241]" />
                  <span className="text-[11px] font-semibold tracking-wider text-[#5a6a80] dark:text-[#687585] uppercase">
                    ou
                  </span>
                  <div className="flex-1 h-px bg-[#e6ebf2] dark:bg-[#263241]" />
                </div>

                {/* Saisie E-mail */}
                <form onSubmit={handleEmailEntrySubmit} className="space-y-3.5">
                  <Input
                    label="Adresse e-mail"
                    type="email"
                    required
                    placeholder="Saisissez votre e-mail"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <Button
                    type="submit"
                    variant="accent"
                    size="lg"
                    rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
                    className="w-full min-h-[48px]"
                  >
                    Continuer avec l&apos;e-mail
                  </Button>
                </form>

                {/* Acceptation politique de confidentialité et conditions */}
                <div className="pt-1 flex items-start gap-2.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={policyAccepted}
                    aria-label="Accepter les conditions d'utilisation et la politique de confidentialité"
                    onClick={() => {
                      setPolicyAccepted(!policyAccepted);
                      if (errorMsg?.includes("Politique de confidentialité")) {
                        setErrorMsg(null);
                      }
                    }}
                    className="min-w-[44px] min-h-[44px] -m-2.5 p-2.5 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] rounded-lg shrink-0"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-[6px] border flex items-center justify-center transition-colors ${policyAccepted
                        ? "bg-[#0e2643] border-[#0e2643] dark:bg-[#d84a14] dark:border-[#d84a14] text-white"
                        : "bg-[#eef2f7] dark:bg-[#151D27] border-[#cdd7e5] dark:border-[#354559] text-transparent"
                        }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                  </button>

                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                    En continuant, vous reconnaissez avoir pris connaissance des{" "}
                    <button
                      type="button"
                      onClick={() => setPolicyModal("terms")}
                      className="text-[#0e2643] dark:text-[#F5F7FA] font-semibold underline underline-offset-2 hover:text-[#c2410c] cursor-pointer"
                    >
                      Conditions d&apos;utilisation
                    </button>{" "}
                    et de la{" "}
                    <button
                      type="button"
                      onClick={() => setPolicyModal("privacy")}
                      className="text-[#0e2643] dark:text-[#F5F7FA] font-semibold underline underline-offset-2 hover:text-[#c2410c] cursor-pointer"
                    >
                      Politique de confidentialité
                    </button>{" "}
                    de Halil Académie Scientifique.
                  </p>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 2 : NOM, PRÉNOM, FILIÈRE ET NIVEAU                     */}
            {/* ============================================================ */}
            {step === "identity" && (
              <form onSubmit={handleIdentitySubmit} className="space-y-4">
                <div className="px-3.5 py-2.5 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#5a6a80] dark:text-[#AAB4C0] truncate">
                    E-mail : <strong className="text-[#0d1b2f] dark:text-white">{email}</strong>
                  </span>
                  {oauthVerified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Vérifié</span>
                    </span>
                  )}
                </div>

                <Input
                  label="Nom complet et prénom(s)"
                  required
                  placeholder="Ex. Prénom et Nom"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label
                      htmlFor="signup-filiere"
                      className="block text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mb-1.5"
                    >
                      Filière
                    </label>
                    <select
                      id="signup-filiere"
                      value={filiere}
                      onChange={(e) =>
                        setFiliere(e.target.value as "MPI" | "SML" | "MIASS")
                      }
                      className="w-full h-12 px-3.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-sm font-medium text-[#0d1b2f] dark:text-[#F5F7FA] focus:bg-white dark:focus:bg-[#1a2431] focus:border-[#0e2643] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/35 cursor-pointer"
                    >
                      <option value="MPI">MPI</option>
                      <option value="SML">SML</option>
                      <option value="MIASS">MIASS</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-niveau"
                      className="block text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mb-1.5"
                    >
                      Niveau
                    </label>
                    <select
                      id="signup-niveau"
                      value={niveau}
                      onChange={(e) =>
                        setNiveau(e.target.value as "L1" | "L2" | "NB")
                      }
                      className="w-full h-12 px-3.5 rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-sm font-medium text-[#0d1b2f] dark:text-[#F5F7FA] focus:bg-white dark:focus:bg-[#1a2431] focus:border-[#0e2643] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/35 cursor-pointer"
                    >
                      <option value="L1">Licence 1 (L1)</option>
                      <option value="L2">Licence 2 (L2)</option>
                      <option value="NB">Nouveaux Bacheliers (NB)</option>
                    </select>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  isLoading={isLoading}
                  rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
                  className="w-full min-h-[48px] mt-2"
                >
                  Continuer
                </Button>
              </form>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 3 (PARCOURS E-MAIL) : CODE À 6 CHIFFRES                */}
            {/* ============================================================ */}
            {step === "otp" && (
              <form onSubmit={handleOtpSubmit} className="space-y-6">
                <div className="space-y-3">
                  <div
                    role="group"
                    aria-label="Code de vérification à 6 chiffres"
                    className="grid grid-cols-6 gap-2 sm:gap-3 max-w-[380px] mx-auto"
                  >
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          otpRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength={1}
                        aria-label={`Chiffre ${index + 1} sur 6`}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={handleOtpPaste}
                        className={`h-14 sm:h-16 w-full text-center font-serif font-bold text-2xl rounded-[14px] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#6093cb]/40 ${digit
                          ? "bg-white dark:bg-[#1a2431] border-[#0e2643] dark:border-[#e0511b] text-[#0e2643] dark:text-[#F5F7FA]"
                          : "bg-[#eef2f7] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#F5F7FA] focus:bg-white dark:focus:bg-[#1a2431] focus:border-[#0e2643]"
                          }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-center text-[#5a6a80] dark:text-[#AAB4C0]">
                    Code valable pendant 10 minutes (5 tentatives maximum).
                  </p>
                </div>

                <div className="space-y-3">
                  <Button
                    type="submit"
                    variant="accent"
                    size="lg"
                    disabled={code2FA.length !== 6}
                    isLoading={isLoading}
                    rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
                    className="w-full min-h-[48px]"
                  >
                    Vérifier le code
                  </Button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={resendCooldown > 0 || isLoading}
                      className="min-h-[44px] px-3 text-xs sm:text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] hover:text-[#c2410c] dark:hover:text-[#e0511b] underline underline-offset-4 disabled:opacity-50 disabled:no-underline cursor-pointer transition-colors"
                    >
                      {resendCooldown > 0
                        ? `Renvoyer le code (${resendCooldown} s)`
                        : "Renvoyer le code"}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 4 : CHOIX LOGIN + MOT DE PASSE + VALIDATION            */}
            {/* ============================================================ */}
            {step === "credentials" && (
              <form
                method="post"
                onSubmit={handleCredentialsSubmit}
                autoComplete="on"
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="username-input"
                    className="block text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]"
                  >
                    Identifiant unique (Login){" "}
                    <span className="text-[#c2410c]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a6a80] dark:text-[#687585] pointer-events-none">
                      <KeyRound className="w-4 h-4" strokeWidth={1.8} />
                    </div>
                    <input
                      id="username-input"
                      name="username"
                      type="text"
                      required
                      placeholder="Ex. mtraore"
                      autoComplete="username"
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.replace(/\s/g, "").toLowerCase())
                      }
                      className={`w-full h-12 pl-10 pr-10 text-sm border rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80]/65 dark:placeholder-[#687585] focus:bg-white dark:focus:bg-[#1a2431] focus:outline-none focus:ring-2 transition-colors ${usernameStatus === "available"
                        ? "border-emerald-500 focus:ring-emerald-400/35"
                        : usernameStatus === "taken" || usernameStatus === "invalid"
                          ? "border-red-400 focus:ring-red-400/35"
                          : "border-[#e6ebf2] dark:border-[#263241] focus:border-[#0e2643] focus:ring-[#6093cb]/35"
                        }`}
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                      {usernameStatus === "checking" && (
                        <Loader2
                          className="w-4 h-4 text-[#5a6a80] animate-spin"
                          strokeWidth={1.8}
                        />
                      )}
                      {usernameStatus === "available" && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" strokeWidth={1.8} />
                      )}
                      {(usernameStatus === "taken" || usernameStatus === "invalid") && (
                        <XCircle className="w-4 h-4 text-red-600" strokeWidth={1.8} />
                      )}
                    </div>
                  </div>

                  {usernameMsg && (
                    <p
                      className={`text-xs font-medium ${usernameStatus === "available"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-red-600 dark:text-rose-400"
                        }`}
                    >
                      {usernameMsg}
                    </p>
                  )}

                  {usernameSuggestions.length > 0 && (
                    <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-[12px] space-y-2">
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Identifiants disponibles suggérés :
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {usernameSuggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setUsername(s)}
                            className="min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-[#111821] border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors font-mono cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Input
                    id="signup-password"
                    name="password"
                    label="Mot de passe"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    placeholder="••••••••••••"
                    autoComplete="new-password"
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                        }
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
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setCopiedPwd(false);
                    }}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateSecurePassword}
                      className="min-h-[36px] px-3 py-1.5 rounded-[10px] bg-[#eef2f7] hover:bg-[#e6ebf2] dark:bg-[#151D27] dark:hover:bg-[#1c2633] border border-[#e6ebf2] dark:border-[#263241] text-xs font-semibold text-[#0e2643] dark:text-[#F5F7FA] inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#c2410c] dark:text-[#e0511b]" strokeWidth={1.8} />
                      <span>Proposer un mot de passe sécurisé</span>
                    </button>

                    {password && (
                      <button
                        type="button"
                        onClick={handleCopyPassword}
                        className="min-h-[36px] px-3 py-1.5 rounded-[10px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedPwd ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
                            <span className="text-emerald-700 dark:text-emerald-400">Copié</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#5a6a80]" strokeWidth={1.8} />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <Input
                  id="signup-confirm-password"
                  name="confirm-password"
                  label="Confirmer le mot de passe"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="••••••••••••"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />

                {/* Critères de validation du mot de passe */}
                <ul className="space-y-1.5 pt-1 text-xs sm:text-[13px]">
                  {[
                    { ok: passwordChecks.length, label: "8 caractères minimum" },
                    {
                      ok:
                        passwordChecks.hasUpper &&
                        passwordChecks.hasLower &&
                        passwordChecks.hasNumber,
                      label: "Une majuscule, une minuscule et un chiffre",
                    },
                    {
                      ok: passwordChecks.hasSpecial,
                      label: "Un caractère spécial (@$!%*?&_-#)",
                    },
                    {
                      ok: Boolean(password) && password === confirmPassword,
                      label: "Les mots de passe correspondent",
                    },
                  ].map((rule) => (
                    <li
                      key={rule.label}
                      className={`flex items-center gap-2 transition-colors ${rule.ok
                        ? "text-emerald-700 dark:text-emerald-400 font-medium"
                        : "text-[#5a6a80] dark:text-[#687585]"
                        }`}
                    >
                      <Check
                        className={`w-4 h-4 shrink-0 ${rule.ok ? "opacity-100" : "opacity-35"
                          }`}
                        strokeWidth={2}
                      />
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  isLoading={isLoading}
                  disabled={!isPasswordValid || password !== confirmPassword}
                  rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
                  className="w-full min-h-[48px] mt-1"
                >
                  Valider et envoyer ma demande
                </Button>
              </form>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 5 : DEMANDE TRANSMISE (ÉCRAN FINAL)                    */}
            {/* ============================================================ */}
            {step === "done" && (
              <div className="space-y-5">
                <div className="p-4 rounded-[16px] bg-[#e0511b]/10 dark:bg-[#e0511b]/15 border border-[#e0511b]/20 flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-[#d84a14] text-white flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-[#c2410c] dark:text-[#f27237]">
                      En attente de validation
                    </p>
                    <p className="text-xs sm:text-[13px] text-[#0d1b2f]/80 dark:text-[#C5D0DC] mt-0.5">
                      L&apos;administration a été notifiée.
                    </p>
                  </div>
                </div>

                <div className="rounded-[16px] border border-[#e6ebf2] dark:border-[#263241] bg-[#f5f7fa]/60 dark:bg-[#151D27] px-4 divide-y divide-[#e6ebf2] dark:divide-[#263241] text-sm">
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <span className="text-[#5a6a80] dark:text-[#AAB4C0]">Candidat</span>
                    <span className="font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] text-right">
                      {createdUser?.fullName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <span className="text-[#5a6a80] dark:text-[#AAB4C0]">
                      Matricule officiel
                    </span>
                    <span className="font-mono font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      {createdUser?.matricule}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <span className="text-[#5a6a80] dark:text-[#AAB4C0]">
                      Filière et Niveau
                    </span>
                    <span className="font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] text-right">
                      {filiere} · {niveau}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <span className="text-[#5a6a80] dark:text-[#AAB4C0]">Statut</span>
                    <span className="font-semibold text-[#c2410c] dark:text-[#f27237]">
                      En attente
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                  Vous recevrez un email dès que votre compte sera activé.
                </p>

                <div className="pt-2 space-y-2.5 text-center">
                  <Link href="/" className="block w-full">
                    <Button variant="primary" size="lg" className="w-full min-h-[48px]">
                      Retour à l&apos;accueil
                    </Button>
                  </Link>
                  <button
                    type="button"
                    onClick={() => router.push("/connexion")}
                    className="min-h-[44px] px-3 text-sm font-medium text-[#0d1b2f] dark:text-[#F5F7FA] hover:text-[#c2410c] dark:hover:text-[#e0511b] underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    Aller à la connexion
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Navigation bas de feuille */}
          {step === "auth" && (
            <div className="pt-6 text-center text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0]">
              Déjà inscrit ?{" "}
              <Link
                href="/connexion"
                className="text-[#c2410c] dark:text-[#f27237] font-semibold underline underline-offset-4 hover:text-[#d84a14]"
              >
                Se connecter
              </Link>
            </div>
          )}

          {step === "identity" && (
            <div className="pt-6">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setStep("auth");
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
                <span>Changer de méthode</span>
              </button>
            </div>
          )}

          {step === "otp" && (
            <div className="pt-6">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setStep("identity");
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
                <span>Modifier mes informations</span>
              </button>
            </div>
          )}

          {step === "credentials" && (
            <div className="pt-6">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setStep("identity");
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
                <span>Retour</span>
              </button>
            </div>
          )}
        </div>
      </AuthShell>

      {/* Modal Politique de confidentialité / Conditions d'utilisation */}
      {policyModal && (
        <div
          className="fixed inset-0 z-50 bg-[#071222]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="policy-modal-title"
        >
          <div className="bg-white dark:bg-[#111821] rounded-[20px] max-w-lg w-full p-6 shadow-xl border border-[#e6ebf2] dark:border-[#263241] space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="policy-modal-title"
                className="font-serif text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA]"
              >
                {policyModal === "privacy"
                  ? "Politique de confidentialité"
                  : "Conditions d'utilisation"}
              </h2>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                aria-label="Fermer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] text-[#5a6a80] hover:bg-[#eef2f7] dark:hover:bg-[#151D27] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.8} />
              </button>
            </div>

            <div className="overflow-y-auto pr-1 space-y-3 text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              {policyModal === "privacy" ? (
                <>
                  <p>
                    <strong className="text-[#0d1b2f] dark:text-white">
                      1. Données collectées :
                    </strong>{" "}
                    Halil Académie Scientifique collecte uniquement les informations nécessaires à la gestion de votre parcours académique (nom complet, adresse e-mail, filière, niveau d&apos;études et identifiant ENT).
                  </p>
                  <p>
                    <strong className="text-[#0d1b2f] dark:text-white">
                      2. Utilisation et sécurité :
                    </strong>{" "}
                    Vos données servent exclusivement à la validation administrative de votre inscription, à l&apos;accès aux cours, aux emplois du temps et aux communications pédagogiques. Aucune donnée n&apos;est vendue ou cédée à des tiers.
                  </p>
                  <p>
                    <strong className="text-[#0d1b2f] dark:text-white">
                      3. Conservation et droits :
                    </strong>{" "}
                    Vous pouvez demander la mise à jour ou la suppression de vos informations personnelles auprès de l&apos;administration via la page Contact ou depuis votre espace étudiant.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-[#0d1b2f] dark:text-white">
                      1. Validation du compte :
                    </strong>{" "}
                    Toute demande d&apos;inscription étudiante est soumise à la validation manuelle de l&apos;administration HAS et au respect des modalités de suivi pédagogique en vigueur.
                  </p>
                  <p>
                    <strong className="text-[#0d1b2f] dark:text-white">
                      2. Usage des ressources :
                    </strong>{" "}
                    Les supports PDF, enregistrements, liens de visioconférence et fascicules du Marketplace sont réservés à un usage strictement personnel et académique. Toute redistribution commerciale non autorisée est interdite.
                  </p>
                  <p>
                    <strong className="text-[#0d1b2f] dark:text-white">
                      3. Respect des espaces d&apos;échange :
                    </strong>{" "}
                    Les échanges dans la messagerie et le chat général doivent rester respectueux et conformes aux règles de conduite de l&apos;académie.
                  </p>
                </>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setPolicyModal(null)}
              >
                Fermer
              </Button>
              <Button
                type="button"
                variant="accent"
                size="md"
                onClick={() => {
                  setPolicyAccepted(true);
                  setErrorMsg(null);
                  setPolicyModal(null);
                }}
              >
                Accepter et continuer
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0e2643]" />}>
      <InscriptionContent />
    </Suspense>
  );
}
