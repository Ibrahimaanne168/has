"use client";

import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Search,
  Star,
  Download,
  ExternalLink,
  GraduationCap,
  Calendar,
  Layers,
  Eye,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardFooter } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MOCK_MATIERES } from "@/lib/data/mock-data";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { getStoredCourses, syncCoursesWithServer, getStoredMatieres, isCourseConcernedForStudent, normalizeClasseCode } from "@/lib/academicStorage";
import { Cours, Matiere } from "@/lib/types";
import { downloadOrOpenDocument } from "@/lib/fileDownload";
import { PdfViewerModal } from "@/components/ui/PdfViewerModal";
import { DriveRecordingsBanner } from "@/components/cours/DriveRecordingsBanner";
import { getStoredMarketplaceOrders } from "@/lib/marketplaceStorage";
import { MarketplaceOrder } from "@/lib/types";
import { ShoppingBag, CheckCircle2, Clock, ShieldCheck } from "lucide-react";

export default function EtudiantCoursPage() {
  const { user } = useCurrentUser();
  const [courses, setCourses] = useState<Cours[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [viewingCourse, setViewingCourse] = useState<Cours | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMatiere, setSelectedMatiere] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [myOrders, setMyOrders] = useState<MarketplaceOrder[]>([]);

  useEffect(() => {
    // 1. Chargement instantané depuis le cache local
    setCourses(getStoredCourses());
    setMatieres(getStoredMatieres());

    const userEmail = (user.email || "").toLowerCase();
    const allOrders = getStoredMarketplaceOrders();
    if (userEmail) {
      setMyOrders(allOrders.filter((o) => o.buyer_email && o.buyer_email.toLowerCase() === userEmail));
    } else {
      setMyOrders(allOrders);
    }

    // 2. Synchronisation en arrière-plan avec le serveur / Supabase (multi-appareils)
    syncCoursesWithServer().then((synced) => {
      if (synced && synced.length > 0) {
        setCourses(synced);
      }
    });

    const handleUpdate = () => {
      setCourses(getStoredCourses());
      setMatieres(getStoredMatieres());
      const updatedOrders = getStoredMarketplaceOrders();
      if (userEmail) {
        setMyOrders(updatedOrders.filter((o) => o.buyer_email && o.buyer_email.toLowerCase() === userEmail));
      } else {
        setMyOrders(updatedOrders);
      }
    };
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    window.addEventListener("has_marketplace_orders_updated", handleUpdate);
    return () => {
      window.removeEventListener("has_academic_storage_updated", handleUpdate);
      window.removeEventListener("has_marketplace_orders_updated", handleUpdate);
    };
  }, [user.email]);

  const [activeNiveauTab, setActiveNiveauTab] = useState<"all" | "NB" | "L1" | "L2">("all");

  const toggleFavorite = (courseId: string) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, is_favorite: !c.is_favorite } : c))
    );
  };

  const userClasseCode = user.classe?.code || "";
  const userNiveau = user.classe?.niveau || (normalizeClasseCode(userClasseCode).startsWith("NB") ? "NB" : normalizeClasseCode(userClasseCode).startsWith("L2") ? "L2" : "L1");

  const filteredCourses = courses.filter((c) => {
    // 1. Filtrage souple par classe / niveau de l'étudiant
    const matchesClasse = isCourseConcernedForStudent(c, userClasseCode, userNiveau);

    // 2. Filtre par onglet (Tous / Matières NB / Matières L1 / Matières L2)
    const courseLevel = (
      c.matiere?.niveau ||
      (c.classes && c.classes.some((cls) => cls.toUpperCase().includes("NB"))
        ? "NB"
        : c.classes && c.classes.some((cls) => cls.toUpperCase().includes("L2"))
        ? "L2"
        : "L1")
    ).toUpperCase();

    const matchesNiveauTab =
      activeNiveauTab === "all"
        ? true
        : activeNiveauTab === "NB"
        ? courseLevel === "NB" || (c.classes && c.classes.some((cls) => cls.toUpperCase().includes("NB")))
        : courseLevel === activeNiveauTab;

    // 3. Recherche textuelle
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      c.title.toLowerCase().includes(query) ||
      (c.description && c.description.toLowerCase().includes(query)) ||
      (c.matiere?.name && c.matiere.name.toLowerCase().includes(query)) ||
      (c.professeur?.full_name && c.professeur.full_name.toLowerCase().includes(query));

    // 4. Filtre par matière (comparaison tolérante string/number)
    const matchesMatiere =
      selectedMatiere === "all" ||
      String(c.matiere_id) === String(selectedMatiere) ||
      String(c.matiere?.id) === String(selectedMatiere) ||
      c.matiere?.code === selectedMatiere;

    // 5. Favoris
    const matchesFavorites = !onlyFavorites || c.is_favorite;

    // Si l'étudiant est sur l'onglet Tous, on affiche les cours qui concernent sa promotion/niveau
    // S'il clique expressément sur un onglet NB, L1 ou L2, on affiche les cours de ce niveau
    const accessCondition = activeNiveauTab === "all" ? matchesClasse : matchesNiveauTab;

    return accessCondition && matchesSearch && matchesMatiere && matchesFavorites;
  });

  const allMatieresList = matieres.length > 0 ? matieres : MOCK_MATIERES;
  const availableMatieres = allMatieresList.filter((m) => {
    if (activeNiveauTab === "all") return true;
    return m.niveau === activeNiveauTab || (m.classes || []).some((cls) => cls.includes(activeNiveauTab));
  });

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={userNiveau}
      pageTitle="Cours et fiches académiques"
      pageSubtitle="Supports officiels, syllabus et fiches de TD classés par niveau."
    >
      <div className="space-y-4">
        {/* Onglets Espaces : Matières NB / Matières L1 / Matières L2 */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: "all" as const, label: "Tous" },
            { id: "NB" as const, label: "Matières NB" },
            { id: "L1" as const, label: "Matières L1" },
            { id: "L2" as const, label: "Matières L2" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setActiveNiveauTab(t.id); setSelectedMatiere("all"); }}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                activeNiveauTab === t.id
                  ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                  : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Vidéothèque & Enregistrements des cours en ligne sur Google Drive (cloisonné à la promotion de l'étudiant, masqué pour NB) */}
        {userNiveau !== "NB" && (
          <DriveRecordingsBanner
            role="etudiant"
            userNiveau={userNiveau}
            variant="card"
          />
        )}

        {/* Section Fascicules & Documents commandés sur le Marketplace */}
        {myOrders.length > 0 && (
          <div className="bg-white dark:bg-[#111821] p-5 rounded-xl border border-slate-200/90 dark:border-[#263241] shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#e0521c]" />
                <h3 className="font-serif font-bold text-sm text-[#0f2744] dark:text-[#F5F7FA]">
                  Mes fascicules et commandes Marketplace ({myOrders.length})
                </h3>
              </div>
              <a
                href="/marketplace"
                className="text-[11px] font-bold text-[#e0521c] hover:underline uppercase tracking-wider"
              >
                Explorer la boutique &rarr;
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {myOrders.map((ord) => {
                const downloadUrl = `/api/marketplace/download?orderId=${encodeURIComponent(ord.id)}`;

                return (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#151D27] border border-slate-200/80 dark:border-[#263241] flex flex-col justify-between space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-serif font-bold text-xs text-[#0f2744] dark:text-white line-clamp-1">
                          {ord.item_title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Réf #{ord.id} · {ord.item_price.toLocaleString("fr-FR")} FCFA
                        </span>
                      </div>

                      {ord.status === "valide" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Validé</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                          <Clock className="w-3 h-3 animate-spin" />
                          <span>En attente admin</span>
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 dark:border-[#263241] flex items-center justify-between">
                      <span className="text-[10px] text-slate-500">
                        {ord.status === "valide"
                          ? `Validé par ${ord.validated_by || "l'administration"}`
                          : "En attente de validation par l'administration"}
                      </span>

                      {ord.status === "valide" ? (
                        <a
                          href={downloadUrl}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Télécharger le PDF</span>
                        </a>
                      ) : (
                        <button
                          disabled
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-[#263241] text-slate-400 text-xs font-semibold cursor-not-allowed"
                        >
                          <span>Téléchargement verrouillé</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Barre de Recherche & Filtres — Page 27 */}
        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5a6a80] dark:text-[#687585] absolute left-4 top-1/2 -translate-y-1/2" strokeWidth={1.8} />
            <input
              type="text"
              placeholder="Rechercher un cours..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[46px] pl-11 pr-4 py-2 text-sm border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMatiere}
              onChange={(e) => setSelectedMatiere(e.target.value)}
              className="min-h-[46px] text-sm font-medium border border-[#e6ebf2] dark:border-[#263241] rounded-[14px] px-4 py-2 bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 flex-1 sm:flex-initial"
            >
              <option value="all">
                {activeNiveauTab === "all" ? "Toutes les matières" : `Matières ${activeNiveauTab}`} ({availableMatieres.length})
              </option>
              {availableMatieres.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              className={`min-h-[46px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] text-xs font-semibold border transition-colors cursor-pointer ${
                onlyFavorites
                  ? "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/60 text-amber-900 dark:text-amber-300"
                  : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0]"
              }`}
            >
              <Star
                className={`w-4 h-4 ${
                  onlyFavorites ? "fill-amber-400 text-amber-500" : "text-[#5a6a80] dark:text-[#687585]"
                }`}
              />
              <span>Favoris</span>
            </button>
          </div>
        </div>

        {/* Grille modulaire des cours (architecture stricte de carte) */}
        {filteredCourses.length === 0 ? (
          <div className="bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] p-12 text-center text-slate-500 dark:text-[#AAB4C0] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] space-y-2">
            <BookOpen className="w-10 h-10 text-slate-300 dark:text-[#687585] mx-auto mb-2" />
            <p className="font-serif text-base font-bold text-slate-800 dark:text-[#F5F7FA]">
              {courses.length === 0
                ? "Aucun cours ou chapitre publié pour le moment"
                : "Aucun cours ne correspond aux critères sélectionnés"}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#AAB4C0] max-w-md mx-auto">
              {courses.length === 0
                ? `L'administration et vos enseignants publieront ici les syllabus, cours magistraux et fiches de TD pour votre promotion (${user.classe?.name || "Licence 1 — MPI"}).`
                : "Modifiez vos filtres ou réinitialisez la barre de recherche pour afficher les autres cours."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCourses.map((c) => (
              <Card
                key={c.id}
                className="flex flex-col justify-between overflow-hidden rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821]"
              >
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="primary" size="sm" uppercase>
                        {c.classe?.code || "Licence"}
                      </Badge>
                      <Badge variant="neutral" size="sm">
                        {c.file_name?.split(".").pop()?.toUpperCase() || "SUPPORT"}
                      </Badge>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(c.id)}
                      title={c.is_favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                      className="text-slate-300 dark:text-[#687585] hover:text-amber-500 dark:hover:text-amber-400 transition-colors p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          c.is_favorite ? "fill-amber-400 text-amber-500" : ""
                        }`}
                      />
                    </button>
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#e0511b] mb-1">
                    {c.matiere?.name}
                  </p>

                  <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug line-clamp-2 mb-2">
                    {c.title}
                  </h3>

                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-2 leading-relaxed mb-4 flex-1">
                    {c.description}
                  </p>

                  <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2 mt-auto">
                    <span className="text-xs font-medium text-[#5a6a80] dark:text-[#AAB4C0] truncate">
                      {c.professeur?.full_name || "Direction HAS"}
                    </span>

                    {c.file_url && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewingCourse(c)}
                          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 bg-[#0e2643] hover:bg-[#16355c] text-white rounded-[10px] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Consulter</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            const name = c.file_name || `${(c.title || "cours").replace(/[/\\?%*:|"<>]/g, "_")}.pdf`;
                            const proxyUrl = c.id
                              ? `/api/academic/courses/download?id=${encodeURIComponent(c.id)}&name=${encodeURIComponent(name)}`
                              : `/api/academic/courses/download?url=${encodeURIComponent(c.file_url!)}&name=${encodeURIComponent(name)}`;
                            downloadOrOpenDocument(proxyUrl, name, e);
                          }}
                          title="Télécharger une copie PDF"
                          className="w-9 h-9 inline-flex items-center justify-center bg-[#f5f7fa] dark:bg-[#1E293B] hover:bg-[#eef2f7] text-[#42526a] dark:text-[#AAB4C0] rounded-[10px] transition-colors cursor-pointer border border-[#e6ebf2] dark:border-[#263241]"
                        >
                          <Download className="w-4 h-4" strokeWidth={1.8} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Visionneuse PDF intégrée sans téléchargement obligatoire */}
        <PdfViewerModal
          isOpen={!!viewingCourse}
          onClose={() => setViewingCourse(null)}
          fileUrl={viewingCourse?.file_url || null}
          fileName={viewingCourse?.file_name}
          title={viewingCourse?.title || "Support de cours"}
          matiereName={viewingCourse?.matiere?.name}
          professeurName={viewingCourse?.professeur?.full_name}
        />
      </div>
    </DashboardLayout>
  );
}
