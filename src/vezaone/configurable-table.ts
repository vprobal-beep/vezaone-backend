import type * as React from "react"

export const DEFAULT_TABLE_USER_KEY = "superadmin@vezaone.example"

export type FilterFieldType =
  | "text"
  | "number"
  | "select"
  | "multiselect"
  | "boolean"
  | "date"

export type FilterOperator =
  // Text
  | "contains"
  | "does_not_contain"
  | "equals"
  | "not_equals"
  | "starts_with"
  | "ends_with"
  // Categorical (single & multi-value lists)
  | "is"
  | "is_not"
  | "is_any_of"
  | "is_none_of"
  // Boolean
  | "is_true"
  | "is_false"
  // Date
  | "on"
  | "before"
  | "after"
  | "between"
  | "last_7_days"
  | "last_30_days"
  // Numeric
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  // Null/empty checks
  | "is_empty"
  | "is_not_empty"

export interface DateRangeFilterValue {
  from: string
  to: string
}

export interface NumberRangeFilterValue {
  min: string
  max: string
}

export type FilterRuleValue =
  | string
  | string[]
  | DateRangeFilterValue
  | NumberRangeFilterValue

export interface FilterRule {
  id: string
  fieldKey: string
  operator: FilterOperator
  value: FilterRuleValue
}

export interface FilterOptionItem {
  value: string
  label: string
}

export interface FilterFieldConfig<T> {
  key: string
  label: string
  type: FilterFieldType
  getValue: (row: T) => unknown
  getOptions?: (rows: T[]) => FilterOptionItem[]
  placeholder?: string
  allowEmptyChecks?: boolean
  defaultOperator?: FilterOperator
  pinnedOperator?: FilterOperator
  formatValue?: (value: string) => string
}

export interface TableColumnDef<T> {
  key: string
  label: string
  header: string
  align?: "left" | "right"
  className?: string
  headerClassName?: string
  gridTemplate?: string
  locked?: boolean
  defaultVisible?: boolean
  render: (row: T) => React.ReactNode
}

export interface TableGroupingOption<T> {
  key: string
  label: string
  getGroupValue: (row: T) => string
  formatGroupLabel?: (groupKey: string) => string
}

export interface TablePreferencesState {
  pinnedFields: string[]
  columnOrder: string[]
  visibleColumns: Record<string, boolean>
  groupBy: string
}

export type ConfigurableToolbarLevel = "advanced" | "standard" | "simple"

export interface ConfigurableToolbarCapabilities {
  level: ConfigurableToolbarLevel
  enableAdvancedFilters: boolean
  enablePins: boolean
  enableRuleChips: boolean
  enableColumnSettings: boolean
  enableGrouping: boolean
  enablePersistence: boolean
}

export function getToolbarCapabilities(
  level: ConfigurableToolbarLevel = "advanced"
): ConfigurableToolbarCapabilities {
  switch (level) {
    case "simple":
      return {
        level: "simple",
        enableAdvancedFilters: false,
        enablePins: false,
        enableRuleChips: false,
        enableColumnSettings: false,
        enableGrouping: false,
        enablePersistence: false,
      }
    case "standard":
      return {
        level: "standard",
        enableAdvancedFilters: true,
        enablePins: true,
        enableRuleChips: true,
        enableColumnSettings: true,
        enableGrouping: false,
        enablePersistence: true,
      }
    case "advanced":
    default:
      return {
        level: "advanced",
        enableAdvancedFilters: true,
        enablePins: true,
        enableRuleChips: true,
        enableColumnSettings: true,
        enableGrouping: true,
        enablePersistence: true,
      }
  }
}

export function buildDefaultColumnsPreferences<T>(
  columns: TableColumnDef<T>[],
  defaults?: Partial<TablePreferencesState>
): Pick<TablePreferencesState, "columnOrder" | "visibleColumns"> {
  const columnOrder = columns.map((c) => c.key)
  const visibleColumns: Record<string, boolean> = {}
  for (const col of columns) {
    if (col.locked) {
      visibleColumns[col.key] = true
    } else if (
      defaults?.visibleColumns &&
      typeof defaults.visibleColumns[col.key] === "boolean"
    ) {
      visibleColumns[col.key] = defaults.visibleColumns[col.key]
    } else {
      visibleColumns[col.key] = col.defaultVisible !== false
    }
  }
  return { columnOrder, visibleColumns }
}

export interface OperatorMeta {
  value: FilterOperator
  label: string
  needsValue: boolean
  valueMode?: "text" | "number" | "number_range" | "single" | "multi" | "date" | "date_range"
}

export const TEXT_OPERATORS: OperatorMeta[] = [
  { value: "contains", label: "Contains", needsValue: true, valueMode: "text" },
  {
    value: "does_not_contain",
    label: "Does not contain",
    needsValue: true,
    valueMode: "text",
  },
  { value: "equals", label: "Equals", needsValue: true, valueMode: "text" },
  {
    value: "not_equals",
    label: "Does not equal",
    needsValue: true,
    valueMode: "text",
  },
  {
    value: "starts_with",
    label: "Starts with",
    needsValue: true,
    valueMode: "text",
  },
  { value: "ends_with", label: "Ends with", needsValue: true, valueMode: "text" },
  { value: "is_empty", label: "Is empty", needsValue: false },
  { value: "is_not_empty", label: "Is not empty", needsValue: false },
]

export const CATEGORICAL_OPERATORS: OperatorMeta[] = [
  { value: "is", label: "Is", needsValue: true, valueMode: "single" },
  { value: "is_not", label: "Is not", needsValue: true, valueMode: "single" },
  {
    value: "is_any_of",
    label: "Is any of",
    needsValue: true,
    valueMode: "multi",
  },
  {
    value: "is_none_of",
    label: "Is none of",
    needsValue: true,
    valueMode: "multi",
  },
  { value: "is_empty", label: "Is empty", needsValue: false },
  { value: "is_not_empty", label: "Is not empty", needsValue: false },
]

export const BOOLEAN_OPERATORS: OperatorMeta[] = [
  { value: "is_true", label: "Yes", needsValue: false },
  { value: "is_false", label: "No", needsValue: false },
]

export const DATE_OPERATORS: OperatorMeta[] = [
  { value: "on", label: "On", needsValue: true, valueMode: "date" },
  { value: "before", label: "Before", needsValue: true, valueMode: "date" },
  { value: "after", label: "After", needsValue: true, valueMode: "date" },
  {
    value: "between",
    label: "Between",
    needsValue: true,
    valueMode: "date_range",
  },
  { value: "last_7_days", label: "Last 7 days", needsValue: false },
  { value: "last_30_days", label: "Last 30 days", needsValue: false },
  { value: "is_empty", label: "Is empty", needsValue: false },
  { value: "is_not_empty", label: "Is not empty", needsValue: false },
]

export const NUMBER_OPERATORS: OperatorMeta[] = [
  { value: "equals", label: "Equals", needsValue: true, valueMode: "number" },
  {
    value: "not_equals",
    label: "Does not equal",
    needsValue: true,
    valueMode: "number",
  },
  { value: "gt", label: "Greater than", needsValue: true, valueMode: "number" },
  { value: "gte", label: "At least", needsValue: true, valueMode: "number" },
  { value: "lt", label: "Less than", needsValue: true, valueMode: "number" },
  { value: "lte", label: "At most", needsValue: true, valueMode: "number" },
  {
    value: "between",
    label: "Between",
    needsValue: true,
    valueMode: "number_range",
  },
  { value: "is_empty", label: "Is empty", needsValue: false },
  { value: "is_not_empty", label: "Is not empty", needsValue: false },
]

export function getOperatorsForField<T>(
  field: FilterFieldConfig<T>
): OperatorMeta[] {
  let ops: OperatorMeta[]
  switch (field.type) {
    case "text":
      ops = TEXT_OPERATORS
      break
    case "number":
      ops = NUMBER_OPERATORS
      break
    case "select":
    case "multiselect":
      ops = CATEGORICAL_OPERATORS
      break
    case "boolean":
      ops = BOOLEAN_OPERATORS
      break
    case "date":
      ops = DATE_OPERATORS
      break
  }
  if (field.allowEmptyChecks === false) {
    ops = ops.filter(
      (o) => o.value !== "is_empty" && o.value !== "is_not_empty"
    )
  }
  return ops
}

export function getOperatorMeta<T>(
  field: FilterFieldConfig<T> | undefined,
  operator: FilterOperator
): OperatorMeta | undefined {
  if (!field) return undefined
  return getOperatorsForField(field).find((o) => o.value === operator)
}

export function getDefaultOperatorForField<T>(
  field: FilterFieldConfig<T>
): FilterOperator {
  if (field.defaultOperator) return field.defaultOperator
  switch (field.type) {
    case "text":
      return "contains"
    case "number":
      return "gte"
    case "select":
    case "multiselect":
      return "is_any_of"
    case "boolean":
      return "is_true"
    case "date":
      return "on"
  }
}

export function getDefaultValueForOperator<T>(
  field: FilterFieldConfig<T>,
  operator: FilterOperator
): FilterRuleValue {
  const meta = getOperatorMeta(field, operator)
  if (!meta || !meta.needsValue) return ""
  if (meta.valueMode === "multi") return []
  if (meta.valueMode === "date_range") return { from: "", to: "" }
  if (meta.valueMode === "number_range") return { min: "", max: "" }
  return ""
}

export function createBlankRule(id?: string): FilterRule {
  return {
    id: id ?? `flt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fieldKey: "",
    operator: "contains",
    value: "",
  }
}

export function createSeededRuleForField<T>(
  field: FilterFieldConfig<T>,
  id?: string
): FilterRule {
  if (field.type === "boolean") {
    return {
      id: id ?? `flt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fieldKey: field.key,
      operator: "is",
      value: "",
    }
  }
  const operator = getDefaultOperatorForField(field)
  return {
    id: id ?? `flt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fieldKey: field.key,
    operator,
    value: getDefaultValueForOperator(field, operator),
  }
}

export function isDateRangeValue(
  value: FilterRuleValue
): value is DateRangeFilterValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "from" in value &&
    "to" in value
  )
}

export function isNumberRangeValue(
  value: FilterRuleValue
): value is NumberRangeFilterValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "min" in value &&
    "max" in value
  )
}

export function hasRuleValue<T>(
  rule: FilterRule,
  field: FilterFieldConfig<T> | undefined
): boolean {
  if (!rule.fieldKey || !field) return false
  const meta = getOperatorMeta(field, rule.operator)
  if (!meta) return false
  if (!meta.needsValue) return true
  if (meta.valueMode === "multi") {
    return Array.isArray(rule.value) && rule.value.length > 0
  }
  if (meta.valueMode === "date_range") {
    return (
      isDateRangeValue(rule.value) &&
      rule.value.from.trim().length > 0 &&
      rule.value.to.trim().length > 0
    )
  }
  if (meta.valueMode === "number_range") {
    return (
      isNumberRangeValue(rule.value) &&
      (rule.value.min.trim().length > 0 || rule.value.max.trim().length > 0)
    )
  }
  return typeof rule.value === "string" && rule.value.trim().length > 0
}

/**
 * Validates a filter row during Apply.
 * Untouched completely blank rows (no field selected) are ignored without error.
 */
export function validateFilterRule<T>(
  rule: FilterRule,
  fields: FilterFieldConfig<T>[],
  isPinnedInDraft: boolean
): string | null {
  if (!rule.fieldKey) return null
  const field = fields.find((f) => f.key === rule.fieldKey)
  if (!field) return "Select a valid attribute"
  const meta = getOperatorMeta(field, rule.operator)
  if (!meta) {
    if (field.type === "boolean") {
      return isPinnedInDraft ? null : "Select Yes or No"
    }
    return "Select a valid operator"
  }

  if (!meta.needsValue) return null

  // Allow pinning a field without a value so it becomes an editable quick-filter shortcut.
  if (isPinnedInDraft && !hasRuleValue(rule, field)) {
    if (
      meta.valueMode === "date_range" &&
      isDateRangeValue(rule.value) &&
      (rule.value.from.trim() || rule.value.to.trim())
    ) {
      return "Enter both start and end dates"
    }
    return null
  }

  if (meta.valueMode === "multi") {
    if (!Array.isArray(rule.value) || rule.value.length === 0) {
      return "Select at least one value"
    }
    return null
  }

  if (meta.valueMode === "date_range") {
    if (
      !isDateRangeValue(rule.value) ||
      !rule.value.from.trim() ||
      !rule.value.to.trim()
    ) {
      return "Select both start and end dates"
    }
    if (rule.value.from > rule.value.to) {
      return "Start date must be on or before end date"
    }
    return null
  }

  if (meta.valueMode === "number_range") {
    if (
      !isNumberRangeValue(rule.value) ||
      (!rule.value.min.trim() && !rule.value.max.trim())
    ) {
      return "Enter a minimum or maximum value"
    }
    const minNum = rule.value.min.trim() ? Number(rule.value.min) : null
    const maxNum = rule.value.max.trim() ? Number(rule.value.max) : null
    if (minNum !== null && Number.isNaN(minNum)) return "Enter a valid minimum"
    if (maxNum !== null && Number.isNaN(maxNum)) return "Enter a valid maximum"
    if (minNum !== null && maxNum !== null && minNum > maxNum) {
      return "Minimum must be less than or equal to maximum"
    }
    return null
  }

  if (typeof rule.value !== "string" || !rule.value.trim()) {
    return meta.valueMode === "date"
      ? "Select a date"
      : meta.valueMode === "number"
        ? "Enter a number"
        : "Enter a value"
  }

  if (meta.valueMode === "number" && Number.isNaN(Number(rule.value))) {
    return "Enter a valid number"
  }

  if (meta.valueMode === "date" && parseMixedDate(rule.value) === null) {
    return "Enter a valid date"
  }

  return null
}

/* ==================== MIXED DATE PARSING ==================== */

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
}

function toDayStartLocal(year: number, monthIndex: number, day: number): number {
  return new Date(year, monthIndex, day, 0, 0, 0, 0).getTime()
}

/**
 * Parses mixed date strings used across VezaOne catalog records:
 * - "2026-12-13" (ISO date input)
 * - "12 Sep 2026" / "13 Dec 2026" (DD MMM YYYY)
 * - "Nov 22, 2026" / "November 22, 2026" (MMM DD, YYYY)
 * - "Nov 2026" (MMM YYYY -> first day of month)
 * - "Just now", "Today", "Yesterday", "N days ago"
 */
export function parseMixedDate(
  raw: unknown,
  now: Date = new Date()
): number | null {
  if (typeof raw !== "string") return null
  const text = raw.trim()
  if (!text) return null

  const lower = text.toLowerCase()
  const todayStart = toDayStartLocal(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  )

  if (lower === "just now" || lower.startsWith("today")) {
    return todayStart
  }
  if (lower.startsWith("yesterday")) {
    return todayStart - 86_400_000
  }
  const relMatch = lower.match(/^(\d+)\s+days?\s+ago$/)
  if (relMatch) {
    return todayStart - Number(relMatch[1]) * 86_400_000
  }

  // ISO: YYYY-MM-DD
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) {
    const y = Number(isoMatch[1])
    const m = Number(isoMatch[2]) - 1
    const d = Number(isoMatch[3])
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return toDayStartLocal(y, m, d)
    }
  }

  // DD MMM YYYY (e.g. "12 Sep 2026")
  const dmyMatch = text.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/)
  if (dmyMatch) {
    const d = Number(dmyMatch[1])
    const m = MONTH_MAP[dmyMatch[2].toLowerCase()]
    const y = Number(dmyMatch[3])
    if (m !== undefined && d >= 1 && d <= 31) {
      return toDayStartLocal(y, m, d)
    }
  }

  // MMM DD, YYYY (e.g. "Nov 22, 2026")
  const mdyMatch = text.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/)
  if (mdyMatch) {
    const m = MONTH_MAP[mdyMatch[1].toLowerCase()]
    const d = Number(mdyMatch[2])
    const y = Number(mdyMatch[3])
    if (m !== undefined && d >= 1 && d <= 31) {
      return toDayStartLocal(y, m, d)
    }
  }

  // MMM YYYY (e.g. "Nov 2026")
  const myMatch = text.match(/^([A-Za-z]+)\s+(\d{4})$/)
  if (myMatch) {
    const m = MONTH_MAP[myMatch[1].toLowerCase()]
    const y = Number(myMatch[2])
    if (m !== undefined) {
      return toDayStartLocal(y, m, 1)
    }
  }

  const fallback = Date.parse(text)
  if (!Number.isNaN(fallback)) {
    const dt = new Date(fallback)
    return toDayStartLocal(dt.getFullYear(), dt.getMonth(), dt.getDate())
  }

  return null
}

/* ==================== RULE EVALUATION ==================== */

function toNormalizedString(val: unknown): string {
  if (val === null || val === undefined) return ""
  return String(val).trim()
}

function isRowValueEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true
  if (Array.isArray(val)) return val.filter(Boolean).length === 0
  return String(val).trim().length === 0
}

export function evaluateFilterRule<T>(
  row: T,
  rule: FilterRule,
  field: FilterFieldConfig<T>,
  now: Date = new Date()
): boolean {
  if (!hasRuleValue(rule, field)) return true

  const raw = field.getValue(row)
  const op = rule.operator

  if (op === "is_empty") return isRowValueEmpty(raw)
  if (op === "is_not_empty") return !isRowValueEmpty(raw)

  if (field.type === "boolean") {
    const boolVal = Boolean(raw)
    return op === "is_true" ? boolVal : !boolVal
  }

  if (field.type === "date") {
    const rowDay = parseMixedDate(raw, now)
    if (rowDay === null) return false

    const todayStart = toDayStartLocal(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    )

    if (op === "last_7_days") {
      return rowDay >= todayStart - 6 * 86_400_000 && rowDay <= todayStart
    }
    if (op === "last_30_days") {
      return rowDay >= todayStart - 29 * 86_400_000 && rowDay <= todayStart
    }
    if (op === "between") {
      if (!isDateRangeValue(rule.value)) return true
      const fromDay = parseMixedDate(rule.value.from, now)
      const toDay = parseMixedDate(rule.value.to, now)
      if (fromDay === null || toDay === null) return true
      return rowDay >= fromDay && rowDay <= toDay
    }
    const targetDay = parseMixedDate(rule.value, now)
    if (targetDay === null) return true
    if (op === "on") return rowDay === targetDay
    if (op === "before") return rowDay < targetDay
    if (op === "after") return rowDay > targetDay
    return true
  }

  if (field.type === "number") {
    const rowNum =
      typeof raw === "number"
        ? raw
        : typeof raw === "string" && raw.trim() !== ""
          ? Number(raw)
          : NaN
    if (Number.isNaN(rowNum)) return false
    if (op === "between") {
      if (!isNumberRangeValue(rule.value)) return true
      const minNum = rule.value.min.trim() ? Number(rule.value.min) : null
      const maxNum = rule.value.max.trim() ? Number(rule.value.max) : null
      if (minNum !== null && !Number.isNaN(minNum) && rowNum < minNum) {
        return false
      }
      if (maxNum !== null && !Number.isNaN(maxNum) && rowNum > maxNum) {
        return false
      }
      return true
    }
    const targetNum = Number(rule.value)
    if (Number.isNaN(targetNum)) return true
    switch (op) {
      case "equals":
        return rowNum === targetNum
      case "not_equals":
        return rowNum !== targetNum
      case "gt":
        return rowNum > targetNum
      case "gte":
        return rowNum >= targetNum
      case "lt":
        return rowNum < targetNum
      case "lte":
        return rowNum <= targetNum
      default:
        return true
    }
  }

  if (field.type === "text") {
    const rowStr = toNormalizedString(raw).toLowerCase()
    const target = toNormalizedString(rule.value).toLowerCase()
    if (!target) return true
    switch (op) {
      case "contains":
        return rowStr.includes(target)
      case "does_not_contain":
        return !rowStr.includes(target)
      case "equals":
        return rowStr === target
      case "not_equals":
        return rowStr !== target
      case "starts_with":
        return rowStr.startsWith(target)
      case "ends_with":
        return rowStr.endsWith(target)
      default:
        return true
    }
  }

  // select / multiselect categorical matching
  const rowList = Array.isArray(raw)
    ? raw.map((item) => toNormalizedString(item).toLowerCase()).filter(Boolean)
    : (() => {
        const s = toNormalizedString(raw).toLowerCase()
        return s ? [s] : []
      })()

  if (op === "is" || op === "is_not") {
    const target = toNormalizedString(rule.value).toLowerCase()
    if (!target) return true
    const hasMatch = rowList.includes(target)
    return op === "is" ? hasMatch : !hasMatch
  }

  if (op === "is_any_of" || op === "is_none_of") {
    const targets = Array.isArray(rule.value)
      ? rule.value.map((v) => v.trim().toLowerCase()).filter(Boolean)
      : []
    if (targets.length === 0) return true
    const hasAny = targets.some((t) => rowList.includes(t))
    return op === "is_any_of" ? hasAny : !hasAny
  }

  return true
}

export function applyFilterRules<T>(
  rows: T[],
  rules: FilterRule[],
  fields: FilterFieldConfig<T>[]
): T[] {
  const fieldMap = new Map(fields.map((f) => [f.key, f]))
  const activeRules = rules.filter((r) =>
    hasRuleValue(r, fieldMap.get(r.fieldKey))
  )
  if (activeRules.length === 0) return rows
  const now = new Date()
  return rows.filter((row) =>
    activeRules.every((rule) => {
      const field = fieldMap.get(rule.fieldKey)
      return field ? evaluateFilterRule(row, rule, field, now) : true
    })
  )
}

export function countAppliedRules<T>(
  rules: FilterRule[],
  fields: FilterFieldConfig<T>[]
): number {
  const fieldMap = new Map(fields.map((f) => [f.key, f]))
  return rules.filter((r) => hasRuleValue(r, fieldMap.get(r.fieldKey))).length
}

export function formatRuleSummary<T>(
  rule: FilterRule,
  field: FilterFieldConfig<T>
): string {
  const opMeta = getOperatorMeta(field, rule.operator)
  const opLabel = opMeta?.label.toLowerCase() ?? rule.operator
  if (!opMeta?.needsValue) {
    return `${field.label} ${opLabel}`
  }
  const fmt = (v: string) => (field.formatValue ? field.formatValue(v) : v)
  if (Array.isArray(rule.value)) {
    const preview =
      rule.value.length <= 2
        ? rule.value.map(fmt).join(" or ")
        : `${fmt(rule.value[0])} +${rule.value.length - 1}`
    return `${field.label} ${opLabel} ${preview}`
  }
  if (isDateRangeValue(rule.value)) {
    return `${field.label} ${rule.value.from} – ${rule.value.to}`
  }
  if (isNumberRangeValue(rule.value)) {
    const min = rule.value.min.trim()
    const max = rule.value.max.trim()
    if (min && max) return `${field.label} ${min} – ${max}`
    if (min) return `${field.label} ≥ ${min}`
    return `${field.label} ≤ ${max}`
  }
  return `${field.label} ${opLabel} ${fmt(String(rule.value))}`
}

/* ==================== PERSISTENCE ==================== */

export function buildTablePrefsStorageKey(
  userKey: string,
  tableId: string
): string {
  const cleanUser = userKey.trim().toLowerCase() || "anonymous"
  return `vezaone:table-prefs:${cleanUser}:${tableId}`
}

export function sanitizeTablePreferences<T>(
  raw: Partial<TablePreferencesState> | null | undefined,
  defaults: TablePreferencesState,
  columns: TableColumnDef<T>[],
  filterFields: FilterFieldConfig<T>[],
  groupingOptions: TableGroupingOption<T>[],
  level: ConfigurableToolbarLevel = "advanced"
): TablePreferencesState {
  const capabilities = getToolbarCapabilities(level)

  // Simple level ignores all saved pins, hidden/reordered columns, and grouping
  // without mutating or deleting anything stored in localStorage.
  if (!capabilities.enablePersistence) {
    const defaultCols = buildDefaultColumnsPreferences(columns, defaults)
    return {
      pinnedFields: [],
      columnOrder: defaultCols.columnOrder,
      visibleColumns: defaultCols.visibleColumns,
      groupBy: "none",
    }
  }

  const validColKeys = new Set(columns.map((c) => c.key))
  const validFilterKeys = new Set(filterFields.map((f) => f.key))
  const validGroupKeys = new Set([
    "none",
    ...(capabilities.enableGrouping ? groupingOptions.map((g) => g.key) : []),
  ])

  const pinnedFields = capabilities.enablePins
    ? Array.from(
        new Set(
          (Array.isArray(raw?.pinnedFields)
            ? raw.pinnedFields
            : defaults.pinnedFields
          ).filter(
            (k): k is string => typeof k === "string" && validFilterKeys.has(k)
          )
        )
      )
    : []

  const orderedFromRaw =
    capabilities.enableColumnSettings && Array.isArray(raw?.columnOrder)
      ? Array.from(
          new Set(
            raw.columnOrder.filter(
              (k): k is string => typeof k === "string" && validColKeys.has(k)
            )
          )
        )
      : []
  const missingCols = columns
    .map((c) => c.key)
    .filter((k) => !orderedFromRaw.includes(k))
  const columnOrder =
    orderedFromRaw.length > 0
      ? [...orderedFromRaw, ...missingCols]
      : [...defaults.columnOrder]

  const visibleColumns: Record<string, boolean> = {}
  for (const col of columns) {
    if (col.locked) {
      visibleColumns[col.key] = true
    } else if (
      capabilities.enableColumnSettings &&
      raw?.visibleColumns &&
      typeof raw.visibleColumns[col.key] === "boolean"
    ) {
      visibleColumns[col.key] = raw.visibleColumns[col.key]
    } else {
      visibleColumns[col.key] = defaults.visibleColumns[col.key] ?? true
    }
  }

  const groupBy =
    capabilities.enableGrouping &&
    typeof raw?.groupBy === "string" &&
    validGroupKeys.has(raw.groupBy)
      ? raw.groupBy
      : capabilities.enableGrouping
        ? validGroupKeys.has(defaults.groupBy)
          ? defaults.groupBy
          : "none"
        : "none"

  return {
    pinnedFields,
    columnOrder,
    visibleColumns,
    groupBy,
  }
}

export function loadTablePreferences<T>(
  storageKey: string,
  defaults: TablePreferencesState,
  columns: TableColumnDef<T>[],
  filterFields: FilterFieldConfig<T>[],
  groupingOptions: TableGroupingOption<T>[],
  level: ConfigurableToolbarLevel = "advanced"
): TablePreferencesState {
  const fallback = sanitizeTablePreferences(
    null,
    defaults,
    columns,
    filterFields,
    groupingOptions,
    level
  )
  if (!getToolbarCapabilities(level).enablePersistence) {
    return fallback
  }
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return fallback
    }
    const text = window.localStorage.getItem(storageKey)
    if (!text) return fallback
    const parsed = JSON.parse(text) as Partial<TablePreferencesState>
    return sanitizeTablePreferences(
      parsed,
      defaults,
      columns,
      filterFields,
      groupingOptions,
      level
    )
  } catch {
    return fallback
  }
}

export function saveTablePreferences(
  storageKey: string,
  prefs: TablePreferencesState
): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return
    window.localStorage.setItem(storageKey, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}
