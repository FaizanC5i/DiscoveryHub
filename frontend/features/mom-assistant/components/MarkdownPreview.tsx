import { Fragment, type ReactNode } from "react";
import { MermaidDiagram } from "@/components/markdown/MermaidDiagram";
import { cn } from "@/lib/cn";

/** One item of a list, with the items nested under it. */
interface ListNode {
  text: string;
  ordered: boolean;
  children: ListNode[];
}

type Block =
  | { kind: "heading"; level: number; text: string }
  | { kind: "para"; lines: string[] }
  | { kind: "list"; nodes: ListNode[] }
  | { kind: "table"; headers: string[]; rows: string[][] }
  | { kind: "code"; language: string; text: string }
  | { kind: "rule" };

const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^(\s*)[-*+]\s+(.*)$/;
const NUMBERED = /^(\s*)\d+[.)]\s+(.*)$/;
const RULE = /^([-*_])(\s*\1){2,}$/;
const FENCE = /^```\s*([\w+.-]*)\s*$/;
const TABLE_DIVIDER = /^:?-{2,}:?$/;

interface FlatItem {
  text: string;
  ordered: boolean;
  depth: number;
}

/** Two spaces of indent make one level of nesting. Deeper levels are capped so text stays readable. */
function depthOf(indent: string): number {
  return Math.min(Math.floor(indent.length / 2), 3);
}

/** Turns the flat list of items into a tree, so a nested item sits under the item above it. */
function toTree(items: FlatItem[]): ListNode[] {
  const root: ListNode[] = [];
  const stack: { depth: number; children: ListNode[] }[] = [{ depth: -1, children: root }];
  for (const item of items) {
    while (stack.length > 1 && stack[stack.length - 1].depth >= item.depth) stack.pop();
    const node: ListNode = { text: item.text, ordered: item.ordered, children: [] };
    stack[stack.length - 1].children.push(node);
    stack.push({ depth: item.depth, children: node.children });
  }
  return root;
}

function splitRow(line: string): string[] {
  return line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
}

function parse(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const fence = FENCE.exec(trimmed);
    if (fence) {
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        body.push(lines[index]);
        index += 1;
      }
      index += 1; // the closing fence, or the end of the text if it is missing
      blocks.push({ kind: "code", language: fence[1], text: body.join("\n") });
      continue;
    }

    if (RULE.test(trimmed)) {
      blocks.push({ kind: "rule" });
      index += 1;
      continue;
    }

    if (trimmed.startsWith("|")) {
      const rows: string[][] = [];
      while (index < lines.length && lines[index].trim().startsWith("|")) {
        const cells = splitRow(lines[index]);
        if (!cells.every((cell) => TABLE_DIVIDER.test(cell))) rows.push(cells);
        index += 1;
      }
      if (rows.length > 0) blocks.push({ kind: "table", headers: rows[0], rows: rows.slice(1) });
      continue;
    }

    const heading = HEADING.exec(trimmed);
    if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2] });
      index += 1;
      continue;
    }

    if (BULLET.test(line) || NUMBERED.test(line)) {
      const items: FlatItem[] = [];
      while (index < lines.length) {
        const bullet = BULLET.exec(lines[index]);
        const numbered = bullet ? null : NUMBERED.exec(lines[index]);
        const match = bullet ?? numbered;
        if (!match) break;
        items.push({ text: match[2].trim(), ordered: numbered !== null, depth: depthOf(match[1]) });
        index += 1;
      }
      blocks.push({ kind: "list", nodes: toTree(items) });
      continue;
    }

    // A paragraph runs until a blank line or the start of another block. Its lines keep their breaks.
    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index];
      const text = current.trim();
      if (
        !text ||
        FENCE.test(text) ||
        RULE.test(text) ||
        text.startsWith("|") ||
        HEADING.test(text) ||
        BULLET.test(current) ||
        NUMBERED.test(current)
      ) {
        break;
      }
      paragraph.push(text);
      index += 1;
    }
    blocks.push({ kind: "para", lines: paragraph });
  }
  return blocks;
}

// Odd parts of the split are the matches: **bold**, `code`, *italic*, _italic_.
const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|(?<![\w*])\*[^*\s][^*\n]*\*(?![\w*])|(?<!\w)_[^_\s][^_\n]*_(?!\w))/;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (index % 2 === 0) return <span key={index}>{part}</span>;
    if (part.startsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`")) {
      return (
        <code key={index} className="rounded-control bg-surface-muted px-1 font-mono text-body-small text-fg">
          {part.slice(1, -1)}
        </code>
      );
    }
    return (
      <em key={index} className="italic">
        {part.slice(1, -1)}
      </em>
    );
  });
}

const headingClass = (level: number) => {
  if (level <= 1) return "text-title-large font-semibold text-fg";
  if (level === 2) return "text-title-small font-semibold text-fg pt-2";
  return "text-body-large font-semibold text-fg pt-1";
};

function ListView({ nodes }: { nodes: ListNode[] }) {
  const ordered = nodes[0]?.ordered ?? false;
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={cn("flex flex-col gap-1.5 pl-6 text-body-medium text-fg", ordered ? "list-decimal" : "list-disc")}>
      {nodes.map((node, index) => (
        <li key={index}>
          {inline(node.text)}
          {node.children.length > 0 ? <ListView nodes={node.children} /> : null}
        </li>
      ))}
    </Tag>
  );
}

function TableView({ headers, rows }: { headers: string[]; rows: string[][] }) {
  // Every cell is kept: a row longer than the header adds columns rather than losing data.
  const columnCount = Math.max(headers.length, ...rows.map((row) => row.length));
  const headerCells = Array.from({ length: columnCount }, (_, cell) => headers[cell] ?? "");
  return (
    <div className="overflow-x-auto rounded-control border border-border-subtle">
      <table className="w-full min-w-[28rem] border-collapse text-body-small">
        <thead>
          <tr className="bg-surface-muted">
            {headerCells.map((header, cell) => (
              <th key={cell} className="border-b border-border-subtle px-3 py-2 text-left align-top font-semibold text-fg">
                {inline(header)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-border-subtle">
              {Array.from({ length: columnCount }, (_, cell) => (
                <td key={cell} className="px-3 py-2 align-top break-words text-fg">
                  {inline(row[cell] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderBlock(block: Block) {
  if (block.kind === "heading") {
    const Tag = block.level <= 1 ? "h2" : block.level === 2 ? "h3" : "h4";
    return <Tag className={headingClass(block.level)}>{inline(block.text)}</Tag>;
  }
  if (block.kind === "para") {
    return (
      <p className="max-w-prose text-body-medium leading-relaxed text-fg">
        {block.lines.map((line, index) => (
          <Fragment key={index}>
            {index > 0 ? <br /> : null}
            {inline(line)}
          </Fragment>
        ))}
      </p>
    );
  }
  if (block.kind === "list") return <ListView nodes={block.nodes} />;
  if (block.kind === "table") return <TableView headers={block.headers} rows={block.rows} />;
  if (block.kind === "code") {
    if (block.language.toLowerCase() === "mermaid") return <MermaidDiagram code={block.text} />;
    return (
      <div className="overflow-hidden rounded-control border border-border-subtle bg-surface-muted">
        {block.language ? (
          <div className="border-b border-border-subtle px-4 py-1.5 text-caption text-fg-muted">{block.language}</div>
        ) : null}
        <pre className="overflow-x-auto p-4 text-body-small text-fg">
          <code className="font-mono">{block.text}</code>
        </pre>
      </div>
    );
  }
  return <hr className="border-border-subtle" />;
}

/**
 * Renders Markdown as document components: headings, paragraphs, nested lists, tables, code
 * blocks, emphasis and dividers. Shared by the MOM assistant and the artifact drafts.
 */
export function MarkdownPreview({ markdown }: { markdown: string }) {
  const blocks = parse(markdown);

  return (
    <article className="flex flex-col gap-4 rounded-card border border-border-subtle bg-page p-6 text-body-medium text-fg lg:p-8">
      {blocks.map((block, index) => {
        // A divider before each new top-level heading separates the subsections.
        const isSubsectionStart = index > 0 && block.kind === "heading" && block.level <= 2;
        return (
          <Fragment key={index}>
            {isSubsectionStart ? <hr className="border-border-subtle" /> : null}
            {renderBlock(block)}
          </Fragment>
        );
      })}
    </article>
  );
}
