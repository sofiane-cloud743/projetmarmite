# Marmite : recettes, ingrédients et listes de courses

Projet Front (React) + Back (Node.js) : thème 2, « Recettes et listes de courses ».

- Back : Node.js (modules ES), Express, Sequelize + PostgreSQL (`pg`), `bcrypt`, `jsonwebtoken`
- Front : React + Vite (aucune autre bibliothèque)
- Base de données : PostgreSQL lancé avec `compose.yml`

## Lancer le projet

Prérequis : Node.js 20 ou plus, Docker (pour PostgreSQL).

```bash
# 1. Base de données (dans la racine du projet)
docker compose -f compose.yml up -d

# 2. Back (dans un premier terminal)
cd backend
npm install
npm run migrate      # crée les tables + données de démo
npm run dev          # API sur http://localhost:3000

# 3. Front (dans un second terminal)
cd frontend
npm install
npm run dev          # application sur http://localhost:5173
```

Pour tout remettre à zéro : `npm run reset` dans `backend` (supprime et recrée les tables).

### Variables d'environnement (facultatives)

Les valeurs par défaut correspondent au `compose.yml`, il n'y a rien à configurer en local.

| Variable | Défaut |
|---|---|
| `PORT` | `3000` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | `localhost`, `5432`, `recettes`, `postgres`, `postgres` |
| `JWT_SECRET` | `dev-secret-change-me` (à changer en production) |
| `FRONT_URL` (origine autorisée par le CORS) | `http://localhost:5173` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` (compte admin créé par `migrate`) | `admin@example.com`, `Admin1234` |
| `VITE_API_URL` (côté front) | `http://localhost:3000` |

### Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@example.com` | `Admin1234` |
| Utilisateur | `alice@example.com` | `Alice1234` |
| Utilisateur | `bob@example.com` | `Bob12345` |

Alice possède une recette publique (« Crêpes maison ») et une recette privée (« Spaghetti tomate-basilic »).

## Modèle de données

- `User` (email, name, passwordHash, role : `user` ou `admin`)
- `Recipe` (title, description, steps, isPublic, ownerId)
- `Ingredient` (name, unit) : catalogue commun géré par les admins
- `ShoppingList` (name, ownerId)
- Tables de relation : `RecipeIngredient` (quantité) et `ShoppingListItem` (quantité, checked)

## API REST

Toutes les routes, sauf `register` et `login`, demandent `Authorization: Bearer <token>`.
Des exemples prêts à lancer sont dans `backend/request.http`.

| Méthode et route | Accès |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | public (le rôle créé est toujours `user`) |
| `GET /api/auth/me` | connecté |
| `GET /api/recipes?search=&mine=&page=&limit=` | mes recettes + recettes publiques (admin : toutes) |
| `POST /api/recipes` | connecté (le propriétaire est celui du token) |
| `GET /api/recipes/:id` | recette visible, sinon 404 |
| `PUT /api/recipes/:id` | propriétaire uniquement (sinon 403) |
| `DELETE /api/recipes/:id` | propriétaire ou admin |
| `GET /api/ingredients?search=&page=&limit=` | connecté |
| `POST /api/ingredients`, `PUT` et `DELETE /api/ingredients/:id` | admin uniquement |
| `GET /api/shopping-lists`, `POST /api/shopping-lists` | mes listes (admin : toutes en lecture) |
| `GET /api/shopping-lists/:id` | propriétaire ou admin (sinon 404) |
| `PUT /api/shopping-lists/:id` | propriétaire uniquement |
| `DELETE /api/shopping-lists/:id` | propriétaire ou admin |
| `POST /api/shopping-lists/:id/items`, `PUT` et `DELETE .../items/:itemId` | propriétaire uniquement |
| `POST /api/shopping-lists/:id/import-recipe/:recipeId` | propriétaire (recette visible) |
| `GET /api/users`, `PUT /api/users/:id/role`, `DELETE /api/users/:id` | admin uniquement |

Codes utilisés : `200`, `201`, `204`, `400`, `401` (pas de token ou token invalide), `403` (droits insuffisants),
`404` (introuvable ou non visible), `409` (conflit), `422` (paramètre ou corps invalide, par exemple `/api/recipes/abc`).

## Sécurité

- Mots de passe hachés avec `bcrypt` ; le hash n'est jamais renvoyé (scope par défaut du modèle `User`).
- Le token JWT ne contient que l'identifiant : à chaque requête, l'utilisateur et son rôle sont rechargés depuis la base.
- `ownerId` n'est jamais lu dans le body : il vient toujours du token.
- Les requêtes filtrent par propriétaire dans la base : une ressource privée d'un autre utilisateur répond `404`.
- Un utilisateur ne peut pas devenir admin via l'API publique ; un admin ne peut ni se supprimer ni changer son propre rôle.
- Le middleware d'erreur ne renvoie jamais de stack trace.

## Front : rôles et composant générique

- `DataTable` (`frontend/src/components/DataTable.jsx`) : tableau réutilisable avec colonnes configurables, recherche, pagination et boutons d'action par ligne. Il sert pour les recettes, les ingrédients, les listes et les utilisateurs.
- `ConfirmModal` : modale de confirmation réutilisable pour toutes les suppressions.
- Interface selon le rôle : l'onglet « Utilisateurs » et le CRUD du catalogue d'ingrédients n'apparaissent que pour un admin ; les boutons « Modifier » et « Supprimer » ne s'affichent que si l'utilisateur en a le droit. La vraie protection reste côté API.

## Structure

```
backend/     server.js, migration.js, request.http, models/, routes/, middlewares/, utils/
frontend/    index.html, vite.config.js, src/ (App.jsx, api.js, components/, pages/)
compose.yml  PostgreSQL
```

## Vidéo de démonstration

Lien : à compléter (YouTube non répertorié ou Drive en accès public, pas de lien expirable).
Contenu : parcours utilisateur, parcours administrateur, restrictions d'accès, utilisation du composant `DataTable`.
