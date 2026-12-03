"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface LanguageToggleProps {
  className?: string;
  variant?: "pill" | "icon" | "dropdown";
  minimal?: boolean;
}

export function LanguageToggle({
  className = "",
  minimal = false,
}: LanguageToggleProps) {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-[12px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] active:scale-95 ${
        minimal
          ? "bg-transparent hover:bg-[#eef2f7] dark:hover:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0]"
          : "border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7]/80 dark:bg-[#151D27] hover:bg-[#e6ebf2] dark:hover:bg-[#1b2533] text-[#0d1b2f] dark:text-[#F5F7FA]"
      } ${className}`}
      title={language === "fr" ? "Passer en anglais (English)" : "Switch to French (Français)"}
      aria-label="Changer de langue / Change language"
    >
      <Globe className="w-4 h-4 text-[#c2410c] dark:text-[#e0511b] shrink-0" strokeWidth={1.8} />
      <span className="flex items-center gap-1 text-xs tracking-wide uppercase">
        <span className={language === "fr" ? "text-[#c2410c] dark:text-[#e0511b] font-bold" : "text-[#5a6a80] dark:text-[#687585] font-medium"}>
          FR
        </span>
        <span className="text-[#5a6a80]/50 dark:text-slate-600">/</span>
        <span className={language === "en" ? "text-[#c2410c] dark:text-[#e0511b] font-bold" : "text-[#5a6a80] dark:text-[#687585] font-medium"}>
          EN
        </span>
      </span>
    </button>
  );
}
