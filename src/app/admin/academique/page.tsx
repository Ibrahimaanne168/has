"use client";

import React, { useState, useEffect } from "react";
import {
  Sliders, Plus, Trash2, Edit2, BookOpen, Building, Zap, TrendingUp,
  CheckCircle2, AlertCircle, X, Save, Cpu,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Filiere, Classe, Matiere, Professeur } from "@/lib/types";
import {
  getStoredFilieres,
  saveFiliere,
  deleteFiliere,
  getStoredClasses,
  saveClasse,
  deleteClasse,
  getStoredMatieres,
  saveMatiere,
  deleteMatiere,
  getNextMatiereCode,
  getStoredProfesseurs,
} from "@/lib/academicStorage";

const FILIERE_ICONS: Record<string, React.ReactNode> = {
  MPI: <Cpu className="w-5 h-5" />,
  SML: <Building className="w-5 h-5" />,
  MIASS: <TrendingUp className="w-5 h-5" />,
};

export default function AdminAcademiquePage() {
  const [tab, setTab] = useState<"filieres" | "classes" | "matieres">("filieres");
  const [matiereLevelFilter, setMatiereLevelFilter] = useState<"ALL" | "NB" | "L1" | "L2">("ALL");
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [classes, setClasses] = useState<Classe[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [profs, setProfs] = useState<Professeur[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; type: string; name: string } | null>(null);

  // Modals création
  const [filiereModal, setFiliereModal] = useState(false);
  const [classeModal, setClasseModal] = useState(false);
  const [matiereModal, setMatiereModal] = useState(false);

  // Form states
  const [filiereCode, setFiliereCode] = useState("");
  const [filiereName, setFiliereName] = useState("");
  const [filiereDesc, setFiliereDesc] = useState("");

  const [classeCode, setClasseCode] = useState("");
  const [classeName, setClasseName] = useState("");
  const [classeNiveau, setClasseNiveau] = useState<"L1" | "L2" | "NB">("L1");
  const [classeFiliereId, setClasseFiliereId] = useState("");

  // Matière : nom, niveau (NB, L1 ou L2), semestre, professeur assigné et classes concernées
  const [autoMatiereCode, setAutoMatiereCode] = useState("MAT001");
  const [matiereName, setMatiereName] = useState("");
  const [matiereNiveau, setMatiereNiveau] = useState<"NB" | "L1" | "L2">("L1");
  const [matiereSemestre, setMatiereSemestre] = useState<"S1" | "S2" | "S3" | "S4">("S1");
  const [matiereProfId, setMatiereProfId] = useState<string>("");
  const [matiereClasses, setMatiereClasses] = useState<string[]>(["L1-MPI", "L1-SML", "L1-MIASS"]);

  // Edit matière
  const [editMatiereId, setEditMatiereId] = useState<string | null>(null);
  const [editMatiereModal, setEditMatiereModal] = useState(false);

  const getDefaultClassesForNiveau = (niv: "NB" | "L1" | "L2") => {
    const targetCls = classes.filter((c) => c.niveau === niv).map((c) => c.code);
    if (targetCls.length > 0) return targetCls;
    if (niv === "NB") return ["NB-MPI", "NB-SML", "NB-MIASS"];
    if (niv === "L2") return ["L2-MPI", "L2-SML", "L2-MIASS"];
    return ["L1-MPI", "L1-SML", "L1-MIASS"];
  };

  const openAddMatiereModal = (targetNiveau?: "NB" | "L1" | "L2") => {
    const niv: "NB" | "L1" | "L2" = targetNiveau || "L1";
    const nextCode = getNextMatiereCode();
    setAutoMatiereCode(nextCode);
    setMatiereName("");
    setMatiereNiveau(niv);
    setMatiereSemestre(niv === "L2" ? "S3" : "S1");
    setMatiereProfId("");
    setMatiereClasses(getDefaultClassesForNiveau(niv));
    setMatiereModal(true);
  };

  const handleNiveauChange = (newNiv: "NB" | "L1" | "L2") => {
    setMatiereNiveau(newNiv);
    setMatiereSemestre(newNiv === "L2" ? "S3" : "S1");
    setMatiereClasses(getDefaultClassesForNiveau(newNiv));
  };

  const openEditMatiere = (m: Matiere) => {
    setEditMatiereId(m.id);
    setAutoMatiereCode(m.code);
    setMatiereName(m.name);
    const isNB = m.niveau === "NB" || (m.classes || []).some((c) => c.startsWith("NB"));
    const isL2 = m.niveau === "L2" || (m.classes || []).some((c) => c.startsWith("L2"));
    const niv: "NB" | "L1" | "L2" = isNB ? "NB" : isL2 ? "L2" : "L1";
    setMatiereNiveau(niv);
    const validSem = (m.semestre === "S1" || m.semestre === "S2" || m.semestre === "S3" || m.semestre === "S4")
      ? m.semestre
      : (niv === "L2" ? "S3" : "S1");
    setMatiereSemestre(validSem);
    setMatiereProfId(m.professeur_id || m.professeur?.id || "");
    setMatiereClasses(m.classes || getDefaultClassesForNiveau(niv));
    setEditMatiereModal(true);
  };

  const handleSaveEditMatiere = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matiereName.trim() || !editMatiereId) return;
    if (matiereClasses.length === 0) {
      alert("Veuillez sélectionner au moins une classe concernée.");
      return;
    }
    const levelsUsed = new Set(
      matiereClasses.map((c) => (c.startsWith("NB") ? "NB" : c.startsWith("L2") ? "L2" : "L1"))
    );
    if (levelsUsed.size > 1) {
      alert("Impossible de mélanger NB, Licence 1 et Licence 2 dans une même matière.");
      return;
    }

    const existing = matieres.find((m) => m.id === editMatiereId);
    const assignedProf = profs.find((p) => p.id === matiereProfId);
    const updated: Matiere = {
      ...(existing as Matiere),
      name: matiereName.trim(),
      classes: matiereClasses,
      niveau: matiereNiveau,
      semestre: matiereSemestre,
      professeur_id: matiereProfId || null,
      professeur: assignedProf || null,
    };
    saveMatiere(updated);
    reloadData();
    setEditMatiereModal(false);
    setEditMatiereId(null);
    showSuccess(`Matière "${updated.name}" (${updated.code}) mise à jour avec succès.`);
  };

  const reloadData = () => {
    const fList = getStoredFilieres();
    const cList = getStoredClasses();
    const mList = getStoredMatieres();
    const pList = getStoredProfesseurs();
    setFilieres(fList);
    setClasses(cList);
    setMatieres(mList);
    setProfs(pList);
    if (!classeFiliereId && fList.length > 0) setClasseFiliereId(fList[0].id);
  };

  useEffect(() => {
    reloadData();
    const handleUpdate = () => reloadData();
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", handleUpdate);
  }, []);

  const showSuccess = (msg: string) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(null), 3500); };

  const handleCreateFiliere = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filiereCode.trim() || !filiereName.trim()) return;
    const newF: Filiere = {
      id: `filiere-${Date.now()}`,
      code: filiereCode.toUpperCase().trim(),
      name: filiereName.trim(),
      description: filiereDesc.trim() || "Filière académique d'excellence.",
      cycle: "Licence",
      duration_years: 3,
      icon: "cpu",
    };
    saveFiliere(newF);
    reloadData();
    setFiliereModal(false);
    setFiliereCode(""); setFiliereName(""); setFiliereDesc("");
    showSuccess(`La filière ${newF.code} a été ajoutée.`);
  };

  const handleCreateClasse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classeCode.trim() || !classeName.trim()) return;
    const newC: Classe = {
      id: `cls-${Date.now()}`,
      filiere_id: classeFiliereId || filieres[0]?.id || "",
      code: classeCode.toUpperCase().trim(),
      name: classeName.trim(),
      niveau: classeNiveau,
      annee_scolaire: "2024-2025",
    };
    saveClasse(newC);
    reloadData();
    setClasseModal(false);
    setClasseCode(""); setClasseName("");
    showSuccess(`La classe ${newC.code} (${newC.niveau}) a été ajoutée.`);
  };

  const handleCreateMatiere = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matiereName.trim()) return;
    if (matiereClasses.length === 0) {
      alert("Veuillez sélectionner au moins une classe concernée par cette matière.");
      return;
    }
    const levelsUsed = new Set(
      matiereClasses.map((c) => (c.startsWith("NB") ? "NB" : c.startsWith("L2") ? "L2" : "L1"))
    );
    if (levelsUsed.size > 1) {
      alert("Impossible de mélanger NB, Licence 1 et Licence 2 dans une même matière.");
      return;
    }

    const assignedCode = autoMatiereCode || getNextMatiereCode();
    const assignedProf = profs.find((p) => p.id === matiereProfId);

    const newM: Matiere = {
      id: `mat-${Date.now()}`,
      filiere_id: filieres[0]?.id || "",
      code: assignedCode,
      name: matiereName.trim(),
      coefficient: 3,
      credits_ects: 5,
      classes: matiereClasses,
      niveau: matiereNiveau,
      semestre: matiereSemestre,
      professeur_id: matiereProfId || null,
      professeur: assignedProf || null,
      description: `Matière ${matiereName.trim()} pour le niveau ${matiereNiveau}.`,
    };
    saveMatiere(newM);
    reloadData();
    setMatiereModal(false);
    setMatiereName("");
    showSuccess(`La matière « ${newM.name} » a été ajoutée avec le code ${newM.code}.`);
  };

  const handleDeleteFiliere = (id: string) => {
    deleteFiliere(id);
    reloadData();
    setDeleteConfirm(null);
    showSuccess("La filière a été supprimée définitivement.");
  };

  const handleDeleteClasse = (id: string) => {
    deleteClasse(id);
    reloadData();
    setDeleteConfirm(null);
    showSuccess("La classe a été supprimée définitivement.");
  };

  const handleDeleteMatiere = (id: string) => {
    deleteMatiere(id);
    reloadData();
    setDeleteConfirm(null);
    showSuccess("La matière a été supprimée définitivement.");
  };

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@halil-academie.com"
      matriculeOrTitle="ADM001"
      pageTitle="Filières et matières"
      pageSubtitle="Filières, classes et modules NB, L1 et L2."
    >
      <div className="space-y-5">

        {successMsg && (
          <div className="p-4 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">{successMsg}</p>
          </div>
        )}

        {/* Onglets pilules */}
        <div className="flex flex-wrap gap-2">
          {([
            ["filieres", `Filières · ${filieres.length}`],
            ["classes", `Classes · ${classes.length}`],
            ["matieres", `Matières · ${matieres.length}`],
          ] as const).map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === key
                  ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                  : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f]"
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* === FILIÈRES === */}
        {tab === "filieres" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                variant="accent"
                size="md"
                onClick={() => setFiliereModal(true)}
                leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}
                className="w-full sm:w-auto min-h-[46px]"
              >
                Ajouter une filière
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filieres.map((f) => (
                <div key={f.id} className="bg-white dark:bg-[#111821] p-5 rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/30 dark:hover:border-[#38495d] transition-colors">
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/40 font-mono text-[11px] font-bold text-[#c2410c] dark:text-[#f69562]">
                      {f.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ id: f.id, type: "filiere", name: f.name })}
                      className="w-9 h-9 flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 rounded-[10px] cursor-pointer transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                  </div>
                  <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA]">{f.name}</h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] leading-relaxed mt-1.5">{f.description}</p>
                  <div className="mt-3 pt-3 border-t border-[#e6ebf2] dark:border-[#263241] text-[11px] font-medium text-[#5a6a80] dark:text-[#687585]">{f.cycle}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === CLASSES === */}
        {tab === "classes" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button variant="accent" size="md" onClick={() => setClasseModal(true)} leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />} className="w-full sm:w-auto min-h-[46px]">
                Ajouter une classe
              </Button>
            </div>
            <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#151D27] border-b border-slate-200 dark:border-[#263241]">
                    {["Code", "Nom de la classe", "Niveau", "Filière", "Année", "Actions"].map((h) => (
                      <th key={h} className="text-left text-xs font-bold text-slate-500 dark:text-[#AAB4C0] uppercase tracking-wider px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#263241]">
                  {classes.map((cls) => {
                    const filiere = filieres.find((f) => f.id === cls.filiere_id);
                    return (
                      <tr key={cls.id} className="hover:bg-slate-50/50 dark:hover:bg-[#151D27]/50">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#0f2744] dark:text-[#F5F7FA]">{cls.code}</td>
                        <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-[#F5F7FA]">{cls.name}</td>
                        <td className="px-4 py-3"><Badge variant="primary" size="sm">{cls.niveau}</Badge></td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-[#AAB4C0]">{filiere?.code || "MPI"}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-[#687585]">{cls.annee_scolaire}</td>
                        <td className="px-4 py-3">
                          <button onClick={() => setDeleteConfirm({ id: cls.id, type: "classe", name: cls.name })} className="p-1.5 text-slate-400 dark:text-[#AAB4C0] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* === MATIÈRES NB / L1 / L2 === */}
        {tab === "matieres" && (() => {
          const getMatiereLevel = (m: Matiere): "NB" | "L1" | "L2" => {
            if (m.niveau === "NB" || (m.classes || []).some((c) => c.startsWith("NB"))) return "NB";
            if (m.niveau === "L2" || (m.classes || []).some((c) => c.startsWith("L2"))) return "L2";
            return "L1";
          };
          const countNB = matieres.filter((m) => getMatiereLevel(m) === "NB").length;
          const countL1 = matieres.filter((m) => getMatiereLevel(m) === "L1").length;
          const countL2 = matieres.filter((m) => getMatiereLevel(m) === "L2").length;

          const filteredMatieres = matieres.filter((m) => {
            if (matiereLevelFilter === "ALL") return true;
            return getMatiereLevel(m) === matiereLevelFilter;
          });

          const addTargetLevel: "NB" | "L1" | "L2" =
            matiereLevelFilter === "ALL" ? "NB" : matiereLevelFilter;

          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {([
                    { id: "ALL" as const, label: `Tous (${matieres.length})` },
                    { id: "NB" as const, label: `NB (${countNB})` },
                    { id: "L1" as const, label: `L1 (${countL1})` },
                    { id: "L2" as const, label: `L2 (${countL2})` },
                  ]).map((lv) => (
                    <button
                      key={lv.id}
                      type="button"
                      onClick={() => setMatiereLevelFilter(lv.id)}
                      className={`min-h-[36px] px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        matiereLevelFilter === lv.id
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white"
                          : "bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]"
                      }`}
                    >
                      {lv.label}
                    </button>
                  ))}
                </div>
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => openAddMatiereModal(addTargetLevel)}
                  leftIcon={<Plus className="w-4 h-4" strokeWidth={1.8} />}
                  className="w-full sm:w-auto min-h-[42px]"
                >
                  Ajouter une matière
                </Button>
              </div>

              {/* Cartes Mobile */}
              <div className="md:hidden space-y-2.5">
                {filteredMatieres.map((m) => {
                  const mLevel = getMatiereLevel(m);
                  const displayClasses = m.classes && m.classes.length > 0 ? m.classes : [`${mLevel}-MPI`];
                  const profItem = m.professeur || profs.find((p) => p.id === m.professeur_id);
                  return (
                    <div
                      key={`mob-mat-${m.id}`}
                      className="bg-white dark:bg-[#111821] p-4 rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#e0521c]">{m.code}</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] text-[10px] font-semibold">
                              {mLevel}
                            </span>
                          </div>
                          <h3 className="font-serif text-[16px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug mt-0.5">
                            {m.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditMatiere(m)}
                            className="w-8 h-8 flex items-center justify-center rounded-[9px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0]"
                            title="Modifier"
                          >
                            <Edit2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm({ id: m.id, type: "matiere", name: m.name })}
                            className="w-8 h-8 flex items-center justify-center rounded-[9px] bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs">
                        <span className="text-[#5a6a80] dark:text-[#AAB4C0]">Enseignant : </span>
                        {profItem ? (
                          <span className="font-semibold text-[#0e2643] dark:text-[#F5F7FA]">{profItem.full_name}</span>
                        ) : (
                          <span className="italic text-slate-400">Non assigné</span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {displayClasses.map((cCode) => (
                          <span
                            key={cCode}
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              cCode.startsWith("NB")
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : "bg-[#eef2f7] text-[#0e2643] dark:bg-[#151D27] dark:text-[#AAB4C0]"
                            }`}
                          >
                            {cCode}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tableau Desktop */}
              <div className="hidden md:block bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] shadow-[0_2px_10px_rgba(13,27,47,0.03)] overflow-hidden">
                <div className="overflow-x-auto max-h-[72vh]">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10 bg-[#f5f7fa] dark:bg-[#151D27] border-b border-[#e6ebf2] dark:border-[#263241]">
                      <tr>
                        {["Code", "Intitulé de la matière", "Enseignant", "Classes concernées", "Actions"].map((h) => (
                          <th key={h} className="text-left text-xs font-bold text-[#5a6a80] dark:text-[#AAB4C0] uppercase tracking-wider px-5 py-3.5">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e6ebf2] dark:divide-[#263241]">
                      {filteredMatieres.map((m) => {
                        const mLevel = getMatiereLevel(m);
                        const displayClasses = m.classes && m.classes.length > 0 ? m.classes : [`${mLevel}-MPI`];
                        const profItem = m.professeur || profs.find((p) => p.id === m.professeur_id);
                        return (
                          <tr key={m.id} className="group hover:bg-slate-50/70 dark:hover:bg-[#151D27]/60 transition-colors">
                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#e0521c]">
                              <span>{m.code}</span>
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA] font-sans text-[10px] font-semibold">
                                {mLevel}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-sm font-medium text-slate-900 dark:text-[#F5F7FA] max-w-xs">{m.name}</td>
                            <td className="px-5 py-3.5">
                              {profItem ? (
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold text-slate-900 dark:text-[#F5F7FA]">{profItem.full_name}</span>
                                  <span className="text-[10px] text-[#e0521c] font-semibold">{profItem.specialite}</span>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-[#687585] italic">Non assigné</span>
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {displayClasses.map((cCode) => (
                                  <span
                                    key={cCode}
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold text-white ${
                                      cCode.startsWith("NB")
                                        ? "bg-emerald-600 dark:bg-emerald-700"
                                        : mLevel === "L2"
                                        ? "bg-[#e0521c]"
                                        : "bg-[#0f2744] dark:bg-[#1E4976]"
                                    }`}
                                  >
                                    {cCode}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-1 lg:opacity-65 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 transition-opacity">
                                <button onClick={() => openEditMatiere(m)} className="p-1.5 text-slate-400 dark:text-[#AAB4C0] hover:text-[#0f2744] dark:hover:text-[#F5F7FA] hover:bg-blue-50 dark:hover:bg-[#151D27] rounded-lg cursor-pointer" title="Modifier"><Edit2 className="w-4 h-4" /></button>
                                <button onClick={() => setDeleteConfirm({ id: m.id, type: "matiere", name: m.name })} className="p-1.5 text-slate-400 dark:text-[#AAB4C0] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Modal Créer Filière */}
        {filiereModal && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-md w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">Ajouter une filière</h3>
                <button
                  onClick={() => setFiliereModal(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
              <form onSubmit={handleCreateFiliere} className="p-5 overflow-y-auto space-y-4">
                <Input label="Code de la filière" required placeholder="Ex. MPI, SML, MIASS..." value={filiereCode} onChange={(e) => setFiliereCode(e.target.value)} />
                <Input label="Nom complet" required placeholder="Ex. Mathématiques, Physique et Informatique" value={filiereName} onChange={(e) => setFiliereName(e.target.value)} />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">Description</label>
                  <textarea rows={3} value={filiereDesc} onChange={(e) => setFiliereDesc(e.target.value)} placeholder="Objectifs et compétences..." className="w-full text-sm border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] rounded-[12px] p-3 focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]" />
                </div>
                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <Button type="button" variant="outline" size="sm" className="min-h-[42px]" onClick={() => setFiliereModal(false)}>Annuler</Button>
                  <Button type="submit" variant="accent" size="sm" className="min-h-[42px]">Créer</Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Créer Classe */}
        {classeModal && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-md w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">Ajouter une classe</h3>
                <button
                  onClick={() => setClasseModal(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
              <form onSubmit={handleCreateClasse} className="p-5 overflow-y-auto space-y-4">
                <Input label="Code de la classe" required placeholder="Ex. L1-MPI, L2-SML..." value={classeCode} onChange={(e) => setClasseCode(e.target.value)} />
                <Input label="Intitulé officiel" required placeholder="Ex. Licence 1 — MPI" value={classeName} onChange={(e) => setClasseName(e.target.value)} />
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">Niveau</label>
                    <select value={classeNiveau} onChange={(e) => setClasseNiveau(e.target.value as any)} className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] rounded-[12px] px-3.5 focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25">
                      <option value="NB">Nouveaux Bacheliers (NB)</option>
                      <option value="L1">Licence 1 (L1)</option>
                      <option value="L2">Licence 2 (L2)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">Filière</label>
                    <select value={classeFiliereId} onChange={(e) => setClasseFiliereId(e.target.value)} className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] rounded-[12px] px-3.5 focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25">
                      {filieres.map((f) => <option key={f.id} value={f.id}>{f.code}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <Button type="button" variant="outline" size="sm" className="min-h-[42px]" onClick={() => setClasseModal(false)}>Annuler</Button>
                  <Button type="submit" variant="accent" size="sm" className="min-h-[42px]">Créer</Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Créer Matière */}
        {matiereModal && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-lg w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">Ajouter une matière</h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">Intitulé et sélection des classes concernées</p>
                </div>
                <button
                  onClick={() => setMatiereModal(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              <form onSubmit={handleCreateMatiere} className="p-5 overflow-y-auto space-y-4">
                {/* Code matière attribué automatiquement */}
                <div className="flex items-center justify-between p-3.5 bg-[#f5f7fa] dark:bg-[#151D27] rounded-[12px] border border-[#e6ebf2] dark:border-[#263241]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5a6a80] dark:text-[#AAB4C0] block mb-0.5">Code attribué</span>
                    <span className="font-mono text-base font-bold text-[#e0511b]">{autoMatiereCode}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                    Automatique
                  </span>
                </div>

                {/* Nom de la matière */}
                <Input
                  label="Nom de la matière"
                  required
                  placeholder="Ex. Algèbre Linéaire, Programmation Web, Électricité..."
                  value={matiereName}
                  onChange={(e) => setMatiereName(e.target.value)}
                />

                {/* Choix du niveau académique */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Niveau d&apos;enseignement <span className="text-[#e0511b]">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleNiveauChange("NB")}
                      className={`min-h-[42px] flex items-center justify-center px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                        matiereNiveau === "NB"
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                          : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0]"
                      }`}
                    >
                      <span>NB</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNiveauChange("L1")}
                      className={`min-h-[42px] flex items-center justify-center px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                        matiereNiveau === "L1"
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                          : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0]"
                      }`}
                    >
                      <span>Licence 1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNiveauChange("L2")}
                      className={`min-h-[42px] flex items-center justify-center px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                        matiereNiveau === "L2"
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                          : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0]"
                      }`}
                    >
                      <span>Licence 2</span>
                    </button>
                  </div>
                </div>

                {/* Choix de l'enseignant responsable */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Enseignant responsable
                  </label>
                  <select
                    value={matiereProfId}
                    onChange={(e) => setMatiereProfId(e.target.value)}
                    className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] rounded-[12px] px-3.5 focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                  >
                    <option value="">— Non assigné / Choisir un enseignant —</option>
                    {profs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}{p.specialite ? ` (${p.specialite})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Semestre d'enseignement */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Semestre d&apos;enseignement <span className="text-[#e0511b]">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-[#5a6a80] dark:text-[#AAB4C0]">
                      {matiereNiveau === "NB" ? "Session NB" : matiereNiveau === "L1" ? "L1 : S1 ou S2" : "L2 : S3 ou S4"}
                    </span>
                  </div>

                  {matiereNiveau !== "L2" ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S1")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S1"
                            ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 1 (S1)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S2")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S2"
                            ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 2 (S2)</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S3")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S3"
                            ? "bg-[#e0511b] text-white border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 3 (S3)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S4")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S4"
                            ? "bg-[#e0511b] text-white border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 4 (S4)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Classes concernées strictement filtrées selon le niveau */}
                <div className="space-y-2 pt-2 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Classes concernées ({matiereNiveau}) <span className="text-[#e0511b]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const available = classes.filter((c) => c.niveau === matiereNiveau).map((c) => c.code);
                        setMatiereClasses(available.length > 0 ? available : (matiereNiveau === "L1" ? ["L1-MPI", "L1-SML", "L1-MIASS"] : ["L2-MPI", "L2-SML", "L2-MIASS"]));
                      }}
                      className="text-[11px] font-semibold text-[#e0511b] hover:underline cursor-pointer"
                    >
                      Tout sélectionner
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] rounded-[12px]">
                    {classes
                      .filter((cls) => cls.niveau === matiereNiveau)
                      .map((cls) => {
                        const checked = matiereClasses.includes(cls.code);
                        return (
                          <label
                            key={cls.id}
                            className={`flex items-center gap-2 p-2.5 rounded-[10px] border text-xs font-medium cursor-pointer transition-colors ${
                              checked
                                ? "bg-white dark:bg-[#111821] border-[#0e2643] dark:border-[#e0511b] text-[#0e2643] dark:text-[#F5F7FA] font-bold"
                                : "border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-white/60 dark:hover:bg-[#192535]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setMatiereClasses([...matiereClasses, cls.code]);
                                } else {
                                  setMatiereClasses(matiereClasses.filter((c) => c !== cls.code));
                                }
                              }}
                              className="rounded border-[#cfd8e3] dark:border-[#263241] text-[#0e2643] dark:text-[#e0511b] focus:ring-[#0e2643]"
                            />
                            <span>{cls.code}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <Button type="button" variant="outline" size="sm" className="min-h-[42px]" onClick={() => setMatiereModal(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" variant="accent" size="sm" className="min-h-[42px]" disabled={!matiereName.trim() || matiereClasses.length === 0}>
                    Ajouter
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Suppression */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-sm w-full p-5 border border-[#e6ebf2] dark:border-[#263241] space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-800/50 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" strokeWidth={1.8} />
                </div>
                <div>
                  <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Supprimer « {deleteConfirm.name} »</h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-1 leading-relaxed">Cette action est irréversible et peut affecter les étudiants et cours associés.</p>
                </div>
              </div>
              <div className="border-t border-[#e6ebf2] dark:border-[#263241] pt-3 flex justify-end gap-2.5">
                <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setDeleteConfirm(null)}>Annuler</Button>
                <Button variant="danger" size="sm" className="min-h-[40px]" onClick={() => {
                  if (deleteConfirm.type === "filiere") handleDeleteFiliere(deleteConfirm.id);
                  else if (deleteConfirm.type === "classe") handleDeleteClasse(deleteConfirm.id);
                  else handleDeleteMatiere(deleteConfirm.id);
                }}>Supprimer</Button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Modifier Matière */}
        {editMatiereModal && (
          <div className="fixed inset-0 z-50 bg-[#081729]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-[#111821] rounded-t-[24px] sm:rounded-[20px] max-w-lg w-full border border-[#e6ebf2] dark:border-[#263241] max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">Modifier la matière</h3>
                  <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">Intitulé et classes concernées</p>
                </div>
                <button
                  onClick={() => setEditMatiereModal(false)}
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0e2643] dark:hover:text-[#F5F7FA] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              <form onSubmit={handleSaveEditMatiere} className="p-5 overflow-y-auto space-y-4">
                {/* Code matière */}
                <div className="flex items-center justify-between p-3.5 bg-[#f5f7fa] dark:bg-[#151D27] rounded-[12px] border border-[#e6ebf2] dark:border-[#263241]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5a6a80] dark:text-[#AAB4C0] block mb-0.5">Code matière</span>
                    <span className="font-mono text-base font-bold text-[#e0511b]">{autoMatiereCode}</span>
                  </div>
                  <span className="text-xs text-[#8a98ab] dark:text-[#687585] font-medium">Identifiant unique</span>
                </div>

                <Input
                  label="Nom de la matière"
                  required
                  placeholder="Ex. Algèbre Linéaire"
                  value={matiereName}
                  onChange={(e) => setMatiereName(e.target.value)}
                />

                {/* Niveau académique */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Niveau d&apos;enseignement <span className="text-[#e0511b]">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleNiveauChange("NB")}
                      className={`min-h-[42px] flex items-center justify-center px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                        matiereNiveau === "NB"
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                          : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0]"
                      }`}
                    >
                      <span>NB</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNiveauChange("L1")}
                      className={`min-h-[42px] flex items-center justify-center px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                        matiereNiveau === "L1"
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                          : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0]"
                      }`}
                    >
                      <span>Licence 1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNiveauChange("L2")}
                      className={`min-h-[42px] flex items-center justify-center px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                        matiereNiveau === "L2"
                          ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                          : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0]"
                      }`}
                    >
                      <span>Licence 2</span>
                    </button>
                  </div>
                </div>

                {/* Enseignant responsable */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Enseignant responsable
                  </label>
                  <select
                    value={matiereProfId}
                    onChange={(e) => setMatiereProfId(e.target.value)}
                    className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] text-[#0d1b2f] dark:text-[#F5F7FA] rounded-[12px] px-3.5 focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25 focus:border-[#6093cb]"
                  >
                    <option value="">— Non assigné / Choisir un enseignant —</option>
                    {profs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}{p.specialite ? ` (${p.specialite})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Semestre d'enseignement */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Semestre d&apos;enseignement <span className="text-[#e0511b]">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-[#5a6a80] dark:text-[#AAB4C0]">
                      {matiereNiveau === "NB" ? "Session NB" : matiereNiveau === "L1" ? "L1 : S1 ou S2" : "L2 : S3 ou S4"}
                    </span>
                  </div>

                  {matiereNiveau !== "L2" ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S1")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S1"
                            ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 1 (S1)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S2")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S2"
                            ? "bg-[#0e2643] dark:bg-[#e0511b] text-white border-[#0e2643] dark:border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 2 (S2)</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S3")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S3"
                            ? "bg-[#e0511b] text-white border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 3 (S3)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatiereSemestre("S4")}
                        className={`min-h-[42px] flex items-center justify-center gap-2 px-3 rounded-[12px] border text-xs font-bold transition-colors cursor-pointer ${
                          matiereSemestre === "S4"
                            ? "bg-[#e0511b] text-white border-[#e0511b]"
                            : "bg-[#f5f7fa] dark:bg-[#151D27] border-[#e6ebf2] dark:border-[#263241] text-[#0d1b2f] dark:text-[#AAB4C0] hover:bg-[#eef2f7] dark:hover:bg-[#192535]"
                        }`}
                      >
                        <span>Semestre 4 (S4)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Classes concernées */}
                <div className="space-y-2 pt-2 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      Classes concernées ({matiereNiveau}) <span className="text-[#e0511b]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const available = classes.filter((c) => c.niveau === matiereNiveau).map((c) => c.code);
                        setMatiereClasses(available.length > 0 ? available : (matiereNiveau === "L1" ? ["L1-MPI", "L1-SML", "L1-MIASS"] : ["L2-MPI", "L2-SML", "L2-MIASS"]));
                      }}
                      className="text-[11px] font-semibold text-[#e0511b] hover:underline cursor-pointer"
                    >
                      Tout sélectionner
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] rounded-[12px]">
                    {classes
                      .filter((cls) => cls.niveau === matiereNiveau)
                      .map((cls) => {
                        const checked = matiereClasses.includes(cls.code);
                        return (
                          <label
                            key={cls.id}
                            className={`flex items-center gap-2 p-2.5 rounded-[10px] border text-xs font-medium cursor-pointer transition-colors ${
                              checked
                                ? "bg-white dark:bg-[#111821] border-[#0e2643] dark:border-[#e0511b] text-[#0e2643] dark:text-[#F5F7FA] font-bold"
                                : "border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-white/60 dark:hover:bg-[#192535]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setMatiereClasses([...matiereClasses, cls.code]);
                                } else {
                                  setMatiereClasses(matiereClasses.filter((c) => c !== cls.code));
                                }
                              }}
                              className="rounded border-[#cfd8e3] dark:border-[#263241] text-[#0e2643] dark:text-[#e0511b] focus:ring-[#0e2643]"
                            />
                            <span>{cls.code}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#e6ebf2] dark:border-[#263241]">
                  <Button type="button" variant="outline" size="sm" className="min-h-[42px]" onClick={() => setEditMatiereModal(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" variant="accent" size="sm" className="min-h-[42px]" disabled={!matiereName.trim() || matiereClasses.length === 0}>
                    Enregistrer
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
