"use client";

import React, { useState, useEffect } from "react";
import {
  Phone,
  Mail,
  Save,
  CheckCircle2,
  GraduationCap,
  Edit3,
  Hash,
  Lock,
  Eye,
  EyeOff,
  Camera,
  Trash2,
  Upload,
  Calendar,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { passwordRegex, passwordRequirementsMessage } from "@/lib/validators";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/imageCompression";
import { getStudentPaymentStatus } from "@/lib/paymentValidation";
import { saveBrowserCredential } from "@/lib/passwordManager";

export default function EtudiantProfilPage() {
  const { user, updateProfile } = useCurrentUser();
  const paymentStatus = getStudentPaymentStatus(user);

  const [phone, setPhone] = useState("");
  const [filiere, setFiliere] = useState<"MPI" | "SML" | "MIASS">("MPI");
  const [niveau, setNiveau] = useState<"L1" | "L2" | "NB">("L1");

  const userClasseUpper = (user.classe?.code || "").toUpperCase();
  const userNiveau = (
    user.classe?.niveau ||
    (userClasseUpper.includes("NB") ? "NB" : userClasseUpper.startsWith("L2") ? "L2" : "L1")
  ) as "L1" | "L2" | "NB";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [infoSuccess, setInfoSuccess] = useState<string | null>(null);
  const [academiqueSuccess, setAcademiqueSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setPhone(user.phone || "");
      if (user.classe?.code?.includes("SML")) setFiliere("SML");
      else if (user.classe?.code?.includes("MIASS")) setFiliere("MIASS");
      else setFiliere("MPI");

      const codeUpper = (user.classe?.code || "").toUpperCase();
      const nivUpper = (user.classe?.niveau || "").toUpperCase();
      if (codeUpper.includes("NB") || nivUpper === "NB") setNiveau("NB");
      else if (codeUpper.startsWith("L2") || nivUpper === "L2") setNiveau("L2");
      else setNiveau("L1");
    }
  }, [user]);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoSuccess, setPhotoSuccess] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPhotoError("Veuillez sélectionner un fichier image valide (JPG, PNG, WEBP).");
      setTimeout(() => setPhotoError(null), 3500);
      return;
    }

    try {
      setUploadingPhoto(true);
      setPhotoError(null);
      // Compression de l'image (max 512x512, qualité 0.8)
      const compressedDataUrl = await compressImage(file, 512, 512, 0.82);
      await updateProfile({ avatar_url: compressedDataUrl });
      setPhotoSuccess("Photo de profil mise à jour et compressée avec succès !");
      setTimeout(() => setPhotoSuccess(null), 3500);
    } catch (err) {
      console.error(err);
      setPhotoError("Erreur lors de la compression de la photo.");
      setTimeout(() => setPhotoError(null), 3500);
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    try {
      setUploadingPhoto(true);
      await updateProfile({ avatar_url: null });
      setPhotoSuccess("Photo de profil retirée.");
      setTimeout(() => setPhotoSuccess(null), 3500);
    } catch {
      setPhotoError("Erreur lors de la suppression de la photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateProfile({ phone });
    setIsSaving(false);
    setInfoSuccess("Votre numéro de téléphone a été mis à jour dans votre dossier étudiant.");
    setTimeout(() => setInfoSuccess(null), 3500);
  };

  const handleUpdateAcademique = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateProfile({ filiere, niveau });
    setIsSaving(false);
    setAcademiqueSuccess(`Votre classe a été mise à jour avec succès : ${niveau} ${filiere}.`);
    setTimeout(() => setAcademiqueSuccess(null), 3500);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!passwordRegex.test(newPassword)) {
      setPasswordError(passwordRequirementsMessage);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Les nouveaux mots de passe ne correspondent pas.");
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      await saveBrowserCredential(user.email || user.username || "", newPassword, user.full_name);

      setPasswordSuccess("Votre mot de passe a été modifié avec succès.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de modification";
      setPasswordError(msg);
    }
  };

  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [editingContact, setEditingContact] = useState(false);
  const [editingClasse, setEditingClasse] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);

  // Initiales de l'avatar
  const initials = user.full_name
    ? user.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "ET";

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={userNiveau}
      pageTitle="Mon profil étudiant"
      pageSubtitle="Identité académique, promotion, photo et sécurité du compte."
    >
      <div className="space-y-6 max-w-4xl">

        {photoSuccess && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{photoSuccess}</span>
          </div>
        )}
        {photoError && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <span className="font-bold">Erreur :</span>
            <span>{photoError}</span>
          </div>
        )}

        {/* === CARTE PROFIL PRINCIPALE === */}
        <div className="relative bg-gradient-to-br from-[#0f2744] via-[#1a3a5c] to-[#0f2744] rounded-2xl overflow-hidden shadow-xl">
          {/* Pattern décoratif */}
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 20% 80%, #e0521c 0%, transparent 50%), radial-gradient(circle at 80% 20%, #ffffff 0%, transparent 40%)" }} />

          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Avatar avec initiales ou photo compressée */}
              <div className="relative shrink-0 group">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#e0521c] to-[#f07040] flex items-center justify-center text-white text-2xl sm:text-3xl font-black shadow-lg border-4 border-white/20 overflow-hidden relative">
                  {user.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatar_url}
                      alt={user.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                  {uploadingPhoto && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center text-white text-[10px] font-bold">
                      Traitement...
                    </div>
                  )}
                </div>

                {/* Bouton changer photo */}
                <label
                  htmlFor="etudiant-photo-upload"
                  className="absolute -bottom-1 -right-1 p-2 rounded-full bg-[#0f2744] hover:bg-[#1a3a60] border-2 border-white text-white cursor-pointer shadow-md transition-all active:scale-95"
                  title="Ajouter ou modifier votre photo (compressée automatiquement)"
                >
                  <Camera className="w-3.5 h-3.5 text-[#e0521c]" />
                  <input
                    id="etudiant-photo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploadingPhoto}
                  />
                </label>
              </div>

              {/* Infos principales */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">Étudiant HAS</span>
                  <span className="w-1 h-1 rounded-full bg-white/30" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Actif</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-white font-serif leading-tight">{user.full_name}</h1>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="flex items-center gap-1.5 text-xs text-white/70">
                    <Hash className="w-3.5 h-3.5 text-[#e0521c]" />
                    {user.matricule || "ETU001"}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-white/70">
                    <Mail className="w-3.5 h-3.5 text-[#e0521c]" />
                    {user.email}
                  </span>
                </div>
              </div>

              {/* Badge classe */}
              <div className="shrink-0">
                <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/50 mb-0.5">Classe</p>
                  <p className="text-sm font-black text-white">{user.classe?.code || `${niveau}-${filiere}`}</p>
                  <p className="text-[10px] text-white/60">{user.classe?.name || `${niveau} ${filiere}`}</p>
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
              <div className="text-center">
                <p className="text-lg font-black text-white">{user.classe?.niveau || niveau}</p>
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Niveau</p>
              </div>
              <div className="text-center border-x border-white/10">
                <p className="text-lg font-black text-white">{user.filiere?.code || filiere}</p>
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Filière</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-black text-emerald-400">Actif</p>
                <p className="text-[10px] text-white/50 uppercase tracking-wider">Statut</p>
              </div>
            </div>
          </div>
        </div>

        {/* === MODIFICATION DE LA CLASSE === */}
        <div className="bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] overflow-hidden transition-colors">
          <div
            className="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#151D27] transition-colors"
            onClick={() => setEditingClasse(!editingClasse)}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#0f2744]/10 dark:bg-[#151D27] border border-transparent dark:border-[#263241] flex items-center justify-center">
                <GraduationCap className="w-4.5 h-4.5 text-[#0f2744] dark:text-cyan-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">Filière & Niveau</p>
                <p className="text-xs text-slate-500 dark:text-[#AAB4C0]">{user.classe?.name || `${niveau} ${filiere}`}</p>
              </div>
            </div>
            <Edit3 className={`w-4 h-4 transition-colors ${editingClasse ? "text-[#e0521c]" : "text-slate-400 dark:text-[#687585]"}`} />
          </div>

          {editingClasse && (
            <div className="px-5 pb-5 border-t border-slate-100 dark:border-[#263241]">
              {academiqueSuccess && (
                <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{academiqueSuccess}</span>
                </div>
              )}
              <form onSubmit={handleUpdateAcademique} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-[#F5F7FA] mb-1.5">Filière</label>
                    <select
                      value={filiere}
                      onChange={(e) => setFiliere(e.target.value as "MPI" | "SML" | "MIASS")}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#263241] bg-white dark:bg-[#151D27] text-xs font-medium text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#0f2744] dark:focus:ring-[#e0521c]"
                    >
                      <option value="MPI">MPI — Mathématiques, Physique et Informatique</option>
                      <option value="SML">SML — Science de la mer et du littoral</option>
                      <option value="MIASS">MIASS — Mathématiques et Informatique Appliquées aux Sciences Sociales</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-[#F5F7FA] mb-1.5">Niveau</label>
                    <select
                      value={niveau}
                      onChange={(e) => setNiveau(e.target.value as "L1" | "L2" | "NB")}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-[#263241] bg-white dark:bg-[#151D27] text-xs font-medium text-slate-900 dark:text-[#F5F7FA] focus:outline-none focus:ring-2 focus:ring-[#0f2744] dark:focus:ring-[#e0521c]"
                    >
                      <option value="NB">Nouveaux Bacheliers (NB)</option>
                      <option value="L1">Licence 1 (L1)</option>
                      <option value="L2">Licence 2 (L2)</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" variant="accent" size="sm" isLoading={isSaving} leftIcon={<Save className="w-3.5 h-3.5" />}>
                  Enregistrer ma classe
                </Button>
              </form>
            </div>
          )}
        </div>

        {/* === ABONNEMENT & PAIEMENT MENSUEL === */}
        <div className="bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] overflow-hidden transition-colors">
          <div className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0f2744]/10 dark:bg-[#151D27] border border-transparent dark:border-[#263241] flex items-center justify-center">
                  <ShieldCheck className="w-4.5 h-4.5 text-[#0f2744] dark:text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">Cotisation & Abonnement Mensuel</p>
                  <p className="text-xs text-slate-500 dark:text-[#AAB4C0]">Validation administrative mensuelle obligatoire</p>
                </div>
              </div>

              <div>
                {paymentStatus.isExpired ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                    Expiré — Révalidation requise
                  </span>
                ) : paymentStatus.isReminderActive ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    <Clock className="w-3.5 h-3.5 animate-pulse" />
                    Paiement à renouveler
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    À jour de cotisation
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#151D27] border border-slate-100 dark:border-[#263241]">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#e0521c] shrink-0" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-[#687585] block">
                    Échéance de blocage
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-[#F5F7FA]">
                    {paymentStatus.formattedExpirationDate}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-blue-500 shrink-0" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-[#687585] block">
                    Statut du délai
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-[#F5F7FA]">
                    {paymentStatus.isExpired
                      ? "Délai mensuel dépassé"
                      : `${paymentStatus.daysRemaining} jour${paymentStatus.daysRemaining > 1 ? "s" : ""} restant${paymentStatus.daysRemaining > 1 ? "s" : ""}`}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-[#AAB4C0] mt-3 leading-relaxed">
              💡 <span className="font-semibold">{paymentStatus.reminderMessage}</span>. L&apos;administration valide chaque mois l&apos;accès à votre espace dès confirmation de votre paiement.
            </p>
          </div>
        </div>

        {/* === CONTACT === */}
        <div className="bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] overflow-hidden transition-colors">
          <div
            className="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#151D27] transition-colors"
            onClick={() => setEditingContact(!editingContact)}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-transparent dark:border-[#263241] flex items-center justify-center">
                <Phone className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">Numéro de contact</p>
                <p className="text-xs text-slate-500 dark:text-[#AAB4C0]">{user.phone || "Non renseigné"}</p>
              </div>
            </div>
            <Edit3 className={`w-4 h-4 transition-colors ${editingContact ? "text-[#e0521c]" : "text-slate-400 dark:text-[#687585]"}`} />
          </div>

          {editingContact && (
            <div className="px-5 pb-5 border-t border-slate-100 dark:border-[#263241]">
              {infoSuccess && (
                <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{infoSuccess}</span>
                </div>
              )}
              <form onSubmit={handleUpdateContact} className="mt-4 space-y-4 max-w-md">
                <Input
                  label="Numéro de téléphone"
                  placeholder="+221 77 000 00 00"
                  leftIcon={<Phone className="w-4 h-4" />}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Button type="submit" variant="outline" size="sm" isLoading={isSaving} leftIcon={<Save className="w-3.5 h-3.5" />}>
                  Enregistrer
                </Button>
              </form>
            </div>
          )}
        </div>

        {/* === SÉCURITÉ — Mot de passe === */}
        <div className="bg-white dark:bg-[#111821] rounded-xl border border-slate-200/90 dark:border-[#263241] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] overflow-hidden transition-colors">
          <div
            className="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#151D27] transition-colors"
            onClick={() => setEditingPassword(!editingPassword)}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-transparent dark:border-[#263241] flex items-center justify-center">
                <Lock className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">Mot de passe</p>
                <p className="text-xs text-slate-500 dark:text-[#AAB4C0]">Modifier mon mot de passe de connexion</p>
              </div>
            </div>
            <Edit3 className={`w-4 h-4 transition-colors ${editingPassword ? "text-[#e0521c]" : "text-slate-400 dark:text-[#687585]"}`} />
          </div>

          {editingPassword && (
            <div className="px-5 pb-5 border-t border-slate-100 dark:border-[#263241]">
              {passwordSuccess && (
                <div className="mt-4 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{passwordSuccess}</span>
                </div>
              )}
              {passwordError && (
                <div className="mt-4 p-3.5 rounded-lg bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-800/40 text-xs text-red-800 dark:text-rose-300">{passwordError}</div>
              )}
              <form method="post" autoComplete="on" onSubmit={handleUpdatePassword} className="mt-4 space-y-4 max-w-md">
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  value={user.email || user.username || ""}
                  readOnly
                  tabIndex={-1}
                  aria-hidden="true"
                  className="sr-only"
                />
                <div className="relative">
                  <Input
                    id="student-new-password"
                    name="new-password"
                    label="Nouveau mot de passe"
                    type={showNewPwd ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    helperText="Min. 8 caractères dont majuscule, minuscule, chiffre et symbole."
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd(!showNewPwd)}
                    className="absolute right-3 top-8 text-slate-400 dark:text-[#687585] hover:text-slate-700 dark:hover:text-[#F5F7FA]"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="student-confirm-password"
                    name="confirm-password"
                    label="Confirmer le nouveau mot de passe"
                    type={showConfirmPwd ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                    className="absolute right-3 top-8 text-slate-400 dark:text-[#687585] hover:text-slate-700 dark:hover:text-[#F5F7FA]"
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!newPassword || newPassword !== confirmPassword}
                >
                  Mettre à jour le mot de passe
                </Button>
              </form>
            </div>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}
