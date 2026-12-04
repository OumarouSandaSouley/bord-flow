import { NextResponse } from "next/server";
import {
  codeExpiresAt,
  isRedirectAllowed,
  kindeEmailFromCode,
  randomToken,
  readPendingAuth,
  sha256,
} from "@/lib/mcp/oauth";
import { oauthError } from "@/lib/mcp/http";
import { createAuthCode, mcpErrorMessage } from "@/lib/mcp/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const state = params.get("state") ?? "";
  const pending = state ? readPendingAuth(state) : null;
  if (!pending || !isRedirectAllowed(pending.redirectUri)) {
    return oauthError("invalid_request", "State OAuth invalide ou expiré");
  }

  const back = (error: string, description: string) => {
    const url = new URL(pending.redirectUri);
    url.searchParams.set("error", error);
    url.searchParams.set("error_description", description);
    if (pending.clientState) url.searchParams.set("state", pending.clientState);
    return NextResponse.redirect(url);
  };

  const kindeError = params.get("error");
  if (kindeError) {
    return back("access_denied", params.get("error_description") || "Connexion Kinde annulée");
  }

  const kindeCode = params.get("code");
  if (!kindeCode) return back("invalid_request", "Code Kinde manquant");

  try {
    const email = await kindeEmailFromCode(kindeCode);
    const code = randomToken();
    await createAuthCode({
      codeHash: sha256(code),
      clientId: pending.clientId,
      email,
      codeChallenge: pending.codeChallenge,
      redirectUri: pending.redirectUri,
      expiresAt: codeExpiresAt(),
    });
    const url = new URL(pending.redirectUri);
    url.searchParams.set("code", code);
    if (pending.clientState) url.searchParams.set("state", pending.clientState);
    return NextResponse.redirect(url);
  } catch (error) {
    return back("server_error", mcpErrorMessage(error));
  }
}
