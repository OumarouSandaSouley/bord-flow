import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import type {
  AiCanvasMode,
  AiCanvasRequestBody,
  ChatMessage,
} from "@/lib/ai/canvasTypes";
import { buildSystemPrompt } from "@/lib/ai/prompts";
import { parseAiCanvasResponse } from "@/lib/ai/parseAiCanvasResponse";
import { GROQ_MODEL_TEXT, GROQ_MODEL_VISION } from "@/lib/ai/groqModels";
import { truncateText } from "@/lib/ai/editorjsToPlainText";
import { formatAssistantMessage } from "@/lib/ai/formatAssistantMessage";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(req: Request) {
  const { isAuthenticated } = getKindeServerSession();
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "GROQ_API_KEY manquante sur le serveur" },
      { status: 500 }
    );
  }

  let body: AiCanvasRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }

  const mode = body.mode as AiCanvasMode;
  if (!mode) {
    return NextResponse.json({ error: "mode requis" }, { status: 400 });
  }

  const userPrompt = (body.prompt ?? "").trim();
  if (mode !== "explain" && !userPrompt && mode !== "from_document") {
    return NextResponse.json({ error: "prompt requis" }, { status: 400 });
  }

  if (mode === "from_document" && !body.documentText?.trim()) {
    return NextResponse.json({ error: "document vide" }, { status: 400 });
  }

  const system = buildSystemPrompt(mode);
  const contextParts: string[] = [];

  if (body.sceneSummary) {
    contextParts.push(`Résumé du canvas actuel:\n${body.sceneSummary}`);
  }
  if (mode === "from_document" && body.documentText) {
    contextParts.push(
      `Contenu du document:\n${truncateText(body.documentText, 8000)}`
    );
  }

  const history = trimHistory(body.messages ?? []);
  const userContent =
    mode === "from_document"
      ? userPrompt ||
        "Génère un diagramme qui représente fidèlement ce document."
      : userPrompt;

  const fullUserText = [contextParts.join("\n\n"), userContent]
    .filter(Boolean)
    .join("\n\n");

  try {
    if (mode === "explain") {
      const useVision = Boolean(body.imageBase64);
      const model = useVision ? GROQ_MODEL_VISION : GROQ_MODEL_TEXT;

      const userMessage: Groq.Chat.Completions.ChatCompletionUserMessageParam =
        useVision
          ? {
              role: "user",
              content: [
                {
                  type: "text",
                  text:
                    fullUserText ||
                    "Décris ce whiteboard de façon claire en français.",
                },
                {
                  type: "image_url",
                  image_url: { url: body.imageBase64! },
                },
              ],
            }
          : {
              role: "user",
              content:
                fullUserText ||
                `Décris ce whiteboard:\n${body.sceneSummary ?? "vide"}`,
            };

      const completion = await groq.chat.completions.create({
        model,
        temperature: 0.4,
        max_tokens: 1200,
        messages: [
          { role: "system", content: system },
          ...history.map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          })),
          userMessage,
        ],
      });

      const text = completion.choices[0]?.message?.content ?? "";
      if (text.trim().startsWith("{")) {
        const { response } = parseAiCanvasResponse(text);
        if (response) {
          return NextResponse.json({ data: response });
        }
      }
      return NextResponse.json({
        data: {
          kind: "explain",
          assistantMessage: formatAssistantMessage(text) || "Analyse terminée.",
        },
      });
    }

    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL_TEXT,
      temperature: 0.35,
      max_tokens: 4096,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        ...history.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
        { role: "user", content: fullUserText },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const { response, error } = parseAiCanvasResponse(raw);
    if (!response) {
      return NextResponse.json(
        { error: error ?? "Réponse IA invalide" },
        { status: 502 }
      );
    }

    return NextResponse.json({ data: response });
  } catch (e) {
    console.error("Groq canvas error", e);
    return NextResponse.json(
      { error: "Erreur lors de l'appel Groq" },
      { status: 502 }
    );
  }
}

function trimHistory(messages: ChatMessage[]): ChatMessage[] {
  const max = Number(process.env.AI_CANVAS_MAX_MESSAGES ?? 10);
  return messages.slice(-max);
}