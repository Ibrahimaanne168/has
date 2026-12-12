"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  MessageSquare,
  ArrowRight,
  ExternalLink,
  Calendar,
  Users,
  CheckCircle2,
  Video,
  Clock,
  Copy,
  User,
  GraduationCap,
  Eye,
  Download,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";
import {
  getStoredCourses,
  getStoredDirectMessages,
  getStudentsForProfesseur,
  getStoredSeancesEDT,
  syncSeancesWithServer,
  syncCoursesWithServer,
} from "@/lib/academicStorage";
import { Cours, Message, SeanceEDT } from "@/lib/types";
import { ProfEmailVerificationBanner } from "@/components/professeur/ProfEmailVerificationBanner";
import { ProfMeetModal } from "@/components/professeur/ProfMeetModal";
import { NouveauxBacheliersTimer } from "@/components/cours/NouveauxBacheliersTimer";
import { PdfViewerModal } from "@/components/ui/PdfViewerModal";
import { downloadOrOpenDocument, getCourseDownloadUrl } from "@/lib/fileDownload";

export default function ProfesseurDashboard() {
  const { prof } = useCurrentProfesseur();
  const [courses, setCourses] = useState<Cours[]>(() => {
    if (typeof window === "undefined") return [];
    return getStoredCourses();
  });
  const [directMessages, setDirectMessages] = useState<Message[]>(() => {
    if (typeof window === "undefined") return [];
    return getStoredDirectMessages();
  });
  const [seances, setSeances] = useState<SeanceEDT[]>(() => {
    if (typeof window === "undefined") return [];
    return getStoredSeancesEDT();
  });
  const [editingMeetSeance, setEditingMeetSeance] = useState<SeanceEDT | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [viewingCourse, setViewingCourse] = useState<Cours | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const authRole = localStorage.getItem("has_auth_role");
      const authIdent = (localStorage.getItem("has_auth_identifier") || "").toLowerCase();
      if (
        authRole === "admin" ||
        authIdent === "ibou" ||
        authIdent === "halil" ||
        authIdent.startsWith("ibou@") ||
        authIdent.startsWith("halil@")
      ) {
        window.location.href = "/admin";
        return;
      }
    }
    syncSeancesWithServer().then((s) => setSeances(s)).catch(() => { });
    syncCoursesWithServer().then((c: Cours[]) => setCourses(c)).catch(() => { });
    const handleUpdate = () => {
      setCourses(getStoredCourses());
      setDirectMessages(getStoredDirectMessages());
      setSeances(getStoredSeancesEDT());
    };
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", handleUpdate);
  }, []);

  // Séances de cours de l'EDT assignées à cet enseignant
  const mySeances = seances.filter((s) => {
    return Boolean(
      (prof.id && s.professeur_id === prof.id) ||
      (prof.matricule && s.professeur_id === prof.matricule) ||
      (prof.full_name && s.professeur_nom && s.professeur_nom.toLowerCase().includes(prof.full_name.toLowerCase())) ||
      (prof.nom && prof.nom.toLowerCase() !== "ba" && s.professeur_nom && s.professeur_nom.toLowerCase().includes(prof.nom.toLowerCase())) ||
      ((prof.username === "kady" || (prof.full_name && prof.full_name.toLowerCase().includes("kady"))) &&
        s.professeur_nom && (s.professeur_nom.toLowerCase().includes("kady") || s.professeur_nom.toLowerCase().includes("papa kady"))) ||
      ((prof.username === "kalidou" || (prof.full_name && prof.full_name.toLowerCase().includes("kalidou"))) &&
        s.professeur_nom && s.professeur_nom.toLowerCase().includes("kalidou")) ||
      ((prof.username === "halilsamb" || (prof.nom && prof.nom.toLowerCase().includes("samb"))) &&
        s.professeur_nom && s.professeur_nom.toLowerCase().includes("halil")) ||
      (prof.nom && prof.nom.toLowerCase().includes("thiam") && s.professeur_nom && s.professeur_nom.toLowerCase().includes("thiam")) ||
      (((prof.nom && prof.nom.toLowerCase().includes("sow")) || (prof.prenom && prof.prenom.toLowerCase().includes("diop"))) &&
        s.professeur_nom && (s.professeur_nom.toLowerCase().includes("diop") || s.professeur_nom.toLowerCase().includes("sow"))) ||
      ((prof.username === "mamour" || (prof.full_name && prof.full_name.toLowerCase().includes("mamour"))) &&
        s.professeur_nom && (s.professeur_nom.toLowerCase().includes("mamour") || s.professeur_nom.toLowerCase().includes("diop"))) ||
      ((prof.username === "ibusaki" || prof.email?.toLowerCase().startsWith("ibrahima.anne")) &&
        s.professeur_nom && s.professeur_nom.toLowerCase().includes("ibrahima anne")) ||
      (prof.nom && prof.nom.toLowerCase().includes("ndiaye") && s.professeur_nom && s.professeur_nom.toLowerCase().includes("ndiogou"))
    );
  });

  // Cours strictement associés à ce professeur (par id, matricule, email, username ou matière)
  const myCourses = courses.filter((c) => {
    const profIdMatch = c.professeur_id === prof.id || c.professeur?.id === prof.id;
    const profMatriculeMatch = prof.matricule && (c.professeur?.matricule === prof.matricule || c.professeur_id === prof.matricule);
    const profEmailMatch = prof.email && c.professeur?.email?.toLowerCase() === prof.email.toLowerCase();
    const profUsernameMatch = prof.username && (c.professeur?.username === prof.username || (c.professeur?.email && c.professeur.email.toLowerCase().includes(prof.username.toLowerCase())));
    const profNameMatch = prof.nom && c.professeur?.full_name?.toLowerCase().includes(prof.nom.toLowerCase());
    const profMatiereMatch = prof.matieres?.some(
      (pm) => pm.code === c.matiere?.code || String(pm.id) === String(c.matiere_id) || pm.nom.toLowerCase() === c.matiere?.name?.toLowerCase()
    );
    return profIdMatch || profMatriculeMatch || profEmailMatch || profUsernameMatch || profNameMatch || profMatiereMatch;
  });

  // Messages réellement reçus par cet enseignant
  const receivedMessages = directMessages.filter((m) =>
    m.receiver_id === prof.id ||
    m.receiver_id === prof.matricule ||
    (prof.email && m.receiver_id === prof.email) ||
    m.receiver_id === String(prof.user_id)
  );

  const unreadMessagesCount = receivedMessages.filter((m) => !m.is_read).length;

  // Classes encadrées déduites du profil du professeur
  const classesEncadrees = prof.classes || (prof.matieres && prof.matieres.length > 0 ? ["L1-MPI", "L2-MPI"] : []);
  const classesCount = classesEncadrees.length;

  // Effectif réel des étudiants inscrits dans les classes de cet enseignant (aucune fausse donnée)
  const realStudents = getStudentsForProfesseur(prof);
  const realStudentsCount = realStudents.length;
  const meetActiveCount = mySeances.filter((s) => Boolean(s.meet_url)).length;

  const stats = [
    {
      label: "Cours publiés",
      value: myCourses.length.toString(),
      sub: myCourses.length > 0 ? `${myCourses.length} actif(s)` : "Aucun publié",
    },
    {
      label: "Classes encadrées",
      value: classesCount.toString(),
      sub: classesCount > 0 ? classesEncadrees.slice(0, 2).join(", ") : "Aucune classe",
    },
    {
      label: "Séances EDT",
      value: mySeances.length.toString(),
      sub: mySeances.length > 0 ? "Programmées" : "En attente",
    },
    {
      label: "Liens Meet",
      value: meetActiveCount.toString(),
      sub: mySeances.length > 0 ? `${meetActiveCount}/${mySeances.length} prêts` : "Aucun requis",
    },
    {
      label: "Messages reçus",
      value: receivedMessages.length.toString(),
      sub: unreadMessagesCount > 0 ? `${unreadMessagesCount} non lu(s)` : "Tous lus",
    },
    {
      label: "Étudiants",
      value: realStudentsCount.toString(),
      sub: realStudentsCount === 0 ? "Aucun inscrit" : `${realStudentsCount} inscrit(s)`,
    },
  ];

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      matriculeOrTitle={prof.matricule && prof.matricule !== "PROF-HAS" ? prof.matricule : "PRF001"}
      pageTitle={`Bienvenue, ${prof.full_name}`}
      pageSubtitle={`${prof.specialite || "Enseignant HAS"} · Cours, séances et échanges.`}
    >
      <div className="space-y-6">
        {/* Bannière de certification de l'adresse email officielle */}
        <ProfEmailVerificationBanner />

        <NouveauxBacheliersTimer />

        {/* Grille des statistiques — fluide sur PC */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5 sm:gap-5">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-white dark:bg-[#111821] rounded-[18px] lg:rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-4 sm:p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0e2643]/25">
              <div className="font-serif text-[28px] sm:text-[32px] lg:text-[36px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none tabular-nums">{stat.value}</div>
              <div className="text-[13px] lg:text-sm font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mt-2.5">{stat.label}</div>
              <div className="text-[11px] lg:text-xs text-[#5a6a80] dark:text-[#687585] mt-1 truncate">{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Actions rapides Enseignant */}
        <div className="space-y-3.5">
          <h2 className="font-serif text-lg lg:text-[22px] font-bold text-[#0e2643] dark:text-[#F5F7FA]">Actions rapides</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5 sm:gap-3.5">
            {[
              { label: "Mes cours", href: "/professeur/cours", icon: <BookOpen className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#e0511b] dark:text-[#f69562]" strokeWidth={1.75} /> },
              { label: "Étudiants", href: "/professeur/etudiants", icon: <GraduationCap className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: "Emplois du temps", href: "/professeur/edt", icon: <Calendar className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: unreadMessagesCount > 0 ? `Messages (${unreadMessagesCount})` : "Messages", href: "/professeur/messages", icon: <MessageSquare className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: "Salons chat", href: "/professeur/chat", icon: <Users className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: "Mon profil", href: "/professeur/profil", icon: <User className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
            ].map((action) => (
              <Link key={action.href} href={action.href}>
                <div className="min-h-[82px] lg:min-h-[96px] bg-white dark:bg-[#111821] p-3 lg:p-4 rounded-[14px] lg:rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/35 dark:hover:border-[#e0511b]/50 hover:bg-[#eef2f7]/50 dark:hover:bg-[#151D27] transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group shadow-[0_2px_8px_rgba(13,27,47,0.03)]">
                  <span className="shrink-0 group-hover:scale-105 transition-transform">
                    {action.icon}
                  </span>
                  <span className="text-[12px] lg:text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] leading-tight">{action.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Mes derniers cours publiés */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#0f2744] dark:text-[#F5F7FA]">Mes Cours Récemment Publiés</h2>
              <p className="text-xs text-slate-500 dark:text-[#AAB4C0]">Supports officiels déposés par {prof.full_name}</p>
            </div>
            <Link href="/professeur/cours">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Gérer mes cours
              </Button>
            </Link>
          </div>

          {myCourses.length === 0 ? (
            <div className="bg-white dark:bg-[#111821] rounded-xl border border-dashed border-slate-300 dark:border-[#263241] p-8 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 dark:text-[#687585] mx-auto" />
              <p className="font-serif text-sm font-bold text-slate-800 dark:text-[#F5F7FA]">
                Aucun cours publié pour le moment
              </p>
              <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] max-w-sm mx-auto">
                Publiez votre premier support depuis Gestion des Cours.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4 sm:gap-5">
              {myCourses.slice(0, 3).map((c) => (
                <div key={c.id} className="bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] flex flex-col justify-between hover:-translate-y-0.5 hover:border-[#0e2643]/35 dark:hover:border-[#e0511b]/50 transition-all duration-200">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#e0511b]">
                        {c.matiere?.code || "COURS"}
                      </span>
                      {c.classe?.code && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA]">
                          {c.classe.code}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">{c.title}</h3>
                    {c.description && <p className="text-xs text-[#5a6a80] dark:text-[#AAB4C0] line-clamp-2">{c.description}</p>}
                  </div>
                  <div className="pt-3 border-t border-[#e6ebf2] dark:border-[#263241] flex items-center justify-between text-xs text-[#5a6a80] dark:text-[#687585] mt-4">
                    <span>{new Date(c.created_at).toLocaleDateString("fr-FR")}</span>
                    {c.file_url && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewingCourse(c)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-[10px] bg-[#0e2643] hover:bg-[#16355c] text-white transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Consulter</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            const name = c.file_name || `${c.title}.pdf`;
                            downloadOrOpenDocument(getCourseDownloadUrl(c, name), name, e);
                          }}
                          title="Télécharger le support PDF"
                          className="w-9 h-9 inline-flex items-center justify-center rounded-[10px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#42526a] dark:text-[#AAB4C0] hover:text-[#0e2643] transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── MES SÉANCES DE L'EMPLOI DU TEMPS & LIENS GOOGLE MEET ── */}
        <div id="seances-meet" className="space-y-4 pt-4 border-t border-[#e6ebf2] dark:border-[#263241]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-[#e0521c]" />
                <h2 className="font-serif text-xl font-bold text-[#0f2744] dark:text-[#F5F7FA]">
                  Mes séances de l&apos;emploi du temps et liens Google Meet
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-[#AAB4C0] mt-1">
                L&apos;administration planifie vos horaires. Vous recevez un rappel <strong>1 heure avant</strong> pour créer et renseigner votre lien Meet.
              </p>
            </div>
            <Link href="/professeur/edt">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Grille complète EDT
              </Button>
            </Link>
          </div>

          {mySeances.length === 0 ? (
            <div className="bg-white dark:bg-[#111821] rounded-xl border border-dashed border-slate-300 dark:border-[#263241] p-8 text-center space-y-2">
              <Calendar className="w-8 h-8 text-slate-300 dark:text-[#687585] mx-auto" />
              <p className="font-serif text-sm font-bold text-slate-800 dark:text-[#F5F7FA]">
                Aucune séance programmée pour vous dans l&apos;emploi du temps
              </p>
              <p className="text-xs text-slate-500 dark:text-[#AAB4C0] max-w-sm mx-auto">
                Dès que l&apos;administration planifiera un cours pour vous, il apparaîtra ici avec la possibilité d&apos;y associer votre lien Meet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4 sm:gap-5">
              {mySeances.map((s) => (
                <div
                  key={s.id}
                  className="bg-white dark:bg-[#111821] rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] flex flex-col justify-between hover:-translate-y-0.5 hover:border-[#0e2643]/35 transition-all duration-200"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e6ebf2] dark:border-[#263241]">
                      <span className="px-3 py-1 rounded-full bg-[#0e2643] text-white dark:bg-[#1a385c] font-bold text-[11px] uppercase tracking-wider">
                        {s.jour}
                      </span>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fdf1eb] dark:bg-[#151D27] text-[#c2410c] dark:text-[#f69562] font-bold text-[11px]">
                        <Clock className="w-3 h-3" strokeWidth={1.8} />
                        <span>{s.heure_debut} – {s.heure_fin}</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-serif text-[17px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                        {s.matiere_nom}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#F5F7FA]">
                          {s.niveau || "HAS"}
                        </span>
                        {s.filieres && s.filieres.length > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] text-[#5a6a80] dark:text-[#AAB4C0]">
                            {s.filieres.join(" · ")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2">
                      {s.meet_url ? (
                        <div className="p-3 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] space-y-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#0e2643] dark:text-[#F5F7FA]">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#0d8a53]" strokeWidth={1.8} />
                              Lien Meet actif
                            </span>
                            <span className="text-[11px] font-semibold text-[#0d8a53]">Prêt</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={s.meet_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 min-h-[40px] py-2 px-3 rounded-[10px] bg-[#0e2643] hover:bg-[#16355c] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-0.5"
                            >
                              <Video className="w-3.5 h-3.5 text-[#f69562]" strokeWidth={1.8} />
                              Lancer Meet
                              <ExternalLink className="w-3 h-3 opacity-80" />
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                navigator?.clipboard?.writeText(s.meet_url!);
                                setCopiedLink(s.meet_url!);
                                setTimeout(() => setCopiedLink(null), 2500);
                              }}
                              title="Copier le lien"
                              className="w-10 h-10 rounded-[10px] border border-[#e6ebf2] dark:border-[#263241] bg-white dark:bg-[#111821] text-[#42526a] dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors hover:bg-[#eef2f7]"
                            >
                              {copiedLink === s.meet_url ? (
                                <CheckCircle2 className="w-4 h-4 text-[#0d8a53]" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingMeetSeance(s)}
                            className="w-full min-h-[38px] py-1.5 px-3 rounded-[10px] bg-[#fdf1eb] hover:bg-[#fae4d8] dark:bg-[#111821] dark:hover:bg-[#1b2432] border border-[#f5d5c6] dark:border-[#263241] text-[#c2410c] dark:text-[#f69562] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Users className="w-3.5 h-3.5" strokeWidth={1.8} />
                            <span>Gérer mon Meet (Présences &amp; E-mails)</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fdf1eb] dark:bg-[#151D27] text-[#c2410c] dark:text-[#f69562] text-[11px] font-semibold">
                            Lien Meet requis
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingMeetSeance(s)}
                            className="w-full min-h-[42px] py-2 px-3 rounded-[10px] bg-[#e0511b] hover:bg-[#c84418] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                          >
                            <Video className="w-4 h-4" strokeWidth={1.8} />
                            Gérer / Ajouter mon Meet
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal de création / modification du lien Meet */}
        <ProfMeetModal
          seance={editingMeetSeance}
          isOpen={Boolean(editingMeetSeance)}
          onClose={() => setEditingMeetSeance(null)}
          onSaved={(updated) => {
            setSeances((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
            setEditingMeetSeance(null);
          }}
          userEmail={prof.email}
        />

        {/* Visionneuse plein écran avec téléchargement autorisé pour l'enseignant */}
        <PdfViewerModal
          isOpen={!!viewingCourse}
          onClose={() => setViewingCourse(null)}
          courseId={viewingCourse?.id}
          fileUrl={viewingCourse?.file_url || null}
          fileName={viewingCourse?.file_name}
          title={viewingCourse?.title || "Support de cours"}
          matiereName={viewingCourse?.matiere?.name}
          professeurName={viewingCourse?.professeur?.full_name || prof.full_name}
          allowDownload
        />
      </div>
    </DashboardLayout>
  );
}
