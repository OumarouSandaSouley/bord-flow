import type { AiCanvasResponse } from "./canvasTypes";
import { formatAssistantMessage } from "./formatAssistantMessage";
import { normalizeAiShapes } from "./normalizeAiShapes";

/** Server-safe JSON parsing for Groq responses (no Excalidraw imports). */
export function parseAiCanvasResponse(raw: string): {
  response: AiCanvasResponse | null;
  error?: string;
} {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return { response: null, error: "Réponse JSON invalide" };
    }
    const kind = parsed.kind === "explain" ? "explain" : "diagram";
    const assistantMessage = formatAssistantMessage(
      typeof parsed.assistantMessage === "string"
        ? parsed.assistantMessage
        : typeof parsed.message === "string"
          ? parsed.message
          : JSON.stringify(parsed)
    );
    const rawShapes = parsed.shapes ?? parsed.elements;
    const shapes =
      kind === "diagram" ? normalizeAiShapes(rawShapes) : undefined;
    const resolvedKind =
      kind === "diagram" && (!shapes || shapes.length === 0)
        ? "explain"
        : kind;
    return {
      response: {
        kind: resolvedKind,
        assistantMessage:
          resolvedKind === "diagram" || shapes?.length
            ? assistantMessage
            : assistantMessage ||
              (Array.isArray(rawShapes) && rawShapes.length > 0
                ? "Le modèle a renvoyé des formes invalides — réessayez avec une consigne plus simple."
                : "Aucune forme générée — précisez le type de diagramme souhaité."),
        shapes: resolvedKind === "diagram" ? shapes ?? [] : undefined,
      },
    };
  } catch {
    return { response: null, error: "Impossible de parser la réponse" };
  }
}