import * as React from "react"
import {
  AlertTriangleIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  GripVerticalIcon,
  PencilIcon,
  PlusIcon,
  SaveIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { TabCount } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  ATTRIBUTE_INPUT_TYPE_META,
  CERTIFICATION_STANDARDS,
  getTemplateAssignments,
  getTemplateProductCount,
  type CertificationStandard,
  type ProductSpecHolder,
  type SpecAttributeDefinition,
  type SpecDefinitionStatus,
  type SpecTemplate,
  type SpecTemplateGroup,
  type TemplateAttributeEntry,
} from "@/src/vezaone/spec-data"
import type { TaxonomyCategory } from "@/src/vezaone/taxonomy-data"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import { AttributeDrawer } from "@/src/vezaone/AttributeDrawer"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

interface SpecTemplateDetailEditorProps {
  template: SpecTemplate
  allTemplates: SpecTemplate[]
  categories: TaxonomyCategory[]
  attributes: SpecAttributeDefinition[]
  products: ProductSpecHolder[]
  onBack: () => void
  onSave: (
    updated: SpecTemplate,
    nextAssignments: {
      subcategoryIds: string[]
      productTypeIds: string[]
    }
  ) => void
  onDuplicate: (tpl: SpecTemplate) => void
  onArchive: (id: string) => void
  onDelete: (id: string) => void
  onSaveAttribute: (attr: SpecAttributeDefinition, isNew: boolean) => void
  onArchiveAttribute: (id: string) => void
  onViewProducts?: (templateId: string) => void
}

export function SpecTemplateDetailEditor({
  template,
  allTemplates,
  categories,
  attributes,
  products,
  onBack,
  onSave,
  onDuplicate,
  onArchive,
  onDelete,
  onSaveAttribute,
  onArchiveAttribute,
  onViewProducts,
}: SpecTemplateDetailEditorProps) {
  const [draft, setDraft] = React.useState<SpecTemplate>(template)
  const [codesText, setCodesText] = React.useState(
    template.suggestedStandardCodes.join(", ")
  )
  const [assignedSubIds, setAssignedSubIds] = React.useState<string[]>([])
  const [assignedPtIds, setAssignedPtIds] = React.useState<string[]>([])

  // Add attribute picker dialog
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [pickerSearch, setPickerSearch] = React.useState("")
  const [createAttrOpen, setCreateAttrOpen] = React.useState(false)
  const [editingAttr, setEditingAttr] =
    React.useState<SpecAttributeDefinition | null>(null)

  // Attribute groups
  const [newGroupName, setNewGroupName] = React.useState("")

  // Drag & drop state
  const [dragIndex, setDragIndex] = React.useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null)

  // Removal dialogs
  const [pendingAttrRemove, setPendingAttrRemove] = React.useState<{
    attributeId: string
    name: string
  } | null>(null)
  const [pendingDeleteOpen, setPendingDeleteOpen] = React.useState(false)

  React.useEffect(() => {
    const refs = getTemplateAssignments(template.id, categories)
    setDraft({
      ...template,
      groups: [...template.groups].sort((a, b) => a.order - b.order),
      attributes: [...template.attributes].sort((a, b) => a.order - b.order),
    })
    setCodesText(template.suggestedStandardCodes.join(", "))
    setAssignedSubIds(
      refs.filter((r) => r.kind === "subcategory").map((r) => r.subcategoryId)
    )
    setAssignedPtIds(
      refs
        .filter((r) => r.kind === "productType" && r.productTypeId)
        .map((r) => r.productTypeId!)
    )
    setPendingAttrRemove(null)
    setPendingDeleteOpen(false)
  }, [template, categories])

  const attrMap = React.useMemo(
    () => new Map(attributes.map((a) => [a.id, a])),
    [attributes]
  )

  const templateMap = React.useMemo(
    () => new Map(allTemplates.map((t) => [t.id, t])),
    [allTemplates]
  )

  const associatedProductCount = React.useMemo(
    () => getTemplateProductCount(template.id, allTemplates, categories, products),
    [template.id, allTemplates, categories, products]
  )

  const requiredCount = draft.attributes.filter((a) => a.required).length
  const compareCount = draft.attributes.filter((a) => a.compare).length
  const filterCount = draft.attributes.filter((a) => a.filter).length

  const sortedAttributes = React.useMemo(
    () => [...draft.attributes].sort((a, b) => a.order - b.order),
    [draft.attributes]
  )

  const pickerCandidates = React.useMemo(() => {
    const q = pickerSearch.trim().toLowerCase()
    const inTemplate = new Set(draft.attributes.map((a) => a.attributeId))
    return attributes.filter((attr) => {
      if (attr.status === "Archived") return false
      if (!q) return true
      return (
        attr.name.toLowerCase().includes(q) ||
        attr.key.toLowerCase().includes(q) ||
        ATTRIBUTE_INPUT_TYPE_META[attr.inputType].label
          .toLowerCase()
          .includes(q) ||
        (attr.unit ?? "").toLowerCase().includes(q)
      )
    }).map((attr) => ({ attr, alreadyAdded: inTemplate.has(attr.id) }))
  }, [attributes, draft.attributes, pickerSearch])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim()) {
      toast.error("Enter a specification template name")
      return
    }
    const parsedCodes = codesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    onSave(
      {
        ...draft,
        name: draft.name.trim(),
        description: draft.description.trim(),
        suggestedStandardCodes: parsedCodes,
        groups: draft.groups.map((g, idx) => ({ ...g, order: idx })),
        attributes: sortedAttributes.map((a, idx) => ({ ...a, order: idx })),
        updatedAt: "Just now",
      },
      {
        subcategoryIds: assignedSubIds,
        productTypeIds: assignedPtIds,
      }
    )
  }

  function toggleSuggestedStandard(std: CertificationStandard) {
    setDraft((prev) => {
      const exists = prev.suggestedStandards.includes(std)
      return {
        ...prev,
        suggestedStandards: exists
          ? prev.suggestedStandards.filter((s) => s !== std)
          : [...prev.suggestedStandards, std],
      }
    })
  }

  function toggleSubcategoryAssignment(subId: string) {
    setAssignedSubIds((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    )
  }

  function toggleProductTypeAssignment(ptId: string) {
    setAssignedPtIds((prev) =>
      prev.includes(ptId) ? prev.filter((id) => id !== ptId) : [...prev, ptId]
    )
  }

  function addAttributeToTemplate(attributeId: string) {
    if (draft.attributes.some((a) => a.attributeId === attributeId)) return
    const nextEntry: TemplateAttributeEntry = {
      attributeId,
      required: false,
      compare: true,
      filter: false,
      groupId: draft.groups[0]?.id,
      order: draft.attributes.length,
    }
    setDraft((prev) => ({
      ...prev,
      attributes: [...prev.attributes, nextEntry],
    }))
    const name = attrMap.get(attributeId)?.name ?? "Attribute"
    toast.success(`Added "${name}" to template`)
  }

  function updateAttributeEntry(
    attributeId: string,
    patch: Partial<TemplateAttributeEntry>
  ) {
    setDraft((prev) => ({
      ...prev,
      attributes: prev.attributes.map((entry) =>
        entry.attributeId === attributeId ? { ...entry, ...patch } : entry
      ),
    }))
  }

  function removeAttributeEntry(attributeId: string) {
    setDraft((prev) => ({
      ...prev,
      attributes: prev.attributes
        .filter((entry) => entry.attributeId !== attributeId)
        .map((entry, idx) => ({ ...entry, order: idx })),
    }))
  }

  function reorderAttributes(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= sortedAttributes.length) {
      return
    }
    const next = [...sortedAttributes]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    setDraft((prev) => ({
      ...prev,
      attributes: next.map((item, idx) => ({ ...item, order: idx })),
    }))
  }

  function handleAddGroup() {
    const trimmed = newGroupName.trim()
    if (!trimmed) return
    const created: SpecTemplateGroup = {
      id: `grp-${Date.now()}`,
      name: trimmed,
      order: draft.groups.length,
    }
    setDraft((prev) => ({ ...prev, groups: [...prev.groups, created] }))
    setNewGroupName("")
  }

  function handleRenameGroup(groupId: string, name: string) {
    setDraft((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === groupId ? { ...g, name } : g)),
    }))
  }

  function handleRemoveGroup(groupId: string) {
    setDraft((prev) => ({
      ...prev,
      groups: prev.groups
        .filter((g) => g.id !== groupId)
        .map((g, idx) => ({ ...g, order: idx })),
      attributes: prev.attributes.map((a) =>
        a.groupId === groupId ? { ...a, groupId: undefined } : a
      ),
    }))
  }

  const assignmentCount = assignedSubIds.length + assignedPtIds.length
  const canHardDelete =
    associatedProductCount === 0 && assignmentCount === 0

  return (
    <>
      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Top Drill-Down Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2">
            <WorkspaceBreadcrumb
              items={[
                { label: "Taxonomy", onClick: onBack },
                { label: "Specifications", onClick: onBack },
                { label: draft.name || "Untitled template" },
              ]}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                  {draft.name || "Untitled template"}
                </h1>
                <StatusIndicator status={draft.status} variant="tinted" />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span>{draft.id}</span>
                <span aria-hidden="true">·</span>
                <span>{draft.attributes.length} attributes</span>
                <span aria-hidden="true">·</span>
                <span>{requiredCount} required</span>
                <span aria-hidden="true">·</span>
                <span>{associatedProductCount} products</span>
                <span aria-hidden="true">·</span>
                <span>Updated {draft.updatedAt}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ActionOverflowMenu
              triggerVariant="outline"
              triggerAriaLabel={`Actions for ${draft.name || "template"}`}
              actions={[
                {
                  key: "duplicate",
                  label: "Duplicate",
                  icon: <CopyIcon className="size-3.5" />,
                  inlineVariant: "outline",
                  showInlineLabel: true,
                  onSelect: () => onDuplicate(draft),
                },
                draft.status !== "Archived" && {
                  key: "archive",
                  label: "Archive",
                  icon: <ArchiveIcon className="size-3.5" />,
                  inlineVariant: "outline",
                  showInlineLabel: true,
                  onSelect: () => onArchive(draft.id),
                },
                {
                  key: "delete",
                  label: "Delete",
                  icon: <Trash2Icon className="size-3.5" />,
                  inlineVariant: "outline",
                  showInlineLabel: true,
                  destructive: true,
                  onSelect: () => {
                    if (!canHardDelete) {
                      toast.error(
                        `Cannot delete while assigned to ${assignmentCount} classification(s) or ${associatedProductCount} product(s). Archive it instead.`
                      )
                      return
                    }
                    setPendingDeleteOpen(true)
                  },
                },
              ]}
            />

            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              Discard
            </Button>

            <Button type="submit" size="sm" className="whitespace-nowrap">
              <SaveIcon className="size-4" />
              Save Changes
            </Button>
          </div>
        </div>

        {/* SECTION A: Template Information */}
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="font-heading text-base font-semibold">
                Template information
              </CardTitle>
              <CardDescription>
                Defines which subcategories or product types use this specification structure. Standards listed here are suggested only and never auto-verified on products.
              </CardDescription>
            </div>
            {onViewProducts && associatedProductCount > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onViewProducts(template.id)}
                className="whitespace-nowrap shrink-0"
              >
                View {associatedProductCount} product
                {associatedProductCount === 1 ? "" : "s"}
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="flex flex-col gap-2 md:col-span-5">
                <Label htmlFor="tpl-name">Template name</Label>
                <Input
                  id="tpl-name"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="flex flex-col gap-2 md:col-span-4">
                <Label>Primary category (for filtering)</Label>
                <Select
                  value={draft.categoryId || "none"}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      categoryId: v === "none" ? "" : v,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Multi-category / Unscoped</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2 md:col-span-3">
                <Label>Status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: v as SpecDefinitionStatus,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Draft">Draft</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="tpl-desc">Description</Label>
              <Textarea
                id="tpl-desc"
                rows={2}
                value={draft.description}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Describe which products this template governs..."
              />
            </div>

            <Separator />

            {/* Multi-select Assigned Subcategories & Product Types */}
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label>Assigned subcategories &amp; product types</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Each subcategory or product type uses one effective template. Product-type assignments override their parent subcategory.
                  </p>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {assignmentCount} assigned
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-md border divide-y divide-border bg-white">
                {categories
                  .filter((c) => !draft.categoryId || c.id === draft.categoryId || c.subcategories.some((s) => assignedSubIds.includes(s.id) || (s.productTypes ?? []).some((pt) => assignedPtIds.includes(pt.id))))
                  .map((cat) => (
                    <div key={cat.id} className="p-3 flex flex-col gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {cat.name}
                      </span>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {cat.subcategories.map((sub) => {
                          const subChecked = assignedSubIds.includes(sub.id)
                          const subOtherTpl =
                            sub.specTemplateId && sub.specTemplateId !== template.id
                              ? templateMap.get(sub.specTemplateId)
                              : null
                          return (
                            <React.Fragment key={sub.id}>
                              <label className="flex items-start gap-2 rounded border border-border/80 px-2.5 py-2 text-xs hover:bg-muted/30 cursor-pointer">
                                <Checkbox
                                  checked={subChecked}
                                  onCheckedChange={() =>
                                    toggleSubcategoryAssignment(sub.id)
                                  }
                                  className="mt-0.5 shrink-0"
                                />
                                <div className="flex flex-col min-w-0">
                                  <span className="font-medium text-foreground truncate">
                                    {sub.name}
                                  </span>
                                  {subOtherTpl ? (
                                    <span className="text-[11px] text-amber-700 truncate">
                                      Currently uses {subOtherTpl.name} (reassigns on save)
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-muted-foreground tabular-nums">
                                      {sub.productCount} products
                                    </span>
                                  )}
                                </div>
                              </label>

                              {(sub.productTypes ?? []).map((pt) => {
                                const ptChecked = assignedPtIds.includes(pt.id)
                                const ptOtherTpl =
                                  pt.specTemplateId &&
                                  pt.specTemplateId !== template.id
                                    ? templateMap.get(pt.specTemplateId)
                                    : null
                                return (
                                  <label
                                    key={pt.id}
                                    className="flex items-start gap-2 rounded border border-dashed border-border px-2.5 py-2 text-xs hover:bg-muted/30 cursor-pointer"
                                  >
                                    <Checkbox
                                      checked={ptChecked}
                                      onCheckedChange={() =>
                                        toggleProductTypeAssignment(pt.id)
                                      }
                                      className="mt-0.5 shrink-0"
                                    />
                                    <div className="flex flex-col min-w-0">
                                      <span className="text-foreground truncate">
                                        {sub.name} › {pt.name}
                                      </span>
                                      <span className="text-[11px] text-muted-foreground truncate">
                                        {ptOtherTpl
                                          ? `Overrides with ${ptOtherTpl.name}`
                                          : "Product-type override"}
                                      </span>
                                    </div>
                                  </label>
                                )
                              })}
                            </React.Fragment>
                          )
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <Separator />

            {/* Suggested Standards (non-authoritative) */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Suggested compliance standard families</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {CERTIFICATION_STANDARDS.map((std) => {
                    const selected = draft.suggestedStandards.includes(std)
                    return (
                      <button
                        key={std}
                        type="button"
                        onClick={() => toggleSuggestedStandard(std)}
                        aria-pressed={selected}
                        className={`inline-flex items-center justify-center rounded-[var(--radius-control)] border px-2.5 py-1.5 text-xs leading-none font-medium tabular-nums transition-colors cursor-pointer ${
                          selected
                            ? "border-[#e5b000] bg-[var(--yellow)] text-[var(--text-primary)]"
                            : "border-[var(--border-field)] bg-white text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                        }`}
                      >
                        {std}
                      </button>
                    )
                  })}
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Suggested standards prompt admins during product curation; products must be verified individually.
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="tpl-codes">Suggested reference codes</Label>
                <Input
                  id="tpl-codes"
                  value={codesText}
                  onChange={(e) => setCodesText(e.target.value)}
                  placeholder="e.g., ANSI Z89.1, EN 397"
                  className="text-xs tabular-nums"
                />
                <span className="text-[11px] text-muted-foreground">
                  Comma-separated hints displayed in the product Standards &amp; Compliance section.
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION C: Optional Attribute Grouping */}
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <span>Attribute groups</span>
                <span className="text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </CardTitle>
              <CardDescription>
                Organize larger templates into collapsible sections inside Product Catalog. Simple templates can stay ungrouped.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddGroup()
                  }
                }}
                placeholder="New group name..."
                className="h-9 w-48"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddGroup}
                className="whitespace-nowrap shrink-0"
              >
                <PlusIcon className="size-3.5" />
                Add group
              </Button>
            </div>
          </CardHeader>
          {draft.groups.length > 0 && (
            <CardContent className="flex flex-wrap gap-2">
              {draft.groups.map((grp) => (
                <div
                  key={grp.id}
                  className="inline-flex items-center gap-1.5 rounded-md border bg-muted/30 pl-2.5 pr-1 py-1"
                >
                  <Input
                    value={grp.name}
                    onChange={(e) => handleRenameGroup(grp.id, e.target.value)}
                    className="h-6 w-36 border-0 bg-transparent px-1 text-xs font-medium shadow-none focus-visible:ring-1"
                    aria-label="Group name"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-6 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemoveGroup(grp.id)}
                    aria-label={`Remove group ${grp.name}`}
                  >
                    <XIcon className="size-3" />
                  </Button>
                </div>
              ))}
            </CardContent>
          )}
        </Card>

        {/* SECTION B: Compact Editable Technical Attributes Table */}
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <span>Technical attributes</span>
                <TabCount count={draft.attributes.length} />
              </CardTitle>
              <CardDescription className="tabular-nums">
                {requiredCount} required · {compareCount} compare-enabled ·{" "}
                {filterCount} filterable. Drag rows or use arrows to set display order.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateAttrOpen(true)}
                className="whitespace-nowrap"
              >
                <PlusIcon className="size-3.5" />
                Create New Attribute
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setPickerSearch("")
                  setPickerOpen(true)
                }}
                className="whitespace-nowrap"
              >
                <PlusIcon className="size-3.5" />
                Add Attribute
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {sortedAttributes.length === 0 ? (
              <div className="border-t py-12 text-center text-xs text-muted-foreground px-4">
                No attributes assigned yet. Click &ldquo;Add Attribute&rdquo; to pick from the shared Attribute Library or create a new attribute.
              </div>
            ) : (
              <div className="border-t overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b bg-[var(--surface-tint)]/80 text-xs font-semibold text-[var(--text-secondary)]">
                      <th className="w-16 px-3 py-2.5">Order</th>
                      <th className="px-3 py-2.5">Attribute name</th>
                      <th className="w-28 px-3 py-2.5">Input type</th>
                      <th className="w-20 px-3 py-2.5">Unit</th>
                      {draft.groups.length > 0 && (
                        <th className="w-40 px-3 py-2.5">Group</th>
                      )}
                      <th className="w-24 px-3 py-2.5 text-center">Required</th>
                      <th className="w-24 px-3 py-2.5 text-center">Compare</th>
                      <th className="w-20 px-3 py-2.5 text-center">Filter</th>
                      <th className="w-24 px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-white">
                    {sortedAttributes.map((entry, idx) => {
                      const def = attrMap.get(entry.attributeId)
                      const isDraggingOver =
                        dragOverIndex === idx && dragIndex !== idx
                      return (
                        <tr
                          key={entry.attributeId}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault()
                            setDragOverIndex(idx)
                          }}
                          onDragLeave={() => setDragOverIndex(null)}
                          onDrop={(e) => {
                            e.preventDefault()
                            if (dragIndex !== null) {
                              reorderAttributes(dragIndex, idx)
                            }
                            setDragIndex(null)
                            setDragOverIndex(null)
                          }}
                          onDragEnd={() => {
                            setDragIndex(null)
                            setDragOverIndex(null)
                          }}
                          className={`transition-colors ${
                            isDraggingOver
                              ? "bg-blue-50/70"
                              : "hover:bg-muted/25"
                          }`}
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-0.5 text-muted-foreground">
                              <GripVerticalIcon className="size-3.5 cursor-grab shrink-0" />
                              <div className="flex flex-col">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => reorderAttributes(idx, idx - 1)}
                                  aria-label={`Move ${def?.name ?? "attribute"} up`}
                                  className="disabled:opacity-25 hover:text-foreground cursor-pointer"
                                >
                                  <ArrowUpIcon className="size-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === sortedAttributes.length - 1}
                                  onClick={() => reorderAttributes(idx, idx + 1)}
                                  aria-label={`Move ${def?.name ?? "attribute"} down`}
                                  className="disabled:opacity-25 hover:text-foreground cursor-pointer"
                                >
                                  <ArrowDownIcon className="size-3" />
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">
                                  {def?.name ?? "Unknown attribute"}
                                </span>
                                {def?.status === "Archived" && (
                                  <StatusIndicator status="Archived" />
                                )}
                              </div>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {def?.key ?? entry.attributeId}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                            {def
                              ? ATTRIBUTE_INPUT_TYPE_META[def.inputType].shortLabel
                              : "—"}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground tabular-nums">
                            {def?.unit ?? "—"}
                          </td>
                          {draft.groups.length > 0 && (
                            <td className="px-3 py-2.5">
                              <Select
                                value={entry.groupId ?? "none"}
                                onValueChange={(v) =>
                                  updateAttributeEntry(entry.attributeId, {
                                    groupId: v === "none" ? undefined : v,
                                  })
                                }
                              >
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue placeholder="Ungrouped" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">Ungrouped</SelectItem>
                                  {draft.groups.map((grp) => (
                                    <SelectItem key={grp.id} value={grp.id}>
                                      {grp.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                          )}
                          <td className="px-3 py-2.5 text-center">
                            <Switch
                              checked={entry.required}
                              onCheckedChange={(checked) =>
                                updateAttributeEntry(entry.attributeId, {
                                  required: checked,
                                })
                              }
                              aria-label={`${def?.name ?? "Attribute"} required`}
                            />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <Switch
                              checked={entry.compare}
                              onCheckedChange={(checked) =>
                                updateAttributeEntry(entry.attributeId, {
                                  compare: checked,
                                })
                              }
                              aria-label={`${def?.name ?? "Attribute"} compare enabled`}
                            />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <Switch
                              checked={entry.filter}
                              onCheckedChange={(checked) =>
                                updateAttributeEntry(entry.attributeId, {
                                  filter: checked,
                                })
                              }
                              aria-label={`${def?.name ?? "Attribute"} filterable`}
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center justify-end gap-1">
                              {def && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 text-muted-foreground hover:text-foreground"
                                  onClick={() => setEditingAttr(def)}
                                  aria-label={`Edit global definition for ${def.name}`}
                                  title="Edit attribute definition"
                                >
                                  <PencilIcon className="size-3.5" />
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7 text-muted-foreground hover:text-destructive"
                                onClick={() =>
                                  setPendingAttrRemove({
                                    attributeId: entry.attributeId,
                                    name: def?.name ?? entry.attributeId,
                                  })
                                }
                                aria-label={`Remove ${def?.name ?? "attribute"} from template`}
                                title="Remove from template"
                              >
                                <Trash2Icon className="size-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </form>

      {/* Searchable Attribute Library Picker Dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="sm:max-w-[540px] overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>Add attribute from library</DialogTitle>
            <DialogDescription>
              Reuse an existing attribute definition to keep labels, units, and filters standardized across templates.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-1 min-h-0 flex-col gap-3 pt-1">
            <div className="relative shrink-0">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search attributes by name, key, type, or unit..."
                className="pl-9"
              />
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto rounded-md border divide-y divide-border bg-white">
              {pickerCandidates.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  No matching attributes found. Create a new attribute instead.
                </div>
              ) : (
                pickerCandidates.map(({ attr, alreadyAdded }) => (
                  <div
                    key={attr.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {attr.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {ATTRIBUTE_INPUT_TYPE_META[attr.inputType].shortLabel}
                        {attr.unit ? ` · ${attr.unit}` : ""}
                        {attr.options ? ` · ${attr.options.length} options` : ""}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant={alreadyAdded ? "ghost" : "outline"}
                      size="sm"
                      disabled={alreadyAdded}
                      onClick={() => addAttributeToTemplate(attr.id)}
                      className="shrink-0"
                    >
                      {alreadyAdded ? "Added" : "Add"}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
          <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPickerOpen(false)
                setCreateAttrOpen(true)
              }}
            >
              <PlusIcon className="size-3.5" />
              Create New Attribute
            </Button>
            <Button type="button" onClick={() => setPickerOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Inline Create Attribute Drawer */}
      <AttributeDrawer
        open={createAttrOpen}
        onOpenChange={setCreateAttrOpen}
        mode="create"
        initialName={pickerSearch}
        attributes={attributes}
        templates={allTemplates}
        products={products}
        onSave={(created) => {
          onSaveAttribute(created, true)
          addAttributeToTemplate(created.id)
        }}
      />

      {/* Edit Global Attribute Drawer */}
      <AttributeDrawer
        open={editingAttr !== null}
        onOpenChange={(open) => {
          if (!open) setEditingAttr(null)
        }}
        mode="edit"
        initialAttribute={editingAttr}
        attributes={attributes}
        templates={allTemplates}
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

      {/* Remove attribute from template confirmation */}
      <ConfirmRemoveDialog
        open={pendingAttrRemove !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAttrRemove(null)
        }}
        title="Remove attribute from template?"
        description={
          pendingAttrRemove ? (
            <span className="flex flex-col gap-2">
              <span>
                Remove{" "}
                <span className="font-semibold text-[#081b49]">
                  {pendingAttrRemove.name}
                </span>{" "}
                from <span className="font-semibold">{draft.name}</span>? The shared attribute definition stays in the Attribute Library and existing product values are preserved.
              </span>
              {associatedProductCount > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
                  <AlertTriangleIcon className="size-3.5 shrink-0" />
                  Affects {associatedProductCount} associated product
                  {associatedProductCount === 1 ? "" : "s"}.
                </span>
              )}
            </span>
          ) : (
            ""
          )
        }
        confirmLabel="Remove from template"
        onConfirm={() => {
          if (!pendingAttrRemove) return
          removeAttributeEntry(pendingAttrRemove.attributeId)
          setPendingAttrRemove(null)
        }}
      />

      {/* Delete unused template confirmation */}
      <ConfirmRemoveDialog
        open={pendingDeleteOpen}
        onOpenChange={setPendingDeleteOpen}
        title={`Delete ${draft.name}?`}
        description="This template is unused and will be permanently removed."
        confirmLabel="Delete template"
        onConfirm={() => {
          setPendingDeleteOpen(false)
          onDelete(draft.id)
        }}
      />
    </>
  )
}
