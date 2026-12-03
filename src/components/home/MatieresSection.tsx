"use client";

import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

interface MatiereEntry {
  name: string;
  detail?: string;
}

interface MatiereCategory {
  title: string;
  items: MatiereEntry[];
}

const MATIERES_FR_L1: MatiereCategory[] = [
  {
    title: "Mathématiques",
    items: [
      { name: "Analyse 1", detail: "Suites, Limites et Continuité" },
      { name: "Algèbre 1", detail: "Espaces Vectoriels et Matrices" },
      { name: "Analyse 2", detail: "Calcul Intégral et Développements" },
      { name: "Algèbre 2", detail: "Déterminants et Espaces Euclidiens" },
    ],
  },
  {
    title: "Physique",
    items: [
      { name: "Mécanique du Point" },
      { name: "Électricité", detail: "Régimes continu et transitoire" },
      { name: "Optique Géométrique" },
    ],
  },
  {
    title: "Informatique",
    items: [
      { name: "Programmation Python Fondamentale" },
      { name: "Langage C et Gestion Mémoire" },
      { name: "Algorithmique et Structures de Données" },
    ],
  },
];

const MATIERES_FR_L2: MatiereCategory[] = [
  {
    title: "Mathématiques",
    items: [
      { name: "Analyse 3", detail: "Séries numériques et Fourier" },
      { name: "Algèbre 3", detail: "Réduction et Diagonalisation" },
      { name: "Analyse Numérique Matricielle", detail: "LU, QR" },
      { name: "Probabilités et Statistique Inférentielle" },
    ],
  },
  {
    title: "Physique",
    items: [
      { name: "Mécanique Générale des Solides" },
      { name: "Thermodynamique et Cycles Thermiques" },
      { name: "Magnétostatique et Induction Électromagnétique" },
    ],
  },
  {
    title: "Informatique",
    items: [
      { name: "POO Python Avancée et Design Patterns" },
      { name: "Bases de Données Relationnelles et SQL" },
      { name: "Architecture des Ordinateurs" },
    ],
  },
];

const MATIERES_EN_L1: MatiereCategory[] = [
  {
    title: "Mathematics",
    items: [
      { name: "Calculus 1", detail: "Sequences, Limits and Continuity" },
      { name: "Linear Algebra 1", detail: "Vector Spaces and Matrices" },
      { name: "Calculus 2", detail: "Integration and Taylor Expansions" },
      { name: "Linear Algebra 2", detail: "Determinants and Euclidean Spaces" },
    ],
  },
  {
    title: "Physics",
    items: [
      { name: "Point Particle Mechanics" },
      { name: "Electromagnetism", detail: "DC and Transient Circuits" },
      { name: "Geometrical Optics" },
    ],
  },
  {
    title: "Computer Science",
    items: [
      { name: "Core Python Programming" },
      { name: "C Language and Dynamic Memory" },
      { name: "Algorithms and Fundamental Data Structures" },
    ],
  },
];

const MATIERES_EN_L2: MatiereCategory[] = [
  {
    title: "Mathematics",
    items: [
      { name: "Analysis 3", detail: "Infinite Series and Fourier Analysis" },
      { name: "Linear Algebra 3", detail: "Matrix Diagonalization and Jordan" },
      { name: "Numerical Matrix Analysis", detail: "LU, QR Decompositions" },
      { name: "Probability and Inferential Statistics" },
    ],
  },
  {
    title: "Physics",
    items: [
      { name: "Rigid Body Mechanics" },
      { name: "Thermodynamics and Heat Engines" },
      { name: "Magnetostatics and Electromagnetic Induction" },
    ],
  },
  {
    title: "Computer Science",
    items: [
      { name: "Advanced OOP Python and Software Patterns" },
      { name: "Relational Databases, Schema Design and SQL" },
      { name: "Computer Architecture and Low-Level Systems" },
    ],
  },
];

export function MatieresSection() {
  const { t, language } = useLanguage();
  const [activeSpace, setActiveSpace] = useState<"L1" | "L2">("L1");

  const isEn = language === "en";
  const currentList =
    activeSpace === "L1"
      ? isEn
        ? MATIERES_EN_L1
        : MATIERES_FR_L1
      : isEn
        ? MATIERES_EN_L2
        : MATIERES_FR_L2;

  return (
    <section
      id="matieres"
      className="py-16 sm:py-24 bg-white dark:bg-[#0E131B] border-b border-[#e6ebf2] dark:border-[#263241] transition-colors"
    >
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <h2 className="font-serif text-[26px] sm:text-[36px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-tight">
            {isEn ? "Our Subjects" : "Nos Matières"}
          </h2>

          {/* Sélecteur L1 / L2 type maquette */}
          <div
            role="tablist"
            aria-label="Niveau universitaire"
            className="grid grid-cols-2 sm:inline-grid p-1 rounded-[14px] bg-[#eef2f7] dark:bg-[#151D27] border border-[#e6ebf2] dark:border-[#263241] w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSpace === "L1"}
              onClick={() => setActiveSpace("L1")}
              className={`min-h-[44px] px-5 rounded-[10px] text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${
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
              className={`min-h-[44px] px-5 rounded-[10px] text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6093cb] ${
                activeSpace === "L2"
                  ? "bg-white dark:bg-[#0e2643] text-[#0d1b2f] dark:text-white shadow-[0_1px_2px_rgba(13,27,47,0.06)]"
                  : "text-[#5a6a80] dark:text-[#AAB4C0] hover:text-[#0d1b2f] dark:hover:text-[#F5F7FA]"
              }`}
            >
              {t("tab_l2")}
            </button>
          </div>
        </div>

        {/* Cartes par discipline */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {currentList.map((category) => (
            <div
              key={category.title}
              className="bg-[#f5f7fa] dark:bg-[#111821] border border-[#e6ebf2] dark:border-[#263241] rounded-[18px] p-5 sm:p-6 shadow-[0_1px_2px_rgba(13,27,47,0.04)] transition-colors"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="font-serif text-[20px] font-bold text-[#0e2643] dark:text-[#F5F7FA] leading-snug">
                  {category.title}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#e6ebf2] dark:bg-[#151D27] text-[#5a6a80] dark:text-[#AAB4C0] text-xs font-semibold">
                  {activeSpace}
                </span>
              </div>

              <ul className="space-y-3">
                {category.items.map((item) => (
                  <li key={item.name} className="leading-snug">
                    <p className="text-[14px] sm:text-[15px] font-semibold text-[#0d1b2f] dark:text-[#F5F7FA]">
                      {item.name}
                    </p>
                    {item.detail && (
                      <p className="text-xs sm:text-[13px] text-[#5a6a80] dark:text-[#AAB4C0] mt-0.5">
                        {item.detail}
                      </p>
                    )}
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
