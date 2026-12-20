"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#0e2643] dark:bg-[#070b10] border-t border-white/10 dark:border-[#263241] transition-colors">
      <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#e6ebf2]/75">
          {/* Logo + Nom */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-white shrink-0 ring-1 ring-white/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-has.jpg?v=3"
                alt="Logo HAS"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-serif font-bold text-white text-base">
              Halil Académie Scientifique
            </span>
          </div>

          {/* Liens */}
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6 text-[13px] font-medium text-[#e6ebf2]/85">
            <Link
              href="/marketplace"
              className="py-1.5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-md"
            >
              {t("nav_marketplace")}
            </Link>
            <Link
              href="/directeur"
              className="py-1.5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-md"
            >
              {t("nav_directeur")}
            </Link>
            <Link
              href="/#contact"
              className="py-1.5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-md"
            >
              {t("footer_contact")}
            </Link>
            <Link
              href="/connexion"
              className="py-1.5 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff] rounded-md"
            >
              {t("footer_ent")}
            </Link>
          </div>

          {/* Copyright unique */}
          <p className="text-xs text-[#e6ebf2]/55 text-center sm:text-right">
            © {new Date().getFullYear()} {t("footer_rights")}.
          </p>
        </div>
      </div>
    </footer>
  );
}
