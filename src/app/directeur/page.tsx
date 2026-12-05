"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { directorBioData, GalleryPhoto } from "@/lib/data/directeur-data";

export default function DirecteurPage() {
  const { language } = useLanguage();
  const content = directorBioData[language];
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  const universityItems = content.leadershipItems.filter((item) => item.scope === "university");
  const civicItems = content.leadershipItems.filter((item) => item.scope === "civic");

  const activePhoto: GalleryPhoto | null =
    selectedPhotoIndex !== null ? content.galleryPhotos[selectedPhotoIndex] ?? null : null;

  useEffect(() => {
    if (selectedPhotoIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedPhotoIndex(null);
      } else if (e.key === "ArrowRight") {
        setSelectedPhotoIndex((prev) =>
          prev === null ? null : (prev + 1) % content.galleryPhotos.length
        );
      } else if (e.key === "ArrowLeft") {
        setSelectedPhotoIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + content.galleryPhotos.length) % content.galleryPhotos.length
        );
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedPhotoIndex, content.galleryPhotos.length]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14] text-[#0d1b2f] dark:text-[#F5F7FA] transition-colors">
      <Navbar />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* 1. HERO SOBRE — Marine avec cercles concentriques HAS            */}
        {/* ================================================================ */}
        <section className="bg-[#0e2643] text-white py-10 sm:py-14 lg:py-14 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none select-none absolute inset-0 overflow-hidden"
          >
            <span className="absolute right-[-60px] top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full border border-white/[0.08]" />
            <span className="absolute right-[-150px] top-1/2 -translate-y-1/2 w-[590px] h-[590px] rounded-full border border-[#e0511b]/35" />
          </div>

          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
            <div className="flex items-center gap-2 text-xs lg:text-[13px] text-[#e6ebf2]/65 mb-5">
              <Link href="/" className="hover:text-white transition-colors">
                {content.homeLabel}
              </Link>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="text-white font-medium">{content.breadcrumb}</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_300px] items-center gap-8 lg:gap-12">
              <div className="space-y-4">
                <h1 className="animate-fade-up font-serif text-[30px] sm:text-[42px] lg:text-[48px] font-bold text-white tracking-tight leading-[1.08]">
                  {content.title}
                </h1>
                <p className="font-serif text-base sm:text-xl text-[#e0511b] font-semibold">
                  {content.subtitle}
                </p>

                <div className="space-y-3 text-[#e6ebf2]/85 text-sm sm:text-base lg:text-[15px] leading-relaxed max-w-2xl pt-1">
                  <p>{content.introP1}</p>
                  <p>{content.introP2}</p>
                </div>

                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <Link href="#parcours-academique">
                    <Button
                      variant="accent"
                      size="md"
                      rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
                    >
                      {content.ctaAcademic}
                    </Button>
                  </Link>
                  <Link href="/inscription">
                    <Button variant="outline-dark" size="md">
                      {content.ctaJoinHas}
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="max-w-[260px] sm:max-w-[290px] lg:max-w-[300px] w-full mx-auto lg:mx-0">
                <button
                  type="button"
                  onClick={() => setSelectedPhotoIndex(2)}
                  className="block w-full rounded-[20px] overflow-hidden ring-2 ring-[#e0511b]/60 bg-[#16355c] shadow-[0_20px_50px_rgba(5,13,31,0.45)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/directeur-portrait-officiel.jpg"
                      alt="Papa Ibrahima Samb — Mister Hãlil"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. PROFIL ACADÉMIQUE                                             */}
        {/* ================================================================ */}
        <section
          id="parcours-academique"
          className="py-14 sm:py-18 bg-[#f5f7fa] dark:bg-[#0B0F14] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
        >
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-2xl mb-8">
              <h2 className="font-serif text-[26px] sm:text-[34px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {content.academicSectionTitle}
              </h2>
              <p className="mt-2.5 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base lg:text-[15px] leading-relaxed">
                {content.academicSectionDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 lg:gap-8 items-center">
              <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-6 sm:p-7 shadow-[0_2px_10px_rgba(13,27,47,0.04)] space-y-5">
                <div className="space-y-4 divide-y divide-[#e6ebf2] dark:divide-[#263241]">
                  {content.academicDetails.map((detail, idx) => (
                    <div key={detail.label} className={idx > 0 ? "pt-4" : ""}>
                      <p className="text-xs font-semibold text-[#c2410c] dark:text-[#f27237]">
                        {detail.label}
                      </p>
                      <p className="mt-1 text-sm sm:text-[15px] font-medium text-[#0d1b2f] dark:text-[#F5F7FA] leading-relaxed">
                        {detail.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <p className="text-xs font-semibold text-[#5a6a80] dark:text-[#AAB4C0] mb-2.5">
                    {content.interestsTitle}
                  </p>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#0e2643] dark:text-[#F5F7FA] leading-relaxed">
                    {content.interests.join(" · ")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPhotoIndex(1)}
                className="block w-full rounded-[18px] overflow-hidden border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] shadow-[0_2px_10px_rgba(13,27,47,0.04)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-conference-orange.jpg"
                    alt={content.galleryPhotos[1].alt}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. ENGAGEMENT & LEADERSHIP                                       */}
        {/* ================================================================ */}
        <section className="py-14 sm:py-18 bg-white dark:bg-[#0E131B] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors">
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-2xl mb-9">
              <h2 className="font-serif text-[26px] sm:text-[34px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {content.engagementSectionTitle}
              </h2>
              <p className="mt-2.5 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base lg:text-[15px] leading-relaxed">
                {content.engagementSectionDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[0.78fr_1.22fr] gap-6 lg:gap-8 items-start mb-10">
              <button
                type="button"
                onClick={() => setSelectedPhotoIndex(0)}
                className="block w-full rounded-[18px] overflow-hidden border border-[#e6ebf2] dark:border-[#263241] bg-[#f5f7fa] dark:bg-[#111821] shadow-[0_2px_10px_rgba(13,27,47,0.04)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                <div className="aspect-[3/4] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-discours-pupitre.jpg"
                    alt={content.galleryPhotos[0].alt}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </button>

              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-4">
                    {content.universityTabLabel}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {universityItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[16px] p-5 space-y-1.5"
                      >
                        <h4 className="font-serif text-base sm:text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                          {item.role}
                        </h4>
                        <p className="text-xs font-semibold text-[#c2410c] dark:text-[#f27237]">
                          {item.organization}
                          {item.period ? ` · ${item.period}` : ""}
                        </p>
                        <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed pt-1">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-4">
                    {content.civicTabLabel}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {civicItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[16px] p-5 space-y-1.5"
                      >
                        <h4 className="font-serif text-base sm:text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                          {item.role}
                        </h4>
                        <p className="text-xs font-semibold text-[#c2410c] dark:text-[#f27237]">
                          {item.organization}
                        </p>
                        <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed pt-1">
                          {item.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 4. CITATION & GALERIE                                            */}
        {/* ================================================================ */}
        <section
          id="galerie"
          className="py-14 sm:py-18 bg-[#0e2643] dark:bg-[#09121e] text-white transition-colors"
        >
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10 space-y-10">
            <div className="lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-10 space-y-6 lg:space-y-0">
              <div className="space-y-3">
                <blockquote className="font-serif text-[21px] sm:text-[27px] lg:text-[30px] font-bold text-white leading-snug">
                  {content.quoteText}
                </blockquote>
                <p className="text-sm font-semibold text-[#f27237]">
                  — {content.quoteAuthor}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPhotoIndex(3)}
                className="block w-full max-w-[340px] mx-auto lg:ml-auto rounded-[18px] overflow-hidden ring-1 ring-white/20 bg-[#16355c] shadow-[0_14px_40px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
              >
                <div className="aspect-[4/5] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-citation-leader.jpg"
                    alt={content.galleryPhotos[3].alt}
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>
            </div>

            <div className="pt-8 border-t border-white/10">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {content.galleryPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setSelectedPhotoIndex(idx)}
                    className="block rounded-[14px] overflow-hidden border border-white/15 hover:border-[#e0511b] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 5. LIENS RAPIDES HAS                                             */}
        {/* ================================================================ */}
        <section className="py-12 sm:py-14 bg-white dark:bg-[#0B0F14] transition-colors">
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
              <div className="max-w-xl space-y-1.5">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                  {content.closingTitle}
                </h2>
                <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                  {content.closingDesc}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link href="/marketplace">
                  <Button
                    variant="accent"
                    size="md"
                    leftIcon={<ShoppingBag className="w-4 h-4" strokeWidth={1.8} />}
                  >
                    {content.closingMarketplaceBtn}
                  </Button>
                </Link>
                <Link href="/#contact">
                  <Button variant="outline" size="md">
                    {content.closingContactBtn}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Aperçu photo au clic */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#050d1f]/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedPhotoIndex(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.alt}
        >
          <div className="relative max-w-2xl w-full bg-[#111821] border border-white/15 rounded-[18px] overflow-hidden shadow-2xl animate-scale-in">
            <button
              type="button"
              onClick={() => setSelectedPhotoIndex(null)}
              aria-label={language === "en" ? "Close image preview" : "Fermer l'aperçu"}
              className="absolute right-3 top-3 z-10 w-10 h-10 rounded-full bg-[#09192e]/85 hover:bg-[#09192e] text-white flex items-center justify-center border border-white/20 cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.8} />
            </button>

            <div className="relative bg-[#09192e] flex items-center justify-center max-h-[80dvh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                className="max-h-[80dvh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() =>
                  setSelectedPhotoIndex((prev) =>
                    prev === null
                      ? null
                      : (prev - 1 + content.galleryPhotos.length) % content.galleryPhotos.length
                  )
                }
                aria-label={language === "en" ? "Previous photo" : "Photo précédente"}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#09192e]/80 hover:bg-[#09192e] text-white flex items-center justify-center border border-white/20 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedPhotoIndex((prev) =>
                    prev === null ? null : (prev + 1) % content.galleryPhotos.length
                  )
                }
                aria-label={language === "en" ? "Next photo" : "Photo suivante"}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#09192e]/80 hover:bg-[#09192e] text-white flex items-center justify-center border border-white/20 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
