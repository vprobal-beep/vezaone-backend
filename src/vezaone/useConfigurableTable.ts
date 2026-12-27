import * as React from "react"

import {
  applyFilterRules,
  buildTablePrefsStorageKey,
  countAppliedRules,
  getToolbarCapabilities,
  loadTablePreferences,
  sanitizeTablePreferences,
  saveTablePreferences,
  type ConfigurableToolbarLevel,
  type FilterFieldConfig,
  type FilterRule,
  type TableColumnDef,
  type TableGroupingOption,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"

export interface ConfigurableGroupBucket<T> {
  key: string
  label: string
  rows: T[]
}

export interface UseConfigurableTableStateOptions<T> {
  tableId: string
  currentUserKey: string
  rows: T[]
  fields: FilterFieldConfig<T>[]
  columns: TableColumnDef<T>[]
  groupingOptions: TableGroupingOption<T>[]
  defaultPreferences: TablePreferencesState
  searchPredicate: (row: T, normalizedQuery: string) => boolean
  /** Toolbar configuration level controlling available filter, grouping, and column features. */
  level?: ConfigurableToolbarLevel
  /** Field keys exposed as fixed quick-filter dropdowns when `level === "simple"`. */
  simpleFilterKeys?: string[]
  /** Optional extra check when rows depend on parent/child context (e.g. category tree). */
  onClearExtra?: () => void
}

export function useConfigurableTableState<T>({
  tableId,
  currentUserKey,
  rows,
  fields,
  columns,
  groupingOptions,
  defaultPreferences,
  searchPredicate,
  level = "advanced",
  simpleFilterKeys,
}: UseConfigurableTableStateOptions<T>) {
  const capabilities = React.useMemo(
    () => getToolbarCapabilities(level),
    [level]
  )

  const simpleFilterKeyList = React.useMemo(
    () => simpleFilterKeys ?? [],
    [simpleFilterKeys]
  )
  const simpleFilterKeySet = React.useMemo(
    () => new Set(simpleFilterKeyList),
    [simpleFilterKeyList]
  )

  const storageKey = React.useMemo(
    () => buildTablePrefsStorageKey(currentUserKey, tableId),
    [currentUserKey, tableId]
  )

  const [preferences, setPreferences] = React.useState<TablePreferencesState>(
    () =>
      loadTablePreferences(
        storageKey,
        defaultPreferences,
        columns,
        fields,
        groupingOptions,
        level
      )
  )

  React.useEffect(() => {
    setPreferences(
      loadTablePreferences(
        storageKey,
        defaultPreferences,
        columns,
        fields,
        groupingOptions,
        level
      )
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, level])

  const persistPreferences = React.useCallback(
    (next: TablePreferencesState) => {
      if (!capabilities.enablePersistence) {
        return
      }
      const sanitized = sanitizeTablePreferences(
        next,
        defaultPreferences,
        columns,
        fields,
        groupingOptions,
        level
      )
      setPreferences(sanitized)
      saveTablePreferences(storageKey, sanitized)
    },
    [
      capabilities.enablePersistence,
      defaultPreferences,
      columns,
      fields,
      groupingOptions,
      level,
      storageKey,
    ]
  )

  const [search, setSearch] = React.useState("")
  const [appliedRules, setAppliedRules] = React.useState<FilterRule[]>([])
  const [collapsedGroups, setCollapsedGroups] = React.useState<
    Record<string, boolean>
  >({})

  // Enforce level-permitted rules so hidden/unsupported rules never apply
  const effectiveAppliedRules = React.useMemo(() => {
    if (capabilities.enableAdvancedFilters) {
      return appliedRules
    }
    return appliedRules.filter((r) => simpleFilterKeySet.has(r.fieldKey))
  }, [capabilities.enableAdvancedFilters, appliedRules, simpleFilterKeySet])

  const handleApplyRules = React.useCallback(
    (nextRules: FilterRule[], nextPinnedFields: string[]) => {
      if (!capabilities.enableAdvancedFilters) return
      setAppliedRules(nextRules)
      persistPreferences({
        ...preferences,
        pinnedFields: capabilities.enablePins ? nextPinnedFields : [],
      })
    },
    [
      capabilities.enableAdvancedFilters,
      capabilities.enablePins,
      preferences,
      persistPreferences,
    ]
  )

  const handleUpdatePinnedRule = React.useCallback(
    (fieldKey: string, nextRule: FilterRule | null) => {
      if (level === "simple" && !simpleFilterKeySet.has(fieldKey)) {
        return
      }
      if (!capabilities.enablePins && level !== "simple") {
        return
      }
      setAppliedRules((prev) => {
        const others = prev.filter((r) => r.fieldKey !== fieldKey)
        return nextRule ? [...others, nextRule] : others
      })
    },
    [level, simpleFilterKeySet, capabilities.enablePins]
  )

  const handleRemoveRule = React.useCallback((ruleId: string) => {
    setAppliedRules((prev) => prev.filter((r) => r.id !== ruleId))
  }, [])

  const handleClearFilters = React.useCallback(() => {
    setSearch("")
    setAppliedRules([])
  }, [])

  const appliedCount = React.useMemo(
    () => countAppliedRules(effectiveAppliedRules, fields),
    [effectiveAppliedRules, fields]
  )

  const isFiltered = appliedCount > 0 || search.trim().length > 0

  const filteredRows = React.useMemo(() => {
    const byRules = applyFilterRules(rows, effectiveAppliedRules, fields)
    const q = search.trim().toLowerCase()
    if (!q) return byRules
    return byRules.filter((row) => searchPredicate(row, q))
  }, [rows, effectiveAppliedRules, fields, search, searchPredicate])

  const activeGroupingOption = React.useMemo(
    () =>
      capabilities.enableGrouping && preferences.groupBy !== "none"
        ? (groupingOptions.find((g) => g.key === preferences.groupBy) ?? null)
        : null,
    [capabilities.enableGrouping, preferences.groupBy, groupingOptions]
  )

  const groupedRows = React.useMemo<ConfigurableGroupBucket<T>[] | null>(() => {
    if (!capabilities.enableGrouping || !activeGroupingOption) return null
    const map = new Map<string, T[]>()
    for (const row of filteredRows) {
      const key = activeGroupingOption.getGroupValue(row) || "Unspecified"
      const existing = map.get(key)
      if (existing) {
        existing.push(row)
      } else {
        map.set(key, [row])
      }
    }
    return Array.from(map.entries()).map(([key, bucketRows]) => ({
      key,
      label: activeGroupingOption.formatGroupLabel
        ? activeGroupingOption.formatGroupLabel(key)
        : key,
      rows: bucketRows,
    }))
  }, [capabilities.enableGrouping, activeGroupingOption, filteredRows])

  const allGroupsCollapsed = React.useMemo(
    () =>
      Boolean(
        groupedRows &&
          groupedRows.length > 0 &&
          groupedRows.every((g) => Boolean(collapsedGroups[g.key]))
      ),
    [groupedRows, collapsedGroups]
  )

  const toggleGroupCollapsed = React.useCallback((groupKey: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }))
  }, [])

  const toggleAllGroupsCollapsed = React.useCallback(() => {
    if (!groupedRows) return
    if (groupedRows.every((g) => Boolean(collapsedGroups[g.key]))) {
      setCollapsedGroups({})
    } else {
      setCollapsedGroups(
        Object.fromEntries(groupedRows.map((g) => [g.key, true]))
      )
    }
  }, [groupedRows, collapsedGroups])

  const visibleColumns = React.useMemo(() => {
    if (!capabilities.enableColumnSettings) {
      return columns.filter(
        (col) =>
          Boolean(col.locked) ||
          (defaultPreferences.visibleColumns[col.key] ??
            col.defaultVisible !== false)
      )
    }
    const map = new Map(columns.map((c) => [c.key, c]))
    return preferences.columnOrder
      .map((key) => map.get(key))
      .filter(
        (col): col is TableColumnDef<T> =>
          col !== undefined &&
          (Boolean(col.locked) || preferences.visibleColumns[col.key] !== false)
      )
  }, [
    capabilities.enableColumnSettings,
    columns,
    defaultPreferences.visibleColumns,
    preferences.columnOrder,
    preferences.visibleColumns,
  ])

  const buildGridStyle = React.useCallback(
    (actionsTemplate = "116px"): React.CSSProperties => ({
      gridTemplateColumns: [
        ...visibleColumns.map((col) => col.gridTemplate ?? "minmax(120px, 1fr)"),
        actionsTemplate,
      ].join(" "),
    }),
    [visibleColumns]
  )

  return {
    level,
    capabilities,
    simpleFilterKeys: simpleFilterKeyList,
    preferences,
    persistPreferences,
    search,
    setSearch,
    appliedRules: effectiveAppliedRules,
    appliedCount,
    isFiltered,
    filteredRows,
    activeGroupingOption,
    groupedRows,
    collapsedGroups,
    allGroupsCollapsed,
    toggleGroupCollapsed,
    toggleAllGroupsCollapsed,
    visibleColumns,
    buildGridStyle,
    handleApplyRules,
    handleUpdatePinnedRule,
    handleRemoveRule,
    handleClearFilters,
  }
}
