"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Sparkles, CheckCircle2, Flame, AlertTriangle } from "lucide-react";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

type Niveau = "GENERAL" | "NB" | "L1" | "L2";

interface SessionConfig {
  label: string;
  shortLabel: string;
  bannerText: string;
  color: "coral" | "blue" | "navy" | "slate";
  endDate: Date;
  startDate?: Date;
  description: string;
  endDateLabel: string;
}

function getMonthPeriod(): { monthLabel: string; endDate: Date; endDateLabel: string } {
  const now = new Date();
  const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const monthLabel = now.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "Africa/Dakar",
  });
  const endDateLabelRaw = endDate.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Dakar",
  });
  const endDateLabel = endDateLabelRaw.charAt(0).toUpperCase() + endDateLabelRaw.slice(1);
  return { monthLabel, endDate, endDateLabel };
}

function getSessionConfig(niveau: Niveau): SessionConfig {
  const { monthLabel, endDate, endDateLabel } = getMonthPeriod();

  // Timer général du mois (Espace Professeur & Administration)
  if (niveau === "GENERAL") {
    return {
      label: `Cycle Mensuel — ${monthLabel}`,
      shortLabel: "Mois académique",
      bannerText: `Cycle mensuel en cours (${monthLabel})`,
      color: "slate",
      endDate,
      description: `Suivi du calendrier mensuel de Halil Académie Scientifique pour ${monthLabel}.`,
      endDateLabel,
    };
  }

  // Session NB : jusqu'au Dimanche 27 Décembre 2026 à 23:59:59 GMT (heure de Dakar)
  if (niveau === "NB") {
    return {
      label: "Session Intensive Nouveaux Bacheliers",
      shortLabel: "Session NB",
      bannerText: "Session Nouveaux Bacheliers — Date d'arrêt le Dimanche 27 Décembre 2026",
      color: "coral",
      startDate: new Date(Date.UTC(2026, 10, 28, 20, 0, 0)),
      endDate: new Date(Date.UTC(2026, 11, 27, 23, 59, 59)),
      description: "Session préparatoire Nouveaux Bacheliers jusqu'au dimanche 27 décembre 2026 inclus (date d'arrêt des cours).",
      endDateLabel: "Dimanche 27 Décembre 2026",
    };
  }

  // Session L1 : spécifique Licence 1
  if (niveau === "L1") {
    return {
      label: "Programme Licence 1 (MPI • SML • MIASS)",
      shortLabel: "Licence 1 (L1)",
      bannerText: `Programme Licence 1 en cours (${monthLabel})`,
      color: "blue",
      endDate,
      description: "Vos cours et supports officiels de Licence 1 se poursuivent tout au long du mois. Restez réguliers !",
      endDateLabel,
    };
  }

  // Session L2 : spécifique Licence 2
  return {
    label: "Programme Licence 2 (MPI • SML • MIASS)",
    shortLabel: "Licence 2 (L2)",
    bannerText: `Programme Licence 2 en cours (${monthLabel})`,
    color: "navy",
    endDate,
    description: "Vos cours et évaluations de Licence 2 se poursuivent tout au long du mois. Continuez sur votre lancée !",
    endDateLabel,
  };
}

interface SessionTimerProps {
  niveau: Niveau;
  variant?: "full" | "compact" | "banner";
  className?: string;
}

export function SessionTimer({
  niveau,
  variant = "full",
  className = "",
}: SessionTimerProps) {
  const config = useMemo(() => getSessionConfig(niveau), [niveau]);
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [phase, setPhase] = useState<"before_start" | "in_session" | "ended">("in_session");
  const [isAlertRed, setIsAlertRed] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const { startDate, endDate } = config;

      if (startDate && now < startDate) {
        setPhase("before_start");
        const diff = startDate.getTime() - now.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds });
        setIsAlertRed(false);
      } else if (now <= endDate) {
        setPhase("in_session");
        const diff = endDate.getTime() - now.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds });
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
  }, [config]);

  if (!timeLeft) return null;

  const bgGradient =
    niveau === "NB"
      ? "from-[#0f2744] via-[#16365c] to-[#0f2744]"
      : niveau === "L1"
      ? "from-[#1a3c5e] via-[#1f4a75] to-[#1a3c5e]"
      : niveau === "L2"
      ? "from-[#0f2744] via-[#152e55] to-[#0f2744]"
      : "from-[#0f2744] via-[#1b314b] to-[#0f2744]";

  const accentColor =
    niveau === "NB" ? "#e0521c" : niveau === "L1" ? "#3b82f6" : niveau === "L2" ? "#6366f1" : "#94a3b8";

  const accentBorderClass =
    niveau === "NB"
      ? "border-[#e0521c]/40"
      : niveau === "L1"
      ? "border-blue-500/40"
      : niveau === "L2"
      ? "border-indigo-500/40"
      : "border-slate-500/40";

  const badgeClass =
    niveau === "NB"
      ? "bg-[#e0521c] text-white"
      : niveau === "L1"
      ? "bg-blue-600 text-white"
      : niveau === "L2"
      ? "bg-indigo-600 text-white"
      : "bg-slate-600 text-white";

  const sepClass =
    niveau === "NB"
      ? "text-[#e0521c]"
      : niveau === "L1"
      ? "text-blue-400"
      : niveau === "L2"
      ? "text-indigo-400"
      : "text-slate-300";

  const secBlockClass =
    niveau === "NB"
      ? "bg-[#e0521c]/25 border-[#e0521c]/40"
      : niveau === "L1"
      ? "bg-blue-500/25 border-blue-400/40"
      : niveau === "L2"
      ? "bg-indigo-500/25 border-indigo-400/40"
      : "bg-slate-500/25 border-slate-400/40";

  const secTextClass =
    niveau === "NB"
      ? "text-[#e0521c]"
      : niveau === "L1"
      ? "text-blue-300"
      : niveau === "L2"
      ? "text-indigo-300"
      : "text-slate-200";

  // ── VARIANT BANNER ──
  if (variant === "banner") {
    if (phase === "ended") return null;
    return (
      <aside
        aria-label={`Alerte session ${niveau}`}
        className={`w-full py-2 px-3 sm:px-4 text-xs font-semibold flex items-center justify-between gap-3 transition-colors ${
          isAlertRed
            ? "bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-md animate-pulse"
            : `bg-gradient-to-r ${bgGradient} text-white border-b border-orange-500/30`
        } ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isAlertRed ? (
            <Flame className="w-4 h-4 text-amber-200 shrink-0 animate-bounce" />
          ) : (
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
          )}
          <span className="truncate">
            {isAlertRed ? (
              <strong className="text-amber-200 uppercase tracking-wide">
                {niveau === "NB"
                  ? "Dernière ligne droite Session NB ! Moins de 5 jours"
                  : niveau === "L1"
                  ? "Fin du mois Licence 1 imminente ! Moins de 5 jours"
                  : niveau === "L2"
                  ? "Fin du mois Licence 2 imminente ! Moins de 5 jours"
                  : "Fin du mois académique — Moins de 5 jours restants"}
              </strong>
            ) : (
              <span>{config.bannerText}</span>
            )}
            {" — "}
            Fin le {config.endDateLabel}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0 font-mono font-bold text-[11px] sm:text-xs">
          <span className="px-1.5 py-0.5 rounded bg-black/25">{String(timeLeft.days).padStart(2, "0")}j</span>
          <span>:</span>
          <span className="px-1.5 py-0.5 rounded bg-black/25">{String(timeLeft.hours).padStart(2, "0")}h</span>
          <span>:</span>
          <span className="px-1.5 py-0.5 rounded bg-black/25">{String(timeLeft.minutes).padStart(2, "0")}m</span>
          <span>:</span>
          <span className="px-1.5 py-0.5 rounded bg-black/25 text-amber-300">{String(timeLeft.seconds).padStart(2, "0")}s</span>
        </div>
      </aside>
    );
  }

  // ── VARIANT COMPACT ──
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
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
          )}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider">
              {isAlertRed ? "Fin imminente (≤ 5 jours)" : config.shortLabel}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-[#AAB4C0]">
              Jusqu&apos;au {config.endDateLabel}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 font-mono font-black text-xs">
          {[
            { val: timeLeft.days, unit: "j" },
            { val: timeLeft.hours, unit: "h" },
            { val: timeLeft.minutes, unit: "m" },
          ].map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span>:</span>}
              <span className={`px-2 py-1 rounded ${isAlertRed ? "bg-red-600 text-white" : "bg-[#0f2744] text-white"}`}>
                {String(item.val).padStart(2, "0")}{item.unit}
              </span>
            </React.Fragment>
          ))}
          <span>:</span>
          <span className="px-2 py-1 rounded text-white" style={{ backgroundColor: accentColor }}>
            {String(timeLeft.seconds).padStart(2, "0")}s
          </span>
        </div>
      </div>
    );
  }

  // ── VARIANT FULL ──
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white border transition-all duration-300 shadow-md ${
        isAlertRed
          ? "bg-gradient-to-br from-red-900 via-rose-900 to-red-950 border-red-500/80 shadow-red-900/30"
          : `bg-gradient-to-br ${bgGradient} ${accentBorderClass} shadow-slate-900/10`
      } ${className}`}
    >
      {/* Halos décoratifs */}
      <div
        className="absolute -right-10 -top-10 w-40 h-40 rounded-full blur-2xl pointer-events-none"
        style={{ backgroundColor: isAlertRed ? "rgba(239,68,68,0.3)" : `${accentColor}22` }}
      />
      <div
        className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full blur-2xl pointer-events-none"
        style={{ backgroundColor: isAlertRed ? "rgba(245,158,11,0.2)" : "rgba(59,130,246,0.1)" }}
      />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
        {/* Texte */}
        <div className="space-y-1.5 max-w-lg">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xs ${
                isAlertRed ? "bg-red-600 text-white animate-pulse" : badgeClass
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
                  {config.label}
                </>
              )}
            </span>
            <span className="text-xs text-slate-300 font-medium hidden sm:inline">
              • Fin le {config.endDateLabel}
            </span>
          </div>

          <h3 className="font-serif text-lg sm:text-xl font-bold text-white tracking-tight">
            {phase === "before_start"
              ? "Démarrage imminent des cours"
              : isAlertRed
              ? `Dernière ligne droite — Fin de la session le ${config.endDateLabel} !`
              : "Session en cours — Compte à rebours"}
          </h3>

          <p className="text-xs text-slate-300 leading-relaxed">
            {phase === "before_start"
              ? "Vos cours démarrent prochainement. Préparez-vous !"
              : isAlertRed
              ? `Attention : la session s'achève bientôt. Profitez des dernières séances !`
              : config.description}
          </p>
        </div>

        {/* Blocs Timer */}
        {phase !== "ended" ? (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-start md:self-auto">
            {[
              { val: timeLeft.days, unit: "Jours" },
              { val: timeLeft.hours, unit: "Heures" },
              { val: timeLeft.minutes, unit: "Min" },
            ].map((item, i) => (
              <React.Fragment key={i}>
                <div
                  className={`flex flex-col items-center justify-center min-w-[56px] sm:min-w-[64px] py-2 px-2.5 rounded-xl backdrop-blur-md border shadow-inner ${
                    isAlertRed ? "bg-red-600/30 border-red-400/40" : "bg-white/10 border-white/15"
                  }`}
                >
                  <span className="font-mono text-xl sm:text-2xl font-black text-white leading-none">
                    {String(item.val).padStart(2, "0")}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-200 font-bold mt-1">
                    {item.unit}
                  </span>
                </div>
                {i < 2 && (
                  <span className={`text-xl font-black ${isAlertRed ? "text-amber-300" : sepClass}`}>:</span>
                )}
              </React.Fragment>
            ))}

            <span className={`text-xl font-black ${isAlertRed ? "text-amber-300" : sepClass}`}>:</span>

            <div
              className={`flex flex-col items-center justify-center min-w-[56px] sm:min-w-[64px] py-2 px-2.5 rounded-xl backdrop-blur-md border shadow-inner ${
                isAlertRed ? "bg-amber-400/30 border-amber-300/50" : secBlockClass
              }`}
            >
              <span className={`font-mono text-xl sm:text-2xl font-black leading-none ${isAlertRed ? "text-amber-200" : secTextClass}`}>
                {String(timeLeft.seconds).padStart(2, "0")}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-200 font-bold mt-1">Sec</span>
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
