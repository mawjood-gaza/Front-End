import type { ReactNode } from "react";

const RLM = "\u200F";
const LATIN_TOKEN_REGEX =
  /[A-Za-z0-9]+(?:[._\-+/][A-Za-z0-9]+)*(?:(?:\s+[+\-/]\s+|\s+)[A-Za-z0-9]+(?:[._\-+/][A-Za-z0-9]+)*)*/g;

export function formatMixedSpecTokens(text: string): ReactNode[] {
  const nodes: ReactNode[] = [RLM];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(LATIN_TOKEN_REGEX.source, "g");

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    nodes.push(<bdi key={`bdi-${match.index}`}>{match[0]}</bdi>);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SpecLine({
  text,
  className = "",
  as = "p",
}: {
  text: string;
  className?: string;
  as?: "p" | "span" | "dd" | "div";
}) {
  const content = formatMixedSpecTokens(text);

  if (as === "span") {
    return (
      <span dir="rtl" className={className}>
        {content}
      </span>
    );
  }
  if (as === "dd") {
    return (
      <dd dir="rtl" className={className}>
        {content}
      </dd>
    );
  }
  if (as === "div") {
    return (
      <div dir="rtl" className={className}>
        {content}
      </div>
    );
  }
  return (
    <p dir="rtl" className={className}>
      {content}
    </p>
  );
}
