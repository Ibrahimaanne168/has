import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Biographie du Directeur — Papa Ibrahima Samb (Mister Hãlil)",
  description:
    "Découvrez le parcours académique, l'engagement estudiantin et le leadership citoyen de Papa Ibrahima Samb (Mister Hãlil), directeur de Halil Académie Scientifique (HAS).",
  openGraph: {
    title: "Qui est Papa Ibrahima Samb (Mister Hãlil) ? | HAS",
    description:
      "Étudiant en Licence 3 Mathématiques et Modélisation à l'UAM (Diamniadio), ancien président de l'AESTA, fondateur du club Genius, président de MACC et directeur de HAS.",
    images: [
      {
        url: "/images/directeur-portrait-officiel.jpg",
        alt: "Papa Ibrahima Samb (Mister Hãlil) — Directeur de HAS",
      },
    ],
  },
};

export default function DirecteurLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
