/**
 * Nettoie les réponses Groq (JSON, pseudo-YAML, métadonnées kind:).
 */
export function formatAssistantMessage(raw: string): string {
  if (!raw) return "";
  let text = raw.trim();

  if (text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (typeof parsed.assistantMessage === "string") {
        return parsed.assistantMessage.trim();
      }
      if (typeof parsed.message === "string") {
        return parsed.message.trim();
      }
    } catch {
      /* fall through */
    }
  }

  const yamlBlock = text.match(
    /assistantMessage:\s*\|?\s*\n([\s\S]*?)(?:\n[a-zA-Z_]+:|\s*$)/i
  );
  if (yamlBlock?.[1]) {
    return dedent(yamlBlock[1].trim());
  }

  const yamlInline = text.match(
    /assistantMessage:\s*["']([\s\S]*?)["']\s*$/im
  );
  if (yamlInline?.[1]) {
    return yamlInline[1].trim();
  }

  text = text
    .replace(/^kind:\s*\w+\s*\n?/im, "")
    .replace(/^assistantMessage:\s*\|?\s*\n?/im, "")
    .trim();

  return text;
}

function dedent(s: string): string {
  const lines = s.split("\n");
  const indents = lines
    .filter((l) => l.trim().length > 0)
    .map((l) => l.match(/^(\s*)/)?.[1].length ?? 0);
  const min = indents.length ? Math.min(...indents) : 0;
  if (min <= 0) return s.trim();
  return lines.map((l) => l.slice(min)).join("\n").trim();
}