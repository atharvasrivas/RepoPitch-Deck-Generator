/** Removes markdown fences and surrounding junk from model-provided Mermaid. */
export function cleanMermaid(code: unknown): string | null {
  if (typeof code !== "string") return null;
  const cleaned = code
    .replace(/^\s*```(?:mermaid)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
  if (
    !/^(flowchart|graph|sequenceDiagram|stateDiagram|classDiagram|erDiagram)\b/.test(
      cleaned,
    )
  ) {
    return null;
  }
  // Sequence diagrams show quote marks literally, so drop them from aliases.
  if (cleaned.startsWith("sequenceDiagram")) {
    return cleaned.replace(
      /^(\s*(?:participant|actor)\s+\S+\s+as\s+)"([^"]*)"/gm,
      "$1$2",
    );
  }
  return cleaned;
}

export function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function cleanBullets(value: unknown, maxItems = 6): string[] {
  return Array.isArray(value)
    ? value
        .filter((b): b is string => typeof b === "string" && b.trim() !== "")
        .map((b) => b.trim().slice(0, 140))
        .slice(0, maxItems)
    : [];
}
