export type McpDocBlock = {
  type: "header" | "paragraph" | "list" | "checklist" | "warning";
  text?: string;
  level?: number;
  items?: string[];
  style?: "ordered" | "unordered";
  title?: string;
};

type EditorBlock = {
  id: string;
  type: string;
  data: Record<string, unknown>;
};

type EditorDoc = {
  time: number;
  blocks: EditorBlock[];
  version: string;
};

const EDITOR_VERSION = "2.8.1";

function blockId(): string {
  return Math.random().toString(36).slice(2, 12);
}

function parseDoc(raw: string | undefined): EditorDoc | null {
  if (!raw?.trim()) return { time: Date.now(), blocks: [], version: EDITOR_VERSION };
  try {
    const parsed = JSON.parse(raw) as Partial<EditorDoc>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.blocks)) {
      return null;
    }
    return {
      time: typeof parsed.time === "number" ? parsed.time : Date.now(),
      blocks: parsed.blocks.filter(
        (block): block is EditorBlock =>
          !!block && typeof block === "object" && typeof block.type === "string"
      ),
      version:
        typeof parsed.version === "string" ? parsed.version : EDITOR_VERSION,
    };
  } catch {
    return null;
  }
}

function toEditorBlock(block: McpDocBlock): EditorBlock {
  const text = (block.text ?? "").trim();
  const items = (block.items ?? []).map((item) => item.trim()).filter(Boolean);

  if (block.type === "header") {
    const level = Math.min(6, Math.max(1, Math.round(block.level ?? 2)));
    if (!text) throw new Error("Un titre a besoin d'un texte");
    return {
      id: blockId(),
      type: "header",
      data: { text, level },
    };
  }

  if (block.type === "paragraph") {
    if (!text) throw new Error("Un paragraphe a besoin d'un texte");
    return {
      id: blockId(),
      type: "paragraph",
      data: { text },
    };
  }

  if (block.type === "list") {
    const listItems = items.length ? items : text ? [text] : [];
    if (!listItems.length) throw new Error("Une liste a besoin d'éléments");
    return {
      id: blockId(),
      type: "list",
      data: {
        style: block.style === "ordered" ? "ordered" : "unordered",
        items: listItems,
      },
    };
  }

  if (block.type === "checklist") {
    const listItems = items.length ? items : text ? [text] : [];
    if (!listItems.length) throw new Error("Une checklist a besoin d'éléments");
    return {
      id: blockId(),
      type: "checklist",
      data: {
        items: listItems.map((item) => ({ text: item, checked: false })),
      },
    };
  }

  if (block.type === "warning") {
    if (!text && !block.title?.trim()) {
      throw new Error("Un avertissement a besoin d'un texte");
    }
    return {
      id: blockId(),
      type: "warning",
      data: {
        title: block.title?.trim() || "Note",
        message: text,
      },
    };
  }

  throw new Error("Type de bloc inconnu");
}

export function applyDocumentEdit(
  raw: string | undefined,
  mode: "replace" | "append",
  blocks: McpDocBlock[]
): string {
  if (mode === "append" && blocks.length === 0) {
    throw new Error("Aucun bloc à ajouter");
  }
  const existing = parseDoc(raw);
  if (!existing) throw new Error("Document illisible");
  const nextBlocks = blocks.map(toEditorBlock);
  const doc: EditorDoc = {
    time: Date.now(),
    version: existing.version || EDITOR_VERSION,
    blocks: mode === "append" ? [...existing.blocks, ...nextBlocks] : nextBlocks,
  };
  return JSON.stringify(doc);
}
