import { randomUUID } from "crypto";
import { confidentialClientSecret, isRedirectAllowed } from "@/lib/mcp/oauth";
import { corsOptions, oauthError, json } from "@/lib/mcp/http";
import { mcpErrorMessage, registerMcpClient } from "@/lib/mcp/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RegisterBody = {
  client_name?: string;
  redirect_uris?: string[];
  token_endpoint_auth_method?: string;
  grant_types?: string[];
  response_types?: string[];
};

export async function POST(req: Request) {
  let body: RegisterBody;
  try {
    body = (await req.json()) as RegisterBody;
  } catch {
    return oauthError("invalid_client_metadata", "Corps JSON invalide");
  }

  const redirectUris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
  if (!redirectUris.length || redirectUris.length > 10) {
    return oauthError(
      "invalid_client_metadata",
      "redirect_uris doit contenir entre 1 et 10 URLs"
    );
  }
  if (redirectUris.some((uri) => typeof uri !== "string" || !isRedirectAllowed(uri))) {
    return oauthError(
      "invalid_redirect_uri",
      "redirect_uri refusée. Hôtes autorisés : chatgpt.com, claude.ai, claude.com, localhost"
    );
  }

  const method = body.token_endpoint_auth_method ?? "none";
  const confidential =
    method === "client_secret_post" || method === "client_secret_basic";
  if (method !== "none" && !confidential) {
    return oauthError(
      "invalid_client_metadata",
      "Méthodes acceptées : none, client_secret_post, client_secret_basic"
    );
  }

  const clientId = confidential ? `sec_${randomUUID()}` : randomUUID();
  const clientName = body.client_name?.slice(0, 200);
  try {
    await registerMcpClient({ clientId, clientName, redirectUris });
  } catch (error) {
    return oauthError("server_error", mcpErrorMessage(error), 500);
  }

  return json(
    {
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: clientName,
      redirect_uris: redirectUris,
      token_endpoint_auth_method: confidential ? method : "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      client_secret_expires_at: 0,
      ...(confidential ? { client_secret: confidentialClientSecret(clientId) } : {}),
    },
    201
  );
}

export function OPTIONS() {
  return corsOptions();
}
