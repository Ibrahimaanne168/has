"use client";

import { useEffect, useState } from "react";
import { Search, AlertCircle, Calendar, Bell, FileText, Download, Image as ImageIcon, Eye, X } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { getStoredCommuniques } from "@/lib/academicStorage";
import { Communique } from "@/lib/types";

export default function EtudiantCommuniquesPage() {
  const { user } = useCurrentUser();
  const [communiques, setCommuniques] = useState<Communique[]>([]);
  const [filterImportant, setFilterImportant] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    setCommuniques(getStoredCommuniques());
    const handleUpdate = () => setCommuniques(getStoredCommuniques());
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", handleUpdate);
  }, []);

  const filtered = communiques.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.content || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesImportant = !filterImportant || item.is_important;
    return matchesSearch && matchesImportant;
  });

  const userClasseUpper = (user.classe?.code || "").toUpperCase();
  const userNiveau = (
    user.classe?.niveau ||
    (userClasseUpper.includes("NB") ? "NB" : userClasseUpper.startsWith("L2") ? "L2" : "L1")
  ) as "L1" | "L2" | "NB";

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={userNiveau}
      pageTitle="Communiqués officiels"
      pageSubtitle="Annonces de la Direction Générale et du Secrétariat Académique HAS."
    >
      <div className="space-y-4">
        {/* Barre de recherche et filtre */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5a6a80] dark:text-[#687585] absolute left-4 top-1/2 -translate-y-1/2" strokeWidth={1.8} />
            <input
              type="text"
              placeholder="Rechercher une annonce..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[46px] lg:min-h-[50px] pl-11 pr-4 py-2 text-sm border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] rounded-[14px] lg:rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => setFilterImportant(!filterImportant)}
            className={`min-h-[46px] lg:min-h-[50px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[14px] lg:rounded-[12px] text-xs font-semibold border transition-colors cursor-pointer ${filterImportant
              ? "bg-[#e0511b] border-[#e0511b] text-white"
              : "bg-white dark:bg-[#111821] border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0]"
              }`}
          >
            <AlertCircle className="w-4 h-4" strokeWidth={1.8} />
            <span>Important uniquement</span>
          </button>
        </div>

        {/* Liste des communiqués ou état vide */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-dashed border-[#e6ebf2] dark:border-[#263241] p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#8a98ab] dark:text-[#687585] mx-auto" strokeWidth={1.6} />
            <p className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              {communiques.length === 0
                ? "Aucun communiqué officiel pour le moment"
                : "Aucun résultat correspondant"}
            </p>
            <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-sm mx-auto">
              {communiques.length === 0
                ? "L'administration publiera les notes de service, annonces pédagogiques et informations d'examens ici."
                : "Modifiez vos filtres ou réinitialisez la recherche."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const isImage = Boolean(
                item.file_url &&
                (item.file_url.startsWith("data:image") ||
                  /\.(jpg|jpeg|png|webp|gif)$/i.test(item.file_name || "") ||
                  /\.(jpg|jpeg|png|webp|gif)$/i.test(item.file_url || ""))
              );

              return (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-[#111821] rounded-[20px] border p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] transition-colors ${item.is_important
                    ? "border-amber-300/80 dark:border-amber-500/40 border-l-4 border-l-[#e0511b]"
                    : "border-[#e6ebf2] dark:border-[#263241]"
                    }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {item.is_important && (
                        <Badge variant="accent" size="sm" uppercase>
                          Important
                        </Badge>
                      )}
                      <span className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] font-semibold">
                        Émis par : {item.published_by || "Direction Générale HAS"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#8a98ab] dark:text-[#687585]">
                      <Calendar className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>
                        {new Date(item.created_at).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  <h2 className="font-serif text-base sm:text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA] mb-2 leading-snug">
                    {item.title}
                  </h2>

                  {item.content && (
                    <p className="text-xs sm:text-sm text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed whitespace-pre-line mb-4">
                      {item.content}
                    </p>
                  )}

                  {/* Fichier joint : Image ou PDF */}
                  {item.file_url && (
                    <div className="mt-4 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                      {isImage ? (
                        <div className="space-y-2.5">
                          <div
                            onClick={() => setPreviewImage({ url: item.file_url!, title: item.title })}
                            className="relative max-w-md max-h-72 rounded-[14px] overflow-hidden border border-[#e6ebf2] dark:border-[#263241] cursor-pointer group bg-[#f5f7fa] dark:bg-[#151D27] flex items-center justify-center"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.file_url}
                              alt={item.title}
                              className="max-h-72 w-full object-contain group-hover:scale-[1.02] transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-[#081729]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-semibold">
                              <Eye className="w-4 h-4" strokeWidth={1.8} /> Cliquer pour agrandir
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <a
                              href={item.file_url}
                              download={item.file_name || `${(item.title || "communique").replace(/[/\\?%*:|"<>]/g, "_")}.jpg`}
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#0e2643] dark:bg-[#e0511b] hover:bg-[#17365d] dark:hover:bg-[#c84418] text-white text-xs font-semibold transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" strokeWidth={1.8} /> Télécharger l&apos;affiche
                            </a>
                            <span className="text-[11px] text-[#8a98ab] dark:text-[#687585] font-mono truncate max-w-xs">
                              {item.file_name || "Affiche officielle"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3 p-3 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] max-w-md">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-[10px] bg-[#fdf1eb] dark:bg-rose-950/40 text-[#e0511b] dark:text-rose-400 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" strokeWidth={1.8} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                                {item.file_name || `${item.title}.pdf`}
                              </p>
                              <span className="text-[10px] text-[#5a6a80] dark:text-[#687585]">Document officiel PDF</span>
                            </div>
                          </div>
                          <a
                            href={item.file_url}
                            download={item.file_name || `${(item.title || "communique").replace(/[/\\?%*:|"<>]/g, "_")}.pdf`}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#0e2643] dark:bg-[#e0511b] hover:bg-[#17365d] dark:hover:bg-[#c84418] text-white text-xs font-semibold transition-colors shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" strokeWidth={1.8} /> PDF
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Modal plein écran pour l'image */}
        {previewImage && (
          <div
            className="fixed inset-0 z-50 bg-[#081729]/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setPreviewImage(null)}
          >
            <div className="relative max-w-4xl w-full sm:w-auto max-h-[90dvh] bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] overflow-hidden border border-[#e6ebf2] dark:border-[#263241] flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#e6ebf2] dark:border-[#263241]">
                <span className="font-serif text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">{previewImage.title}</span>
                <button
                  onClick={() => setPreviewImage(null)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
              <div className="p-3 max-h-[80dvh] overflow-auto flex items-center justify-center bg-[#f5f7fa] dark:bg-[#0B0F14]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewImage.url}
                  alt={previewImage.title}
                  className="max-h-[74dvh] w-auto object-contain rounded-[12px]"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
