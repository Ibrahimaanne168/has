"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserPlus, LogIn, Menu, X, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { useLanguage } from "@/context/LanguageContext";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { t, language } = useLanguage();
  const isDirectorActive = pathname === "/directeur";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  const close = () => setMobileMenuOpen(false);

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-white/95 dark:bg-[#111821]/95 backdrop-blur-md transition-all duration-200 ${scrolled
            ? "shadow-[0_1px_2px_rgba(13,27,47,0.06)] border-b border-[#e6ebf2] dark:border-[#263241]"
            : "border-b border-[#e6ebf2]/80 dark:border-[#263241]/80"
          }`}
      >
        <div className="max-w-[1060px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between h-14 sm:h-16 lg:h-[66px]">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-2.5 min-w-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] rounded-lg"
              onClick={close}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 lg:w-9.5 lg:h-9.5 rounded-full overflow-hidden shrink-0 bg-white ring-1 ring-[#e6ebf2] dark:ring-[#263241]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-has.jpg"
                  alt="Logo HAS"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-serif text-base sm:text-lg lg:text-[20px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight truncate tracking-tight">
                <span className="hidden sm:inline lg:hidden">Halil Académie Scientifique</span>
                <span className="sm:hidden lg:inline">HAS</span>
              </span>
            </Link>

            {/* Nav desktop */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
              <Link
                href="/#presentation"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#eef2f7] dark:hover:bg-[#151D27] rounded-[12px] px-3 py-2 min-h-[44px] inline-flex items-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                {t("nav_presentation")}
              </Link>
              <Link
                href="/#matieres"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#eef2f7] dark:hover:bg-[#151D27] rounded-[12px] px-3 py-2 min-h-[44px] inline-flex items-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                {t("nav_matieres")}
              </Link>
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c2410c] dark:text-[#f27237] hover:bg-[#e0511b]/15 transition-colors px-3 py-2 min-h-[44px] rounded-[12px] bg-[#e0511b]/10 dark:bg-[#e0511b]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
                <span>{t("nav_marketplace")}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#d84a14] text-white text-[10px] font-bold tracking-wide">
                  {t("nav_badge_pdf")}
                </span>
              </Link>
              <Link
                href="/directeur"
                className={`text-sm rounded-[12px] px-3 py-2 min-h-[44px] inline-flex items-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${
                  isDirectorActive
                    ? "font-semibold text-[#0e2643] dark:text-[#F5F7FA] bg-[#eef2f7] dark:bg-[#151D27]"
                    : "font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#eef2f7] dark:hover:bg-[#151D27]"
                }`}
              >
                {t("nav_directeur")}
              </Link>
              <Link
                href="/#contact"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#eef2f7] dark:hover:bg-[#151D27] rounded-[12px] px-3 py-2 min-h-[44px] inline-flex items-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                {t("nav_contact")}
              </Link>
            </nav>

            {/* Actions desktop */}
            <div className="hidden lg:flex items-center gap-2.5">
              <LanguageToggle minimal />
              <ThemeToggle minimal />
              <Link href="/inscription">
                <Button variant="outline" size="md" className="px-4 font-semibold">
                  {t("nav_inscription")}
                </Button>
              </Link>
              <Link href="/connexion">
                <Button variant="primary" size="md" className="px-4 font-semibold">
                  {t("nav_connexion")}
                </Button>
              </Link>
            </div>

            {/* Mobile & Tablette actions (LanguageToggle + ThemeToggle + Burger) */}
            <div className="lg:hidden flex items-center gap-1">
              <LanguageToggle minimal />
              <ThemeToggle minimal />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[12px] text-[#0e2643] dark:text-[#F5F7FA] hover:bg-[#eef2f7] dark:hover:bg-[#151D27] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] cursor-pointer"
                aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" strokeWidth={1.8} />
                ) : (
                  <Menu className="w-5 h-5" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Menu mobile et tablette à demi-page avec écritures sobres */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 bg-[#081729]/45 backdrop-blur-[1px] flex flex-col justify-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu principal"
        >
          <div className="bg-white dark:bg-[#111821] border-b border-[#e6ebf2] dark:border-[#263241] rounded-b-[20px] max-h-[55dvh] overflow-y-auto px-5 py-4">
            <nav className="flex flex-col divide-y divide-[#f1f5f9] dark:divide-[#1e293b] max-w-md w-full mx-auto">
              <Link
                href="/#presentation"
                onClick={close}
                className="text-sm font-semibold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-2.5 min-h-[40px] flex items-center"
              >
                {t("nav_presentation")}
              </Link>
              <Link
                href="/#matieres"
                onClick={close}
                className="text-sm font-semibold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-2.5 min-h-[40px] flex items-center"
              >
                {t("nav_matieres")}
              </Link>
              <Link
                href="/marketplace"
                onClick={close}
                className="flex items-center justify-between gap-3 py-2.5 min-h-[40px]"
              >
                <span className="text-sm font-semibold text-[#c2410c] dark:text-[#f27237]">
                  {language === "en" ? "Marketplace and Booklets" : "Marketplace et Fascicules"}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#e0511b]/10 dark:bg-[#e0511b]/20 text-[#c2410c] dark:text-[#f27237] text-[10px] font-bold shrink-0">
                  {t("nav_badge_pdf")}
                </span>
              </Link>
              <Link
                href="/directeur"
                onClick={close}
                className={`text-sm font-semibold transition-colors py-2.5 min-h-[40px] flex items-center justify-between ${
                  isDirectorActive
                    ? "text-[#c2410c] dark:text-[#f27237]"
                    : "text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14]"
                }`}
              >
                <span>{language === "en" ? "Director Biography" : "Biographie du Directeur"}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] text-[10px] font-bold shrink-0">
                  Bio
                </span>
              </Link>
              <Link
                href="/#contact"
                onClick={close}
                className="text-sm font-semibold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-2.5 min-h-[40px] flex items-center"
              >
                {t("nav_contact")}
              </Link>
            </nav>

            <div className="pt-3 mt-2 border-t border-[#e6ebf2] dark:border-[#263241] grid grid-cols-2 gap-2.5 max-w-md w-full mx-auto">
              <Link href="/inscription" onClick={close} className="block w-full">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-center min-h-[42px] text-xs border-[#e6ebf2] text-[#0e2643] dark:border-[#263241] dark:text-[#F5F7FA]"
                  leftIcon={<UserPlus className="w-3.5 h-3.5" strokeWidth={1.8} />}
                >
                  {t("nav_inscription")}
                </Button>
              </Link>
              <Link href="/connexion" onClick={close} className="block w-full">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full justify-center min-h-[42px] text-xs"
                  leftIcon={<LogIn className="w-3.5 h-3.5" strokeWidth={1.8} />}
                >
                  {language === "en" ? "Portal Login" : "Connexion"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
