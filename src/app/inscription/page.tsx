"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
} from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function InscriptionPage() {
  const router = useRouter();

  // Étape courante : 1 = Identité, 2 = Code 6 chiffres, 3 = Identifiant et mot de passe, 4 = Transmission
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [filiere, setFiliere] = useState<"MPI" | "SML" | "MIASS">("MPI");
  const [niveau, setNiveau] = useState<"L1" | "L2" | "NB">("L1");
  const [code2FA, setCode2FA] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Références pour les 6 cases OTP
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

  // Timer cooldown pour le renvoi de code
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Focus automatique sur la 1ère case OTP à l'entrée de l'étape 2
  useEffect(() => {
    if (step === 2) {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  // Vérification username en temps réel (debounce 500ms)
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

  // Validation mot de passe en direct
  const passwordChecks = {
    length: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[@$!%*?&_\-#]/.test(password),
  };
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  // Gestion des 6 cases OTP synchronisées avec code2FA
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
      const nextIdx = Math.min(merged.length, 5);
      otpRefs.current[nextIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setCode2FA(next.join(""));
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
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
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  };

  // 1. Soumission Étape 1 : Demande de code 2FA
  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch("/api/auth/signup-step1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Impossible d'envoyer le code.");
      }

      setInfoMsg(data.message || "Code de vérification envoyé.");
      if (data.devCode) {
        setDevCode(data.devCode);
      }
      setResendCooldown(60);
      setStep(2);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur réseau";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Renvoi du code 2FA
  const handleResendCode = async () => {
    if (resendCooldown > 0) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/signup-step1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de renvoi");
      setInfoMsg("Un nouveau code a été envoyé.");
      if (data.devCode) setDevCode(data.devCode);
      setResendCooldown(60);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Soumission Étape 2 : Vérification du code 2FA
  const handleStep2Submit = async (e: React.FormEvent) => {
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

      if (!res.ok) {
        throw new Error(data.error || "Code invalide.");
      }

      setInfoMsg("Code vérifié avec succès.");
      setStep(3);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de validation";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Soumission Étape 3 : Création du compte final
  const handleStep3Submit = async (e: React.FormEvent) => {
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
      const res = await fetch("/api/auth/signup-step2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          code: code2FA.trim(),
          fullName,
          username: username.trim().toLowerCase(),
          password,
          confirmPassword,
          filiere,
          niveau,
        }),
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
        fullName,
      });
      setStep(4);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const stepHeader = {
    1: {
      title: "Inscription",
      subtitle: "Dites-nous qui vous êtes.",
    },
    2: {
      title: "Vérifiez votre email",
      subtitle: `Code à 6 chiffres envoyé à ${email}`,
    },
    3: {
      title: "Créez votre compte",
      subtitle: "Choisissez un identifiant et un mot de passe.",
    },
    4: {
      title: "Demande d'inscription transmise",
      subtitle: "Votre dossier est en cours de validation.",
    },
  }[step];

  return (
    <AuthShell
      maxWidthClass="sm:max-w-[520px]"
      title={stepHeader.title}
      subtitle={stepHeader.subtitle}
      headerExtra={
        <div
          role="progressbar"
          aria-label="Progression de l'inscription"
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={step}
          className="grid grid-cols-4 gap-2"
        >
          {[1, 2, 3, 4].map((seg) => (
            <div
              key={seg}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                seg <= step ? "bg-[#e0511b]" : "bg-white/20"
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

          {infoMsg && step !== 4 && (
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

          {devCode && step === 2 && (
            <div className="p-3 rounded-[12px] bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
              <strong>Code de confirmation (Test local) :</strong>{" "}
              <span className="font-mono text-sm font-bold tracking-widest text-[#c2410c]">
                {devCode}
              </span>
            </div>
          )}

          {/* ============================================================== */}
          {/* ÉTAPE 1 : IDENTITÉ, EMAIL, FILIÈRE ET NIVEAU                   */}
          {/* ============================================================== */}
          {step === 1 && (
            <form onSubmit={handleStep1Submit} className="space-y-4">
              <Input
                label="Nom complet et prénom(s)"
                required
                placeholder="Ex. Prénom et Nom"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />

              <Input
                label="Email"
                type="email"
                required
                placeholder="nom@exemple.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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

          {/* ============================================================== */}
          {/* ÉTAPE 2 : CODE À 6 CHIFFRES (6 CASES)                          */}
          {/* ============================================================== */}
          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-6">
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
                      className={`h-14 sm:h-16 w-full text-center font-serif font-bold text-2xl rounded-[14px] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#6093cb]/40 ${
                        digit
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

          {/* ============================================================== */}
          {/* ÉTAPE 3 : IDENTIFIANT ET MOT DE PASSE                          */}
          {/* ============================================================== */}
          {step === 3 && (
            <form onSubmit={handleStep3Submit} className="space-y-4">
              {/* Champ identifiant avec vérification temps réel */}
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
                    type="text"
                    required
                    placeholder="Ex. mtraore"
                    autoComplete="username"
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.replace(/\s/g, "").toLowerCase())
                    }
                    className={`w-full h-12 pl-10 pr-10 text-sm border rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80]/65 dark:placeholder-[#687585] focus:bg-white dark:focus:bg-[#1a2431] focus:outline-none focus:ring-2 transition-colors ${
                      usernameStatus === "available"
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
                    className={`text-xs font-medium ${
                      usernameStatus === "available"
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

              <Input
                label="Mot de passe"
                type={showPassword ? "text" : "password"}
                required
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
                onChange={(e) => setPassword(e.target.value)}
              />

              <Input
                label="Confirmer le mot de passe"
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••••••"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              {/* Critères de validation en temps réel (Page 19) */}
              <ul className="space-y-1.5 pt-1 text-xs sm:text-[13px]">
                {[
                  { ok: passwordChecks.length, label: "8 caractères minimum" },
                  {
                    ok: passwordChecks.hasUpper && passwordChecks.hasLower && passwordChecks.hasNumber,
                    label: "Une majuscule, une minuscule et un chiffre",
                  },
                  {
                    ok: passwordChecks.hasSpecial,
                    label: "Un caractère spécial (@$!%*?&_-#)",
                  },
                ].map((rule) => (
                  <li
                    key={rule.label}
                    className={`flex items-center gap-2 transition-colors ${
                      rule.ok
                        ? "text-emerald-700 dark:text-emerald-400 font-medium"
                        : "text-[#5a6a80] dark:text-[#687585]"
                    }`}
                  >
                    <Check
                      className={`w-4 h-4 shrink-0 ${
                        rule.ok ? "opacity-100" : "opacity-35"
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
                Envoyer ma demande
              </Button>
            </form>
          )}

          {/* ============================================================== */}
          {/* ÉTAPE 4 : DEMANDE TRANSMISE & EN ATTENTE DE VALIDATION (Page 20) */}
          {/* ============================================================== */}
          {step === 4 && (
            <div className="space-y-5">
              {/* Carte En attente de validation */}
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

              {/* Récapitulatif du dossier */}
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

        {/* Navigation bas de page selon étape */}
        {step === 1 && (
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

        {step === 2 && (
          <div className="pt-6">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setInfoMsg(null);
                setStep(1);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
              <span>Modifier l&apos;email</span>
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="pt-6">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setInfoMsg(null);
                setStep(2);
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
  );
}
