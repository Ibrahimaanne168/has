"use client";

import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/useTheme";

export function ThemeToggle({
  className = "",
  showLabel = false,
  minimal = false,
}: {
  className?: string;
  showLabel?: boolean;
  minimal?: boolean;
}) {
  const { theme, toggleTheme, mounted } = useTheme();

  const isDark = mounted ? theme === "dark" : false; // Mode blanc par défaut durant SSR

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
      aria-label="Basculer le thème clair / sombre"
      className={`inline-flex items-center justify-center gap-2 min-w-[44px] min-h-[44px] p-2 rounded-[12px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] active:scale-95 cursor-pointer ${
        minimal
          ? "bg-transparent text-[#0d1b2f] hover:bg-[#eef2f7] dark:text-[#F5F7FA] dark:hover:bg-[#151D27]"
          : "border text-[#5a6a80] hover:text-[#0d1b2f] bg-white hover:bg-[#f5f7fa] border-[#e6ebf2] dark:bg-[#111821] dark:hover:bg-[#151D27] dark:text-[#AAB4C0] dark:hover:text-[#F5F7FA] dark:border-[#263241]"
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-[18px] h-[18px] text-amber-400 shrink-0 transition-transform" strokeWidth={1.8} />
      ) : (
        <Moon className="w-[18px] h-[18px] text-[#0e2643] dark:text-[#F5F7FA] shrink-0 transition-transform" strokeWidth={1.8} />
      )}
      {showLabel && (
        <span className="text-xs font-semibold select-none">
          {isDark ? "Mode clair" : "Mode sombre"}
        </span>
      )}
    </button>
  );
}
