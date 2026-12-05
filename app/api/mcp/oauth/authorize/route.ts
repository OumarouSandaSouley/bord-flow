import { NextResponse } from "next/server";
import {
  isRedirectAllowed,
  kindeAuthorizeUrl,
  readClientMetadata,
  redirectsMatch,
  signPendingAuth,
} from "@/lib/mcp/oauth";
import { corsOptions, oauthError } from "@/lib/mcp/http";
import { getMcpClient, mcpErrorMessage } from "@/lib/mcp/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectError(redirectUri: string, state: string | null, error: string, description: string) {
  const url = new URL(redirectUri);
  url.searchParams.set("error", error);
  url.searchParams.set("error_description", description);
  if (state) url.searchParams.set("state", state);
  return NextResponse.redirect(url);
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const clientId = params.get("client_id") ?? "";
  const redirectUri = params.get("redirect_uri") ?? "";
  const state = params.get("state");
  const responseType = params.get("response_type");
  const challenge = params.get("code_challenge") ?? "";
  const method = params.get("code_challenge_method");

  if (!clientId || !redirectUri) {
    return oauthError("invalid_request", "client_id et redirect_uri sont requis");
  }

  let redirectUris: string[] = [];
  try {
    const client = await getMcpClient(clientId);
    if (client) redirectUris = client.redirectUris;
    if (!redirectUris.length) {
      const metadata = await readClientMetadata(clientId);
      redirectUris = metadata?.redirectUris ?? [];
    }
  } catch (error) {
    return oauthError("server_error", mcpErrorMessage(error), 500);
  }

  const registered =
    isRedirectAllowed(redirectUri) &&
    redirectUris.some((uri) => redirectsMatch(uri, redirectUri));
  if (!registered) {
    return oauthError("invalid_request", "Client ou redirect_uri inconnu");
  }

  if (responseType !== "code") {
    return redirectError(redirectUri, state, "unsupported_response_type", "response_type doit être code");
  }
  if (method !== "S256" || !challenge) {
    return redirectError(
      redirectUri,
      state,
      "invalid_request",
      "PKCE S256 est obligatoire (code_challenge et code_challenge_method=S256)"
    );
  }

  try {
    const pending = signPendingAuth({
      clientId,
      redirectUri,
      codeChallenge: challenge,
      clientState: state ?? "",
    });
    return NextResponse.redirect(kindeAuthorizeUrl(pending));
  } catch (error) {
    return oauthError("server_error", mcpErrorMessage(error), 500);
  }
}

export function OPTIONS() {
  return corsOptions();
}
