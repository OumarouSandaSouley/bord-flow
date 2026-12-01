import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types/types";

export type WhiteboardScene = {
  elements: unknown[];
  files: Record<string, unknown>;
};

export function parseWhiteboard(raw: string | undefined): WhiteboardScene | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { elements: parsed, files: {} };
    }
    if (parsed && typeof parsed === "object") {
      return {
        elements: Array.isArray(parsed.elements) ? parsed.elements : [],
        files:
          parsed.files && typeof parsed.files === "object" ? parsed.files : {},
      };
    }
  } catch {
    return null;
  }
  return null;
}

function filesToRecord(files: unknown): Record<string, unknown> {
  if (!files || typeof files !== "object") return {};
  if (files instanceof Map) {
    return Object.fromEntries(files.entries());
  }
  return { ...(files as Record<string, unknown>) };
}

export function sceneFromExcalidrawApi(
  api: ExcalidrawImperativeAPI | null
): WhiteboardScene | null {
  if (!api) return null;
  return {
    elements: [...api.getSceneElements()],
    files: filesToRecord(api.getFiles()),
  };
}

export function serializeWhiteboardScene(scene: WhiteboardScene): string {
  return JSON.stringify(scene);
}