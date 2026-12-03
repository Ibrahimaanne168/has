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
        className={`w-full py-2 px-3 sm:px-4 text-xs font-semibold flex items-center justify-between gap-3 transition-colors ${isAlertRed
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
        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${isAlertRed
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
  // VARIANT FULL (CARTE SOBRE & ÉPURÉE POUR LES PREMIÈRES PAGES)
  // -------------------------------------------------------------
  return (
    <div
      className={`rounded-[18px] p-4 sm:p-5 bg-white dark:bg-[#111821] border transition-colors ${isAlertRed
          ? "border-rose-300 dark:border-rose-800/60"
          : "border-[#e6ebf2] dark:border-[#263241]"
        } ${className}`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Intitulé & Période */}
        <div className="space-y-1.5 max-w-lg">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${isAlertRed
                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                  : "bg-[#fdf1eb] dark:bg-[#151D27] text-[#c2410c] dark:text-[#f69562]"
                }`}
            >
              {isAlertRed ? (
                <>
                  <Flame className="w-3 h-3" strokeWidth={1.8} />
                  Moins de 5 jours restants
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3" strokeWidth={1.8} />
                  Nouveaux Bacheliers
                </>
              )}
            </span>
            <span className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] font-medium">
              28 Nov. – 27 Déc. 2026
            </span>
          </div>

          <h3 className="font-serif text-[17px] sm:text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
            {phase === "before_start"
              ? "Démarrage imminent des cours"
              : "Date d'arrêt des cours : Dimanche 27 Décembre 2026"}
          </h3>
        </div>

        {/* Blocs du Timer */}
        {phase !== "ended" ? (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-start md:self-auto">
            {[
              { val: timeLeft.days, label: "Jours", accent: false },
              { val: timeLeft.hours, label: "Heures", accent: false },
              { val: timeLeft.minutes, label: "Min", accent: false },
              { val: timeLeft.seconds, label: "Sec", accent: true },
            ].map((item, idx) => (
              <React.Fragment key={item.label}>
                {idx > 0 && (
                  <span className="text-base font-bold text-[#8a98ab] dark:text-[#687585]">:</span>
                )}
                <div
                  className={`flex flex-col items-center justify-center min-w-[52px] sm:min-w-[58px] py-2 px-2 rounded-[12px] border ${item.accent
                      ? isAlertRed
                        ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50"
                        : "bg-[#fdf1eb] dark:bg-[#151D27] border-[#f5d5c6] dark:border-[#263241]"
                      : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241]"
                    }`}
                >
                  <span
                    className={`font-mono text-lg sm:text-xl font-bold leading-none ${item.accent
                        ? isAlertRed
                          ? "text-rose-700 dark:text-rose-300"
                          : "text-[#e0511b] dark:text-[#f69562]"
                        : "text-[#0e2643] dark:text-[#F5F7FA]"
                      }`}
                  >
                    {String(item.val).padStart(2, "0")}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-[#5a6a80] dark:text-[#AAB4C0] font-semibold mt-1">
                    {item.label}
                  </span>
                </div>
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0e2643] dark:text-[#F5F7FA] text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.8} />
            <span>Session terminée</span>
          </div>
        )}
      </div>
    </div>
  );
}
