# running-coach-frontend

Interface React + TypeScript + Vite du coach running. Site **entièrement statique**, publié sur
GitHub Pages. Toutes les données passent par l'API FastAPI (`running-coach-backend`).

## Développement (sans Docker)

```bash
npm install            # génère package-lock.json : à commiter (la CI utilise `npm ci`)
cp .env.example .env.local
npm run dev            # http://localhost:5173
npm run lint && npm test && npm run build
```

## Variables d'environnement (build)

| Variable                  | Rôle                                                      |
| ------------------------- | --------------------------------------------------------- |
| `VITE_API_URL`            | URL HTTPS du backend Render                               |
| `VITE_SUPABASE_URL`       | URL du projet Supabase                                    |
| `VITE_SUPABASE_ANON_KEY`  | clé **publique** (anon / publishable) — jamais service_role |

Ces valeurs sont intégrées au JavaScript public : n'y mettez aucun secret.

## Déploiement GitHub Pages

0. **Le dépôt doit être public** : GitHub Pages n'est pas disponible pour les dépôts privés avec
   un compte gratuit.
1. Dépôt GitHub → *Settings → Pages → Source : GitHub Actions*.
2. *Settings → Secrets and variables → Actions → Variables* : créer les trois variables ci-dessus.
3. Ajouter l'URL du site (`https://<utilisateur>.github.io`) dans `CORS_ORIGINS` côté Render
   (origine seule, sans le nom du dépôt).
4. Chaque push sur `main` lance `.github/workflows/deploy.yml` : lint, tests, build, déploiement.

Le routage utilise le hash (`#/plan`) car GitHub Pages ne sait pas servir de routes côté client,
et `base: './'` rend les assets indépendants du nom du dépôt.

## Réveil du backend (Render Free)

`src/services/api.ts` gère les cold starts : un appel `/health` est envoyé dès l'ouverture,
les `GET` sont retentés avec délai croissant sur timeout ou 502/503/504, et un bandeau
« Le serveur se réveille » s'affiche pendant ce temps. Les `POST`/`PUT`/`DELETE` ne sont jamais
retentés automatiquement, pour éviter les doublons.

## Mobile

L'interface est responsive : barre de navigation fixe en bas sur téléphone, zones tactiles de
44 px, champs en 16 px (pas de zoom automatique sur iPhone), tableaux affichés en cartes et
prise en charge des zones sûres (encoche). La connexion COROS utilise une redirection pleine page,
sans fenêtre surgissante, donc elle fonctionne aussi sur mobile.

## Connexion COROS

Réglages → « Connecter mon compte COROS » : le backend gère l'autorisation OAuth auprès de COROS
et revient sur `#/settings?coros=connected`, puis lance une première synchronisation.

## Confidentialité

GitHub Pages est public : aucun fichier FIT ni donnée personnelle ne doit être commité.
