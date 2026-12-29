import * as React from "react"
import {
  AlertTriangleIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  LockIcon,
  PlusIcon,
  RotateCcwIcon,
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
import { cn } from "@/lib/utils"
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

export const ATTRIBUTE_KEY_REGEX = /^[a-z0-9]+(?:_[a-z0-9]+)*$/

export function validateAttributeKey(
  rawKey: string,
  attributes: SpecAttributeDefinition[],
  excludeId?: string
): string | null {
  if (!rawKey.trim()) {
    return "Attribute Key is required. Enter a lowercase snake_case key or reset to automatic."
  }
  if (!ATTRIBUTE_KEY_REGEX.test(rawKey)) {
    return "Use lowercase letters, numbers, and single underscores only (e.g., operating_pressure). Cannot start or end with an underscore."
  }
  const conflict = attributes.find(
    (attr) =>
      attr.id !== excludeId &&
      attr.key.toLowerCase() === rawKey.toLowerCase()
  )
  if (conflict) {
    return conflict.status === "Archived"
      ? `Attribute Key "${rawKey}" is already used by archived attribute "${conflict.name}".`
      : `Attribute Key "${rawKey}" is already in use by "${conflict.name}".`
  }
  return null
}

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
    inputType: "" as AttributeInputType,
    status: "" as SpecDefinitionStatus,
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
  const [advancedOpen, setAdvancedOpen] = React.useState(false)
  const [keyError, setKeyError] = React.useState<string | null>(null)
  const [copiedKey, setCopiedKey] = React.useState(false)

  const keyInputRef = React.useRef<HTMLInputElement | null>(null)
  const shouldFocusKeyRef = React.useRef(false)
  const copyTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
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
      setAdvancedOpen(false)
      setKeyError(null)
      setCopiedKey(false)
      shouldFocusKeyRef.current = false
    } else {
      setAdvancedOpen(false)
      setKeyError(null)
      setCopiedKey(false)
      shouldFocusKeyRef.current = false
    }
  }, [open, mode, initialAttribute, initialName])

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  React.useEffect(() => {
    if (advancedOpen && shouldFocusKeyRef.current) {
      shouldFocusKeyRef.current = false
      keyInputRef.current?.focus()
    }
  }, [advancedOpen])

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

  const isEditMode = mode === "edit"
  const lockedKey = initialAttribute?.key ?? draft.key
  const isOptionType =
    draft.inputType === "select" || draft.inputType === "multiselect"
  const isNumberType = draft.inputType === "number"
  const isRangeType = draft.inputType === "range"

  function handleNameChange(nextName: string) {
    setDraft((prev) => ({
      ...prev,
      name: nextName,
      key:
        isEditMode || keyManuallyEdited
          ? prev.key
          : slugifyAttributeKey(nextName),
    }))
    if (!isEditMode && !keyManuallyEdited) {
      setKeyError(null)
    }
  }

  function handleResetKeyToAutomatic() {
    if (isEditMode) return
    setKeyManuallyEdited(false)
    setKeyError(null)
    setDraft((prev) => ({
      ...prev,
      key: slugifyAttributeKey(prev.name),
    }))
    keyInputRef.current?.focus()
  }

  function handleCopyKey() {
    const valueToCopy = isEditMode ? lockedKey : draft.key
    if (!valueToCopy) return
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(valueToCopy)
    }
    setCopiedKey(true)
    toast.success("Attribute key copied")
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(false)
      copyTimerRef.current = null
    }, 1600)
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

    if (!draft.inputType) {
      toast.error("Select an input type")
      return
    }

    if (!draft.status) {
      toast.error("Select a status")
      return
    }

    if (!isEditMode) {
      const validationError = validateAttributeKey(draft.key, attributes)
      if (validationError) {
        setKeyError(validationError)
        if (advancedOpen) {
          keyInputRef.current?.focus()
        } else {
          shouldFocusKeyRef.current = true
          setAdvancedOpen(true)
        }
        return
      }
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
      inputType: draft.inputType,
      status: draft.status,
      name: draft.name.trim(),
      key: isEditMode && initialAttribute ? initialAttribute.key : draft.key,
      description: draft.description.trim(),
      unit:
        isNumberType || isRangeType
          ? draft.unit?.trim() || undefined
          : undefined,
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
                  <SelectValue placeholder="Select input type..." />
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
                  : draft.inputType
                    ? ATTRIBUTE_INPUT_TYPE_META[draft.inputType].description
                    : "Choose how product values for this attribute are entered."}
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
                  <SelectValue placeholder="Select status..." />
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

          {/* Collapsed Advanced Settings (Attribute Key) */}
          <div className="rounded-md border border-border bg-muted/20 mb-1">
            <button
              type="button"
              onClick={() => setAdvancedOpen((prev) => !prev)}
              aria-expanded={advancedOpen}
              aria-controls="attr-advanced-settings"
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-muted/40 transition-colors cursor-pointer rounded-md"
            >
              <span>Advanced Settings</span>
              <ChevronDownIcon
                className={cn(
                  "size-4 text-muted-foreground transition-transform duration-150",
                  advancedOpen && "rotate-180"
                )}
              />
            </button>

            {advancedOpen && (
              <div
                id="attr-advanced-settings"
                className="border-t border-border px-3.5 py-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="attr-key">Attribute Key</Label>
                  {isEditMode ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <LockIcon className="size-3" />
                      Locked after creation
                    </span>
                  ) : keyManuallyEdited ? (
                    <button
                      type="button"
                      onClick={handleResetKeyToAutomatic}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-link)] hover:underline underline-offset-2 cursor-pointer"
                    >
                      <RotateCcwIcon className="size-3" />
                      Reset to automatic
                    </button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">
                      Auto-generated
                    </span>
                  )}
                </div>

                {isEditMode ? (
                  <div className="flex items-center gap-2">
                    <Input
                      ref={keyInputRef}
                      id="attr-key"
                      value={lockedKey}
                      readOnly
                      aria-readonly="true"
                      aria-describedby="attr-key-help"
                      className="flex-1 font-mono text-xs bg-muted/50 text-muted-foreground cursor-text"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyKey}
                      aria-label="Copy attribute key"
                      className="whitespace-nowrap shrink-0"
                    >
                      {copiedKey ? (
                        <>
                          <CheckIcon className="size-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <CopyIcon className="size-3.5" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                ) : (
                  <Input
                    ref={keyInputRef}
                    id="attr-key"
                    value={draft.key}
                    onChange={(e) => {
                      setKeyManuallyEdited(true)
                      setKeyError(null)
                      setDraft((prev) => ({
                        ...prev,
                        key: e.target.value,
                      }))
                    }}
                    placeholder="operating_pressure"
                    aria-invalid={Boolean(keyError)}
                    aria-describedby={
                      keyError
                        ? "attr-key-error attr-key-help"
                        : "attr-key-help"
                    }
                    className={cn(
                      "font-mono text-xs bg-white",
                      keyError &&
                        "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
                    )}
                  />
                )}

                {keyError && !isEditMode && (
                  <p
                    id="attr-key-error"
                    role="alert"
                    className="text-xs font-medium text-destructive leading-snug"
                  >
                    {keyError}
                  </p>
                )}

                <p
                  id="attr-key-help"
                  className="text-[11px] text-muted-foreground leading-relaxed"
                >
                  {isEditMode
                    ? "Auto-generated on creation and permanently locked once saved. Used by APIs and exports, so renaming Attribute name keeps existing integrations and stored values intact."
                    : "Auto-generated from Attribute name until customized. Used by APIs and exports, and permanently locked after creation."}
                </p>
              </div>
            )}
          </div>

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
