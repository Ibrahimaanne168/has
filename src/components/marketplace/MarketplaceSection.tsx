"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { MarketplaceItem } from "@/lib/types";
import { getStoredMarketplaceItems, syncMarketplaceWithServer } from "@/lib/marketplaceStorage";
import { MarketplaceCard } from "./MarketplaceCard";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";

export function MarketplaceSection() {
  const { t } = useLanguage();
  const [items, setItems] = useState<MarketplaceItem[]>([]);

  useEffect(() => {
    setItems(getStoredMarketplaceItems());
    syncMarketplaceWithServer().then((res) => {
      if (res && res.length > 0) setItems(res);
    });

    const onUpdate = () => setItems(getStoredMarketplaceItems());
    window.addEventListener("has_marketplace_storage_updated", onUpdate);
    return () => window.removeEventListener("has_marketplace_storage_updated", onUpdate);
  }, []);

  // Afficher en priorité les documents actifs (4 sur PC, 2+ sur mobile)
  const displayItems = items
    .filter((i) => i.is_active !== false)
    .slice(0, 4);

  return (
    <section
      id="marketplace"
      className="py-16 sm:py-24 bg-[#f5f7fa] dark:bg-[#0B0F14] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        {/* En-tête simple sans étiquette en majuscules */}
        <div className="max-w-2xl mb-8 sm:mb-10">
          <h2 className="font-serif text-[26px] sm:text-[36px] lg:text-[42px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
            {t("mkt_sec_title")}
          </h2>
          <p className="mt-3 text-[#5a6a80] dark:text-[#AAB4C0] text-sm sm:text-base lg:text-[17px] leading-relaxed">
            {t("mkt_sec_desc")}
          </p>
        </div>

        {/* Grille 2 colonnes sur mobile / fluide 4 colonnes sur PC */}
        {displayItems.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-3.5 sm:gap-6">
            {displayItems.map((item) => (
              <MarketplaceCard key={item.id} item={item} featured={item.featured} />
            ))}
          </div>
        ) : (
          <div className="p-8 sm:p-10 rounded-[18px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-center space-y-4 max-w-xl mx-auto shadow-[0_1px_2px_rgba(13,27,47,0.04)]">
            <div className="w-12 h-12 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] text-[#e0511b] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              {t("mkt_sec_empty_title")}
            </h3>
            <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
              {t("mkt_sec_empty_desc")}
            </p>
            <div className="pt-2">
              <Link href="/marketplace">
                <Button variant="primary" size="md">
                  {t("mkt_sec_access")}
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Bouton explorer tout le catalogue (fidèle à Page 4) */}
        <div className="mt-8 flex justify-center">
          <Link href="/marketplace" className="w-full sm:w-auto">
            <Button
              variant="outline"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4" strokeWidth={1.8} />}
              className="w-full sm:w-auto justify-center rounded-[14px] lg:min-h-[52px] border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] shadow-[0_2px_10px_rgba(13,27,47,0.04)]"
            >
              {t("mkt_sec_explore")}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
