# Boardflow

An [Erasor.io](https://erasor.io)-style clone: **document** (Editor.js) + **whiteboard** (Excalidraw), teams, public read-only sharing, and a **Groq-powered AI assistant** on the canvas.

## Features

- Authentication (Kinde) and team-based dashboard
- Files with block editor and Excalidraw canvas (document **or** canvas view)
- Save document + scene (images stored in Excalidraw `files`)
- Public share: `/share/[fileId]` in read-only mode
- Canvas AI: generate / edit / analyze / document → diagram (Groq API)

## Stack

| Layer    | Technology                                         |
| -------- | -------------------------------------------------- |
| Frontend | Next.js 14 (App Router), React, Tailwind, Radix UI |
| Auth     | [Kinde](https://kinde.com)                         |
| Backend  | [Convex](https://convex.dev)                       |
| Canvas   | [Excalidraw](https://excalidraw.com)               |
| Document | Editor.js                                          |
| AI       | [Groq](https://groq.com)                           |

## Prerequisites

- Node.js **18+**
- Accounts: Convex, Kinde, Groq (for AI features)

## Local setup

```bash
git clone <your-repo>
cd erasor_clone
npm install
```

### 1. Convex

```bash
npx convex dev
```

On first run: sign in and create/link a project. The CLI writes to **`.env.local`** at least:

- `NEXT_PUBLIC_CONVEX_URL`
- `CONVEX_DEPLOYMENT`

Keep this command running while developing.

### 2. Kinde

Create a Next.js application on [Kinde](https://kinde.com) and set local URLs:

| Type           | URL                                             |
| -------------- | ----------------------------------------------- |
| Callback       | `http://localhost:3000/api/auth/kinde_callback` |
| Logout         | `http://localhost:3000`                         |
| Login redirect | `http://localhost:3000/dashboard`               |

### 3. `.env.local`

Create `.env.local` at the repo root (not committed):

```env
# Convex (often filled by `npx convex dev`)
NEXT_PUBLIC_CONVEX_URL=https://xxxx.convex.cloud
CONVEX_DEPLOYMENT=dev:xxxx

# Kinde
KINDE_CLIENT_ID=
KINDE_CLIENT_SECRET=
KINDE_ISSUER_URL=https://<tenant>.kinde.com
KINDE_SITE_URL=http://localhost:3000
KINDE_POST_LOGOUT_REDIRECT_URL=http://localhost:3000
KINDE_POST_LOGIN_REDIRECT_URL=http://localhost:3000/dashboard

# Groq (canvas AI — server only)
GROQ_API_KEY=
# Optional
GROQ_MODEL_TEXT=llama-3.3-70b-versatile
GROQ_MODEL_VISION=qwen/qwen3.8-27b

# SEO (production: your public URL)
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optional — AdSense
# NEXT_PUBLIC_GOOGLE_ADS_CLIENT_ID=
```

### 4. Run the app

**Terminal 1** — Convex:

```bash
npx convex dev
```

**Terminal 2** — Next.js:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command             | Description                           |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Next.js dev server                    |
| `npm run build`     | Production build                      |
| `npm run start`     | Production server (after build)       |
| `npm run lint`      | ESLint                                |
| `npx convex deploy` | Deploy Convex functions to production |
| `npx convex dev`    | Convex dev + schema sync              |

## Project structure (overview)

```
app/
  page.tsx                 # Landing + SEO metadata
  layout.tsx               # Root layout
  sitemap.ts / robots.ts   # SEO
  api/auth/[kindeAuth]/    # Kinde auth
  api/ai/canvas/           # Groq canvas API
  (routes)/dashboard/      # Dashboard
  (routes)/workspace/      # Document + canvas + AI
  (routes)/share/          # Public share
convex/                    # Mutations / queries
lib/ai/                    # AI prompts, parsing, Excalidraw helpers
lib/site.ts                # App name & SEO (Boardflow)
```

Branding (name, description) lives in [`lib/site.ts`](lib/site.ts).

## Deploy on Vercel

### 1. Convex production

```bash
npx convex deploy
```

Copy the production **`NEXT_PUBLIC_CONVEX_URL`**.

### 2. Vercel project

1. Import the repo on [Vercel](https://vercel.com).
2. Framework: **Next.js** (default).
3. Add **environment variables** (see above), with:
   - `KINDE_SITE_URL` → `https://your-app.vercel.app` (or custom domain)
   - Matching `KINDE_POST_*` and Kinde callback URLs
   - `NEXT_PUBLIC_SITE_URL` → your canonical public URL

### 3. Kinde (production)

Same pattern as local, using your Vercel domain:

- `https://<domain>/api/auth/kinde_callback`
- `https://<domain>` (logout)
- `https://<domain>/dashboard` (login redirect)

### 4. Post-deploy checks

- Login → create team → file → workspace
- Save document + canvas (including images)
- Share (open `/share/...` in a private window)
- Floating AI button on canvas (requires `GROQ_API_KEY` on Vercel)

> **Note:** Never commit `.env.local` or secrets. On Vercel, `GROQ_API_KEY` and `KINDE_CLIENT_SECRET` must **not** use the `NEXT_PUBLIC_` prefix.

## SEO

- Metadata: `app/layout.tsx`, `app/page.tsx`
- `NEXT_PUBLIC_SITE_URL` is required in production for sitemap, Open Graph, and canonical URLs
- Files: `app/sitemap.ts`, `app/robots.ts`

## License & credits

Educational / clone project based on the Erasor.io tutorial (see banner image). Stack and additions (AI, sharing, SEO) are documented in this repository.
