"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, FolderIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ROUTES } from "@/lib/constants";
import type { Project } from "@/types/project";
import { formatUpdatedAt } from "../utils/formatDate";

interface ProjectCardProps {
  project: Project;
}

/** Roughly three lines at the card's width. Longer text is cut at a word boundary. */
const PREVIEW_CHARS = 150;

/** Cuts text at the last whole word before `limit`, then adds an ellipsis. Never cuts inside a word. */
function cutAtWord(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const head = text.slice(0, limit);
  const lastSpace = head.lastIndexOf(" ");
  const end = lastSpace > limit * 0.6 ? lastSpace : limit;
  return `${head.slice(0, end).trimEnd()}…`;
}

/**
 * One project in the recent list. Every card has the same height. A long description is cut at a
 * word boundary, and "Read more" opens a modal with the full text and the workspace link.
 */
export function ProjectCard({ project }: ProjectCardProps) {
  const description = project.description?.trim() || "No description yet";
  const isClipped = description.length > PREVIEW_CHARS;
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  return (
    <>
      <Card className="liftable flex h-full flex-col gap-5 p-5 sm:p-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-surface-brand-subtle text-fg-brand">
          <FolderIcon className="size-5" />
        </span>

        <div className="flex flex-col gap-1">
          <h3 className="truncate text-title-small font-semibold text-fg">{project.name}</h3>
          <p className="min-h-[4.5rem] text-body-medium text-fg-muted">
            {cutAtWord(description, PREVIEW_CHARS)}
          </p>
          <div className="flex h-6 items-center">
            {isClipped ? (
              <Button
                variant="link"
                className="text-body-small text-fg-brand"
                onClick={() => setIsPreviewOpen(true)}
              >
                Read more
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <time dateTime={project.updated_at} className="text-caption text-fg-muted">
            Updated {formatUpdatedAt(project.updated_at)}
          </time>
          <Link
            href={ROUTES.projectDetail(project.id)}
            className="inline-flex items-center gap-1.5 text-body-medium font-semibold text-fg-brand hover:text-fg-brand-strong"
          >
            Open workspace
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </Card>

      <Modal open={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} title={project.name}>
        <div className="flex flex-col gap-5">
          <p className="whitespace-pre-line text-body-large text-fg-muted">{description}</p>
          <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
            <time dateTime={project.updated_at} className="text-caption text-fg-muted">
              Updated {formatUpdatedAt(project.updated_at)}
            </time>
            <Link
              href={ROUTES.projectDetail(project.id)}
              className="inline-flex items-center gap-1.5 text-body-medium font-semibold text-fg-brand hover:text-fg-brand-strong"
            >
              Open workspace
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </div>
      </Modal>
    </>
  );
}
