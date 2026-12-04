import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

function normEmail(email: string | undefined | null): string {
  return (email ?? "").trim().toLowerCase();
}

function safeEqual(a: string, b: string): boolean {
  const ah = new TextEncoder().encode(a);
  const bh = new TextEncoder().encode(b);
  if (ah.length !== bh.length) return false;
  let out = 0;
  for (let i = 0; i < ah.length; i++) out |= ah[i]! ^ bh[i]!;
  return out === 0;
}

function assertSecret(secret: string) {
  const expected = process.env.MCP_INTERNAL_SECRET;
  if (!expected || !safeEqual(secret, expected)) {
    throw new Error("Secret MCP invalide");
  }
}

async function requireTeam(
  ctx: { db: { get: (id: Id<"teams">) => Promise<any> } },
  teamId: string,
  email: string
) {
  let team: any;
  try {
    team = await ctx.db.get(teamId as Id<"teams">);
  } catch {
    team = null;
  }
  if (!team || normEmail(team.createdBy) !== email) {
    throw new Error("Équipe introuvable ou accès refusé");
  }
  return team;
}

async function requireFile(
  ctx: { db: { get: (id: any) => Promise<any> } },
  fileId: string,
  email: string
) {
  let file: any;
  try {
    file = await ctx.db.get(fileId as Id<"files">);
  } catch {
    file = null;
  }
  if (!file) {
    throw new Error("Fichier introuvable ou accès refusé");
  }
  await requireTeam(ctx, String(file.teamId ?? ""), email);
  return file;
}

const secretArgs = { secret: v.string(), email: v.string() };

export const registerClient = mutation({
  args: {
    secret: v.string(),
    clientId: v.string(),
    clientName: v.optional(v.string()),
    redirectUris: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const id = await ctx.db.insert("mcpClients", {
      clientId: args.clientId,
      clientName: args.clientName,
      redirectUris: args.redirectUris,
      createdAt: Date.now(),
    });
    return id;
  },
});

export const getClient = query({
  args: { secret: v.string(), clientId: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const row = await ctx.db
      .query("mcpClients")
      .withIndex("by_clientId", (q) => q.eq("clientId", args.clientId))
      .unique();
    if (!row) return null;
    return {
      clientId: row.clientId as string,
      clientName: (row.clientName as string | undefined) ?? null,
      redirectUris: row.redirectUris as string[],
    };
  },
});

export const createAuthCode = mutation({
  args: {
    secret: v.string(),
    codeHash: v.string(),
    clientId: v.string(),
    email: v.string(),
    codeChallenge: v.string(),
    redirectUri: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    await ctx.db.insert("mcpAuthCodes", {
      codeHash: args.codeHash,
      clientId: args.clientId,
      email: normEmail(args.email),
      codeChallenge: args.codeChallenge,
      redirectUri: args.redirectUri,
      expiresAt: args.expiresAt,
      used: false,
    });
    return { ok: true };
  },
});

export const consumeAuthCode = mutation({
  args: { secret: v.string(), codeHash: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const row = await ctx.db
      .query("mcpAuthCodes")
      .withIndex("by_codeHash", (q) => q.eq("codeHash", args.codeHash))
      .unique();
    if (!row || row.used || row.expiresAt < Date.now()) return null;
    await ctx.db.patch(row._id, { used: true });
    return {
      clientId: row.clientId as string,
      email: row.email as string,
      codeChallenge: row.codeChallenge as string,
      redirectUri: row.redirectUri as string,
    };
  },
});

export const storeRefreshToken = mutation({
  args: {
    secret: v.string(),
    tokenHash: v.string(),
    clientId: v.string(),
    email: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    await ctx.db.insert("mcpRefreshTokens", {
      tokenHash: args.tokenHash,
      clientId: args.clientId,
      email: normEmail(args.email),
      expiresAt: args.expiresAt,
    });
    return { ok: true };
  },
});

export const rotateRefreshToken = mutation({
  args: {
    secret: v.string(),
    tokenHash: v.string(),
    clientId: v.string(),
    newTokenHash: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const row = await ctx.db
      .query("mcpRefreshTokens")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", args.tokenHash))
      .unique();
    if (!row || row.expiresAt < Date.now()) return null;
    if (row.clientId !== args.clientId) return null;
    await ctx.db.delete(row._id);
    await ctx.db.insert("mcpRefreshTokens", {
      tokenHash: args.newTokenHash,
      clientId: row.clientId,
      email: row.email,
      expiresAt: args.expiresAt,
    });
    return { email: row.email as string, clientId: row.clientId as string };
  },
});

export const listTeams = query({
  args: secretArgs,
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const teams = await ctx.db.query("teams").collect();
    return teams
      .filter((team: any) => normEmail(team.createdBy) === email)
      .map((team: any) => ({
        id: team._id as string,
        teamName: (team.teamName as string | undefined) ?? "",
      }));
  },
});

export const createTeam = mutation({
  args: { ...secretArgs, teamName: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const name = args.teamName.trim();
    if (!email || !name) throw new Error("Nom d'équipe requis");
    const id = await ctx.db.insert("teams", {
      teamName: name,
      createdBy: email,
    });
    return { id: id as string, teamName: name };
  },
});

export const listFiles = query({
  args: { ...secretArgs, teamId: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    await requireTeam(ctx, args.teamId, email);
    const files = await ctx.db
      .query("files")
      .filter((q) => q.eq(q.field("teamId"), args.teamId))
      .order("desc")
      .collect();
    return files.map((file: any) => ({
      id: file._id as string,
      fileName: (file.fileName as string | undefined) ?? "",
      archive: Boolean(file.archive),
      isPublic: Boolean(file.isPublic),
      teamId: (file.teamId as string | undefined) ?? args.teamId,
    }));
  },
});

export const getFile = query({
  args: { ...secretArgs, fileId: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const file = await requireFile(ctx, args.fileId, email);
    return {
      id: file._id as string,
      fileName: (file.fileName as string | undefined) ?? "",
      teamId: (file.teamId as string | undefined) ?? "",
      archive: Boolean(file.archive),
      isPublic: Boolean(file.isPublic),
      document: (file.document as string | undefined) ?? "",
      whiteboard: (file.whiteboard as string | undefined) ?? "",
    };
  },
});

export const createFile = mutation({
  args: { ...secretArgs, teamId: v.string(), fileName: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const fileName = args.fileName.trim();
    if (!fileName) throw new Error("Nom de fichier requis");
    await requireTeam(ctx, args.teamId, email);
    const id = await ctx.db.insert("files", {
      fileName,
      teamId: args.teamId,
      createdBy: email,
      archive: false,
      document: "",
      whiteboard: "",
      isPublic: false,
    });
    return { id: id as string, fileName, teamId: args.teamId };
  },
});

export const updateFile = mutation({
  args: {
    ...secretArgs,
    fileId: v.string(),
    fileName: v.optional(v.string()),
    archive: v.optional(v.boolean()),
    isPublic: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const file = await requireFile(ctx, args.fileId, email);
    const patch: Record<string, unknown> = {};
    if (args.fileName !== undefined) {
      const fileName = args.fileName.trim();
      if (!fileName) throw new Error("Nom de fichier requis");
      patch.fileName = fileName;
    }
    if (args.archive !== undefined) patch.archive = args.archive;
    if (args.isPublic !== undefined) patch.isPublic = args.isPublic;
    if (Object.keys(patch).length === 0) {
      throw new Error("Aucune modification");
    }
    await ctx.db.patch(file._id, patch);
    return {
      id: file._id as string,
      fileName: (patch.fileName as string | undefined) ?? file.fileName ?? "",
      archive: (patch.archive as boolean | undefined) ?? Boolean(file.archive),
      isPublic:
        (patch.isPublic as boolean | undefined) ?? Boolean(file.isPublic),
    };
  },
});

export const setDocument = mutation({
  args: { ...secretArgs, fileId: v.string(), document: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const file = await requireFile(ctx, args.fileId, email);
    await ctx.db.patch(file._id, { document: args.document });
    return { id: file._id as string };
  },
});

export const setWhiteboard = mutation({
  args: { ...secretArgs, fileId: v.string(), whiteboard: v.string() },
  handler: async (ctx, args) => {
    assertSecret(args.secret);
    const email = normEmail(args.email);
    const file = await requireFile(ctx, args.fileId, email);
    await ctx.db.patch(file._id, { whiteboard: args.whiteboard });
    return { id: file._id as string };
  },
});
