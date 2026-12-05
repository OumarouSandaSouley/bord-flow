import { NextResponse } from "next/server";
import { wwwAuthenticate } from "./oauth";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
  "Cache-Control": "no-store",
};

export function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function corsOptions(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

export function json(
  body: unknown,
  status = 200,
  extra?: Record<string, string>
): Response {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...CORS,
    ...extra,
  };
  return new Response(JSON.stringify(body), { status, headers });
}

export function unauthorized(presentedToken = false): Response {
  return json(
    {
      error: "invalid_token",
      error_description: presentedToken
        ? "Jeton invalide"
        : "Authentification requise",
    },
    401,
    {
      "WWW-Authenticate": wwwAuthenticate(
        presentedToken ? "invalid_token" : undefined
      ),
    }
  );
}

export function oauthError(
  error: string,
  description: string,
  status = 400
): NextResponse {
  return new NextResponse(JSON.stringify({ error, error_description: description }), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS,
    },
  });
}
