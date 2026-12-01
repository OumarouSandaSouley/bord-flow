# Boardflow

Clone inspiré d’[Erasor.io](https://erasor.io) : **document** (Editor.js) + **whiteboard** (Excalidraw), équipes, partage public en lecture seule et **assistant IA** sur le canvas (Groq).

![Build Deploy Erasor io Clone Using Next Js React with Typescript](https://github.com/rrs301/erasor_clone/assets/20216436/4dfdc7cf-3b26-43ca-bcb0-7afcb19c190a)

## Fonctionnalités

- Authentification (Kinde) et dashboard par équipe
- Fichiers avec éditeur de blocs et canvas Excalidraw (vue document **ou** canvas)
- Sauvegarde document + scène (images incluses dans `files`)
- Partage public : `/share/[fileId]` en lecture seule
- IA canvas : génération / édition / analyse / doc → schéma (API Groq)

## Stack

| Couche | Technologie |
|--------|-------------|
| Frontend | Next.js 14 (App Router), React, Tailwind, Radix UI |
| Auth | [Kinde](https://kinde.com) |
| Backend | [Convex](https://convex.dev) |
| Canvas | [Excalidraw](https://excalidraw.com) |
| Document | Editor.js |
| IA | [Groq](https://groq.com) |

## Prérequis

- Node.js **18+**
- Comptes : Convex, Kinde, Groq (pour l’IA)

## Installation locale

```bash
git clone <votre-repo>
cd erasor_clone
npm install
```

### 1. Convex

```bash
npx convex dev
```

Au premier lancement : connexion + création du projet. La CLI écrit dans **`.env.local`** au minimum :

- `NEXT_PUBLIC_CONVEX_URL`
- `CONVEX_DEPLOYMENT`

Laissez cette commande tourner pendant le développement.

### 2. Kinde

Créez une application Next.js sur [Kinde](https://kinde.com) et configurez les URLs locales :

| Type | URL |
|------|-----|
| Callback | `http://localhost:3000/api/auth/kinde_callback` |
| Logout | `http://localhost:3000` |
| Login redirect | `http://localhost:3000/dashboard` |

### 3. Fichier `.env.local`

Créez `.env.local` à la racine (non versionné) :

```env
# Convex (souvent généré par `npx convex dev`)
NEXT_PUBLIC_CONVEX_URL=https://xxxx.convex.cloud
CONVEX_DEPLOYMENT=dev:xxxx

# Kinde
KINDE_CLIENT_ID=
KINDE_CLIENT_SECRET=
KINDE_ISSUER_URL=https://<tenant>.kinde.com
KINDE_SITE_URL=http://localhost:3000
KINDE_POST_LOGOUT_REDIRECT_URL=http://localhost:3000
KINDE_POST_LOGIN_REDIRECT_URL=http://localhost:3000/dashboard

# Groq (IA canvas — serveur uniquement)
GROQ_API_KEY=
# Optionnel
GROQ_MODEL_TEXT=llama-3.3-70b-versatile
GROQ_MODEL_VISION=qwen/qwen3.8-27b

# SEO (prod : votre domaine)
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optionnel — AdSense
# NEXT_PUBLIC_GOOGLE_ADS_CLIENT_ID=
```

### 4. Lancer l’app

**Terminal 1** — Convex :

```bash
npx convex dev
```

**Terminal 2** — Next.js :

```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

## Scripts

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de développement Next.js |
| `npm run build` | Build production |
| `npm run start` | Serveur production (après build) |
| `npm run lint` | ESLint |
| `npx convex deploy` | Déployer les fonctions Convex en prod |
| `npx convex dev` | Dev Convex + sync schéma |

## Structure (aperçu)

```
app/
  page.tsx                 # Landing + metadata SEO
  layout.tsx               # Layout racine
  sitemap.ts / robots.ts   # SEO
  api/auth/[kindeAuth]/    # Auth Kinde
  api/ai/canvas/           # IA Groq (canvas)
  (routes)/dashboard/      # Dashboard
  (routes)/workspace/      # Document + canvas + IA
  (routes)/share/          # Partage public
convex/                    # Mutations / queries
lib/ai/                    # Prompts, parsing IA, Excalidraw
lib/site.ts                # Nom & SEO (Boardflow)
```

Le branding (nom, description) se centralise dans [`lib/site.ts`](lib/site.ts).

## Déploiement sur Vercel

### 1. Convex production

```bash
npx convex deploy
```

Copiez l’URL **`NEXT_PUBLIC_CONVEX_URL`** de production.

### 2. Projet Vercel

1. Importez le dépôt sur [Vercel](https://vercel.com).
2. Framework : **Next.js** (défaut).
3. Ajoutez les **variables d’environnement** (section ci-dessus), en remplaçant :

   - `KINDE_SITE_URL` → `https://votre-domaine.vercel.app` (ou domaine custom)
   - `KINDE_POST_*` et callbacks Kinde en conséquence
   - `NEXT_PUBLIC_SITE_URL` → URL publique canonique

### 3. Kinde (production)

Mêmes URLs que en local, avec votre domaine Vercel :

- `https://<domaine>/api/auth/kinde_callback`
- `https://<domaine>` (logout)
- `https://<domaine>/dashboard` (login redirect)

### 4. Vérifications post-déploiement

- Login → création d’équipe → fichier → workspace
- Save document + canvas (dont images)
- Share (lien `/share/...` en navigation privée)
- Bouton flottant IA sur le canvas (nécessite `GROQ_API_KEY` sur Vercel)

> **Note :** Ne commitez jamais `.env.local` ni les secrets. Sur Vercel, `GROQ_API_KEY` et `KINDE_CLIENT_SECRET` restent **sans** le préfixe `NEXT_PUBLIC_`.

## SEO

- Métadonnées : `app/layout.tsx`, `app/page.tsx`
- `NEXT_PUBLIC_SITE_URL` requis en production pour sitemap, Open Graph et `canonical`
- Fichiers : `app/sitemap.ts`, `app/robots.ts`

## Licence & crédits

Projet éducatif / clone basé sur le tutoriel Erasor.io (voir bannière). Stack et évolutions (IA, partage, SEO) documentées dans ce dépôt.