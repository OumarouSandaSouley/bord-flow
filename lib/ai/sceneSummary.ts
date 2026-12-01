export function getNonDeletedElements(elements: unknown[]): unknown[] {
  if (!elements?.length) return [];
  return elements.filter((el) => {
    if (!el || typeof el !== "object") return false;
    return !(el as Record<string, unknown>).isDeleted;
  });
}

export function summarizeSceneElements(elements: unknown[]): string {
  const active = getNonDeletedElements(elements);
  if (!active.length) return "Canvas vide (aucun élément non supprimé).";
  elements = active;
  const lines: string[] = [];
  let count = 0;
  for (const el of elements) {
    if (count >= 40) {
      lines.push("… (scène tronquée)");
      break;
    }
    if (!el || typeof el !== "object") continue;
    const item = el as Record<string, unknown>;
    if (item.isDeleted) continue;
    const type = String(item.type ?? "?");
    const x = Math.round(Number(item.x) || 0);
    const y = Math.round(Number(item.y) || 0);
    const id = String(item.id ?? "");
    let extra = "";
    if (type === "text" && typeof item.text === "string") {
      extra = ` text="${item.text.slice(0, 60)}"`;
    }
    if (["rectangle", "ellipse", "diamond"].includes(type)) {
      const w = Math.round(Number(item.width) || 0);
      const h = Math.round(Number(item.height) || 0);
      extra = ` ${w}x${h}`;
    }
    lines.push(`- [${id}] ${type} @(${x},${y})${extra}`);
    count++;
  }
  return lines.join("\n") || "Canvas vide.";
}

export function computeAppendOffset(elements: unknown[]): { dx: number; dy: number } {
  if (!elements?.length) return { dx: 0, dy: 0 };
  let maxX = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    if (!el || typeof el !== "object") continue;
    const item = el as Record<string, unknown>;
    if (item.isDeleted) continue;
    const x = Number(item.x) || 0;
    const y = Number(item.y) || 0;
    const w = Number(item.width) || 0;
    const h = Number(item.height) || 0;
    maxX = Math.max(maxX, x + w);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y + h);
  }
  if (!Number.isFinite(minY)) return { dx: 0, dy: 0 };
  const centerY = (minY + maxY) / 2;
  return { dx: maxX + 80, dy: centerY - 100 };
}