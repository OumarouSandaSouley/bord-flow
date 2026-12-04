import type { AiShape } from "@/lib/ai/canvasTypes";
import { computeAppendOffset, summarizeSceneElements } from "@/lib/ai/sceneSummary";
import { parseWhiteboard } from "@/app/(routes)/workspace/_components/canvasScene";

export type CanvasPatch = {
  id: string;
  label?: string;
  text?: string;
  x?: number;
  y?: number;
};

export type CanvasEdit =
  | { mode: "replace"; shapes: AiShape[] }
  | { mode: "append"; shapes: AiShape[] }
  | { mode: "patch"; updates: CanvasPatch[] }
  | { mode: "delete"; deleteIds: string[] };

type El = Record<string, unknown>;

const FONT_SIZE = 20;
const LINE_HEIGHT = 1.25;

function randInt(): number {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

function baseElement(type: string, id: string, x: number, y: number, width: number, height: number): El {
  return {
    id,
    type,
    x,
    y,
    width,
    height,
    angle: 0,
    strokeColor: "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    roughness: 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    roundness: null,
    seed: randInt(),
    version: 1,
    versionNonce: randInt(),
    isDeleted: false,
    boundElements: null,
    updated: Date.now(),
    link: null,
    locked: false,
  };
}

function textSize(text: string, maxWidth: number): { width: number; height: number } {
  const charW = FONT_SIZE * 0.55;
  const width = Math.min(maxWidth, Math.max(24, Math.ceil(text.length * charW)));
  const height = Math.ceil(FONT_SIZE * LINE_HEIGHT);
  return { width, height };
}

function makeText(
  id: string,
  text: string,
  x: number,
  y: number,
  width: number,
  containerId: string | null
): El {
  const size = textSize(text, width);
  const el = baseElement("text", id, x, y, containerId ? width : size.width, size.height);
  el.backgroundColor = "transparent";
  el.strokeColor = "#1e1e1e";
  el.text = text;
  el.originalText = text;
  el.fontSize = FONT_SIZE;
  el.fontFamily = 1;
  el.textAlign = containerId ? "center" : "left";
  el.verticalAlign = containerId ? "middle" : "top";
  el.baseline = Math.round(FONT_SIZE * 0.9);
  el.containerId = containerId;
  el.autoResize = true;
  el.lineHeight = LINE_HEIGHT;
  return el;
}

function shapeFill(type: AiShape["type"]): string {
  if (type === "rectangle") return "#a5d8ff";
  if (type === "ellipse") return "#b2f2bb";
  if (type === "diamond") return "#ffec99";
  return "transparent";
}

function roundnessFor(type: string): { type: number } | null {
  if (type === "rectangle") return { type: 3 };
  if (type === "ellipse" || type === "arrow") return { type: 2 };
  return null;
}

function boxOf(el: El): { x: number; y: number; width: number; height: number } {
  return {
    x: Number(el.x) || 0,
    y: Number(el.y) || 0,
    width: Number(el.width) || 0,
    height: Number(el.height) || 0,
  };
}

function borderPoint(
  el: El,
  toward: { x: number; y: number }
): { x: number; y: number } {
  const box = boxOf(el);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hx = Math.max(box.width, 1) / 2;
  const hy = Math.max(box.height, 1) / 2;
  const sx = hx / Math.abs(dx);
  const sy = hy / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s };
}

function centerOf(el: El): { x: number; y: number } {
  const box = boxOf(el);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function arrowGeometry(from: { x: number; y: number }, to: { x: number; y: number }) {
  const minX = Math.min(from.x, to.x);
  const minY = Math.min(from.y, to.y);
  return {
    x: minX,
    y: minY,
    width: Math.abs(to.x - from.x),
    height: Math.abs(to.y - from.y),
    points: [
      [from.x - minX, from.y - minY],
      [to.x - minX, to.y - minY],
    ] as [number, number][],
  };
}

function bind(el: El, id: string, type: "text" | "arrow") {
  const current = Array.isArray(el.boundElements)
    ? [...(el.boundElements as { id: string; type: string }[])]
    : [];
  if (!current.some((item) => item.id === id && item.type === type)) {
    current.push({ id, type });
  }
  el.boundElements = current;
}

function bump(el: El) {
  el.version = (Number(el.version) || 1) + 1;
  el.versionNonce = randInt();
  el.updated = Date.now();
}

function activeElements(elements: unknown[]): El[] {
  return elements.filter((el): el is El => {
    if (!el || typeof el !== "object") return false;
    return !(el as El).isDeleted;
  });
}

function findById(elements: El[], id: string): El | undefined {
  return elements.find((el) => el.id === id && !el.isDeleted);
}

function shapesToElements(shapes: AiShape[], existing: El[]): El[] {
  const created: El[] = [];
  const byId = new Map<string, El>();
  for (const el of existing) {
    if (typeof el.id === "string" && !el.isDeleted) byId.set(el.id, el);
  }

  const nodes = shapes.filter((shape) => shape.type !== "arrow");
  const arrows = shapes.filter((shape) => shape.type === "arrow");

  for (const shape of nodes) {
    if (byId.has(shape.id)) throw new Error(`Id déjà utilisé: ${shape.id}`);
    const width = shape.width ?? (shape.type === "text" ? 200 : 160);
    const height = shape.height ?? (shape.type === "text" ? 40 : shape.type === "diamond" ? 90 : 70);
    if (shape.type === "text") {
      const text = shape.text ?? shape.label ?? "Texte";
      const el = makeText(shape.id, text, shape.x, shape.y, width, null);
      created.push(el);
      byId.set(shape.id, el);
      continue;
    }
    const el = baseElement(shape.type, shape.id, shape.x, shape.y, width, height);
    el.backgroundColor = shapeFill(shape.type);
    el.roundness = roundnessFor(shape.type);
    const label = shape.label ?? shape.text;
    if (label) {
      const textId = `${shape.id}-label`;
      if (byId.has(textId)) throw new Error(`Id déjà utilisé: ${textId}`);
      const size = textSize(label, Math.max(20, width - 16));
      const textEl = makeText(
        textId,
        label,
        shape.x + (width - size.width) / 2,
        shape.y + (height - size.height) / 2,
        Math.max(20, width - 16),
        shape.id
      );
      bind(el, textId, "text");
      created.push(el, textEl);
      byId.set(shape.id, el);
    } else {
      created.push(el);
      byId.set(shape.id, el);
    }
  }

  for (const shape of arrows) {
    const width = shape.width ?? 120;
    const height = shape.height ?? 0;
    let from = { x: shape.x, y: shape.y };
    let to = { x: shape.x + width, y: shape.y + height };
    let startBinding: { elementId: string; focus: number; gap: number } | null = null;
    let endBinding: { elementId: string; focus: number; gap: number } | null = null;

    if (byId.has(shape.id)) throw new Error(`Id déjà utilisé: ${shape.id}`);
    const hasFrom = Boolean(shape.fromId);
    const hasTo = Boolean(shape.toId);
    if (hasFrom !== hasTo) {
      throw new Error(
        `La flèche ${shape.id} doit avoir fromId et toId, ou aucun des deux`
      );
    }
    if (shape.fromId && shape.toId) {
      const startEl = byId.get(shape.fromId);
      const endEl = byId.get(shape.toId);
      if (!startEl || !endEl) {
        throw new Error(
          `La flèche ${shape.id} référence un id introuvable (${shape.fromId} → ${shape.toId})`
        );
      }
      const startCenter = centerOf(startEl);
      const endCenter = centerOf(endEl);
      from = borderPoint(startEl, endCenter);
      to = borderPoint(endEl, startCenter);
      startBinding = { elementId: shape.fromId, focus: 0, gap: 8 };
      endBinding = { elementId: shape.toId, focus: 0, gap: 8 };
    }

    const geo = arrowGeometry(from, to);
    const el = baseElement(shape.type, shape.id, geo.x, geo.y, geo.width, geo.height);
    el.points = geo.points;
    el.lastCommittedPoint = null;
    el.startBinding = startBinding;
    el.endBinding = endBinding;
    el.startArrowhead = null;
    el.endArrowhead = "arrow";
    el.roundness = { type: 2 };
    el.backgroundColor = "transparent";
    if (shape.fromId) {
      const startEl = byId.get(shape.fromId);
      if (startEl) bind(startEl, shape.id, "arrow");
    }
    if (shape.toId) {
      const endEl = byId.get(shape.toId);
      if (endEl) bind(endEl, shape.id, "arrow");
    }
    created.push(el);
    byId.set(shape.id, el);
  }

  return created;
}

function labelOf(update: CanvasPatch): string | undefined {
  if (update.text !== undefined) return update.text;
  if (update.label !== undefined) return update.label;
  return undefined;
}

function applyPatch(elements: El[], updates: CanvasPatch[]): El[] {
  if (!updates.length) throw new Error("Aucune modification de canvas");
  const next = elements.map((el) => ({ ...el }));
  for (const update of updates) {
    const el = findById(next, update.id);
    if (!el) throw new Error(`Élément introuvable: ${update.id}`);
    const dx = update.x !== undefined ? update.x - (Number(el.x) || 0) : 0;
    const dy = update.y !== undefined ? update.y - (Number(el.y) || 0) : 0;
    if (update.x !== undefined) el.x = update.x;
    if (update.y !== undefined) el.y = update.y;
    const nextLabel = labelOf(update);
    if (el.type === "text") {
      if (nextLabel !== undefined) {
        el.text = nextLabel;
        el.originalText = nextLabel;
      }
    } else if (nextLabel !== undefined) {
      const bound = Array.isArray(el.boundElements)
        ? (el.boundElements as { id: string; type: string }[]).find((item) => item.type === "text")
        : undefined;
      const textEl = bound ? findById(next, bound.id) : undefined;
      if (textEl) {
        textEl.text = nextLabel;
        textEl.originalText = nextLabel;
        bump(textEl);
      } else {
        const textId = `${String(el.id)}-label`;
        const width = Math.max(20, (Number(el.width) || 160) - 16);
        const height = Number(el.height) || 70;
        const size = textSize(nextLabel, width);
        const textElNew = makeText(
          textId,
          nextLabel,
          (Number(el.x) || 0) + ((Number(el.width) || width) - size.width) / 2,
          (Number(el.y) || 0) + (height - size.height) / 2,
          width,
          String(el.id)
        );
        bind(el, textId, "text");
        next.push(textElNew);
      }
    }
    if ((dx !== 0 || dy !== 0) && el.type !== "text") {
      const bound = Array.isArray(el.boundElements)
        ? (el.boundElements as { id: string; type: string }[])
        : [];
      for (const item of bound) {
        if (item.type !== "text") continue;
        const textEl = findById(next, item.id);
        if (!textEl) continue;
        textEl.x = (Number(textEl.x) || 0) + dx;
        textEl.y = (Number(textEl.y) || 0) + dy;
        bump(textEl);
      }
    }
    bump(el);
  }
  return next;
}

function applyDelete(elements: El[], deleteIds: string[]): El[] {
  if (!deleteIds.length) throw new Error("Aucun id à supprimer");
  const ids = new Set(deleteIds);
  for (const el of elements) {
    if (el.isDeleted || !ids.has(String(el.id ?? ""))) continue;
    const bound = Array.isArray(el.boundElements)
      ? (el.boundElements as { id: string; type: string }[])
      : [];
    for (const item of bound) {
      if (item.type === "text") ids.add(item.id);
    }
  }
  const next = elements.map((el) => ({ ...el }));
  for (const el of next) {
    if (el.isDeleted) continue;
    const id = String(el.id ?? "");
    const arrowBound =
      el.type === "arrow" &&
      ((el.startBinding &&
        typeof el.startBinding === "object" &&
        ids.has(String((el.startBinding as { elementId?: string }).elementId ?? ""))) ||
        (el.endBinding &&
          typeof el.endBinding === "object" &&
          ids.has(String((el.endBinding as { elementId?: string }).elementId ?? ""))));
    const containerGone =
      typeof el.containerId === "string" && ids.has(el.containerId);
    if (ids.has(id) || arrowBound || containerGone) {
      el.isDeleted = true;
      bump(el);
    }
  }
  const found = deleteIds.some((id) =>
    next.some((el) => el.id === id && el.isDeleted)
  );
  if (!found) throw new Error("Élément introuvable");
  return next;
}

function offsetShapes(shapes: AiShape[], dx: number, dy: number): AiShape[] {
  return shapes.map((shape) => ({
    ...shape,
    x: shape.x + dx,
    y: shape.y + dy,
  }));
}

export function applyCanvasEdit(
  raw: string | undefined,
  edit: CanvasEdit
): { whiteboard: string; summary: string } {
  if (raw?.trim()) {
    const parsed = parseWhiteboard(raw);
    if (!parsed) throw new Error("Canvas illisible");
  }
  const scene = parseWhiteboard(raw) ?? { elements: [], files: {} };
  const elements = scene.elements.filter(
    (el): el is El => !!el && typeof el === "object"
  );
  let next: El[];

  if (edit.mode === "replace" || edit.mode === "append") {
    const base = edit.mode === "append" ? activeElements(elements) : [];
    let shapes = edit.shapes;
    if (edit.mode === "append") {
      const offset = computeAppendOffset(elements);
      shapes = offsetShapes(shapes, offset.dx, offset.dy);
    }
    if (edit.mode === "append" && shapes.length === 0) {
      throw new Error("Aucune forme à ajouter");
    }
    const created = shapesToElements(shapes, base);
    next = edit.mode === "append" ? [...elements, ...created] : created;
  } else if (edit.mode === "patch") {
    next = applyPatch(elements, edit.updates);
  } else {
    next = applyDelete(elements, edit.deleteIds);
  }

  const whiteboard = JSON.stringify({
    elements: next,
    files: scene.files ?? {},
  });
  return {
    whiteboard,
    summary: summarizeSceneElements(next),
  };
}
