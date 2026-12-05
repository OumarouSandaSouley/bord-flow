"use client";

import { Button } from "@/components/ui/button";
import type { CanvasHandle } from "./Canvas";
import {
  AI_SUGGESTIONS,
  type AiCanvasMode,
  type AiCanvasResponse,
  type ChatMessage,
} from "@/lib/ai/canvasTypes";
import { editorjsToPlainText } from "@/lib/ai/editorjsToPlainText";
import { summarizeSceneElements } from "@/lib/ai/sceneSummary";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { formatAssistantMessage } from "@/lib/ai/formatAssistantMessage";
import { AiMessageContent } from "./AiMessageContent";

type AiCanvasPanelProps = {
  open: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<CanvasHandle | null>;
  documentRaw?: string;
};

const MODE_LABELS: Record<AiCanvasMode, string> = {
  generate: "Créer",
  edit: "Modifier",
  explain: "Analyser",
  from_document: "Depuis doc",
};

function AiCanvasPanel({
  open,
  onClose,
  canvasRef,
  documentRaw,
}: AiCanvasPanelProps) {
  const [actionMode, setActionMode] = useState<AiCanvasMode>("generate");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const documentText = editorjsToPlainText(documentRaw);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  if (!open) return null;

  const getSceneSummary = () => {
    const elements = canvasRef.current?.getSceneElementsForAi() ?? [];
    return summarizeSceneElements(elements);
  };

  const runRequest = async (
    mode: AiCanvasMode,
    prompt: string,
    userLabel: string
  ) => {
    setLoading(true);
    const userMessage: ChatMessage = { role: "user", content: userLabel };
    setMessages((prev) => [...prev, userMessage]);

    try {
      let imageBase64: string | undefined;
      if (mode === "explain") {
        imageBase64 =
          (await canvasRef.current?.exportPngBase64()) ?? undefined;
      }

      const res = await fetch("/api/ai/canvas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          prompt,
          messages,
          sceneSummary: getSceneSummary(),
          documentText:
            mode === "from_document" ? documentText : undefined,
          imageBase64,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Erreur serveur");
      }

      const data = json.data as AiCanvasResponse;
      const assistantText = formatAssistantMessage(data.assistantMessage);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: assistantText },
      ]);

      if (data.kind === "diagram" && data.shapes?.length) {
        const added = canvasRef.current?.appendAiShapes(data.shapes) ?? 0;
        if (added > 0) {
          toast(`${added} élément(s) ajouté(s) — pensez à Save`);
        } else {
          toast.error(
            "Les formes n'ont pas pu être placées sur le canvas — réessayez."
          );
        }
      } else if (
        data.assistantMessage.toLowerCase().includes("ajout") &&
        !data.shapes?.length
      ) {
        toast.error(
          "Aucune forme valide reçue du modèle — le canvas n'a pas changé."
        );
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur inconnue";
      toast.error(msg);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Erreur : ${msg}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    if (actionMode === "from_document" && !documentText) {
      toast.error("Le document est vide");
      return;
    }

    setInput("");
    void runRequest(actionMode, text, text);
  };

  const onSuggestion = (s: (typeof AI_SUGGESTIONS)[number]) => {
    setActionMode(s.mode);
    void runRequest(s.mode, s.prompt, s.label);
  };

  const onFromDocument = () => {
    if (!documentText) {
      toast.error("Remplissez le document d'abord");
      return;
    }
    void runRequest(
      "from_document",
      "Schéma synthétique du document",
      "Générer depuis le document"
    );
  };

  return (
    <div
      className="absolute top-0 right-0 bottom-0 z-[60] w-[min(400px,calc(100vw-1.5rem))] flex flex-col border-l bg-background/95 backdrop-blur-sm shadow-2xl pointer-events-auto"
      role="dialog"
      aria-label="Assistant IA canvas"
    >
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-violet-600" />
          IA Canvas
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap gap-1 p-2 border-b">
        {(Object.keys(MODE_LABELS) as AiCanvasMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setActionMode(m)}
            className={`text-[11px] px-2 py-1 rounded-md border transition-colors ${
              actionMode === m
                ? "bg-violet-600 text-white border-violet-600"
                : "bg-muted text-foreground hover:bg-accent"
            }`}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 text-sm"
      >
        {messages.length === 0 && (
          <p className="text-muted-foreground text-xs leading-relaxed">
            Décrivez un diagramme, modifiez le canvas existant, analysez-le ou
            générez depuis le document.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg px-2 py-1.5 text-xs whitespace-pre-wrap ${
              m.role === "user"
                ? "bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100 ml-4"
                : "bg-muted text-foreground mr-2"
            }`}
          >
            <AiMessageContent content={m.content} variant={m.role} />
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Réflexion…
          </div>
        )}
      </div>

      <div className="border-t p-2 space-y-2">
        <div className="flex flex-wrap gap-1">
          {AI_SUGGESTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={loading}
              onClick={() => onSuggestion(s)}
              className="text-[10px] px-2 py-0.5 rounded-full bg-muted hover:bg-accent disabled:opacity-50"
            >
              {s.label}
            </button>
          ))}
        </div>
        {actionMode === "from_document" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full text-xs h-8"
            disabled={loading || !documentText}
            onClick={onFromDocument}
          >
            Générer schéma depuis le document
          </Button>
        )}
        <form onSubmit={onSubmit} className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Votre instruction…"
            rows={2}
            className="flex-1 text-xs rounded-md border px-2 py-1.5 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500"
            disabled={loading}
          />
          <Button
            type="submit"
            size="icon"
            className="h-auto shrink-0 bg-violet-600 hover:bg-violet-700"
            disabled={loading || !input.trim()}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

export default AiCanvasPanel;