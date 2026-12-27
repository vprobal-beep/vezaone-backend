import * as React from "react"
import { ArchiveIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import {
  ATTRIBUTE_INPUT_TYPE_META,
  ATTRIBUTE_INPUT_TYPES,
  getAttributeUsage,
  type ProductSpecHolder,
  type SpecAttributeDefinition,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"
import { AttributeDrawer } from "@/src/vezaone/AttributeDrawer"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import {
  DEFAULT_TABLE_USER_KEY,
  type FilterFieldConfig,
  type TableColumnDef,
  type TableGroupingOption,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import {
  ConfigurableGroupHeader,
  ConfigurableGroupStrip,
  ConfigurableTableToolbar,
} from "@/src/vezaone/ConfigurableTableToolbar"
import { useConfigurableTableState } from "@/src/vezaone/useConfigurableTable"

const TABLE_ID = "taxonomy-attribute-library"

interface AttributeRow extends SpecAttributeDefinition {
  usageTemplateCount: number
  usageProductCount: number
  hasOptions: boolean
}

interface AttributeLibraryViewProps {
  attributes: SpecAttributeDefinition[]
  templates: SpecTemplate[]
  products: ProductSpecHolder[]
  onSaveAttribute: (attr: SpecAttributeDefinition, isNew: boolean) => void
  onArchiveAttribute: (id: string) => void
  onDeleteAttribute: (id: string) => void
  createOpen?: boolean
  onCreateOpenChange?: (open: boolean) => void
  currentUserKey?: string
}

const ATTRIBUTE_FILTER_FIELDS: FilterFieldConfig<AttributeRow>[] = [
  {
    key: "inputType",
    label: "Input type",
    type: "select",
    getValue: (r) => r.inputType,
    getOptions: () =>
      ATTRIBUTE_INPUT_TYPES.map((t) => ({
        value: t,
        label: ATTRIBUTE_INPUT_TYPE_META[t].shortLabel,
      })),
    formatValue: (v) =>
      ATTRIBUTE_INPUT_TYPE_META[v as keyof typeof ATTRIBUTE_INPUT_TYPE_META]
        ?.shortLabel ?? v,
    allowEmptyChecks: false,
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    getValue: (r) => r.status,
    getOptions: () => [
      { value: "Active", label: "Active" },
      { value: "Draft", label: "Draft" },
      { value: "Archived", label: "Archived" },
    ],
    allowEmptyChecks: false,
  },
  {
    key: "name",
    label: "Attribute name",
    type: "text",
    getValue: (r) => r.name,
  },
  {
    key: "key",
    label: "Attribute key",
    type: "text",
    getValue: (r) => r.key,
  },
  {
    key: "unit",
    label: "Unit",
    type: "text",
    getValue: (r) => r.unit ?? "",
  },
  {
    key: "description",
    label: "Description",
    type: "text",
    getValue: (r) => r.description,
  },
  {
    key: "hasOptions",
    label: "Has options",
    type: "boolean",
    getValue: (r) => r.hasOptions,
  },
  {
    key: "usageTemplateCount",
    label: "Templates used",
    type: "number",
    getValue: (r) => r.usageTemplateCount,
  },
  {
    key: "usageProductCount",
    label: "Products used",
    type: "number",
    getValue: (r) => r.usageProductCount,
  },
  {
    key: "updatedAt",
    label: "Updated",
    type: "date",
    getValue: (r) => r.updatedAt,
  },
]

const ATTRIBUTE_COLUMNS: TableColumnDef<AttributeRow>[] = [
  {
    key: "attribute",
    label: "Attribute",
    header: "Attribute",
    locked: true,
    gridTemplate: "minmax(220px, 2.5fr)",
    render: (attr) => (
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-medium text-foreground truncate">
          {attr.name}
        </span>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
          <span className="font-mono text-[11px]">{attr.key}</span>
          {attr.options && attr.options.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {attr.options.length} options
              </span>
            </>
          )}
        </div>
      </div>
    ),
  },
  {
    key: "inputType",
    label: "Input type",
    header: "Input type",
    gridTemplate: "minmax(120px, 1.2fr)",
    render: (attr) => (
      <span className="text-xs text-foreground">
        {ATTRIBUTE_INPUT_TYPE_META[attr.inputType].shortLabel}
      </span>
    ),
  },
  {
    key: "unit",
    label: "Unit",
    header: "Unit",
    gridTemplate: "minmax(72px, 0.7fr)",
    render: (attr) => (
      <span className="text-xs text-muted-foreground tabular-nums">
        {attr.unit ?? "—"}
      </span>
    ),
  },
  {
    key: "usage",
    label: "Usage",
    header: "Usage",
    gridTemplate: "minmax(110px, 1.1fr)",
    render: (attr) => (
      <div className="flex flex-col text-xs text-muted-foreground tabular-nums">
        <span>
          {attr.usageTemplateCount} template
          {attr.usageTemplateCount === 1 ? "" : "s"}
        </span>
        <span>
          {attr.usageProductCount} product
          {attr.usageProductCount === 1 ? "" : "s"}
        </span>
      </div>
    ),
  },
  {
    key: "status",
    label: "Status",
    header: "Status",
    gridTemplate: "minmax(92px, 0.9fr)",
    render: (attr) => <StatusIndicator status={attr.status} />,
  },
  {
    key: "updatedAt",
    label: "Updated",
    header: "Updated",
    defaultVisible: false,
    gridTemplate: "minmax(100px, 0.9fr)",
    render: (attr) => (
      <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
        {attr.updatedAt}
      </span>
    ),
  },
]

const ATTRIBUTE_GROUPING_OPTIONS: TableGroupingOption<AttributeRow>[] = [
  {
    key: "inputType",
    label: "Input type",
    getGroupValue: (r) => r.inputType,
    formatGroupLabel: (k) =>
      ATTRIBUTE_INPUT_TYPE_META[k as keyof typeof ATTRIBUTE_INPUT_TYPE_META]
        ?.shortLabel ?? k,
  },
  {
    key: "status",
    label: "Status",
    getGroupValue: (r) => r.status,
  },
  {
    key: "hasOptions",
    label: "Has options",
    getGroupValue: (r) => (r.hasOptions ? "With options" : "No options"),
  },
]

const DEFAULT_PREFERENCES: TablePreferencesState = {
  pinnedFields: ["inputType", "status"],
  columnOrder: ATTRIBUTE_COLUMNS.map((c) => c.key),
  visibleColumns: Object.fromEntries(
    ATTRIBUTE_COLUMNS.map((c) => [c.key, c.defaultVisible !== false])
  ),
  groupBy: "none",
}

export function AttributeLibraryView({
  attributes,
  templates,
  products,
  onSaveAttribute,
  onArchiveAttribute,
  onDeleteAttribute,
  createOpen: controlledCreateOpen,
  onCreateOpenChange: controlledOnCreateOpenChange,
  currentUserKey = DEFAULT_TABLE_USER_KEY,
}: AttributeLibraryViewProps) {
  const [internalCreateOpen, setInternalCreateOpen] = React.useState(false)
  const [editingAttr, setEditingAttr] =
    React.useState<SpecAttributeDefinition | null>(null)
  const [pendingDelete, setPendingDelete] =
    React.useState<SpecAttributeDefinition | null>(null)

  const createOpen = controlledCreateOpen ?? internalCreateOpen
  const setCreateOpen = controlledOnCreateOpenChange ?? setInternalCreateOpen

  const enrichedRows = React.useMemo<AttributeRow[]>(
    () =>
      attributes.map((attr) => {
        const usage = getAttributeUsage(attr.id, templates, products)
        return {
          ...attr,
          usageTemplateCount: usage.templateCount,
          usageProductCount: usage.productCount,
          hasOptions: Boolean(attr.options && attr.options.length > 0),
        }
      }),
    [attributes, templates, products]
  )

  const searchPredicate = React.useCallback(
    (attr: AttributeRow, q: string) =>
      attr.name.toLowerCase().includes(q) ||
      attr.key.toLowerCase().includes(q) ||
      attr.description.toLowerCase().includes(q) ||
      (attr.unit ?? "").toLowerCase().includes(q),
    []
  )

  const table = useConfigurableTableState<AttributeRow>({
    tableId: TABLE_ID,
    currentUserKey,
    level: "advanced",
    rows: enrichedRows,
    fields: ATTRIBUTE_FILTER_FIELDS,
    columns: ATTRIBUTE_COLUMNS,
    groupingOptions: ATTRIBUTE_GROUPING_OPTIONS,
    defaultPreferences: DEFAULT_PREFERENCES,
    searchPredicate,
  })

  const gridStyle = React.useMemo(
    () => table.buildGridStyle("112px"),
    [table]
  )

  function renderActions(attr: AttributeRow) {
    const isInUse = attr.usageTemplateCount > 0 || attr.usageProductCount > 0
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation()
            setEditingAttr(attr)
          }}
          aria-label={`Edit ${attr.name}`}
        >
          <PencilIcon className="size-3.5" />
        </Button>

        {attr.status !== "Archived" && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            onClick={(e) => {
              e.stopPropagation()
              onArchiveAttribute(attr.id)
            }}
            aria-label={`Archive ${attr.name}`}
            title="Archive attribute"
          >
            <ArchiveIcon className="size-3.5" />
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation()
            if (isInUse) {
              toast.error(
                `Cannot delete "${attr.name}" while used in ${attr.usageTemplateCount} template(s) or ${attr.usageProductCount} product(s). Archive it instead.`
              )
              return
            }
            setPendingDelete(attr)
          }}
          aria-label={`Delete ${attr.name}`}
          title={
            isInUse
              ? "In use — archive instead of deleting"
              : "Delete unused attribute"
          }
        >
          <Trash2Icon className="size-3.5" />
        </Button>
      </div>
    )
  }

  function renderRow(attr: AttributeRow) {
    return (
      <div
        key={attr.id}
        onClick={() => setEditingAttr(attr)}
        className="hover:bg-muted/35 transition-colors cursor-pointer"
      >
        {/* Mobile stacked card */}
        <div className="flex flex-col gap-3 p-4 lg:hidden">
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-foreground">
              {attr.name}
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
              <span className="font-mono text-[11px]">{attr.key}</span>
              {attr.options && attr.options.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {attr.options.length} options
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-1.5 tabular-nums">
              <span>{ATTRIBUTE_INPUT_TYPE_META[attr.inputType].shortLabel}</span>
              {attr.unit && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{attr.unit}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {attr.usageTemplateCount} tpl · {attr.usageProductCount} prod
              </span>
              <span aria-hidden="true">·</span>
              <StatusIndicator status={attr.status} />
            </div>
          </div>
          {renderActions(attr)}
        </div>

        {/* Desktop dynamic CSS grid row */}
        <div
          style={gridStyle}
          className="hidden lg:grid items-center gap-3 px-4 py-3.5"
        >
          {table.visibleColumns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "min-w-0",
                col.align === "right" && "text-right",
                col.className
              )}
            >
              {col.render(attr)}
            </div>
          ))}
          <div className="min-w-0 text-right">{renderActions(attr)}</div>
        </div>
      </div>
    )
  }

  return (
    <>
      <Card className="overflow-hidden py-0 gap-0">
        <ConfigurableTableToolbar<AttributeRow>
          level={table.level}
          fields={ATTRIBUTE_FILTER_FIELDS}
          allRows={enrichedRows}
          appliedRules={table.appliedRules}
          onApplyRules={table.handleApplyRules}
          onUpdatePinnedRule={table.handleUpdatePinnedRule}
          onRemoveRule={table.handleRemoveRule}
          onClearFilters={table.handleClearFilters}
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search attribute name, key, or unit..."
          shownCount={table.filteredRows.length}
          totalCount={enrichedRows.length}
          entitySingular="attribute"
          entityPlural="attributes"
          preferences={table.preferences}
          defaultPreferences={DEFAULT_PREFERENCES}
          columns={ATTRIBUTE_COLUMNS}
          groupingOptions={ATTRIBUTE_GROUPING_OPTIONS}
          onSavePreferences={table.persistPreferences}
        />

        {table.activeGroupingOption &&
          table.groupedRows &&
          table.groupedRows.length > 0 && (
            <ConfigurableGroupStrip
              groupLabel={table.activeGroupingOption.label}
              groupCount={table.groupedRows.length}
              allCollapsed={table.allGroupsCollapsed}
              onToggleAll={table.toggleAllGroupsCollapsed}
              onClearGrouping={() =>
                table.persistPreferences({
                  ...table.preferences,
                  groupBy: "none",
                })
              }
            />
          )}

        {table.filteredRows.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <p className="font-heading text-base font-medium">
              No attributes match the current filter
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-md">
              Clear your search or filters, or create a reusable attribute definition for your specification templates.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {table.isFiltered && (
                <Button variant="outline" onClick={table.handleClearFilters}>
                  Clear filters
                </Button>
              )}
              <Button onClick={() => setCreateOpen(true)}>Add attribute</Button>
            </div>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <div
              style={gridStyle}
              className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
            >
              {table.visibleColumns.map((col) => (
                <div
                  key={col.key}
                  className={cn(
                    "min-w-0 truncate",
                    col.align === "right" && "text-right",
                    col.headerClassName
                  )}
                >
                  {col.header}
                </div>
              ))}
              <div className="text-right">Actions</div>
            </div>

            {table.groupedRows ? (
              <div className="divide-y divide-border">
                {table.groupedRows.map((group) => {
                  const collapsed = Boolean(table.collapsedGroups[group.key])
                  return (
                    <div key={group.key}>
                      <ConfigurableGroupHeader
                        label={group.label}
                        count={group.rows.length}
                        collapsed={collapsed}
                        onToggle={() => table.toggleGroupCollapsed(group.key)}
                      />
                      {!collapsed && (
                        <div className="divide-y divide-border border-t border-border/70">
                          {group.rows.map(renderRow)}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {table.filteredRows.map(renderRow)}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Create Attribute Drawer */}
      <AttributeDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        mode="create"
        attributes={attributes}
        templates={templates}
        products={products}
        onSave={(created) => {
          onSaveAttribute(created, true)
        }}
      />

      {/* Edit Attribute Drawer */}
      <AttributeDrawer
        open={editingAttr !== null}
        onOpenChange={(open) => {
          if (!open) setEditingAttr(null)
        }}
        mode="edit"
        initialAttribute={editingAttr}
        attributes={attributes}
        templates={templates}
        products={products}
        onSave={(updated) => {
          onSaveAttribute(updated, false)
          setEditingAttr(null)
        }}
        onArchive={(id) => {
          onArchiveAttribute(id)
          setEditingAttr(null)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title="Delete attribute?"
        description={
          pendingDelete ? (
            <>
              Permanently delete unused attribute{" "}
              <span className="font-semibold text-[#081b49]">
                {pendingDelete.name}
              </span>{" "}
              from the Attribute Library?
            </>
          ) : (
            ""
          )
        }
        confirmLabel="Delete attribute"
        onConfirm={() => {
          if (!pendingDelete) return
          onDeleteAttribute(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </>
  )
}
