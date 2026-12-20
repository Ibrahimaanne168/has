"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LogOut,
  Menu,
  X,
  Bell,
  User,
  Shield,
  BookOpen,
  Calendar,
  MessageSquare,
  MessagesSquare,
  Users,
  LayoutDashboard,
  FolderPlus,
  FileText,
  BarChart3,
  Sliders,
  LifeBuoy,
  UserCheck,
  Film,
  ExternalLink,
  ShoppingBag,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ConcentricCircles } from "@/components/ui/ConcentricCircles";
import { NotificationBanner } from "@/components/ui/NotificationBanner";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { DriveRecordingsModal, GoogleDriveIcon } from "@/components/cours/DriveRecordingsModal";
import { DRIVE_RECORDINGS } from "@/lib/driveLinks";
import { UserRole } from "@/lib/types";
import { getPaymentWarningState } from "@/lib/paymentValidation";
import {
  NoelDecorations,
  NoelLogoHat,
  useNoelSeason,
} from "@/components/ui/NoelDecorations";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: UserRole;
  userName: string;
  userEmail: string;
  matriculeOrTitle?: string;
  userAvatar?: string | null;
  userNiveau?: "L1" | "L2" | string;
  pageTitle?: string;
  pageSubtitle?: string;
}

export function DashboardLayout({
  children,
  role,
  userName,
  userEmail,
  userNiveau,
  pageTitle,
  pageSubtitle,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const noelActive = useNoelSeason();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [paymentWarningData, setPaymentWarningData] = useState<{
    payment_warning_active?: boolean;
    payment_warning_deadline?: string | null;
  } | null>(null);

  React.useEffect(() => {
    if (role !== "etudiant") return;
    let active = true;

    const readLocalWarning = () => {
      try {
        const cached = localStorage.getItem("has_current_student_profile_v2");
        if (cached) {
          const p = JSON.parse(cached);
          if (p && typeof p === "object") {
            setPaymentWarningData({
              payment_warning_active: p.payment_warning_active === true,
              payment_warning_deadline: p.payment_warning_deadline || null,
            });
            return;
          }
        }
      } catch {}
    };

    const syncWarningFromSupabase = async () => {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (authUser && active) {
          const meta = authUser.user_metadata || {};
          if (meta.role === "etudiant" || !meta.role) {
            let dbWarningActive = false;
            let dbWarningDeadline: string | null = null;
            try {
              const { data: profileRow } = await supabase
                .from("profiles")
                .select("payment_warning_active, payment_warning_deadline")
                .eq("id", authUser.id)
                .maybeSingle();
              if (profileRow) {
                dbWarningActive = profileRow.payment_warning_active === true;
                dbWarningDeadline = (profileRow.payment_warning_deadline as string | null) || null;
              }
            } catch {}

            setPaymentWarningData({
              payment_warning_active: meta.payment_warning_active === true || dbWarningActive,
              payment_warning_deadline:
                (meta.payment_warning_deadline as string | null) || dbWarningDeadline || null,
            });
          }
        }
      } catch {}
    };

    readLocalWarning();
    void syncWarningFromSupabase();

    const handleFocusSync = () => {
      void syncWarningFromSupabase();
    };
    window.addEventListener("has_academic_storage_updated", readLocalWarning);
    window.addEventListener("focus", handleFocusSync);
    return () => {
      active = false;
      window.removeEventListener("has_academic_storage_updated", readLocalWarning);
      window.removeEventListener("focus", handleFocusSync);
    };
  }, [role]);

  const warningState = React.useMemo(() => {
    if (role !== "etudiant") {
      return getPaymentWarningState(null);
    }
    return getPaymentWarningState(paymentWarningData);
  }, [role, paymentWarningData]);

  // Détection du niveau strict pour l'étudiant (L1 ne voit que L1, L2 que L2, NB que NB)
  const isNB = React.useMemo(() => {
    if (userNiveau && userNiveau.toUpperCase().includes("NB")) return true;
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("has_current_student_profile_v2");
        if (cached) {
          const parsed = JSON.parse(cached);
          const niv = (parsed.classe?.niveau || parsed.classe?.code || "").toUpperCase();
          if (niv.includes("NB")) return true;
        }
      } catch { }
    }
    return false;
  }, [userNiveau]);

  const studentNiveau: "L1" | "L2" = React.useMemo(() => {
    if (userNiveau) return userNiveau.toUpperCase().includes("2") ? "L2" : "L1";
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("has_current_student_profile_v2");
        if (cached) {
          const parsed = JSON.parse(cached);
          const niv = parsed.classe?.niveau || parsed.classe?.code;
          if (niv && (niv.includes("2") || niv.toUpperCase().includes("L2"))) return "L2";
        }
      } catch { }
    }
    return "L1";
  }, [userNiveau]);

  // Niveau effectif pour le SessionTimer (NB, L1 ou L2)
  const timerNiveau: "NB" | "L1" | "L2" = isNB ? "NB" : studentNiveau;

  const studentDrive = DRIVE_RECORDINGS[studentNiveau];

  // Navigation par rôle (interface simplifiée et épurée pour les Nouveaux Bacheliers)
  const etudiantNav: NavItem[] = isNB
    ? [
      { label: "Vue d'ensemble", href: "/etudiant", icon: <LayoutDashboard className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Emploi du temps (Fixe)", href: "/etudiant/edt", icon: <Calendar className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "Important" },
      { label: "Corps Professoral", href: "/etudiant/professeurs", icon: <Users className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "Équipe" },
      { label: "Cours et Supports", href: "/etudiant/cours", icon: <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Communiqués", href: "/etudiant/communiques", icon: <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Chat Nouveaux Bacheliers", href: "/etudiant/chat", icon: <MessagesSquare className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "En direct" },
      { label: "Mon Profil", href: "/etudiant/profil", icon: <User className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    ]
    : [
      { label: "Vue d'ensemble", href: "/etudiant", icon: <LayoutDashboard className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Cours et Supports", href: "/etudiant/cours", icon: <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Marketplace PDF", href: "/marketplace", icon: <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "Boutique" },
      { label: "Emploi du temps", href: "/etudiant/edt", icon: <Calendar className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Communiqués", href: "/etudiant/communiques", icon: <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "Important" },
      { label: "Corps Professoral", href: "/etudiant/professeurs", icon: <Users className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Messagerie", href: "/etudiant/messages", icon: <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
      { label: "Chat Général", href: "/etudiant/chat", icon: <MessagesSquare className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "En direct" },
      { label: "Mon Profil", href: "/etudiant/profil", icon: <User className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    ];

  const professeurNav: NavItem[] = [
    { label: "Tableau de bord", href: "/professeur", icon: <LayoutDashboard className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Liste des Étudiants", href: "/professeur/etudiants", icon: <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Gestion des Cours", href: "/professeur/cours", icon: <FolderPlus className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Emplois du temps", href: "/professeur/edt", icon: <Calendar className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Messagerie Étudiants", href: "/professeur/messages", icon: <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Chat Général", href: "/professeur/chat", icon: <MessagesSquare className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "En direct" },
    { label: "Profil Académique", href: "/professeur/profil", icon: <User className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
  ];

  const adminNav: NavItem[] = [
    { label: "Supervision Globale", href: "/admin", icon: <BarChart3 className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Marketplace PDF", href: "/admin/marketplace", icon: <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "Vente" },
    { label: "Validation Inscriptions", href: "/admin/inscriptions", icon: <UserCheck className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Liste des Étudiants", href: "/admin/etudiants", icon: <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Gestion des Comptes", href: "/admin/comptes", icon: <Users className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Cours et Chapitres", href: "/admin/cours", icon: <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Emplois du Temps", href: "/admin/edt", icon: <Calendar className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Filières et Matières", href: "/admin/academique", icon: <Sliders className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Communiqués", href: "/admin/communiques", icon: <FileText className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Messages et Contact", href: "/admin/messages", icon: <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
    { label: "Modération du Chat", href: "/admin/chat", icon: <MessagesSquare className="w-[18px] h-[18px]" strokeWidth={1.8} />, badge: "Modo" },
    { label: "Journal d'Audit", href: "/admin/audit", icon: <Shield className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
  ];

  const navItems = role === "admin" ? adminNav : role === "professeur" ? professeurNav : etudiantNav;

  const handleLogout = async () => {
    try {
      // Déconnexion propre
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("has_current_student_profile_v2");
        localStorage.removeItem("has_current_professeur_profile_v2");
        localStorage.removeItem("has_active_admin_session");
        localStorage.removeItem("has_auth_role");
        localStorage.removeItem("has_auth_identifier");
        sessionStorage.clear();
      } catch {
        // ignore
      }
      window.location.href = "/connexion";
      return;
    }
    router.push("/connexion");
  };

  // Détection dynamique de l'administrateur connecté pour afficher son vrai profil (ex. El Hadji / ADM002)
  const [currentAdminInfo, setCurrentAdminInfo] = useState<{
    name: string;
    matricule: string;
    email: string;
  } | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("has_active_admin_session");
        if (cached) return JSON.parse(cached);
      } catch { }
    }
    return null;
  });

  React.useEffect(() => {
    async function detectAdmin() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (authUser) {
          const meta = authUser.user_metadata || {};
          let name = meta.full_name || meta.name;
          let username = meta.username || authUser.email?.split("@")[0] || "";
          let mat = meta.matricule;

          try {
            const { data: p } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", authUser.id)
              .maybeSingle();
            if (p) {
              if (p.full_name) name = p.full_name;
              if (p.username) username = p.username;
              if (p.matricule) mat = p.matricule;
            }
          } catch { }

          const uEmail = (authUser.email || "").toLowerCase();
          const isIbou = username.toLowerCase() === "ibou" || uEmail.includes("ibou") || (name && name.toLowerCase() === "el hadji");
          const isAdmin =
            meta.role === "admin" ||
            isIbou ||
            uEmail.startsWith("halil@") ||
            uEmail.startsWith("direction@") ||
            uEmail.includes("admin");

          if (isAdmin) {
            const finalName = isIbou ? "El Hadji" : (name || "Administrateur HAS");
            const finalMatricule = isIbou ? (mat || "ADM002") : (mat || "ADM001");
            const finalEmail = authUser.email || userEmail;

            const detected = {
              name: finalName,
              matricule: finalMatricule,
              email: finalEmail,
            };
            setCurrentAdminInfo(detected);
            if (typeof window !== "undefined") {
              localStorage.setItem("has_active_admin_session", JSON.stringify(detected));
            }
          }
        }
      } catch { }
    }
    detectAdmin();
  }, [userEmail]);

  const isAdminSession = Boolean(
    role === "admin" ||
    (currentAdminInfo && (
      currentAdminInfo.matricule?.startsWith("ADM") ||
      currentAdminInfo.email?.includes("ibou") ||
      currentAdminInfo.email?.includes("halil") ||
      currentAdminInfo.email?.includes("direction")
    ))
  );

  const getRoleBadge = () => {
    if (isAdminSession) {
      return <Badge variant="accent">Administrateur</Badge>;
    }
    switch (role) {
      case "admin":
        return <Badge variant="accent">Administrateur</Badge>;
      case "professeur":
        return <Badge variant="primary">Enseignant</Badge>;
      default:
        return <Badge variant="neutral">Étudiant</Badge>;
    }
  };

  const displayUserName =
    isAdminSession && currentAdminInfo
      ? currentAdminInfo.name
      : role === "etudiant" && userName.toLowerCase().includes("administration")
        ? "Ibrahima Anne"
        : userName;

  const displayEmail =
    isAdminSession && currentAdminInfo
      ? currentAdminInfo.email
      : userEmail;

  const renderSidebarBody = (isMobile: boolean) => (
    <div className="flex flex-col gap-3">
      <div className="px-3.5 py-3 rounded-[14px] bg-white dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]">
        <div className="text-[11px] font-medium text-[#5a6a80] dark:text-[#AAB4C0]">
          Connecté en tant que
        </div>
        <div className="font-serif text-[15px] font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate mt-0.5">
          {displayUserName}
        </div>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={isMobile ? () => setMobileSidebarOpen(false) : undefined}
              className={`min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-[12px] text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${isActive
                ? "bg-[#0e2643] dark:bg-[#1a385c] text-white shadow-xs dark:border dark:border-[#2b4c73]"
                : "text-[#42526a] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA]"
                }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={isActive ? "text-white shrink-0" : "text-[#6b7b92] dark:text-[#687585] shrink-0"}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${isActive
                    ? "bg-white/20 text-white"
                    : item.badge === "En direct"
                      ? "bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "bg-[#eef2f7] text-[#42526a] dark:bg-[#151D27] dark:text-[#AAB4C0]"
                    }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Widget Enregistrements Drive — Uniquement dans le menu hamburger mobile/tablette */}
      {!isNB && isMobile && (
        <div className="p-3.5 rounded-[14px] bg-white dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <GoogleDriveIcon className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA] truncate">
                Drive Replays
              </span>
            </div>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#1d4ed8] dark:text-blue-300">
              {role === "etudiant" ? `Promo ${studentNiveau}` : "L1 et L2"}
            </span>
          </div>
          <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] leading-snug mb-3">
            {role === "professeur" || role === "admin"
              ? "Déposez vos vidéos de cours pour les étudiants absents."
              : `Cours enregistrés de votre promotion (${studentDrive.label}).`}
          </p>
          {role === "etudiant" ? (
            <a
              href={studentDrive.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] w-full py-2 px-3 rounded-[10px] bg-[#e0511b] hover:bg-[#c84418] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <GoogleDriveIcon className="w-3.5 h-3.5" />
              <span>Ouvrir le Drive {studentNiveau}</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isMobile) setMobileSidebarOpen(false);
                setDriveModalOpen(true);
              }}
              className="min-h-[42px] w-full py-2 px-3 rounded-[10px] bg-[#e0511b] hover:bg-[#c84418] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Déposer sur le Drive (L1 / L2)</span>
            </button>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-[#e6ebf2] dark:border-[#263241] space-y-1">
        <Link
          href="/#contact"
          onClick={isMobile ? () => setMobileSidebarOpen(false) : undefined}
          className="min-h-[44px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA] rounded-[10px] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors"
        >
          <LifeBuoy className="w-4 h-4 text-[#7a899e] dark:text-[#687585]" strokeWidth={1.8} />
          <span>Assistance technique HAS</span>
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-red-600 dark:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-950/30 rounded-[10px] cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.8} />
            <span>Déconnexion</span>
          </button>
        )}
      </div>
    </div>
  );

  if (role === "etudiant" && warningState.isDeadlinePassed) {
    return (
      <div className="min-h-screen w-full bg-white flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="w-20 h-20 rounded-full border-4 border-red-600 flex items-center justify-center mb-6">
          <X className="w-11 h-11 text-red-600" strokeWidth={2.5} />
        </div>
        <p className="font-serif text-xl sm:text-2xl font-bold text-slate-900">
          {warningState.blockedMessage}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-8 text-xs font-medium text-slate-500 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
        >
          Se déconnecter
        </button>
      </div>
    );
  }

  const renderPaymentWarningHero = () => {
    if (role !== "etudiant" || !warningState.isWarningActive) return null;
    return (
      <div
        role="alert"
        className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] bg-[#8B0000] text-white border-2 border-[#4A0404] p-5 sm:p-7 lg:p-8 shadow-lg mb-6"
      >
        <ConcentricCircles className="hidden sm:block absolute -top-12 -right-12 w-[240px] h-[240px] opacity-25 pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7 text-white" strokeWidth={2.3} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="inline-block text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-red-100 mb-1.5">
              Avertissement important — Paiement requis
            </span>
            <p className="font-serif text-lg sm:text-2xl font-bold leading-snug text-white">
              {warningState.warningMessage}
            </p>
            <p className="mt-3 pt-2.5 border-t border-white/20 text-sm sm:text-base font-semibold text-red-100">
              Pape Ibrahima Samb
            </p>
          </div>
        </div>
      </div>
    );
  };

  const sidebarLogoSrc = "/images/logo-has-disc.jpg";

  return (
    <div className="min-h-screen bg-[#f5f7fa] dark:bg-[#0B0F14] text-[#0d1b2f] dark:text-[#F5F7FA] flex flex-col transition-colors duration-200">
      <NoelDecorations />
      <NotificationBanner />

      <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#111821]/95 backdrop-blur-md border-b border-[#e6ebf2] dark:border-[#263241] transition-colors">
        <div className="px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                aria-label="Ouvrir le menu"
                onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
                className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] text-[#0e2643] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-colors cursor-pointer"
              >
                {mobileSidebarOpen ? <X className="w-5 h-5" strokeWidth={1.8} /> : <Menu className="w-5 h-5" strokeWidth={1.8} />}
              </button>

              <Link href="/" className="flex items-center gap-2.5 min-w-0">
                <div className="noel-logo-wrap">
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-white shadow-2xs ring-1 ring-[#e6ebf2] dark:ring-[#263241] flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sidebarLogoSrc}
                      alt="Logo HAS"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <NoelLogoHat />
                </div>
                <div className="min-w-0">
                  <span className="font-serif text-[15px] sm:text-base font-bold text-[#0e2643] dark:text-[#F5F7FA] block leading-tight">
                    HAS
                  </span>
                  <span className="hidden sm:block text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] truncate leading-tight">
                    Halil Académie Scientifique
                  </span>
                </div>
              </Link>
            </div>

            {/* Profil et Actions header mobile/tablette */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <ThemeToggle minimal />

              <div className="hidden md:flex flex-col text-right mr-1">
                <span className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">{displayUserName}</span>
                {displayEmail && (
                  <span className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0]">{displayEmail}</span>
                )}
              </div>

              {getRoleBadge()}

              <button
                type="button"
                onClick={handleLogout}
                title="Déconnexion"
                aria-label="Déconnexion"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#5a6a80] hover:text-red-600 hover:bg-red-50 dark:text-[#AAB4C0] dark:hover:text-rose-400 dark:hover:bg-rose-950/30 rounded-[12px] transition-colors cursor-pointer"
              >
                <LogOut className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Sidebar Desktop fixe 240 px (1024px+) */}
        <aside className="hidden lg:flex lg:flex-col w-[240px] shrink-0 bg-white dark:bg-[#111821] border-r border-[#e6ebf2] dark:border-[#263241] sticky top-0 z-20 h-screen transition-colors">
          <div className="px-4 py-3.5 border-b border-[#e6ebf2] dark:border-[#263241] shrink-0">
            <Link href="/" className="flex items-center gap-2.5 min-w-0">
              <div className="noel-logo-wrap">
                <div className="w-9 h-9 rounded-full overflow-hidden bg-white shadow-2xs ring-1 ring-[#e6ebf2] dark:ring-[#263241] flex items-center justify-center shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sidebarLogoSrc}
                    alt="Logo HAS"
                    className="w-full h-full object-contain"
                  />
                </div>
                <NoelLogoHat />
              </div>
              <div className="min-w-0">
                <span className="font-serif text-[18px] font-bold text-[#0e2643] dark:text-[#F5F7FA] block leading-none tracking-tight">
                  HAS
                </span>
                <span className="text-[10px] text-[#5a6a80] dark:text-[#AAB4C0] truncate block mt-1">
                  Halil Académie Scientifique
                </span>
              </div>
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5">
            {renderSidebarBody(false)}
          </div>
          {noelActive && <div className="noel-sidebar-frost" aria-hidden="true" />}
        </aside>

        {/* Drawer Mobile & Tablette (<1024px) */}
        {mobileSidebarOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 bg-[#0e2643]/55 dark:bg-black/70 backdrop-blur-xs flex"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileSidebarOpen(false);
            }}
          >
            <div className="w-[300px] max-w-[85vw] bg-white dark:bg-[#111821] h-full overflow-y-auto p-4 border-r border-[#e6ebf2] dark:border-[#263241]">
              <div className="flex items-center justify-between pb-3.5 border-b border-[#e6ebf2] dark:border-[#263241] mb-3.5">
                <span className="font-serif text-[19px] font-bold text-[#0e2643] dark:text-[#F5F7FA]">Menu</span>
                <button
                  type="button"
                  aria-label="Fermer le menu"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[11px] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0] hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={1.8} />
                </button>
              </div>
              {renderSidebarBody(true)}
            </div>
          </div>
        )}

        {/* Zone Principale */}
        <main className="flex-1 min-w-0 flex flex-col">
          {pageTitle ? (
            <>
              <div className="relative z-0 overflow-hidden bg-[#0e2643] dark:bg-[#081729] px-5 sm:px-8 lg:px-10 pt-5 sm:pt-6 lg:pt-6 pb-10 sm:pb-11 lg:pb-13">
                <ConcentricCircles className="absolute -top-10 -right-10 w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] lg:w-[400px] lg:h-[400px] opacity-95" />
                <div className="relative z-20 max-w-[1060px] mx-auto">
                  {/* Barre actions PC intégrée au bandeau marine */}
                  <div className="hidden lg:flex items-center justify-end gap-2.5 mb-2">
                    <ThemeToggle
                      minimal
                      className="!text-white hover:!bg-white/10 [&_svg]:!text-white"
                    />
                    {getRoleBadge()}
                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Déconnexion"
                      aria-label="Déconnexion"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fc2ff]"
                    >
                      <LogOut className="w-[18px] h-[18px]" strokeWidth={1.8} />
                    </button>
                  </div>

                  <h1 className="font-serif text-[26px] sm:text-[32px] lg:text-[38px] xl:text-[42px] font-bold text-white leading-tight lg:leading-[1.08] tracking-tight">
                    {pageTitle}
                  </h1>
                  {pageSubtitle && (
                    <p className="text-sm lg:text-[14px] text-white/75 mt-1.5 max-w-2xl">
                      {pageSubtitle}
                    </p>
                  )}
                </div>
              </div>
              <div className="relative z-[5] -mt-5 lg:-mt-7 bg-[#f5f7fa] dark:bg-[#0B0F14] rounded-t-[28px] lg:rounded-t-[30px] px-4 sm:px-6 lg:px-10 pt-6 lg:pt-8 pb-12 flex-1 transition-colors">
                <div className="relative z-20 max-w-[1060px] mx-auto">
                  {renderPaymentWarningHero()}
                  {children}
                </div>
              </div>
            </>
          ) : (
            <div className="relative z-20 flex-1 flex flex-col">
              <div className="hidden lg:flex items-center justify-end gap-2.5 px-10 pt-5">
                <ThemeToggle minimal />
                {getRoleBadge()}
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Déconnexion"
                  aria-label="Déconnexion"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[12px] text-[#5a6a80] hover:text-red-600 hover:bg-red-50 dark:text-[#AAB4C0] dark:hover:text-rose-400 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                >
                  <LogOut className="w-[18px] h-[18px]" strokeWidth={1.8} />
                </button>
              </div>
              <div className="max-w-[1060px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-6">
                {renderPaymentWarningHero()}
                {children}
              </div>
            </div>
          )}
        </main>
      </div>

      <DriveRecordingsModal
        isOpen={driveModalOpen}
        onClose={() => setDriveModalOpen(false)}
        role={role}
        userNiveau={studentNiveau}
      />
    </div>
  );
}
