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

# SEO (production: your public URL). Also the public origin of the MCP server.
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# MCP (ChatGPT, Claude, Cursor) — server only, same value on Next and Convex
MCP_TOKEN_SECRET=
MCP_INTERNAL_SECRET=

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

## MCP (ChatGPT, Claude, Cursor)

Remote MCP server at `https://<domaine>/api/mcp` (Streamable HTTP, stateless). The user signs in with the same Kinde account as the dashboard. Tools only touch teams whose `createdBy` email matches that account.

Tools: `list_teams`, `list_files`, `get_file`, `create_team`, `create_file`, `update_file`, `write_document`, `edit_canvas`.

### Convex secret

`MCP_INTERNAL_SECRET` must be set in **both** places, with the same value:

```bash
npx convex env set MCP_INTERNAL_SECRET <same value as .env.local>
```

`MCP_TOKEN_SECRET` stays on Next.js only (it signs the access tokens). Then run `npx convex dev` so the schema and `convex/mcp.ts` are pushed. The first push checks existing `files`, `teams`, and `user` documents. If it fails because a document has an extra field, set `schemaValidation: false` in [`convex/schema.ts`](convex/schema.ts).

### Kinde

Add this callback on the existing Kinde application (do not replace the Next.js callback):

`https://<domaine>/api/mcp/oauth/callback`

Locally that is `http://localhost:3000/api/mcp/oauth/callback`. `NEXT_PUBLIC_SITE_URL` must be the exact origin Kinde and the MCP client use.

### Connect a client

Connector URL: `https://<domaine>/api/mcp`

ChatGPT and Claude need a public HTTPS URL (Vercel preview or a tunnel). They register themselves (OAuth + PKCE) and send the user to Kinde.

- ChatGPT: Settings → Connectors (developer mode), add the URL
- Claude: Settings → Connectors, same URL. Leave the OAuth client id empty: Claude uses its public identity (`https://claude.ai/oauth/mcp-oauth-client-metadata`).
- Inspector, against a running app:

```bash
npx @modelcontextprotocol/inspector
```

Redirect hosts accepted at registration: `chatgpt.com`, `claude.ai`, `claude.com`, and `localhost` / `127.0.0.1`.

### Check the flow

1. Sign in with Kinde from the connector.
2. `list_teams`, then `create_file`.
3. `write_document` and `edit_canvas` (a small flowchart).
4. Open `/workspace/<fileId>` and confirm Editor.js and Excalidraw show the result.
5. A Kinde user who does not own the team gets an error, not the file.

The canvas AI (Groq) is unchanged and is not exposed as an MCP tool. Writes are last-write-wins, same as the editor.

## SEO

- Metadata: `app/layout.tsx`, `app/page.tsx`
- `NEXT_PUBLIC_SITE_URL` is required in production for sitemap, Open Graph, and canonical URLs
- Files: `app/sitemap.ts`, `app/robots.ts`

## License & credits

Educational / clone project based on the Erasor.io tutorial (see banner image). Stack and additions (AI, sharing, SEO) are documented in this repository.
