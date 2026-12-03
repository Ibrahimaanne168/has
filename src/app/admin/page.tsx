"use client";

import React from "react";
import Link from "next/link";
import {
  Users, BookOpen, GraduationCap, BarChart3,
  ArrowRight, TrendingUp, Calendar, Bell,
  UserCheck, ShoppingBag, Plus, Mail, Check,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { MOCK_CLASSES } from "@/lib/data/mock-data";
import { getStoredCourses, getStoredEDTs, getStoredCommuniques, getStoredProfesseurs, getStoredStudents, syncCoursesWithServer } from "@/lib/academicStorage";
import { Cours } from "@/lib/types";

export default function AdminDashboard() {
  const [coursesCount, setCoursesCount] = React.useState(0);
  const [edtsCount, setEdtsCount] = React.useState(0);
  const [communiquesCount, setCommuniquesCount] = React.useState(0);
  const [profsCount, setProfsCount] = React.useState(6);
  const [studentsCount, setStudentsCount] = React.useState(0);

  React.useEffect(() => {
    setCoursesCount(getStoredCourses().length);
    setEdtsCount(getStoredEDTs().length);
    setCommuniquesCount(getStoredCommuniques().length);
    setProfsCount(getStoredProfesseurs().length);
    setStudentsCount(getStoredStudents().length);

    syncCoursesWithServer().then((c: Cours[]) => {
      if (c) setCoursesCount(c.length);
    });

    const handleUpdate = () => {
      setCoursesCount(getStoredCourses().length);
      setEdtsCount(getStoredEDTs().length);
      setCommuniquesCount(getStoredCommuniques().length);
      setProfsCount(getStoredProfesseurs().length);
      setStudentsCount(getStoredStudents().length);
    };
    window.addEventListener("has_academic_storage_updated", handleUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", handleUpdate);
  }, []);

  const stats = [
    { label: "Étudiants inscrits", value: studentsCount.toString(), icon: <Users className="w-5 h-5" strokeWidth={1.8} />, color: "text-[#0e2643] dark:text-cyan-400", bg: "bg-[#f5f7fa] dark:bg-[#151D27]", trend: "L1 et L2 — MPI, SML, MIASS" },
    { label: "Enseignants actifs", value: profsCount.toString(), icon: <GraduationCap className="w-5 h-5" strokeWidth={1.8} />, color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/30", trend: "Personnel enseignant" },
    { label: "Cours et Chapitres", value: coursesCount.toString(), icon: <BookOpen className="w-5 h-5" strokeWidth={1.8} />, color: "text-blue-700 dark:text-cyan-400", bg: "bg-blue-50 dark:bg-[#151D27]", trend: coursesCount === 0 ? "Aucun publié" : `${coursesCount} actif(s)` },
    { label: "Emplois du temps", value: edtsCount.toString(), icon: <Calendar className="w-5 h-5" strokeWidth={1.8} />, color: "text-[#0e2643] dark:text-[#F5F7FA]", bg: "bg-[#f5f7fa] dark:bg-[#151D27]", trend: edtsCount === 0 ? "En attente" : `${edtsCount} validé(s)` },
    { label: "Classes actives", value: MOCK_CLASSES.length.toString(), icon: <BarChart3 className="w-5 h-5" strokeWidth={1.8} />, color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/30", trend: "Session en cours" },
    { label: "Communiqués", value: communiquesCount.toString(), icon: <Bell className="w-5 h-5" strokeWidth={1.8} />, color: "text-purple-700 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/30", trend: communiquesCount === 0 ? "Aucun" : `${communiquesCount} publié(s)` },
  ];

  const recentActions = [
    { action: "Système académique initialisé", detail: "Configuration Halil Académie Scientifique", time: "En continu", type: "creation" },
  ];

  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@halil-academie.com"
      matriculeOrTitle="ADM001"
      pageTitle="Supervision Globale"
      pageSubtitle="Pilotez les comptes, cours, emplois du temps et échanges académiques."
    >
      <div className="space-y-6">
        {/* Grille des statistiques */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white dark:bg-[#111821] rounded-[16px] border border-[#e6ebf2] dark:border-[#263241] p-4 sm:p-5 space-y-2.5 transition-colors">
              <div className={`w-10 h-10 rounded-[12px] ${s.bg} border border-transparent dark:border-[#263241] flex items-center justify-center ${s.color}`}>
                {s.icon}
              </div>
              <div>
                <div className="font-serif text-2xl sm:text-[26px] font-bold text-[#0d1b2f] dark:text-[#F5F7FA] leading-none">{s.value}</div>
                <div className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mt-1.5">{s.label}</div>
                <div className="text-[11px] text-[#5a6a80] dark:text-[#687585] mt-0.5 truncate">{s.trend}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Actions rapides Admin */}
        <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-lg font-bold text-[#0e2643] dark:text-[#F5F7FA]">Actions rapides</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: "Marketplace PDF", href: "/admin/marketplace", icon: <ShoppingBag className="w-[18px] h-[18px] text-[#c2410c] dark:text-[#f69562]" strokeWidth={1.8} /> },
              { label: "Liste des Étudiants", href: "/admin/etudiants", icon: <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
              { label: "Valider Inscriptions", href: "/admin/inscriptions", icon: <UserCheck className="w-[18px] h-[18px] text-emerald-600 dark:text-emerald-400" strokeWidth={1.8} /> },
              { label: "Gérer les comptes", href: "/admin/comptes", icon: <Users className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
              { label: "Cours et Chapitres", href: "/admin/cours", icon: <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
              { label: "Publier EDT", href: "/admin/edt", icon: <Calendar className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
              { label: "Communiqués", href: "/admin/communiques", icon: <Bell className="w-[18px] h-[18px]" strokeWidth={1.8} /> },
            ].map((action) => (
              <Link key={action.href} href={action.href}>
                <div className="min-h-[88px] p-3.5 rounded-[14px] border border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/40 dark:hover:border-[#e0511b]/50 hover:bg-[#f5f7fa] dark:hover:bg-[#151D27] transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group">
                  <div className="w-10 h-10 rounded-[12px] bg-[#f5f7fa] dark:bg-[#151D27] text-[#0e2643] dark:text-[#f69562] border border-[#e6ebf2] dark:border-[#263241] flex items-center justify-center group-hover:bg-[#0e2643] dark:group-hover:bg-[#e0511b] group-hover:text-white transition-colors">
                    {action.icon}
                  </div>
                  <span className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] leading-tight">{action.label}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Activité récente & Points d'attention */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Activité Récente</h3>
              <Link href="/admin/audit">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />}>Journal complet</Button>
              </Link>
            </div>
            <div className="space-y-3">
              {recentActions.map((a, i) => (
                <div key={i} className="flex items-start gap-3 pb-3 border-b border-[#e6ebf2] dark:border-[#263241] last:border-0 last:pb-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    a.type === "creation" ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300" :
                    a.type === "info" ? "bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300" :
                    a.type === "message" ? "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300" :
                    "bg-[#f5f7fa] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0]"
                  }`}>
                    {a.type === "creation" ? <Plus className="w-4 h-4" strokeWidth={1.8} /> : a.type === "message" ? <Mail className="w-4 h-4" strokeWidth={1.8} /> : <Check className="w-4 h-4" strokeWidth={1.8} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] truncate">{a.action}</p>
                    <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] truncate">{a.detail}</p>
                  </div>
                  <span className="text-[10px] text-[#5a6a80] dark:text-[#687585] shrink-0">{a.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#111821] rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] p-5 sm:p-6 space-y-4">
            <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Points d&apos;Attention</h3>
            <div className="space-y-3">
              <div className="p-3.5 rounded-[14px] bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 flex items-start gap-3">
                <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" strokeWidth={1.8} />
                <div>
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Emplois du temps</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400/90 mt-0.5">Plannings validés pour Licence 1 et Licence 2</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
