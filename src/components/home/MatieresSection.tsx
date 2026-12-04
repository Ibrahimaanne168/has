"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { Matiere } from "@/lib/types";
import { MOCK_MATIERES } from "@/lib/data/mock-data";
import { getStoredMatieres } from "@/lib/academicStorage";

interface DisciplineGroup {
  key: string;
  title: string;
  items: Matiere[];
}

function classifyDiscipline(m: Matiere, isEn: boolean): { key: string; title: string } {
  const n = m.name.toLowerCase();
  if (n.includes("chimie")) {
    return { key: "chimie", title: isEn ? "Chemistry" : "Chimie" };
  }
  if (n.includes("economie") || n.includes("économie") || n.includes("finance")) {
    return {
      key: "economie",
      title: isEn ? "Economics and Finance" : "Économie et Finance",
    };
  }
  if (
    n.includes("python") ||
    n.includes("langage c") ||
    n.includes("base de données") ||
    n.includes("algo") ||
    n.includes("sql") ||
    n.includes("architecture") ||
    n.includes("info")
  ) {
    return { key: "info", title: isEn ? "Computer Science" : "Informatique" };
  }
  if (
    n.includes("mécanique") ||
    n.includes("mecanique") ||
    n.includes("electricit") ||
    n.includes("électricit") ||
    n.includes("optique") ||
    n.includes("thermodynamique") ||
    n.includes("magnétostatique") ||
    n.includes("magnetostatique") ||
    n.includes("électromagnét") ||
    n.includes("electromagnet") ||
    n.includes("physique")
  ) {
    return { key: "physique", title: isEn ? "Physics" : "Physique" };
  }
  return { key: "maths", title: isEn ? "Mathematics" : "Mathématiques" };
}

const DISCIPLINE_ORDER = ["maths", "physique", "info", "chimie", "economie"];

export function MatieresSection() {
  const { t, language } = useLanguage();
  const [activeSpace, setActiveSpace] = useState<"NB" | "L1" | "L2">("NB");
  const [matieres, setMatieres] = useState<Matiere[]>(MOCK_MATIERES);

  useEffect(() => {
    setMatieres(getStoredMatieres());
    const onUpdate = () => setMatieres(getStoredMatieres());
    window.addEventListener("has_academic_storage_updated", onUpdate);
    return () => window.removeEventListener("has_academic_storage_updated", onUpdate);
  }, []);

  const isEn = language === "en";

  const groupedList = useMemo<DisciplineGroup[]>(() => {
    const filtered = matieres.filter((m) => {
      const niv = (m.niveau || "").toUpperCase();
      const cls = (m.classes || []).map((c) => c.toUpperCase());
      const isNB = niv === "NB" || cls.some((c) => c.startsWith("NB"));
      const isL2 = niv === "L2" || cls.some((c) => c.startsWith("L2"));
      if (activeSpace === "NB") return isNB;
      if (activeSpace === "L2") return isL2 && !isNB;
      return !isNB && !isL2;
    });

    const buckets = new Map<string, DisciplineGroup>();
    for (const m of filtered) {
      const { key, title } = classifyDiscipline(m, isEn);
      const existing = buckets.get(key);
      if (existing) {
        existing.items.push(m);
      } else {
        buckets.set(key, { key, title, items: [m] });
      }
    }

    return Array.from(buckets.values()).sort(
      (a, b) => DISCIPLINE_ORDER.indexOf(a.key) - DISCIPLINE_ORDER.indexOf(b.key)
    );
  }, [matieres, activeSpace, isEn]);

  return (
    <section
      id="matieres"
      className="py-16 sm:py-24 bg-white dark:bg-[#0E131B] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <h2 className="font-serif text-[26px] sm:text-[36px] lg:text-[42px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
            {isEn ? "Our Subjects" : "Nos Matières"}
          </h2>

          {/* Sélecteur NB / L1 / L2 */}
          <div
            role="tablist"
            aria-label="Niveau universitaire"
            className="grid grid-cols-3 sm:inline-grid p-1 rounded-[14px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSpace === "NB"}
              onClick={() => setActiveSpace("NB")}
              className={`min-h-[44px] px-3 sm:px-5 rounded-[10px] text-xs sm:text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${
                activeSpace === "NB"
                  ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                  : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA]"
              }`}
            >
              {isEn ? "New Bac (NB)" : "Nouveaux Bacheliers"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSpace === "L1"}
              onClick={() => setActiveSpace("L1")}
              className={`min-h-[44px] px-3 sm:px-5 rounded-[10px] text-xs sm:text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${
                activeSpace === "L1"
                  ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                  : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA]"
              }`}
            >
              {t("tab_l1")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSpace === "L2"}
              onClick={() => setActiveSpace("L2")}
              className={`min-h-[44px] px-3 sm:px-5 rounded-[10px] text-xs sm:text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${
                activeSpace === "L2"
                  ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                  : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA]"
              }`}
            >
              {t("tab_l2")}
            </button>
          </div>
        </div>

        {/* Cartes par discipline avec les matières de la base de données */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-4 sm:gap-6">
          {groupedList.map((group) => (
            <div
              key={group.key}
              className="animate-fade-up bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[20px] p-5 sm:p-6 lg:p-7 shadow-[0_2px_10px_rgba(13,27,47,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cdd7e5] dark:hover:border-[#38495d]"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="font-serif text-[20px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                  {group.title}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#e6ebf2] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] text-xs font-semibold">
                  {activeSpace}
                </span>
              </div>

              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className="text-[14px] sm:text-[15px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA] leading-snug"
                  >
                    {item.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
