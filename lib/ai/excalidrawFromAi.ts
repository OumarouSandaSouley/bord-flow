import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { AiShape } from "./canvasTypes";
import { computeAppendOffset } from "./sceneSummary";

/** Client-only: imports Excalidraw (needs `document`). */
export function aiShapesToExcalidrawElements(
  shapes: AiShape[],
  existingElements: readonly unknown[]
): ReturnType<typeof convertToExcalidrawElements> {
  const { dx, dy } = computeAppendOffset([...existingElements]);
  const skeletons = shapes.map((shape) => shapeToSkeleton(shape, dx, dy));
  try {
    const converted = convertToExcalidrawElements(skeletons as never, {
      regenerateIds: false,
    });
    if (converted.length > 0) return converted;
  } catch (e) {
    console.warn("convertToExcalidrawElements failed", e);
  }
  return convertToExcalidrawElements(skeletons as never, { regenerateIds: true });
}

function shapeToSkeleton(shape: AiShape, dx: number, dy: number): Record<string, unknown> {
  const x = shape.x + dx;
  const y = shape.y + dy;
  const width = shape.width ?? (shape.type === "text" ? 200 : 160);
  const height = shape.height ?? (shape.type === "text" ? 40 : 60);

  if (shape.type === "text") {
    return {
      type: "text",
      id: shape.id,
      x,
      y,
      text: shape.text ?? shape.label ?? "Texte",
    };
  }

  if (shape.type === "arrow") {
    const base: Record<string, unknown> = {
      type: "arrow",
      id: shape.id,
      x,
      y,
      width: shape.width ?? 120,
      height: shape.height ?? 0,
    };
    if (shape.fromId) base.start = { id: shape.fromId };
    if (shape.toId) base.end = { id: shape.toId };
    if (!shape.fromId && !shape.toId) {
      base.points = [
        [0, 0],
        [width, 0],
      ];
    }
    return base;
  }

  const container: Record<string, unknown> = {
    type: shape.type,
    id: shape.id,
    x,
    y,
    width,
    height,
  };
  const labelText = shape.label ?? shape.text;
  if (labelText) {
    container.label = { text: labelText };
  }
  return container;
}