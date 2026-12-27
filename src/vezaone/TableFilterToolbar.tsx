import * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export interface FilterSelectOption {
  value: string
  label: string
}

export interface FilterSelectProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: FilterSelectOption[]
  allLabel?: string
  className?: string
}

export function FilterSelect({
  label,
  value,
  onValueChange,
  options,
  allLabel = "All",
  className,
}: FilterSelectProps) {
  const isActive = value !== "all"
  const activeOptionLabel = isActive
    ? (options.find((opt) => opt.value === value)?.label ?? value)
    : allLabel

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        aria-label={`${label}: ${activeOptionLabel}`}
        className={cn(
          "h-9 data-[size=default]:h-9 w-auto min-w-fit gap-1.5 rounded-[var(--radius-field)] border px-3 text-xs leading-normal shadow-none whitespace-nowrap transition-colors cursor-pointer",
          isActive
            ? "border-blue-200 bg-blue-50/70 text-blue-700 hover:border-blue-300 [&_svg]:text-blue-600"
            : "border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:border-[#b5cde8]",
          className
        )}
      >
        <span className="inline-flex items-center gap-1 leading-normal whitespace-nowrap">
          <span
            className={cn(
              "font-normal",
              isActive ? "text-blue-600/80" : "text-slate-500"
            )}
          >
            {label}:
          </span>
          <span
            className={cn(
              "font-medium",
              isActive ? "text-blue-700" : "text-slate-800"
            )}
          >
            <SelectValue>{activeOptionLabel}</SelectValue>
          </span>
        </span>
      </SelectTrigger>
      <SelectContent position="popper" align="start" sideOffset={4}>
        <SelectItem value="all" className="text-xs">
          {allLabel}
        </SelectItem>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value} className="text-xs">
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export interface ResultCountSummaryProps {
  shownCount: number
  totalCount: number
  className?: string
}

export function ResultCountSummary({
  shownCount,
  totalCount,
  className,
}: ResultCountSummaryProps) {
  return (
    <span
      className={cn(
        "text-xs leading-none font-normal text-slate-500 tabular-nums whitespace-nowrap",
        className
      )}
    >
      Showing{" "}
      <span className="font-semibold text-foreground">{shownCount}</span> of{" "}
      <span className="font-semibold text-foreground">{totalCount}</span>
    </span>
  )
}

export interface TableFilterToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  filters?: React.ReactNode
  shownCount: number
  totalCount: number
  hasActiveFilters: boolean
  onReset?: () => void
  rightExtras?: React.ReactNode
  className?: string
}

export function TableFilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search records...",
  filters,
  shownCount,
  totalCount,
  hasActiveFilters,
  onReset,
  rightExtras,
  className,
}: TableFilterToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 border-b border-slate-200/80 bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between",
        className
      )}
    >
      {/* Left side: Search input + wrapping filter dropdowns */}
      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
        <div className="relative w-full sm:w-[340px] lg:w-[360px] shrink-0">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className={cn(
              "h-9 w-full rounded-[var(--radius-field)] border-[var(--border-field)] bg-white pl-8 text-xs md:text-xs shadow-none",
              search.length > 0 ? "pr-7" : "pr-3"
            )}
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex size-5 items-center justify-center rounded-[var(--radius-small)] text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>

        {filters}
      </div>

      {/* Right side: optional bulk actions + tabular count + contextual Reset filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end shrink-0">
        {rightExtras}

        <div className="flex items-center gap-3">
          <ResultCountSummary shownCount={shownCount} totalCount={totalCount} />

          {hasActiveFilters && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center text-xs leading-none font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
