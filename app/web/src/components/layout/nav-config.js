import {
  CircleCheck,
  Clock,
  FilePen,
  FolderKanban,
  History,
  Library,
  Users,
} from "lucide-react"

// Toute la navigation de la sidebar est décrite ici.
// Ajouter une page = ajouter une ligne, sans toucher aux composants.
// roles : si présent, l'entrée n'est visible que pour ces rôles (OrgRole du backend).
// enterpriseOnly : masqué dans l'espace personnel.

export const navGroups = [
  {
    label: "Projets",
    items: [
      { title: "Tous les projets", url: "/projects", icon: FolderKanban },
      { title: "Brouillons", url: "/projects?status=DRAFT", icon: FilePen },
      { title: "En attente", url: "/projects?status=PENDING", icon: Clock },
      { title: "Terminés", url: "/projects?status=COMPLETED", icon: CircleCheck },
    ],
  },
  {
    label: "Ressources",
    items: [{ title: "Catalogue de composants", url: "/catalog", icon: Library }],
  },
  {
    label: "Organisation",
    enterpriseOnly: true,
    items: [
      { title: "Membres", url: "/organization/members", icon: Users, roles: ["ORG_ADMIN"] },
      {
        title: "Journal d'activité",
        url: "/organization/activity",
        icon: History,
        roles: ["ORG_ADMIN"],
      },
    ],
  },
]