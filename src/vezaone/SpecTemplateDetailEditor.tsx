import * as React from "react"
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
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
import {
  CERTIFICATION_STANDARDS,
  type CertificationStandard,
  type SpecFieldInputType,
  type SpecTemplate,
  type SpecTemplateField,
  type TaxonomyCategory,
} from "@/src/vezaone/taxonomy-data"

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

  React.useEffect(() => {
    setDraft(template)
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
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      {/* Top Drill-Down Header */}
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to taxonomy</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{assignedCategory ? assignedCategory.name : "Unassigned"}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.fields.length} spec fields</span>
              <span aria-hidden="true">·</span>
              <span>Updated {draft.updatedAt}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.name || "Untitled spec template"}
            </h1>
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
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {draft.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will remove the template and unlink it from its assigned category. Existing product values will be preserved.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(draft.id)}>
                  Delete template
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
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
      <Card className="shadow-none">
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
                      className={`inline-flex items-center rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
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
                className="font-mono text-xs"
              />
              <span className="text-xs text-muted-foreground">
                Comma-separated certification codes shown on template lists and product compliance headers.
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Specification Fields Builder */}
      <Card className="shadow-none">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="font-heading text-base font-semibold">
              Specification fields builder ({draft.fields.length})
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

        <CardContent className="flex flex-col gap-3">
          {draft.fields.length === 0 ? (
            <div className="rounded-md border border-dashed py-10 text-center text-xs text-muted-foreground">
              No specification fields defined yet. Click "Add field" to create the first attribute.
            </div>
          ) : (
            <div className="rounded-md border divide-y divide-border overflow-hidden">
              {draft.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="flex flex-col gap-3 p-3.5"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    {/* Reorder + index */}
                    <div className="flex items-center justify-between gap-2 lg:justify-start shrink-0">
                      <div className="flex items-center gap-1">
                        <span className="w-6 text-xs font-mono text-muted-foreground tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground"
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
                          className="size-7 text-muted-foreground"
                          disabled={idx === draft.fields.length - 1}
                          onClick={() => moveField(idx, 1)}
                          aria-label={`Move field ${idx + 1} down`}
                        >
                          <ArrowDownIcon className="size-3.5" />
                        </Button>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive lg:hidden"
                        onClick={() => removeField(field.id)}
                        aria-label={`Remove field ${field.label || idx + 1}`}
                      >
                        <XIcon className="size-3.5" />
                      </Button>
                    </div>

                    {/* Label & Input Type */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 flex-1 min-w-0">
                      <div className="sm:col-span-6">
                        <Input
                          value={field.label}
                          onChange={(e) =>
                            updateField(field.id, { label: e.target.value })
                          }
                          placeholder="Field label (e.g., Shell material)"
                          className="h-9 text-sm"
                          aria-label="Field label"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <Select
                          value={field.inputType}
                          onValueChange={(v) =>
                            updateField(field.id, {
                              inputType: v as SpecFieldInputType,
                            })
                          }
                        >
                          <SelectTrigger className="h-9 text-xs">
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
                      </div>

                      <div className="sm:col-span-2">
                        {field.inputType === "Number + Unit" ? (
                          <Input
                            value={field.unit ?? ""}
                            onChange={(e) =>
                              updateField(field.id, { unit: e.target.value })
                            }
                            placeholder="Unit (g)"
                            className="h-9 font-mono text-xs"
                            aria-label="Measurement unit"
                          />
                        ) : (
                          <div className="hidden sm:flex h-9 items-center text-xs text-muted-foreground px-2">
                            {field.inputType === "Toggle" ? "Yes / No" : "—"}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Toggles & Remove */}
                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <Switch
                          checked={field.required}
                          onCheckedChange={(checked) =>
                            updateField(field.id, { required: checked })
                          }
                        />
                        <span className="whitespace-nowrap">Required</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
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

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="hidden lg:inline-flex size-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeField(field.id)}
                        aria-label={`Remove field ${field.label || idx + 1}`}
                      >
                        <XIcon className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {field.inputType === "Dropdown" && (
                    <div className="lg:pl-20">
                      <Input
                        value={field.options ?? ""}
                        onChange={(e) =>
                          updateField(field.id, { options: e.target.value })
                        }
                        placeholder="Dropdown options (comma-separated, e.g., Vented, Non-vented)"
                        className="h-8 text-xs text-muted-foreground"
                        aria-label="Dropdown options"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </form>
  )
}
