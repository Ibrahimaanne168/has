"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { UserPlus, LogIn, Menu, X, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { useLanguage } from "@/context/LanguageContext";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { t, language } = useLanguage();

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
        className={`sticky top-0 z-40 bg-white/95 dark:bg-[#111821]/95 backdrop-blur-md transition-all duration-200 ${
          scrolled
            ? "shadow-[0_1px_2px_rgba(13,27,47,0.06)] border-b border-[#e6ebf2] dark:border-[#263241]"
            : "border-b border-[#e6ebf2]/80 dark:border-[#263241]/80"
        }`}
      >
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-2.5 min-w-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] rounded-lg"
              onClick={close}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden shrink-0 bg-white ring-1 ring-[#e6ebf2] dark:ring-[#263241]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-has.jpg"
                  alt="Logo HAS"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-serif text-base sm:text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight truncate">
                <span className="hidden sm:inline">Halil Académie Scientifique</span>
                <span className="sm:hidden tracking-tight">HAS</span>
              </span>
            </Link>

            {/* Nav desktop */}
            <nav className="hidden lg:flex items-center gap-6">
              <Link
                href="/#presentation"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] transition-colors py-2"
              >
                {t("nav_presentation")}
              </Link>
              <Link
                href="/#matieres"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] transition-colors py-2"
              >
                {t("nav_matieres")}
              </Link>
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c2410c] dark:text-[#f27237] hover:text-[#d84a14] transition-colors px-3 py-1.5 rounded-full bg-[#e0511b]/10 dark:bg-[#e0511b]/20"
              >
                <ShoppingBag className="w-4 h-4" strokeWidth={1.8} />
                <span>{t("nav_marketplace")}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#d84a14] text-white text-[10px] font-bold tracking-wide">
                  {t("nav_badge_pdf")}
                </span>
              </Link>
              <Link
                href="/#mot-directeur"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] transition-colors py-2"
              >
                {t("nav_directeur")}
              </Link>
              <Link
                href="/#contact"
                className="text-sm font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] transition-colors py-2"
              >
                {t("nav_contact")}
              </Link>
            </nav>

            {/* Actions desktop */}
            <div className="hidden lg:flex items-center gap-2">
              <LanguageToggle minimal />
              <ThemeToggle minimal />
              <Link href="/inscription">
                <Button variant="outline" size="sm" className="px-4 font-semibold">
                  {t("nav_inscription")}
                </Button>
              </Link>
              <Link href="/connexion">
                <Button variant="primary" size="sm" className="px-4 font-semibold">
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

      {/* Menu plein écran mobile et tablette (fidèle à la maquette) */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-x-0 top-14 sm:top-16 bottom-0 z-50 bg-white dark:bg-[#111821] flex flex-col justify-between px-6 pt-8 pb-8 overflow-y-auto transition-colors"
          role="dialog"
          aria-modal="true"
          aria-label="Menu principal"
        >
          <nav className="flex flex-col gap-5 max-w-md w-full mx-auto">
            <Link
              href="/#presentation"
              onClick={close}
              className="font-serif text-[26px] sm:text-[30px] font-bold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-1 min-h-[44px] flex items-center"
            >
              {t("nav_presentation")}
            </Link>
            <Link
              href="/#matieres"
              onClick={close}
              className="font-serif text-[26px] sm:text-[30px] font-bold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-1 min-h-[44px] flex items-center"
            >
              {t("nav_matieres")}
            </Link>
            <Link
              href="/marketplace"
              onClick={close}
              className="flex items-center justify-between gap-3 py-1 min-h-[44px] group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#d84a14] shrink-0" />
                <span className="font-serif text-[26px] sm:text-[30px] font-bold text-[#c2410c] dark:text-[#f27237] leading-tight">
                  {language === "en" ? "Marketplace and Booklets" : "Marketplace et Fascicules"}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#e0511b]/10 dark:bg-[#e0511b]/20 text-[#c2410c] dark:text-[#f27237] text-[11px] font-bold shrink-0">
                {t("nav_badge_pdf")}
              </span>
            </Link>
            <Link
              href="/#mot-directeur"
              onClick={close}
              className="font-serif text-[26px] sm:text-[30px] font-bold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-1 min-h-[44px] flex items-center"
            >
              {t("hero_cta_director")}
            </Link>
            <Link
              href="/#contact"
              onClick={close}
              className="font-serif text-[26px] sm:text-[30px] font-bold text-[#0e2643] dark:text-[#F5F7FA] hover:text-[#d84a14] transition-colors py-1 min-h-[44px] flex items-center"
            >
              {t("nav_contact")}
            </Link>
          </nav>

          <div className="pt-8 mt-8 border-t border-[#e6ebf2] dark:border-[#263241] flex flex-col gap-3 max-w-md w-full mx-auto">
            <Link href="/inscription" onClick={close} className="block w-full">
              <Button
                variant="outline"
                size="lg"
                className="w-full justify-center min-h-[48px] border-[#0e2643]/25 text-[#0e2643] dark:border-[#263241] dark:text-[#F5F7FA]"
                leftIcon={<UserPlus className="w-4 h-4" strokeWidth={1.8} />}
              >
                {t("nav_inscription")}
              </Button>
            </Link>
            <Link href="/connexion" onClick={close} className="block w-full">
              <Button
                variant="primary"
                size="lg"
                className="w-full justify-center min-h-[48px]"
                leftIcon={<LogIn className="w-4 h-4" strokeWidth={1.8} />}
              >
                {language === "en" ? "Student Portal Login" : "Connexion à l'ENT"}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
