"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, RefreshCw, LogIn } from "lucide-react";
import { AuthShell } from "@/components/layout/AuthShell";
import { Button } from "@/components/ui/Button";

export default function ResetPage() {
  const cleanAll = () => {
    try {
      // 1. Purge localStorage
      localStorage.clear();
      sessionStorage.clear();

      // 2. Purge cookies
      if (typeof document !== "undefined" && document.cookie) {
        const cookies = document.cookie.split(";");
        for (let i = 0; i < cookies.length; i++) {
          const eqPos = cookies[i].indexOf("=");
          const name = eqPos > -1 ? cookies[i].substring(0, eqPos).trim() : cookies[i].trim();
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;`;
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${window.location.hostname};`;
        }
      }
    } catch {}
  };

  useEffect(() => {
    cleanAll();
  }, []);

  return (
    <AuthShell
      title="Mémoire nettoyée"
      subtitle="Les anciens cookies et caches de session ont été réinitialisés."
    >
      <div className="space-y-6 text-center py-2">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" strokeWidth={1.8} />
        </div>

        <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
          Votre navigateur est prêt pour une nouvelle connexion à votre espace HAS.
        </p>

        <div className="flex flex-col gap-3">
          <Link href="/connexion" className="block w-full">
            <Button
              variant="accent"
              size="lg"
              leftIcon={<LogIn className="w-4 h-4" strokeWidth={1.8} />}
              className="w-full min-h-[48px]"
            >
              Aller à la connexion
            </Button>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={cleanAll}
            leftIcon={<RefreshCw className="w-4 h-4" strokeWidth={1.8} />}
            className="w-full min-h-[48px]"
          >
            Réexécuter le nettoyage
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
