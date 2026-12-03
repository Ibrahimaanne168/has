"use client";

import React from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ConcentricCircles } from "@/components/ui/ConcentricCircles";

interface AuthShellProps {
  title: React.ReactNode;
  subtitle?: string;
  /** Optionnel : barre de progression (ex. 4 segments pour l'inscription) */
  headerExtra?: React.ReactNode;
  /** Largeur max de la carte sur tablette/PC */
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  headerExtra,
  maxWidthClass = "sm:max-w-[460px]",
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#0e2643] dark:bg-[#071222] text-[#0d1b2f] dark:text-[#F5F7FA] relative overflow-x-hidden transition-colors">
      {/* Motif cercles concentriques en haut à droite du fond marine */}
      <ConcentricCircles className="absolute -top-6 -right-8 w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] opacity-95" />

      {/* En-tête marine sobre (fidèle à Page 14) */}
      <header className="relative z-10 w-full">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-lg"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white ring-1 ring-white/25 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-has.jpg"
                alt="Logo HAS"
                className="w-full h-full object-cover"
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

      {/* En-tête titre + feuille claire arrondie */}
      <main className="relative z-10 flex-1 flex flex-col sm:items-center sm:justify-center sm:px-6 sm:pb-12">
        <div className={`w-full ${maxWidthClass} mx-auto flex-1 sm:flex-initial flex flex-col`}>
          {/* Bandeau titre marine */}
          <div className="px-6 pt-5 pb-7 sm:px-2 sm:pt-4 sm:pb-6">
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
          <div className="flex-1 sm:flex-initial bg-white dark:bg-[#111821] rounded-t-[28px] sm:rounded-[24px] sm:border sm:border-white/15 dark:border-[#263241] shadow-[0_8px_32px_rgba(7,22,42,0.22)] px-6 pt-7 pb-9 sm:p-8 flex flex-col justify-between transition-colors">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
