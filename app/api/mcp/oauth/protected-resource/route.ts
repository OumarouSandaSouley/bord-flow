import { protectedResourceMetadata } from "@/lib/mcp/oauth";
import { corsOptions, json } from "@/lib/mcp/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return json(protectedResourceMetadata());
}

export function OPTIONS() {
  return corsOptions();
}
