"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  MapPin,
  ShoppingBag,
  Sparkles,
  Users,
  X,
  ZoomIn,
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

  const universityIcons = [Award, Building2, GraduationCap, Sparkles];
  const civicIcons = [BookOpen, Compass, Users];

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14] text-[#0d1b2f] dark:text-[#F5F7FA] transition-colors">
      <Navbar />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* 1. HERO BIOGRAPHIE — Marine avec cercles concentriques HAS        */}
        {/* ================================================================ */}
        <section className="bg-[#0e2643] text-white py-12 sm:py-16 lg:py-16 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none select-none absolute inset-0 overflow-hidden"
          >
            <span className="absolute right-[-40px] top-1/2 -translate-y-1/2 w-[440px] h-[440px] rounded-full border border-white/[0.08]" />
            <span className="absolute right-[-130px] top-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full border border-[#e0511b]/35" />
            <span className="absolute right-[-230px] top-1/2 -translate-y-1/2 w-[820px] h-[820px] rounded-full border border-white/[0.06]" />
          </div>

          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
            {/* Fil d'Ariane */}
            <div className="flex items-center gap-2 text-xs lg:text-[13px] text-[#e6ebf2]/65 mb-6">
              <Link href="/" className="hover:text-white transition-colors">
                {content.homeLabel}
              </Link>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="text-white font-medium">{content.breadcrumb}</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_340px] items-center gap-9 lg:gap-12">
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#fcd9c3]">
                  <span className="w-2 h-2 rounded-full bg-[#e0511b]" />
                  <span>{content.badge}</span>
                </div>

                <div>
                  <h1 className="animate-fade-up font-serif text-[32px] sm:text-[46px] lg:text-[52px] font-bold text-white tracking-tight leading-[1.07]">
                    {content.title}
                  </h1>
                  <p className="mt-2 font-serif text-lg sm:text-2xl text-[#f27237] font-semibold">
                    {content.subtitle}
                  </p>
                </div>

                <div className="space-y-3.5 text-[#e6ebf2]/85 text-sm sm:text-base lg:text-[15px] leading-relaxed max-w-2xl">
                  <p>{content.introP1}</p>
                  <p>{content.introP2}</p>
                </div>

                {/* Métadonnées rapides */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-white/[0.08] border border-white/15 text-xs font-medium text-[#e6ebf2]">
                    <MapPin className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                    {content.originValue}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-white/[0.08] border border-white/15 text-xs font-medium text-[#e6ebf2]">
                    <GraduationCap className="w-3.5 h-3.5 text-[#8fc2ff]" strokeWidth={1.8} />
                    {content.universityValue}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-white/[0.08] border border-white/15 text-xs font-medium text-[#e6ebf2]">
                    <Sparkles className="w-3.5 h-3.5 text-[#f69562]" strokeWidth={1.8} />
                    {content.aliasValue}
                  </span>
                </div>

                {/* Actions */}
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link href="#parcours-academique">
                    <Button
                      variant="accent"
                      size="lg"
                      rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
                    >
                      {content.ctaAcademic}
                    </Button>
                  </Link>
                  <Link href="#galerie">
                    <Button variant="outline-dark" size="lg">
                      {content.ctaGallery}
                    </Button>
                  </Link>
                  <Link
                    href="/inscription"
                    className="text-sm font-medium text-[#e6ebf2]/90 hover:text-white underline underline-offset-4 px-2 py-2"
                  >
                    {content.ctaJoinHas}
                  </Link>
                </div>
              </div>

              {/* Portrait principal */}
              <div className="max-w-[320px] sm:max-w-[340px] w-full mx-auto lg:mx-0">
                <div className="relative rounded-[24px] overflow-hidden bg-[#16355c] ring-2 ring-[#e0511b]/65 shadow-[0_24px_60px_rgba(5,13,31,0.48)]">
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/directeur-portrait-officiel.jpg"
                      alt="Papa Ibrahima Samb — Mister Hãlil"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="px-4 py-3.5 bg-[#09192e]/95 border-t border-white/10">
                    <p className="font-serif text-base font-bold text-white leading-tight">
                      Papa Ibrahima Samb
                    </p>
                    <p className="text-xs text-[#e6ebf2]/75 mt-0.5">
                      Mister Hãlil · {content.badge}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. REPÈRES CLÉS (4 cartes)                                       */}
        {/* ================================================================ */}
        <section className="py-10 sm:py-12 bg-white dark:bg-[#0E131B] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors">
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {content.highlights.map((item) => (
                <div
                  key={item.label}
                  className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-5 shadow-[0_2px_10px_rgba(13,27,47,0.03)]"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#c2410c] dark:text-[#f27237]">
                    {item.label}
                  </p>
                  <p className="font-serif text-lg sm:text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA] mt-1.5 leading-snug">
                    {item.value}
                  </p>
                  <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0] mt-1 leading-relaxed">
                    {item.sub}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 3. PROFIL ACADÉMIQUE & CENTRES D'INTÉRÊT                         */}
        {/* ================================================================ */}
        <section
          id="parcours-academique"
          className="py-16 sm:py-20 bg-[#f5f7fa] dark:bg-[#0B0F14] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
        >
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-2xl mb-9">
              <h2 className="font-serif text-[26px] sm:text-[36px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {content.academicSectionTitle}
              </h2>
              <p className="mt-3 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base lg:text-[15px] leading-relaxed">
                {content.academicSectionDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 lg:gap-8 items-start">
              {/* Carte du cursus + centres d'intérêt */}
              <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[20px] p-6 sm:p-8 shadow-[0_2px_10px_rgba(13,27,47,0.04)] space-y-6">
                <div className="space-y-4 divide-y divide-[#e6ebf2] dark:divide-[#263241]">
                  {content.academicDetails.map((detail, idx) => (
                    <div key={detail.label} className={idx > 0 ? "pt-4" : ""}>
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#c2410c] dark:text-[#f27237]">
                        {detail.label}
                      </p>
                      <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] leading-relaxed">
                        {detail.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#5a6a80] dark:text-[#AAB4C0] mb-3">
                    {content.interestsTitle}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {content.interests.map((interest) => (
                      <span
                        key={interest}
                        className="px-3.5 py-1.5 rounded-full bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-xs sm:text-[13px] font-semibold text-[#0e2643] dark:text-[#F5F7FA]"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Photo conférence */}
              <button
                type="button"
                onClick={() => setSelectedPhotoIndex(1)}
                className="group text-left bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[20px] overflow-hidden shadow-[0_2px_10px_rgba(13,27,47,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cdd7e5] dark:hover:border-[#38495d] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#eef2f7] dark:bg-[#151D27]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-conference-orange.jpg"
                    alt={content.galleryPhotos[1].alt}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0e2643]/85 text-white text-[11px] font-semibold backdrop-blur-xs">
                    <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.8} />
                    {content.galleryPhotos[1].tag}
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                    {content.galleryPhotos[1].caption}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 4. ENGAGEMENT & LEADERSHIP (Universitaire + Citoyen)             */}
        {/* ================================================================ */}
        <section className="py-16 sm:py-20 bg-white dark:bg-[#0E131B] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors">
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-2xl mb-10">
              <h2 className="font-serif text-[26px] sm:text-[36px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {content.engagementSectionTitle}
              </h2>
              <p className="mt-3 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base lg:text-[15px] leading-relaxed">
                {content.engagementSectionDesc}
              </p>
            </div>

            {/* Volet 1 : Engagement universitaire + photo pupitre */}
            <div className="mb-12">
              <div className="flex items-center gap-2.5 mb-5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0e2643] dark:bg-[#6093cb]" />
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                  {content.universityTabLabel}
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-6 items-start">
                <button
                  type="button"
                  onClick={() => setSelectedPhotoIndex(0)}
                  className="group text-left bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[20px] overflow-hidden shadow-[0_2px_10px_rgba(13,27,47,0.04)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#eef2f7] dark:bg-[#151D27]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/directeur-discours-pupitre.jpg"
                      alt={content.galleryPhotos[0].alt}
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0e2643]/85 text-white text-[11px] font-semibold">
                      <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.8} />
                      {content.galleryPhotos[0].tag}
                    </span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                      {content.galleryPhotos[0].caption}
                    </p>
                  </div>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {universityItems.map((item, index) => {
                    const Icon = universityIcons[index % universityIcons.length];
                    return (
                      <div
                        key={item.id}
                        className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-5 sm:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cdd7e5] dark:hover:border-[#38495d] flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="w-10 h-10 rounded-[12px] bg-[#0e2643] text-white flex items-center justify-center shrink-0">
                              <Icon className="w-5 h-5" strokeWidth={1.8} />
                            </div>
                            {item.period && (
                              <span className="px-2.5 py-1 rounded-full bg-[#e0511b]/10 dark:bg-[#e0511b]/20 text-[#c2410c] dark:text-[#f27237] text-[11px] font-bold">
                                {item.period}
                              </span>
                            )}
                          </div>
                          <h4 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                            {item.role}
                          </h4>
                          <p className="text-xs font-semibold text-[#c2410c] dark:text-[#f27237] mt-1">
                            {item.organization}
                          </p>
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Volet 2 : Au-delà du cadre universitaire */}
            <div>
              <div className="flex items-center gap-2.5 mb-5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e0511b]" />
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                  {content.civicTabLabel}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                {civicItems.map((item, index) => {
                  const Icon = civicIcons[index % civicIcons.length];
                  return (
                    <div
                      key={item.id}
                      className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-5 sm:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cdd7e5] dark:hover:border-[#38495d] space-y-3"
                    >
                      <div className="w-10 h-10 rounded-[12px] bg-[#d84a14] text-white flex items-center justify-center">
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </div>
                      <div>
                        <h4 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                          {item.role}
                        </h4>
                        <p className="text-xs font-semibold text-[#c2410c] dark:text-[#f27237] mt-1">
                          {item.organization}
                        </p>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 5. VISION & CITATION + GALERIE PHOTO                             */}
        {/* ================================================================ */}
        <section
          id="galerie"
          className="py-16 sm:py-20 bg-[#0e2643] dark:bg-[#09121e] text-white transition-colors"
        >
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10 space-y-14">
            {/* Citation mise en valeur */}
            <div className="lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-10 space-y-8 lg:space-y-0">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#fcd9c3]">
                  {content.quoteKicker}
                </span>
                <blockquote className="font-serif text-[22px] sm:text-[28px] lg:text-[31px] font-bold text-white leading-snug">
                  {content.quoteText}
                </blockquote>
                <div className="pt-1">
                  <p className="font-serif text-base sm:text-lg font-bold text-[#f27237]">
                    — {content.quoteAuthor}
                  </p>
                  <p className="text-xs sm:text-sm text-[#e6ebf2]/70 mt-0.5">
                    {content.quoteContext}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPhotoIndex(3)}
                className="group block w-full max-w-[380px] mx-auto lg:ml-auto rounded-[20px] overflow-hidden ring-2 ring-[#e0511b]/55 bg-[#16355c] shadow-[0_18px_45px_rgba(0,0,0,0.35)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/directeur-citation-leader.jpg"
                    alt={content.galleryPhotos[3].alt}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
              </button>
            </div>

            {/* Grille Galerie complète */}
            <div className="pt-10 border-t border-white/10">
              <div className="max-w-2xl mb-7">
                <h2 className="font-serif text-[24px] sm:text-[32px] font-bold text-white leading-tight">
                  {content.galleryTitle}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#e6ebf2]/80 leading-relaxed">
                  {content.galleryDesc}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
                {content.galleryPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setSelectedPhotoIndex(idx)}
                    className="group text-left rounded-[16px] overflow-hidden bg-[#16355c]/70 border border-white/15 hover:border-[#e0511b]/70 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.05]"
                      />
                      <span className="absolute left-2.5 bottom-2.5 px-2 py-0.5 rounded-full bg-[#09192e]/85 text-[10px] font-semibold text-white">
                        {photo.tag}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6. PASSERELLE VERS MARKETPLACE ET CONTACT                        */}
        {/* ================================================================ */}
        <section className="py-12 sm:py-16 bg-white dark:bg-[#0B0F14] transition-colors">
          <div className="max-w-[1060px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[22px] p-6 sm:p-9 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-xl space-y-2">
                <h2 className="font-serif text-2xl sm:text-[28px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                  {content.closingTitle}
                </h2>
                <p className="text-sm sm:text-[15px] text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                  {content.closingDesc}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link href="/marketplace">
                  <Button
                    variant="accent"
                    size="lg"
                    leftIcon={<ShoppingBag className="w-4 h-4" strokeWidth={1.8} />}
                  >
                    {content.closingMarketplaceBtn}
                  </Button>
                </Link>
                <Link href="/#contact">
                  <Button variant="outline" size="lg">
                    {content.closingContactBtn}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Lightbox galerie */}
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
          <div className="relative max-w-2xl w-full bg-[#111821] border border-white/15 rounded-[20px] overflow-hidden shadow-2xl animate-scale-in">
            <button
              type="button"
              onClick={() => setSelectedPhotoIndex(null)}
              aria-label={language === "en" ? "Close image preview" : "Fermer l'aperçu"}
              className="absolute right-3 top-3 z-10 w-10 h-10 rounded-full bg-[#09192e]/85 hover:bg-[#09192e] text-white flex items-center justify-center border border-white/20 cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.8} />
            </button>

            <div className="relative bg-[#09192e] flex items-center justify-center max-h-[72dvh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                className="max-h-[72dvh] w-auto object-contain"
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

            <div className="px-5 py-4 flex items-center justify-between gap-4 border-t border-white/10 text-white">
              <p className="text-xs sm:text-sm text-[#e6ebf2]/90 leading-relaxed">
                {activePhoto.caption}
              </p>
              <span className="px-2.5 py-1 rounded-full bg-[#e0511b]/20 text-[#f69562] text-[11px] font-bold shrink-0">
                {activePhoto.tag}
              </span>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
