import * as React from "react"
import {
  AlertTriangleIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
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
import { Textarea } from "@/components/ui/textarea"
import {
  ATTRIBUTE_INPUT_TYPE_META,
  ATTRIBUTE_INPUT_TYPES,
  findSimilarAttributes,
  getAttributeUsage,
  slugifyAttributeKey,
  type AttributeInputType,
  type ProductSpecHolder,
  type SpecAttributeDefinition,
  type SpecAttributeOption,
  type SpecDefinitionStatus,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"

interface AttributeDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "create" | "edit"
  initialAttribute?: SpecAttributeDefinition | null
  initialName?: string
  attributes: SpecAttributeDefinition[]
  templates: SpecTemplate[]
  products: ProductSpecHolder[]
  onSave: (attr: SpecAttributeDefinition) => void
  onArchive?: (id: string) => void
}

function makeEmptyAttribute(initialName = ""): SpecAttributeDefinition {
  return {
    id: `attr-${Date.now()}`,
    key: slugifyAttributeKey(initialName),
    name: initialName,
    description: "",
    inputType: "short_text",
    status: "Active",
    updatedAt: "Just now",
  }
}

export function AttributeDrawer({
  open,
  onOpenChange,
  mode,
  initialAttribute,
  initialName = "",
  attributes,
  templates,
  products,
  onSave,
  onArchive,
}: AttributeDrawerProps) {
  const [draft, setDraft] = React.useState<SpecAttributeDefinition>(() =>
    initialAttribute ?? makeEmptyAttribute(initialName)
  )
  const [newOptionLabel, setNewOptionLabel] = React.useState("")
  const [keyManuallyEdited, setKeyManuallyEdited] = React.useState(
    mode === "edit"
  )

  React.useEffect(() => {
    if (open) {
      if (mode === "edit" && initialAttribute) {
        setDraft({
          ...initialAttribute,
          options: initialAttribute.options
            ? initialAttribute.options.map((o) => ({ ...o }))
            : undefined,
        })
        setKeyManuallyEdited(true)
      } else {
        setDraft(makeEmptyAttribute(initialName))
        setKeyManuallyEdited(false)
      }
      setNewOptionLabel("")
    }
  }, [open, mode, initialAttribute, initialName])

  const usage = React.useMemo(
    () =>
      mode === "edit" && initialAttribute
        ? getAttributeUsage(initialAttribute.id, templates, products)
        : {
            templateIds: [],
            templateNames: [],
            templateCount: 0,
            productCount: 0,
            optionUsageCounts: {} as Record<string, number>,
          },
    [mode, initialAttribute, templates, products]
  )

  const similarAttributes = React.useMemo(
    () =>
      findSimilarAttributes(
        draft.name,
        attributes,
        mode === "edit" ? draft.id : undefined
      ),
    [draft.name, attributes, mode, draft.id]
  )

  const isOptionType =
    draft.inputType === "select" || draft.inputType === "multiselect"
  const isNumberType = draft.inputType === "number"
  const isRangeType = draft.inputType === "range"

  function handleNameChange(nextName: string) {
    setDraft((prev) => ({
      ...prev,
      name: nextName,
      key: keyManuallyEdited ? prev.key : slugifyAttributeKey(nextName),
    }))
  }

  function handleAddOption() {
    const trimmed = newOptionLabel.trim()
    if (!trimmed) return
    const nextValue = slugifyAttributeKey(trimmed) || trimmed.toLowerCase()
    const current = draft.options ?? []
    if (
      current.some(
        (o) =>
          o.label.toLowerCase() === trimmed.toLowerCase() ||
          o.value === nextValue
      )
    ) {
      toast.error(`Option "${trimmed}" already exists`)
      return
    }
    const created: SpecAttributeOption = {
      id: `opt-${Date.now()}-${current.length + 1}`,
      label: trimmed,
      value: nextValue,
    }
    setDraft((prev) => ({ ...prev, options: [...(prev.options ?? []), created] }))
    setNewOptionLabel("")
  }

  function handleUpdateOptionLabel(optId: string, label: string) {
    setDraft((prev) => ({
      ...prev,
      options: (prev.options ?? []).map((opt) =>
        opt.id === optId ? { ...opt, label } : opt
      ),
    }))
  }

  function handleMoveOption(index: number, dir: -1 | 1) {
    const target = index + dir
    setDraft((prev) => {
      const list = [...(prev.options ?? [])]
      if (target < 0 || target >= list.length) return prev
      const [moved] = list.splice(index, 1)
      list.splice(target, 0, moved)
      return { ...prev, options: list }
    })
  }

  function handleRemoveOption(opt: SpecAttributeOption) {
    const usedCount = usage.optionUsageCounts[opt.value] ?? 0
    if (usedCount > 0) {
      toast.error(
        `Cannot remove "${opt.label}" — it is used on ${usedCount} product(s).`
      )
      return
    }
    setDraft((prev) => ({
      ...prev,
      options: (prev.options ?? []).filter((o) => o.id !== opt.id),
    }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim()) {
      toast.error("Enter an attribute name")
      return
    }
    if (isOptionType && (!draft.options || draft.options.length === 0)) {
      toast.error("Add at least one dropdown option")
      return
    }
    if (
      (isNumberType || isRangeType) &&
      draft.min !== undefined &&
      draft.max !== undefined &&
      draft.min > draft.max
    ) {
      toast.error("Minimum bound cannot exceed maximum bound")
      return
    }

    const cleaned: SpecAttributeDefinition = {
      ...draft,
      name: draft.name.trim(),
      key: draft.key.trim() || slugifyAttributeKey(draft.name),
      description: draft.description.trim(),
      unit: isNumberType || isRangeType ? draft.unit?.trim() || undefined : undefined,
      min: isNumberType || isRangeType ? draft.min : undefined,
      max: isNumberType || isRangeType ? draft.max : undefined,
      precision: isNumberType ? draft.precision : undefined,
      options: isOptionType ? draft.options ?? [] : undefined,
      updatedAt: "Just now",
    }

    onSave(cleaned)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "create"
              ? "Create attribute"
              : `Edit attribute: ${initialAttribute?.name ?? ""}`}
          </DialogTitle>
          <DialogDescription>
            Shared attribute definitions are reused across Specification Templates so labels, types, and units stay consistent.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          {mode === "edit" && (usage.templateCount > 0 || usage.productCount > 0) && (
            <div className="rounded-md border border-[#d6e4f7] bg-[#f4f8fe] px-3 py-2.5 text-xs text-[#294c70] leading-relaxed">
              Used in{" "}
              <span className="font-semibold tabular-nums">
                {usage.templateCount}
              </span>{" "}
              template{usage.templateCount === 1 ? "" : "s"} and{" "}
              <span className="font-semibold tabular-nums">
                {usage.productCount}
              </span>{" "}
              product{usage.productCount === 1 ? "" : "s"}. Renaming this label updates every linked view while preserving stored product values.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="attr-name">Attribute name</Label>
              <Input
                id="attr-name"
                value={draft.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g., Operating Pressure"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="attr-key">Stable key</Label>
              <Input
                id="attr-key"
                value={draft.key}
                onChange={(e) => {
                  setKeyManuallyEdited(true)
                  setDraft((prev) => ({
                    ...prev,
                    key: slugifyAttributeKey(e.target.value),
                  }))
                }}
                placeholder="operating_pressure"
                className="font-mono text-xs"
              />
            </div>
          </div>

          {similarAttributes.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-xs text-amber-900">
              <AlertTriangleIcon className="size-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <span className="font-semibold">Similar attribute found:</span>{" "}
                {similarAttributes.map((a) => a.name).join(", ")}. Consider reusing an existing definition to prevent duplicates.
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="attr-desc">Description (optional)</Label>
            <Textarea
              id="attr-desc"
              rows={2}
              value={draft.description}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Explain how this specification should be measured or selected..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Input type</Label>
              <Select
                value={draft.inputType}
                disabled={mode === "edit" && usage.productCount > 0}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    inputType: v as AttributeInputType,
                    options:
                      v === "select" || v === "multiselect"
                        ? prev.options ?? []
                        : prev.options,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ATTRIBUTE_INPUT_TYPES.map((typeKey) => (
                    <SelectItem key={typeKey} value={typeKey}>
                      {ATTRIBUTE_INPUT_TYPE_META[typeKey].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-[11px] text-muted-foreground">
                {mode === "edit" && usage.productCount > 0
                  ? "Locked while products store values for this attribute."
                  : ATTRIBUTE_INPUT_TYPE_META[draft.inputType].description}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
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

          {/* Numeric / Range configuration */}
          {(isNumberType || isRangeType) && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="attr-unit">Unit</Label>
                  <Input
                    id="attr-unit"
                    value={draft.unit ?? ""}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, unit: e.target.value }))
                    }
                    placeholder="kg, cm, dB"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="attr-min">Min</Label>
                  <Input
                    id="attr-min"
                    type="number"
                    step="any"
                    value={draft.min ?? ""}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        min:
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                      }))
                    }
                    placeholder="Optional"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="attr-max">Max</Label>
                  <Input
                    id="attr-max"
                    type="number"
                    step="any"
                    value={draft.max ?? ""}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        max:
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                      }))
                    }
                    placeholder="Optional"
                  />
                </div>
                {isNumberType && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="attr-prec">Decimals</Label>
                    <Input
                      id="attr-prec"
                      type="number"
                      min={0}
                      max={4}
                      value={draft.precision ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          precision:
                            e.target.value === ""
                              ? undefined
                              : Math.max(
                                  0,
                                  Math.min(4, Math.floor(Number(e.target.value)))
                                ),
                        }))
                      }
                      placeholder="0–4"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {/* Dropdown options builder */}
          {isOptionType && (
            <>
              <Separator />
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <Label>Allowed options (ordered)</Label>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {(draft.options ?? []).length} option
                    {(draft.options ?? []).length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    value={newOptionLabel}
                    onChange={(e) => setNewOptionLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleAddOption()
                      }
                    }}
                    placeholder="Add option (e.g., Class E)..."
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddOption}
                    className="whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="size-4" />
                    Add
                  </Button>
                </div>

                {(draft.options ?? []).length === 0 ? (
                  <p className="rounded-md border border-dashed py-4 text-center text-xs text-muted-foreground">
                    Add at least one option for this dropdown.
                  </p>
                ) : (
                  <div className="rounded-md border divide-y divide-border overflow-hidden">
                    {(draft.options ?? []).map((opt, idx) => {
                      const usedCount = usage.optionUsageCounts[opt.value] ?? 0
                      return (
                        <div
                          key={opt.id}
                          className="flex items-center gap-2 px-2.5 py-1.5 bg-white"
                        >
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-6 text-muted-foreground"
                              disabled={idx === 0}
                              onClick={() => handleMoveOption(idx, -1)}
                              aria-label={`Move ${opt.label} up`}
                            >
                              <ArrowUpIcon className="size-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-6 text-muted-foreground"
                              disabled={idx === (draft.options ?? []).length - 1}
                              onClick={() => handleMoveOption(idx, 1)}
                              aria-label={`Move ${opt.label} down`}
                            >
                              <ArrowDownIcon className="size-3" />
                            </Button>
                          </div>
                          <Input
                            value={opt.label}
                            onChange={(e) =>
                              handleUpdateOptionLabel(opt.id, e.target.value)
                            }
                            className="h-8 flex-1 text-sm"
                            aria-label={`Option ${idx + 1} label`}
                          />
                          {usedCount > 0 && (
                            <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                              {usedCount} used
                            </span>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                            onClick={() => handleRemoveOption(opt)}
                            aria-label={`Remove option ${opt.label}`}
                            title={
                              usedCount > 0
                                ? `Used by ${usedCount} product(s) — cannot delete`
                                : "Remove option"
                            }
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
            <div>
              {mode === "edit" &&
                initialAttribute &&
                initialAttribute.status !== "Archived" &&
                onArchive && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onArchive(initialAttribute.id)
                      onOpenChange(false)
                    }}
                  >
                    <ArchiveIcon className="size-3.5" />
                    Archive
                  </Button>
                )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {mode === "create" ? "Create attribute" : "Save attribute"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
