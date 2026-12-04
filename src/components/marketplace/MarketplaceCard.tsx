"use client";

import React from "react";
import Link from "next/link";
import { MarketplaceItem } from "@/lib/types";
import { useLanguage } from "@/context/LanguageContext";

interface MarketplaceCardProps {
  item: MarketplaceItem;
  featured?: boolean;
}

export function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.71 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function MarketplaceCard({ item }: MarketplaceCardProps) {
  const { t } = useLanguage();

  // Calcul automatique du pourcentage de réduction si original_price existe
  const discountPercent =
    item.original_price && item.original_price > item.price
      ? Math.round(((item.original_price - item.price) / item.original_price) * 100)
      : null;

  return (
    <div className="animate-fade-up group bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] shadow-[0_2px_10px_rgba(13,27,47,0.04)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(13,27,47,0.08)] flex flex-col overflow-hidden hover:border-[#cdd7e5] dark:hover:border-[#354559]">
      {/* Vignette 1:1 sur fond gris-bleu doux fidèle à la maquette */}
      <Link
        href={`/marketplace/${item.id}`}
        className="relative aspect-square bg-[#eef2f7] dark:bg-[#151D27] m-2.5 sm:m-3.5 rounded-[14px] overflow-hidden flex items-center justify-center p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.cover_image_url}
          alt={item.title}
          className="w-full h-full object-contain drop-shadow-xs transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {(discountPercent || item.badge) && (
          <div className="absolute top-2 right-2 z-10">
            <span className="px-2 py-0.5 rounded-md bg-[#0e2643] dark:bg-[#16355c] text-white text-[10px] font-bold tracking-wide">
              {discountPercent ? `-${discountPercent}%` : item.badge}
            </span>
          </div>
        )}
      </Link>

      {/* Infos produit */}
      <div className="px-3 pb-3.5 pt-1 sm:px-4 sm:pb-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <Link href={`/marketplace/${item.id}`} className="block">
            <h3 className="font-serif font-bold text-[15px] sm:text-base text-[#0d1b2f] dark:text-[#F5F7FA] leading-snug line-clamp-2 hover:text-[#c2410c] dark:hover:text-[#e0511b] transition-colors">
              {item.title}
            </h3>
          </Link>

          <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] truncate">
            {t("mkt_downloadable_pdf")}
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-baseline gap-2 flex-wrap">
            {item.original_price && (
              <span className="text-xs text-[#5a6a80] line-through font-medium">
                {item.original_price.toLocaleString("fr-FR")} F
              </span>
            )}
            <span className="font-serif text-[18px] sm:text-[20px] font-bold text-[#c2410c] dark:text-[#f27237] tabular-nums">
              {item.price.toLocaleString("fr-FR")} {item.currency || "FCFA"}
            </span>
          </div>

          <Link
            href={`/marketplace/${item.id}`}
            className="w-full min-h-[44px] lg:min-h-[48px] px-3 rounded-[12px] bg-[#0e2643] hover:bg-[#16355c] dark:bg-[#d84a14] dark:hover:bg-[#e0511b] text-white font-semibold text-xs sm:text-[13px] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] active:scale-[0.99] text-center"
          >
            {t("mkt_buy_now")}
          </Link>
        </div>
      </div>
    </div>
  );
}
