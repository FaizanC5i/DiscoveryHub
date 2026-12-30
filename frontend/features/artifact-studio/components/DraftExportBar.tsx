"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import type { ExportFormat, ExportOptions } from "../types/artifact-studio.types";

interface DraftExportBarProps {
  isClientReady: boolean;
  onExport: (options: ExportOptions) => Promise<void>;
}

/** Bottom bar: format, export options, and the Export button. */
export function DraftExportBar({ isClientReady, onExport }: DraftExportBarProps) {
  const [format, setFormat] = useState<ExportFormat>("md");
  const [includeSourceReferences, setIncludeSourceReferences] = useState(true);
  const [includeOpenQuestions, setIncludeOpenQuestions] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setIsExporting(true);
    setError(null);
    try {
      await onExport({ format, includeSourceReferences, includeOpenQuestions });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setIsExporting(false);
    }
  }

  const checkboxLabel =
    "flex cursor-pointer items-center gap-2 text-body-medium";

  return (
    <div className="sticky bottom-0 z-10 border-t border-border-disabled bg-surface px-4 py-4 lg:px-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5">
          <label className="flex items-center gap-3 text-body-medium text-fg-muted">
            Format
            <Select
              value={format}
              onChange={(e) => setFormat(e.target.value as ExportFormat)}
              aria-label="Export format"
              className="h-9 w-auto text-body-small"
            >
              <option value="md">Markdown (.md)</option>
              <option value="docx">Word (.docx)</option>
              <option value="pdf">PDF (.pdf)</option>
            </Select>
          </label>
          <label className={checkboxLabel}>
            <input
              type="checkbox"
              checked={includeSourceReferences}
              onChange={(e) => setIncludeSourceReferences(e.target.checked)}
              className="size-4 accent-accent"
            />
            Include source references
          </label>
          <label className={checkboxLabel}>
            <input
              type="checkbox"
              checked={includeOpenQuestions}
              onChange={(e) => setIncludeOpenQuestions(e.target.checked)}
              className="size-4 accent-accent"
            />
            Include open questions
          </label>
        </div>

        <Button
          onClick={() => void handleExport()}
          disabled={isExporting}
          loading={isExporting}
        >
          {isExporting ? "Exporting…" : isClientReady ? "Export draft" : "Export incomplete draft"}
          <span aria-hidden="true">↓</span>
        </Button>
      </div>
      {error && (
        <Alert className="mt-2">{error}</Alert>
      )}
    </div>
  );
}