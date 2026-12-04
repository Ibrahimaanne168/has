"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MarketplaceItem, MarketplaceOrder } from "@/lib/types";
import {
  getStoredMarketplaceItems,
  createMarketplaceOrder,
  syncMarketplaceWithServer,
} from "@/lib/marketplaceStorage";
import { WhatsAppIcon } from "@/components/marketplace/MarketplaceCard";
import { useLanguage } from "@/context/LanguageContext";

export default function MarketplaceProductPage() {
  const { t, language } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const productId = params?.id as string;

  const [item, setItem] = useState<MarketplaceItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Formulaire de commande (Nom + Numéro uniquement)
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState<MarketplaceOrder | null>(null);

  // Vérification de téléchargement par code de commande ou numéro WhatsApp
  const [downloadIdentifier, setDownloadIdentifier] = useState("");
  const [showCheckDownloadInput, setShowCheckDownloadInput] = useState(false);
  const [downloadCheckLoading, setDownloadCheckLoading] = useState(false);
  const [downloadCheckMsg, setDownloadCheckMsg] = useState<{
    type: "success" | "pending" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const loadProduct = () => {
      const items = getStoredMarketplaceItems();
      const found = items.find((i) => i.id === productId);
      if (found) {
        setItem(found);
      }
      setLoading(false);
    };

    loadProduct();

    syncMarketplaceWithServer().then((res) => {
      if (res && res.length > 0) {
        const found = res.find((i) => i.id === productId);
        if (found) setItem(found);
      }
    });

    // Pré-remplissage avec l'étudiant connecté si présent
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("has_current_student_profile_v2");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.full_name) setBuyerName(parsed.full_name);
          if (parsed.phone || parsed.telephone) setBuyerPhone(parsed.phone || parsed.telephone);
        }
      } catch {}
    }
  }, [productId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14]">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0e2643] dark:border-[#e0511b]"></div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14]">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-5 py-16 text-center space-y-4">
          <div className="w-16 h-16 rounded-[18px] bg-[#eef2f7] dark:bg-[#151D27] flex items-center justify-center mx-auto text-[#5a6a80]">
            <FileText className="w-8 h-8" strokeWidth={1.8} />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#0e2643] dark:text-[#F5F7FA]">
            {t("mkt_not_found_title")}
          </h1>
          <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0]">
            {t("mkt_not_found_desc")}
          </p>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#0e2643] hover:bg-[#16355c] text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
            <span>{t("mkt_back_catalog")}</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim()) {
      alert("Veuillez renseigner votre nom et votre numéro WhatsApp.");
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await createMarketplaceOrder({
        item,
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
      });

      setOrderSubmitted(order);
      setDownloadIdentifier(order.id);

      // Ouvrir directement WhatsApp vers le numéro configuré
      const contactPhone = item.whatsapp_number || item.professeur_phone || "+221 77 551 81 96";
      const phoneClean = contactPhone.replace(/[^0-9]/g, "");
      const finalPhone = phoneClean.length === 9 ? "221" + phoneClean : phoneClean;
      const formattedPrice = item.price.toLocaleString("fr-FR");

      const waMsg = `Bonjour,\n\nJe souhaite commander le document sur le Marketplace HAS :\n📄 *${item.title}*\n💰 *Prix :* ${formattedPrice} ${item.currency || "FCFA"}\n👤 *Acheteur :* ${buyerName.trim()}\n📱 *Numéro WhatsApp :* ${buyerPhone.trim()}\n🔖 *Code Commande :* #${order.id}\n\nMerci de m'indiquer la démarche pour effectuer le paiement et valider le téléchargement.`;

      const customWaUrl = `https://wa.me/${finalPhone}?text=${encodeURIComponent(waMsg)}`;
      window.open(customWaUrl, "_blank");
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement de la commande.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckDownload = async () => {
    const ident = downloadIdentifier.trim();
    if (!ident) {
      alert("Veuillez renseigner votre code de commande (ex: ord-...) ou votre numéro de téléphone.");
      return;
    }

    setDownloadCheckLoading(true);
    setDownloadCheckMsg(null);

    try {
      const cleanIdent = ident.replace(/^#/, "").trim();
      const isDigitsOnly = /^[0-9+\s\-()]+$/.test(cleanIdent);
      const queryParam = isDigitsOnly
        ? `phone=${encodeURIComponent(cleanIdent)}`
        : `code=${encodeURIComponent(cleanIdent)}`;

      const downloadUrl = `/api/marketplace/download?itemId=${encodeURIComponent(item.id)}&${queryParam}&lang=${language}`;
      const res = await fetch(downloadUrl);

      if (res.ok) {
        setDownloadCheckMsg({
          type: "success",
          text: t("mkt_download_success"),
        });

        // Déclenchement d'un VRAI téléchargement de fichier physique
        const blob = await res.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.style.display = "none";
        a.href = blobUrl;
        const safeDocTitle = item.title.replace(/[^a-zA-Z0-9_\-]/g, "_");
        const suffix = language === "en" ? "_EN" : "";
        a.download = `${safeDocTitle}${suffix}.pdf`;
        document.body.appendChild(a);
        a.click();

        setTimeout(() => {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        }, 3000);
      } else {
        const data = await res.json().catch(() => ({}));
        if (res.status === 403) {
          setDownloadCheckMsg({
            type: "pending",
            text: t("mkt_download_pending"),
          });
        } else {
          setDownloadCheckMsg({
            type: "error",
            text: data.error || t("mkt_download_error_prefix"),
          });
        }
      }
    } catch {
      setDownloadCheckMsg({
        type: "error",
        text: "Erreur de connexion au serveur de téléchargement.",
      });
    } finally {
      setDownloadCheckLoading(false);
    }
  };

  const discountPercent =
    item.original_price && item.original_price > item.price
      ? Math.round(((item.original_price - item.price) / item.original_price) * 100)
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] dark:bg-[#0B0F14] text-[#0d1b2f] dark:text-[#F5F7FA] transition-colors">
      <Navbar />

      <main className="flex-1 py-6 sm:py-10 lg:py-12">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 space-y-6 lg:space-y-8">
          {/* Retour au catalogue et Réf */}
          <div className="flex items-center justify-between gap-4 text-sm">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 min-h-[44px] text-[#0d1b2f] dark:text-[#F5F7FA] hover:text-[#c2410c] dark:hover:text-[#e0511b] font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
              <span>{t("mkt_back_catalog")}</span>
            </Link>

            <span className="text-xs font-mono text-[#5a6a80] dark:text-[#AAB4C0] truncate">
              Réf : {item.id}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* COLONNE GAUCHE : VISUEL, INFOS, FICHIERS ET SOMMAIRE */}
            <div className="lg:col-span-6 space-y-6">
              {/* Aperçu couverture */}
              <div className="relative rounded-[20px] lg:rounded-[24px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] p-6 sm:p-8 lg:p-10 flex items-center justify-center aspect-[4/3] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[460px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.cover_image_url}
                  alt={item.title}
                  className="max-h-64 sm:max-h-72 lg:max-h-[380px] w-auto object-contain drop-shadow-xs"
                />
                {(discountPercent || item.badge) && (
                  <div className="absolute top-3.5 right-3.5">
                    <span className="px-2.5 py-1 rounded-md bg-[#0e2643] dark:bg-[#16355c] text-white text-[11px] font-bold tracking-wide">
                      {discountPercent ? `-${discountPercent}%` : item.badge}
                    </span>
                  </div>
                )}
              </div>

              {/* Titre et pastilles */}
              <div className="space-y-3">
                <h1 className="font-serif text-[28px] sm:text-[36px] lg:text-[44px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-[1.08]">
                  {item.title}
                </h1>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                    <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>{t("mkt_downloadable")}</span>
                  </span>
                  {item.niveau && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] border border-[#e6ebf2] dark:border-[#263241]">
                      {item.niveau}
                    </span>
                  )}
                  {item.matiere && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] border border-[#e6ebf2] dark:border-[#263241]">
                      {item.matiere}
                    </span>
                  )}
                </div>
              </div>

              {/* Fichiers inclus */}
              <div className="space-y-3">
                <h2 className="font-serif font-bold text-[19px] text-[#0e2643] dark:text-white">
                  {t("mkt_files_included")}
                </h2>

                <div className="p-4 rounded-[16px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(13,27,47,0.04)]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-[12px] bg-[#e0511b]/10 dark:bg-[#e0511b]/20 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-[#c2410c] dark:text-[#f27237]" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#0d1b2f] dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">
                        {item.file_size || "Format PDF"} · {item.pages_count ? `${item.pages_count} pages` : "Document complet"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("description-section");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="min-h-[40px] px-3.5 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] hover:bg-[#e6ebf2] dark:hover:bg-[#1c2633] text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] shrink-0 transition-colors cursor-pointer"
                  >
                    {t("mkt_details")}
                  </button>
                </div>
              </div>

              {/* Description et Sommaire */}
              <div id="description-section" className="space-y-2.5 pt-1">
                <h2 className="font-serif font-bold text-[19px] text-[#0e2643] dark:text-white">
                  {t("mkt_description_summary")}
                </h2>
                <div className="text-sm sm:text-[15px] text-[#5a6a80] dark:text-[#C5D0DC] leading-relaxed whitespace-pre-line bg-white dark:bg-[#111821] p-5 rounded-[16px] border border-[#e6ebf2] dark:border-[#263241] shadow-[0_1px_2px_rgba(13,27,47,0.04)]">
                  {item.description || t("mkt_no_description")}
                </div>
              </div>

              {/* Bouton scroll vers commande sur mobile */}
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("commander-box");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="lg:hidden w-full h-12 rounded-[12px] bg-[#0e2643] hover:bg-[#16355c] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Commander ce fascicule</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            {/* COLONNE DROITE : CARTE COMMANDE */}
            <div id="commander-box" className="lg:col-span-6 lg:sticky lg:top-28">
              <div className="bg-white dark:bg-[#111821] rounded-[20px] lg:rounded-[24px] border border-[#e6ebf2] dark:border-[#263241] p-6 sm:p-7 lg:p-8 shadow-[0_2px_10px_rgba(13,27,47,0.04)] space-y-5">
                <div className="space-y-1.5">
                  <p className="font-serif text-base sm:text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                    {item.title}
                  </p>
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    {item.original_price && (
                      <span className="text-sm text-[#5a6a80] line-through font-medium">
                        {item.original_price.toLocaleString("fr-FR")} {item.currency || "FCFA"}
                      </span>
                    )}
                    <span className="font-serif text-[30px] sm:text-[34px] lg:text-[42px] font-bold text-[#c2410c] dark:text-[#f27237] leading-none tabular-nums">
                      {item.price.toLocaleString("fr-FR")} {item.currency || "FCFA"}
                    </span>
                  </div>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] pt-1">
                    {t("mkt_official_badge_notice")}
                  </p>
                </div>

                {orderSubmitted ? (
                  <div className="space-y-4 p-4 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" strokeWidth={1.8} />
                    <h4 className="font-serif font-bold text-sm text-emerald-900 dark:text-emerald-200">
                      {t("mkt_order_sent_title")}
                    </h4>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                      {t("mkt_order_sent_desc")}
                    </p>
                    <div className="p-2.5 rounded-[12px] bg-white dark:bg-[#111821] border border-emerald-200 dark:border-emerald-800 text-xs font-mono">
                      <span className="text-[#5a6a80] block text-[11px]">{t("mkt_your_order_code")}</span>
                      <strong className="text-[#0d1b2f] dark:text-white text-sm">#{orderSubmitted.id}</strong>
                    </div>

                    <button
                      type="button"
                      onClick={handleCheckDownload}
                      disabled={downloadCheckLoading}
                      className="w-full min-h-[48px] px-4 rounded-[12px] bg-[#0e2643] hover:bg-[#16355c] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" strokeWidth={1.8} />
                      <span>
                        {downloadCheckLoading
                          ? t("mkt_verifying")
                          : language === "en"
                            ? t("mkt_download_en_btn")
                            : t("mkt_download_validated_btn")}
                      </span>
                    </button>

                    {downloadCheckMsg && (
                      <div
                        className={`p-3 rounded-[10px] text-xs leading-relaxed text-left ${
                          downloadCheckMsg.type === "success"
                            ? "bg-emerald-100 text-emerald-900 font-semibold"
                            : downloadCheckMsg.type === "pending"
                              ? "bg-amber-100 text-amber-900 font-medium"
                              : "bg-red-100 text-red-900 font-medium"
                        }`}
                      >
                        {downloadCheckMsg.text}
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleOrderSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="buyer-name" className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] block mb-1.5">
                          {t("mkt_your_full_name")} <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id="buyer-name"
                          type="text"
                          required
                          placeholder={t("mkt_placeholder_name")}
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          className="w-full h-12 lg:h-[50px] px-4 text-sm rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-white placeholder:text-[#5a6a80]/65 focus:bg-white dark:focus:bg-[#1a2431] focus:border-[#0e2643] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30"
                        />
                      </div>

                      <div>
                        <label htmlFor="buyer-phone" className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] block mb-1.5">
                          {t("mkt_your_whatsapp")} <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id="buyer-phone"
                          type="text"
                          required
                          placeholder={t("mkt_placeholder_phone")}
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          className="w-full h-12 lg:h-[50px] px-4 text-sm rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-white placeholder:text-[#5a6a80]/65 focus:bg-white dark:focus:bg-[#1a2431] focus:border-[#0e2643] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-12 lg:h-[52px] px-6 rounded-[12px] bg-[#0e2643] hover:bg-[#16355c] dark:bg-[#d84a14] dark:hover:bg-[#e0511b] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb]"
                    >
                      <WhatsAppIcon className="w-4 h-4 text-white" />
                      <span>{isSubmitting ? t("mkt_connecting_wa") : t("mkt_connect_whatsapp_btn")}</span>
                    </button>
                  </form>
                )}

                {!orderSubmitted && (
                  <div className="pt-2 space-y-3 text-center">
                    {!showCheckDownloadInput ? (
                      <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0]">
                        {t("mkt_already_ordered_btn").includes("?") ? (
                          <>
                            <span>{t("mkt_already_ordered_btn").split("?")[0]} ? </span>
                            <button
                              type="button"
                              onClick={() => setShowCheckDownloadInput(true)}
                              className="text-[#c2410c] dark:text-[#f27237] font-semibold underline underline-offset-4 cursor-pointer py-1"
                            >
                              {t("mkt_already_ordered_btn").split("?")[1]?.trim()}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowCheckDownloadInput(true)}
                            className="text-[#c2410c] dark:text-[#f27237] font-semibold underline underline-offset-4 cursor-pointer py-1"
                          >
                            {t("mkt_already_ordered_btn")}
                          </button>
                        )}
                      </p>
                    ) : (
                      <div className="space-y-2.5 text-left bg-[#f5f7fa] dark:bg-[#151D27] p-3.5 rounded-[14px] border border-[#e6ebf2] dark:border-[#263241]">
                        <label htmlFor="download-code" className="text-xs font-semibold text-[#0d1b2f] dark:text-white block">
                          {t("mkt_enter_code_or_phone")}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id="download-code"
                            type="text"
                            placeholder={t("mkt_placeholder_code_or_phone")}
                            value={downloadIdentifier}
                            onChange={(e) => setDownloadIdentifier(e.target.value)}
                            className="flex-1 min-h-[42px] px-3 text-xs sm:text-sm rounded-[10px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/30"
                          />
                          <button
                            type="button"
                            onClick={handleCheckDownload}
                            disabled={downloadCheckLoading}
                            className="min-h-[42px] px-4 rounded-[10px] bg-[#0e2643] hover:bg-[#16355c] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {downloadCheckLoading ? "..." : t("mkt_download_btn")}
                          </button>
                        </div>
                      </div>
                    )}

                    {downloadCheckMsg && (
                      <div
                        className={`p-3 rounded-[10px] text-xs leading-relaxed text-left ${
                          downloadCheckMsg.type === "success"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : downloadCheckMsg.type === "pending"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-red-50 text-red-800 border border-red-200"
                        }`}
                      >
                        {downloadCheckMsg.text}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-3 rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] flex items-center gap-2.5 text-xs text-[#5a6a80] dark:text-[#AAB4C0]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
                  <span>{t("mkt_admin_guarantee")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
