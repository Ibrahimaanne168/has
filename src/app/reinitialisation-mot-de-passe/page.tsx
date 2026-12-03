"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import { saveBrowserCredential } from "@/lib/passwordManager";

function ResetPasswordContent() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountIdentifier, setAccountIdentifier] = useState("");
  const [accountName, setAccountName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        const meta = data.user.user_metadata || {};
        setAccountIdentifier(meta.username || data.user.email || "");
        setAccountName(meta.full_name || data.user.email || "");
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 8) {
      setErrorMsg("Le mot de passe doit comporter au moins 8 caractères.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw new Error(error.message || "Impossible de mettre à jour le mot de passe.");
      }

      if (accountIdentifier) {
        await saveBrowserCredential(accountIdentifier, newPassword, accountName);
      }

      setSuccess(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de réinitialisation";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Nouveau mot de passe"
      subtitle="Définissez votre nouveau mot de passe pour sécuriser votre compte HAS."
    >
      {success ? (
        <div className="space-y-6 text-center py-2">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" strokeWidth={1.8} />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-serif text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              Mot de passe mis à jour
            </h2>
            <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter à votre espace.
            </p>
          </div>
          <Link href="/connexion" className="block">
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
              className="w-full min-h-[48px]"
            >
              Aller à la connexion
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-[12px] bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-900/50 flex items-start gap-2.5 text-xs sm:text-sm text-red-800 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" strokeWidth={1.8} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form method="post" autoComplete="on" onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="username"
              autoComplete="username"
              value={accountIdentifier}
              readOnly
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />
            <Input
              id="reset-new-password"
              name="password"
              label="Nouveau mot de passe"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Au moins 8 caractères"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
            />

            <Input
              id="reset-confirm-password"
              name="confirm-password"
              label="Confirmer le mot de passe"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Répétez le nouveau mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <div className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] flex items-center gap-2 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
              <span>Minimum 8 caractères recommandant chiffres et lettres.</span>
            </div>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              isLoading={isLoading}
              className="w-full min-h-[48px] mt-1"
            >
              Enregistrer le nouveau mot de passe
            </Button>
          </form>

          <div className="pt-4 border-t border-[#e6ebf2] dark:border-[#263241] text-center">
            <Link
              href="/connexion"
              className="inline-flex items-center min-h-[44px] text-xs sm:text-[13px] font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-white underline underline-offset-4 transition-colors"
            >
              Retour à la connexion
            </Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0e2643]" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
