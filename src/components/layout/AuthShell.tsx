"use client";

import React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ConcentricCircles } from "@/components/ui/ConcentricCircles";

export interface AuthSidebarStep {
  number: number;
  title: string;
  desc?: string;
}

interface AuthShellProps {
  title: React.ReactNode;
  subtitle?: string;
  /** Optionnel : barre de progression (ex. 4 segments pour l'inscription mobile) */
  headerExtra?: React.ReactNode;
  /** Optionnel : étapes verticales affichées dans le panneau gauche sur PC */
  sidebarSteps?: AuthSidebarStep[];
  activeStep?: number;
  /** Largeur max de la carte sur tablette/PC */
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  headerExtra,
  sidebarSteps,
  activeStep,
  maxWidthClass = "sm:max-w-[460px]",
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[minmax(380px,44%)_1fr] bg-[#0e2643] dark:bg-[#071222] lg:bg-[#f5f7fa] lg:dark:bg-[#0B0F14] text-[#0d1b2f] dark:text-[#F5F7FA] relative overflow-x-hidden transition-colors">
      {/* Motif cercles concentriques sur mobile/tablette */}
      <ConcentricCircles className="lg:hidden absolute -top-6 -right-8 w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] opacity-95" />

      {/* ================================================================ */}
      {/* PANNEAU GAUCHE PC — Fond marine, cercles, titre et étapes         */}
      {/* ================================================================ */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0e2643] dark:bg-[#071222] text-white px-10 py-8 relative overflow-hidden">
        <ConcentricCircles
          variant="center"
          className="absolute -bottom-36 -right-36 w-[520px] h-[520px] opacity-95"
        />

        <div className="relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-lg"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden bg-white ring-1 ring-white/25 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-has.jpg?v=3"
                alt="Logo HAS"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-serif text-[20px] font-bold text-white leading-none tracking-tight">
              HAS
            </span>
          </Link>
        </div>

        <div className="relative z-10 my-auto py-6 max-w-md space-y-5">
          <div className="space-y-2.5">
            <h1 className="font-serif text-[44px] xl:text-[52px] font-bold text-white leading-[1.06] tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm xl:text-[15px] text-[#e6ebf2]/80 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {sidebarSteps && sidebarSteps.length > 0 && (
            <ol className="space-y-4 pt-2" aria-label="Étapes de l'inscription">
              {sidebarSteps.map((step) => {
                const isDone = typeof activeStep === "number" && step.number < activeStep;
                const isCurrent = typeof activeStep === "number" && step.number === activeStep;
                return (
                  <li key={step.number} className="flex items-start gap-3.5">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-colors ${
                        isCurrent
                          ? "bg-[#d84a14] text-white shadow-[0_0_0_4px_rgba(224,81,27,0.22)]"
                          : isDone
                            ? "bg-emerald-500 text-white"
                            : "bg-white/10 text-white/65 border border-white/15"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" strokeWidth={2.4} /> : step.number}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          isCurrent
                            ? "text-white"
                            : isDone
                              ? "text-[#e6ebf2]"
                              : "text-white/55"
                        }`}
                      >
                        {step.title}
                      </p>
                      {step.desc && (
                        <p
                          className={`text-xs mt-0.5 ${
                            isCurrent ? "text-[#e6ebf2]/80" : "text-white/45"
                          }`}
                        >
                          {step.desc}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <p className="relative z-10 text-xs font-medium text-[#e6ebf2]/55">
          Halil Académie Scientifique
        </p>
      </aside>

      {/* ================================================================ */}
      {/* EN-TÊTE MOBILE / TABLETTE (< 1024px)                              */}
      {/* ================================================================ */}
      <header className="lg:hidden relative z-10 w-full">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-lg"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white ring-1 ring-white/25 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-has.jpg?v=3"
                alt="Logo HAS"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-serif text-lg font-bold text-white leading-none">
              HAS
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle
              minimal
              className="!text-white hover:!bg-white/10 [&_svg]:!text-white"
            />
            <Link
              href="/"
              className="min-h-[44px] px-3 inline-flex items-center text-sm font-medium text-[#e6ebf2]/90 hover:text-white transition-colors rounded-[12px] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
            >
              Accueil
            </Link>
          </div>
        </div>
      </header>

      {/* ================================================================ */}
      {/* COLONNE DROITE (Carte centrée PC / Feuille mobile)                */}
      {/* ================================================================ */}
      <main className="relative z-10 flex-1 flex flex-col sm:items-center sm:justify-center sm:px-6 sm:pb-12 lg:px-8 lg:py-5 lg:justify-between">
        {/* Barre supérieure discrète sur PC */}
        <div className="hidden lg:flex w-full items-center justify-end gap-2">
          <ThemeToggle minimal />
          <Link
            href="/"
            className="min-h-[40px] px-3 inline-flex items-center text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-white transition-colors rounded-[12px] hover:bg-[#eef2f7] dark:hover:bg-[#151D27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
          >
            Accueil
          </Link>
        </div>

        <div className={`w-full ${maxWidthClass} mx-auto flex-1 sm:flex-initial lg:my-auto flex flex-col`}>
          {/* Bandeau titre mobile/tablette uniquement */}
          <div className="lg:hidden px-6 pt-5 pb-7 sm:px-2 sm:pt-4 sm:pb-6">
            <h1 className="font-serif text-[32px] sm:text-[38px] font-bold text-white leading-[1.1] tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2.5 text-sm sm:text-[15px] text-[#e6ebf2]/80 leading-relaxed">
                {subtitle}
              </p>
            )}
            {headerExtra && <div className="mt-5">{headerExtra}</div>}
          </div>

          {/* Feuille claire arrondie en haut sur mobile, carte centrée sur tablette/PC */}
          <div className="flex-1 sm:flex-initial bg-white dark:bg-[#111821] rounded-t-[28px] sm:rounded-[24px] sm:border sm:border-white/15 lg:border-[#e6ebf2] dark:border-[#263241] shadow-[0_8px_32px_rgba(7,22,42,0.22)] lg:shadow-[0_12px_36px_rgba(13,27,47,0.06)] px-6 pt-7 pb-9 sm:p-8 lg:p-7 flex flex-col justify-between transition-colors">
            {children}
          </div>
        </div>

        <div className="hidden lg:block h-2" aria-hidden="true" />
      </main>
    </div>
  );
}
