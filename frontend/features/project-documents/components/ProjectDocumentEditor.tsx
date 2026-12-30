import { Textarea } from "@/components/ui/Textarea";
import { MarkdownPreview } from "@/features/mom-assistant/components/MarkdownPreview";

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
      <p className="m-0 text-body-medium text-fg-muted">
        The document will appear here once it is generated.
      </p>
    );
  }

  return (
    <label className="flex flex-col gap-2">
      <span className="text-body-small font-semibold text-fg-muted">
        Markdown (tables and Mermaid diagrams are supported)
      </span>
      <Textarea
        value={markdown}
        onChange={(event) => onChange(event.target.value)}
        disabled={!isEditable}
        spellCheck
        placeholder="The document will appear here once it is generated."
        className="min-h-[32rem] font-mono text-body-small"
      />
    </label>
  );
}
