import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

function secret(): string {
  const value = process.env.MCP_INTERNAL_SECRET;
  if (!value) throw new Error("MCP_INTERNAL_SECRET manquante");
  return value;
}

function client(): ConvexHttpClient {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) throw new Error("NEXT_PUBLIC_CONVEX_URL manquante");
  return new ConvexHttpClient(url);
}

export function mcpErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message.replace(/^Uncaught Error:\s*/, "").trim();
  }
  return "Erreur inattendue";
}

export async function registerMcpClient(input: {
  clientId: string;
  clientName?: string;
  redirectUris: string[];
}) {
  return client().mutation(api.mcp.registerClient, {
    secret: secret(),
    ...input,
  });
}

export async function getMcpClient(clientId: string) {
  return client().query(api.mcp.getClient, { secret: secret(), clientId });
}

export async function createAuthCode(input: {
  codeHash: string;
  clientId: string;
  email: string;
  codeChallenge: string;
  redirectUri: string;
  expiresAt: number;
}) {
  return client().mutation(api.mcp.createAuthCode, { secret: secret(), ...input });
}

export async function consumeAuthCode(codeHash: string) {
  return client().mutation(api.mcp.consumeAuthCode, {
    secret: secret(),
    codeHash,
  });
}

export async function storeRefreshToken(input: {
  tokenHash: string;
  clientId: string;
  email: string;
  expiresAt: number;
}) {
  return client().mutation(api.mcp.storeRefreshToken, {
    secret: secret(),
    ...input,
  });
}

export async function rotateRefreshToken(input: {
  tokenHash: string;
  clientId: string;
  newTokenHash: string;
  expiresAt: number;
}) {
  return client().mutation(api.mcp.rotateRefreshToken, {
    secret: secret(),
    ...input,
  });
}

export async function listTeams(email: string) {
  return client().query(api.mcp.listTeams, { secret: secret(), email });
}

export async function createTeam(email: string, teamName: string) {
  return client().mutation(api.mcp.createTeam, {
    secret: secret(),
    email,
    teamName,
  });
}

export async function listFiles(email: string, teamId: string) {
  return client().query(api.mcp.listFiles, { secret: secret(), email, teamId });
}

export async function getFile(email: string, fileId: string) {
  return client().query(api.mcp.getFile, { secret: secret(), email, fileId });
}

export async function createFile(email: string, teamId: string, fileName: string) {
  return client().mutation(api.mcp.createFile, {
    secret: secret(),
    email,
    teamId,
    fileName,
  });
}

export async function updateFile(
  email: string,
  input: {
    fileId: string;
    fileName?: string;
    archive?: boolean;
    isPublic?: boolean;
  }
) {
  return client().mutation(api.mcp.updateFile, {
    secret: secret(),
    email,
    ...input,
  });
}

export async function setDocument(email: string, fileId: string, document: string) {
  return client().mutation(api.mcp.setDocument, {
    secret: secret(),
    email,
    fileId,
    document,
  });
}

export async function setWhiteboard(
  email: string,
  fileId: string,
  whiteboard: string
) {
  return client().mutation(api.mcp.setWhiteboard, {
    secret: secret(),
    email,
    fileId,
    whiteboard,
  });
}
