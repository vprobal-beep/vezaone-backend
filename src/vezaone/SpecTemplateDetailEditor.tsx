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
import {
  CERTIFICATION_STANDARDS,
  type CertificationStandard,
  type SpecFieldInputType,
  type SpecTemplate,
  type SpecTemplateField,
  type TaxonomyCategory,
} from "@/src/vezaone/taxonomy-data"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import {
  KEY_VALUE_SELECT_TRIGGER_CLASS,
  KEY_VALUE_VALUE_INPUT_CLASS,
  KeyValueList,
  KeyValueRow,
} from "@/src/vezaone/KeyValueRow"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

interface SpecTemplateDetailEditorProps {
  template: SpecTemplate
  categories: TaxonomyCategory[]
  onBack: () => void
  onSave: (updated: SpecTemplate) => void
  onDelete: (id: string) => void
}

const INPUT_TYPES: SpecFieldInputType[] = [
  "Text",
  "Number + Unit",
  "Dropdown",
  "Toggle",
]

export function SpecTemplateDetailEditor({
  template,
  categories,
  onBack,
  onSave,
  onDelete,
}: SpecTemplateDetailEditorProps) {
  const [draft, setDraft] = React.useState<SpecTemplate>(template)
  const [codesText, setCodesText] = React.useState(
    template.standardCodes.join(", ")
  )
  const [pendingFieldRemove, setPendingFieldRemove] = React.useState<{
    id: string
    label: string
  } | null>(null)

  React.useEffect(() => {
    setDraft(template)
    setPendingFieldRemove(null)
    setCodesText(template.standardCodes.join(", "))
  }, [template])

  const assignedCategory = React.useMemo(
    () => categories.find((c) => c.id === draft.categoryId) ?? null,
    [categories, draft.categoryId]
  )

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim()) {
      toast.error("Enter a template name")
      return
    }
    const parsedCodes = codesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    onSave({
      ...draft,
      name: draft.name.trim(),
      standardCodes: parsedCodes,
      updatedAt: "Just now",
    })
  }

  function toggleStandard(std: CertificationStandard) {
    setDraft((prev) => {
      const exists = prev.standards.includes(std)
      return {
        ...prev,
        standards: exists
          ? prev.standards.filter((s) => s !== std)
          : [...prev.standards, std],
      }
    })
  }

  function addField() {
    const newField: SpecTemplateField = {
      id: `f-${Date.now()}`,
      label: "",
      inputType: "Text",
      required: false,
      showInComparison: true,
    }
    setDraft((prev) => ({
      ...prev,
      fields: [...prev.fields, newField],
    }))
  }

  function updateField(
    fieldId: string,
    patch: Partial<SpecTemplateField>
  ) {
    setDraft((prev) => ({
      ...prev,
      fields: prev.fields.map((f) =>
        f.id === fieldId ? { ...f, ...patch } : f
      ),
    }))
  }

  function moveField(index: number, direction: -1 | 1) {
    const targetIndex = index + direction
    setDraft((prev) => {
      if (targetIndex < 0 || targetIndex >= prev.fields.length) return prev
      const next = [...prev.fields]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return { ...prev, fields: next }
    })
  }

  function removeField(fieldId: string) {
    setDraft((prev) => ({
      ...prev,
      fields: prev.fields.filter((f) => f.id !== fieldId),
    }))
  }

  const requiredCount = draft.fields.filter((f) => f.required).length
  const comparisonCount = draft.fields.filter((f) => f.showInComparison).length

  return (
    <>
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      {/* Top Drill-Down Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Taxonomy", onClick: onBack },
              { label: draft.name || "Untitled spec template" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.name || "Untitled spec template"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{assignedCategory ? assignedCategory.name : "Unassigned"}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.fields.length} spec fields</span>
              <span aria-hidden="true">·</span>
              <span>Updated {draft.updatedAt}</span>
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
                  and unlink it from its assigned category. Existing product values will be preserved.
                </>
              }
              confirmLabel="Delete template"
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

      {/* Template Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Template info
          </CardTitle>
          <CardDescription>
            Defines standardized fields and required certifications that auto-populate when creating or editing products in Catalog & Specs.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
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

            <div className="flex flex-col gap-2">
              <Label>Assigned category</Label>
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
                  <SelectItem value="none">Unassigned</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <Label>Applicable certification standards</Label>
              <div className="flex flex-wrap items-center gap-2">
                {CERTIFICATION_STANDARDS.map((std) => {
                  const selected = draft.standards.includes(std)
                  return (
                    <button
                      key={std}
                      type="button"
                      onClick={() => toggleStandard(std)}
                      aria-pressed={selected}
                      className={`inline-flex items-center justify-center text-center rounded-[var(--radius-control)] border px-3 py-1.5 text-xs leading-none font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? "border-[#e5b000] bg-[var(--yellow)] text-[var(--text-primary)]"
                          : "border-[var(--border-field)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {std}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="tpl-codes">Standard reference codes</Label>
              <Input
                id="tpl-codes"
                value={codesText}
                onChange={(e) => setCodesText(e.target.value)}
                placeholder="e.g., ANSI Z89.1, EN 397"
                className="tabular-nums text-xs"
              />
              <span className="text-xs text-muted-foreground">
                Comma-separated certification codes shown on template lists and product compliance headers.
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Specification Fields Builder */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
              <span>Specification fields builder</span>
              <TabCount count={draft.fields.length} />
            </CardTitle>
            <CardDescription className="tabular-nums">
              {requiredCount} required · {comparisonCount} visible in frontend Product Comparison table
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addField}
            className="whitespace-nowrap shrink-0"
          >
            <PlusIcon className="size-4" />
            Add field
          </Button>
        </CardHeader>

        <CardContent>
          {draft.fields.length === 0 ? (
            <div className="rounded-md border border-dashed py-10 text-center text-xs text-muted-foreground">
              No specification fields defined yet. Click "Add field" to create the first attribute.
            </div>
          ) : (
            <KeyValueList>
              {draft.fields.map((field, idx) => (
                <div key={field.id} className="flex flex-col gap-2">
                  <KeyValueRow
                    name={field.label}
                    onNameChange={(val) =>
                      updateField(field.id, { label: val })
                    }
                    namePlaceholder="Field label (e.g., Shell material)"
                    nameAriaLabel="Field label"
                    valueSlot={
                      field.inputType === "Number + Unit" ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <Select
                            value={field.inputType}
                            onValueChange={(v) =>
                              updateField(field.id, {
                                inputType: v as SpecFieldInputType,
                              })
                            }
                          >
                            <SelectTrigger
                              className={`${KEY_VALUE_SELECT_TRIGGER_CLASS} flex-1`}
                              aria-label="Field input type"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {INPUT_TYPES.map((t) => (
                                <SelectItem key={t} value={t}>
                                  {t}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            value={field.unit ?? ""}
                            onChange={(e) =>
                              updateField(field.id, { unit: e.target.value })
                            }
                            placeholder="Unit (g)"
                            className={`${KEY_VALUE_VALUE_INPUT_CLASS} w-28 shrink-0 tabular-nums`}
                            aria-label="Measurement unit"
                          />
                        </div>
                      ) : field.inputType === "Dropdown" ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center min-w-0">
                          <Select
                            value={field.inputType}
                            onValueChange={(v) =>
                              updateField(field.id, {
                                inputType: v as SpecFieldInputType,
                              })
                            }
                          >
                            <SelectTrigger
                              className={`${KEY_VALUE_SELECT_TRIGGER_CLASS} sm:w-40 shrink-0`}
                              aria-label="Field input type"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {INPUT_TYPES.map((t) => (
                                <SelectItem key={t} value={t}>
                                  {t}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            value={field.options ?? ""}
                            onChange={(e) =>
                              updateField(field.id, {
                                options: e.target.value,
                              })
                            }
                            placeholder="Options (e.g., Vented, Non-vented)"
                            className={`${KEY_VALUE_VALUE_INPUT_CLASS} flex-1`}
                            aria-label="Dropdown options"
                          />
                        </div>
                      ) : (
                        <Select
                          value={field.inputType}
                          onValueChange={(v) =>
                            updateField(field.id, {
                              inputType: v as SpecFieldInputType,
                            })
                          }
                        >
                          <SelectTrigger
                            className={KEY_VALUE_SELECT_TRIGGER_CLASS}
                            aria-label="Field input type"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {INPUT_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )
                    }
                    deleteAriaLabel={`Remove field ${field.label || idx + 1}`}
                    onDelete={() =>
                      setPendingFieldRemove({
                        id: field.id,
                        label: field.label || `Field ${idx + 1}`,
                      })
                    }
                  />

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pl-0.5 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <span className="w-5 text-[11px] text-muted-foreground tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-muted-foreground"
                        disabled={idx === 0}
                        onClick={() => moveField(idx, -1)}
                        aria-label={`Move field ${idx + 1} up`}
                      >
                        <ArrowUpIcon className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-muted-foreground"
                        disabled={idx === draft.fields.length - 1}
                        onClick={() => moveField(idx, 1)}
                        aria-label={`Move field ${idx + 1} down`}
                      >
                        <ArrowDownIcon className="size-3.5" />
                      </Button>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <Switch
                        checked={field.required}
                        onCheckedChange={(checked) =>
                          updateField(field.id, { required: checked })
                        }
                      />
                      <span className="whitespace-nowrap">Required</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <Switch
                        checked={field.showInComparison}
                        onCheckedChange={(checked) =>
                          updateField(field.id, { showInComparison: checked })
                        }
                      />
                      <span className="whitespace-nowrap">
                        Show in comparison table
                      </span>
                    </label>
                  </div>
                </div>
              ))}
            </KeyValueList>
          )}
        </CardContent>
      </Card>
    </form>

    <ConfirmRemoveDialog
      open={pendingFieldRemove !== null}
      onOpenChange={(open) => {
        if (!open) setPendingFieldRemove(null)
      }}
      title="Remove template field?"
      description={
        pendingFieldRemove ? (
          <>
            Remove{" "}
            <span className="font-semibold text-[#081b49]">
              {pendingFieldRemove.label}
            </span>{" "}
            from {draft.name}?
          </>
        ) : (
          ""
        )
      }
      confirmLabel="Remove field"
      onConfirm={() => {
        if (!pendingFieldRemove) return
        removeField(pendingFieldRemove.id)
        setPendingFieldRemove(null)
      }}
    />
    </>
  )
}
