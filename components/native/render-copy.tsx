import type { ReactNode } from "react";

/** Shared renderer for frozen copy: [label](href) becomes a link, **bold** becomes strong. */
export function renderCopy(value: string | null | undefined): ReactNode {
  if (!value) return null;
  const nodes: ReactNode[] = [];
  // One level of nesting is allowed so a link inside literal square brackets
  // (an editorial note in quoted source text) still becomes an anchor.
  const pattern = /\[((?:[^\[\]]|\[[^\]]*\])+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(value)) !== null) {
    if (match.index > cursor) nodes.push(value.slice(cursor, match.index));
    if (match[1] !== undefined) {
      const href = match[2];
      const external = /^https?:\/\//i.test(href);
      nodes.push(
        <a key={key++} href={href} {...(external ? { rel: "noopener noreferrer", target: "_blank" } : {})}>
          {match[1]}
        </a>,
      );
    } else {
      nodes.push(<strong key={key++}>{match[3]}</strong>);
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < value.length) nodes.push(value.slice(cursor));
  return nodes.length ? nodes : value;
}
