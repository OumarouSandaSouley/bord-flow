import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

const ACCESS_TTL_SECONDS = 60 * 60;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_TTL_MS = 5 * 60 * 1000;
const STATE_TTL_MS = 10 * 60 * 1000;
export const MCP_SCOPE = "boardflow";
export const MCP_AUDIENCE = "boardflow-mcp";

const ALLOWED_HOSTS = ["chatgpt.com", "claude.ai", "claude.com"];

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

export function mcpResourceUrl(): string {
  return `${siteUrl()}/api/mcp`;
}

export function tokenSecret(): string {
  const secret = process.env.MCP_TOKEN_SECRET;
  if (!secret) throw new Error("MCP_TOKEN_SECRET manquante");
  return secret;
}

export function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function randomToken(bytes = 32): string {
  return base64url(randomBytes(bytes));
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function codeExpiresAt(): number {
  return Date.now() + CODE_TTL_MS;
}

export function refreshExpiresAt(): number {
  return Date.now() + REFRESH_TTL_MS;
}

export function accessTtlSeconds(): number {
  return ACCESS_TTL_SECONDS;
}

function sign(secret: string, data: string): string {
  return base64url(createHmac("sha256", secret).update(data).digest());
}

function signaturesMatch(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function redirectsMatch(registered: string, requested: string): boolean {
  if (registered === requested) return true;
  let left: URL;
  let right: URL;
  try {
    left = new URL(registered);
    right = new URL(requested);
  } catch {
    return false;
  }
  const loopback = right.hostname === "localhost" || right.hostname === "127.0.0.1";
  if (!loopback || left.hostname !== right.hostname || left.protocol !== right.protocol) {
    return false;
  }
  return left.pathname === right.pathname && left.search === right.search;
}

export async function readClientMetadata(
  clientId: string
): Promise<{ redirectUris: string[] } | null> {
  let url: URL;
  try {
    url = new URL(clientId);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  const hostAllowed = ALLOWED_HOSTS.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
  if (!hostAllowed) return null;

  let response: Response;
  try {
    response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;

  let doc: {
    client_id?: string;
    redirect_uris?: unknown;
    token_endpoint_auth_method?: string;
  };
  try {
    doc = (await response.json()) as typeof doc;
  } catch {
    return null;
  }
  if (doc.client_id !== clientId) return null;
  if (doc.token_endpoint_auth_method && doc.token_endpoint_auth_method !== "none") {
    return null;
  }
  if (!Array.isArray(doc.redirect_uris)) return null;
  const redirectUris = doc.redirect_uris.filter(
    (uri): uri is string => typeof uri === "string" && isRedirectAllowed(uri)
  );
  return redirectUris.length ? { redirectUris } : null;
}

const CONFIDENTIAL_PREFIX = "sec_";

export function isConfidentialClient(clientId: string): boolean {
  return clientId.startsWith(CONFIDENTIAL_PREFIX);
}

export function confidentialClientSecret(clientId: string): string {
  return base64url(
    createHmac("sha256", tokenSecret())
      .update(`boardflow-mcp-client:${clientId}`)
      .digest()
  );
}

export function clientSecretMatches(clientId: string, presented: string): boolean {
  if (!presented) return false;
  return signaturesMatch(presented, confidentialClientSecret(clientId));
}

export function presentedClientSecret(
  req: Request,
  form: Record<string, string>
): string {
  if (form.client_secret) return form.client_secret;
  const header = req.headers.get("authorization") ?? "";
  const match = /^Basic\s+(\S+)$/i.exec(header);
  if (!match?.[1]) return "";
  const decoded = Buffer.from(match[1], "base64").toString("utf8");
  const sep = decoded.indexOf(":");
  return sep >= 0 ? decoded.slice(sep + 1) : "";
}

export function isRedirectAllowed(uri: string): boolean {
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") {
    return url.protocol === "http:" || url.protocol === "https:";
  }
  if (url.protocol !== "https:") return false;
  return ALLOWED_HOSTS.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
}

export type PendingAuth = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  clientState: string;
  exp: number;
};

export function signPendingAuth(pending: Omit<PendingAuth, "exp">): string {
  const payload: PendingAuth = { ...pending, exp: Date.now() + STATE_TTL_MS };
  const body = base64url(JSON.stringify(payload));
  return `${body}.${sign(tokenSecret(), body)}`;
}

export function readPendingAuth(state: string): PendingAuth | null {
  const [body, sig] = state.split(".");
  if (!body || !sig) return null;
  const expected = sign(tokenSecret(), body);
  if (!signaturesMatch(sig, expected)) return null;
  try {
    const json = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PendingAuth;
    if (!json?.clientId || !json.redirectUri || !json.codeChallenge) return null;
    if (json.exp < Date.now()) return null;
    return json;
  } catch {
    return null;
  }
}

export function verifyPkce(verifier: string, challenge: string): boolean {
  if (!verifier || !challenge) return false;
  const hashed = base64url(createHash("sha256").update(verifier).digest());
  return signaturesMatch(hashed, challenge);
}

type AccessClaims = {
  email: string;
  iat: number;
  exp: number;
  aud: string;
};

export function signAccessToken(email: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      email: email.trim().toLowerCase(),
      iat: now,
      exp: now + ACCESS_TTL_SECONDS,
      aud: MCP_AUDIENCE,
    } satisfies AccessClaims)
  );
  const data = `${header}.${payload}`;
  return `${data}.${sign(tokenSecret(), data)}`;
}

export function readAccessToken(token: string): { email: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  if (!header || !payload || !sig) return null;
  try {
    const headerJson = JSON.parse(Buffer.from(header, "base64url").toString("utf8")) as {
      alg?: string;
    };
    if (headerJson.alg !== "HS256") return null;
  } catch {
    return null;
  }
  const expected = sign(tokenSecret(), `${header}.${payload}`);
  if (!signaturesMatch(sig, expected)) return null;
  try {
    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as Partial<AccessClaims>;
    if (claims.aud !== MCP_AUDIENCE) return null;
    if (!claims.email || typeof claims.exp !== "number") return null;
    if (claims.exp < Math.floor(Date.now() / 1000) - 30) return null;
    return { email: claims.email.trim().toLowerCase() };
  } catch {
    return null;
  }
}

export function kindeIssuer(): string {
  const issuer = process.env.KINDE_ISSUER_URL?.replace(/\/$/, "");
  if (!issuer) throw new Error("KINDE_ISSUER_URL manquante");
  return issuer;
}

export function kindeCallbackUrl(): string {
  return `${siteUrl()}/api/mcp/oauth/callback`;
}

export function kindeAuthorizeUrl(state: string): string {
  const clientId = process.env.KINDE_CLIENT_ID;
  if (!clientId) throw new Error("KINDE_CLIENT_ID manquante");
  const url = new URL(`${kindeIssuer()}/oauth2/auth`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", kindeCallbackUrl());
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function kindeEmailFromCode(code: string): Promise<string> {
  const clientId = process.env.KINDE_CLIENT_ID;
  const clientSecret = process.env.KINDE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Identifiants Kinde manquants");
  }
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: kindeCallbackUrl(),
    client_id: clientId,
    client_secret: clientSecret,
  });
  const tokenRes = await fetch(`${kindeIssuer()}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) {
    throw new Error("Échange du code Kinde refusé");
  }
  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    id_token?: string;
  };
  if (!tokenJson.access_token) throw new Error("Jeton Kinde absent");

  const profileRes = await fetch(`${kindeIssuer()}/oauth2/v2/user_profile`, {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (profileRes.ok) {
    const profile = (await profileRes.json()) as {
      email?: string;
      preferred_email?: string;
    };
    const email = (profile.preferred_email || profile.email || "").trim().toLowerCase();
    if (email) return email;
  }

  if (tokenJson.id_token) {
    const payload = tokenJson.id_token.split(".")[1];
    if (payload) {
      try {
        const claims = JSON.parse(
          Buffer.from(payload, "base64url").toString("utf8")
        ) as { email?: string };
        const email = claims.email?.trim().toLowerCase();
        if (email) return email;
      } catch {
        /* ignore */
      }
    }
  }
  throw new Error("Email Kinde introuvable");
}

export function protectedResourceMetadata() {
  return {
    resource: mcpResourceUrl(),
    authorization_servers: [siteUrl()],
    scopes_supported: [MCP_SCOPE],
    bearer_methods_supported: ["header"],
  };
}

export function authorizationServerMetadata() {
  const root = siteUrl();
  return {
    issuer: root,
    authorization_endpoint: `${root}/api/mcp/oauth/authorize`,
    token_endpoint: `${root}/api/mcp/oauth/token`,
    registration_endpoint: `${root}/api/mcp/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: [
      "none",
      "client_secret_post",
      "client_secret_basic",
    ],
    client_id_metadata_document_supported: true,
    scopes_supported: [MCP_SCOPE],
  };
}

export function wwwAuthenticate(error?: string): string {
  const metadata = `${siteUrl()}/.well-known/oauth-protected-resource/api/mcp`;
  const parts = [
    `Bearer realm="boardflow"`,
    `resource_metadata="${metadata}"`,
  ];
  if (error) parts.push(`error="${error}"`);
  return parts.join(", ");
}
