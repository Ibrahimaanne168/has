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
import { NouveauxBacheliersTimer } from "@/components/cours/NouveauxBacheliersTimer";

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
    { label: "Étudiants inscrits", value: studentsCount.toString(), icon: <Users className="w-5 h-5" strokeWidth={1.8} />, color: "text-[#0e2643] dark:text-cyan-400", bg: "bg-[#f5f7fa] dark:bg-[#151D27]", trend: "L1 et L2" },
    { label: "Enseignants actifs", value: profsCount.toString(), icon: <GraduationCap className="w-5 h-5" strokeWidth={1.8} />, color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-950/30", trend: "Personnel" },
    { label: "Cours et Chapitres", value: coursesCount.toString(), icon: <BookOpen className="w-5 h-5" strokeWidth={1.8} />, color: "text-blue-700 dark:text-cyan-400", bg: "bg-blue-50 dark:bg-[#151D27]", trend: coursesCount === 0 ? "Aucun publié" : `${coursesCount} actifs` },
    { label: "Emplois du temps", value: edtsCount.toString(), icon: <Calendar className="w-5 h-5" strokeWidth={1.8} />, color: "text-[#0e2643] dark:text-[#F5F7FA]", bg: "bg-[#f5f7fa] dark:bg-[#151D27]", trend: edtsCount === 0 ? "En attente" : `${edtsCount} validés` },
    { label: "Classes actives", value: MOCK_CLASSES.length.toString(), icon: <BarChart3 className="w-5 h-5" strokeWidth={1.8} />, color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/30", trend: "2024-2025" },
    { label: "Communiqués", value: communiquesCount.toString(), icon: <Bell className="w-5 h-5" strokeWidth={1.8} />, color: "text-purple-700 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-950/30", trend: communiquesCount === 0 ? "Aucun" : `${communiquesCount} publiés` },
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
      pageTitle="Supervision globale"
      pageSubtitle="Comptes, cours, filières et échanges."
    >
      <div className="space-y-6">
        <NouveauxBacheliersTimer />

        {/* Grille des statistiques — fluide sur PC */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5 sm:gap-5">
          {stats.map((s) => (
            <div key={s.label} className="bg-white dark:bg-[#111821] rounded-[18px] lg:rounded-[20px] border border-[#e6ebf2] dark:border-[#263241] p-4 sm:p-5 lg:p-6 shadow-[0_2px_10px_rgba(13,27,47,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#cdd7e5] dark:hover:border-[#38495d]">
              <div className="font-serif text-[28px] sm:text-[32px] lg:text-[42px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-none tabular-nums">{s.value}</div>
              <div className="text-[13px] lg:text-sm font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] mt-2.5">{s.label}</div>
              <div className="text-[11px] lg:text-xs text-[#5a6a80] dark:text-[#687585] mt-1 truncate">{s.trend}</div>
            </div>
          ))}
        </div>

        {/* Actions rapides Admin */}
        <div className="space-y-3.5">
          <h2 className="font-serif text-lg lg:text-[22px] font-bold text-[#0e2643] dark:text-[#F5F7FA]">Actions rapides</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5 sm:gap-3.5">
            {[
              { label: "Marketplace", href: "/admin/marketplace", icon: <ShoppingBag className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#f69562]" strokeWidth={1.75} /> },
              { label: "Étudiants", href: "/admin/etudiants", icon: <GraduationCap className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: "Valider", href: "/admin/inscriptions", icon: <UserCheck className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-emerald-400" strokeWidth={1.75} /> },
              { label: "Comptes", href: "/admin/comptes", icon: <Users className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: "Cours", href: "/admin/cours", icon: <BookOpen className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
              { label: "Emplois du temps", href: "/admin/edt", icon: <Calendar className="w-[18px] h-[18px] lg:w-5 lg:h-5 text-[#0e2643] dark:text-[#AAB4C0]" strokeWidth={1.75} /> },
            ].map((action) => (
              <Link key={action.href} href={action.href}>
                <div className="min-h-[82px] lg:min-h-[116px] bg-white dark:bg-[#111821] p-3 lg:p-4 rounded-[14px] lg:rounded-[18px] border border-[#e6ebf2] dark:border-[#263241] hover:border-[#0e2643]/35 dark:hover:border-[#e0511b]/50 hover:bg-[#eef2f7]/50 dark:hover:bg-[#151D27] transition-all text-center flex flex-col items-center justify-center gap-2 lg:gap-2.5 cursor-pointer group shadow-[0_2px_8px_rgba(13,27,47,0.03)]">
                  <span className="shrink-0 group-hover:scale-105 transition-transform">
                    {action.icon}
                  </span>
                  <span className="text-[12px] lg:text-[13px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] leading-tight">{action.label}</span>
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
                  <div className="w-8 h-8 rounded-full bg-[#eef2f7] dark:bg-[#151D27] text-[#0e2643] dark:text-[#AAB4C0] flex items-center justify-center shrink-0">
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
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-[#0e2643] dark:text-[#F5F7FA]">Points d&apos;Attention</h3>
              <Link href="/admin/communiques">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />}>Communiqués</Button>
              </Link>
            </div>
            <div className="space-y-3">
              <div className="p-3.5 rounded-[14px] bg-[#f5f7fa] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] flex items-start gap-3">
                <TrendingUp className="w-4 h-4 text-[#0e2643] dark:text-[#e0511b] shrink-0 mt-0.5" strokeWidth={1.8} />
                <div>
                  <p className="text-xs font-bold text-[#0e2643] dark:text-[#F5F7FA]">Emplois du temps</p>
                  <p className="text-[11px] text-[#5a6a80] dark:text-[#AAB4C0] mt-0.5">Plannings disponibles dans la section Emplois du temps</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
