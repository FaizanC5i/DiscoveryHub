import { Input } from "@/components/ui/Input";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select } from "@/components/ui/Select";
import type { SourceTypeFilter } from "../utils/sourceFilters";

interface ContextFiltersProps {
  query: string;
  onQueryChange: (query: string) => void;
  typeFilter: SourceTypeFilter;
  onTypeFilterChange: (filter: SourceTypeFilter) => void;
}

const TYPE_OPTIONS: { value: SourceTypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "files", label: "Files" },
  { value: "notes", label: "Notes" },
];

/** Search is live. The two dropdowns are placeholders until pillars and creators exist. */
export function ContextFilters({ query, onQueryChange, typeFilter, onTypeFilterChange }: ContextFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <PlaceholderSelect label="All pillars" />
        <PlaceholderSelect label="Created by" />
      </div>
      <SegmentedControl
        label="Filter by source type"
        options={TYPE_OPTIONS}
        value={typeFilter}
        onChange={onTypeFilterChange}
        className="w-full justify-between"
      />
      <Input
        type="search"
        name="search"
        aria-label="Search sources"
        placeholder="Search sources and notes"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
    </div>
  );
}

function PlaceholderSelect({ label }: { label: string }) {
  return (
    <Select disabled aria-label={label} title="Yet to be done" className="h-9 text-body-small">
      <option>{label}</option>
    </Select>
  );
}
