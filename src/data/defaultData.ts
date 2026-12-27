import type { PortfolioState } from "../types";

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  profile: {
    name: "Sébastien Mandé",
    handle: "SebastienMnd",
    domain: "portfolio.sebastienmnd.dev",
    tagline: {
      fr: "Développeur web & technicien support informatique",
      en: "Web developer & IT technical support specialist",
    },
    avatarUrl: "https://avatars.githubusercontent.com/u/102550009?v=4",
    birthIso: "1999-12-13T10:00:00+01:00",
    location: "Saint-Perreux, France",
    timezone: "Europe/Paris",
    online: true,
    statusMessage: {
      fr: "ouvert aux échanges !",
      en: "feel free to reach out!",
    },
    aboutParagraphs: {
      fr: [
        "Salut ! Je m'appelle Sébastien Mandé (alias SebastienMnd). Je suis un développeur français titulaire d'un DUT Informatique (IUT Le Havre) avec plus de 4 ans d'expérience en assistance technique matérielle et logicielle.",
        "Aujourd'hui agent support technique chez Guillemot (Hercules & Thrustmaster) en français et en anglais, je développe sur mon temps libre des applications web modernes en React, Next.js et Tailwind CSS.",
        "En dehors du code, j'aime les jeux de société, les jeux vidéo et le cinéma. N'hésite pas à me contacter par email ou sur LinkedIn !",
      ],
      en: [
        "Hi! I'm Sébastien Mandé (aka SebastienMnd), a French developer holding a two-year Computer Science degree (DUT Informatique, IUT Le Havre) with 4+ years of hands-on hardware and software technical support experience.",
        "Currently working as a bilingual (FR/EN) Technical Support Agent at Guillemot (Hercules & Thrustmaster), I build modern web applications in my spare time using React, Next.js, and Tailwind CSS.",
        "Outside of coding, I enjoy board games, video games, and cinema. Feel free to reach out by email or on LinkedIn!",
      ],
    },
    badges: [
      {
        label: { fr: "Saint-Perreux, FR", en: "Saint-Perreux, FR" },
        tooltip: { fr: "Localisation", en: "Location" },
      },
      {
        label: { fr: "DUT Informatique", en: "CS Degree (DUT)" },
        tooltip: { fr: "Diplôme (IUT Le Havre)", en: "Degree (IUT Le Havre)" },
      },
      {
        label: { fr: "FR / EN", en: "FR / EN" },
        tooltip: {
          fr: "Langues parlées & techniques",
          en: "Spoken & technical languages",
        },
      },
    ],
    socials: {
      github: "https://github.com/SebastienMnd",
      githubUsername: "SebastienMnd",
      linkedin: "https://www.linkedin.com/in/sebastien-mande/",
      email: "sebastien.mande@outlook.fr",
    },
    languages: ["JavaScript", "HTML / CSS", "SQL", "Java", "C"],
    frameworks: [
      "React",
      "Next.js",
      "Tailwind CSS",
      "Prisma",
      "Recharts",
      "Node.js",
      "Git / GitHub",
    ],
    experiences: [
      {
        id: "exp-guillemot",
        period: { fr: "Oct. 2021 — Auj.", en: "Oct 2021 — Present" },
        role: { fr: "Agent support technique", en: "Technical Support Agent" },
        organization: "Guillemot Administration et Logistique",
        location: "Carentoir",
        highlights: {
          fr: [
            "Support utilisateurs Hercules & Thrustmaster en français et anglais (email & téléphone)",
            "Diagnostic matériel à distance et résolution rapide (SAV / pièces détachées)",
          ],
          en: [
            "Bilingual (FR/EN) customer support for Hercules & Thrustmaster via email and phone",
            "Remote hardware troubleshooting and fast resolution (RMA / replacement parts)",
          ],
        },
        type: "work",
      },
      {
        id: "exp-topoffice",
        period: { fr: "Fév. 2020 — Oct. 2021", en: "Feb 2020 — Oct 2021" },
        role: {
          fr: "Vendeur & Technicien informatique",
          en: "IT Sales & Repair Technician",
        },
        organization: "Top Office",
        location: "Redon",
        highlights: {
          fr: [
            "Diagnostic matériel & logiciel et conseil réparations",
            "Gestion du rayon informatique et commandes clients",
          ],
          en: [
            "Hardware & software diagnostics and repair recommendations",
            "Managed the IT department inventory and customer orders",
          ],
        },
        type: "work",
      },
      {
        id: "exp-ensa",
        period: { fr: "Été 2019", en: "Summer 2019" },
        role: { fr: "Stage Développeur Web", en: "Web Developer Intern" },
        organization: "École Nationale Supérieure d'Architecture",
        location: "Nantes",
        highlights: {
          fr: [
            "Création d’une application Web de prêt de matériel pour les étudiants",
            "Analyse des besoins utilisateurs et conception ergonomique",
          ],
          en: [
            "Built a web application for student equipment lending management",
            "Gathered user requirements and designed an intuitive interface",
          ],
        },
        type: "work",
      },
      {
        id: "edu-dut",
        period: { fr: "2017 — 2019", en: "2017 — 2019" },
        role: { fr: "DUT Informatique", en: "DUT Informatique (CS Degree)" },
        organization: "IUT Le Havre",
        location: "Le Havre",
        highlights: {
          fr: [
            "Algorithmie avancée, Java, HTML/CSS/JavaScript, C et bases de données SQL",
          ],
          en: [
            "Algorithms, Java, HTML/CSS/JavaScript, C, and relational databases (SQL)",
          ],
        },
        type: "education",
      },
      {
        id: "edu-bac",
        period: { fr: "2015 — 2017", en: "2015 — 2017" },
        role: { fr: "BAC STI2D", en: "High School Diploma (STI2D)" },
        organization: "Lycée Aristide Briand",
        location: "Saint-Nazaire",
        highlights: {
          fr: [
            "Bases de l'algorithmie et réalisation d'un robot capable de résoudre un Rubik's Cube",
          ],
          en: [
            "Fundamentals of algorithms and built a robot capable of solving a Rubik's Cube",
          ],
        },
        type: "education",
      },
    ],
    projects: [
      {
        id: "repo-next-portfolio",
        name: "next_portfolio",
        description: {
          fr: "Mon Portfolio fait avec NextJS.",
          en: "My personal portfolio built with Next.js and Nodemailer.",
        },
        sourceUrl: "https://github.com/SebastienMnd/next_portfolio",
        websiteUrl: "https://portfolio-sebastien-mnds-projects.vercel.app",
        language: "JavaScript",
        stars: 0,
        year: 2024,
        topics: ["nextjs", "react", "tailwindcss", "nodemailer"],
      },
      {
        id: "repo-todo-list",
        name: "ToDo-List",
        description: {
          fr: "Une ToDo List faite avec React",
          en: "A full-stack ToDo List application built with React, Next.js, and Prisma.",
        },
        sourceUrl: "https://github.com/SebastienMnd/ToDo-List",
        language: "JavaScript",
        stars: 0,
        year: 2024,
        topics: ["react", "nextjs", "prisma", "tailwindcss"],
      },
      {
        id: "repo-weathery",
        name: "weathery",
        description: {
          fr: "Consultation de la météo par ville.",
          en: "City weather lookup dashboard with interactive Recharts visualizations.",
        },
        sourceUrl: "https://github.com/SebastienMnd/weathery",
        language: "JavaScript",
        stars: 0,
        year: 2024,
        topics: ["nextjs", "react", "recharts", "tailwindcss"],
      },
      {
        id: "repo-profile-config",
        name: "SebastienMnd",
        description: {
          fr: "Fichiers de configuration de mon profil GitHub.",
          en: "Configuration files for my GitHub profile.",
        },
        sourceUrl: "https://github.com/SebastienMnd/SebastienMnd",
        websiteUrl: "https://github.com/SebastienMnd",
        language: "Markdown",
        stars: 0,
        year: 2022,
        topics: ["config", "github-config"],
      },
    ],
  },
  articles: [
    {
      id: "art-bienvenue",
      slug: "bienvenue-sur-mon-portfolio",
      title: {
        fr: "Bienvenue sur portfolio.sebastienmnd.dev",
        en: "Welcome to portfolio.sebastienmnd.dev",
      },
      date: "2026-12-27",
      tags: ["web", "react", "portfolio"],
      published: true,
      content: {
        fr: `Voici la nouvelle version de mon portfolio personnel, construite avec **React**, **Vite** et **Tailwind CSS v4** dans une ambiance sobre de nuit étoilée.

L'objectif de cet espace \`texts\` est de partager des notes techniques courtes, des retours d'expérience sur mes projets et quelques réflexions autour du développement web — dans un format micro-blog épuré et agréable à lire.

> La simplicité est la sophistication suprême : un flux continu, une bonne typographie et zéro distraction.

Le site est disponible en français et en anglais grâce au sélecteur en haut à droite.`,
        en: `Welcome to the new version of my personal portfolio, built with **React**, **Vite**, and **Tailwind CSS v4** with a sober starry-night blue palette.

The goal of this \`texts\` section is to share short technical notes, lessons learned from my projects, and thoughts on web development — in a clean, distraction-free micro-blog flow.

> Simplicity is the ultimate sophistication: a continuous reading stream, crisp typography, and zero clutter.

The entire site supports both French and English via the language switcher in the top-right corner.`,
      },
    },
    {
      id: "art-projets-react",
      slug: "de-l-algorithmie-au-web-moderne",
      title: {
        fr: "De l'algorithmie au web moderne : retour sur mes projets",
        en: "From algorithms to the modern web: a look back at my projects",
      },
      date: "2026-12-15",
      tags: ["nextjs", "prisma", "parcours"],
      published: true,
      content: {
        fr: `Depuis mon **DUT Informatique** à l'IUT du Havre (où j'ai découvert Java, C, SQL et l'algorithmie) jusqu'à mes projets récents sur GitHub, ma pratique du développement a beaucoup évolué vers l'écosystème JavaScript moderne.

Sur mes derniers dépôts publics, j'ai exploré plusieurs briques complémentaires :

- **next_portfolio** : mise en place d'un portfolio complet avec Next.js et envoi d'emails via \`nodemailer\`.
- **ToDo-List** : persistance de données typée avec **Prisma** et React 19.
- **weathery** : visualisation de prévisions météo avec **Recharts**.

\`\`\`ts
// Synchronisation légère des dépôts publics GitHub
const res = await fetch('https://api.github.com/users/SebastienMnd/repos');
const repos = await res.json();
console.log(\`\${repos.length} dépôts synchronisés\`);
\`\`\`

La suite logique : continuer à approfondir TypeScript, l'accessibilité web et les architectures propres.`,
        en: `From my **Computer Science degree (DUT Informatique)** at IUT Le Havre — where I learned Java, C, SQL, and core algorithms — to my latest public GitHub repositories, my focus has steadily grown around the modern JavaScript ecosystem.

Across my recent projects, I explored several complementary tools:

- **next_portfolio**: a complete Next.js portfolio featuring email delivery with \`nodemailer\`.
- **ToDo-List**: typed data persistence using **Prisma** and React 19.
- **weathery**: interactive weather forecasts visualized with **Recharts**.

\`\`\`ts
// Lightweight public GitHub repository sync
const res = await fetch('https://api.github.com/users/SebastienMnd/repos');
const repos = await res.json();
console.log(\`\${repos.length} repositories synced\`);
\`\`\`

Next up: going deeper into TypeScript, web accessibility, and clean frontend architecture.`,
      },
    },
  ],
};
