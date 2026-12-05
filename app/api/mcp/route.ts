import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { corsOptions, json, unauthorized, withCors } from "@/lib/mcp/http";
import { readAccessToken } from "@/lib/mcp/oauth";
import { mcpErrorMessage } from "@/lib/mcp/store";
import { registerBoardflowTools } from "@/lib/mcp/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function emailFrom(req: Request): { email: string | null; presented: boolean } {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match?.[1]) return { email: null, presented: header.trim().length > 0 };
  return { email: readAccessToken(match[1])?.email ?? null, presented: true };
}

async function handle(req: Request) {
  let email: string | null;
  let presented = false;
  try {
    const auth = emailFrom(req);
    email = auth.email;
    presented = auth.presented;
  } catch (error) {
    return json(
      { error: "server_error", error_description: mcpErrorMessage(error) },
      500
    );
  }
  if (!email) return unauthorized(presented);

  const server = new McpServer(
    { name: "boardflow", version: "1.0.0" },
    {
      instructions:
        "Boardflow : documents Editor.js et whiteboards Excalidraw, limités aux équipes de l'utilisateur. Lis avec list_teams, list_files et get_file avant d'écrire. write_document et edit_canvas écrasent le contenu selon le mode (la dernière écriture gagne).",
    }
  );
  registerBoardflowTools(server, email);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return withCors(await transport.handleRequest(req));
  } finally {
    await server.close().catch(() => undefined);
  }
}

export function OPTIONS() {
  return corsOptions();
}

export function GET(req: Request) {
  return handle(req);
}

export function POST(req: Request) {
  return handle(req);
}

export function DELETE(req: Request) {
  return handle(req);
}
