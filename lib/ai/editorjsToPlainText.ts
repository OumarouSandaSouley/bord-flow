type EditorBlock = {
  type?: string;
  data?: { text?: string; items?: string[]; content?: string[] };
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
      if (block.data?.text) {
        parts.push(stripHtml(block.data.text));
      }
      if (block.data?.items?.length) {
        block.data.items.forEach((item, i) => {
          parts.push(`${i + 1}. ${stripHtml(item)}`);
        });
      }
    }
    return parts.join("\n").trim();
  } catch {
    return "";
  }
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