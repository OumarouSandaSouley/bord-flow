type EditorItem = string | { text?: string; content?: string; items?: EditorItem[] };

type EditorBlock = {
  type?: string;
  data?: {
    text?: string;
    message?: string;
    title?: string;
    items?: EditorItem[];
    content?: string[];
  };
};

type EditorDoc = {
  blocks?: EditorBlock[];
};

export function editorjsToPlainText(raw: string | undefined): string {
  if (!raw) return "";
  try {
    const doc = JSON.parse(raw) as EditorDoc;
    if (!doc.blocks?.length) return "";
    const parts: string[] = [];
    for (const block of doc.blocks) {
      if (block.data?.title && block.type === "warning") {
        parts.push(stripHtml(block.data.title));
      }
      if (block.data?.text) {
        parts.push(stripHtml(block.data.text));
      }
      if (block.data?.message) {
        parts.push(stripHtml(block.data.message));
      }
      if (block.data?.items?.length) {
        block.data.items.forEach((item, i) => {
          const line = itemLines(item).join(" ");
          if (line) parts.push(`${i + 1}. ${line}`);
        });
      }
    }
    return parts.join("\n").trim();
  } catch {
    return "";
  }
}

function itemLines(item: EditorItem): string[] {
  if (typeof item === "string") {
    const text = stripHtml(item);
    return text ? [text] : [];
  }
  const label = stripHtml(item.text ?? item.content ?? "");
  const nested = (item.items ?? []).flatMap((child) => itemLines(child));
  return [...(label ? [label] : []), ...nested];
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function truncateText(text: string, max = 8000): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + "\n…";
}