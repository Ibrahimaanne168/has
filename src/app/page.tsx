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
        {/* 1. HERO — Marine plein écran avec logo dans cercles sur PC       */}
        {/* ================================================================ */}
        <section className="bg-[#0e2643] text-white min-h-[calc(100svh-3.5rem)] sm:min-h-[580px] lg:min-h-[560px] flex items-center py-14 sm:py-16 lg:py-16 relative overflow-hidden">
          {/* Symbole mathématique ∫ discret sur mobile/tablette */}
          <span
            aria-hidden="true"
            className="lg:hidden pointer-events-none select-none font-serif text-[260px] sm:text-[360px] leading-none text-white/[0.04] absolute right-3 sm:right-12 top-1/2 -translate-y-1/2"
          >
            ∫
          </span>

          {/* Cercles concentriques signature HAS centrés autour du visuel droit sur PC */}
          <div aria-hidden="true" className="hidden lg:block pointer-events-none select-none absolute inset-0 overflow-hidden">
            <span className="absolute right-[10px] top-1/2 -translate-y-1/2 w-[440px] h-[440px] rounded-full border border-white/[0.09]" />
            <span className="absolute right-[-80px] top-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full border border-[#e0511b]/35" />
            <span className="absolute right-[-180px] top-1/2 -translate-y-1/2 w-[820px] h-[820px] rounded-full border border-white/[0.07]" />
          </div>

          <div className="max-w-[1060px] w-full mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
            <div className="lg:grid lg:grid-cols-[1.18fr_auto] lg:items-center lg:gap-10">
              <div className="max-w-2xl">
                <h1 className="animate-fade-up font-serif text-[34px] sm:text-[50px] lg:text-[56px] xl:text-[62px] font-bold text-white tracking-tight leading-[1.06]">
                  {t("hero_title_prefix")}{" "}
                  <span className="block text-[#e0511b] mt-1">
                    {t("hero_title_highlight")}
                  </span>
                </h1>

                <p className="animate-fade-up delay-75 mt-5 sm:mt-6 text-[#e6ebf2]/85 text-[15px] sm:text-lg lg:text-[16px] leading-relaxed max-w-xl font-normal">
                  {t("hero_desc")}
                </p>

                {/* Actions du Hero */}
                <div className="animate-fade-up delay-150 mt-8 sm:mt-9 grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                  <Link href="/#matieres" className="sm:w-auto">
                    <Button
                      variant="accent"
                      size="lg"
                      rightIcon={<ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.8} />}
                      className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[14px] min-h-[46px]"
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
                      className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[14px] min-h-[46px]"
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
                      className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[14px] min-h-[46px]"
                    >
                      Marketplace
                    </Button>
                  </Link>

                  <Link href="/inscription" className="sm:w-auto sm:order-4">
                    <Button
                      variant="outline-dark"
                      size="lg"
                      className="w-full sm:w-auto justify-center px-3 sm:px-6 text-xs sm:text-[14px] min-h-[46px]"
                    >
                      {t("hero_cta_join")}
                    </Button>
                  </Link>

                  <Link
                    href="/#mot-directeur"
                    className="col-span-2 sm:w-auto sm:order-5 text-sm font-medium text-[#e6ebf2]/90 hover:text-white transition-colors underline underline-offset-4 px-2 min-h-[44px] flex items-center justify-center sm:justify-start"
                  >
                    {t("hero_cta_director")}
                  </Link>
                </div>
              </div>

              {/* Visuel logo dans le disque blanc sur PC */}
              <div className="hidden lg:flex items-center justify-center">
                <div className="relative w-[255px] xl:w-[290px] h-[255px] xl:h-[290px] rounded-full overflow-hidden bg-white ring-1 ring-white/25 shadow-[0_24px_60px_rgba(5,13,31,0.48)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo-has.jpg"
                    alt="Halil Académie Scientifique"
                    className="w-full h-full object-cover scale-[1.03]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. PÉDAGOGIE ACTIVE — 4 colonnes fluides sur PC                   */}
        {/* ================================================================ */}
        <section
          id="presentation"
          className="py-16 sm:py-20 bg-[#f5f7fa] dark:bg-[#0B0F14] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
        >
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-2xl mb-10 sm:mb-10">
              <h2 className="font-serif text-[26px] sm:text-[36px] lg:text-[36px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {t("approach_title")}
              </h2>
              <p className="mt-3 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base lg:text-[15px] leading-relaxed">
                {t("approach_desc")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-6 lg:gap-4">
              {pillars.map((pillar) => (
                <div
                  key={pillar.num}
                  className="flex items-start lg:flex-col gap-4 sm:gap-5 lg:gap-3.5 lg:bg-white lg:dark:bg-[#111821] lg:border lg:border-[#e6ebf2] lg:dark:border-[#263241] lg:rounded-[18px] lg:p-6 lg:shadow-[0_2px_10px_rgba(13,27,47,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:lg:border-[#cdd7e5] dark:hover:lg:border-[#38495d]"
                >
                  <span className="font-serif text-xl sm:text-2xl lg:text-[32px] font-bold text-[#c2410c] dark:text-[#e0511b] tabular-nums shrink-0 leading-none pt-0.5 lg:pt-0">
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
        {/* 5. MOT DU DIRECTEUR (2 colonnes sur PC, centré sur mobile)       */}
        {/* ================================================================ */}
        <section
          id="mot-directeur"
          className="py-16 sm:py-20 bg-[#0e2643] dark:bg-[#09121e] text-white transition-colors"
        >
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-3xl lg:max-w-none mx-auto text-center lg:text-left lg:grid lg:grid-cols-[210px_1fr] lg:items-start lg:gap-12">
              <div className="flex flex-col items-center lg:items-start mb-8 lg:mb-0">
                <div className="w-36 h-36 sm:w-44 sm:h-44 lg:w-[132px] lg:h-[132px] rounded-full overflow-hidden ring-2 ring-[#e0511b]/60 bg-[#16355c] shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-pape-ibrahima-samb.jpg"
                    alt="Pape Ibrahima Samb — Directeur de Halil Académie Scientifique"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <p className="font-serif text-xl sm:text-2xl lg:text-[19px] font-bold text-white leading-tight mt-4">
                  {t("director_name")}
                </p>
                <p className="text-xs sm:text-sm text-[#e6ebf2]/75 mt-1">
                  {t("director_title")}
                </p>
              </div>

              <div>
                <blockquote className="font-serif text-[22px] sm:text-[30px] lg:text-[29px] xl:text-[32px] font-bold text-white leading-snug lg:leading-[1.2] mb-5">
                  {t("director_quote")}
                </blockquote>

                <div className="space-y-4 text-[#e6ebf2]/85 text-sm sm:text-base lg:text-[15px] leading-relaxed text-left sm:text-center lg:text-left">
                  <p>{t("director_p1")}</p>
                  <p>{t("director_p2")}</p>
                </div>

                <div className="mt-7 flex justify-center lg:justify-start">
                  <Link href="/directeur">
                    <Button
                      variant="outline-dark"
                      size="md"
                      rightIcon={<ArrowRight className="w-4 h-4 text-[#e0511b]" strokeWidth={1.8} />}
                      className="px-5"
                    >
                      {t("director_bio_link")}
                    </Button>
                  </Link>
                </div>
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
