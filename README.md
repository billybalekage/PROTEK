PROTEK Protek est une application d'aide au choix, dimensionnement et coordination des protections électriques.

Etandue du projet:

A. Choix, dimensionnement et coordination des protections électriques pour les bâtiments résidentiel.

B. Choix, dimensionnement et coordination des protections électriques pour des installations industrielles.

C. Dimensionnement des installations photovoltaïques pour les bâtiments résidentiel.

Protek est un projet sous la direction de SUN TECHNOLOGIES qui est une start-up spécialisé dans l'installion électrique des bâtiments, l'installation photovoltaïques, et industrielles. la programmation des logiciel, application web, et site web.

## CI/CD

Le workflow `.github/workflows/ci-cd.yml` vérifie le serveur avec ESLint et Jest
sur les pull requests vers `main`. Après une validation sur `main`, il construit
l'image Docker du serveur et la publie dans GitHub Container Registry avec les
tags `latest` et `sha-<commit>`.

La publication utilise automatiquement `GITHUB_TOKEN` avec la permission
`packages: write`. Le dépôt doit autoriser les workflows GitHub Actions à écrire
dans les packages.
