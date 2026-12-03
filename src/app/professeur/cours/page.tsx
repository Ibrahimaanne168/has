"use client";

import React, { useState } from "react";
import {
  PlusCircle,
  BookOpen,
  Edit2,
  Trash2,
  Download,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  Upload,
  Calendar,
  GraduationCap,
  FileText,
  Eye,
  Star,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardFooter } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";
import { Cours, Classe, Matiere } from "@/lib/types";
import {
  getStoredCourses,
  saveCourse,
  deleteCourse,
  getStoredClasses,
  getStoredMatieres,
  syncCoursesWithServer,
  fileToDataUrl,
} from "@/lib/academicStorage";
import { PdfViewerModal } from "@/components/ui/PdfViewerModal";
import { DriveRecordingsBanner } from "@/components/cours/DriveRecordingsBanner";
import { downloadOrOpenDocument } from "@/lib/fileDownload";

export default function ProfesseurCoursPage() {
  const { prof } = useCurrentProfesseur();
  const [courses, setCourses] = useState<Cours[]>([]);
  const [viewingCourse, setViewingCourse] = useState<Cours | null>(null);
  const [classes, setClasses] = useState<Classe[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Cours | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formMatiereId, setFormMatiereId] = useState("");
  const [formPdfName, setFormPdfName] = useState("");
  const [formPdfUrl, setFormPdfUrl] = useState("");

  const reloadData = () => {
    setCourses(getStoredCourses());
    setClasses(getStoredClasses());
    setMatieres(getStoredMatieres());
  };

  React.useEffect(() => {
    reloadData();
    // Synchroniser avec le serveur Supabase au montage (permet de récupérer les cours ajoutés depuis un autre appareil)
    syncCoursesWithServer().then(() => {
      reloadData();
    });

    const handleUpdate = () => reloadData();
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", handleUpdate);
  }, []);

  // Matières enseignées par ce professeur (sans restriction préalable de classe)
  const profMatieres = React.useMemo(() => {
    if (!prof.matieres || prof.matieres.length === 0) return matieres;
    return matieres.filter((m) => {
      return prof.matieres?.some(
        (pm) =>
          pm.code?.toUpperCase() === m.code.toUpperCase() ||
          String(pm.id) === String(m.id) ||
          pm.nom.toLowerCase() === m.name.toLowerCase()
      );
    });
  }, [matieres, prof.matieres]);

  // Matière sélectionnée dans le formulaire (recherche dans toutes les matières pour éviter un mauvais aperçu)
  const currentSelectedMatiere = React.useMemo(() => {
    return (
      matieres.find((m) => String(m.id) === String(formMatiereId)) ||
      profMatieres[0] ||
      matieres[0]
    );
  }, [matieres, profMatieres, formMatiereId]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setFormTitle("");
    setFormDescription("");
    setFormMatiereId(profMatieres[0]?.id || matieres[0]?.id || "");
    setFormPdfName("");
    setFormPdfUrl("");
    setModalOpen(true);
  };

  const openEditModal = (course: Cours) => {
    setEditingCourse(course);
    setFormTitle(course.title);
    setFormDescription(course.description || "");
    const matchedMat = matieres.find(
      (m) =>
        String(m.id) === String(course.matiere_id) ||
        (course.matiere?.code && m.code.toUpperCase() === course.matiere.code.toUpperCase())
    );
    setFormMatiereId(matchedMat?.id || course.matiere_id);
    setFormPdfName(course.file_name || "");
    setFormPdfUrl(course.file_url || "");
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert("Veuillez renseigner un titre pour ce cours.");
      return;
    }
    if (!editingCourse && !formPdfName && !formPdfUrl) {
      alert("Veuillez sélectionner un fichier PDF pour ce cours.");
      return;
    }

    const matiere =
      matieres.find((m) => String(m.id) === String(formMatiereId)) ||
      profMatieres[0] ||
      matieres[0];
    const resolvedPdfName = formPdfName || `${formTitle.toLowerCase().replace(/[^a-z0-9]/g, "-")}.pdf`;

    // Classes cibles garanties (si la matière n'a pas de classes, on met les classes du niveau pour que tous les étudiants le voient)
    let targetClasses = matiere?.classes || [];
    if (!targetClasses || targetClasses.length === 0) {
      if (matiere?.niveau === "NB") {
        targetClasses = ["NB-MPI", "NB-SML", "NB-MIASS"];
      } else if (matiere?.niveau === "L2") {
        targetClasses = ["L2-MPI", "L2-SML", "L2-MIASS"];
      } else {
        targetClasses = ["L1-MPI", "L1-SML", "L1-MIASS"];
      }
    }

    const primaryClasse = classes.find((c) =>
      targetClasses.some((tc) => tc.replace(/[\s-_]/g, "").toUpperCase() === c.code.replace(/[\s-_]/g, "").toUpperCase())
    ) || classes[0];

    const matiereLevel =
      matiere?.niveau ||
      (targetClasses.some((tc) => tc.toUpperCase().includes("NB"))
        ? "NB"
        : matiere?.code?.includes("2")
          ? "L2"
          : "L1");
    const completeMatiere = matiere ? { ...matiere, niveau: matiereLevel, classes: targetClasses } : undefined;

    const defaultSupportUrl =
      "https://dcjfjhwdfnyiwfagfcwx.supabase.co/storage/v1/object/public/cours-supports/default-cours.pdf";

    if (editingCourse) {
      const updated: Cours = {
        ...editingCourse,
        title: formTitle,
        description: formDescription,
        matiere_id: matiere?.id || formMatiereId,
        classe_id: primaryClasse?.id,
        classes: targetClasses,
        file_url: formPdfUrl || editingCourse.file_url || defaultSupportUrl,
        file_name: resolvedPdfName,
        file_type: "application/pdf",
        external_url: null,
        matiere: completeMatiere,
        classe: primaryClasse,
        updated_at: new Date().toISOString(),
      };
      saveCourse(updated);
      setSuccessMsg("Le cours (document PDF) a été mis à jour avec succès.");
    } else {
      const newCourse: Cours = {
        id: `cr-${Date.now()}`,
        title: formTitle,
        description: formDescription,
        matiere_id: matiere?.id || formMatiereId,
        classe_id: primaryClasse?.id,
        classes: targetClasses,
        professeur_id: prof.id,
        file_url: formPdfUrl || defaultSupportUrl,
        file_name: resolvedPdfName,
        file_type: "application/pdf",
        file_size_bytes: 1024 * 1024 * 2,
        external_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        matiere: completeMatiere,
        classe: primaryClasse,
        professeur: {
          ...prof,
          role: "professeur" as const,
          classe_id: null,
        } as import("@/lib/types").Profile,
        is_favorite: false,
      };
      saveCourse(newCourse);
      setSuccessMsg("Le cours a été publié avec succès pour toutes les classes concernées !");
    }
    reloadData();
    setModalOpen(false);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleDelete = (courseId: string) => {
    deleteCourse(courseId);
    reloadData();
    setDeleteConfirm(null);
    setSuccessMsg("Le cours a été supprimé de votre catalogue.");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const [filterMode, setFilterMode] = useState<"all" | "mine">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMatiereFilter, setSelectedMatiereFilter] = useState("all");

  // Fonction infaillible pour déterminer si un cours appartient au professeur connecté
  const isMyCourse = (c: Cours): boolean => {
    if (!c) return false;
    const profIdMatch = Boolean(prof.id && (c.professeur_id === prof.id || c.professeur?.id === prof.id));
    const profMatriculeMatch = Boolean(
      prof.matricule &&
      (c.professeur?.matricule?.toLowerCase() === prof.matricule.toLowerCase() ||
        c.professeur_id?.toLowerCase() === prof.matricule.toLowerCase())
    );
    const profEmailMatch = Boolean(
      prof.email &&
      c.professeur?.email &&
      c.professeur.email.toLowerCase() === prof.email.toLowerCase()
    );
    const profUsernameMatch = Boolean(
      prof.username &&
      c.professeur?.username &&
      c.professeur.username.toLowerCase() === prof.username.toLowerCase()
    );
    const profNameMatch = Boolean(
      (prof.full_name && c.professeur?.full_name && c.professeur.full_name.toLowerCase().includes(prof.full_name.toLowerCase())) ||
      (prof.nom && c.professeur?.full_name && c.professeur.full_name.toLowerCase().includes(prof.nom.toLowerCase()))
    );
    const profMatiereMatch = Boolean(
      prof.matieres &&
      prof.matieres.length > 0 &&
      prof.matieres.some(
        (pm) =>
          (pm.code && c.matiere?.code && pm.code.toUpperCase() === c.matiere.code.toUpperCase()) ||
          (pm.id && c.matiere_id && String(pm.id) === String(c.matiere_id)) ||
          (pm.nom && c.matiere?.name && pm.nom.toLowerCase() === c.matiere.name.toLowerCase())
      )
    );
    return Boolean(profIdMatch || profMatriculeMatch || profEmailMatch || profUsernameMatch || profNameMatch || profMatiereMatch);
  };

  const myCourses = courses.filter(isMyCourse);

  const displayedCourses = courses.filter((c) => {
    // 1. Filtre Tous vs Mes cours
    if (filterMode === "mine" && !isMyCourse(c)) return false;

    // 2. Recherche textuelle
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const match =
        c.title.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.matiere?.name && c.matiere.name.toLowerCase().includes(q)) ||
        (c.professeur?.full_name && c.professeur.full_name.toLowerCase().includes(q));
      if (!match) return false;
    }

    // 3. Filtre par matière
    if (selectedMatiereFilter !== "all") {
      const matchMat =
        String(c.matiere_id) === String(selectedMatiereFilter) ||
        String(c.matiere?.id) === String(selectedMatiereFilter) ||
        c.matiere?.code === selectedMatiereFilter;
      if (!matchMat) return false;
    }

    return true;
  });

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      matriculeOrTitle={prof.matricule || "PROF001"}
      pageTitle="Cours et chapitres"
      pageSubtitle="Consultez le catalogue officiel et gérez vos propres supports pédagogiques."
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button
            variant="accent"
            size="md"
            onClick={openCreateModal}
            className="w-full sm:w-auto min-h-[46px]"
            leftIcon={<PlusCircle className="w-4 h-4" strokeWidth={1.8} />}
          >
            Publier un nouveau cours
          </Button>
        </div>

        {/* Message de succès */}
        {successMsg && (
          <div className="p-4 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/90 dark:border-emerald-800/40 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
            <p className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-300">{successMsg}</p>
          </div>
        )}

        {/* Espace Dépôt des Enregistrements Vidéo des cours en direct (Google Drive L1 & L2) */}
        <DriveRecordingsBanner role="professeur" variant="card" />

        {/* Barre de filtres — Page 27 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${filterMode === "all"
                ? "bg-[#0e2643] dark:bg-[#1a385c] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                }`}
            >
              <BookOpen className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Tous les cours · {courses.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("mine")}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${filterMode === "mine"
                ? "bg-[#e0511b] text-white"
                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                }`}
            >
              <Star className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Mes cours · {myCourses.length}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              placeholder="Rechercher par titre, matière..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-h-[46px] px-4 py-2 text-sm border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
            />

            <select
              value={selectedMatiereFilter}
              onChange={(e) => setSelectedMatiereFilter(e.target.value)}
              className="min-h-[46px] text-sm font-medium border border-[#e6ebf2] dark:border-[#263241] rounded-[14px] px-4 py-2 bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 w-full sm:w-auto"
            >
              <option value="all">Toutes les matières</option>
              {matieres.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} — {m.name} ({m.niveau || "L1"})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Grille des cours avec couleur distincte pour vos publications */}
        {displayedCourses.length === 0 ? (
          <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-dashed border-[#e6ebf2] dark:border-[#263241] p-12 text-center space-y-2">
            <BookOpen className="w-10 h-10 text-[#8a98ab] dark:text-[#687585] mx-auto mb-2" strokeWidth={1.6} />
            <p className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
              {filterMode === "mine"
                ? "Vous n'avez pas encore publié de cours dans ce filtre."
                : "Aucun cours ne correspond aux critères sélectionnés."}
            </p>
            <p className="text-xs text-[#5a6a80] dark:text-[#687585] mt-1">
              Cliquez sur « Publier un nouveau cours » pour déposer un support PDF.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedCourses.map((c) => {
              const isMine = isMyCourse(c);
              const displayClasses =
                c.classes && c.classes.length > 0
                  ? c.classes
                  : c.matiere?.classes && c.matiere.classes.length > 0
                    ? c.matiere.classes
                    : [c.classe?.code || "Toutes promotions"];

              return (
                <Card
                  key={c.id}
                  className={`flex flex-col overflow-hidden rounded-[18px] transition-colors bg-white dark:bg-[#111821] ${isMine
                    ? "border-[1.5px] border-[#e0511b] dark:border-[#e0511b]"
                    : "border border-[#e6ebf2] dark:border-[#263241]"
                    }`}
                >
                  <div className="p-5 flex-1 flex flex-col">
                    {/* 1. En-tête badges */}
                    <div className="flex items-center justify-between gap-1.5 flex-wrap mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="primary" size="sm" uppercase>{c.matiere?.code || "MATIÈRE"}</Badge>
                        {displayClasses.slice(0, 3).map((cls) => (
                          <Badge key={cls} variant="neutral" size="sm">{cls}</Badge>
                        ))}
                      </div>

                      {isMine ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#e0511b] text-white">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          Votre cours
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#eef2f7] dark:bg-[#1E293B] text-[#42526a] dark:text-[#AAB4C0]">
                          {c.professeur?.full_name || "Administration"}
                        </span>
                      )}
                    </div>

                    {/* 2. Catégorie matière */}
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#e0511b] dark:text-[#f69562] mb-1">
                      {c.matiere?.name}
                    </p>

                    {/* 3. Titre principal */}
                    <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] line-clamp-2 leading-snug mb-1.5">
                      {c.title}
                    </h3>

                    {c.description && (
                      <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-2 leading-relaxed flex-1 mb-3">
                        {c.description}
                      </p>
                    )}

                    {/* 4. Pied de carte intégré */}
                    <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2 mt-auto">
                      <span className={`text-xs truncate ${isMine ? "text-[#e0511b] font-semibold" : "text-[#5a6a80] dark:text-[#AAB4C0] font-medium"}`}>
                        {isMine ? "Publié par vous" : (c.professeur?.full_name || "Direction HAS")}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {c.file_url && (
                          <>
                            <button
                              type="button"
                              onClick={() => setViewingCourse(c)}
                              className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-[10px] cursor-pointer transition-colors ${isMine
                                ? "bg-[#e0511b] hover:bg-[#c84418] text-white"
                                : "bg-[#0e2643] hover:bg-[#16355c] text-white"
                                }`}
                            >
                              <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                              Consulter
                            </button>
                            <button
                              type="button"
                              onClick={(e) =>
                                downloadOrOpenDocument(
                                  c.file_url!,
                                  c.file_name || `${c.title}.pdf`,
                                  e
                                )
                              }
                              title="Télécharger le support PDF"
                              className="w-9 h-9 inline-flex items-center justify-center rounded-[10px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] cursor-pointer"
                            >
                              <Download className="w-4 h-4" strokeWidth={1.8} />
                            </button>
                          </>
                        )}

                        {isMine && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="w-9 h-9 flex items-center justify-center text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] bg-[#f5f7fa] dark:bg-[#151D27] rounded-[10px] transition-colors border border-[#e6ebf2] dark:border-[#263241] cursor-pointer"
                              title="Modifier ce cours"
                            >
                              <Edit2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirm(c.id)}
                              className="w-9 h-9 flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-[10px] transition-colors cursor-pointer"
                              title="Supprimer ce cours"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Modal Création / Édition */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-t-[24px] sm:rounded-[20px] max-w-2xl w-full max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                  {editingCourse ? "Modifier le cours" : "Publier un cours"}
                </h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
                {/* Zone dépôt fichier PDF */}
                <div className="p-5 rounded-[16px] border border-dashed border-[#cfd8e3] dark:border-[#263241] bg-[#f5f7fa] dark:bg-[#151D27] flex flex-col items-center gap-2 text-center">
                  <Upload className="w-7 h-7 text-[#0e2643] dark:text-[#e0511b]" strokeWidth={1.7} />
                  <p className="text-xs sm:text-sm font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Déposer le document du cours (PDF uniquement)
                  </p>
                  <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0]">
                    Le document est sauvegardé sur le serveur et rendu accessible à vos étudiants.
                  </p>

                  {isUploading ? (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#eef2f7] dark:bg-[#1a2431] border border-[#e6ebf2] dark:border-[#263241] text-xs font-semibold text-[#0e2643] dark:text-[#F5F7FA] mt-1">
                      <Upload className="w-4 h-4 animate-spin" strokeWidth={1.8} />
                      <span>Téléversement du fichier en cours...</span>
                    </div>
                  ) : (
                    <>
                      {formPdfName && (
                        <div className="flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-1">
                          <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
                          <span className="truncate max-w-xs">{formPdfName}</span>
                        </div>
                      )}
                      <label htmlFor="course-pdf-upload" className="cursor-pointer">
                        <span className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[12px] bg-[#0e2643] dark:bg-[#e0511b] text-white text-xs font-semibold hover:bg-[#17365d] dark:hover:bg-[#c84418] transition-colors mt-1">
                          <FileText className="w-3.5 h-3.5" strokeWidth={1.8} />
                          {formPdfName ? "Changer le fichier PDF" : "Choisir le fichier PDF"}
                        </span>
                        <input
                          id="course-pdf-upload"
                          type="file"
                          accept=".pdf,application/pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (!file.name.toLowerCase().endsWith(".pdf")) {
                                alert("Veuillez sélectionner un fichier PDF uniquement.");
                                e.target.value = "";
                                return;
                              }
                              setIsUploading(true);
                              setFormPdfName(file.name);
                              const cleanTitle = file.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " ").trim();
                              setFormTitle((prev) => (prev.trim() ? prev : cleanTitle));

                              // 1. Upload serveur permanent
                              try {
                                const fd = new FormData();
                                fd.append("file", file);
                                const res = await fetch("/api/academic/courses/upload", {
                                  method: "POST",
                                  body: fd,
                                });
                                if (res.ok) {
                                  const data = await res.json();
                                  if (data.success && data.fileUrl) {
                                    setFormPdfUrl(data.fileUrl);
                                    setIsUploading(false);
                                    e.target.value = "";
                                    return;
                                  }
                                }
                              } catch (uploadErr) {
                                console.warn("Upload serveur fallback base64:", uploadErr);
                              }

                              // 2. Fallback base64
                              try {
                                const base64 = await fileToDataUrl(file);
                                setFormPdfUrl(base64);
                              } catch {
                                setFormPdfUrl(URL.createObjectURL(file));
                              } finally {
                                setIsUploading(false);
                                e.target.value = "";
                              }
                            }
                          }}
                        />
                      </label>
                    </>
                  )}
                </div>

                <Input
                  label="Titre du cours (défini automatiquement par le PDF)"
                  required
                  placeholder="Ex. Analyse 1 — Suites et Limites"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />

                {/* Sélection directe de la matière sans avoir à choisir de classe */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Matière enseignée <span className="text-[#e0511b]">*</span>
                  </label>
                  <select
                    required
                    value={formMatiereId}
                    onChange={(e) => setFormMatiereId(e.target.value)}
                    className="w-full min-h-[44px] text-xs sm:text-sm border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                  >
                    {profMatieres.length > 0 && profMatieres.length < matieres.length ? (
                      <>
                        <optgroup label="Vos matières principales">
                          {profMatieres.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.code} — {m.name} ({m.niveau || "L1/L2"})
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Toutes les autres matières HAS">
                          {matieres
                            .filter((m) => !profMatieres.some((pm) => pm.id === m.id))
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.code} — {m.name} ({m.niveau || "L1/L2"})
                              </option>
                            ))}
                        </optgroup>
                      </>
                    ) : (
                      matieres.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.code} — {m.name} ({m.niveau || "L1/L2"})
                        </option>
                      ))
                    )}
                  </select>

                  {/* Affichage automatique des classes concernées par cette matière */}
                  {currentSelectedMatiere && (
                    <div className="p-3 bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] font-medium">
                        Classes cibles automatiques :
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(currentSelectedMatiere.classes || []).length > 0 ? (
                          currentSelectedMatiere.classes?.map((cCode) => (
                            <Badge key={cCode} variant="primary" size="sm">
                              {cCode}
                            </Badge>
                          ))
                        ) : (
                          <Badge variant="neutral" size="sm">
                            {currentSelectedMatiere.niveau ? `Niveau ${currentSelectedMatiere.niveau}` : "Toutes les promotions"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">Description académique (optionnelle)</label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Objectifs pédagogiques, prérequis et consignes de travail..."
                    className="block w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] p-3 text-xs sm:text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80] dark:placeholder-[#687585] focus:border-[#6093cb] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 transition-colors"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <Button type="button" variant="outline" size="sm" className="min-h-[42px]" onClick={() => setModalOpen(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" variant="accent" size="sm" className="min-h-[42px]" leftIcon={<Save className="w-3.5 h-3.5" strokeWidth={1.8} />}>
                    {editingCourse ? "Enregistrer" : "Publier"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal confirmation suppression */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-t-[24px] sm:rounded-[20px] max-w-sm w-full p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-red-50 dark:bg-rose-950/40 border border-red-200/80 dark:border-rose-800/40 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-rose-400" strokeWidth={1.8} />
                </div>
                <div>
                  <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Confirmer la suppression</h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-1 leading-relaxed">
                    Ce cours sera définitivement retiré du portail académique et ne sera plus accessible aux étudiants concernés.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setDeleteConfirm(null)}>Annuler</Button>
                <Button variant="danger" size="sm" className="min-h-[40px]" onClick={() => handleDelete(deleteConfirm)}>Supprimer</Button>
              </div>
            </div>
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
          professeurName={viewingCourse?.professeur?.full_name || prof?.full_name}
        />
      </div>
    </DashboardLayout>
  );
}
