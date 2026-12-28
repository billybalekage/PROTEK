# PROTEK

<img src="server/assets/icon.png" alt="Logo PROTEK" width="96">

**Plateforme de dimensionnement et de coordination des protections électriques basse tension en réseau instable**

PROTEK aide les installateurs indépendants, les PME, les ingénieurs et les électriciens qualifiés à concevoir des installations résidentielles plus sûres et mieux documentées, notamment à Goma. L’outil automatise les vérifications normatives, prend en compte les variations de tension et prépare les propositions de matériel selon le marché local.

> PROTEK est une aide à la conception. La validation finale, les mesures sur site et la signature restent l’entière responsabilité du professionnel qualifié.

## Contexte

À Goma, les coupures prolongées, la tension dégradée, les surtensions et les redémarrages simultanés rendent le dimensionnement classique insuffisant. Les installations doivent souvent combiner réseau, groupe électrogène, solaire, onduleur et batteries.

PROTEK répond à une difficulté identifiée auprès de 13 professionnels du secteur :

- calcul surtout effectué à la main ;
- coordination et sélectivité difficiles ;
- chute de tension à anticiper ;
- choix de section et de calibre différentiel complexe ;
- disponibilité locale du matériel variable ;
- besoin d’un rapport PDF clair ;
- intérêt pour une utilisation hors connexion.

Le périmètre académique vise le résidentiel et le photovoltaïque. L’industriel reste une perspective.

## Fonctionnalités

### Cœur de calcul

- bilan de puissance et estimation des charges ;
- courant d’emploi **Ib** ;
- capacité de transport **Iz** ;
- choix des sections de câbles ;
- vérification de la chute de tension ;
- courants de court-circuit et pouvoir de coupure ;
- disjoncteurs et dispositifs différentiels ;
- sensibilité, type et calibre des DDR ;
- sélectivité et filiation des protections ;
- mise à la terre et vérification des liaisons ;
- messages de non-conformité avec code normatif ;
- références initiales aux normes **NF C 15-100** et **CEI 60364**.

### Réseau instable

- profil de tension avec tension minimale configurable ;
- recalcul du courant pour une charge en tension dégradée ;
- recommandation de relais de surveillance de tension ;
- prise en compte des surtensions et du dimensionnement des parafoudres ;
- circuits critiques et non critiques ;
- base de calcul du dimensionnement du secours ;
- alerte sur le courant d’appel au retour du secteur ;
- gestion prévue du réseau, du groupe électrogène et du solaire.

### Photovoltaïque

Le dimensionnement vise à couvrir :

- champ photovoltaïque ;
- onduleur ;
- batteries ;
- protections DC ;
- protections AC ;
- autonomie des charges critiques ;
- délestage.

> PROTEK ne remplace pas un simulateur de production comme PVsyst. La production énergétique reste à étudier séparément.

### Plans, matériel et rapports

- import DXF prévu avec extraction des circuits, récepteurs, puissances et longueurs ;
- validation utilisateur obligatoire des données extraites ;
- catalogue extensible des références disponibles localement ;
- comparaison de variantes ;
- génération de rapports PDF normalisés ;
- versionnage des projets ;
- mode hors-ligne prévu pour la saisie et la consultation.

## État d’avancement

| Domaine | Niveau actuel |
|---|---|
| Moteur résidentiel : Ib, Iz, câbles, DDR, terre, court-circuit | Implémenté dans le moteur avec tests |
| Sélectivité et filiation | Modules de calcul présents |
| Adaptation à une tension dégradée | Module de calcul présent |
| Authentification, organisations et sessions | Implémentation API disponible |
| API de projets et de circuits | Structure prévue ; implémentation progressive |
| Photovoltaïque | À intégrer au parcours utilisateur |
| Import DXF | Prévu ; convention de calques à définir |
| Catalogue local | Données pilotes présentes ; relevé terrain à compléter |
| Rapports PDF | Dépendance disponible ; parcours métier à finaliser |
| Application mobile / desktop / PWA | Architecture prévue |
| Mode hors-ligne | À concevoir et tester |

## Architecture

Le dépôt est organisé autour d’un moteur de calcul isolé et d’une API Node.js.

```text
PROTEK/
├── README.md
└── server/
    ├── assets/                 # Logo et ressources
    ├── prisma/                 # Schéma PostgreSQL
    ├── src/
    │   ├── core/               # Moteur de calcul résidentiel pur
    │   ├── features/           # Auth, projets, circuits, organisations...
    │   ├── config/             # Configuration et base de données
    │   └── tests/              # Tests d’intégration API
    ├── Dockerfile
    └── package.json
```

- **Node.js 20+ / Express 5** pour l’API ;
- **Prisma / PostgreSQL** pour les données ;
- **Zod** pour la validation ;
- **JWT, OTP, WebAuthn et Google** pour l’authentification ;
- **Jest / Supertest** pour les tests ;
- **Docker / GitHub Actions** pour la livraison ;
- **React + Vite** prévu pour le client web ;
- **PWA / stockage local** prévu pour le hors-ligne.

## Politique des workspaces et des rétrogradations

`User.accountType` choisit le parcours d'accueil, mais ne transforme pas un
workspace. Un utilisateur `ENTERPRISE` conserve son workspace `PERSONAL` ;
`POST /organizations` crée un workspace `ORGANIZATION` séparé. Aucun projet
personnel n'est déplacé ou copié lors de cette création. Un transfert futur
devra être initié et confirmé explicitement par l'utilisateur, limité aux
projets sélectionnés et exécuté transactionnellement.

Une rétrogradation ou un abonnement `PAST_DUE` / `CANCELLED` ne supprime ni ne
déplace les projets. La lecture reste disponible. Les nouvelles créations sont
bloquées dès que la souscription ne permet plus d'action ou que l'usage atteint
la limite. Si l'usage dépasse la limite, les changements de validation d'un
projet passent en lecture seule jusqu'au retour sous le plafond. Les actions
d'administration des membres restent soumises à leurs permissions propres.

Les anciennes relations (`Organization.workspaceId`, `UserOrganization`,
`OrganizationSubscription`, `Project.userId` et `Project.organizationId`) et
l'alias `X-Organization-Id` restent présents pendant la transition. Leur
suppression exige un audit des données et des chemins applicatifs dans chaque
environnement déployé ; une migration locale vide ne constitue pas cette
preuve.

## Démarrage rapide

### Prérequis

- Node.js 20 ou supérieur ;
- PostgreSQL ;
- Docker, facultatif ;
- npm.

### Déploiement Docker

Copiez `.env.example` vers `.env`, puis définissez les mots de passe PostgreSQL,
le secret CAPTCHA Turnstile, l’hôte SMTP et les paramètres JWT. Les mots de
passe DB doivent être URL-safe (lettres, chiffres, `-` et `_`).

Placez le certificat TLS et sa clé dans `certs/fullchain.pem` et
`certs/privkey.pem`. Pour un domaine de production, adaptez `CORS_ORIGINS`,
`WEBAUTHN_RP_ID` et `WEBAUTHN_ORIGINS` à l’origine HTTPS servie par ce
certificat, puis démarrez les services :

```bash
docker compose up --build -d
```

Seul le port HTTPS configuré par `WEB_PORT` est publié. Le rôle de migration
est distinct du rôle limité à l’exécution utilisé par l’API. Le script de
création des rôles PostgreSQL s’exécute lors de la première initialisation du
volume de données ; les volumes déjà initialisés doivent recevoir ces rôles et
privilèges séparément avant la mise à jour.

### Installation

```bash
cd server
npm ci
cp .env.example .env
```

Renseignez au minimum `DATABASE_URL` et les secrets JWT dans `.env`. Consultez `.env.example` pour les autres paramètres.

```bash
npx prisma generate
npx prisma migrate deploy
npm start
```

Par défaut, l’API écoute sur `http://localhost:5000`.

### Développement

```bash
cd server
npm run server
```

### Tests et qualité

```bash
cd server
npm test
npm run lint
```

## CI/CD

Le workflow `.github/workflows/ci-cd.yml` :

1. installe les dépendances ;
2. exécute ESLint ;
3. exécute Jest ;
4. construit une image Docker après validation sur `main` ;
5. publie l’image dans GitHub Container Registry avec `latest` et `sha-<commit>`.

## Charte graphique

PROTEK utilise une identité navy, blue, orange et off-white :

| Couleur | Hex | Usage |
|---|---|---|
| Navy | `#0D1846` | Titres, navigation, fond principal |
| Blue | `#406EB7` | Liens, boutons secondaires, états actifs |
| Orange | `#E95623` | Actions principales et points d’attention |
| Off-white | `#E3E3E3` | Fonds, cartes et tableaux |
| Succès | `#2E9E6B` | Conformité |
| Danger | `#D32F2F` | Non-conformité |

Typographie prévue :

- **Poppins** : titres, boutons et logotype ;
- **Inter** : interface et corps de texte ;
- **Geist / Geist Mono** : données, tableaux et unités.

Les polices doivent être embarquées localement pour le mode hors-ligne. Le mot **PROTEK** reste en capitales espacées avec Poppins ExtraBold.

## Limites importantes

- les données de tension doivent venir de relevés locaux ou être paramétrées par l’utilisateur ;
- le module d’instabilité décrit un régime permanent simplifié, pas une simulation dynamique ;
- l’import DXF dépend d’une convention de calques et exige une validation humaine ;
- la sélectivité ne peut être vérifiée que pour les références présentes dans le catalogue ;
- le catalogue local doit être relevé chez les fournisseurs puis régulièrement mis à jour ;
- les normes nationales de la RDC doivent encore être identifiées avec précision ;
- la reproduction de tables normatives peut nécessiter une autorisation ;
- les objectifs annoncés doivent être démontrés par des cas normatifs et un projet réel à Goma.

## Évaluation prévue

- écart entre les résultats de PROTEK et les cas normatifs de référence ;
- temps d’étude avant et après usage ;
- proportion des propositions disponibles localement ;
- taux d’extraction réussi pour les plans DXF conformes ;
- compréhension des rapports ;
- satisfaction des installateurs testeurs.

## Documentation du projet

Les documents de cadrage présents dans la demande sont les références fonctionnelles du projet :

- sujet et fonctionnalités ;
- contexte, problématique, faisabilité et solutions ;
- état de l’art, limites et atouts ;
- charte graphique.

## Licence

À définir pour le dépôt public.
