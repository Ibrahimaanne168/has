"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  X,
  Search,
  Upload,
  FileText,
  Eye,
  ShieldCheck,
  Phone,
  User,
  Clock,
  Download,
  Check,
  Ban,
  Mail,
  Sparkles,
  Camera,
  Image as ImageIcon,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MarketplaceItem, MarketplaceOrder } from "@/lib/types";
import {
  getStoredMarketplaceItems,
  saveMarketplaceItem,
  deleteMarketplaceItem,
  syncMarketplaceWithServer,
  getStoredMarketplaceOrders,
  validateMarketplaceOrder,
  rejectMarketplaceOrder,
  syncMarketplaceOrdersWithServer,
  generateWhatsAppOrderUrl,
  createMarketplaceOrder,
} from "@/lib/marketplaceStorage";
import { WhatsAppIcon } from "@/components/marketplace/MarketplaceCard";

export default function AdminMarketplacePage() {
  const [activeTab, setActiveTab] = useState<"catalog" | "orders">("catalog");

  // Données
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | "en_attente" | "valide" | "refuse">("all");

  // Modals & Notifications
  const [modalOpen, setModalOpen] = useState(false);
  const [manualGrantModalOpen, setManualGrantModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MarketplaceItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Formulaire simplifié (Ultra-rapide, sans profs inutiles)
  const [formTitle, setFormTitle] = useState("");
  const [formPrice, setFormPrice] = useState("2000");
  const [formOriginalPrice, setFormOriginalPrice] = useState("");
  const [formWhatsApp, setFormWhatsApp] = useState("+221 77 551 81 96");
  const [formCoverUrl, setFormCoverUrl] = useState("");
  const [formPdfUrl, setFormPdfUrl] = useState("");
  const [formFileSize, setFormFileSize] = useState("1.99 MB");
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);

  // Formulaire d'octroi manuel d'accès direct
  const [grantItemId, setGrantItemId] = useState("");
  const [grantBuyerName, setGrantBuyerName] = useState("");
  const [grantBuyerEmail, setGrantBuyerEmail] = useState("");
  const [grantBuyerPhone, setGrantBuyerPhone] = useState("");

  const reload = () => {
    setItems(getStoredMarketplaceItems());
    setOrders(getStoredMarketplaceOrders());
  };

  useEffect(() => {
    reload();
    syncMarketplaceWithServer().then((res) => {
      if (res && res.length > 0) setItems(res);
    });
    syncMarketplaceOrdersWithServer().then((res) => {
      if (res && res.length > 0) setOrders(res);
    });

    const onUpdate = () => reload();
    window.addEventListener("has_marketplace_storage_updated", onUpdate);
    window.addEventListener("has_marketplace_orders_updated", onUpdate);
    return () => {
      window.removeEventListener("has_marketplace_storage_updated", onUpdate);
      window.removeEventListener("has_marketplace_orders_updated", onUpdate);
    };
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle("");
    setFormPrice("2000");
    setFormOriginalPrice("");
    setFormWhatsApp("+221 77 551 81 96");
    setFormCoverUrl("");
    setFormPdfUrl("");
    setFormFileSize("1.99 MB");
    setFormDescription("");
    setFormIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (item: MarketplaceItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormPrice(item.price.toString());
    setFormOriginalPrice(item.original_price ? item.original_price.toString() : "");
    setFormWhatsApp(item.whatsapp_number || item.professeur_phone || "+221 77 551 81 96");
    setFormCoverUrl(item.cover_image_url || "");
    setFormPdfUrl(item.pdf_url || "");
    setFormFileSize(item.file_size || "1.99 MB");
    setFormDescription(item.description || "");
    setFormIsActive(item.is_active !== false);
    setModalOpen(true);
  };

  // Upload d'image de couverture optimisé pour mobile
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Aperçu local instantané sans attendre le réseau (0ms)
    try {
      const preview = URL.createObjectURL(file);
      setFormCoverUrl(preview);
    } catch { }

    setIsUploading(true);
    try {
      // Compression client si fichier photo volumineux (> 1MB)
      let uploadFile: Blob = file;
      if (file.type.startsWith("image/") && file.size > 1024 * 1024) {
        try {
          const img = new Image();
          img.src = URL.createObjectURL(file);
          await new Promise((res) => {
            img.onload = res;
          });
          const canvas = document.createElement("canvas");
          const maxDim = 1200;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = (h * maxDim) / w;
              w = maxDim;
            } else {
              w = (w * maxDim) / h;
              h = maxDim;
            }
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, w, h);
          const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.85));
          if (blob) uploadFile = blob;
        } catch { }
      }

      const fd = new FormData();
      fd.append("file", uploadFile, file.name);
      fd.append("type", "cover");

      const res = await fetch("/api/marketplace/upload", {
        method: "POST",
        body: fd,
      });

      if (res.ok) {
        const json = await res.json();
        if (json.url) setFormCoverUrl(json.url);
      }
    } catch {
      console.info("Upload serveur différé, aperçu local conservé");
    } finally {
      setIsUploading(false);
    }
  };

  // Upload du fichier PDF
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const mb = (file.size / (1024 * 1024)).toFixed(2);
    setFormFileSize(`${mb} MB`);

    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "pdf");

      const res = await fetch("/api/marketplace/upload", {
        method: "POST",
        body: fd,
      });

      if (res.ok) {
        const json = await res.json();
        if (json.url) setFormPdfUrl(json.url);
      }
    } catch {
      console.info("Upload PDF différé");
    } finally {
      setIsUploading(false);
    }
  };

  // Validation et enregistrement fluide sans blocage
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert("Veuillez renseigner le titre du document.");
      return;
    }

    const priceNum = parseInt(formPrice, 10);
    const safePrice = isNaN(priceNum) || priceNum < 0 ? 2000 : priceNum;
    const originalPriceNum = formOriginalPrice.trim() ? parseInt(formOriginalPrice, 10) : null;
    const safePhone = formWhatsApp.trim() || "+221 77 551 81 96";
    const safeCover =
      formCoverUrl.trim() ||
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80";

    const payload: Partial<MarketplaceItem> = {
      ...(editingItem ? { id: editingItem.id } : {}),
      title: formTitle.trim(),
      description: formDescription.trim(),
      price: safePrice,
      original_price: originalPriceNum && !isNaN(originalPriceNum) ? originalPriceNum : null,
      file_size: formFileSize.trim() || "1.99 MB",
      currency: "FCFA",
      whatsapp_number: safePhone,
      professeur_phone: safePhone,
      professeur_name: "HAS Académie",
      cover_image_url: safeCover,
      pdf_url: formPdfUrl.trim() || null,
      is_active: formIsActive,
      featured: false,
    };

    // Fermeture immédiate de la modal pour ne pas bloquer l'admin
    setModalOpen(false);
    setSuccessMsg(editingItem ? "Document mis à jour avec succès !" : "Document ajouté au Marketplace !");

    await saveMarketplaceItem(payload);
    reload();

    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleDelete = async (id: string) => {
    await deleteMarketplaceItem(id);
    setDeleteConfirm(null);
    setSuccessMsg("Document retiré du Marketplace.");
    reload();
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleToggleActive = async (item: MarketplaceItem) => {
    await saveMarketplaceItem({
      ...item,
      is_active: !item.is_active,
    });
    reload();
  };

  // Validation d'une commande par l'admin
  const handleValidateDownload = async (order: MarketplaceOrder) => {
    await validateMarketplaceOrder(order.id, "Administrateur HAS");
    setSuccessMsg(`Téléchargement validé pour ${order.buyer_name} (${order.item_title}).`);
    reload();
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const handleRejectDownload = async (order: MarketplaceOrder) => {
    await rejectMarketplaceOrder(order.id);
    setSuccessMsg(`Commande #${order.id} refusée.`);
    reload();
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // Octroi manuel direct
  const handleManualGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantItemId || !grantBuyerName.trim() || !grantBuyerEmail.trim()) {
      alert("Veuillez sélectionner un document et renseigner le nom et l'email.");
      return;
    }

    const item = items.find((i) => i.id === grantItemId);
    if (!item) return;

    const newOrder = await createMarketplaceOrder({
      item,
      buyerName: grantBuyerName.trim(),
      buyerEmail: grantBuyerEmail.trim(),
      buyerPhone: grantBuyerPhone.trim() || "+221 77 000 00 00",
    });

    await validateMarketplaceOrder(newOrder.id, "Administrateur HAS (Octroi direct)");

    setSuccessMsg(`Accès au document « ${item.title} » accordé à ${grantBuyerName}.`);
    setManualGrantModalOpen(false);
    setGrantBuyerName("");
    setGrantBuyerEmail("");
    setGrantBuyerPhone("");
    reload();
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const pendingOrdersCount = orders.filter((o) => o.status === "en_attente").length;

  const filteredItems = items.filter((i) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      i.title.toLowerCase().includes(q) ||
      (i.whatsapp_number && i.whatsapp_number.includes(q)) ||
      (i.description && i.description.toLowerCase().includes(q))
    );
  });

  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== "all" && o.status !== orderFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.item_title.toLowerCase().includes(q) ||
      o.buyer_name.toLowerCase().includes(q) ||
      (o.buyer_phone && o.buyer_phone.includes(q)) ||
      (o.buyer_email && o.buyer_email.toLowerCase().includes(q)) ||
      o.id.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@has-academie.online"
      matriculeOrTitle="ADM001"
      pageTitle="Marketplace des fascicules"
      pageSubtitle="Publiez et validez les documents PDF."
    >
      <div className="space-y-4">
        {/* Actions principales — Page 23 */}
        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (items.length > 0) setGrantItemId(items[0].id);
              setManualGrantModalOpen(true);
            }}
            leftIcon={<ShieldCheck className="w-4 h-4 text-[#0e2643] dark:text-[#f69562]" strokeWidth={1.8} />}
            className="w-full sm:w-auto min-h-[44px] bg-white dark:bg-[#111821]"
          >
            Octroyer un accès
          </Button>

          <Button
            variant="accent"
            size="sm"
            onClick={openCreateModal}
            leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}
            className="w-full sm:w-auto min-h-[44px]"
          >
            <span>Ajouter</span>
            <span className="hidden sm:inline">&nbsp;un document</span>
          </Button>
        </div>

        {/* Message de succès */}
        {successMsg && (
          <div className="p-3.5 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.8} />
            <span className="font-semibold">{successMsg}</span>
          </div>
        )}

        {/* Onglets de navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <button
            onClick={() => setActiveTab("catalog")}
            className={`min-h-[42px] flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${activeTab === "catalog"
              ? "bg-[#0e2643] text-white"
              : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
              }`}
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.8} />
            <span>Catalogue ({items.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`min-h-[42px] flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${activeTab === "orders"
              ? "bg-[#0e2643] text-white"
              : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
              }`}
          >
            <ShieldCheck className="w-4 h-4 text-[#e0511b]" strokeWidth={1.8} />
            <span>Validations et téléchargements ({orders.length})</span>
            {pendingOrdersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#e0511b] text-white text-[10px] font-bold">
                {pendingOrdersCount}
              </span>
            )}
          </button>
        </div>

        {/* ============================================================== */}
        {/* ONGLET 1 : CATALOGUE DES DOCUMENTS                             */}
        {/* ============================================================== */}
        {activeTab === "catalog" && (
          <div className="space-y-4">
            {/* Barre de recherche — Page 23 */}
            <div className="space-y-2.5">
              <div className="relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a6a80]" strokeWidth={1.8} />
                <input
                  type="text"
                  placeholder="Rechercher un document..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[46px] pl-11 pr-4 py-2 text-sm rounded-[14px] bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] focus:border-[#6093cb] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
                />
              </div>

              <div className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] font-medium px-0.5">
                {filteredItems.length} {filteredItems.length > 1 ? "documents" : "document"}
              </div>
            </div>

            {/* Grille des articles pour l'admin */}
            {filteredItems.length === 0 ? (
              <div className="p-8 sm:p-12 text-center bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] space-y-3">
                <div className="w-12 h-12 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] text-[#e0511b] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6" strokeWidth={1.8} />
                </div>
                <h3 className="font-serif font-bold text-base text-[#0e2643] dark:text-[#F5F7FA]">
                  Aucun document publié pour le moment
                </h3>
                <p className="text-xs text-[#5a6a80] max-w-sm mx-auto">
                  Cliquez sur « Ajouter un document » pour publier votre premier fascicule.
                </p>
                <Button variant="accent" size="sm" onClick={openCreateModal} leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}>
                  Ajouter un document
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredItems.map((item) => {
                  const waUrl = generateWhatsAppOrderUrl(item);
                  const discountPercent =
                    item.original_price && item.original_price > item.price
                      ? Math.round(((item.original_price - item.price) / item.original_price) * 100)
                      : null;

                  return (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-[#111821] rounded-[16px] sm:rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#0e2643]/30"
                    >
                      {/* Vignette carrée 1:1 — grille 2x2 mobile */}
                      <div className="relative aspect-square bg-[#0e2643] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.cover_image_url} alt={item.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#081729]/90 via-[#0e2643]/25 to-[#081729]/20" />

                        {discountPercent && (
                          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5">
                            <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-[#e0511b] text-white text-[9px] sm:text-[10px] font-bold">
                              -{discountPercent}%
                            </span>
                          </div>
                        )}

                        {/* Statut actif / inactif */}
                        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(item)}
                            className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-opacity hover:opacity-90 ${item.is_active !== false ? "bg-[#0d8a53] text-white" : "bg-rose-600 text-white"
                              }`}
                            title="Basculer le statut de mise en vente"
                          >
                            {item.is_active !== false ? "En vente" : "Désactivé"}
                          </button>
                        </div>

                        {/* Titre sur vignette */}
                        <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3.5 sm:right-3.5 text-white">
                          <p className="font-serif font-bold text-[13px] sm:text-[15px] leading-snug line-clamp-2">
                            {item.title}
                          </p>
                        </div>
                      </div>

                      {/* Pied de carte compact 2x2 */}
                      <div className="p-2.5 sm:p-3.5 space-y-2">
                        <p className="font-serif font-bold text-[13px] sm:text-[14px] text-[#0e2643] dark:text-[#F5F7FA] truncate">
                          {item.title}
                        </p>

                        <div className="flex items-center justify-between gap-1.5">
                          <div className="min-w-0">
                            <span className="font-semibold text-[11px] sm:text-xs text-[#0d1b2f] dark:text-[#F5F7FA] block truncate">
                              {item.price.toLocaleString("fr-FR")} {item.currency || "FCFA"}
                            </span>
                            {item.original_price && (
                              <span className="line-through text-[10px] text-[#5a6a80] dark:text-[#AAB4C0] opacity-75 block truncate">
                                {item.original_price.toLocaleString("fr-FR")}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Link
                              href={`/marketplace/${item.id}`}
                              target="_blank"
                              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-[9px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-white transition-colors"
                              title="Voir la page produit"
                            >
                              <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                            </Link>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-[9px] bg-emerald-50 dark:bg-emerald-950/30 text-[#128C7E] dark:text-[#25D366] hover:bg-emerald-100 transition-colors"
                              title={`Tester WhatsApp (${item.whatsapp_number || item.professeur_phone || "+221 77 551 81 96"})`}
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                            </a>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="w-8 h-8 flex items-center justify-center rounded-[9px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-white cursor-pointer transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(item.id)}
                              className="w-8 h-8 flex items-center justify-center rounded-[9px] bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 cursor-pointer transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* ONGLET 2 : DEMANDES DE VALIDATION & TÉLÉCHARGEMENTS            */}
        {/* ============================================================== */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {/* Filtres de statut */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              {(["all", "en_attente", "valide", "refuse"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderFilter(st)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${orderFilter === st
                    ? "bg-[#0f2744] text-white"
                    : "bg-white dark:bg-[#111821] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#263241]"
                    }`}
                >
                  {st === "all"
                    ? "Toutes les commandes"
                    : st === "en_attente"
                      ? "En attente"
                      : st === "valide"
                        ? "Validées"
                        : "Refusées"}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-8 sm:p-12 text-center bg-white dark:bg-[#111821] rounded-2xl border border-slate-200 dark:border-[#263241] space-y-2">
                <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto" />
                <h3 className="font-serif font-bold text-base text-[#0f2744] dark:text-[#F5F7FA]">
                  Aucune commande dans cette catégorie
                </h3>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#111821] rounded-2xl border border-slate-200/90 dark:border-[#263241] overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-[#151D27] text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-[#263241]">
                      <tr>
                        <th className="p-3.5">Réf et Date</th>
                        <th className="p-3.5">Document</th>
                        <th className="p-3.5">Acheteur</th>
                        <th className="p-3.5">Statut</th>
                        <th className="p-3.5 text-right">Action Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#263241]">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-[#151D27]/50">
                          <td className="p-3.5 font-mono text-slate-400">
                            #{o.id}
                            <span className="block text-[10px] text-slate-400">
                              {new Date(o.created_at).toLocaleDateString("fr-FR")}
                            </span>
                          </td>
                          <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                            {o.item_title}
                            <span className="block text-[11px] text-[#e0521c] font-normal">
                              {o.item_price.toLocaleString("fr-FR")} FCFA
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">{o.buyer_name}</span>
                            <span className="text-[11px] text-slate-400">{o.buyer_email}</span>
                          </td>
                          <td className="p-3.5">
                            <Badge
                              variant={
                                o.status === "valide" ? "success" : o.status === "refuse" ? "danger" : "warning"
                              }
                              size="sm"
                            >
                              {o.status === "valide"
                                ? "Téléchargement Validé"
                                : o.status === "refuse"
                                  ? "Refusé"
                                  : "En attente"}
                            </Badge>
                          </td>
                          <td className="p-3.5 text-right">
                            {o.status === "en_attente" ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleValidateDownload(o)}
                                  className="text-[11px] py-1 px-2.5"
                                >
                                  Valider
                                </Button>
                                <button
                                  onClick={() => handleRejectDownload(o)}
                                  className="p-1 rounded-lg text-slate-400 hover:text-red-600"
                                  title="Refuser"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : o.status === "valide" ? (
                              <div className="flex items-center justify-end gap-2">
                                <a
                                  href={`/api/marketplace/download?orderId=${encodeURIComponent(o.id)}`}
                                  download
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold hover:bg-emerald-100 text-[11px]"
                                  title="Télécharger le fichier PDF validé"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>PDF ({o.download_count} DL)</span>
                                </a>
                                <button
                                  onClick={() => handleRejectDownload(o)}
                                  className="text-[11px] text-red-500 hover:underline cursor-pointer"
                                >
                                  Révoquer
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleValidateDownload(o)}
                                className="text-[11px] text-emerald-600 hover:underline cursor-pointer"
                              >
                                Réactiver
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL SIMPLIFIÉ D'AJOUT / MODIFICATION (100% MOBILE-FRIENDLY)   */}
        {/* ============================================================== */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-[#081729]/65 backdrop-blur-[2px] flex flex-col justify-end sm:justify-center items-center p-0 sm:p-4">
            <div className="w-full sm:max-w-xl bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-h-[92dvh] sm:max-h-[90vh] flex flex-col border border-[#e6ebf2] dark:border-[#263241] overflow-hidden">
              {/* En-tête modal fixe */}
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] text-[#e0511b] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                      {editingItem ? "Modifier le document" : "Ajouter un document au Marketplace"}
                    </h3>
                    <p className="text-[11px] text-[#5a6a80]">
                      Renseignez le titre, le prix et le numéro WhatsApp pour les commandes.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] hover:text-[#0e2643] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              {/* Formulaire scrollable */}
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* 1. Titre du document */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Titre du document <span className="text-[#e0511b]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Décroche ton premier job"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 text-sm rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                  />
                </div>

                {/* 2. Prix de vente & Prix d'origine barré */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Prix de Vente (FCFA) <span className="text-[#e0511b]">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="500"
                      placeholder="2000"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 text-sm font-bold text-[#e0511b] rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] focus:outline-none focus:ring-2 focus:ring-[#e0511b]/25"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Prix barré (Optionnel)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      placeholder="10000"
                      value={formOriginalPrice}
                      onChange={(e) => setFormOriginalPrice(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 text-sm rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#8a98ab] line-through focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
                    />
                  </div>
                </div>

                {/* 3. Numéro WhatsApp pour recevoir les commandes */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] flex items-center gap-1.5">
                    <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Numéro WhatsApp de réception des commandes</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+221 77 551 81 96"
                    value={formWhatsApp}
                    onChange={(e) => setFormWhatsApp(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
                  />
                  <p className="text-[11px] text-[#5a6a80]">Le bouton « Acheter » ouvrira directement une discussion WhatsApp vers ce numéro.</p>
                </div>

                {/* 4. Vignette / Image de couverture (Bouton photo tactile pour téléphone) */}
                <div className="space-y-2 p-3.5 rounded-[14px] border border-dashed border-[#cfd8e3] dark:border-[#263241] bg-[#f5f7fa] dark:bg-[#151D27]/30">
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] block">
                    Vignette / Photo du Livre (Mockup)
                  </label>

                  {formCoverUrl ? (
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-[10px] overflow-hidden border border-[#e6ebf2] dark:border-slate-700 shrink-0 bg-[#f5f7fa]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={formCoverUrl} alt="Aperçu" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" strokeWidth={1.8} /> Image sélectionnée
                        </span>
                        <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-[10px] bg-white dark:bg-slate-800 border border-[#e6ebf2] dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-[#eef2f7]">
                          <Camera className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Changer la photo</span>
                          <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="w-full py-4 rounded-[12px] border border-dashed border-[#cfd8e3] dark:border-slate-700 hover:border-[#0e2643] flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-slate-300 transition-colors">
                      <Camera className="w-6 h-6 text-[#0e2643] dark:text-[#e0511b]" strokeWidth={1.8} />
                      <span className="text-xs font-semibold">Prendre une photo ou choisir une image</span>
                      <span className="text-[10px] text-[#8a98ab]">JPG, PNG ou WebP</span>
                      <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                    </label>
                  )}
                </div>

                {/* 5. Document PDF lié (Optionnel à la création) */}
                <div className="space-y-2 p-3.5 rounded-[14px] border border-dashed border-[#cfd8e3] dark:border-[#263241]">
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] block">
                    Fichier PDF du cours (Document final à télécharger)
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Lien PDF (ou cliquez sur Parcourir)"
                      value={formPdfUrl}
                      onChange={(e) => setFormPdfUrl(e.target.value)}
                      className="flex-1 min-h-[40px] px-3 text-xs rounded-[10px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]"
                    />
                    <label className="cursor-pointer min-h-[40px] px-3 rounded-[10px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-xs font-semibold hover:bg-[#eef2f7] flex items-center gap-1 shrink-0">
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>PDF</span>
                      <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                {/* 6. Description (Optionnelle) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Description et sommaire (optionnel)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Présentez brièvement les chapitres abordés..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-white"
                  />
                </div>

                {/* Bouton de soumission tactile fixe dans le bas du modal */}
                <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex flex-wrap items-center justify-between gap-2">
                  {editingItem ? (
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/marketplace/${editingItem.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[10px] text-xs font-semibold bg-[#f5f7fa] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] border border-[#e6ebf2] dark:border-[#263241]"
                      >
                        <Eye className="w-3.5 h-3.5" strokeWidth={1.8} /> Aperçu
                      </Link>
                      <a
                        href={generateWhatsAppOrderUrl(editingItem)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[10px] text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/30 text-[#128C7E] dark:text-[#25D366]"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" /> Tester WA
                      </a>
                    </div>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-2 ml-auto">
                    <Button variant="outline" size="sm" className="min-h-[42px]" type="button" onClick={() => setModalOpen(false)}>
                      Annuler
                    </Button>
                    <Button variant="accent" size="sm" className="min-h-[42px]" type="submit" isLoading={isUploading}>
                      {editingItem ? "Enregistrer" : "Publier"}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal octroi manuel */}
        {manualGrantModalOpen && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-md w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241]">
                <h3 className="font-serif font-bold text-lg text-[#0e2643] dark:text-[#F5F7FA]">
                  Accorder un accès direct
                </h3>
                <button
                  onClick={() => setManualGrantModalOpen(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              <form onSubmit={handleManualGrantSubmit} className="p-5 overflow-y-auto space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-white block mb-1.5">
                    Sélectionner le document
                  </label>
                  <select
                    value={grantItemId}
                    onChange={(e) => setGrantItemId(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3.5 text-xs rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]"
                  >
                    {items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.title} ({i.price} FCFA)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-white block mb-1.5">
                    Nom de l&apos;étudiant
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Ibrahima Anne"
                    value={grantBuyerName}
                    onChange={(e) => setGrantBuyerName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 text-xs rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#0d1b2f] dark:text-white block mb-1.5">
                    Email de l&apos;étudiant
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="etudiant@uam.edu.sn"
                    value={grantBuyerEmail}
                    onChange={(e) => setGrantBuyerEmail(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 text-xs rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]"
                  />
                </div>

                <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex justify-end gap-2.5">
                  <Button variant="outline" size="sm" className="min-h-[42px]" type="button" onClick={() => setManualGrantModalOpen(false)}>
                    Annuler
                  </Button>
                  <Button variant="accent" size="sm" className="min-h-[42px]" type="submit">
                    Valider l&apos;accès
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Confirmation suppression */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-sm w-full p-5 space-y-4 border border-[#e6ebf2] dark:border-[#263241]">
              <div>
                <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Supprimer ce document ?</h3>
                <p className="text-xs text-[#5a6a80] mt-1">Cette action retirera le document de la vente.</p>
              </div>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-[#e6ebf2] dark:border-[#263241]">
                <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setDeleteConfirm(null)}>
                  Annuler
                </Button>
                <Button variant="danger" size="sm" className="min-h-[40px]" onClick={() => handleDelete(deleteConfirm)}>
                  Supprimer
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
