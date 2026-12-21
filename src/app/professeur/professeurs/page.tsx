"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProfesseursDirectory } from "@/components/professeur/ProfesseursDirectory";
import { useCurrentProfesseur } from "@/lib/useCurrentProfesseur";

export default function ProfesseurCorpsProfessoralPage() {
  const { prof } = useCurrentProfesseur();

  return (
    <DashboardLayout
      role="professeur"
      userName={prof.full_name}
      userEmail={prof.email}
      matriculeOrTitle={prof.matricule || "PROF001"}
      pageTitle="Corps professoral"
      pageSubtitle="Enseignants de Halil Académie Scientifique."
    >
      <ProfesseursDirectory viewerRole="professeur" />
    </DashboardLayout>
  );
}
