import * as React from "react"
import {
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
}

export function CategoryDetailEditor({
  category,
  templates,
  focusSubcategoryId,
  onBack,
  onSave,
  onDelete,
  onOpenTemplate,
}: CategoryDetailEditorProps) {
  const [draft, setDraft] = React.useState<TaxonomyCategory>(category)
  const [newSubName, setNewSubName] = React.useState("")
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

  const linkedTemplate = React.useMemo(
    () => templates.find((t) => t.id === draft.specTemplateId) ?? null,
    [templates, draft.specTemplateId]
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
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Basic info
            </CardTitle>
            <CardDescription>
              Controls how this category appears in catalog navigation, search filters, and storefront listings.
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

        {/* Right: Linked Spec Template */}
        <Card className="lg:col-span-5 h-fit border-[#D8E6F5] bg-[#F7FAFE]">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Linked spec template
            </CardTitle>
            <CardDescription>
              Assign the default specification template that auto-populates when adding products to this category.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Default spec template</Label>
              <Select
                value={draft.specTemplateId || "none"}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    specTemplateId: v === "none" ? "" : v,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a spec template..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {templates.map((tpl) => (
                    <SelectItem key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {linkedTemplate ? (
              <div className="rounded-md border bg-muted/30 p-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {linkedTemplate.name}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {linkedTemplate.fields.length} fields
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                  {(linkedTemplate.standardCodes.length > 0
                    ? linkedTemplate.standardCodes
                    : linkedTemplate.standards
                  ).map((code) => (
                    <span
                      key={code}
                      className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] leading-none"
                    >
                      {code}
                    </span>
                  ))}
                </div>
                {onOpenTemplate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit mt-1"
                    onClick={() => onOpenTemplate(linkedTemplate.id)}
                  >
                    Open template builder
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No spec template assigned. Products in this category will use generic specification fields.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Subcategories Manager */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
              <span>Subcategories manager</span>
              <TabCount count={draft.subcategories.length} />
            </CardTitle>
            <CardDescription>
              Add, rename, reorder, or remove child subcategories nested under {draft.name}.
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
              placeholder="Add subcategory name (e.g., Vented Helmets)..."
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
            <div className="rounded-md border divide-y divide-border overflow-hidden">
              {draft.subcategories.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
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
                        className="h-8 text-sm"
                        aria-label="Subcategory name"
                      />
                      <span className="text-[11px] tabular-nums text-muted-foreground truncate pl-1">
                        /{draft.slug}/{sub.slug}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0 pl-16 sm:pl-0">
                    <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {sub.productCount} products
                    </span>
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
              ))}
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
