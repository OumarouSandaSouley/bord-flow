import {
  accessTtlSeconds,
  clientSecretMatches,
  isConfidentialClient,
  MCP_SCOPE,
  presentedClientSecret,
  randomToken,
  refreshExpiresAt,
  sha256,
  signAccessToken,
  verifyPkce,
} from "@/lib/mcp/oauth";
import { corsOptions, oauthError, json } from "@/lib/mcp/http";
import {
  consumeAuthCode,
  mcpErrorMessage,
  rotateRefreshToken,
  storeRefreshToken,
} from "@/lib/mcp/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readForm(req: Request): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await req.json()) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "string") out[key] = value;
    }
    return out;
  }
  const form = await req.formData();
  const out: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}

function tokenResponse(email: string, refreshToken: string) {
  return json({
    access_token: signAccessToken(email),
    token_type: "Bearer",
    expires_in: accessTtlSeconds(),
    refresh_token: refreshToken,
    scope: MCP_SCOPE,
  });
}

export async function POST(req: Request) {
  let form: Record<string, string>;
  try {
    form = await readForm(req);
  } catch {
    return oauthError("invalid_request", "Corps invalide");
  }

  const grant = form.grant_type;
  const clientId = form.client_id ?? "";
  if (!clientId) return oauthError("invalid_request", "client_id requis");
  if (
    isConfidentialClient(clientId) &&
    !clientSecretMatches(clientId, presentedClientSecret(req, form))
  ) {
    return oauthError("invalid_client", "client_secret invalide", 401);
  }

  try {
    if (grant === "authorization_code") {
      const code = form.code ?? "";
      const verifier = form.code_verifier ?? "";
      const redirectUri = form.redirect_uri ?? "";
      const consumed = await consumeAuthCode(sha256(code));
      if (
        !consumed ||
        consumed.clientId !== clientId ||
        consumed.redirectUri !== redirectUri ||
        !verifyPkce(verifier, consumed.codeChallenge)
      ) {
        return oauthError("invalid_grant", "Code, redirect_uri ou PKCE invalide");
      }
      const refreshToken = randomToken();
      await storeRefreshToken({
        tokenHash: sha256(refreshToken),
        clientId,
        email: consumed.email,
        expiresAt: refreshExpiresAt(),
      });
      return tokenResponse(consumed.email, refreshToken);
    }

    if (grant === "refresh_token") {
      const refreshToken = form.refresh_token ?? "";
      const nextRefresh = randomToken();
      const rotated = await rotateRefreshToken({
        tokenHash: sha256(refreshToken),
        clientId,
        newTokenHash: sha256(nextRefresh),
        expiresAt: refreshExpiresAt(),
      });
      if (!rotated) return oauthError("invalid_grant", "Refresh token invalide");
      return tokenResponse(rotated.email, nextRefresh);
    }

    return oauthError("unsupported_grant_type", "grant_type non supporté");
  } catch (error) {
    return oauthError("server_error", mcpErrorMessage(error), 500);
  }
}

export function OPTIONS() {
  return corsOptions();
}
