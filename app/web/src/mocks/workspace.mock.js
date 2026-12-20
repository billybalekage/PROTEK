// Données de démonstration : à remplacer par les appels API quand le backend sera prêt.

export const currentUser = {
  id: "user-1",
  fullName: "Jean Mukendi",
  email: "jean.mukendi@exemple.cd",
  avatarUrl: null,
}

// Un utilisateur a un espace personnel + les organisations dont il est membre.
// role = OrgRole du backend : ORG_ADMIN, ING_ELECTRICIAN, TECHNICIAN, READER
export const workspaces = [
  { id: "personal", type: "PERSONAL", name: "Espace personnel", role: "ORG_ADMIN" },
  { id: "org-suntech", type: "ENTERPRISE", name: "Sun Tech Énergie", role: "ORG_ADMIN" },
  { id: "org-kivu", type: "ENTERPRISE", name: "Kivu Électricité", role: "TECHNICIAN" },
]

export const unreadNotificationsCount = 3

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString()

// type = ProjectType (RESIDENTIAL, INDUSTRIAL, SOLAR), status = ProjectStatus (DRAFT, PENDING, COMPLETED)
export const projects = [
  {
    id: "p1",
    name: "Villa Himbi – Goma",
    description: "Installation résidentielle avec groupe électrogène de secours.",
    type: "RESIDENTIAL",
    status: "DRAFT",
    version: "v1",
    updatedAt: daysAgo(0.1),
  },
  {
    id: "p2",
    name: "Hôpital de Kyeshero",
    description: "Tableau général BT et départs bloc opératoire.",
    type: "INDUSTRIAL",
    status: "PENDING",
    version: "v3",
    updatedAt: daysAgo(1),
  },
  {
    id: "p3",
    name: "Centrale solaire école Mugunga",
    description: "18 kWc, onduleurs hybrides et parc batteries.",
    type: "SOLAR",
    status: "COMPLETED",
    version: "v2",
    updatedAt: daysAgo(4),
  },
  {
    id: "p4",
    name: "Atelier de soudure Birere",
    description: "Moteurs triphasés et protection différentielle.",
    type: "INDUSTRIAL",
    status: "DRAFT",
    version: "v1",
    updatedAt: daysAgo(9),
  },
  {
    id: "p5",
    name: "Immeuble Les Volcans",
    description: "12 appartements, colonne montante et services généraux.",
    type: "RESIDENTIAL",
    status: "COMPLETED",
    version: "v4",
    updatedAt: daysAgo(21),
  },
]