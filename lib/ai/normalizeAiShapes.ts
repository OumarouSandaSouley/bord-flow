import type { AiShape } from "./canvasTypes";

const ALLOWED = new Set(["rectangle", "ellipse", "diamond", "arrow", "text"]);

export function normalizeAiShapes(raw: unknown): AiShape[] {
  if (!Array.isArray(raw)) return [];
  const out: AiShape[] = [];
  raw.forEach((item, index) => {
    const shape = normalizeOneShape(item, index);
    if (shape) out.push(shape);
  });
  return out;
}

function normalizeOneShape(item: unknown, index: number): AiShape | null {
  if (!item || typeof item !== "object") return null;
  const o = item as Record<string, unknown>;

  let type = String(o.type ?? "")
    .toLowerCase()
    .trim();
  if (type === "box" || type === "rect") type = "rectangle";
  if (type === "circle") type = "ellipse";
  if (!ALLOWED.has(type)) return null;

  const x = toNumber(o.x);
  const y = toNumber(o.y);
  if (x === null || y === null) return null;

  const id =
    typeof o.id === "string" && o.id.trim()
      ? o.id.trim()
      : `ai-${index}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    type: type as AiShape["type"],
    id,
    x,
    y,
    width: o.width != null ? toNumber(o.width) ?? undefined : undefined,
    height: o.height != null ? toNumber(o.height) ?? undefined : undefined,
    label:
      typeof o.label === "string"
        ? o.label
        : typeof o.name === "string"
          ? o.name
          : undefined,
    text: typeof o.text === "string" ? o.text : undefined,
    fromId:
      typeof o.fromId === "string"
        ? o.fromId
        : typeof o.from === "string"
          ? o.from
          : undefined,
    toId:
      typeof o.toId === "string"
        ? o.toId
        : typeof o.to === "string"
          ? o.to
          : undefined,
  };
}

function toNumber(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}