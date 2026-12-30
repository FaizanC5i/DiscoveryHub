import type { ArtifactCode, ArtifactType } from "../types/artifact-studio.types";

interface ArtifactTypePickerProps {
  types: ArtifactType[];
  selected: ArtifactCode;
  onSelect: (code: ArtifactCode) => void;
}

/** Step 1: radio cards for each artifact type. */
export function ArtifactTypePicker({ types, selected, onSelect }: ArtifactTypePickerProps) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-3 p-0 text-title-small font-semibold">
        1. Select artifact type
      </legend>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {types.map((type) => {
          const isSelected = type.code === selected;
          return (
            <label
              key={type.code}
              className={`flex cursor-pointer items-start gap-3 rounded-card p-4 ${
                isSelected
                  ? "border-2 border-border-brand bg-surface-brand-subtle"
                  : "border border-border-disabled bg-surface hover:border-border-brand-subtle"
              }`}
            >
              <input
                type="radio"
                name="artifact-type"
                value={type.code}
                checked={isSelected}
                onChange={() => onSelect(type.code)}
                className="mt-1 accent-accent"
              />
              <span>
                <span className="block text-body-medium font-semibold">
                  {type.name}
                </span>
                <span className="block text-caption text-fg-muted">
                  {type.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}