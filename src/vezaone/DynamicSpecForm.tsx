import * as React from "react"
import { AlertCircleIcon } from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  hasSpecValue,
  isRangeValue,
  validateNumericBounds,
  type RangeValue,
  type SpecAttributeDefinition,
  type SpecAttributeValue,
  type SpecTemplate,
  type TemplateAttributeEntry,
} from "@/src/vezaone/spec-data"

interface DynamicSpecFormProps {
  template: SpecTemplate
  attributes: SpecAttributeDefinition[]
  values: Record<string, SpecAttributeValue>
  onChange: (attributeId: string, nextValue: SpecAttributeValue) => void
  showMissingRequired?: boolean
}

function renderFieldInput(
  attr: SpecAttributeDefinition,
  value: SpecAttributeValue,
  onChange: (next: SpecAttributeValue) => void,
  invalid: boolean
) {
  switch (attr.inputType) {
    case "short_text":
      return (
        <Input
          id={`spec-${attr.id}`}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${attr.name.toLowerCase()}...`}
          aria-invalid={invalid || undefined}
          className="bg-white"
        />
      )

    case "long_text":
      return (
        <Textarea
          id={`spec-${attr.id}`}
          rows={3}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${attr.name.toLowerCase()}...`}
          aria-invalid={invalid || undefined}
          className="bg-white"
        />
      )

    case "number": {
      const step =
        typeof attr.precision === "number"
          ? attr.precision === 0
            ? "1"
            : String(Math.pow(10, -attr.precision))
          : "any"
      return (
        <div className="flex items-center gap-2">
          <Input
            id={`spec-${attr.id}`}
            type="number"
            step={step}
            min={attr.min}
            max={attr.max}
            value={
              typeof value === "number"
                ? String(value)
                : typeof value === "string"
                  ? value
                  : ""
            }
            onChange={(e) =>
              onChange(
                e.target.value === "" ? undefined : Number(e.target.value)
              )
            }
            placeholder={
              attr.min !== undefined && attr.max !== undefined
                ? `${attr.min}–${attr.max}`
                : "Enter value"
            }
            aria-invalid={invalid || undefined}
            className="bg-white tabular-nums"
          />
          {attr.unit && (
            <span className="inline-flex h-10 min-w-[44px] items-center justify-center rounded-md border border-[var(--border-field)] bg-muted/50 px-2.5 text-xs font-medium text-muted-foreground shrink-0">
              {attr.unit}
            </span>
          )}
        </div>
      )
    }

    case "range": {
      const range: RangeValue = isRangeValue(value) ? value : {}
      return (
        <div className="flex items-center gap-2">
          <Input
            type="number"
            step="any"
            value={range.min === undefined ? "" : String(range.min)}
            onChange={(e) =>
              onChange({
                min: e.target.value === "" ? "" : Number(e.target.value),
                max: range.max,
              })
            }
            placeholder="Min"
            aria-label={`${attr.name} minimum`}
            aria-invalid={invalid || undefined}
            className="bg-white tabular-nums"
          />
          <span className="text-xs text-muted-foreground shrink-0">to</span>
          <Input
            type="number"
            step="any"
            value={range.max === undefined ? "" : String(range.max)}
            onChange={(e) =>
              onChange({
                min: range.min,
                max: e.target.value === "" ? "" : Number(e.target.value),
              })
            }
            placeholder="Max"
            aria-label={`${attr.name} maximum`}
            aria-invalid={invalid || undefined}
            className="bg-white tabular-nums"
          />
          {attr.unit && (
            <span className="inline-flex h-10 min-w-[44px] items-center justify-center rounded-md border border-[var(--border-field)] bg-muted/50 px-2.5 text-xs font-medium text-muted-foreground shrink-0">
              {attr.unit}
            </span>
          )}
        </div>
      )
    }

    case "select": {
      const current = typeof value === "string" ? value : ""
      return (
        <Select
          value={current || "__empty__"}
          onValueChange={(v) => onChange(v === "__empty__" ? undefined : v)}
        >
          <SelectTrigger
            id={`spec-${attr.id}`}
            aria-invalid={invalid || undefined}
            className="bg-white"
          >
            <SelectValue placeholder={`Select ${attr.name.toLowerCase()}...`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__empty__">— Not set —</SelectItem>
            {(attr.options ?? []).map((opt) => (
              <SelectItem key={opt.id} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }

    case "multiselect": {
      const selected = Array.isArray(value) ? value : []
      return (
        <div
          className={`flex flex-wrap gap-2 rounded-md border bg-white p-2.5 ${
            invalid ? "border-destructive" : "border-[var(--border-field)]"
          }`}
        >
          {(attr.options ?? []).map((opt) => {
            const isChecked = selected.includes(opt.value)
            return (
              <label
                key={opt.id}
                className="inline-flex items-center gap-1.5 rounded border border-border/80 bg-muted/20 px-2 py-1 text-xs cursor-pointer hover:bg-muted/50"
              >
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      onChange([...selected, opt.value])
                    } else {
                      onChange(selected.filter((v) => v !== opt.value))
                    }
                  }}
                />
                <span>{opt.label}</span>
              </label>
            )
          })}
          {(attr.options ?? []).length === 0 && (
            <span className="text-xs text-muted-foreground">
              No options configured in Attribute Library.
            </span>
          )}
        </div>
      )
    }

    case "boolean": {
      const boolVal = typeof value === "boolean" ? value : false
      return (
        <div className="flex h-10 items-center justify-between rounded-md border border-[var(--border-field)] bg-white px-3">
          <span className="text-sm text-foreground">
            {typeof value === "boolean" ? (value ? "Yes" : "No") : "Not set"}
          </span>
          <div className="flex items-center gap-2">
            {typeof value === "boolean" && (
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear
              </button>
            )}
            <Switch
              id={`spec-${attr.id}`}
              checked={boolVal}
              onCheckedChange={(checked) => onChange(checked)}
              aria-label={attr.name}
            />
          </div>
        </div>
      )
    }

    case "date":
      return (
        <Input
          id={`spec-${attr.id}`}
          type="date"
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value || undefined)}
          aria-invalid={invalid || undefined}
          className="bg-white tabular-nums"
        />
      )
  }
}

export function DynamicSpecForm({
  template,
  attributes,
  values,
  onChange,
  showMissingRequired = false,
}: DynamicSpecFormProps) {
  const attrMap = React.useMemo(
    () => new Map(attributes.map((a) => [a.id, a])),
    [attributes]
  )

  const sortedEntries = React.useMemo(
    () => [...template.attributes].sort((a, b) => a.order - b.order),
    [template.attributes]
  )

  const sections = React.useMemo(() => {
    const groups = [...template.groups].sort((a, b) => a.order - b.order)
    if (groups.length === 0) {
      return [
        {
          id: "__all__",
          title: "Technical specifications",
          description: `Generated automatically from the ${template.name} template.`,
          entries: sortedEntries,
        },
      ]
    }
    const grouped: Array<{
      id: string
      title: string
      description?: string
      entries: TemplateAttributeEntry[]
    }> = []
    for (const grp of groups) {
      const entries = sortedEntries.filter((e) => e.groupId === grp.id)
      if (entries.length > 0) {
        grouped.push({ id: grp.id, title: grp.name, entries })
      }
    }
    const ungrouped = sortedEntries.filter(
      (e) => !e.groupId || !groups.some((g) => g.id === e.groupId)
    )
    if (ungrouped.length > 0) {
      grouped.push({
        id: "__other__",
        title: "Additional template attributes",
        entries: ungrouped,
      })
    }
    return grouped
  }, [template, sortedEntries])

  if (sortedEntries.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-xs text-muted-foreground">
          The <span className="font-medium text-foreground">{template.name}</span>{" "}
          template currently has no attributes assigned. Add attributes in Taxonomy → Specifications.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {sections.map((section) => (
        <Card key={section.id}>
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              {section.title}
            </CardTitle>
            {section.description && (
              <CardDescription>{section.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              {section.entries.map((entry) => {
                const def = attrMap.get(entry.attributeId)
                if (!def) return null
                const val = values[def.id]
                const missing =
                  showMissingRequired &&
                  entry.required &&
                  def.status !== "Archived" &&
                  !hasSpecValue(def, val)
                const boundsError = validateNumericBounds(def, val)
                const invalid = missing || Boolean(boundsError)

                return (
                  <div
                    key={def.id}
                    className={`flex flex-col gap-1.5 ${
                      def.inputType === "long_text" ? "md:col-span-2" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label
                        htmlFor={`spec-${def.id}`}
                        className="text-sm font-medium text-foreground"
                      >
                        {def.name}
                        {entry.required && (
                          <span className="ml-1 text-destructive" aria-label="required">
                            *
                          </span>
                        )}
                      </Label>
                      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {entry.compare && (
                          <span className="rounded bg-muted px-1.5 py-0.5 leading-none">
                            Compare
                          </span>
                        )}
                        {entry.filter && (
                          <span className="rounded bg-muted px-1.5 py-0.5 leading-none">
                            Filter
                          </span>
                        )}
                      </div>
                    </div>

                    {renderFieldInput(
                      def,
                      val,
                      (next) => onChange(def.id, next),
                      invalid
                    )}

                    {boundsError ? (
                      <span className="inline-flex items-center gap-1 text-xs text-destructive">
                        <AlertCircleIcon className="size-3 shrink-0" />
                        {boundsError}
                      </span>
                    ) : missing ? (
                      <span className="inline-flex items-center gap-1 text-xs text-destructive">
                        <AlertCircleIcon className="size-3 shrink-0" />
                        Required before publishing this product.
                      </span>
                    ) : def.description ? (
                      <span className="text-[11px] text-muted-foreground">
                        {def.description}
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
