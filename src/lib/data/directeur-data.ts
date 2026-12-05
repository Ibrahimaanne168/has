export interface LeadershipItem {
  id: string;
  role: string;
  organization: string;
  period?: string;
  description: string;
  scope: "university" | "civic";
}

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  tag: string;
}

export interface DirectorBioContent {
  breadcrumb: string;
  homeLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  aliasLabel: string;
  aliasValue: string;
  originLabel: string;
  originValue: string;
  universityLabel: string;
  universityValue: string;
  introP1: string;
  introP2: string;
  ctaAcademic: string;
  ctaGallery: string;
  ctaJoinHas: string;
  highlights: { label: string; value: string; sub: string }[];
  academicSectionTitle: string;
  academicSectionDesc: string;
  academicDetails: { label: string; value: string }[];
  interestsTitle: string;
  interests: string[];
  engagementSectionTitle: string;
  engagementSectionDesc: string;
  universityTabLabel: string;
  civicTabLabel: string;
  leadershipItems: LeadershipItem[];
  quoteKicker: string;
  quoteText: string;
  quoteAuthor: string;
  quoteContext: string;
  galleryTitle: string;
  galleryDesc: string;
  galleryPhotos: GalleryPhoto[];
  closingTitle: string;
  closingDesc: string;
  closingMarketplaceBtn: string;
  closingContactBtn: string;
}

export const directorBioData: Record<"fr" | "en", DirectorBioContent> = {
  fr: {
    breadcrumb: "Biographie du Directeur",
    homeLabel: "Accueil",
    badge: "Directeur & Fondateur — HAS",
    title: "Qui est Papa Ibrahima SAMB ?",
    subtitle: "Également connu sous le nom de Mister Hãlil",
    aliasLabel: "Surnom",
    aliasValue: "Mister Hãlil",
    originLabel: "Origine",
    originValue: "Kaolack, Sénégal",
    universityLabel: "Université",
    universityValue: "UAM — Diamniadio",
    introP1:
      "Papa Ibrahima Samb, également connu sous le nom de Mister Hãlil, est un jeune étudiant sénégalais engagé dans les domaines de l'éducation, du leadership estudiantin, de l'entrepreneuriat éducatif et de la promotion des sciences.",
    introP2:
      "Originaire de Kaolack, il poursuit un parcours universitaire à l'Université Amadou Mahtar Mbow (UAM), à Diamniadio, tout en dirigeant Halil Académie Scientifique (HAS) pour accompagner les étudiants vers l'excellence.",
    ctaAcademic: "Profil académique",
    ctaGallery: "Galerie & prises de parole",
    ctaJoinHas: "Rejoindre HAS",
    highlights: [
      {
        label: "Origine & Campus",
        value: "Kaolack → Diamniadio",
        sub: "Université Amadou Mahtar Mbow (UAM)",
      },
      {
        label: "Formation actuelle",
        value: "Licence 3",
        sub: "Mathématiques et Modélisation",
      },
      {
        label: "Mandat AESTA",
        value: "Juil. 2024 – Juin 2025",
        sub: "Ancien président des étudiants UFR STA",
      },
      {
        label: "Leadership & Impact",
        value: "HAS · Genius · MACC",
        sub: "Entrepreneuriat éducatif & sciences",
      },
    ],
    academicSectionTitle: "Profil académique",
    academicSectionDesc:
      "Un socle pluridisciplinaire solide en sciences fondamentales, orienté vers la modélisation mathématique, l'intelligence artificielle et la transmission du savoir.",
    academicDetails: [
      {
        label: "Formation",
        value: "Licence 3 Mathématiques et Modélisation",
      },
      {
        label: "Établissement",
        value: "Université Amadou Mahtar Mbow (UAM), UFR Sciences et Technologies — Diamniadio",
      },
      {
        label: "Parcours",
        value:
          "Deux années en Mathématiques, Physique et Informatique (MPI), avant de s'orienter vers les mathématiques en troisième année.",
      },
    ],
    interestsTitle: "Centres d'intérêt",
    interests: [
      "Mathématiques",
      "Modélisation",
      "Intelligence Artificielle",
      "Data Science",
      "Enseignement",
    ],
    engagementSectionTitle: "Son engagement et son leadership",
    engagementSectionDesc:
      "Papa Ibrahima Samb s'est progressivement investi dans la vie universitaire, la défense des intérêts des étudiants et le leadership citoyen au-delà du campus.",
    universityTabLabel: "Engagement universitaire",
    civicTabLabel: "Au-delà du cadre universitaire",
    leadershipItems: [
      {
        id: "aesta",
        role: "Ancien président de l'AESTA",
        organization: "Association des Étudiants de l'UFR Sciences et Technologies Avancées",
        period: "Juillet 2024 – Juin 2025",
        description:
          "Pilotage des initiatives étudiantes, défense des droits et intérêts académiques des étudiants de l'UFR et coordination de la vie associative.",
        scope: "university",
      },
      {
        id: "conseil-dept",
        role: "Représentant au Conseil de département",
        organization: "Département Mathématiques, Informatique et Modélisation (UAM)",
        description:
          "Porte-parole des étudiants dans les instances pédagogiques et administratives du département pour l'amélioration continue des formations.",
        scope: "university",
      },
      {
        id: "conseil-acad",
        role: "Représentant du cycle Licence",
        organization: "Conseil académique de l'Université Amadou Mahtar Mbow (UAM)",
        description:
          "Représentation de l'ensemble des étudiants du cycle Licence au sein de la plus haute instance académique de l'université.",
        scope: "university",
      },
      {
        id: "genius",
        role: "Fondateur et président",
        organization: "Club scientifique Genius",
        description:
          "Création et animation d'un espace d'émulation intellectuelle, de partage scientifique et de vulgarisation auprès des étudiants.",
        scope: "university",
      },
      {
        id: "has",
        role: "Fondateur et Directeur",
        organization: "Halil Académie Scientifique (HAS)",
        description:
          "Entrepreneuriat éducatif dédié au renforcement universitaire en Mathématiques, Physique et Informatique (L1 & L2) et à la diffusion de fascicules pédagogiques.",
        scope: "civic",
      },
      {
        id: "ros",
        role: "Membre fondateur",
        organization: "Réseau d'orientation scientifique",
        description:
          "Sensibilisation des jeunes et lycéens aux séries scientifiques et aux débouchés universitaires et professionnels des filières STEM.",
        scope: "civic",
      },
      {
        id: "macc",
        role: "Président du mouvement MACC",
        organization: "Mouvement des Ambitieux pour la Communauté et la Citoyenneté",
        description:
          "Engagement citoyen et communautaire visant à cultiver l'ambition, la responsabilité collective et le sens du service chez la jeunesse.",
        scope: "civic",
      },
    ],
    quoteKicker: "Vision & Prise de parole",
    quoteText:
      "« Le problème d'une nation ne se résume pas toujours à ceux qui la dirigent. Il faut aussi interroger les comportements de ceux qui la composent. Le développement exige une remise en question collective. »",
    quoteAuthor: "Mister Hãlil, le jeune leader",
    quoteContext: "Intervention citoyenne — 16 novembre 2026",
    galleryTitle: "En images : conférences et leadership",
    galleryDesc:
      "Moments marquants de ses prises de parole académiques, conférences d'orientation scientifique et engagements citoyens.",
    galleryPhotos: [
      {
        id: "discours-pupitre",
        src: "/images/directeur-discours-pupitre.jpg",
        alt: "Papa Ibrahima Samb prononçant un discours au pupitre",
        caption: "Allocution officielle lors d'une cérémonie universitaire et associative.",
        tag: "Discours officiel",
      },
      {
        id: "conference-orange",
        src: "/images/directeur-conference-orange.jpg",
        alt: "Papa Ibrahima Samb en conférence avec microphone",
        caption: "Conférence et partage autour de l'orientation scientifique et du leadership.",
        tag: "Conférence",
      },
      {
        id: "portrait-officiel",
        src: "/images/directeur-portrait-officiel.jpg",
        alt: "Portrait officiel de Papa Ibrahima Samb alias Mister Hãlil",
        caption: "Papa Ibrahima Samb (Mister Hãlil), fondateur de HAS et président de MACC.",
        tag: "Portrait",
      },
      {
        id: "citation-leader",
        src: "/images/directeur-citation-leader.jpg",
        alt: "Citation de Mister Hãlil sur le développement et la remise en question collective",
        caption: "Table ronde citoyenne : « Le développement exige une remise en question collective. »",
        tag: "Citoyenneté",
      },
      {
        id: "studio-has",
        src: "/images/directeur-pape-ibrahima-samb.jpg",
        alt: "Papa Ibrahima Samb — Directeur de Halil Académie Scientifique",
        caption: "Directeur de Halil Académie Scientifique (HAS).",
        tag: "Direction HAS",
      },
    ],
    closingTitle: "Découvrir l'écosystème HAS",
    closingDesc:
      "Accédez aux ressources pédagogiques officielles sur le Marketplace ou rejoignez les programmes de renforcement L1 et L2.",
    closingMarketplaceBtn: "Explorer le Marketplace",
    closingContactBtn: "Contacter HAS",
  },
  en: {
    breadcrumb: "Director Biography",
    homeLabel: "Home",
    badge: "Director & Founder — HAS",
    title: "Who is Papa Ibrahima SAMB?",
    subtitle: "Also known as Mister Hãlil",
    aliasLabel: "Alias",
    aliasValue: "Mister Hãlil",
    originLabel: "Hometown",
    originValue: "Kaolack, Senegal",
    universityLabel: "University",
    universityValue: "UAM — Diamniadio",
    introP1:
      "Papa Ibrahima Samb, also known as Mister Hãlil, is a young Senegalese student committed to education, student leadership, educational entrepreneurship, and the promotion of science.",
    introP2:
      "Originally from Kaolack, he pursues his academic studies at Amadou Mahtar Mbow University (UAM) in Diamniadio while leading Halil Academic Science (HAS) to guide students toward excellence.",
    ctaAcademic: "Academic Profile",
    ctaGallery: "Gallery & Speeches",
    ctaJoinHas: "Join HAS",
    highlights: [
      {
        label: "Origin & Campus",
        value: "Kaolack → Diamniadio",
        sub: "Amadou Mahtar Mbow University (UAM)",
      },
      {
        label: "Current Degree",
        value: "Bachelor Year 3 (L3)",
        sub: "Mathematics and Modeling",
      },
      {
        label: "AESTA Term",
        value: "Jul. 2024 – Jun. 2025",
        sub: "Former President of UFR STA Students",
      },
      {
        label: "Leadership & Impact",
        value: "HAS · Genius · MACC",
        sub: "Educational entrepreneurship & science",
      },
    ],
    academicSectionTitle: "Academic Profile",
    academicSectionDesc:
      "A solid multidisciplinary foundation in fundamental sciences, focused on mathematical modeling, artificial intelligence, and teaching.",
    academicDetails: [
      {
        label: "Degree",
        value: "Bachelor Year 3 (Licence 3) in Mathematics and Modeling",
      },
      {
        label: "Institution",
        value: "Amadou Mahtar Mbow University (UAM), UFR Sciences and Technologies — Diamniadio",
      },
      {
        label: "Academic Path",
        value:
          "Two years in Mathematics, Physics, and Computer Science (MPI), before specializing in Mathematics in the third year.",
      },
    ],
    interestsTitle: "Areas of Interest",
    interests: [
      "Mathematics",
      "Modeling",
      "Artificial Intelligence",
      "Data Science",
      "Teaching",
    ],
    engagementSectionTitle: "Engagement and Leadership",
    engagementSectionDesc:
      "Papa Ibrahima Samb has steadily invested himself in university governance, student advocacy, and civic leadership beyond the campus.",
    universityTabLabel: "University Leadership",
    civicTabLabel: "Beyond the Campus",
    leadershipItems: [
      {
        id: "aesta",
        role: "Former President of AESTA",
        organization: "Student Association of UFR Advanced Sciences and Technologies",
        period: "July 2024 – June 2025",
        description:
          "Led student initiatives, defended students' academic interests across the faculty, and coordinated campus community life.",
        scope: "university",
      },
      {
        id: "conseil-dept",
        role: "Department Council Representative",
        organization: "Department of Mathematics, Computer Science, and Modeling (UAM)",
        description:
          "Represented students in departmental pedagogical and administrative councils to foster continuous curriculum improvement.",
        scope: "university",
      },
      {
        id: "conseil-acad",
        role: "Undergraduate Cycle Representative",
        organization: "Academic Council of Amadou Mahtar Mbow University (UAM)",
        description:
          "Advocated for all Bachelor-level students within the university's highest academic governing body.",
        scope: "university",
      },
      {
        id: "genius",
        role: "Founder and President",
        organization: "Genius Scientific Club",
        description:
          "Created and led a student scientific hub dedicated to intellectual emulation, peer learning, and science outreach.",
        scope: "university",
      },
      {
        id: "has",
        role: "Founder and Director",
        organization: "Halil Academic Science (HAS)",
        description:
          "Educational entrepreneurship initiative offering structured university tutoring in Mathematics, Physics, and Computer Science (L1 & L2) and official booklets.",
        scope: "civic",
      },
      {
        id: "ros",
        role: "Founding Member",
        organization: "Scientific Orientation Network",
        description:
          "Awareness campaigns guiding high-school and university students toward scientific tracks and STEM career opportunities.",
        scope: "civic",
      },
      {
        id: "macc",
        role: "President of MACC Movement",
        organization: "Movement of the Ambitious for Community and Citizenship",
        description:
          "Civic and community leadership initiative empowering youth with ambition, collective responsibility, and active citizenship.",
        scope: "civic",
      },
    ],
    quoteKicker: "Vision & Public Speaking",
    quoteText:
      "“A nation's challenges cannot always be reduced to those who govern it. We must also question the behaviors of those who make it up. Development requires a collective self-examination.”",
    quoteAuthor: "Mister Hãlil, the young leader",
    quoteContext: "Civic address — November 16, 2026",
    galleryTitle: "In Pictures: Conferences & Leadership",
    galleryDesc:
      "Highlights from academic speeches, science outreach conferences, and civic engagements.",
    galleryPhotos: [
      {
        id: "discours-pupitre",
        src: "/images/directeur-discours-pupitre.jpg",
        alt: "Papa Ibrahima Samb delivering a speech at the podium",
        caption: "Official address during a university and student association ceremony.",
        tag: "Official Speech",
      },
      {
        id: "conference-orange",
        src: "/images/directeur-conference-orange.jpg",
        alt: "Papa Ibrahima Samb speaking at a conference with microphone",
        caption: "Conference talk on scientific orientation and student leadership.",
        tag: "Conference",
      },
      {
        id: "portrait-officiel",
        src: "/images/directeur-portrait-officiel.jpg",
        alt: "Official portrait of Papa Ibrahima Samb aka Mister Hãlil",
        caption: "Papa Ibrahima Samb (Mister Hãlil), Founder of HAS and President of MACC.",
        tag: "Portrait",
      },
      {
        id: "citation-leader",
        src: "/images/directeur-citation-leader.jpg",
        alt: "Quote by Mister Hãlil on national development and collective reflection",
        caption: "Civic roundtable: “Development requires a collective self-examination.”",
        tag: "Citizenship",
      },
      {
        id: "studio-has",
        src: "/images/directeur-pape-ibrahima-samb.jpg",
        alt: "Papa Ibrahima Samb — Director of Halil Academic Science",
        caption: "Director of Halil Academic Science (HAS).",
        tag: "HAS Leadership",
      },
    ],
    closingTitle: "Explore the HAS Ecosystem",
    closingDesc:
      "Browse official academic booklets on the Marketplace or enroll in L1 and L2 tutoring programs.",
    closingMarketplaceBtn: "Explore Marketplace",
    closingContactBtn: "Contact HAS",
  },
};
