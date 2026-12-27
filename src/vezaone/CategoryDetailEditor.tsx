import * as React from "react"
import {
  AlertCircleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  slugifyTaxonomyName,
  type SpecTemplate,
  type SubcategoryItem,
  type TaxonomyCategory,
  type TaxonomyStatus,
} from "@/src/vezaone/taxonomy-data"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { CategoryIcon } from "@/src/vezaone/CategoryIcon"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

interface CategoryDetailEditorProps {
  category: TaxonomyCategory
  templates: SpecTemplate[]
  focusSubcategoryId?: string | null
  onBack: () => void
  onSave: (updated: TaxonomyCategory) => void
  onDelete: (id: string) => void
  onOpenTemplate?: (templateId: string) => void
  onCreateTemplateForSubcategory?: (
    categoryId: string,
    sub: SubcategoryItem
  ) => void
}

export function CategoryDetailEditor({
  category,
  templates,
  focusSubcategoryId,
  onBack,
  onSave,
  onDelete,
  onOpenTemplate,
  onCreateTemplateForSubcategory,
}: CategoryDetailEditorProps) {
  const [draft, setDraft] = React.useState<TaxonomyCategory>(category)
  const [newSubName, setNewSubName] = React.useState("")
  const [newProductTypeNames, setNewProductTypeNames] = React.useState<
    Record<string, string>
  >({})
  const [pendingSubRemove, setPendingSubRemove] = React.useState<{
    id: string
    name: string
    productCount: number
  } | null>(null)
  const subInputRefs = React.useRef<Record<string, HTMLInputElement | null>>({})

  React.useEffect(() => {
    setDraft(category)
    setPendingSubRemove(null)
  }, [category])

  React.useEffect(() => {
    if (focusSubcategoryId && subInputRefs.current[focusSubcategoryId]) {
      subInputRefs.current[focusSubcategoryId]?.focus()
      subInputRefs.current[focusSubcategoryId]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      })
    }
  }, [focusSubcategoryId])

  const templateMap = React.useMemo(
    () => new Map(templates.map((t) => [t.id, t])),
    [templates]
  )

  const assignableTemplates = React.useMemo(
    () => templates.filter((t) => t.status !== "Archived"),
    [templates]
  )

  const assignedSubCount = draft.subcategories.filter((s) =>
    Boolean(s.specTemplateId)
  ).length
  const unassignedSubCount = draft.subcategories.length - assignedSubCount
  const productTypeCount = draft.subcategories.reduce(
    (sum, s) => sum + (s.productTypes?.length ?? 0),
    0
  )

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim()) {
      toast.error("Enter a category name")
      return
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      slug: draft.slug.trim() || slugifyTaxonomyName(draft.name),
      updatedAt: "Just now",
    })
  }

  function handleAddSubcategory() {
    const trimmed = newSubName.trim()
    if (!trimmed) {
      toast.error("Enter a subcategory name")
      return
    }
    setDraft((prev) => ({
      ...prev,
      subcategories: [
        ...prev.subcategories,
        {
          id: `sub-${Date.now()}`,
          name: trimmed,
          slug: slugifyTaxonomyName(trimmed),
          productCount: 0,
        },
      ],
    }))
    setNewSubName("")
    toast.success(`Added subcategory "${trimmed}"`)
  }

  function handleRenameSubcategory(subId: string, name: string) {
    setDraft((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub) =>
        sub.id === subId
          ? { ...sub, name, slug: slugifyTaxonomyName(name) || sub.slug }
          : sub
      ),
    }))
  }

  function handleAssignSubcategoryTemplate(subId: string, templateId: string) {
    setDraft((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub) =>
        sub.id === subId
          ? { ...sub, specTemplateId: templateId || undefined }
          : sub
      ),
    }))
  }

  function handleAddProductType(subId: string) {
    const raw = (newProductTypeNames[subId] ?? "").trim()
    if (!raw) return
    setDraft((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub) => {
        if (sub.id !== subId) return sub
        const current = sub.productTypes ?? []
        return {
          ...sub,
          productTypes: [
            ...current,
            {
              id: `pt-${Date.now()}`,
              name: raw,
              slug: slugifyTaxonomyName(raw),
            },
          ],
        }
      }),
    }))
    setNewProductTypeNames((prev) => ({ ...prev, [subId]: "" }))
    toast.success(`Added product type "${raw}"`)
  }

  function handleAssignProductTypeTemplate(
    subId: string,
    ptId: string,
    templateId: string
  ) {
    setDraft((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub) => {
        if (sub.id !== subId) return sub
        return {
          ...sub,
          productTypes: (sub.productTypes ?? []).map((pt) =>
            pt.id === ptId
              ? { ...pt, specTemplateId: templateId || undefined }
              : pt
          ),
        }
      }),
    }))
  }

  function handleRemoveProductType(subId: string, ptId: string) {
    setDraft((prev) => ({
      ...prev,
      subcategories: prev.subcategories.map((sub) => {
        if (sub.id !== subId) return sub
        return {
          ...sub,
          productTypes: (sub.productTypes ?? []).filter((pt) => pt.id !== ptId),
        }
      }),
    }))
  }

  function handleMoveSubcategory(index: number, direction: -1 | 1) {
    const targetIndex = index + direction
    setDraft((prev) => {
      if (targetIndex < 0 || targetIndex >= prev.subcategories.length) {
        return prev
      }
      const next = [...prev.subcategories]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return { ...prev, subcategories: next }
    })
  }

  function handleRemoveSubcategory(subId: string) {
    setDraft((prev) => ({
      ...prev,
      subcategories: prev.subcategories.filter((sub) => sub.id !== subId),
    }))
  }

  return (
    <>
      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Top Drill-Down Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <WorkspaceBreadcrumb
              items={[
                { label: "Taxonomy", onClick: onBack },
                { label: draft.name || "Untitled category" },
              ]}
            />
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[#d6e4f7] bg-[#f4f8fe]">
                <CategoryIcon iconKey={draft.iconKey} className="size-6" />
              </div>
              <div>
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                  {draft.name || "Untitled category"}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span>{draft.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>/{draft.slug}</span>
                  <span aria-hidden="true">·</span>
                  <StatusIndicator status={draft.status} />
                  <span aria-hidden="true">·</span>
                  <span>{draft.linkedProducts} linked products</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive whitespace-nowrap"
                >
                  <Trash2Icon className="size-4" />
                  <span>Delete</span>
                </Button>
              </AlertDialogTrigger>
              <ConfirmRemoveContent
                title={`Delete ${draft.name}?`}
                description={
                  <>
                    This will remove{" "}
                    <span className="font-semibold text-[#081b49]">
                      {draft.name}
                    </span>{" "}
                    and its {draft.subcategories.length} subcategories from the taxonomy hierarchy.
                  </>
                }
                confirmLabel="Delete category"
                onConfirm={() => onDelete(draft.id)}
              />
            </AlertDialog>

            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              Discard
            </Button>

            <Button type="submit" size="sm" className="whitespace-nowrap">
              <SaveIcon className="size-4" />
              <span>Save changes</span>
            </Button>
          </div>
        </div>

        {/* Main 2-column layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Basic Info */}
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Basic info
              </CardTitle>
              <CardDescription>
                Parent categories organize products for browsing and search navigation. Technical specification templates are assigned at the subcategory or product-type level below.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="cat-name">Category name</Label>
                  <Input
                    id="cat-name"
                    value={draft.name}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="cat-slug">URL slug</Label>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          slug: slugifyTaxonomyName(prev.name),
                        }))
                      }
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Generate from name
                    </button>
                  </div>
                  <Input
                    id="cat-slug"
                    value={draft.slug}
                    className="tabular-nums text-sm"
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="cat-description">Short description</Label>
                <Textarea
                  id="cat-description"
                  rows={3}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
                <div className="flex flex-col gap-2">
                  <Label>Status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(v) =>
                      setDraft((prev) => ({
                        ...prev,
                        status: v as TaxonomyStatus,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-md border p-3">
                  <div className="flex flex-col gap-0.5">
                    <Label
                      htmlFor="cat-featured-switch"
                      className="text-sm font-medium cursor-pointer"
                    >
                      Featured on homepage
                    </Label>
                    <span className="text-xs text-muted-foreground">
                      Pin in the Popular Categories grid
                    </span>
                  </div>
                  <Switch
                    id="cat-featured-switch"
                    checked={draft.featured}
                    onCheckedChange={(checked) =>
                      setDraft((prev) => ({ ...prev, featured: checked }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right: Specification Coverage Summary (read-only) */}
          <Card className="lg:col-span-4 h-fit border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Specification coverage
              </CardTitle>
              <CardDescription>
                Templates are assigned to individual subcategories or product types rather than forced across the entire parent category.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-xs tabular-nums">
              <div className="flex items-center justify-between rounded-md border border-[#d6e4f7] bg-white px-3 py-2.5">
                <span className="text-muted-foreground">Subcategories configured</span>
                <span className="font-semibold text-foreground">
                  {assignedSubCount} / {draft.subcategories.length}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-[#d6e4f7] bg-white px-3 py-2.5">
                <span className="text-muted-foreground">Unassigned subcategories</span>
                <span
                  className={
                    unassignedSubCount > 0
                      ? "font-semibold text-amber-700"
                      : "font-semibold text-emerald-700"
                  }
                >
                  {unassignedSubCount}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-[#d6e4f7] bg-white px-3 py-2.5">
                <span className="text-muted-foreground">Product types defined</span>
                <span className="font-semibold text-foreground">
                  {productTypeCount}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Subcategories & Product Types + Template Assignment */}
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <span>Subcategories &amp; Specification Templates</span>
                <TabCount count={draft.subcategories.length} />
              </CardTitle>
              <CardDescription>
                Manage child subcategories, optional product types, and assign each one a single effective specification template.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddSubcategory()
                  }
                }}
                placeholder="Add subcategory name (e.g., Fire Blankets)..."
                className="flex-1 max-w-md"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddSubcategory}
                className="h-10 px-3.5 whitespace-nowrap shrink-0"
              >
                <PlusIcon className="size-4" />
                Add subcategory
              </Button>
            </div>

            {draft.subcategories.length === 0 ? (
              <div className="rounded-md border border-dashed py-8 text-center text-xs text-muted-foreground">
                No subcategories configured yet. Add a subcategory above.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {draft.subcategories.map((sub, idx) => {
                  const assignedTpl = sub.specTemplateId
                    ? templateMap.get(sub.specTemplateId) ?? null
                    : null
                  const requiredAttrs = assignedTpl
                    ? assignedTpl.attributes.filter((a) => a.required).length
                    : 0

                  return (
                    <div
                      key={sub.id}
                      className="rounded-md border border-border bg-white overflow-hidden"
                    >
                      {/* Subcategory header row */}
                      <div className="flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center lg:justify-between bg-muted/20">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7 text-muted-foreground"
                              disabled={idx === 0}
                              onClick={() => handleMoveSubcategory(idx, -1)}
                              aria-label={`Move ${sub.name} up`}
                            >
                              <ArrowUpIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7 text-muted-foreground"
                              disabled={idx === draft.subcategories.length - 1}
                              onClick={() => handleMoveSubcategory(idx, 1)}
                              aria-label={`Move ${sub.name} down`}
                            >
                              <ArrowDownIcon className="size-3.5" />
                            </Button>
                          </div>

                          <div className="flex flex-col gap-1 flex-1 min-w-0">
                            <Input
                              ref={(el) => {
                                subInputRefs.current[sub.id] = el
                              }}
                              value={sub.name}
                              onChange={(e) =>
                                handleRenameSubcategory(sub.id, e.target.value)
                              }
                              className="h-8 text-sm font-medium max-w-sm bg-white"
                              aria-label="Subcategory name"
                            />
                            <span className="text-[11px] tabular-nums text-muted-foreground truncate pl-1">
                              /{draft.slug}/{sub.slug} · {sub.productCount} products
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 pl-16 lg:pl-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setPendingSubRemove({
                                id: sub.id,
                                name: sub.name,
                                productCount: sub.productCount,
                              })
                            }
                            aria-label={`Remove ${sub.name}`}
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Specification Template Assignment Section */}
                      <div className="p-3.5 border-t border-border/70 flex flex-col gap-3">
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-xs font-semibold text-foreground">
                              Specification Template Assignment
                            </span>
                            {assignedTpl ? (
                              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                                <span className="font-medium text-foreground">
                                  {assignedTpl.name}
                                </span>
                                <StatusIndicator status={assignedTpl.status} />
                                <span aria-hidden="true">·</span>
                                <span>
                                  {assignedTpl.attributes.length} attributes
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{requiredAttrs} required</span>
                                <span aria-hidden="true">·</span>
                                <span>{sub.productCount} products</span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs text-amber-700">
                                <AlertCircleIcon className="size-3.5 shrink-0" />
                                No specification template assigned.
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Select
                              value={sub.specTemplateId || "none"}
                              onValueChange={(v) =>
                                handleAssignSubcategoryTemplate(
                                  sub.id,
                                  v === "none" ? "" : v
                                )
                              }
                            >
                              <SelectTrigger className="h-8 w-52 text-xs">
                                <SelectValue placeholder="Assign existing template..." />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">Unassigned</SelectItem>
                                {assignableTemplates.map((tpl) => (
                                  <SelectItem key={tpl.id} value={tpl.id}>
                                    {tpl.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>

                            {assignedTpl && onOpenTemplate && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs whitespace-nowrap"
                                onClick={() => onOpenTemplate(assignedTpl.id)}
                              >
                                Edit Template
                              </Button>
                            )}

                            {!assignedTpl && onCreateTemplateForSubcategory && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs whitespace-nowrap"
                                onClick={() =>
                                  onCreateTemplateForSubcategory(draft.id, sub)
                                }
                              >
                                Create New Template
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Optional Product Types within Subcategory */}
                        <div className="rounded-md bg-muted/25 border border-border/60 p-3 flex flex-col gap-2.5">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Product types (optional template overrides)
                            </span>
                            <div className="flex items-center gap-1.5">
                              <Input
                                value={newProductTypeNames[sub.id] ?? ""}
                                onChange={(e) =>
                                  setNewProductTypeNames((prev) => ({
                                    ...prev,
                                    [sub.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault()
                                    handleAddProductType(sub.id)
                                  }
                                }}
                                placeholder="Add product type..."
                                className="h-7 w-44 text-xs bg-white"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs whitespace-nowrap"
                                onClick={() => handleAddProductType(sub.id)}
                              >
                                <PlusIcon className="size-3" />
                                Add
                              </Button>
                            </div>
                          </div>

                          {(sub.productTypes ?? []).length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">
                              No separate product types defined — products inherit{" "}
                              {assignedTpl
                                ? assignedTpl.name
                                : "no template until assigned"}
                              .
                            </p>
                          ) : (
                            <div className="divide-y divide-border/60 rounded border border-border/60 bg-white">
                              {(sub.productTypes ?? []).map((pt) => (
                                <div
                                  key={pt.id}
                                  className="flex flex-col gap-2 px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-xs font-medium text-foreground">
                                      {pt.name}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground font-mono">
                                      {pt.id}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <Select
                                      value={pt.specTemplateId || "inherit"}
                                      onValueChange={(v) =>
                                        handleAssignProductTypeTemplate(
                                          sub.id,
                                          pt.id,
                                          v === "inherit" ? "" : v
                                        )
                                      }
                                    >
                                      <SelectTrigger className="h-7 w-52 text-xs">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="inherit">
                                          Inherit ({assignedTpl?.name ?? "None"})
                                        </SelectItem>
                                        {assignableTemplates.map((tpl) => (
                                          <SelectItem key={tpl.id} value={tpl.id}>
                                            Override: {tpl.name}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-muted-foreground hover:text-destructive"
                                      onClick={() =>
                                        handleRemoveProductType(sub.id, pt.id)
                                      }
                                      aria-label={`Remove product type ${pt.name}`}
                                    >
                                      <Trash2Icon className="size-3" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </form>

      <ConfirmRemoveDialog
        open={pendingSubRemove !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSubRemove(null)
        }}
        title="Remove subcategory?"
        description={
          pendingSubRemove ? (
            <>
              Remove{" "}
              <span className="font-semibold text-[#081b49]">
                {pendingSubRemove.name}
              </span>{" "}
              from {draft.name}?
              {pendingSubRemove.productCount > 0
                ? ` ${pendingSubRemove.productCount} linked product(s) may need reassignment.`
                : ""}
            </>
          ) : (
            ""
          )
        }
        confirmLabel="Remove subcategory"
        onConfirm={() => {
          if (!pendingSubRemove) return
          handleRemoveSubcategory(pendingSubRemove.id)
          setPendingSubRemove(null)
        }}
      />
    </>
  )
}
