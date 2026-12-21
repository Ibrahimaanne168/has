"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProfesseursDirectory } from "@/components/professeur/ProfesseursDirectory";
import { useCurrentUser } from "@/lib/useCurrentUser";
import { normalizeClasseCode } from "@/lib/academicStorage";

export default function EtudiantProfesseursPage() {
  const { user } = useCurrentUser();
  const userClasseCode = user.classe?.code || "";
  const userNiveau = (
    user.classe?.niveau ||
    (normalizeClasseCode(userClasseCode).startsWith("NB")
      ? "NB"
      : normalizeClasseCode(userClasseCode).startsWith("L2")
        ? "L2"
        : "L1")
  ) as "L1" | "L2" | "NB";

  return (
    <DashboardLayout
      role="etudiant"
      userName={user.full_name}
      userEmail={user.email}
      matriculeOrTitle={user.matricule || "ETU001"}
      userNiveau={userNiveau}
      pageTitle="Corps professoral"
      pageSubtitle="Enseignants de Halil Académie Scientifique."
    >
      <ProfesseursDirectory viewerRole="etudiant" />
    </DashboardLayout>
  );
}
