"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Calendar,
  BookOpen,
  ArrowRight,
  Download,
  Star,
  Eye,
  MessageSquare,
  Users,
  Bell,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MOCK_COMMUNIQUES } from "@/lib/data/mock-data";
import { useCurrentUser } from "@/lib/useCurrentUser";
import {
  getStoredCourses,
  getStoredEDTs,
  getStoredCommuniques,
  getStoredSeancesEDT,
  getStoredDirectMessages,
  getAccessibleProfesseurs,
  syncCoursesWithServer,
  syncSeancesWithServer,
  isCourseConcernedForStudent,
  normalizeClasseCode,
} from "@/lib/academicStorage";
import { Cours, Communique, Message, Professeur, SeanceEDT } from "@/lib/types";
import { downloadOrOpenDocument } from "@/lib/fileDownload";
import { PdfViewerModal } from "@/components/ui/PdfViewerModal";
import { DriveRecordingsBanner } from "@/components/cours/DriveRecordingsBanner";
import { PaymentReminderBanner } from "@/components/ui/PaymentReminderBanner";
import { NouveauxBacheliersTimer } from "@/components/cours/NouveauxBacheliersTimer";

export default function EtudiantDashboard() {
  const { user } = useCurrentUser();
  const [courses, setCourses] = useState<Cours[]>([]);
  const [seances, setSeances] = useState<SeanceEDT[]>([]);
  const [communiques, setCommuniques] = useState<Communique[]>(MOCK_COMMUNIQUES);
  const [profs, setProfs] = useState<Professeur[]>([]);
  const [directMessages, setDirectMessages] = useState<Message[]>([]);
  const [viewingCourse, setViewingCourse] = useState<Cours | null>(null);
  const [hasEDT, setHasEDT] = useState(false);

  const userClasseCode = user.classe?.code || "";
  const userNiveau = (user.classe?.niveau || (normalizeClasseCode(userClasseCode).startsWith("NB") ? "NB" : normalizeClasseCode(userClasseCode).startsWith("L2") ? "L2" : "L1")) as "L1" | "L2" | "NB";
  const userFiliere = (user.filiere?.code || (userClasseCode.toUpperCase().includes("MPI") ? "MPI" : userClasseCode.toUpperCase().includes("SML") ? "SML" : "MIASS")) as "MPI" | "SML" | "MIASS";

  useEffect(() => {
    const loadData = () => {
      const storedCourses = getStoredCourses();
      const relevant = storedCourses.filter((c) => isCourseConcernedForStudent(c, userClasseCode, userNiveau));
      setCourses(relevant);

      const storedEDTs = getStoredEDTs();
      const userEDT = storedEDTs.find(
        (e) =>
          e.classe_id === user.classe_id ||
          (e.classe && user.classe && e.classe.code === user.classe.code)
      );
      setHasEDT(!!userEDT);

      setSeances(getStoredSeancesEDT());
      const storedComs = getStoredCommuniques();
      setCommuniques(storedComs.length > 0 ? storedComs : MOCK_COMMUNIQUES);
      setProfs(getAccessibleProfesseurs(userNiveau, userClasseCode));
      setDirectMessages(getStoredDirectMessages());
    };

    loadData();

    // Synchronisation en arrière-plan avec le serveur / Supabase
    syncCoursesWithServer().then((synced) => {
      if (synced && Array.isArray(synced)) {
        const relevant = synced.filter((c) => isCourseConcernedForStudent(c, userClasseCode, userNiveau));
        setCourses(relevant);
      }
    });

    syncSeancesWithServer()
      .then((synced) => {
        if (synced && Array.isArray(synced) && synced.length > 0) {
          setSeances(synced);
        }
      })
      .catch(() => {});

    window.addEventListener("has_academic_storage_updated", loadData);
    return () => window.removeEventListener("has_academic_storage_updated", loadData);
  }, [user.classe_id, user.classe, userClasseCode, userNiveau]);

  const mySeances = seances.filter((s) => {
    if (s.niveau !== userNiveau) return false;
    if (!s.filieres || s.filieres.length === 0) return true;
    return s.filieres.includes(userFiliere);
  });

  const favoritesCount = courses.filter((c) => c.is_favorite).length;

  const myMessages = directMessages.filter(
    (m) =>
      m.receiver_id === user.id ||
      m.sender_id === user.id ||
      (user.email && (m.receiver_id === user.email || m.sender_id === user.email)) ||
      (user.matricule && (m.receiver_id === user.matricule || m.sender_id === user.matricule))
  );
  const unreadMessagesCount = myMessages.filter(
    (m) => !m.is_read && m.sender_id !== user.id
  ).length;

  const stats = [
    {
      label: "Cours disponibles",
      value: courses.length.toString(),
      sub: courses.length === 0 ? "Aucun publié" : "Supports PDF",
    },
    {
      label: "Séances EDT",
      value: mySeances.length.toString(),
      sub: userNiveau === "NB" ? "21h00 – 23h00" : user.classe?.code || "Planning",
    },
    {
      label: "Cours favoris",
      value: favoritesCount.toString(),
      sub: favoritesCount === 0 ? "Aucun repéré" : "Sauvegardés",
    },
    {
      label: "Enseignants",
      value: profs.length.toString(),
      sub: userNiveau === "NB" ? "Session NB" : user.classe?.code || "Filière",
    },
    {
      label: "Communiqués",
      value: communiques.length.toString(),
      sub: communiques.length === 0 ? "Aucun" : "Officiels HAS",
    },
    {
      label: "Messages",
      value: myMessages.length.toString(),
      sub: unreadMessagesCount > 0 ? `${unreadMessagesCount} non lu(s)` : "Échanges",
    },
  ];

  const toggleFavorite = (courseId: string) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === courseId ? { ...c, is_favorite: !c.is_favorite } : c))
    );
  };

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={userNiveau}
      pageTitle={`Ravi de vous revoir, ${user.full_name}`}
      pageSubtitle={
        userNiveau === "NB"
          ? "Nouveaux Bacheliers · Planning fixe et cours en ligne."
          : `${user.classe?.code || "Licence"} · Supports officiels et plannings.`
      }
    >
      <div className="space-y-6">
        <PaymentReminderBanner />

        {userNiveau === "NB" && (
          <NouveauxBacheliersTimer />
        )}

        {/* Grille des statistiques — Style unifié Page 22 (sans icônes dans les tuiles KPI) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white dark:bg-[#111821] rounded-[16px] border border-[#e6ebf2] dark:border-[#263241] p-4 sm:p-5 transition-colors">
              <div className="font-serif text-[28px] sm:text-[30px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none">{s.value}</div>
              <div className="text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mt-2">{s.label}</div>
              <div className="text-[11px] text-[#5a6a80] dark:text-[#687585] mt-1 truncate">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Actions rapides Étudiant — Grille directe 3x2 / 6 colonnes */}
        <div className="space-y-3">
          <h2 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">Actions rapides</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3">
            {[
              { label: "Cours", href: "/etudiant/cours", icon: <BookOpen className="w-[18px] h-[18px] text-[#e0511b] dark:text-[#f69562]" strokeWidth={1.8} /> },
              { label: "Emploi du temps", href: "/etudiant/edt", icon: <Calendar className="w-[18px] h-[18px] text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.8} /> },
              { label: "Enseignants", href: "/etudiant/professeurs", icon: <GraduationCap className="w-[18px] h-[18px] text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.8} /> },
              { label: unreadMessagesCount > 0 ? `Messages (${unreadMessagesCount})` : "Messages", href: "/etudiant/messages", icon: <MessageSquare className="w-[18px] h-[18px] text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.8} /> },
              { label: "Salons chat", href: "/etudiant/chat", icon: <Users className="w-[18px] h-[18px] text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.8} /> },
              { label: "Communiqués", href: "/etudiant/communiques", icon: <Bell className="w-[18px] h-[18px] text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.8} /> },
            ].map((action) => (
              <Link key={action.href} href={action.href}>
                <div className="min-h-[82px] bg-white dark:bg-[#111821] p-3 rounded-[14px] border border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/35 dark:hover:border-[#e0511b]/50 hover:bg-[#eef2f7]/50 dark:hover:bg-[#151D27] transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group">
                  <span className="shrink-0 group-hover:scale-105 transition-transform">
                    {action.icon}
                  </span>
                  <span className="text-[12px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] leading-tight">{action.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Badges identité & promotion */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] text-[#0e2643] dark:text-[#F5F7FA] px-3 py-1.5 rounded-full font-mono text-[11px] font-semibold">
            Matricule : {user.matricule || "ETU001"}
          </span>
          {userNiveau === "NB" && (
            <span className="inline-flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/40 border border-orange-200/80 dark:border-orange-800/50 text-[#c2410c] dark:text-[#f69562] px-3 py-1.5 rounded-full text-[11px] font-semibold">
              <GraduationCap className="w-3.5 h-3.5" strokeWidth={1.8} />
              Promotion Nouveaux Bacheliers
            </span>
          )}
        </div>

        {/* Alerte officielle emploi du temps */}
        <div className="bg-white dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-orange-50 dark:bg-orange-950/30 text-[#e0511b] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#e0511b] mb-0.5">
                Emploi du temps officiel
              </p>
              <h3 className="font-serif text-[16px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
                {userNiveau === "NB"
                  ? "Planning fixe des cours Nouveaux Bacheliers"
                  : hasEDT
                    ? "Planning de la semaine validé"
                    : "Emploi du temps en cours de finalisation"}
              </h3>
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] mt-0.5">
                {userNiveau === "NB"
                  ? "Vos cours se tiennent du Lundi au Dimanche (21h00–23h00) selon votre filière."
                  : hasEDT
                    ? `Le planning officiel des cours est disponible pour votre classe (${user.classe?.code || "L1-MPI"}).`
                    : `L'administration publiera prochainement le planning officiel pour ${user.classe?.name || "L1-MPI"}.`}
              </p>
            </div>
          </div>

          <Link href="/etudiant/edt" className="w-full sm:w-auto shrink-0">
            <Button variant="accent" size="sm" className="w-full sm:w-auto min-h-[42px]" rightIcon={<ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />}>
              Consulter l&apos;EDT
            </Button>
          </Link>
        </div>

        {/* ============================================================================== */}
        {/* ENREGISTREMENTS & REPLAYS GOOGLE DRIVE (L1 & L2 SEULEMENT — MASQUÉ POUR NB) */}
        {/* ============================================================================== */}
        {userNiveau !== "NB" && (
          <DriveRecordingsBanner role="etudiant" userNiveau={userNiveau} variant="card" />
        )}

        {/* ============================================================================== */}
        {/* DERNIERS COURS PUBLIÉS (Cartes géométriques strictes) */}
        {/* ============================================================================== */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#e0521c] mb-0.5">
                Supports officiels
              </p>
              <h2 className="font-serif text-xl font-bold text-[#0f2744] dark:text-[#F5F7FA]">
                Derniers Cours &amp; Travaux Dirigés
              </h2>
            </div>
            <Link href="/etudiant/cours">
              <Button variant="ghost" size="sm" className="rounded-lg text-xs" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Tous les cours
              </Button>
            </Link>
          </div>

          {courses.length === 0 ? (
            <div className="bg-white dark:bg-[#111821] rounded-xl border border-dashed border-slate-300 dark:border-[#263241] p-8 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 dark:text-[#687585] mx-auto" />
              <p className="font-serif text-sm font-bold text-slate-800 dark:text-[#F5F7FA]">
                Aucun cours publié pour le moment
              </p>
              <p className="text-xs text-slate-500 dark:text-[#AAB4C0] max-w-sm mx-auto">
                L&apos;administration et vos enseignants publieront ici les fiches de cours, TD et syllabus officiels.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.slice(0, 4).map((c) => (
                <Card key={c.id} className="flex flex-col justify-between overflow-hidden rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821]">
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <Badge variant="primary" size="sm" uppercase>
                        {c.classe?.code || "Licence"}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(c.id)}
                        title={c.is_favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                        className="text-slate-300 dark:text-[#687585] hover:text-amber-500 dark:hover:text-amber-400 transition-colors p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${c.is_favorite ? "fill-amber-400 text-amber-500" : ""
                            }`}
                        />
                      </button>
                    </div>

                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#e0511b] mb-1">
                      {c.matiere?.name}
                    </p>

                    <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug line-clamp-2 mb-1.5">
                      {c.title}
                    </h3>

                    <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-2 leading-relaxed mb-4 flex-1">
                      {c.description}
                    </p>

                    <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between gap-2">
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
        </div>

        {/* ============================================================================== */}
        {/* COMMUNIQUÉS OFFICIELS */}
        {/* ============================================================================== */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#e0521c] mb-0.5">
                Information officielle
              </p>
              <h2 className="font-serif text-xl font-bold text-[#0f2744] dark:text-[#F5F7FA]">
                Communiqués de l&apos;Administration
              </h2>
            </div>
            <Link href="/etudiant/communiques">
              <Button variant="ghost" size="sm" className="rounded-lg text-xs" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Tous les communiqués
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {communiques.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-[#111821] p-5 rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-[#0e2643]/30 transition-colors"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.is_important && (
                      <Badge variant="accent" size="sm" uppercase>
                        Important
                      </Badge>
                    )}
                    <span className="text-[11px] text-slate-400 dark:text-[#687585] font-medium">
                      {new Date(item.created_at).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h4 className="font-serif text-base font-bold text-slate-900 dark:text-[#F5F7FA] leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-[#AAB4C0] line-clamp-2 leading-relaxed">
                    {item.content}
                  </p>
                </div>

                <Link href="/etudiant/communiques" className="shrink-0">
                  <Button variant="outline" size="sm" className="rounded-lg text-xs border-slate-200/90 dark:border-[#263241]">
                    Lire le communiqué
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>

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
