"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MarketplaceCard, WhatsAppIcon } from "@/components/marketplace/MarketplaceCard";
import { MarketplaceItem } from "@/lib/types";
import { getStoredMarketplaceItems, syncMarketplaceWithServer } from "@/lib/marketplaceStorage";
import { useLanguage } from "@/context/LanguageContext";

export default function MarketplacePage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNiveau, setSelectedNiveau] = useState<string>("all");
  const [selectedMatiere, setSelectedMatiere] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "recent">("featured");

  useEffect(() => {
    setItems(getStoredMarketplaceItems());
    syncMarketplaceWithServer().then((res) => {
      if (res && res.length > 0) setItems(res);
    });

    const onUpdate = () => setItems(getStoredMarketplaceItems());
    window.addEventListener("has_marketplace_storage_updated", onUpdate);
    return () => window.removeEventListener("has_marketplace_storage_updated", onUpdate);
  }, []);

  // Extraire les matières uniques
  const matieresList = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.matiere) set.add(item.matiere);
    });
    return Array.from(set);
  }, [items]);

  // Filtrage et tri
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        if (item.is_active === false) return false;

        // Filtre recherche
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = item.description?.toLowerCase().includes(q);
          const matchProf = item.professeur_name?.toLowerCase().includes(q);
          const matchMatiere = item.matiere?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchProf && !matchMatiere) {
            return false;
          }
        }

        // Filtre niveau
        if (selectedNiveau !== "all") {
          if (item.niveau && !item.niveau.toLowerCase().includes(selectedNiveau.toLowerCase()) && item.niveau !== "Tous") {
            return false;
          }
        }

        // Filtre matière
        if (selectedMatiere !== "all") {
          if (item.matiere !== selectedMatiere) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        if (sortBy === "recent") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        // Featured en premier
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return 0;
      });
  }, [items, searchQuery, selectedNiveau, selectedMatiere, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14] text-[#0d1b2f] dark:text-[#F5F7FA] transition-colors">
      <Navbar />

      <main className="flex-1">
        {/* Bandeau marine sobre avec cercles concentriques PC */}
        <section className="bg-[#0e2643] text-white py-10 sm:py-14 lg:py-16 relative overflow-hidden">
          <div aria-hidden="true" className="hidden lg:block pointer-events-none select-none absolute inset-0 overflow-hidden">
            <span className="absolute right-[-120px] top-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-white/[0.08]" />
            <span className="absolute right-[-220px] top-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full border border-[#e0511b]/35" />
          </div>

          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 relative z-10">
            <div className="flex items-center gap-2 text-xs lg:text-[13px] text-[#e6ebf2]/65 mb-4">
              <Link href="/" className="hover:text-white transition-colors">
                {t("nav_presentation") === "About Us" ? "Home" : "Accueil"}
              </Link>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span className="text-white font-medium">Marketplace et Fascicules</span>
            </div>

            <div className="max-w-3xl space-y-4">
              <h1 className="font-serif text-[28px] sm:text-[40px] lg:text-[54px] font-bold text-white tracking-tight leading-[1.08]">
                {t("mkt_page_title")}
              </h1>

              <p className="text-[#e6ebf2]/85 text-sm sm:text-base lg:text-[17px] leading-relaxed max-w-2xl">
                {t("mkt_page_desc")}
              </p>

              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2.5 sm:gap-6 text-xs sm:text-[13px] lg:text-sm text-[#e6ebf2]/85 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={1.8} />
                  <span>Supports certifiés par l&apos;Académie</span>
                </div>
                <div className="flex items-center gap-2">
                  <WhatsAppIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Contact direct de l&apos;enseignant</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#8fc2ff] shrink-0" strokeWidth={1.8} />
                  <span>Format PDF Haute Définition</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recherche et filtres — sur une ligne sur PC */}
        <section className="pt-6 lg:pt-8 pb-2 max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex flex-col md:flex-row lg:flex-1 items-stretch md:items-center gap-3">
              {/* Recherche */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a6a80] dark:text-[#687585]" strokeWidth={1.8} />
                <input
                  type="text"
                  placeholder={t("mkt_search_placeholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-12 lg:h-[50px] pl-10 pr-4 text-sm rounded-[14px] lg:rounded-[12px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] shadow-[0_1px_2px_rgba(13,27,47,0.03)] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80]/75 focus:outline-none focus:ring-2 focus:ring-[#6093cb]"
                />
              </div>

              {/* Onglets Niveau */}
              <div className="grid grid-cols-3 md:inline-grid items-center rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] p-1 border border-[#e6ebf2] dark:border-[#263241] lg:h-[50px]">
                <button
                  type="button"
                  onClick={() => setSelectedNiveau("all")}
                  className={`min-h-[40px] px-3 lg:px-4 text-xs sm:text-[13px] font-semibold rounded-[10px] transition-colors cursor-pointer ${
                    selectedNiveau === "all"
                      ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                      : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white"
                  }`}
                >
                  {t("mkt_filter_all_levels")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedNiveau("l1")}
                  className={`min-h-[40px] px-3 lg:px-4 text-xs sm:text-[13px] font-semibold rounded-[10px] transition-colors cursor-pointer ${
                    selectedNiveau === "l1"
                      ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                      : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white"
                  }`}
                >
                  {t("mkt_filter_l1")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedNiveau("l2")}
                  className={`min-h-[40px] px-3 lg:px-4 text-xs sm:text-[13px] font-semibold rounded-[10px] transition-colors cursor-pointer ${
                    selectedNiveau === "l2"
                      ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                      : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-white"
                  }`}
                >
                  {t("mkt_filter_l2")}
                </button>
              </div>
            </div>

            {/* Sélecteurs Matière & Tri */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-3 shrink-0">
              {matieresList.length > 0 && (
                <select
                  aria-label="Filtrer par matière"
                  value={selectedMatiere}
                  onChange={(e) => setSelectedMatiere(e.target.value)}
                  className="h-11 lg:h-[50px] px-3.5 text-xs sm:text-sm rounded-[12px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb] cursor-pointer"
                >
                  <option value="all">{t("mkt_filter_all_subjects")}</option>
                  {matieresList.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Trier les fascicules"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "featured" | "price_asc" | "price_desc" | "recent")}
                className={`h-11 lg:h-[50px] px-3.5 text-xs sm:text-sm rounded-[12px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb] cursor-pointer ${
                  matieresList.length === 0 ? "col-span-2 sm:w-auto" : ""
                }`}
              >
                <option value="featured">{t("mkt_sort_featured")}</option>
                <option value="price_asc">{t("mkt_sort_price_asc")}</option>
                <option value="price_desc">{t("mkt_sort_price_desc")}</option>
                <option value="recent">{t("mkt_sort_recent")}</option>
              </select>
            </div>
          </div>
        </section>

        {/* Grille du catalogue */}
        <section className="py-5 sm:py-8 max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0]">
              <strong className="text-[#0d1b2f] dark:text-white">{filteredItems.length}</strong>{" "}
              {t("mkt_total_docs")}
            </p>

            {(searchQuery || selectedNiveau !== "all" || selectedMatiere !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedNiveau("all");
                  setSelectedMatiere("all");
                }}
                className="text-xs text-[#c2410c] dark:text-[#e0511b] hover:underline font-semibold py-1.5 cursor-pointer"
              >
                {t("mkt_reset_filters")}
              </button>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <div className="text-center py-14 bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-8 space-y-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#5a6a80] flex items-center justify-center mx-auto">
                <BookOpen className="w-6 h-6" strokeWidth={1.8} />
              </div>
              <h3 className="font-serif text-lg font-bold text-[#0d1b2f] dark:text-[#F5F7FA]">
                {t("mkt_no_docs_title")}
              </h3>
              <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] max-w-md mx-auto">
                {t("mkt_no_docs_desc")}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedNiveau("all");
                  setSelectedMatiere("all");
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#0e2643] hover:bg-[#16355c] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {t("mkt_view_all_docs")}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5 sm:gap-6">
              {filteredItems.map((item) => (
                <MarketplaceCard key={item.id} item={item} featured={item.featured} />
              ))}
            </div>
          )}
        </section>

        {/* Guide pratique : Comment commander un document ? (Page 10) */}
        <section className="py-12 sm:py-16 lg:py-20 bg-white dark:bg-[#0E131B] border-t border-[#e6ebf2] dark:border-[#263241]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
            <h2 className="font-serif text-[26px] sm:text-[32px] lg:text-[38px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight mb-8 lg:mb-10">
              {t("mkt_guide_title")}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-[#0e2643] text-white font-serif font-bold flex items-center justify-center text-base shrink-0">
                  1
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-[17px] text-[#0d1b2f] dark:text-[#F5F7FA]">
                    {t("mkt_step1_title")}
                  </h3>
                  <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                    {t("mkt_step1_desc")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-5 h-5 text-white" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-[17px] text-[#0d1b2f] dark:text-[#F5F7FA]">
                    {t("mkt_step2_title")}
                  </h3>
                  <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                    {t("mkt_step2_desc")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-[#d84a14] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-white" strokeWidth={1.8} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-[17px] text-[#0d1b2f] dark:text-[#F5F7FA]">
                    {t("mkt_step3_title")}
                  </h3>
                  <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                    {t("mkt_step3_desc")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
