"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, CheckCircle2, AlertTriangle, Flame } from "lucide-react";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface NouveauxBacheliersTimerProps {
  variant?: "full" | "compact" | "banner";
  className?: string;
}

export function NouveauxBacheliersTimer({
  variant = "full",
  className = "",
}: NouveauxBacheliersTimerProps) {
  // Session spéciale Nouveaux Bacheliers : Du Samedi 28 Novembre 2026 au Dimanche 27 Décembre 2026 à 23h59:59
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [phase, setPhase] = useState<"before_start" | "in_session" | "ended">("in_session");
  const [isAlertRed, setIsAlertRed] = useState(false);

  useEffect(() => {
    // 28 Nov 2026 à 20h00 GMT
    const startDate = new Date(Date.UTC(2026, 10, 28, 20, 0, 0));
    // Date d'arrêt : Dimanche 27 Décembre 2026 à 23h59:59 GMT (heure de Dakar)
    const endDate = new Date(Date.UTC(2026, 11, 27, 23, 59, 59));

    const calculateTime = () => {
      const now = new Date();

      if (now < startDate) {
        setPhase("before_start");
        const diff = startDate.getTime() - now.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds });
        setIsAlertRed(false);
      } else if (now >= startDate && now <= endDate) {
        setPhase("in_session");
        const diff = endDate.getTime() - now.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds });
        // DEVIENT ROUGE 5 JOURS AVANT LA FIN (soit <= 5 jours restants)
        setIsAlertRed(days <= 5);
      } else {
        setPhase("ended");
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        setIsAlertRed(false);
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!timeLeft) return null;

  // -------------------------------------------------------------
  // VARIANT BANNER (Pour bandeau supérieur fixé ou discret)
  // -------------------------------------------------------------
  if (variant === "banner") {
    if (phase === "ended") return null;

    return (
      <aside
        aria-label="Alerte session Nouveaux Bacheliers"
        className={`w-full py-2 px-3 sm:px-4 text-xs font-semibold flex items-center justify-between gap-3 transition-colors ${
          isAlertRed
            ? "bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-md animate-pulse"
            : "bg-gradient-to-r from-[#0f2744] via-[#16365c] to-[#0f2744] text-white border-b border-orange-500/30"
        } ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isAlertRed ? (
            <Flame className="w-4 h-4 text-amber-200 shrink-0 animate-bounce" />
          ) : (
            <Sparkles className="w-4 h-4 text-[#e0521c] shrink-0" />
          )}
          <span className="truncate">
            {isAlertRed ? (
              <strong className="text-amber-200 uppercase tracking-wide">
                Dernière ligne droite ! Moins de 5 jours restants
              </strong>
            ) : (
              <span>Session Nouveaux Bacheliers — Date d&apos;arrêt</span>
            )}
            {" : "}
            Dimanche 27 Décembre 2026
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 font-mono font-bold text-[11px] sm:text-xs">
          <span className="px-1.5 py-0.5 rounded bg-black/25">
            {String(timeLeft.days).padStart(2, "0")}j
          </span>
          <span>:</span>
          <span className="px-1.5 py-0.5 rounded bg-black/25">
            {String(timeLeft.hours).padStart(2, "0")}h
          </span>
          <span>:</span>
          <span className="px-1.5 py-0.5 rounded bg-black/25">
            {String(timeLeft.minutes).padStart(2, "0")}m
          </span>
          <span>:</span>
          <span className="px-1.5 py-0.5 rounded bg-black/25 text-amber-300">
            {String(timeLeft.seconds).padStart(2, "0")}s
          </span>
        </div>
      </aside>
    );
  }

  // -------------------------------------------------------------
  // VARIANT COMPACT
  // -------------------------------------------------------------
  if (variant === "compact") {
    return (
      <div
        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
          isAlertRed
            ? "bg-red-500/15 border-red-500 text-red-900 dark:text-red-200"
            : "bg-slate-50 dark:bg-[#151D27] border-slate-200 dark:border-[#263241] text-slate-800 dark:text-[#F5F7FA]"
        } ${className}`}
      >
        <div className="flex items-center gap-2">
          {isAlertRed ? (
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-[#e0521c] shrink-0" />
          )}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider">
              {isAlertRed ? "Fin imminente (≤ 5 jours)" : "Session Nouveaux Bacheliers"}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-[#AAB4C0]">
              Jusqu&apos;au 27 Décembre 2026
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 font-mono font-black text-xs">
          <span className={`px-2 py-1 rounded ${isAlertRed ? "bg-red-600 text-white" : "bg-[#0f2744] text-white"}`}>
            {String(timeLeft.days).padStart(2, "0")}j
          </span>
          <span>:</span>
          <span className={`px-2 py-1 rounded ${isAlertRed ? "bg-red-600 text-white" : "bg-[#0f2744] text-white"}`}>
            {String(timeLeft.hours).padStart(2, "0")}h
          </span>
          <span>:</span>
          <span className={`px-2 py-1 rounded ${isAlertRed ? "bg-red-600 text-white" : "bg-[#0f2744] text-white"}`}>
            {String(timeLeft.minutes).padStart(2, "0")}m
          </span>
          <span>:</span>
          <span className="px-2 py-1 rounded bg-[#e0521c] text-white">
            {String(timeLeft.seconds).padStart(2, "0")}s
          </span>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VARIANT FULL (CARTE PRINCIPALE AVEC COULEUR ROUGE 5J AVANT)
  // -------------------------------------------------------------
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white border transition-all duration-300 shadow-md ${
        isAlertRed
          ? "bg-gradient-to-br from-red-900 via-rose-900 to-red-950 border-red-500/80 shadow-red-900/30"
          : "bg-gradient-to-br from-[#0f2744] via-[#16365c] to-[#0f2744] border-[#e0521c]/40 shadow-slate-900/10"
      } ${className}`}
    >
      {/* Halo décoratif discret */}
      <div
        className={`absolute -right-10 -top-10 w-40 h-40 rounded-full blur-2xl pointer-events-none ${
          isAlertRed ? "bg-red-500/30" : "bg-[#e0521c]/15"
        }`}
      />
      <div
        className={`absolute -left-10 -bottom-10 w-40 h-40 rounded-full blur-2xl pointer-events-none ${
          isAlertRed ? "bg-amber-500/20" : "bg-blue-500/10"
        }`}
      />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
        {/* Intitulé & Période */}
        <div className="space-y-1.5 max-w-lg">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xs ${
                isAlertRed
                  ? "bg-red-600 text-white animate-pulse"
                  : "bg-[#e0521c] text-white"
              }`}
            >
              {isAlertRed ? (
                <>
                  <Flame className="w-3 h-3 text-amber-200" />
                  Alerte : Moins de 5 jours restants !
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3" />
                  Session Intensive Nouveaux Bacheliers
                </>
              )}
            </span>
            <span className="text-xs text-slate-300 font-medium hidden sm:inline">
              • Du 28 Nov. au 27 Déc. 2026
            </span>
          </div>

          <h3 className="font-serif text-lg sm:text-xl font-bold text-white tracking-tight">
            {phase === "before_start"
              ? "Démarrage imminent des cours intensifs"
              : isAlertRed
              ? "Dernière ligne droite — Fin de la session le 27 Décembre !"
              : "Date d'arrêt des cours : Dimanche 27 Décembre 2026"}
          </h3>

          <p className="text-xs text-slate-300 leading-relaxed">
            {phase === "before_start"
              ? "Vos cours démarrent. Tenez-vous prêts pour la session d'intégration académique !"
              : isAlertRed
              ? "Attention : la session des Nouveaux Bacheliers s'achève ce dimanche 27 décembre à 23h59. Profitez au maximum des dernières séances en direct !"
              : "Vos cours préparatoires se poursuivent jusqu'au dimanche 27 décembre 2026 inclus (date d'arrêt officielle). Restez assidus !"}
          </p>
        </div>

        {/* Blocs du Timer */}
        {phase !== "ended" ? (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-start md:self-auto">
            <div
              className={`flex flex-col items-center justify-center min-w-[56px] sm:min-w-[64px] py-2 px-2.5 rounded-xl backdrop-blur-md border shadow-inner ${
                isAlertRed
                  ? "bg-red-600/30 border-red-400/40"
                  : "bg-white/10 border-white/15"
              }`}
            >
              <span className="font-mono text-xl sm:text-2xl font-black text-white leading-none">
                {String(timeLeft.days).padStart(2, "0")}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-200 font-bold mt-1">
                Jours
              </span>
            </div>

            <span className={`text-xl font-black ${isAlertRed ? "text-amber-300" : "text-[#e0521c]"}`}>:</span>

            <div
              className={`flex flex-col items-center justify-center min-w-[56px] sm:min-w-[64px] py-2 px-2.5 rounded-xl backdrop-blur-md border shadow-inner ${
                isAlertRed
                  ? "bg-red-600/30 border-red-400/40"
                  : "bg-white/10 border-white/15"
              }`}
            >
              <span className="font-mono text-xl sm:text-2xl font-black text-white leading-none">
                {String(timeLeft.hours).padStart(2, "0")}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-200 font-bold mt-1">
                Heures
              </span>
            </div>

            <span className={`text-xl font-black ${isAlertRed ? "text-amber-300" : "text-[#e0521c]"}`}>:</span>

            <div
              className={`flex flex-col items-center justify-center min-w-[56px] sm:min-w-[64px] py-2 px-2.5 rounded-xl backdrop-blur-md border shadow-inner ${
                isAlertRed
                  ? "bg-red-600/30 border-red-400/40"
                  : "bg-white/10 border-white/15"
              }`}
            >
              <span className="font-mono text-xl sm:text-2xl font-black text-white leading-none">
                {String(timeLeft.minutes).padStart(2, "0")}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-200 font-bold mt-1">
                Min
              </span>
            </div>

            <span className={`text-xl font-black ${isAlertRed ? "text-amber-300" : "text-[#e0521c]"}`}>:</span>

            <div
              className={`flex flex-col items-center justify-center min-w-[56px] sm:min-w-[64px] py-2 px-2.5 rounded-xl backdrop-blur-md border shadow-inner ${
                isAlertRed
                  ? "bg-amber-400/30 border-amber-300/50"
                  : "bg-[#e0521c]/25 border-[#e0521c]/40"
              }`}
            >
              <span
                className={`font-mono text-xl sm:text-2xl font-black leading-none ${
                  isAlertRed ? "text-amber-200" : "text-[#e0521c]"
                }`}
              >
                {String(timeLeft.seconds).padStart(2, "0")}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-200 font-bold mt-1">
                Sec
              </span>
            </div>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Session complétée avec succès</span>
          </div>
        )}
      </div>
    </div>
  );
}
