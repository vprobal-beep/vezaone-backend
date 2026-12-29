import * as React from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FilterIcon,
  GripVerticalIcon,
  LockIcon,
  PinIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SettingsIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  countAppliedRules,
  createBlankRule,
  createSeededRuleForField,
  formatRuleSummary,
  getDefaultOperatorForField,
  getDefaultValueForOperator,
  getOperatorMeta,
  getOperatorsForField,
  getToolbarCapabilities,
  hasRuleValue,
  isDateRangeValue,
  isNumberRangeValue,
  validateFilterRule,
  type ConfigurableToolbarLevel,
  type DateRangeFilterValue,
  type FilterFieldConfig,
  type FilterOperator,
  type FilterOptionItem,
  type FilterRule,
  type FilterRuleValue,
  type NumberRangeFilterValue,
  type TableColumnDef,
  type TableGroupingOption,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import {
  FilterSelect,
  ResultCountSummary,
} from "@/src/vezaone/TableFilterToolbar"
import { TabCount } from "@/components/ui/tabs"

const BOUNDED_POPOVER_CLASS =
  "flex flex-col min-h-0 overflow-hidden max-h-[min(var(--radix-popover-content-available-height),calc(100dvh-2rem))]"

function useIsNarrowOrShortViewport(): boolean {
  const [compact, setCompact] = React.useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.innerWidth < 768 || window.innerHeight < 520
      : false
  )
  React.useEffect(() => {
    if (typeof window === "undefined") return
    const mq = window.matchMedia("(max-width: 767px), (max-height: 519px)")
    const update = () => setCompact(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  return compact
}

/* ==================== SEARCHABLE MULTI-SELECT ==================== */

interface MultiSelectControlProps {
  options: FilterOptionItem[]
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  triggerLabel?: React.ReactNode
  ariaLabel?: string
  active?: boolean
  compact?: boolean
  className?: string
  emptyLabel?: string
}

function MultiSelectControl({
  options,
  value,
  onChange,
  placeholder = "Select values...",
  triggerLabel,
  ariaLabel,
  active = false,
  compact = false,
  className,
  emptyLabel = "All",
}: MultiSelectControlProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q)
    )
  }, [options, query])

  function toggleValue(val: string) {
    if (value.includes(val)) {
      onChange(value.filter((v) => v !== val))
    } else {
      onChange([...value, val])
    }
  }

  const labelForValue = (val: string) =>
    options.find((o) => o.value === val)?.label ?? val

  const defaultSummary =
    value.length === 0
      ? emptyLabel
      : value.length === 1
        ? labelForValue(value[0])
        : `${labelForValue(value[0])} +${value.length - 1}`

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className={cn(
            "inline-flex h-9 items-center justify-between gap-1.5 rounded-[var(--radius-field)] border px-3 text-xs leading-normal whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/25",
            compact ? "w-auto min-w-fit" : "w-full",
            active || value.length > 0
              ? "border-blue-200 bg-blue-50/70 text-blue-700 hover:border-blue-300"
              : "border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:border-[#b5cde8]",
            className
          )}
        >
          <span className="truncate">
            {triggerLabel ?? (
              <span
                className={
                  value.length === 0
                    ? "text-muted-foreground"
                    : "font-medium text-foreground"
                }
              >
                {value.length === 0 ? placeholder : defaultSummary}
              </span>
            )}
          </span>
          <ChevronDownIcon
            className={cn(
              "size-3.5 shrink-0 opacity-70",
              active || value.length > 0 ? "text-blue-600" : "text-slate-500"
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        collisionPadding={16}
        className={cn("w-64 p-0 gap-0", BOUNDED_POPOVER_CLASS)}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="relative shrink-0 border-b border-[var(--border-subtle)] p-2">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search options..."
            aria-label="Search filter options"
            className="h-8 pl-7 pr-7 text-xs shadow-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear option search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 max-h-56 overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              No matching options
            </p>
          ) : (
            filtered.map((opt) => {
              const checked = value.includes(opt.value)
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  onClick={() => toggleValue(opt.value)}
                  className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs hover:bg-[var(--surface-hover)]/70 transition-colors cursor-pointer"
                >
                  <span
                    className={cn(
                      "inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                      checked
                        ? "border-[var(--blue)] bg-[var(--blue)] text-white"
                        : "border-[var(--border-field)] bg-white"
                    )}
                  >
                    {checked && <CheckIcon className="size-3 stroke-[2.5]" />}
                  </span>
                  <span className="truncate text-[var(--text-primary)]">
                    {opt.label}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-muted/40 px-2.5 py-2">
          <button
            type="button"
            disabled={value.length === 0}
            onClick={() => onChange([])}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Clear
          </button>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {value.length > 0 ? `${value.length} selected` : `${options.length} options`}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2.5 text-xs"
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ==================== PINNED QUICK FILTER CONTROL ==================== */

interface PinnedQuickFilterProps<T> {
  field: FilterFieldConfig<T>
  rows: T[]
  rule: FilterRule | undefined
  onChangeRule: (next: FilterRule | null) => void
  onRemovePin: () => void
}

function PinnedQuickFilter<T>({
  field,
  rows,
  rule,
  onChangeRule,
  onRemovePin,
}: PinnedQuickFilterProps<T>) {
  const [dateOpen, setDateOpen] = React.useState(false)
  const options = React.useMemo(
    () => (field.getOptions ? field.getOptions(rows) : []),
    [field, rows]
  )
  const isActive = rule ? hasRuleValue(rule, field) : false

  const removePinButton = (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onRemovePin()
      }}
      aria-label={`Remove pinned filter ${field.label}`}
      title={`Remove ${field.label} from toolbar`}
      className={cn(
        "inline-flex h-full w-7 shrink-0 items-center justify-center rounded-r-[calc(var(--radius-field)-1px)] border-l transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/25",
        isActive
          ? "border-blue-200/80 text-blue-600/80 hover:bg-blue-100/80 hover:text-blue-900"
          : "border-[var(--border-subtle)] text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      )}
    >
      <XIcon className="size-3.5" />
    </button>
  )

  const wrapperClass = cn(
    "inline-flex h-9 items-center rounded-[var(--radius-field)] border transition-colors",
    isActive
      ? "border-blue-200 bg-blue-50/70 text-blue-700 hover:border-blue-300"
      : "border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:border-[#b5cde8]"
  )

  if (field.type === "select" || field.type === "multiselect") {
    const selectedValues: string[] = (() => {
      if (!rule) return []
      if (Array.isArray(rule.value)) return rule.value
      if (typeof rule.value === "string" && rule.value.trim()) {
        return [rule.value]
      }
      return []
    })()

    const format = (v: string) =>
      field.formatValue
        ? field.formatValue(v)
        : (options.find((o) => o.value === v)?.label ?? v)

    const summaryText =
      selectedValues.length === 0
        ? "All"
        : selectedValues.length === 1
          ? format(selectedValues[0])
          : `${format(selectedValues[0])} +${selectedValues.length - 1}`

    return (
      <div className={wrapperClass}>
        <MultiSelectControl
          compact
          active={isActive}
          options={options}
          value={selectedValues}
          ariaLabel={`${field.label}: ${summaryText}`}
          className="h-full border-0 rounded-none rounded-l-[calc(var(--radius-field)-1px)] bg-transparent hover:bg-transparent pl-3 pr-2"
          triggerLabel={
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className={cn(
                  "font-normal",
                  isActive ? "text-blue-600/80" : "text-slate-500"
                )}
              >
                {field.label}:
              </span>
              <span
                className={cn(
                  "font-medium",
                  isActive ? "text-blue-700" : "text-slate-800"
                )}
              >
                {summaryText}
              </span>
            </span>
          }
          onChange={(nextVals) => {
            if (nextVals.length === 0) {
              onChangeRule(null)
              return
            }
            const operator: FilterOperator =
              rule &&
              (rule.operator === "is_none_of" ||
                rule.operator === "is_any_of")
                ? rule.operator
                : "is_any_of"
            onChangeRule({
              id: rule?.id ?? `pin-${field.key}`,
              fieldKey: field.key,
              operator,
              value: nextVals,
            })
          }}
        />
        {removePinButton}
      </div>
    )
  }

  if (field.type === "boolean") {
    const current = !rule
      ? "all"
      : rule.operator === "is_true"
        ? "yes"
        : "no"
    return (
      <div className={wrapperClass}>
        <Select
          value={current}
          onValueChange={(v) => {
            if (v === "all") {
              onChangeRule(null)
            } else {
              onChangeRule({
                id: rule?.id ?? `pin-${field.key}`,
                fieldKey: field.key,
                operator: v === "yes" ? "is_true" : "is_false",
                value: "",
              })
            }
          }}
        >
          <SelectTrigger
            aria-label={`${field.label}: ${current === "all" ? "All" : current === "yes" ? "Yes" : "No"}`}
            className={cn(
              "h-full data-[size=default]:h-full w-auto min-w-fit gap-1.5 border-0 rounded-none rounded-l-[calc(var(--radius-field)-1px)] bg-transparent pl-3 pr-2 text-xs shadow-none whitespace-nowrap transition-colors cursor-pointer focus-visible:ring-0 focus-visible:border-transparent",
              isActive
                ? "text-blue-700 [&_svg]:text-blue-600"
                : "text-[var(--text-primary)]"
            )}
          >
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className={cn(
                  "font-normal",
                  isActive ? "text-blue-600/80" : "text-slate-500"
                )}
              >
                {field.label}:
              </span>
              <span
                className={cn(
                  "font-medium",
                  isActive ? "text-blue-700" : "text-slate-800"
                )}
              >
                <SelectValue />
              </span>
            </span>
          </SelectTrigger>
          <SelectContent position="popper" align="start" sideOffset={4}>
            <SelectItem value="all" className="text-xs">
              All
            </SelectItem>
            <SelectItem value="yes" className="text-xs">
              Yes
            </SelectItem>
            <SelectItem value="no" className="text-xs">
              No
            </SelectItem>
          </SelectContent>
        </Select>
        {removePinButton}
      </div>
    )
  }

  if (field.type === "date") {
    const summary = rule && isActive ? formatRuleSummary(rule, field) : `${field.label}: Any`
    const op = rule?.operator ?? "last_30_days"
    const opMeta = getOperatorMeta(field, op)
    return (
      <div className={wrapperClass}>
        <Popover open={dateOpen} onOpenChange={setDateOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={summary}
              className="inline-flex h-full items-center gap-1.5 rounded-l-[calc(var(--radius-field)-1px)] bg-transparent pl-3 pr-2 text-xs whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/25"
            >
              {isActive ? (
                <span className="font-medium">{summary}</span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <span className="text-slate-500">{field.label}:</span>
                  <span className="font-medium text-slate-800">Any</span>
                </span>
              )}
              <ChevronDownIcon className="size-3.5 opacity-70" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={4}
            collisionPadding={16}
            className={cn("w-72 p-0 gap-0", BOUNDED_POPOVER_CLASS)}
          >
            <div className="shrink-0 flex items-center justify-between px-3 pt-3 pb-2 border-b border-[var(--border-subtle)]">
              <span className="text-xs font-semibold text-foreground">
                {field.label}
              </span>
              {isActive && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeRule(null)
                    setDateOpen(false)
                  }}
                  className="text-xs text-blue-600 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2.5">
              <Select
                value={op}
                onValueChange={(nextOp) => {
                  const casted = nextOp as FilterOperator
                  const val = getDefaultValueForOperator(field, casted)
                  onChangeRule({
                    id: rule?.id ?? `pin-${field.key}`,
                    fieldKey: field.key,
                    operator: casted,
                    value: val,
                  })
                }}
              >
                <SelectTrigger className="h-8 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {getOperatorsForField(field).map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {opMeta?.valueMode === "date" && (
                <Input
                  type="date"
                  value={typeof rule?.value === "string" ? rule.value : ""}
                  onChange={(e) =>
                    onChangeRule({
                      id: rule?.id ?? `pin-${field.key}`,
                      fieldKey: field.key,
                      operator: op,
                      value: e.target.value,
                    })
                  }
                  className="h-8 text-xs"
                />
              )}

              {opMeta?.valueMode === "date_range" && (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    aria-label="Start date"
                    value={
                      rule && isDateRangeValue(rule.value) ? rule.value.from : ""
                    }
                    onChange={(e) => {
                      const prev: DateRangeFilterValue =
                        rule && isDateRangeValue(rule.value)
                          ? rule.value
                          : { from: "", to: "" }
                      onChangeRule({
                        id: rule?.id ?? `pin-${field.key}`,
                        fieldKey: field.key,
                        operator: op,
                        value: { ...prev, from: e.target.value },
                      })
                    }}
                    className="h-8 text-xs"
                  />
                  <Input
                    type="date"
                    aria-label="End date"
                    value={
                      rule && isDateRangeValue(rule.value) ? rule.value.to : ""
                    }
                    onChange={(e) => {
                      const prev: DateRangeFilterValue =
                        rule && isDateRangeValue(rule.value)
                          ? rule.value
                          : { from: "", to: "" }
                      onChangeRule({
                        id: rule?.id ?? `pin-${field.key}`,
                        fieldKey: field.key,
                        operator: op,
                        value: { ...prev, to: e.target.value },
                      })
                    }}
                    className="h-8 text-xs"
                  />
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>
        {removePinButton}
      </div>
    )
  }

  // text or number pinned field
  const isNumber = field.type === "number"
  const textVal = typeof rule?.value === "string" ? rule.value : ""
  return (
    <div className={wrapperClass}>
      <div className="relative flex h-full items-center">
        <Input
          type={isNumber ? "number" : "text"}
          value={textVal}
          onChange={(e) => {
            const val = e.target.value
            if (!val) {
              onChangeRule(null)
              return
            }
            onChangeRule({
              id: rule?.id ?? `pin-${field.key}`,
              fieldKey: field.key,
              operator:
                rule?.operator ??
                field.pinnedOperator ??
                (isNumber ? "gte" : "contains"),
              value: val,
            })
          }}
          placeholder={`${field.label}${isNumber ? " (≥)" : "..."}`}
          aria-label={`Filter by ${field.label}`}
          className={cn(
            "h-full w-32 border-0 rounded-none rounded-l-[calc(var(--radius-field)-1px)] bg-transparent text-xs md:text-xs shadow-none focus-visible:ring-0",
            textVal ? "pl-2.5 pr-6" : "px-2.5",
            isActive && "text-blue-700"
          )}
        />
        {textVal && (
          <button
            type="button"
            onClick={() => onChangeRule(null)}
            aria-label={`Clear ${field.label}`}
            className="absolute right-1 inline-flex size-5 items-center justify-center rounded text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <XIcon className="size-3" />
          </button>
        )}
      </div>
      {removePinButton}
    </div>
  )
}

/* ==================== SHARED GROUPING CHROME ==================== */

export interface ConfigurableGroupStripProps {
  groupLabel: string
  groupCount: number
  allCollapsed: boolean
  onToggleAll: () => void
  onClearGrouping: () => void
}

export function ConfigurableGroupStrip({
  groupLabel,
  groupCount,
  allCollapsed,
  onToggleAll,
  onClearGrouping,
}: ConfigurableGroupStripProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[var(--surface-tint)]/55 px-4 py-2 text-xs">
      <div className="flex items-center gap-2 text-[var(--text-secondary)]">
        <span>
          Grouped by{" "}
          <span className="font-semibold text-[var(--text-primary)]">
            {groupLabel}
          </span>
        </span>
        <TabCount count={groupCount} />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleAll}
          className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 cursor-pointer"
        >
          {allCollapsed ? "Expand all" : "Collapse all"}
        </button>
        <button
          type="button"
          onClick={onClearGrouping}
          className="font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          Clear grouping
        </button>
      </div>
    </div>
  )
}

export interface ConfigurableGroupHeaderProps {
  label: string
  count: number
  collapsed: boolean
  onToggle: () => void
  className?: string
}

export function ConfigurableGroupHeader({
  label,
  count,
  collapsed,
  onToggle,
  className,
}: ConfigurableGroupHeaderProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!collapsed}
      className={cn(
        "flex w-full items-center gap-2 bg-[var(--surface-tint)]/65 px-4 py-2.5 text-left hover:bg-[var(--surface-hover)]/65 transition-colors cursor-pointer",
        className
      )}
    >
      {collapsed ? (
        <ChevronRightIcon className="size-3.5 text-muted-foreground shrink-0" />
      ) : (
        <ChevronDownIcon className="size-3.5 text-muted-foreground shrink-0" />
      )}
      <span className="text-xs font-semibold text-foreground">{label}</span>
      <TabCount count={count} />
    </button>
  )
}

/* ==================== MAIN CONFIGURABLE TOOLBAR ==================== */

export interface ConfigurableTableToolbarProps<T> {
  fields: FilterFieldConfig<T>[]
  allRows: T[]
  appliedRules: FilterRule[]
  onApplyRules: (rules: FilterRule[], nextPinnedFields: string[]) => void
  onUpdatePinnedRule: (fieldKey: string, rule: FilterRule | null) => void
  onRemoveRule: (ruleId: string) => void
  onClearFilters: () => void
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  shownCount: number
  totalCount: number
  entitySingular?: string
  entityPlural?: string
  preferences: TablePreferencesState
  defaultPreferences: TablePreferencesState
  columns: TableColumnDef<T>[]
  groupingOptions: TableGroupingOption<T>[]
  onSavePreferences: (next: TablePreferencesState) => void
  rightExtras?: React.ReactNode
  level?: ConfigurableToolbarLevel
  simpleFilterKeys?: string[]
}

export function ConfigurableTableToolbar<T>({
  fields,
  allRows,
  appliedRules,
  onApplyRules,
  onUpdatePinnedRule,
  onRemoveRule,
  onClearFilters,
  search,
  onSearchChange,
  searchPlaceholder = "Search records...",
  shownCount,
  totalCount,
  entitySingular = "product",
  entityPlural = "products",
  preferences,
  defaultPreferences,
  columns,
  groupingOptions,
  onSavePreferences,
  rightExtras,
  level = "advanced",
  simpleFilterKeys,
}: ConfigurableTableToolbarProps<T>) {
  const isCompactViewport = useIsNarrowOrShortViewport()
  const capabilities = React.useMemo(
    () => getToolbarCapabilities(level),
    [level]
  )
  const fieldMap = React.useMemo(
    () => new Map(fields.map((f) => [f.key, f])),
    [fields]
  )

  const simpleQuickFields = React.useMemo(
    () =>
      capabilities.level === "simple"
        ? (simpleFilterKeys ?? [])
            .map((k) => fieldMap.get(k))
            .filter((f): f is FilterFieldConfig<T> => Boolean(f))
        : [],
    [capabilities.level, simpleFilterKeys, fieldMap]
  )

  // Filters builder draft state
  const [filtersOpen, setFiltersOpen] = React.useState(false)
  const [draftRules, setDraftRules] = React.useState<FilterRule[]>([])
  const [draftPinned, setDraftPinned] = React.useState<string[]>([])
  const [rowErrors, setRowErrors] = React.useState<Record<string, string>>({})

  // Table settings draft state
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [draftPrefs, setDraftPrefs] =
    React.useState<TablePreferencesState>(preferences)
  const [groupingSectionOpen, setGroupingSectionOpen] = React.useState(true)
  const [columnsSectionOpen, setColumnsSectionOpen] = React.useState(true)
  const [dragColKey, setDragColKey] = React.useState<string | null>(null)
  const [dropColKey, setDropColKey] = React.useState<string | null>(null)

  const visibleAppliedRules = React.useMemo(() => {
    if (capabilities.enableAdvancedFilters) {
      return appliedRules
    }
    const allowedKeys = new Set(simpleQuickFields.map((f) => f.key))
    return appliedRules.filter((r) => allowedKeys.has(r.fieldKey))
  }, [capabilities.enableAdvancedFilters, appliedRules, simpleQuickFields])

  const appliedCount = React.useMemo(
    () => countAppliedRules(visibleAppliedRules, fields),
    [visibleAppliedRules, fields]
  )

  const pinnedFields = React.useMemo(
    () =>
      capabilities.enablePins
        ? preferences.pinnedFields
            .map((k) => fieldMap.get(k))
            .filter((f): f is FilterFieldConfig<T> => Boolean(f))
        : [],
    [capabilities.enablePins, preferences.pinnedFields, fieldMap]
  )

  const unpinnedActiveRules = React.useMemo(
    () =>
      capabilities.enableRuleChips
        ? visibleAppliedRules.filter(
            (r) =>
              !preferences.pinnedFields.includes(r.fieldKey) &&
              hasRuleValue(r, fieldMap.get(r.fieldKey))
          )
        : [],
    [
      capabilities.enableRuleChips,
      visibleAppliedRules,
      preferences.pinnedFields,
      fieldMap,
    ]
  )

  const isFiltered = appliedCount > 0 || search.trim().length > 0
  const hasAnythingToClear = isFiltered
  const hasLeftControls =
    capabilities.enableAdvancedFilters ||
    capabilities.enablePins ||
    simpleQuickFields.length > 0

  function buildInitialDraftRules(
    currentAppliedRules: FilterRule[],
    pinnedKeys: string[]
  ): FilterRule[] {
    const cloned = currentAppliedRules.map((r) => ({
      ...r,
      value: Array.isArray(r.value)
        ? [...r.value]
        : isDateRangeValue(r.value) || isNumberRangeValue(r.value)
          ? { ...r.value }
          : r.value,
    }))

    const rows: FilterRule[] = []
    const usedRuleIds = new Set<string>()

    if (capabilities.enablePins) {
      for (const pinnedKey of pinnedKeys) {
        const field = fieldMap.get(pinnedKey)
        if (!field) continue
        const matching = cloned.filter((r) => r.fieldKey === pinnedKey)
        if (matching.length > 0) {
          for (const m of matching) {
            rows.push(m)
            usedRuleIds.add(m.id)
          }
        } else {
          rows.push(createSeededRuleForField(field, `pin-draft-${field.key}`))
        }
      }
    }

    for (const r of cloned) {
      if (!usedRuleIds.has(r.id)) {
        rows.push(r)
      }
    }

    return rows.length > 0 ? rows : [createBlankRule()]
  }

  function handleUnpinFromToolbar(fieldKey: string) {
    const nextPinned = preferences.pinnedFields.filter((k) => k !== fieldKey)
    onSavePreferences({
      ...preferences,
      pinnedFields: nextPinned,
    })
    onUpdatePinnedRule(fieldKey, null)
  }

  function openFilters() {
    setDraftRules(
      buildInitialDraftRules(appliedRules, preferences.pinnedFields)
    )
    setDraftPinned([...preferences.pinnedFields])
    setRowErrors({})
    setFiltersOpen(true)
  }

  function handleFiltersOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      openFilters()
    } else {
      // Discard draft on Cancel / Escape / outside click
      setRowErrors({})
      setFiltersOpen(false)
    }
  }

  function handleResetDraftFilters() {
    setDraftRules(buildInitialDraftRules([], draftPinned))
    setRowErrors({})
  }

  function handleApplyDraftFilters() {
    const errors: Record<string, string> = {}
    const nextApplied: FilterRule[] = []
    const nextPinnedSet = new Set(draftPinned)

    for (const rule of draftRules) {
      // Ignore completely untouched empty rows
      if (!rule.fieldKey) continue
      const err = validateFilterRule(
        rule,
        fields,
        nextPinnedSet.has(rule.fieldKey)
      )
      if (err) {
        errors[rule.id] = err
        continue
      }
      const field = fieldMap.get(rule.fieldKey)
      if (field && hasRuleValue(rule, field)) {
        nextApplied.push(rule)
      }
    }

    if (Object.keys(errors).length > 0) {
      setRowErrors(errors)
      return
    }

    // Keep only pinned fields that are valid configured fields
    const validPinned = Array.from(nextPinnedSet).filter((k) => fieldMap.has(k))
    onApplyRules(nextApplied, validPinned)
    setRowErrors({})
    setFiltersOpen(false)
  }

  function handleChangeDraftField(rowId: string, nextFieldKey: string) {
    const field = fieldMap.get(nextFieldKey)
    if (!field) return
    const nextOp = getDefaultOperatorForField(field)
    const nextVal = getDefaultValueForOperator(field, nextOp)
    setDraftRules((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, fieldKey: nextFieldKey, operator: nextOp, value: nextVal }
          : r
      )
    )
    setRowErrors((prev) => {
      if (!prev[rowId]) return prev
      const copy = { ...prev }
      delete copy[rowId]
      return copy
    })
  }

  function handleChangeDraftOperator(rowId: string, nextOp: FilterOperator) {
    setDraftRules((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r
        const field = fieldMap.get(r.fieldKey)
        if (!field) return { ...r, operator: nextOp }
        const prevMeta = getOperatorMeta(field, r.operator)
        const nextMeta = getOperatorMeta(field, nextOp)
        const preserveVal =
          prevMeta?.valueMode && prevMeta.valueMode === nextMeta?.valueMode
        return {
          ...r,
          operator: nextOp,
          value: preserveVal
            ? r.value
            : getDefaultValueForOperator(field, nextOp),
        }
      })
    )
    setRowErrors((prev) => {
      if (!prev[rowId]) return prev
      const copy = { ...prev }
      delete copy[rowId]
      return copy
    })
  }

  function handleChangeDraftValue(rowId: string, nextVal: FilterRuleValue) {
    setDraftRules((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, value: nextVal } : r))
    )
    setRowErrors((prev) => {
      if (!prev[rowId]) return prev
      const copy = { ...prev }
      delete copy[rowId]
      return copy
    })
  }

  function toggleDraftPin(fieldKey: string) {
    if (!fieldKey) return
    setDraftPinned((prev) =>
      prev.includes(fieldKey)
        ? prev.filter((k) => k !== fieldKey)
        : [...prev, fieldKey]
    )
  }

  function removeDraftRow(rowId: string) {
    const targetRule = draftRules.find((r) => r.id === rowId)
    const remaining = draftRules.filter((r) => r.id !== rowId)
    setDraftRules(remaining.length > 0 ? remaining : [createBlankRule()])
    if (
      targetRule?.fieldKey &&
      !remaining.some((r) => r.fieldKey === targetRule.fieldKey)
    ) {
      setDraftPinned((prev) => prev.filter((k) => k !== targetRule.fieldKey))
    }
    setRowErrors((prev) => {
      if (!prev[rowId]) return prev
      const copy = { ...prev }
      delete copy[rowId]
      return copy
    })
  }

  function openSettings() {
    setDraftPrefs({
      pinnedFields: [...preferences.pinnedFields],
      columnOrder: [...preferences.columnOrder],
      visibleColumns: { ...preferences.visibleColumns },
      groupBy: preferences.groupBy,
    })
    setSettingsOpen(true)
  }

  function moveDraftColumn(colKey: string, delta: -1 | 1) {
    setDraftPrefs((prev) => {
      const idx = prev.columnOrder.indexOf(colKey)
      const target = idx + delta
      if (idx === -1 || target < 0 || target >= prev.columnOrder.length) {
        return prev
      }
      const next = [...prev.columnOrder]
      const [moved] = next.splice(idx, 1)
      next.splice(target, 0, moved)
      return { ...prev, columnOrder: next }
    })
  }

  function reorderDraftColumnByDrop(sourceKey: string, targetKey: string) {
    if (!sourceKey || !targetKey || sourceKey === targetKey) return
    setDraftPrefs((prev) => {
      const fromIdx = prev.columnOrder.indexOf(sourceKey)
      const toIdx = prev.columnOrder.indexOf(targetKey)
      if (fromIdx === -1 || toIdx === -1) return prev
      const next = [...prev.columnOrder]
      const [moved] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, moved)
      return { ...prev, columnOrder: next }
    })
  }

  const columnMap = React.useMemo(
    () => new Map(columns.map((c) => [c.key, c])),
    [columns]
  )

  const filterBuilderBody = (
    <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
      {/* Desktop column header labels */}
      <div className="hidden md:grid shrink-0 md:grid-cols-[minmax(150px,1.05fr)_minmax(145px,1fr)_minmax(210px,1.5fr)_36px_36px] items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-tint)]/55 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
        <span>Attribute</span>
        <span>Operator</span>
        <span>Value</span>
        <span className="text-center">Pin</span>
        <span className="text-center">Del</span>
      </div>

      {/* Scrollable rule rows */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2.5 md:max-h-[min(420px,60dvh)]">
        {draftRules.map((rule) => {
          const field = rule.fieldKey ? fieldMap.get(rule.fieldKey) : undefined
          const operators = field ? getOperatorsForField(field) : []
          const opMeta = field
            ? getOperatorMeta(field, rule.operator)
            : undefined
          const options = field?.getOptions ? field.getOptions(allRows) : []
          const isPinned = Boolean(
            rule.fieldKey && draftPinned.includes(rule.fieldKey)
          )
          const err = rowErrors[rule.id]

          return (
            <div key={rule.id} className="flex flex-col gap-1">
              <div
                className={cn(
                  "grid grid-cols-1 gap-2 rounded-[var(--radius-field)] border p-2.5 md:grid-cols-[minmax(150px,1.05fr)_minmax(145px,1fr)_minmax(210px,1.5fr)_36px_36px] md:items-center md:border-transparent md:p-0",
                  err
                    ? "border-destructive/50 bg-destructive/[0.03] md:bg-transparent"
                    : "border-[var(--border-subtle)] bg-slate-50/40 md:bg-transparent"
                )}
              >
                {/* Attribute selector */}
                <Select
                  value={rule.fieldKey || "__empty__"}
                  onValueChange={(v) => {
                    if (v === "__empty__") return
                    handleChangeDraftField(rule.id, v)
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter attribute"
                    className={cn(
                      "h-9 w-full text-xs shadow-none",
                      err && !rule.fieldKey ? "border-destructive" : ""
                    )}
                  >
                    <SelectValue placeholder="Select attribute..." />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    <SelectItem value="__empty__" disabled className="text-xs">
                      Select attribute...
                    </SelectItem>
                    {fields.map((f) => (
                      <SelectItem key={f.key} value={f.key} className="text-xs">
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Operator selector */}
                <Select
                  value={field && opMeta ? rule.operator : "__none__"}
                  disabled={!field}
                  onValueChange={(v) => {
                    if (v === "__none__") {
                      if (field?.type === "boolean") {
                        handleChangeDraftOperator(rule.id, "is")
                      }
                      return
                    }
                    handleChangeDraftOperator(rule.id, v as FilterOperator)
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter operator"
                    className={cn(
                      "h-9 w-full text-xs shadow-none",
                      err && !opMeta && "border-destructive"
                    )}
                  >
                    <SelectValue
                      placeholder={
                        field?.type === "boolean"
                          ? "Any (no filter)"
                          : "Operator"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    {!field && (
                      <SelectItem value="__none__" disabled className="text-xs">
                        Select attribute first
                      </SelectItem>
                    )}
                    {field?.type === "boolean" && (isPinned || !opMeta) && (
                      <SelectItem
                        value="__none__"
                        disabled={!isPinned}
                        className="text-xs text-muted-foreground"
                      >
                        Any (no filter)
                      </SelectItem>
                    )}
                    {operators.map((op) => (
                      <SelectItem
                        key={op.value}
                        value={op.value}
                        className="text-xs"
                      >
                        {op.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Value control */}
                <div className="min-w-0">
                  {!field ? (
                    <Input
                      disabled
                      placeholder="Select attribute first"
                      className="h-9 text-xs shadow-none"
                    />
                  ) : !opMeta ? (
                    <div className="flex h-9 items-center rounded-[var(--radius-field)] border border-dashed border-[var(--border-subtle)] bg-muted/40 px-3 text-xs text-muted-foreground">
                      Any (not filtering)
                    </div>
                  ) : !opMeta.needsValue ? (
                    <div className="flex h-9 items-center rounded-[var(--radius-field)] border border-dashed border-[var(--border-subtle)] bg-muted/40 px-3 text-xs text-muted-foreground">
                      No value required
                    </div>
                  ) : opMeta.valueMode === "multi" ? (
                    <MultiSelectControl
                      options={options}
                      value={Array.isArray(rule.value) ? rule.value : []}
                      onChange={(vals) => handleChangeDraftValue(rule.id, vals)}
                      placeholder={`Select ${field.label.toLowerCase()}...`}
                      ariaLabel={`${field.label} values`}
                      className={err ? "border-destructive" : undefined}
                    />
                  ) : opMeta.valueMode === "single" ? (
                    <Select
                      value={typeof rule.value === "string" && rule.value ? rule.value : "__empty__"}
                      onValueChange={(v) =>
                        handleChangeDraftValue(
                          rule.id,
                          v === "__empty__" ? "" : v
                        )
                      }
                    >
                      <SelectTrigger
                        aria-label={`${field.label} value`}
                        className={cn(
                          "h-9 w-full text-xs shadow-none",
                          err && "border-destructive"
                        )}
                      >
                        <SelectValue placeholder={`Select ${field.label.toLowerCase()}...`} />
                      </SelectTrigger>
                      <SelectContent position="popper" align="start">
                        <SelectItem value="__empty__" disabled className="text-xs">
                          Select value...
                        </SelectItem>
                        {options.map((opt) => (
                          <SelectItem
                            key={opt.value}
                            value={opt.value}
                            className="text-xs"
                          >
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : opMeta.valueMode === "date" ? (
                    <Input
                      type="date"
                      aria-label={`${field.label} date`}
                      value={typeof rule.value === "string" ? rule.value : ""}
                      onChange={(e) =>
                        handleChangeDraftValue(rule.id, e.target.value)
                      }
                      className={cn(
                        "h-9 text-xs shadow-none",
                        err && "border-destructive"
                      )}
                    />
                  ) : opMeta.valueMode === "date_range" ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        type="date"
                        aria-label="Start date"
                        value={
                          isDateRangeValue(rule.value) ? rule.value.from : ""
                        }
                        onChange={(e) => {
                          const prev: DateRangeFilterValue = isDateRangeValue(
                            rule.value
                          )
                            ? rule.value
                            : { from: "", to: "" }
                          handleChangeDraftValue(rule.id, {
                            ...prev,
                            from: e.target.value,
                          })
                        }}
                        className={cn(
                          "h-9 text-xs px-2 shadow-none",
                          err && "border-destructive"
                        )}
                      />
                      <Input
                        type="date"
                        aria-label="End date"
                        value={
                          isDateRangeValue(rule.value) ? rule.value.to : ""
                        }
                        onChange={(e) => {
                          const prev: DateRangeFilterValue = isDateRangeValue(
                            rule.value
                          )
                            ? rule.value
                            : { from: "", to: "" }
                          handleChangeDraftValue(rule.id, {
                            ...prev,
                            to: e.target.value,
                          })
                        }}
                        className={cn(
                          "h-9 text-xs px-2 shadow-none",
                          err && "border-destructive"
                        )}
                      />
                    </div>
                  ) : opMeta.valueMode === "number_range" ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        type="number"
                        placeholder="Min"
                        aria-label={`${field.label} minimum`}
                        value={
                          isNumberRangeValue(rule.value) ? rule.value.min : ""
                        }
                        onChange={(e) => {
                          const prev: NumberRangeFilterValue =
                            isNumberRangeValue(rule.value)
                              ? rule.value
                              : { min: "", max: "" }
                          handleChangeDraftValue(rule.id, {
                            ...prev,
                            min: e.target.value,
                          })
                        }}
                        className={cn(
                          "h-9 text-xs px-2 shadow-none tabular-nums",
                          err && "border-destructive"
                        )}
                      />
                      <Input
                        type="number"
                        placeholder="Max"
                        aria-label={`${field.label} maximum`}
                        value={
                          isNumberRangeValue(rule.value) ? rule.value.max : ""
                        }
                        onChange={(e) => {
                          const prev: NumberRangeFilterValue =
                            isNumberRangeValue(rule.value)
                              ? rule.value
                              : { min: "", max: "" }
                          handleChangeDraftValue(rule.id, {
                            ...prev,
                            max: e.target.value,
                          })
                        }}
                        className={cn(
                          "h-9 text-xs px-2 shadow-none tabular-nums",
                          err && "border-destructive"
                        )}
                      />
                    </div>
                  ) : (
                    <Input
                      type={opMeta.valueMode === "number" ? "number" : "text"}
                      value={typeof rule.value === "string" ? rule.value : ""}
                      onChange={(e) =>
                        handleChangeDraftValue(rule.id, e.target.value)
                      }
                      placeholder={
                        field.placeholder ?? `Enter ${field.label.toLowerCase()}...`
                      }
                      aria-label={`${field.label} value`}
                      className={cn(
                        "h-9 text-xs md:text-xs shadow-none",
                        opMeta.valueMode === "number" && "tabular-nums",
                        err && "border-destructive"
                      )}
                    />
                  )}
                </div>

                {/* Pin & Delete controls */}
                <div className="flex items-center justify-end gap-1 md:contents">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant={isPinned ? "secondary" : "ghost"}
                        size="icon"
                        disabled={!field}
                        onClick={() => toggleDraftPin(rule.fieldKey)}
                        aria-label={
                          field
                            ? isPinned
                              ? `Unpin ${field.label} from toolbar`
                              : `Pin ${field.label} to toolbar`
                            : "Select an attribute to pin"
                        }
                        aria-pressed={isPinned}
                        className={cn(
                          "size-9 shrink-0",
                          isPinned &&
                            "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                        )}
                      >
                        <PinIcon
                          className={cn(
                            "size-3.5",
                            isPinned && "fill-blue-600/20"
                          )}
                        />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {field
                        ? isPinned
                          ? "Unpin from toolbar"
                          : "Pin quick filter to toolbar"
                        : "Select attribute to pin"}
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeDraftRow(rule.id)}
                        aria-label={
                          field
                            ? `Remove ${field.label} filter`
                            : "Remove filter row"
                        }
                        className="size-9 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Remove filter</TooltipContent>
                  </Tooltip>
                </div>
              </div>

              {err && (
                <p className="text-[11px] font-medium text-destructive pl-1">
                  {err}
                </p>
              )}
            </div>
          )
        })}

        <div className="pt-1 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setDraftRules((prev) => [...prev, createBlankRule()])
            }
            className="h-8 gap-1.5 text-xs"
          >
            <PlusIcon className="size-3.5" />
            Add filter
          </Button>
          {draftPinned.length > 0 && (
            <span className="text-[11px] text-muted-foreground">
              Pinned on toolbar:{" "}
              <span className="font-medium text-foreground">
                {draftPinned
                  .map((k) => fieldMap.get(k)?.label)
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Pinned Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-muted/60 px-4 py-3 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleResetDraftFilters}
          className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcwIcon className="size-3.5" />
          Reset all
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleFiltersOpenChange(false)}
            className="h-8 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleApplyDraftFilters}
            className="h-8 text-xs"
          >
            Apply filters
          </Button>
        </div>
      </div>
    </div>
  )

  const tableSettingsBody = capabilities.enableColumnSettings ? (
    <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[var(--border-subtle)]">
        {/* Section 1: Row grouping (advanced level only) */}
        {capabilities.enableGrouping && groupingOptions.length > 0 && (
          <div className="px-4 py-3">
            <button
              type="button"
              onClick={() => setGroupingSectionOpen((o) => !o)}
              aria-expanded={groupingSectionOpen}
              className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-foreground cursor-pointer"
            >
              <span>Row grouping</span>
              <ChevronDownIcon
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform",
                  groupingSectionOpen && "rotate-180"
                )}
              />
            </button>
            {groupingSectionOpen && (
              <div className="pt-2.5">
                <Select
                  value={draftPrefs.groupBy}
                  onValueChange={(v) =>
                    setDraftPrefs((prev) => ({ ...prev, groupBy: v }))
                  }
                >
                  <SelectTrigger
                    aria-label="Row grouping"
                    className="h-9 w-full text-xs shadow-none"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" align="end">
                    <SelectItem value="none" className="text-xs">
                      No grouping
                    </SelectItem>
                    {groupingOptions.map((opt) => (
                      <SelectItem
                        key={opt.key}
                        value={opt.key}
                        className="text-xs"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        {/* Section 2: Manage columns */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => setColumnsSectionOpen((o) => !o)}
            aria-expanded={columnsSectionOpen}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-foreground cursor-pointer"
          >
            <span>Manage columns</span>
            <ChevronDownIcon
              className={cn(
                "size-3.5 text-muted-foreground transition-transform",
                columnsSectionOpen && "rotate-180"
              )}
            />
          </button>
          {columnsSectionOpen && (
            <div className="pt-2.5 flex flex-col gap-1">
              {draftPrefs.columnOrder.map((colKey, idx) => {
                const col = columnMap.get(colKey)
                if (!col) return null
                const checked = col.locked
                  ? true
                  : Boolean(draftPrefs.visibleColumns[colKey])
                const isDragging = dragColKey === colKey
                const isDropTarget =
                  dropColKey === colKey && dragColKey !== colKey

                return (
                  <div
                    key={colKey}
                    draggable
                    onDragStart={(e) => {
                      setDragColKey(colKey)
                      e.dataTransfer.effectAllowed = "move"
                      e.dataTransfer.setData("text/plain", colKey)
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      if (dropColKey !== colKey) setDropColKey(colKey)
                    }}
                    onDragLeave={() => {
                      if (dropColKey === colKey) setDropColKey(null)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      const source =
                        dragColKey || e.dataTransfer.getData("text/plain")
                      reorderDraftColumnByDrop(source, colKey)
                      setDragColKey(null)
                      setDropColKey(null)
                    }}
                    onDragEnd={() => {
                      setDragColKey(null)
                      setDropColKey(null)
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-[var(--radius-small)] border px-2 py-1.5 text-xs transition-colors",
                      isDragging
                        ? "opacity-45 border-blue-300 bg-blue-50/40"
                        : isDropTarget
                          ? "border-blue-500 bg-blue-50/60"
                          : "border-transparent hover:bg-muted/50"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="cursor-grab text-slate-400 hover:text-slate-600 shrink-0"
                    >
                      <GripVerticalIcon className="size-3.5" />
                    </span>

                    <Checkbox
                      checked={checked}
                      disabled={col.locked}
                      aria-label={
                        col.locked
                          ? `${col.label} (locked visible)`
                          : `Show ${col.label} column`
                      }
                      onCheckedChange={(next) => {
                        if (col.locked) return
                        setDraftPrefs((prev) => ({
                          ...prev,
                          visibleColumns: {
                            ...prev.visibleColumns,
                            [colKey]: Boolean(next),
                          },
                        }))
                      }}
                      className="shrink-0"
                    />

                    <span className="flex-1 truncate text-foreground">
                      {col.label}
                    </span>

                    {col.locked && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <LockIcon
                            aria-label="Locked column"
                            className="size-3 text-muted-foreground shrink-0"
                          />
                        </TooltipTrigger>
                        <TooltipContent>Always visible</TooltipContent>
                      </Tooltip>
                    )}

                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveDraftColumn(colKey, -1)}
                        aria-label={`Move ${col.label} up`}
                        className="inline-flex size-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUpIcon className="size-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draftPrefs.columnOrder.length - 1}
                        onClick={() => moveDraftColumn(colKey, 1)}
                        aria-label={`Move ${col.label} down`}
                        className="inline-flex size-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDownIcon className="size-3" />
                      </button>
                    </div>
                  </div>
                )
              })}
              <p className="pt-1.5 text-[11px] text-muted-foreground">
                Selection checkboxes and row actions remain fixed.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Pinned Footer */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-muted/60 px-3 py-2.5">
        <button
          type="button"
          onClick={() =>
            setDraftPrefs({
              pinnedFields: [...defaultPreferences.pinnedFields],
              columnOrder: [...defaultPreferences.columnOrder],
              visibleColumns: { ...defaultPreferences.visibleColumns },
              groupBy: capabilities.enableGrouping
                ? defaultPreferences.groupBy
                : "none",
            })
          }
          className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          Reset to default
        </button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setSettingsOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              onSavePreferences(
                capabilities.enableGrouping
                  ? draftPrefs
                  : { ...draftPrefs, groupBy: "none" }
              )
              setSettingsOpen(false)
            }}
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  ) : null

  const tableSettingsSubtitle = capabilities.enableGrouping
    ? "Save your layout for this catalog."
    : "Save your column layout for this table."

  return (
    <div className="flex flex-col border-b border-slate-200/80 bg-white">
      {/* Primary Compact Toolbar Row */}
      <div
        className={cn(
          "flex flex-col gap-2.5 px-4 py-3 xl:flex-row xl:items-center",
          hasLeftControls ? "xl:justify-between" : "xl:justify-end"
        )}
      >
        {/* Left: Advanced filters + editable pins (advanced/standard) OR fixed quick dropdowns (simple) */}
        {hasLeftControls && (
          <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
            {capabilities.enableAdvancedFilters &&
              (isCompactViewport ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size={appliedCount > 0 ? "default" : "icon"}
                        onClick={openFilters}
                        aria-expanded={filtersOpen}
                        aria-label={
                          appliedCount > 0
                            ? `Filters (${appliedCount} active)`
                            : "Filters"
                        }
                        className={cn(
                          "h-9 rounded-[var(--radius-field)] text-xs font-medium shadow-none whitespace-nowrap shrink-0",
                          appliedCount > 0
                            ? "gap-1.5 px-2.5 border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-50"
                            : "size-9 px-0 border-[var(--border-field)] bg-white text-[var(--text-primary)]"
                        )}
                      >
                        <FilterIcon className="size-4" />
                        {appliedCount > 0 && (
                          <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[var(--blue)] px-1 text-[10px] font-semibold text-white tabular-nums">
                            {appliedCount}
                          </span>
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Filters</TooltipContent>
                  </Tooltip>
                  <Sheet
                    open={filtersOpen}
                    onOpenChange={handleFiltersOpenChange}
                  >
                    <SheetContent
                      side="bottom"
                      className="max-h-[calc(100dvh-1.5rem)] p-0 gap-0 flex flex-col overflow-hidden bg-white"
                    >
                      <SheetHeader className="border-b border-[var(--border-subtle)] px-4 py-3 pr-12 text-left shrink-0">
                        <SheetTitle className="font-heading text-base font-semibold">
                          Filters
                        </SheetTitle>
                        <SheetDescription className="text-xs text-muted-foreground">
                          Combine rules with AND; multi-select choices match
                          with OR.
                        </SheetDescription>
                      </SheetHeader>
                      {filterBuilderBody}
                    </SheetContent>
                  </Sheet>
                </>
              ) : (
                <Popover
                  open={filtersOpen}
                  onOpenChange={handleFiltersOpenChange}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size={appliedCount > 0 ? "default" : "icon"}
                          aria-expanded={filtersOpen}
                          aria-label={
                            appliedCount > 0
                              ? `Filters (${appliedCount} active)`
                              : "Filters"
                          }
                          className={cn(
                            "h-9 rounded-[var(--radius-field)] text-xs font-medium shadow-none whitespace-nowrap shrink-0",
                            appliedCount > 0
                              ? "gap-1.5 px-2.5 border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-50 hover:border-blue-300"
                              : "size-9 px-0 border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:border-[#b5cde8]"
                          )}
                        >
                          <FilterIcon className="size-4" />
                          {appliedCount > 0 && (
                            <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[var(--blue)] px-1 text-[10px] font-semibold text-white tabular-nums">
                              {appliedCount}
                            </span>
                          )}
                        </Button>
                      </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Filters</TooltipContent>
                  </Tooltip>
                  <PopoverContent
                    align="start"
                    sideOffset={6}
                    collisionPadding={16}
                    className={cn(
                      "w-[760px] max-w-[calc(100vw-2rem)] p-0 gap-0",
                      BOUNDED_POPOVER_CLASS
                    )}
                  >
                    <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
                      <div>
                        <h3 className="font-heading text-sm font-semibold text-foreground">
                          Filters
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Different rows match with AND. Multiple values in a
                          single selector match with OR.
                        </p>
                      </div>
                    </div>
                    {filterBuilderBody}
                  </PopoverContent>
                </Popover>
              ))}

            {/* Pinned quick filter shortcuts (advanced & standard) */}
            {capabilities.enablePins &&
              pinnedFields.map((field) => {
                const existingRule = visibleAppliedRules.find(
                  (r) => r.fieldKey === field.key
                )
                return (
                  <PinnedQuickFilter
                    key={field.key}
                    field={field}
                    rows={allRows}
                    rule={existingRule}
                    onChangeRule={(next) =>
                      onUpdatePinnedRule(field.key, next)
                    }
                    onRemovePin={() => handleUnpinFromToolbar(field.key)}
                  />
                )
              })}

            {/* Fixed quick filter dropdowns (simple level only) */}
            {capabilities.level === "simple" &&
              simpleQuickFields.map((field) => {
                const existingRule = visibleAppliedRules.find(
                  (r) => r.fieldKey === field.key
                )
                const options = field.getOptions
                  ? field.getOptions(allRows)
                  : []
                const currentVal =
                  existingRule &&
                  existingRule.operator === "is" &&
                  typeof existingRule.value === "string" &&
                  existingRule.value.trim().length > 0
                    ? existingRule.value
                    : "all"

                return (
                  <FilterSelect
                    key={field.key}
                    label={field.label}
                    value={currentVal}
                    options={options}
                    onValueChange={(nextVal) => {
                      if (nextVal === "all") {
                        onUpdatePinnedRule(field.key, null)
                      } else {
                        onUpdatePinnedRule(field.key, {
                          id: existingRule?.id ?? `simple-${field.key}`,
                          fieldKey: field.key,
                          operator: "is",
                          value: nextVal,
                        })
                      }
                    }}
                  />
                )
              })}

            {hasAnythingToClear && (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex h-9 items-center px-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Right: Bulk actions, Result count | Search, optional Table settings */}
        <div className="flex flex-wrap items-center justify-between gap-y-2.5 sm:flex-nowrap sm:justify-end min-w-0 max-w-full">
          {rightExtras && <div className="mr-3 shrink-0">{rightExtras}</div>}

          {!isFiltered ? (
            <span className="shrink-0 text-[13px] leading-none font-normal text-slate-500 tabular-nums whitespace-nowrap">
              <span className="font-semibold text-foreground">{totalCount}</span>{" "}
              {totalCount === 1 ? entitySingular : entityPlural}
            </span>
          ) : shownCount === 0 ? (
            <span className="shrink-0 text-[13px] leading-none font-normal text-slate-500 tabular-nums whitespace-nowrap">
              <span className="font-semibold text-foreground">0</span> results
            </span>
          ) : (
            <ResultCountSummary
              shownCount={shownCount}
              totalCount={totalCount}
              className="shrink-0 text-[13px]"
            />
          )}

          <span
            aria-hidden="true"
            className="hidden sm:block h-5 w-px shrink-0 bg-slate-200 mx-4"
          />

          <div className="flex w-full items-center gap-2 sm:w-auto min-w-0">
            <div className="relative flex-1 min-w-0 sm:flex-initial sm:w-[220px] md:w-[260px] lg:w-[300px]">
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

            {/* Table Settings: Desktop Popover (~330px right-aligned) vs Mobile / Ultra-short Scrollable Drawer */}
            {capabilities.enableColumnSettings &&
              (columns.length > 0 ||
                (capabilities.enableGrouping && groupingOptions.length > 0)) &&
              (isCompactViewport ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={openSettings}
                        aria-expanded={settingsOpen}
                        aria-label="Table settings"
                        className={cn(
                          "size-9 shrink-0 rounded-[var(--radius-field)] border-[var(--border-field)] bg-white shadow-none hover:border-[#b5cde8]",
                          capabilities.enableGrouping &&
                            preferences.groupBy !== "none" &&
                            "border-blue-200 bg-blue-50/70 text-blue-700"
                        )}
                      >
                        <SettingsIcon className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Table settings</TooltipContent>
                  </Tooltip>
                  <Sheet
                    open={settingsOpen}
                    onOpenChange={(next) => {
                      if (next) openSettings()
                      else setSettingsOpen(false)
                    }}
                  >
                    <SheetContent
                      side="bottom"
                      className="max-h-[calc(100dvh-1.5rem)] p-0 gap-0 flex flex-col overflow-hidden bg-white"
                    >
                      <SheetHeader className="border-b border-[var(--border-subtle)] px-4 py-3 pr-12 text-left shrink-0">
                        <SheetTitle className="font-heading text-base font-semibold">
                          Table settings
                        </SheetTitle>
                        <SheetDescription className="text-xs text-muted-foreground">
                          {tableSettingsSubtitle}
                        </SheetDescription>
                      </SheetHeader>
                      {tableSettingsBody}
                    </SheetContent>
                  </Sheet>
                </>
              ) : (
                <Popover
                  open={settingsOpen}
                  onOpenChange={(next) => {
                    if (next) openSettings()
                    else setSettingsOpen(false)
                  }}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label="Table settings"
                          className={cn(
                            "size-9 shrink-0 rounded-[var(--radius-field)] border-[var(--border-field)] bg-white shadow-none hover:border-[#b5cde8]",
                            capabilities.enableGrouping &&
                              preferences.groupBy !== "none" &&
                              "border-blue-200 bg-blue-50/70 text-blue-700"
                          )}
                        >
                          <SettingsIcon className="size-4" />
                        </Button>
                      </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Table settings</TooltipContent>
                  </Tooltip>

                  <PopoverContent
                    align="end"
                    sideOffset={6}
                    collisionPadding={16}
                    className={cn(
                      "w-[330px] max-w-[calc(100vw-2rem)] p-0 gap-0",
                      BOUNDED_POPOVER_CLASS
                    )}
                  >
                    <div className="shrink-0 border-b border-[var(--border-subtle)] px-4 py-3">
                      <h3 className="font-heading text-sm font-semibold text-foreground">
                        Table settings
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {tableSettingsSubtitle}
                      </p>
                    </div>
                    {tableSettingsBody}
                  </PopoverContent>
                </Popover>
              ))}
          </div>
        </div>
      </div>

      {/* Active Unpinned Rule Summaries */}
      {capabilities.enableRuleChips && unpinnedActiveRules.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 bg-[var(--surface-tint)]/35 px-4 py-2">
          <span className="text-[11px] font-medium text-muted-foreground mr-1">
            Active rules:
          </span>
          {unpinnedActiveRules.map((rule) => {
            const field = fieldMap.get(rule.fieldKey)
            if (!field) return null
            const summary = formatRuleSummary(rule, field)
            return (
              <span
                key={rule.id}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-small)] border border-blue-200 bg-blue-50/80 px-2 py-0.5 text-[11px] font-medium text-blue-800"
              >
                <span className="truncate max-w-[260px]">{summary}</span>
                <button
                  type="button"
                  onClick={() => onRemoveRule(rule.id)}
                  aria-label={`Remove filter ${summary}`}
                  className="inline-flex size-4 items-center justify-center rounded-sm text-blue-600 hover:bg-blue-200/60 hover:text-blue-900 cursor-pointer"
                >
                  <XIcon className="size-3" />
                </button>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
