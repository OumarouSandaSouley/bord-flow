export type AiCanvasMode =
  | "generate"
  | "edit"
  | "explain"
  | "from_document";

export type AiShape = {
  type: "rectangle" | "ellipse" | "diamond" | "arrow" | "text";
  id: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  label?: string;
  text?: string;
  fromId?: string;
  toId?: string;
};

export type AiCanvasResponse = {
  kind: "diagram" | "explain";
  assistantMessage: string;
  shapes?: AiShape[];
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AiCanvasRequestBody = {
  mode: AiCanvasMode;
  prompt?: string;
  messages?: ChatMessage[];
  sceneSummary?: string;
  documentText?: string;
  imageBase64?: string;
};

export const AI_SUGGESTIONS = [
  {
    id: "flow",
    label: "Flowchart en 4 étapes",
    mode: "generate" as const,
    prompt:
      "Crée un flowchart horizontal avec 4 rectangles reliés par des flèches, labels courts en français.",
  },
  {
    id: "mindmap",
    label: "Mind map simple",
    mode: "generate" as const,
    prompt:
      "Crée une mind map : un ellipse central « Idée » et 4 rectangles autour reliés par des flèches.",
  },
  {
    id: "explain",
    label: "Expliquer ce canvas",
    mode: "explain" as const,
    prompt: "Décris ce schéma de façon claire et structurée en français.",
  },
];