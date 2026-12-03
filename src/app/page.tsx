"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag, LogIn } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { ContactSection } from "@/components/home/ContactSection";
import { MatieresSection } from "@/components/home/MatieresSection";
import { MarketplaceSection } from "@/components/marketplace/MarketplaceSection";
import { useLanguage } from "@/context/LanguageContext";

export default function HomePage() {
  const { t, language } = useLanguage();

  const pillars = [
    {
      num: "01",
      title: t("pillar1_title"),
      desc: t("pillar1_desc"),
    },
    {
      num: "02",
      title: t("pillar3_title"),
      desc: t("pillar3_desc"),
    },
    {
      num: "03",
      title: t("pillar2_title"),
      desc: t("pillar2_desc"),
    },
    {
      num: "04",
      title: t("values_bold"),
      desc: t("values_text").replace(/^—\s*/, ""),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14] transition-colors">
      <Navbar />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* 1. HERO — Marine plein écran avec ∫ discret et 3 actions         */}
        {/* ================================================================ */}
        <section className="bg-[#0e2643] text-white min-h-[calc(100svh-3.5rem)] sm:min-h-[600px] lg:min-h-[660px] flex items-center py-14 sm:py-20 lg:py-24 relative overflow-hidden">
          {/* Symbole mathématique ∫ discret en arrière-plan */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-serif text-[260px] sm:text-[360px] lg:text-[420px] leading-none text-white/[0.04] absolute right-3 sm:right-12 lg:right-24 top-1/2 -translate-y-1/2"
          >
            ∫
          </span>

          <div className="max-w-[1120px] w-full mx-auto px-5 sm:px-8 relative z-10">
            <div className="max-w-2xl">
              <h1 className="animate-fade-up font-serif text-[34px] sm:text-[50px] lg:text-[56px] font-bold text-white tracking-tight leading-[1.08]">
                {t("hero_title_prefix")}{" "}
                <span className="block text-[#e0511b] mt-1">
                  {t("hero_title_highlight")}
                </span>
              </h1>

              <p className="animate-fade-up delay-75 mt-5 sm:mt-6 text-[#e6ebf2]/85 text-[15px] sm:text-lg leading-relaxed max-w-xl font-normal">
                {t("hero_desc")}
              </p>

              {/* Actions du Hero */}
              <div className="animate-fade-up delay-150 mt-8 sm:mt-10 grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <Link href="/#matieres" className="sm:w-auto">
                  <Button
                    variant="accent"
                    size="lg"
                    rightIcon={<ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.8} />}
                    className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[15px] min-h-[46px]"
                  >
                    <span className="sm:hidden">{language === "en" ? "Subjects" : "Nos matières"}</span>
                    <span className="hidden sm:inline">{t("hero_cta_matieres")}</span>
                  </Button>
                </Link>

                <Link href="/connexion" className="sm:w-auto sm:order-3">
                  <Button
                    variant="outline-dark"
                    size="lg"
                    leftIcon={<LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.8} />}
                    className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[15px] min-h-[46px]"
                  >
                    <span className="sm:hidden">{language === "en" ? "Portal Login" : "Connexion ENT"}</span>
                    <span className="hidden sm:inline">
                      {language === "en" ? "Student Portal Login" : "Se connecter à l'ENT"}
                    </span>
                  </Button>
                </Link>

                <Link href="/marketplace" className="sm:w-auto sm:order-2">
                  <Button
                    variant="outline-dark"
                    size="lg"
                    leftIcon={<ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e0511b] shrink-0" strokeWidth={1.8} />}
                    className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[15px] min-h-[46px]"
                  >
                    Marketplace
                  </Button>
                </Link>

                <Link href="/inscription" className="sm:w-auto sm:order-4">
                  <Button
                    variant="outline-dark"
                    size="lg"
                    className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[15px] min-h-[46px]"
                  >
                    {t("hero_cta_join")}
                  </Button>
                </Link>

                <Link
                  href="/#mot-directeur"
                  className="col-span-2 sm:w-auto sm:order-5 text-sm font-medium text-[#e6ebf2]/90 hover:text-white transition-colors underline underline-offset-4 px-2 min-h-[42px] flex items-center justify-center sm:justify-start"
                >
                  {t("hero_cta_director")}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. PÉDAGOGIE ACTIVE — Grille sobre numérotée 01 à 04            */}
        {/* ================================================================ */}
        <section
          id="presentation"
          className="py-16 sm:py-24 bg-[#f5f7fa] dark:bg-[#0B0F14] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
        >
          <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
            <div className="max-w-xl mb-10 sm:mb-14">
              <h2 className="font-serif text-[26px] sm:text-[36px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {t("approach_title")}
              </h2>
              <p className="mt-3 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base leading-relaxed">
                {t("approach_desc")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
              {pillars.map((pillar) => (
                <div key={pillar.num} className="flex items-start gap-4 sm:gap-5 transition-transform duration-200 hover:-translate-y-0.5">
                  <span className="font-serif text-xl sm:text-2xl font-bold text-[#c2410c] dark:text-[#e0511b] tabular-nums shrink-0 leading-snug pt-0.5">
                    {pillar.num}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0d1b2f] dark:text-[#F5F7FA] leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. MATIÈRES EN LIGNE (L1 et L2)                                  */}
        {/* ================================================================ */}
        <MatieresSection />

        {/* ================================================================ */}
        {/* 4. APERÇU MARKETPLACE — Fascicules et Corrigés                   */}
        {/* ================================================================ */}
        <MarketplaceSection />

        {/* ================================================================ */}
        {/* 5. MOT DU DIRECTEUR (Photo centrée et agrandie sur fond marine)  */}
        {/* ================================================================ */}
        <section
          id="mot-directeur"
          className="py-16 sm:py-24 bg-[#0e2643] dark:bg-[#09121e] text-white transition-colors"
        >
          <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <div className="flex flex-col items-center mb-8">
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden ring-2 ring-[#e0511b]/60 bg-[#16355c] shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-pape-ibrahima-samb.jpg"
                    alt="Pape Ibrahima Samb — Directeur de Halil Académie Scientifique"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <p className="font-serif text-xl sm:text-2xl font-bold text-white leading-tight mt-4">
                  {t("director_name")}
                </p>
                <p className="text-xs sm:text-sm text-[#e6ebf2]/75 mt-1">
                  {t("director_title")}
                </p>
              </div>

              <blockquote className="font-serif text-[22px] sm:text-[30px] font-bold text-white leading-snug mb-6">
                {t("director_quote")}
              </blockquote>

              <div className="space-y-4 text-[#e6ebf2]/85 text-sm sm:text-base leading-relaxed text-left sm:text-center">
                <p>{t("director_p1")}</p>
                <p>{t("director_p2")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6. CONTACT                                                       */}
        {/* ================================================================ */}
        <ContactSection />
      </main>

      <Footer />
    </div>
  );
}
