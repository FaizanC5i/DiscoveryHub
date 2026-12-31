import { Badge } from "@/components/ui/Badge";
import type { DraftSection } from "../types/artifact-studio.types";
import { SECTION_STATUS, sectionNumber } from "../utils/section-status";

interface DraftSectionNavProps {
  sections: DraftSection[];
  activeId: string;
  onSelect: (id: string) => void;
}

/** Left column: list of sections with their status. */
export function DraftSectionNav({ sections, activeId, onSelect }: DraftSectionNavProps) {
  return (
    <nav aria-label="Document sections" className="border-b border-border-disabled bg-surface p-3 lg:border-b-0 lg:border-r">
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {sections.map((section) => {
          const isActive = section.id === activeId;
          const status = SECTION_STATUS[section.status];
          return (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => onSelect(section.id)}
                aria-current={isActive ? "true" : undefined}
                className={`flex w-full cursor-pointer flex-col items-start gap-1 rounded-control border-0 border-l-4 px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isActive
                    ? "border-border-brand bg-surface-brand-subtle"
                    : "border-transparent bg-transparent hover:bg-page"
                }`}
              >
                <span
                  className={`text-body-small font-semibold ${
                    isActive ? "text-fg-brand" : "text-fg"
                  }`}
                >
                  {sectionNumber(section.number)} {section.title}
                </span>
                <Badge tone={status.tone}>{status.label}</Badge>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
