"use client";

import React, { useState, useEffect } from "react";
import {
  Phone,
  Mail,
  Save,
  CheckCircle2,
  Award,
  GraduationCap,
  Edit3,
  Hash,
  Lock,
  Eye,
  EyeOff,
  BookOpen,
  Camera,
  Trash2,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";
import { passwordRegex, passwordRequirementsMessage } from "@/lib/validators";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/imageCompression";
import { saveBrowserCredential } from "@/lib/passwordManager";
import {
  ProfEmailVerificationBanner,
  isProfEmailVerified,
} from "@/components/professeur/ProfEmailVerificationBanner";

export default function ProfesseurProfilPage() {
  const { prof, updateProfProfile } = useCurrentProfesseur();

  const [phone, setPhone] = useState(prof.phone || "");
  const [specialite, setSpecialite] = useState(prof.specialite || "");
  const [bio, setBio] = useState(prof.bio || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);

  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setPhone(prof.phone || "");
    setSpecialite(prof.specialite || "");
    setBio(prof.bio || "");
  }, [prof]);

  // Initiales pour l'avatar
  const initials = prof.full_name
    ? prof.full_name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "PR";

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateProfProfile({ phone, specialite, bio });
    setIsSaving(false);
    setProfileSuccess("Votre profil académique a été mis à jour.");
    setTimeout(() => setProfileSuccess(null), 3500);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    if (!passwordRegex.test(newPassword)) { setPasswordError(passwordRequirementsMessage); return; }
    if (newPassword !== confirmPassword) { setPasswordError("Les mots de passe ne correspondent pas."); return; }
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      await saveBrowserCredential(prof.email || prof.username || "", newPassword, prof.full_name);
      setPasswordSuccess("Mot de passe modifié avec succès.");
      setNewPassword(""); setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(null), 4000);
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : "Erreur de modification");
    }
  };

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
      const compressedDataUrl = await compressImage(file, 512, 512, 0.82);
      await updateProfProfile({ photo: compressedDataUrl, avatar_url: compressedDataUrl });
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
      await updateProfProfile({ photo: null, avatar_url: null });
      setPhotoSuccess("Photo de profil retirée.");
      setTimeout(() => setPhotoSuccess(null), 3500);
    } catch {
      setPhotoError("Erreur lors de la suppression de la photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      matriculeOrTitle={prof.matricule || "PROF001"}
      pageTitle="Mon profil enseignant"
      pageSubtitle="Spécialité, coordonnées, rappels Meet et sécurité du compte."
    >
      <div className="space-y-6 max-w-4xl">
        {/* Bannière de certification de l'adresse email */}
        <ProfEmailVerificationBanner />

        {photoSuccess && (
          <div className="p-3.5 rounded-[14px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.8} />
            <span>{photoSuccess}</span>
          </div>
        )}
        {photoError && (
          <div className="p-3.5 rounded-[14px] bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/40 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
            <span className="font-bold">Erreur :</span>
            <span>{photoError}</span>
          </div>
        )}

        {/* === CARTE PROFIL PRINCIPALE === */}
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] overflow-hidden">
          <div className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Avatar initiales ou photo compressée */}
              <div className="relative shrink-0">
                <div className="w-20 h-20 rounded-[18px] bg-[#0e2643] flex items-center justify-center text-white text-2xl font-serif font-bold border border-[#e6ebf2] dark:border-[#263241] overflow-hidden relative">
                  {(prof.photo || prof.avatar_url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={prof.photo || prof.avatar_url || ""}
                      alt={prof.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                  {uploadingPhoto && (
                    <div className="absolute inset-0 bg-[#081729]/65 backdrop-blur-[2px] flex items-center justify-center text-white text-[10px] font-bold">
                      Traitement...
                    </div>
                  )}
                </div>

                <label
                  htmlFor="prof-photo-upload"
                  className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-white dark:bg-[#151D27] hover:bg-[#f5f7fa] border border-[#e6ebf2] dark:border-[#263241] text-[#e0511b] flex items-center justify-center cursor-pointer transition-colors"
                  title="Ajouter ou modifier votre photo (compressée automatiquement)"
                >
                  <Camera className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <input
                    id="prof-photo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploadingPhoto}
                  />
                </label>
              </div>

              {/* Infos principales (sans email) */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5a6a80] dark:text-[#AAB4C0]">Enseignant HAS</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/40">
                    Actif
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif leading-tight">{prof.full_name}</h1>
                <p className="text-sm text-[#5a6a80] dark:text-[#AAB4C0] mt-0.5">{prof.specialite || "Spécialiste de matière"}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0e2643] dark:text-[#F5F7FA] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] px-2.5 py-1 rounded-[8px]">
                    <Hash className="w-3.5 h-3.5 text-[#e0511b]" strokeWidth={1.8} />
                    {prof.matricule || "PROF001"}
                  </span>
                  {(prof.photo || prof.avatar_url) && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} /> Retirer la photo
                    </button>
                  )}
                </div>
              </div>

              {/* Badge rôle */}
              <div className="shrink-0">
                <div className="px-4 py-2.5 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#5a6a80] dark:text-[#687585] mb-0.5">Rôle</p>
                  <p className="text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">Enseignant</p>
                  <p className="text-[10px] text-[#5a6a80] dark:text-[#AAB4C0]">Corps Professoral</p>
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-[#e6ebf2] dark:border-[#263241]">
              <div className="rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] py-2.5 px-2 text-center">
                <p className="text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif">HAS</p>
                <p className="text-[10px] text-[#5a6a80] dark:text-[#687585] uppercase tracking-wider">Académie</p>
              </div>
              <div className="rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] py-2.5 px-2 text-center">
                <p className="text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] font-serif">NB · L1 · L2</p>
                <p className="text-[10px] text-[#5a6a80] dark:text-[#687585] uppercase tracking-wider">Niveaux</p>
              </div>
              <div className="rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] py-2.5 px-2 text-center">
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-serif">Actif</p>
                <p className="text-[10px] text-[#5a6a80] dark:text-[#687585] uppercase tracking-wider">Statut</p>
              </div>
            </div>
          </div>
        </div>

        {/* === PROFIL PUBLIC (Bio, spécialité, téléphone) === */}
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] overflow-hidden transition-colors">
          <div
            className="flex items-center justify-between p-5 cursor-pointer hover:bg-[#f5f7fa]/70 dark:hover:bg-[#151D27] transition-colors"
            onClick={() => setEditingProfile(!editingProfile)}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-[#0e2643] dark:text-[#6093cb]" strokeWidth={1.8} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">Profil Public &amp; Coordonnées</p>
                <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">{prof.specialite || "Spécialité non renseignée"}</p>
              </div>
            </div>
            <Edit3 className={`w-4 h-4 transition-colors ${editingProfile ? "text-[#e0511b]" : "text-[#8a98ab] dark:text-[#687585]"}`} strokeWidth={1.8} />
          </div>

          {editingProfile && (
            <div className="px-5 pb-5 border-t border-[#e6ebf2] dark:border-[#263241]">
              {profileSuccess && (
                <div className="mt-4 p-3.5 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.8} />
                  <span>{profileSuccess}</span>
                </div>
              )}
              <form onSubmit={handleUpdateProfile} className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                    Spécialité officielle
                  </label>
                  <select
                    value={specialite}
                    onChange={(e) => setSpecialite(e.target.value)}
                    className="w-full min-h-[44px] text-sm border border-[#e6ebf2] dark:border-[#263241] rounded-[12px] px-3.5 bg-[#eef2f7] dark:bg-[#151D27] font-medium text-[#0d1b2f] dark:text-[#F5F7FA] focus:border-[#6093cb] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
                  >
                    <option value="Informatique">Informatique</option>
                    <option value="Math">Math</option>
                    <option value="Physique">Physique</option>
                    <option value="Economie">Economie</option>
                  </select>
                </div>
                <Input
                  label="Téléphone de permanence"
                  placeholder="+221 77 000 00 00"
                  leftIcon={<Phone className="w-4 h-4" strokeWidth={1.8} />}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">Biographie académique</label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Parcours académique, domaines d'expertise et projets de recherche..."
                    className="block w-full rounded-[12px] border border-[#e6ebf2] dark:border-[#263241] bg-[#eef2f7] dark:bg-[#151D27] p-3 text-sm text-[#0d1b2f] dark:text-[#F5F7FA] placeholder-[#5a6a80] dark:placeholder-[#687585] focus:border-[#6093cb] focus:outline-none focus:ring-2 focus:ring-[#6093cb]/25"
                  />
                  <p className="text-xs text-[#5a6a80] dark:text-[#687585]">Cette biographie sera affichée dans la page « Corps Professoral ».</p>
                </div>
                <Button type="submit" variant="primary" size="sm" className="min-h-[42px]" isLoading={isSaving} leftIcon={<Save className="w-3.5 h-3.5" strokeWidth={1.8} />}>
                  Enregistrer les modifications
                </Button>
              </form>
            </div>
          )}
        </div>

        {/* === ADRESSE EMAIL & RAPPELS GOOGLE MEET 1H === */}
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] overflow-hidden transition-colors">
          <div className="p-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.8} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">
                    Adresse Email Officielle &amp; Rappels 1h
                  </p>
                  {isProfEmailVerified(prof) ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" strokeWidth={1.8} />
                      Certifiée • Rappels 1h actifs
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700">
                      Adresse temporaire non vérifiée
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono font-semibold text-[#0d1b2f] dark:text-slate-300">
                  {prof.email || "Aucune adresse enregistrée"}
                </p>
                <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-xl leading-relaxed pt-1">
                  L&apos;administration planifie les cours de l&apos;EDT. C&apos;est à cette adresse email que vous recevez automatiquement un rappel <strong>1 heure avant votre cours</strong> pour vous connecter sur la plateforme HAS et créer votre réunion Google Meet.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* === SÉCURITÉ === */}
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] overflow-hidden transition-colors">
          <div
            className="flex items-center justify-between p-5 cursor-pointer hover:bg-[#f5f7fa]/70 dark:hover:bg-[#151D27] transition-colors"
            onClick={() => setEditingPassword(!editingPassword)}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#fdf1eb] dark:bg-amber-950/30 border border-[#f5d5c6] dark:border-[#263241] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4 text-[#e0511b] dark:text-amber-400" strokeWidth={1.8} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0e2643] dark:text-[#F5F7FA]">Mot de passe &amp; Sécurité</p>
                <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0]">Mettre à jour vos accès académiques</p>
              </div>
            </div>
            <Edit3 className={`w-4 h-4 transition-colors ${editingPassword ? "text-[#e0511b]" : "text-[#8a98ab] dark:text-[#687585]"}`} strokeWidth={1.8} />
          </div>

          {editingPassword && (
            <div className="px-5 pb-5 border-t border-[#e6ebf2] dark:border-[#263241]">
              {passwordSuccess && (
                <div className="mt-4 p-3.5 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.8} />
                  <span>{passwordSuccess}</span>
                </div>
              )}
              {passwordError && (
                <div className="mt-4 p-3.5 rounded-[12px] bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-800/40 text-xs text-red-700 dark:text-rose-300">
                  {passwordError}
                </div>
              )}
              <form method="post" autoComplete="on" onSubmit={handleUpdatePassword} className="mt-4 space-y-4">
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  value={prof.email || prof.username || ""}
                  readOnly
                  tabIndex={-1}
                  aria-hidden="true"
                  className="sr-only"
                />
                <div className="relative">
                  <Input
                    id="prof-new-password"
                    name="new-password"
                    label="Nouveau mot de passe"
                    type={showNewPwd ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    leftIcon={<Lock className="w-4 h-4" strokeWidth={1.8} />}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd(!showNewPwd)}
                    className="absolute right-3 top-8 text-[#5a6a80] dark:text-[#687585] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA] cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="prof-confirm-password"
                    name="confirm-password"
                    label="Confirmer le mot de passe"
                    type={showConfirmPwd ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    leftIcon={<Lock className="w-4 h-4" strokeWidth={1.8} />}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                    className="absolute right-3 top-8 text-[#5a6a80] dark:text-[#687585] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA] cursor-pointer"
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-[#5a6a80] dark:text-[#687585]">{passwordRequirementsMessage}</p>
                <Button type="submit" variant="primary" size="sm" className="min-h-[42px]" leftIcon={<Save className="w-3.5 h-3.5" strokeWidth={1.8} />}>
                  Changer le mot de passe
                </Button>
              </form>
            </div>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
}
