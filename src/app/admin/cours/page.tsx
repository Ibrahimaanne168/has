"use client";

import React, { useState, useEffect } from "react";
import {
  BookOpen, Plus, Trash2, Edit2, Download,
  CheckCircle2, X, GraduationCap, Calendar, Search, Filter,
  Upload, FileText, Eye,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Card, CardFooter } from "@/components/ui/Card";
import { Cours, Classe, Matiere, Professeur } from "@/lib/types";
import {
  getStoredCourses,
  saveCourseAndSync,
  deleteCourse,
  getStoredClasses,
  getStoredMatieres,
  getStoredProfesseurs,
  syncCoursesWithServer,
  resolveCoursePrimaryClasse,
} from "@/lib/academicStorage";
import { uploadCoursePdf } from "@/lib/courseUpload";
import { PdfViewerModal } from "@/components/ui/PdfViewerModal";
import { downloadOrOpenDocument, getCourseDownloadUrl } from "@/lib/fileDownload";

export default function AdminCoursPage() {
  const [courses, setCourses] = useState<Cours[]>([]);
  const [viewingCourse, setViewingCourse] = useState<Cours | null>(null);
  const [classes, setClasses] = useState<Classe[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [profs, setProfs] = useState<Professeur[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Cours | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClasse, setSelectedClasse] = useState("all");
  const [selectedMatiere, setSelectedMatiere] = useState("all");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Formulaire
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formProfId, setFormProfId] = useState("");
  const [formMatiereId, setFormMatiereId] = useState("");
  const [formPdfName, setFormPdfName] = useState("");
  const [formFileUrl, setFormFileUrl] = useState("");
  const [formClasses, setFormClasses] = useState<string[]>([]);

  const reloadData = () => {
    setCourses(getStoredCourses());
    const cList = getStoredClasses();
    const mList = getStoredMatieres();
    const pList = getStoredProfesseurs();
    setClasses(cList);
    setMatieres(mList);
    setProfs(pList);
    setFormProfId((prev) => prev || pList[0]?.id || "");
    setFormMatiereId((prev) => prev || mList[0]?.id || "");
  };

  useEffect(() => {
    reloadData();
    syncCoursesWithServer().then(() => reloadData());
    const handleUpdate = () => reloadData();
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", handleUpdate);
  }, []);


  const selectedProf = profs.find((p) => p.id === formProfId) || profs[0];
  const selectedMatiereObj = matieres.find((m) => m.id === formMatiereId) || matieres[0];

  const openCreateModal = () => {
    setEditingCourse(null);
    setFormTitle("");
    setFormDescription("");
    const pId = profs[0]?.id || "";
    const defaultMat = matieres[0];
    setFormProfId(pId);
    setFormMatiereId(defaultMat?.id || "");
    setFormClasses(
      defaultMat?.classes && defaultMat.classes.length > 0
        ? defaultMat.classes
        : defaultMat?.niveau === "NB"
          ? ["NB-MPI", "NB-SML", "NB-MIASS"]
          : defaultMat?.niveau === "L2"
            ? ["L2-MPI", "L2-SML", "L2-MIASS"]
            : ["L1-MPI", "L1-SML", "L1-MIASS"]
    );
    setFormPdfName("");
    setFormFileUrl("");
    setModalOpen(true);
  };

  const openEditModal = (c: Cours) => {
    setEditingCourse(c);
    setFormTitle(c.title);
    setFormDescription(c.description || "");
    setFormProfId(c.professeur_id || profs[0]?.id || "");
    const cNiveau = (c.matiere?.niveau || "").toUpperCase();
    const matchedMat =
      matieres.find((m) => String(m.id) === String(c.matiere_id)) ||
      matieres.find(
        (m) =>
          c.matiere?.code &&
          m.code.toUpperCase() === c.matiere.code.toUpperCase() &&
          (!cNiveau || (m.niveau || "L1").toUpperCase() === cNiveau)
      ) ||
      matieres.find((m) => c.matiere?.code && m.code.toUpperCase() === c.matiere.code.toUpperCase());
    setFormMatiereId(matchedMat?.id || c.matiere_id);
    const existingClasses =
      c.classes && c.classes.length > 0
        ? c.classes
        : matchedMat?.classes && matchedMat.classes.length > 0
          ? matchedMat.classes
          : c.classe?.code
            ? [c.classe.code]
            : ["L1-MPI", "L1-SML", "L1-MIASS"];
    setFormClasses(existingClasses);
    setFormPdfName(c.file_name || "");
    setFormFileUrl(c.file_url || "");
    setModalOpen(true);
  };

  const handleMatiereSelectChange = (nextMatId: string) => {
    setFormMatiereId(nextMatId);
    const mat = matieres.find((m) => String(m.id) === String(nextMatId));
    if (mat) {
      if (mat.classes && mat.classes.length > 0) setFormClasses(mat.classes);
      else if (mat.niveau === "NB") setFormClasses(["NB-MPI", "NB-SML", "NB-MIASS"]);
      else if (mat.niveau === "L2") setFormClasses(["L2-MPI", "L2-SML", "L2-MIASS"]);
      else setFormClasses(["L1-MPI", "L1-SML", "L1-MIASS"]);
    }
  };

  const toggleFormClasse = (code: string) => {
    setFormClasses((prev) =>
      prev.includes(code) ? (prev.length > 1 ? prev.filter((c) => c !== code) : prev) : [...prev, code]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading || isSaving) return;
    if (!formTitle.trim()) {
      alert("Veuillez renseigner un titre pour ce cours.");
      return;
    }
    if (!editingCourse && !formPdfName && !formFileUrl) {
      alert("Veuillez sélectionner un document PDF.");
      return;
    }

    const matiere = matieres.find((m) => String(m.id) === String(formMatiereId)) || matieres[0];
    const prof = profs.find((p) => String(p.id) === String(formProfId)) || profs[0];
    let targetClasses = formClasses.length > 0 ? formClasses : (matiere?.classes && matiere.classes.length > 0 ? matiere.classes : []);
    if (targetClasses.length === 0) {
      if (matiere?.niveau === "NB") targetClasses = ["NB-MPI", "NB-SML", "NB-MIASS"];
      else if (matiere?.niveau === "L2") targetClasses = ["L2-MPI", "L2-SML", "L2-MIASS"];
      else targetClasses = ["L1-MPI", "L1-SML", "L1-MIASS"];
    }
    const matiereLevel = targetClasses.some((tc) => tc.toUpperCase().includes("NB"))
      ? "NB"
      : targetClasses.some((tc) => tc.toUpperCase().includes("L2"))
        ? "L2"
        : targetClasses.some((tc) => tc.toUpperCase().includes("L1"))
          ? "L1"
          : matiere?.niveau || "L1";
    const completeMatiere = matiere ? { ...matiere, niveau: matiereLevel, classes: targetClasses } : undefined;
    const primaryClasse = resolveCoursePrimaryClasse(targetClasses, classes);

    const resolvedPdfName = formPdfName || (formFileUrl ? formFileUrl.split("/").pop() : `${formTitle.toLowerCase().replace(/[^a-z0-9]/g, "-")}.pdf`);

    setIsSaving(true);
    try {
      const coursePayload: Cours = editingCourse
        ? {
            ...editingCourse,
            title: formTitle,
            description: formDescription,
            matiere_id: matiere?.id || formMatiereId,
            classe_id: primaryClasse?.id || editingCourse.classe_id,
            classes: targetClasses.length > 0 ? targetClasses : (editingCourse.classes || []),
            professeur_id: prof?.id || formProfId,
            file_url:
              formFileUrl ||
              editingCourse.file_url ||
              "https://dcjfjhwdfnyiwfagfcwx.supabase.co/storage/v1/object/public/cours-supports/default-cours.pdf",
            file_name: resolvedPdfName || null,
            file_type: "application/pdf",
            external_url: null,
            matiere: completeMatiere,
            classe: primaryClasse,
            professeur: prof as any,
            updated_at: new Date().toISOString(),
          }
        : {
            id: `cr-${Date.now()}`,
            title: formTitle,
            description: formDescription,
            matiere_id: matiere?.id || formMatiereId,
            classe_id: primaryClasse?.id || "",
            classes: targetClasses,
            professeur_id: prof?.id || formProfId,
            file_url:
              formFileUrl ||
              "https://dcjfjhwdfnyiwfagfcwx.supabase.co/storage/v1/object/public/cours-supports/default-cours.pdf",
            file_name: resolvedPdfName || null,
            file_type: "application/pdf",
            file_size_bytes: null,
            external_url: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            matiere: completeMatiere,
            classe: primaryClasse,
            professeur: prof as any,
            is_favorite: false,
          };

      const syncResult = await saveCourseAndSync(coursePayload);
      if (!syncResult.synced) {
        alert(
          `Attention : le cours a été enregistré sur cet appareil mais la synchronisation serveur a échoué (${syncResult.error || "erreur réseau"}). Réessayez.`
        );
      } else {
        setSuccessMsg(
          editingCourse
            ? "Le cours a été mis à jour et synchronisé sur le serveur."
            : "Le cours a été publié avec succès pour toutes les classes concernées !"
        );
      }

      reloadData();
      setModalOpen(false);
      setTimeout(() => setSuccessMsg(null), 4000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    deleteCourse(id);
    reloadData();
    setDeleteConfirm(null);
    setSuccessMsg("Le cours a été supprimé.");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const selectedClasseObj = classes.find((c) => c.id === selectedClasse);

  const filtered = courses.filter((c) => {
    const matchSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));

    let matchClasse = true;
    if (selectedClasse !== "all" && selectedClasseObj) {
      const targetCode = selectedClasseObj.code.toUpperCase();
      const courseClasses = c.classes && c.classes.length > 0
        ? c.classes.map((cls) => cls.toUpperCase())
        : (c.matiere?.classes ? c.matiere.classes.map((cls) => cls.toUpperCase()) : []);

      matchClasse =
        c.classe_id === selectedClasse ||
        (c.classe?.code && c.classe.code.toUpperCase() === targetCode) ||
        courseClasses.includes(targetCode);
    }

    const matchMatiere =
      selectedMatiere === "all" ||
      String(c.matiere_id) === String(selectedMatiere) ||
      String(c.matiere?.id) === String(selectedMatiere) ||
      c.matiere?.code === selectedMatiere;

    return matchSearch && matchClasse && matchMatiere;
  });

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@halil-academie.com"
      matriculeOrTitle="ADM001"
      pageTitle="Cours et chapitres"
      pageSubtitle="Publiez et organisez les supports de cours officiels par classe."
    >
      <div className="space-y-5">
        {successMsg && (
          <div className="p-4 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-800/50 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">{successMsg}</p>
          </div>
        )}

        {/* Barre de recherche, filtres et bouton Publier */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5a6a80] dark:text-[#687585] absolute left-4 top-1/2 -translate-y-1/2" strokeWidth={1.8} />
            <input
              type="text"
              placeholder="Rechercher un cours..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[46px] lg:min-h-[50px] pl-11 pr-4 py-2 text-sm bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] focus:border-[#6093cb] text-[#0d1b2f] dark:text-[#F5F7FA] placeholder:text-[#5a6a80] rounded-[14px] lg:rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
            />
          </div>

          <select
            value={selectedMatiere}
            onChange={(e) => setSelectedMatiere(e.target.value)}
            className="min-h-[46px] lg:min-h-[50px] text-sm font-medium border border-[#e6ebf2] dark:border-[#263241] rounded-[14px] lg:rounded-[12px] px-4 py-2 bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 w-full lg:w-auto"
          >
            <option value="all">Toutes les matières ({matieres.length})</option>
            {matieres.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code} — {m.name} ({m.niveau || "L1"})
              </option>
            ))}
          </select>

          <select
            value={selectedClasse}
            onChange={(e) => setSelectedClasse(e.target.value)}
            className="min-h-[46px] lg:min-h-[50px] text-sm font-medium border border-[#e6ebf2] dark:border-[#263241] rounded-[14px] lg:rounded-[12px] px-4 py-2 bg-white dark:bg-[#111821] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 w-full lg:w-auto"
          >
            <option value="all">Toutes les classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          <Button
            variant="accent"
            size="md"
            leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}
            onClick={openCreateModal}
            className="w-full lg:w-auto min-h-[46px] lg:min-h-[50px] shrink-0"
          >
            Publier un cours
          </Button>
        </div>

        {/* Liste des cours ou état vide */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#111821] p-12 rounded-xl border border-dashed border-slate-300 dark:border-[#263241] text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-[#151D27] flex items-center justify-center mx-auto text-slate-400 dark:text-[#687585]">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-slate-800 dark:text-[#F5F7FA]">
              {courses.length === 0 ? "Aucun cours ou chapitre créé" : "Aucun cours trouvé"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#AAB4C0] max-w-md mx-auto">
              {courses.length === 0
                ? "Toutes les fausses données ont été supprimées. Utilisez le bouton ci-dessus pour ajouter et publier le premier cours officiel."
                : "Modifiez vos filtres de recherche."}
            </p>
            {courses.length === 0 && (
              <div className="pt-2">
                <Button
                  variant="accent"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={openCreateModal}
                >
                  Ajouter un cours maintenant
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4 sm:gap-5">
            {filtered.map((c) => (
              <Card key={c.id} className="flex flex-col justify-between overflow-hidden bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[20px] shadow-[0_2px_10px_rgba(13,27,47,0.03)] hover:border-[#cdd7e5] dark:hover:border-[#38495d] transition-all">
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    {(() => {
                      const displayClasses = (c.classes && c.classes.length > 0)
                        ? c.classes
                        : (c.matiere?.classes && c.matiere.classes.length > 0)
                          ? c.matiere.classes
                          : [c.classe?.code || "L1"];
                      return (
                        <div className="flex flex-wrap gap-1.5">
                          {displayClasses.map((cls) => (
                            <Badge key={cls} variant="primary" size="sm">
                              {cls}
                            </Badge>
                          ))}
                        </div>
                      );
                    })()}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-[#5a6a80] dark:text-[#687585] font-mono">
                        {new Date(c.created_at).toLocaleDateString("fr-FR")}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        className="w-7 h-7 flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] rounded-[8px] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer"
                        title="Modifier"
                      >
                        <Edit2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(c.id)}
                        className="w-7 h-7 flex items-center justify-center text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-[8px] transition-colors cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#e0511b] dark:text-[#f69562] mb-1">
                    {c.matiere?.name || "Matière"}
                  </p>

                  <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug line-clamp-2 mb-2">
                    {c.title}
                  </h3>

                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-2 leading-relaxed mb-4 flex-1">
                    {c.description || "Aucune description renseignée."}
                  </p>

                  <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#5a6a80] dark:text-[#AAB4C0] truncate">
                      {c.professeur?.full_name || "Direction HAS"}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {c.file_url && (
                        <>
                          <button
                            type="button"
                            onClick={() => setViewingCourse(c)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 bg-[#0e2643] hover:bg-[#16355c] text-white rounded-[10px] cursor-pointer transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.8} /> Consulter
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              const name = c.file_name || `${c.title}.pdf`;
                              downloadOrOpenDocument(getCourseDownloadUrl(c, name), name, e);
                            }}
                            title="Télécharger une copie PDF"
                            className="w-9 h-9 inline-flex items-center justify-center bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] rounded-[10px] text-[#0d1b2f] dark:text-[#F5F7FA] hover:bg-[#eef2f7] cursor-pointer"
                          >
                            <Download className="w-4 h-4" strokeWidth={1.8} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

              </Card>
            ))}
          </div>
        )}

        {/* Modal Création / Édition */}
        {modalOpen && (
          <div className="fixed inset-0 z-[90] bg-[#081729]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5">
            <div className="bg-white dark:bg-[#111821] rounded-[20px] max-w-xl w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3 shrink-0">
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

              <form onSubmit={handleSubmit} className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-3.5">
                {/* Zone dépôt fichier PDF */}
                <div className="p-3.5 rounded-[14px] border border-dashed border-[#cfd8e3] dark:border-[#263241] bg-[#f5f7fa] dark:bg-[#151D27] flex flex-col items-center gap-2 text-center">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    <Upload className="w-4 h-4 text-[#0e2643] dark:text-[#e0511b]" strokeWidth={1.8} />
                    <span>Document PDF</span>
                  </div>
                  {isUploading ? (
                    <div className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] py-1 font-medium">
                      Chargement et sauvegarde permanente du PDF...
                    </div>
                  ) : (
                    <>
                      {formPdfName && (
                        <div className="flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-1">
                          <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
                          <span className="truncate max-w-xs">{formPdfName}</span>
                        </div>
                      )}
                      <label htmlFor="admin-pdf-upload" className="cursor-pointer">
                        <span className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[12px] bg-[#0e2643] dark:bg-[#e0511b] text-white text-xs font-semibold hover:bg-[#17365d] dark:hover:bg-[#c84418] transition-colors mt-1">
                          <FileText className="w-3.5 h-3.5" strokeWidth={1.8} />
                          {formPdfName ? "Changer le fichier PDF" : "Choisir le fichier PDF"}
                        </span>
                        <input
                          id="admin-pdf-upload"
                          type="file"
                          accept=".pdf,application/pdf"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (!file.name.toLowerCase().endsWith(".pdf")) {
                              alert("Veuillez sélectionner un fichier PDF uniquement.");
                              e.target.value = "";
                              return;
                            }
                            setIsUploading(true);
                            try {
                              const uploadedUrl = await uploadCoursePdf(file);
                              setFormPdfName(file.name);
                              setFormFileUrl(uploadedUrl);
                              const cleanTitle = file.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " ").trim();
                              setFormTitle((prev) => (prev.trim() ? prev : cleanTitle));
                            } catch (err) {
                              console.error(err);
                              alert(
                                err instanceof Error
                                  ? err.message
                                  : "Erreur lors du téléversement du fichier PDF."
                              );
                            } finally {
                              setIsUploading(false);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </>
                  )}
                </div>

                <Input
                  label="Titre du cours"
                  required
                  placeholder="Ex. Chapitre 1 : Espaces Vectoriels"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mb-1.5">
                      Enseignant responsable <span className="text-[#e0511b]">*</span>
                    </label>
                    <select
                      value={formProfId}
                      onChange={(e) => setFormProfId(e.target.value)}
                      className="w-full min-h-[44px] text-xs border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                    >
                      {profs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} ({p.specialite})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mb-1.5">
                      Matière académique <span className="text-[#e0511b]">*</span>
                    </label>
                    <select
                      value={formMatiereId}
                      onChange={(e) => handleMatiereSelectChange(e.target.value)}
                      className="w-full min-h-[44px] text-xs border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                    >
                      {matieres.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.code} — {m.name} ({m.niveau || "L1"})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Classes cibles (cliquables pour cibler NB / L1 / L2 directement) */}
                <div className="p-3 bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-[#0e2643] dark:text-amber-300 flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                      Classes concernées
                    </span>
                    <div className="flex items-center gap-1">
                      {(["NB", "L1", "L2"] as const).map((niv) => {
                        const group = [`${niv}-MPI`, `${niv}-SML`, `${niv}-MIASS`];
                        const isAll = group.every((g) => formClasses.includes(g));
                        return (
                          <button
                            key={niv}
                            type="button"
                            onClick={() => setFormClasses(group)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                              isAll
                                ? "bg-[#e0511b] text-white"
                                : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#0e2643] dark:text-[#AAB4C0]"
                            }`}
                          >
                            {niv}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["NB-MPI", "NB-SML", "NB-MIASS", "L1-MPI", "L1-SML", "L1-MIASS", "L2-MPI", "L2-SML", "L2-MIASS"].map((cls) => {
                      const active = formClasses.includes(cls);
                      return (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => toggleFormClasse(cls)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                            active
                              ? "bg-[#0e2643] dark:bg-[#1E4976] text-white"
                              : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                          }`}
                        >
                          {cls}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mb-1.5">
                    Description (optionnelle)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Notes ou consignes..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full text-xs border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] p-3 bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[42px]"
                    onClick={() => setModalOpen(false)}
                  >
                    Annuler
                  </Button>
                  <Button type="submit" variant="accent" size="sm" className="min-h-[42px]" disabled={isUploading || isSaving}>
                    {isUploading ? "Téléversement..." : isSaving ? "Enregistrement..." : editingCourse ? "Enregistrer" : "Publier"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Confirmation Suppression */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-sm w-full p-5 border border-[#e6ebf2] dark:border-[#263241] text-center space-y-4">
              <div className="w-11 h-11 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-5 h-5" strokeWidth={1.8} />
              </div>
              <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                Supprimer ce cours ?
              </h3>
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed">
                Ce support sera immédiatement retiré de l&apos;espace étudiant. Cette action est irréversible.
              </p>
              <div className="flex justify-center gap-2.5 pt-2">
                <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setDeleteConfirm(null)}>
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  className="min-h-[40px]"
                  onClick={() => handleDelete(deleteConfirm)}
                >
                  Confirmer
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Visionneuse PDF intégrée sans téléchargement obligatoire */}
        <PdfViewerModal
          isOpen={!!viewingCourse}
          onClose={() => setViewingCourse(null)}
          courseId={viewingCourse?.id}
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
