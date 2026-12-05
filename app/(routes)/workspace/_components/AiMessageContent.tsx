"use client";

import React from "react";

type Block =
  | { type: "h"; level: number; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };

/** Rendu Markdown léger (titres, listes, gras/italique) sans dépendance lourde. */
export function parseSimpleMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length) {
      blocks.push({ type: "ul", items: [...listItems] });
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushList();
      blocks.push({
        type: "h",
        level: heading[1].length,
        text: heading[2],
      });
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*]\s+/, ""));
      continue;
    }
    flushList();
    blocks.push({ type: "p", text: trimmed });
  }
  flushList();
  return blocks;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) {
      parts.push(text.slice(last, m.index));
    }
    const token = m[0];
    if (token.startsWith("**")) {
      parts.push(
        <strong key={key++}>{token.slice(2, -2)}</strong>
      );
    } else if (token.startsWith("*")) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-black/5 px-1 py-0.5 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : [text];
}

export function AiMessageContent({
  content,
  variant,
}: {
  content: string;
  variant: "user" | "assistant";
}) {
  if (variant === "user") {
    return (
      <p className="text-xs leading-relaxed whitespace-pre-wrap">
        {content}
      </p>
    );
  }

  const blocks = parseSimpleMarkdown(content);
  if (!blocks.length) {
    return (
      <p className="text-xs leading-relaxed text-foreground">{content}</p>
    );
  }

  return (
    <div className="text-xs leading-relaxed text-foreground space-y-2">
      {blocks.map((block, i) => {
        if (block.type === "h") {
          const Tag =
            block.level === 1 ? "h3" : block.level === 2 ? "h4" : "h5";
          const size =
            block.level === 1
              ? "text-sm font-semibold"
              : block.level === 2
                ? "text-xs font-semibold"
                : "text-xs font-medium text-foreground";
          return (
            <Tag key={i} className={`${size} mt-1 first:mt-0`}>
              {renderInline(block.text)}
            </Tag>
          );
        }
        if (block.type === "ul") {
          return (
            <ul
              key={i}
              className="list-disc pl-4 space-y-1 marker:text-violet-500"
            >
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="text-muted-foreground">
            {renderInline(block.text)}
          </p>
        );
      })}
    </div>
  );
}