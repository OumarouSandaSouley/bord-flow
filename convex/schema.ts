import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * `isPublic` est optionnel : des fichiers créés avant le partage peuvent
 * ne pas l'avoir. Un champ inconnu en base fait échouer `npx convex dev`.
 * Dans ce cas, passer `schemaValidation: false`.
 */
export default defineSchema({
  files: defineTable({
    fileName: v.string(),
    teamId: v.string(),
    createdBy: v.string(),
    archive: v.boolean(),
    document: v.string(),
    whiteboard: v.string(),
    isPublic: v.optional(v.boolean()),
  }),
  teams: defineTable({
    teamName: v.string(),
    createdBy: v.string(),
  }),
  user: defineTable({
    name: v.string(),
    email: v.string(),
    image: v.string(),
  }),
  mcpClients: defineTable({
    clientId: v.string(),
    clientName: v.optional(v.string()),
    redirectUris: v.array(v.string()),
    createdAt: v.number(),
  }).index("by_clientId", ["clientId"]),
  mcpAuthCodes: defineTable({
    codeHash: v.string(),
    clientId: v.string(),
    email: v.string(),
    codeChallenge: v.string(),
    redirectUri: v.string(),
    expiresAt: v.number(),
    used: v.boolean(),
  }).index("by_codeHash", ["codeHash"]),
  mcpRefreshTokens: defineTable({
    tokenHash: v.string(),
    clientId: v.string(),
    email: v.string(),
    expiresAt: v.number(),
  }).index("by_tokenHash", ["tokenHash"]),
});
