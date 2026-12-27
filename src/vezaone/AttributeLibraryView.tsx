import * as React from "react"
import { ArchiveIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  ATTRIBUTE_INPUT_TYPE_META,
  ATTRIBUTE_INPUT_TYPES,
  getAttributeUsage,
  type AttributeInputType,
  type ProductSpecHolder,
  type SpecAttributeDefinition,
  type SpecDefinitionStatus,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"
import { AttributeDrawer } from "@/src/vezaone/AttributeDrawer"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import {
  FilterSelect,
  TableFilterToolbar,
} from "@/src/vezaone/TableFilterToolbar"

interface AttributeLibraryViewProps {
  attributes: SpecAttributeDefinition[]
  templates: SpecTemplate[]
  products: ProductSpecHolder[]
  onSaveAttribute: (attr: SpecAttributeDefinition, isNew: boolean) => void
  onArchiveAttribute: (id: string) => void
  onDeleteAttribute: (id: string) => void
  createOpen?: boolean
  onCreateOpenChange?: (open: boolean) => void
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
}: AttributeLibraryViewProps) {
  const [search, setSearch] = React.useState("")
  const [typeFilter, setTypeFilter] = React.useState<string>("all")
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [internalCreateOpen, setInternalCreateOpen] = React.useState(false)
  const [editingAttr, setEditingAttr] =
    React.useState<SpecAttributeDefinition | null>(null)
  const [pendingDelete, setPendingDelete] =
    React.useState<SpecAttributeDefinition | null>(null)

  const createOpen = controlledCreateOpen ?? internalCreateOpen
  const setCreateOpen = controlledOnCreateOpenChange ?? setInternalCreateOpen

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return attributes.filter((attr) => {
      if (typeFilter !== "all" && attr.inputType !== (typeFilter as AttributeInputType)) {
        return false
      }
      if (statusFilter !== "all" && attr.status !== (statusFilter as SpecDefinitionStatus)) {
        return false
      }
      if (!q) return true
      return (
        attr.name.toLowerCase().includes(q) ||
        attr.key.toLowerCase().includes(q) ||
        attr.description.toLowerCase().includes(q) ||
        (attr.unit ?? "").toLowerCase().includes(q)
      )
    })
  }, [attributes, search, typeFilter, statusFilter])

  const hasFilters =
    Boolean(search.trim()) || typeFilter !== "all" || statusFilter !== "all"

  return (
    <>
      <Card className="overflow-hidden py-0 gap-0">
        <TableFilterToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search attribute name, key, or unit..."
          shownCount={filtered.length}
          totalCount={attributes.length}
          hasActiveFilters={hasFilters}
          onReset={() => {
            setSearch("")
            setTypeFilter("all")
            setStatusFilter("all")
          }}
          filters={
            <>
              <FilterSelect
                label="Input type"
                value={typeFilter}
                onValueChange={setTypeFilter}
                options={ATTRIBUTE_INPUT_TYPES.map((t) => ({
                  value: t,
                  label: ATTRIBUTE_INPUT_TYPE_META[t].shortLabel,
                }))}
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                onValueChange={setStatusFilter}
                options={[
                  { value: "Active", label: "Active" },
                  { value: "Draft", label: "Draft" },
                  { value: "Archived", label: "Archived" },
                ]}
              />
            </>
          }
        />

        {filtered.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <p className="font-heading text-base font-medium">
              No attributes match the current filter
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-md">
              Clear your search or filters, or create a reusable attribute definition for your specification templates.
            </p>
            <div className="flex items-center gap-3 mt-5">
              {hasFilters && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("")
                    setTypeFilter("all")
                    setStatusFilter("all")
                  }}
                >
                  Reset filters
                </Button>
              )}
              <Button onClick={() => setCreateOpen(true)}>Add attribute</Button>
            </div>
          </CardContent>
        ) : (
          <div>
            <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
              <div className="col-span-4">Attribute</div>
              <div className="col-span-2">Input type</div>
              <div className="col-span-1">Unit</div>
              <div className="col-span-2">Usage</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            <div className="divide-y divide-border">
              {filtered.map((attr) => {
                const usage = getAttributeUsage(attr.id, templates, products)
                const isInUse =
                  usage.templateCount > 0 || usage.productCount > 0

                return (
                  <div
                    key={attr.id}
                    onClick={() => setEditingAttr(attr)}
                    className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0 lg:col-span-4">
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
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-1.5 lg:hidden tabular-nums">
                        <span>{ATTRIBUTE_INPUT_TYPE_META[attr.inputType].shortLabel}</span>
                        {attr.unit && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{attr.unit}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {usage.templateCount} tpl · {usage.productCount} prod
                        </span>
                        <span aria-hidden="true">·</span>
                        <StatusIndicator status={attr.status} />
                      </div>
                    </div>

                    <div className="hidden lg:block lg:col-span-2 text-xs text-foreground">
                      {ATTRIBUTE_INPUT_TYPE_META[attr.inputType].shortLabel}
                    </div>

                    <div className="hidden lg:block lg:col-span-1 text-xs text-muted-foreground tabular-nums">
                      {attr.unit ?? "—"}
                    </div>

                    <div className="hidden lg:flex lg:col-span-2 flex-col text-xs text-muted-foreground tabular-nums">
                      <span>
                        {usage.templateCount} template
                        {usage.templateCount === 1 ? "" : "s"}
                      </span>
                      <span>
                        {usage.productCount} product
                        {usage.productCount === 1 ? "" : "s"}
                      </span>
                    </div>

                    <div className="hidden lg:block lg:col-span-1">
                      <StatusIndicator status={attr.status} />
                    </div>

                    <div className="lg:col-span-2 flex items-center justify-end gap-1">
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
                              `Cannot delete "${attr.name}" while used in ${usage.templateCount} template(s) or ${usage.productCount} product(s). Archive it instead.`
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
                  </div>
                )
              })}
            </div>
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
