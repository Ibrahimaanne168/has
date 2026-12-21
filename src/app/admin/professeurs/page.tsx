"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProfesseursDirectory } from "@/components/professeur/ProfesseursDirectory";

export default function AdminProfesseursPage() {
  return (
    <DashboardLayout
      role="admin"
      userName="Administration HAS"
      userEmail="direction@halil-academie.com"
      matriculeOrTitle="ADM001"
      pageTitle="Corps professoral"
      pageSubtitle="Enseignants de Halil Académie Scientifique."
    >
      <ProfesseursDirectory viewerRole="admin" />
    </DashboardLayout>
  );
}
