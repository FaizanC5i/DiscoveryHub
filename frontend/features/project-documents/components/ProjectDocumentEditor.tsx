import { MarkdownPreview } from "@/features/mom-assistant/components/MarkdownPreview";

const fieldClass =
  "w-full min-h-[32rem] resize-y rounded-(--radius-md) border border-(--color-border-default-primary) bg-(--color-bg-default-primary) p-(--space-3) " +
  "font-mono text-(length:--font-size-body-small) leading-(--line-height-body-small) " +
  "focus-visible:outline-none focus-visible:border-(--color-border-brand-strong) disabled:opacity-60";

interface ProjectDocumentEditorProps {
  /** The text in the editor (saved or not). */
  markdown: string;
  isPreviewing: boolean;
  isEditable: boolean;
  onChange: (text: string) => void;
}

/** The rendered document (tables, Mermaid diagrams) or the Markdown text. Both show the same, latest text. */
export function ProjectDocumentEditor({ markdown, isPreviewing, isEditable, onChange }: ProjectDocumentEditorProps) {
  if (isPreviewing) {
    return markdown.trim() ? (
      <MarkdownPreview markdown={markdown} />
    ) : (
      <p className="m-0 text-(length:--font-size-body-medium) text-(--color-text-default-subtle)">
        The document will appear here once it is generated.
      </p>
    );
  }

  return (
    <label className="flex flex-col gap-(--space-2)">
      <span className="text-(length:--font-size-body-small) font-semibold text-(--color-text-default-subtle)">
        Markdown (tables and Mermaid diagrams are supported)
      </span>
      <textarea
        value={markdown}
        onChange={(event) => onChange(event.target.value)}
        disabled={!isEditable}
        spellCheck
        placeholder="The document will appear here once it is generated."
        className={fieldClass}
      />
    </label>
  );
}
