import * as React from "react"
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  PlusIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UploadIcon,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TabCount } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { SegmentedControl } from "@/src/vezaone/SegmentedControl"
import {
  buildSampleMappingsCsv,
  CONFIGURATOR_CONTROL_TYPES,
  createStarterTemplate,
  formatMappingCombination,
  getControlTypeMeta,
  getDefaultSelections,
  getSelectionSummaryRows,
  isOptionInAnyMapping,
  normalizeCodeToken,
  parseMappingsCsv,
  resolvePartNumber,
  STARTER_TEMPLATE_OPTIONS,
  syncFormulaTokens,
  uid,
  type ConfiguratorControlType,
  type ConfiguratorDropdownField,
  type ConfiguratorOption,
  type ConfiguratorSchema,
  type ConfiguratorSection,
  type ConfiguratorTemplateId,
  type FormulaEmptyRule,
  type FormulaSeparator,
  type PartNumberMode,
  type PreviewSelectionState,
  type SkuMappingRow,
} from "@/src/vezaone/configurator-schema"
import { cn } from "cn"

const NONE_SEPARATOR_VALUE = "__NONE__"

const DEFAULT_SWATCH_COLORS = [
  "#0754CA",
  "#1E293B",
  "#FFFFFF",
  "#FACC15",
  "#DC2626",
  "#16A34A",
  "#F97316",
  "#64748B",
]

interface ConfiguratorBuilderProps {
  value: ConfiguratorSchema
  baseSku: string
  productModel?: string
  onChange: (next: ConfiguratorSchema) => void
}

function getLightTextOnHex(hex: string | undefined): boolean {
  const clean = (hex ?? "").replace("#", "")
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance < 0.6
}

export function ConfiguratorBuilder({
  value,
  baseSku,
  productModel,
  onChange,
}: ConfiguratorBuilderProps) {
  const [previewSelections, setPreviewSelections] =
    React.useState<PreviewSelectionState>(() => getDefaultSelections(value))
  const [addSectionOpen, setAddSectionOpen] = React.useState(false)
  const [addMappingOpen, setAddMappingOpen] = React.useState(false)
  const [importCsvOpen, setImportCsvOpen] = React.useState(false)
  const [copiedSku, setCopiedSku] = React.useState(false)
  const [pendingRemoval, setPendingRemoval] = React.useState<{
    title: string
    description: React.ReactNode
    confirmLabel: string
    onConfirm: () => void
  } | null>(null)

  // Keep preview selection keys valid when schema changes (e.g., product switched or sections added/removed)
  React.useEffect(() => {
    setPreviewSelections((prev) => {
      const defaults = getDefaultSelections(value)
      const nextValues: Record<string, string | string[]> = {}
      for (const section of value.sections) {
        if (section.type === "dropdown_select") {
          for (const field of section.dropdownFields ?? []) {
            const existing = prev.values[field.id]
            const validIds = new Set(field.options.map((o) => o.id))
            if (typeof existing === "string" && validIds.has(existing)) {
              nextValues[field.id] = existing
            } else {
              nextValues[field.id] = defaults.values[field.id] ?? ""
            }
          }
        } else if (
          section.type === "swatch_cards" ||
          section.type === "single_cards"
        ) {
          const existing = prev.values[section.id]
          const validIds = new Set(section.options.map((o) => o.id))
          if (typeof existing === "string" && validIds.has(existing)) {
            nextValues[section.id] = existing
          } else {
            nextValues[section.id] = defaults.values[section.id] ?? ""
          }
        } else if (section.type === "multi_cards") {
          const existing = prev.values[section.id]
          const validIds = new Set(section.options.map((o) => o.id))
          if (Array.isArray(existing)) {
            nextValues[section.id] = existing.filter((id) => validIds.has(id))
          } else {
            nextValues[section.id] = defaults.values[section.id] ?? []
          }
        } else {
          const existing = prev.values[section.id]
          nextValues[section.id] =
            existing !== undefined ? existing : defaults.values[section.id] ?? ""
        }
      }
      return { values: nextValues }
    })
  }, [value])

  const updateSchema = React.useCallback(
    (updater: (prev: ConfiguratorSchema) => ConfiguratorSchema) => {
      const next = updater(value)
      onChange({
        ...next,
        formula: {
          ...next.formula,
          tokens: syncFormulaTokens(next.sections, next.formula.tokens),
        },
      })
    },
    [value, onChange]
  )

  const resolved = React.useMemo(
    () => resolvePartNumber(value, previewSelections, baseSku, productModel),
    [value, previewSelections, baseSku, productModel]
  )

  const summaryRows = React.useMemo(
    () => getSelectionSummaryRows(value, previewSelections),
    [value, previewSelections]
  )

  const orderedFormulaTokens = React.useMemo(
    () => syncFormulaTokens(value.sections, value.formula.tokens),
    [value.sections, value.formula.tokens]
  )

  const sectionMap = React.useMemo(
    () => new Map(value.sections.map((s) => [s.id, s])),
    [value.sections]
  )

  function handleResetPreview() {
    setPreviewSelections(getDefaultSelections(value))
    toast.success("Preview reset to default selections")
  }

  function handleCopyResolvedSku() {
    const text =
      resolved.status === "config_id" && resolved.secondaryCode
        ? `${resolved.partNumber} (${resolved.secondaryCode})`
        : resolved.partNumber
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text)
    }
    setCopiedSku(true)
    toast.success("Part number copied")
    window.setTimeout(() => setCopiedSku(false), 1600)
  }

  function handleLoadTemplate(templateId: ConfiguratorTemplateId) {
    const previous = value
    const template = createStarterTemplate(templateId)
    const templateLabel =
      STARTER_TEMPLATE_OPTIONS.find((t) => t.value === templateId)?.label ??
      "Template"

    // Carry over product model into blank/formula base prefix if empty
    const nextSchema: ConfiguratorSchema = {
      ...template,
      enabled: true,
      configIdPrefix:
        previous.configIdPrefix ||
        `VZ-${(productModel || "CFG").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "CFG"}`,
    }
    onChange(nextSchema)
    setPreviewSelections(getDefaultSelections(nextSchema))

    toast.success(`Loaded ${templateLabel} starter template`, {
      action: {
        label: "Undo",
        onClick: () => {
          onChange(previous)
          setPreviewSelections(getDefaultSelections(previous))
        },
      },
    })
  }

  /* ==================== SECTION MUTATIONS ==================== */

  function handleAddSection(payload: {
    title: string
    type: ConfiguratorControlType
    required: boolean
    unit?: string
    placeholder?: string
  }) {
    const id = uid("sec")
    const newSection: ConfiguratorSection = {
      id,
      title: payload.title,
      type: payload.type,
      required: payload.required,
      collapsed: false,
      options:
        payload.type === "swatch_cards"
          ? [
              {
                id: uid("opt"),
                label: "Black",
                code: "BLK",
                colorHex: "#1E293B",
                isDefault: true,
              },
              {
                id: uid("opt"),
                label: "White",
                code: "WHT",
                colorHex: "#FFFFFF",
              },
            ]
          : payload.type === "single_cards" || payload.type === "multi_cards"
            ? [
                {
                  id: uid("opt"),
                  label: "Standard option",
                  sublabel: "",
                  code: "STD",
                  isDefault: payload.type === "single_cards",
                },
                {
                  id: uid("opt"),
                  label: "Alternative option",
                  sublabel: "",
                  code: "ALT",
                },
              ]
            : [],
      dropdownFields:
        payload.type === "dropdown_select"
          ? [
              {
                id: uid("fld"),
                label: payload.title,
                options: [
                  { id: uid("opt"), label: "Standard", code: "S", isDefault: true },
                  { id: uid("opt"), label: "Optional upgrade", code: "U" },
                ],
              },
            ]
          : undefined,
      unit: payload.type === "number_input" ? payload.unit || "mm" : undefined,
      placeholder:
        payload.type === "text_input"
          ? payload.placeholder || "Enter custom note or engraving text"
          : payload.type === "number_input"
            ? "e.g., 1.8"
            : undefined,
      helperText:
        payload.type === "text_input" || payload.type === "number_input"
          ? ""
          : undefined,
      defaultText: payload.type === "text_input" ? "" : undefined,
      defaultNumber: payload.type === "number_input" ? "" : undefined,
    }

    updateSchema((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection],
    }))
    toast.success(`Added section "${payload.title}"`)
  }

  function updateSection(
    sectionId: string,
    updater: (section: ConfiguratorSection) => ConfiguratorSection
  ) {
    updateSchema((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
    }))
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= value.sections.length) return
    updateSchema((prev) => {
      const next = [...prev.sections]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...prev, sections: next }
    })
  }

  function duplicateSection(section: ConfiguratorSection) {
    const optionIdMap = new Map<string, string>()
    const clonedOptions = section.options.map((o) => {
      const nextId = uid("opt")
      optionIdMap.set(o.id, nextId)
      return { ...o, id: nextId }
    })
    const clonedFields = section.dropdownFields?.map((f) => ({
      ...f,
      id: uid("fld"),
      options: f.options.map((o) => ({ ...o, id: uid("opt") })),
    }))

    const copy: ConfiguratorSection = {
      ...section,
      id: uid("sec"),
      title: `${section.title} (copy)`,
      collapsed: false,
      options: clonedOptions,
      dropdownFields: clonedFields,
    }

    updateSchema((prev) => {
      const idx = prev.sections.findIndex((s) => s.id === section.id)
      const next = [...prev.sections]
      next.splice(idx + 1, 0, copy)
      return { ...prev, sections: next }
    })
    toast.success(`Duplicated "${section.title}"`)
  }

  function deleteSection(sectionId: string) {
    updateSchema((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== sectionId),
    }))
  }

  /* ==================== OPTION MUTATIONS ==================== */

  function addOptionToSection(sectionId: string) {
    updateSection(sectionId, (sec) => {
      const colorHex =
        sec.type === "swatch_cards"
          ? DEFAULT_SWATCH_COLORS[sec.options.length % DEFAULT_SWATCH_COLORS.length]
          : undefined
      return {
        ...sec,
        options: [
          ...sec.options,
          {
            id: uid("opt"),
            label: `Option ${sec.options.length + 1}`,
            sublabel: "",
            code: "",
            colorHex,
            isDefault:
              sec.options.length === 0 &&
              (sec.type === "swatch_cards" || sec.type === "single_cards"),
          },
        ],
      }
    })
  }

  function updateOption(
    sectionId: string,
    optionId: string,
    patch: Partial<ConfiguratorOption>
  ) {
    updateSection(sectionId, (sec) => ({
      ...sec,
      options: sec.options.map((opt) =>
        opt.id === optionId ? { ...opt, ...patch } : opt
      ),
    }))
  }

  function toggleOptionDefault(sectionId: string, optionId: string) {
    updateSection(sectionId, (sec) => {
      if (sec.type === "multi_cards") {
        return {
          ...sec,
          options: sec.options.map((opt) =>
            opt.id === optionId ? { ...opt, isDefault: !opt.isDefault } : opt
          ),
        }
      }
      return {
        ...sec,
        options: sec.options.map((opt) => ({
          ...opt,
          isDefault: opt.id === optionId,
        })),
      }
    })
  }

  function removeOption(sectionId: string, optionId: string) {
    updateSection(sectionId, (sec) => {
      const nextOpts = sec.options.filter((opt) => opt.id !== optionId)
      if (
        (sec.type === "swatch_cards" || sec.type === "single_cards") &&
        nextOpts.length > 0 &&
        !nextOpts.some((o) => o.isDefault)
      ) {
        nextOpts[0] = { ...nextOpts[0], isDefault: true }
      }
      return { ...sec, options: nextOpts }
    })
  }

  /* ==================== DROPDOWN GROUP FIELD MUTATIONS ==================== */

  function addDropdownField(sectionId: string) {
    updateSection(sectionId, (sec) => {
      const existing = sec.dropdownFields ?? []
      return {
        ...sec,
        dropdownFields: [
          ...existing,
          {
            id: uid("fld"),
            label: `Option group ${existing.length + 1}`,
            options: [
              { id: uid("opt"), label: "Standard", code: "S", isDefault: true },
              { id: uid("opt"), label: "Optional", code: "O" },
            ],
          },
        ],
      }
    })
  }

  function updateDropdownField(
    sectionId: string,
    fieldId: string,
    updater: (field: ConfiguratorDropdownField) => ConfiguratorDropdownField
  ) {
    updateSection(sectionId, (sec) => ({
      ...sec,
      dropdownFields: (sec.dropdownFields ?? []).map((f) =>
        f.id === fieldId ? updater(f) : f
      ),
    }))
  }

  function removeDropdownField(sectionId: string, fieldId: string) {
    updateSection(sectionId, (sec) => ({
      ...sec,
      dropdownFields: (sec.dropdownFields ?? []).filter(
        (f) => f.id !== fieldId
      ),
    }))
  }

  /* ==================== FORMULA TOKEN MUTATIONS ==================== */

  function moveFormulaToken(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= orderedFormulaTokens.length) return
    const next = [...orderedFormulaTokens]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    updateSchema((prev) => ({
      ...prev,
      formula: {
        ...prev.formula,
        tokens: next,
      },
    }))
  }

  function updateFormulaToken(
    sectionId: string,
    patch: { enabled?: boolean; prefix?: string }
  ) {
    const next = orderedFormulaTokens.map((t) =>
      t.sectionId === sectionId ? { ...t, ...patch } : t
    )
    updateSchema((prev) => ({
      ...prev,
      formula: {
        ...prev.formula,
        tokens: next,
      },
    }))
  }

  /* ==================== PREVIEW SELECTION HANDLERS ==================== */

  function setPreviewSingleValue(key: string, val: string) {
    setPreviewSelections((prev) => ({
      values: { ...prev.values, [key]: val },
    }))
  }

  function togglePreviewMultiValue(key: string, optionId: string) {
    setPreviewSelections((prev) => {
      const current = prev.values[key]
      const list = Array.isArray(current) ? current : []
      const exists = list.includes(optionId)
      return {
        values: {
          ...prev.values,
          [key]: exists
            ? list.filter((id) => id !== optionId)
            : [...list, optionId],
        },
      }
    })
  }

  /* ==================== RENDER ==================== */

  const showCodeInputs = value.partNumberMode === "formula"
  const activePreviewMappingId =
    resolved.status === "matched" ? resolved.matchedMapping?.id : null

  return (
    <>
      <div className="flex flex-col gap-5 min-w-0">
        {!value.enabled ? (
          <Card className="border border-dashed border-[var(--border-field)] bg-[var(--surface-tint)]/60 shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-14 px-6 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-white border border-[var(--border-subtle)] text-[#0754ca] mb-4">
                <SlidersHorizontalIcon className="size-5" />
              </div>
              <h3 className="font-heading text-base font-semibold text-[#081b49]">
                Configurator is disabled
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-500">
                Buyers will see only the base SKU ({baseSku || "pending"}). Turn on the configurator or load a starter template to build custom options.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <Button
                  type="button"
                  onClick={() =>
                    updateSchema((prev) => ({ ...prev, enabled: true }))
                  }
                >
                  Enable configurator
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleLoadTemplate("safety_helmet")}
                  className="bg-white"
                >
                  Load safety helmet preset
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_372px] items-start min-w-0">
            {/* LEFT COLUMN: Custom Sections Builder + Part Number Resolution */}
            <div className="flex flex-col gap-6 min-w-0">
              {/* Custom Sections Header */}
              <section className="flex flex-col gap-3.5 min-w-0">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-base font-semibold text-[#081b49]">
                        Custom sections
                      </h3>
                      <TabCount count={value.sections.length} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Add unlimited sections, reorder them, or toggle default choices. Changes update the live preview immediately.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAddSectionOpen(true)}
                    className="whitespace-nowrap shrink-0 self-start sm:self-auto bg-white shadow-none"
                  >
                    <PlusIcon className="size-4" />
                    Add section
                  </Button>
                </div>

                {value.sections.length === 0 ? (
                  <Card className="border border-dashed border-[var(--border-field)] bg-white shadow-none">
                    <CardContent className="flex flex-col items-center justify-center py-10 px-6 text-center">
                      <p className="text-sm font-medium text-[#081b49]">
                        No configurator sections yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Click &ldquo;Add section&rdquo; to create your first custom option group, or choose a starter template above.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setAddSectionOpen(true)}
                        className="mt-4 shadow-none"
                      >
                        <PlusIcon className="size-4" />
                        Add section
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="flex flex-col gap-3 min-w-0">
                    {value.sections.map((section, idx) => {
                      const meta = getControlTypeMeta(section.type)
                      const isCollapsed = Boolean(section.collapsed)
                      return (
                        <Card
                          key={section.id}
                          className="border border-[var(--border-subtle)] bg-white shadow-[var(--shadow-card)] overflow-hidden min-w-0"
                        >
                          {/* Collapsible Section Header */}
                          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] bg-white px-4 py-3">
                            <button
                              type="button"
                              aria-label={
                                isCollapsed
                                  ? `Expand ${section.title}`
                                  : `Collapse ${section.title}`
                              }
                              onClick={() =>
                                updateSection(section.id, (s) => ({
                                  ...s,
                                  collapsed: !s.collapsed,
                                }))
                              }
                              className="flex size-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#081b49] transition-colors cursor-pointer"
                            >
                              {isCollapsed ? (
                                <ChevronRightIcon className="size-4" />
                              ) : (
                                <ChevronDownIcon className="size-4" />
                              )}
                            </button>

                            <Input
                              value={section.title}
                              onChange={(e) =>
                                updateSection(section.id, (s) => ({
                                  ...s,
                                  title: e.target.value,
                                }))
                              }
                              aria-label="Section title"
                              placeholder="Section title"
                              className="h-8 min-w-[140px] flex-1 border-transparent bg-transparent px-2 text-sm font-semibold text-[#081b49] shadow-none hover:border-[var(--border-field)] focus-visible:border-[var(--blue)] focus-visible:bg-white"
                            />

                            <span className="inline-flex shrink-0 items-center rounded-[5px] border border-[var(--border-subtle)] bg-[var(--surface-tint)] px-2 py-0.5 text-[11px] font-medium text-[#34466a]">
                              {meta.shortLabel}
                            </span>

                            <div className="flex items-center gap-1.5 pl-1 shrink-0">
                              <Switch
                                id={`req-${section.id}`}
                                checked={section.required}
                                onCheckedChange={(checked) =>
                                  updateSection(section.id, (s) => ({
                                    ...s,
                                    required: checked,
                                  }))
                                }
                              />
                              <Label
                                htmlFor={`req-${section.id}`}
                                className="text-xs font-medium text-slate-600 cursor-pointer select-none w-[52px]"
                              >
                                {section.required ? "Required" : "Optional"}
                              </Label>
                            </div>

                            <div className="flex items-center gap-0.5 ml-auto shrink-0">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                title="Move section up"
                                aria-label={`Move ${section.title} up`}
                                disabled={idx === 0}
                                onClick={() => moveSection(idx, -1)}
                              >
                                <ArrowUpIcon className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                title="Move section down"
                                aria-label={`Move ${section.title} down`}
                                disabled={idx === value.sections.length - 1}
                                onClick={() => moveSection(idx, 1)}
                              >
                                <ArrowDownIcon className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                title="Duplicate section"
                                aria-label={`Duplicate ${section.title}`}
                                onClick={() => duplicateSection(section)}
                              >
                                <CopyIcon className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                title="Remove section"
                                aria-label={`Remove ${section.title}`}
                                className="text-slate-500 hover:text-[#c62828] hover:bg-red-50"
                                onClick={() =>
                                  setPendingRemoval({
                                    title: "Remove section?",
                                    description: (
                                      <>
                                        This will remove{" "}
                                        <span className="font-semibold text-[#081b49]">
                                          {section.title || "this section"}
                                        </span>{" "}
                                        and all of its options from the configurator.
                                      </>
                                    ),
                                    confirmLabel: "Remove section",
                                    onConfirm: () => deleteSection(section.id),
                                  })
                                }
                              >
                                <Trash2Icon className="size-3.5" />
                              </Button>
                            </div>
                          </div>

                          {/* Section Body */}
                          {!isCollapsed && (
                            <CardContent className="p-4 flex flex-col gap-3 min-w-0">
                              {/* Swatch, Single-select, Multi-select */}
                              {(section.type === "swatch_cards" ||
                                section.type === "single_cards" ||
                                section.type === "multi_cards") && (
                                <>
                                  {section.options.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-2">
                                      No options yet. Click &ldquo;Add option&rdquo; below.
                                    </p>
                                  ) : (
                                    <div className="flex flex-col gap-2 min-w-0">
                                      {/* Column headers on md+ */}
                                      <div
                                        className={cn(
                                          "hidden md:grid gap-2 px-1 text-[11px] font-semibold text-slate-500",
                                          section.type === "swatch_cards"
                                            ? showCodeInputs
                                              ? "grid-cols-[44px_minmax(0,1.2fr)_minmax(0,1.1fr)_76px_74px_34px]"
                                              : "grid-cols-[44px_minmax(0,1.2fr)_minmax(0,1.3fr)_74px_34px]"
                                            : showCodeInputs
                                              ? "grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_76px_74px_34px]"
                                              : "grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_74px_34px]"
                                        )}
                                      >
                                        {section.type === "swatch_cards" && (
                                          <span>Color</span>
                                        )}
                                        <span>Label</span>
                                        <span>Sub-label (optional)</span>
                                        {showCodeInputs && <span>SKU code</span>}
                                        <span className="text-center">Default</span>
                                        <span className="sr-only">Remove</span>
                                      </div>

                                      {section.options.map((opt) => (
                                        <div
                                          key={opt.id}
                                          className={cn(
                                            "grid grid-cols-1 gap-2 items-center rounded-md border border-[var(--border-subtle)] bg-slate-50/40 p-2 md:border-transparent md:bg-transparent md:p-0",
                                            section.type === "swatch_cards"
                                              ? showCodeInputs
                                                ? "md:grid-cols-[44px_minmax(0,1.2fr)_minmax(0,1.1fr)_76px_74px_34px]"
                                                : "md:grid-cols-[44px_minmax(0,1.2fr)_minmax(0,1.3fr)_74px_34px]"
                                              : showCodeInputs
                                                ? "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_76px_74px_34px]"
                                                : "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_74px_34px]"
                                          )}
                                        >
                                          {section.type === "swatch_cards" && (
                                            <label
                                              className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--border-field)] bg-white overflow-hidden"
                                              title={`Pick color (${opt.colorHex ?? "#0754CA"})`}
                                            >
                                              <input
                                                type="color"
                                                aria-label={`Color for ${opt.label}`}
                                                value={opt.colorHex ?? "#0754CA"}
                                                onChange={(e) =>
                                                  updateOption(
                                                    section.id,
                                                    opt.id,
                                                    { colorHex: e.target.value }
                                                  )
                                                }
                                                className="absolute inset-0 size-full cursor-pointer opacity-0"
                                              />
                                              <span
                                                className="size-6 rounded-[4px] border border-black/15"
                                                style={{
                                                  backgroundColor:
                                                    opt.colorHex ?? "#0754CA",
                                                }}
                                              />
                                            </label>
                                          )}

                                          <Input
                                            value={opt.label}
                                            onChange={(e) =>
                                              updateOption(section.id, opt.id, {
                                                label: e.target.value,
                                              })
                                            }
                                            placeholder="Option label"
                                            className="h-9 bg-white shadow-none min-w-0"
                                          />

                                          <Input
                                            value={opt.sublabel ?? ""}
                                            onChange={(e) =>
                                              updateOption(section.id, opt.id, {
                                                sublabel: e.target.value,
                                              })
                                            }
                                            placeholder="Detail or spec note"
                                            className="h-9 bg-white shadow-none min-w-0"
                                          />

                                          {showCodeInputs && (
                                            <Input
                                              value={opt.code ?? ""}
                                              onChange={(e) =>
                                                updateOption(
                                                  section.id,
                                                  opt.id,
                                                  {
                                                    code: normalizeCodeToken(
                                                      e.target.value
                                                    ),
                                                  }
                                                )
                                              }
                                              placeholder="Code"
                                              aria-label={`SKU code token for ${opt.label}`}
                                              className="h-9 bg-white shadow-none font-medium tabular-nums min-w-0"
                                            />
                                          )}

                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleOptionDefault(
                                                section.id,
                                                opt.id
                                              )
                                            }
                                            className={cn(
                                              "h-9 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                                              opt.isDefault
                                                ? "border-blue-200 bg-blue-50 text-[#0754ca] font-semibold"
                                                : "border-[var(--border-field)] bg-white text-slate-500 hover:text-[#081b49] hover:bg-slate-50"
                                            )}
                                          >
                                            {opt.isDefault
                                              ? "Default"
                                              : "Set def."}
                                          </button>

                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label={`Remove ${opt.label}`}
                                            className="text-slate-400 hover:text-[#c62828] hover:bg-red-50 justify-self-end md:justify-self-center"
                                            onClick={() =>
                                              setPendingRemoval({
                                                title: "Remove option?",
                                                description: (
                                                  <>
                                                    Remove{" "}
                                                    <span className="font-semibold text-[#081b49]">
                                                      {opt.label || "this option"}
                                                    </span>{" "}
                                                    from {section.title}.
                                                  </>
                                                ),
                                                confirmLabel: "Remove option",
                                                onConfirm: () =>
                                                  removeOption(
                                                    section.id,
                                                    opt.id
                                                  ),
                                              })
                                            }
                                          >
                                            <Trash2Icon className="size-3.5" />
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="pt-1">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        addOptionToSection(section.id)
                                      }
                                      className="shadow-none"
                                    >
                                      <PlusIcon className="size-3.5" />
                                      Add option
                                    </Button>
                                  </div>
                                </>
                              )}

                              {/* Dropdown select (supports grouped multiple fields!) */}
                              {section.type === "dropdown_select" && (
                                <div className="flex flex-col gap-4 min-w-0">
                                  {(section.dropdownFields ?? []).map(
                                    (field) => (
                                      <div
                                        key={field.id}
                                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/40 p-3 flex flex-col gap-2.5 min-w-0"
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <Label className="text-xs font-semibold text-slate-500 shrink-0">
                                            Dropdown field
                                          </Label>
                                          <Input
                                            value={field.label}
                                            onChange={(e) =>
                                              updateDropdownField(
                                                section.id,
                                                field.id,
                                                (f) => ({
                                                  ...f,
                                                  label: e.target.value,
                                                })
                                              )
                                            }
                                            placeholder="Field label (e.g., Packaging)"
                                            className="h-8 bg-white shadow-none text-sm font-semibold min-w-0 flex-1"
                                          />
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            aria-label={`Remove dropdown field ${field.label}`}
                                            className="text-slate-400 hover:text-[#c62828] hover:bg-red-50 shrink-0"
                                            onClick={() =>
                                              setPendingRemoval({
                                                title: "Remove dropdown field?",
                                                description: (
                                                  <>
                                                    Remove{" "}
                                                    <span className="font-semibold text-[#081b49]">
                                                      {field.label ||
                                                        "this field"}
                                                    </span>{" "}
                                                    and its choices from{" "}
                                                    {section.title}.
                                                  </>
                                                ),
                                                confirmLabel: "Remove field",
                                                onConfirm: () =>
                                                  removeDropdownField(
                                                    section.id,
                                                    field.id
                                                  ),
                                              })
                                            }
                                          >
                                            <Trash2Icon className="size-3.5" />
                                          </Button>
                                        </div>

                                        <div className="flex flex-col gap-2 min-w-0">
                                          {field.options.map((opt) => (
                                            <div
                                              key={opt.id}
                                              className={cn(
                                                "grid grid-cols-1 gap-2 items-center",
                                                showCodeInputs
                                                  ? "sm:grid-cols-[minmax(0,1fr)_82px_74px_34px]"
                                                  : "sm:grid-cols-[minmax(0,1fr)_74px_34px]"
                                              )}
                                            >
                                              <Input
                                                value={opt.label}
                                                onChange={(e) =>
                                                  updateDropdownField(
                                                    section.id,
                                                    field.id,
                                                    (f) => ({
                                                      ...f,
                                                      options: f.options.map(
                                                        (o) =>
                                                          o.id === opt.id
                                                            ? {
                                                                ...o,
                                                                label:
                                                                  e.target
                                                                    .value,
                                                              }
                                                            : o
                                                      ),
                                                    })
                                                  )
                                                }
                                                placeholder="Choice label"
                                                className="h-8 bg-white shadow-none min-w-0"
                                              />

                                              {showCodeInputs && (
                                                <Input
                                                  value={opt.code ?? ""}
                                                  onChange={(e) =>
                                                    updateDropdownField(
                                                      section.id,
                                                      field.id,
                                                      (f) => ({
                                                        ...f,
                                                        options: f.options.map(
                                                          (o) =>
                                                            o.id === opt.id
                                                              ? {
                                                                  ...o,
                                                                  code: normalizeCodeToken(
                                                                    e.target
                                                                      .value
                                                                  ),
                                                                }
                                                              : o
                                                        ),
                                                      })
                                                    )
                                                  }
                                                  placeholder="Code"
                                                  className="h-8 bg-white shadow-none tabular-nums min-w-0"
                                                />
                                              )}

                                              <button
                                                type="button"
                                                onClick={() =>
                                                  updateDropdownField(
                                                    section.id,
                                                    field.id,
                                                    (f) => ({
                                                      ...f,
                                                      options: f.options.map(
                                                        (o) => ({
                                                          ...o,
                                                          isDefault:
                                                            o.id === opt.id,
                                                        })
                                                      ),
                                                    })
                                                  )
                                                }
                                                className={cn(
                                                  "h-8 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                                                  opt.isDefault
                                                    ? "border-blue-200 bg-blue-50 text-[#0754ca] font-semibold"
                                                    : "border-[var(--border-field)] bg-white text-slate-500 hover:text-[#081b49]"
                                                )}
                                              >
                                                {opt.isDefault
                                                  ? "Default"
                                                  : "Set def."}
                                              </button>

                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={`Remove ${opt.label}`}
                                                className="text-slate-400 hover:text-[#c62828] hover:bg-red-50 justify-self-end sm:justify-self-center"
                                                onClick={() =>
                                                  setPendingRemoval({
                                                    title: "Remove choice?",
                                                    description: (
                                                      <>
                                                        Remove{" "}
                                                        <span className="font-semibold text-[#081b49]">
                                                          {opt.label ||
                                                            "this choice"}
                                                        </span>{" "}
                                                        from {field.label}.
                                                      </>
                                                    ),
                                                    confirmLabel: "Remove",
                                                    onConfirm: () =>
                                                      updateDropdownField(
                                                        section.id,
                                                        field.id,
                                                        (f) => {
                                                          const nextOpts =
                                                            f.options.filter(
                                                              (o) =>
                                                                o.id !== opt.id
                                                            )
                                                          if (
                                                            nextOpts.length >
                                                              0 &&
                                                            !nextOpts.some(
                                                              (o) => o.isDefault
                                                            )
                                                          ) {
                                                            nextOpts[0] = {
                                                              ...nextOpts[0],
                                                              isDefault: true,
                                                            }
                                                          }
                                                          return {
                                                            ...f,
                                                            options: nextOpts,
                                                          }
                                                        }
                                                      ),
                                                  })
                                                }
                                              >
                                                <Trash2Icon className="size-3.5" />
                                              </Button>
                                            </div>
                                          ))}
                                        </div>

                                        <div>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 px-2 text-xs text-[#0754ca] hover:text-[#0754ca] hover:bg-blue-50"
                                            onClick={() =>
                                              updateDropdownField(
                                                section.id,
                                                field.id,
                                                (f) => ({
                                                  ...f,
                                                  options: [
                                                    ...f.options,
                                                    {
                                                      id: uid("opt"),
                                                      label: `Choice ${f.options.length + 1}`,
                                                      code: "",
                                                      isDefault:
                                                        f.options.length === 0,
                                                    },
                                                  ],
                                                })
                                              )
                                            }
                                          >
                                            <PlusIcon className="size-3.5" />
                                            Add option
                                          </Button>
                                        </div>
                                      </div>
                                    )
                                  )}

                                  <div>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        addDropdownField(section.id)
                                      }
                                      className="shadow-none"
                                    >
                                      <PlusIcon className="size-3.5" />
                                      Add dropdown field
                                    </Button>
                                  </div>
                                </div>
                              )}

                              {/* Text / notes input */}
                              {section.type === "text_input" && (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Placeholder text
                                    </Label>
                                    <Input
                                      value={section.placeholder ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          placeholder: e.target.value,
                                        }))
                                      }
                                      placeholder="e.g., Add engraving or crew ID"
                                      className="shadow-none"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Helper text (optional)
                                    </Label>
                                    <Input
                                      value={section.helperText ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          helperText: e.target.value,
                                        }))
                                      }
                                      placeholder="Shown under the field for buyers"
                                      className="shadow-none"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Default text (optional)
                                    </Label>
                                    <Input
                                      value={section.defaultText ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          defaultText: e.target.value,
                                        }))
                                      }
                                      placeholder="Leave blank if empty by default"
                                      className="shadow-none"
                                    />
                                  </div>
                                  {showCodeInputs && (
                                    <div className="flex flex-col gap-1.5">
                                      <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                        Formula token when filled
                                      </Label>
                                      <Input
                                        value={section.textTokenCode ?? ""}
                                        onChange={(e) =>
                                          updateSection(section.id, (s) => ({
                                            ...s,
                                            textTokenCode: normalizeCodeToken(
                                              e.target.value
                                            ),
                                          }))
                                        }
                                        placeholder="e.g., ENG"
                                        className="shadow-none tabular-nums"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Number / measurement input */}
                              {section.type === "number_input" && (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Unit suffix
                                    </Label>
                                    <Input
                                      value={section.unit ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          unit: e.target.value,
                                        }))
                                      }
                                      placeholder="e.g., m, mm, kg"
                                      className="shadow-none tabular-nums"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Default value
                                    </Label>
                                    <Input
                                      type="number"
                                      value={section.defaultNumber ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          defaultNumber: e.target.value,
                                        }))
                                      }
                                      placeholder="e.g., 1.8"
                                      className="shadow-none tabular-nums"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Placeholder
                                    </Label>
                                    <Input
                                      value={section.placeholder ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          placeholder: e.target.value,
                                        }))
                                      }
                                      placeholder="e.g., 1.8"
                                      className="shadow-none"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Minimum (optional)
                                    </Label>
                                    <Input
                                      type="number"
                                      value={section.min ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          min:
                                            e.target.value === ""
                                              ? undefined
                                              : Number(e.target.value),
                                        }))
                                      }
                                      className="shadow-none tabular-nums"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                      Maximum (optional)
                                    </Label>
                                    <Input
                                      type="number"
                                      value={section.max ?? ""}
                                      onChange={(e) =>
                                        updateSection(section.id, (s) => ({
                                          ...s,
                                          max:
                                            e.target.value === ""
                                              ? undefined
                                              : Number(e.target.value),
                                        }))
                                      }
                                      className="shadow-none tabular-nums"
                                    />
                                  </div>
                                  {showCodeInputs ? (
                                    <div className="flex flex-col gap-1.5">
                                      <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                        Formula prefix
                                      </Label>
                                      <Input
                                        value={section.numberCodePrefix ?? ""}
                                        onChange={(e) =>
                                          updateSection(section.id, (s) => ({
                                            ...s,
                                            numberCodePrefix:
                                              normalizeCodeToken(
                                                e.target.value
                                              ),
                                          }))
                                        }
                                        placeholder="e.g., L"
                                        className="shadow-none tabular-nums"
                                      />
                                    </div>
                                  ) : (
                                    <div className="flex flex-col gap-1.5">
                                      <Label className="text-xs font-semibold text-[var(--text-primary)]">
                                        Helper text (optional)
                                      </Label>
                                      <Input
                                        value={section.helperText ?? ""}
                                        onChange={(e) =>
                                          updateSection(section.id, (s) => ({
                                            ...s,
                                            helperText: e.target.value,
                                          }))
                                        }
                                        placeholder="Shown below input"
                                        className="shadow-none"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* Part Number Resolution Card */}
              <Card className="border border-[var(--border-subtle)] bg-white shadow-[var(--shadow-card)] min-w-0">
                <CardHeader className="gap-3 pb-4">
                  <div className="flex flex-col gap-1">
                    <CardTitle className="font-heading text-base font-semibold text-[#081b49]">
                      Part number resolution
                    </CardTitle>
                    <CardDescription>
                      Choose how buyer selections resolve into an OEM part number or VezaOne configuration code.
                    </CardDescription>
                  </div>
                  <div className="min-w-0 overflow-x-auto">
                    <SegmentedControl<PartNumberMode>
                      ariaLabel="Part number resolution mode"
                      variant="default"
                      value={value.partNumberMode}
                      onValueChange={(mode) =>
                        updateSchema((prev) => ({
                          ...prev,
                          partNumberMode: mode,
                        }))
                      }
                      options={[
                        {
                          value: "lookup",
                          label: "SKU lookup table",
                          count: value.lookupMappings.length,
                        },
                        { value: "formula", label: "Formula builder" },
                        {
                          value: "base_plus_id",
                          label: "Base SKU + Config ID",
                        },
                      ]}
                    />
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-4 min-w-0">
                  {/* MODE 1: SKU LOOKUP TABLE */}
                  {value.partNumberMode === "lookup" && (
                    <>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Switch
                            id="restrict-mapped-toggle"
                            checked={value.restrictToMapped}
                            onCheckedChange={(checked) =>
                              updateSchema((prev) => ({
                                ...prev,
                                restrictToMapped: checked,
                              }))
                            }
                          />
                          <Label
                            htmlFor="restrict-mapped-toggle"
                            className="text-xs font-medium text-[#34466a] cursor-pointer"
                          >
                            Restrict buyer to mapped combinations only
                          </Label>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setImportCsvOpen(true)}
                            className="shadow-none"
                          >
                            <FileSpreadsheetIcon className="size-3.5" />
                            Import CSV
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setAddMappingOpen(true)}
                            className="shadow-none"
                          >
                            <PlusIcon className="size-3.5" />
                            Add mapping
                          </Button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-[var(--border-subtle)] overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-[var(--surface-tint)]/60">
                              <TableHead className="min-w-[165px]">
                                OEM part number
                              </TableHead>
                              <TableHead className="min-w-[220px]">
                                Combination
                              </TableHead>
                              <TableHead className="w-[70px] text-right">
                                Remove
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {value.lookupMappings.length === 0 ? (
                              <TableRow>
                                <TableCell
                                  colSpan={3}
                                  className="py-8 text-center text-sm text-slate-500"
                                >
                                  No SKU mappings yet. Click &ldquo;Add mapping&rdquo; or import a CSV file to link combinations to OEM part numbers.
                                </TableCell>
                              </TableRow>
                            ) : (
                              value.lookupMappings.map((row) => {
                                const isActiveMatch =
                                  activePreviewMappingId === row.id
                                return (
                                  <TableRow
                                    key={row.id}
                                    className={cn(
                                      isActiveMatch && "bg-blue-50/60"
                                    )}
                                  >
                                    <TableCell className="align-middle">
                                      <div className="flex flex-col gap-1">
                                        <Input
                                          value={row.sku}
                                          onChange={(e) =>
                                            updateSchema((prev) => ({
                                              ...prev,
                                              lookupMappings:
                                                prev.lookupMappings.map((m) =>
                                                  m.id === row.id
                                                    ? {
                                                        ...m,
                                                        sku: e.target.value,
                                                      }
                                                    : m
                                                ),
                                            }))
                                          }
                                          className="h-8 w-full min-w-[140px] bg-white font-semibold tabular-nums shadow-none"
                                          aria-label={`OEM part number for ${row.sku}`}
                                        />
                                        {isActiveMatch && (
                                          <span className="text-[11px] font-medium text-[#0754ca]">
                                            Matches live preview
                                          </span>
                                        )}
                                      </div>
                                    </TableCell>
                                    <TableCell className="align-middle">
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-xs font-medium text-[#081b49]">
                                          {formatMappingCombination(value, row)}
                                        </span>
                                        {row.label && (
                                          <span className="text-[11px] text-slate-500">
                                            {row.label}
                                          </span>
                                        )}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right align-middle">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label={`Remove mapping ${row.sku}`}
                                        className="text-slate-400 hover:text-[#c62828] hover:bg-red-50"
                                        onClick={() =>
                                          setPendingRemoval({
                                            title: "Remove SKU mapping?",
                                            description: (
                                              <>
                                                Remove mapping{" "}
                                                <span className="font-semibold tabular-nums text-[#081b49]">
                                                  {row.sku}
                                                </span>{" "}
                                                from the lookup table.
                                              </>
                                            ),
                                            confirmLabel: "Remove mapping",
                                            onConfirm: () =>
                                              updateSchema((prev) => ({
                                                ...prev,
                                                lookupMappings:
                                                  prev.lookupMappings.filter(
                                                    (m) => m.id !== row.id
                                                  ),
                                              })),
                                          })
                                        }
                                      >
                                        <Trash2Icon className="size-3.5" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                )
                              })
                            )}
                          </TableBody>
                        </Table>
                      </div>

                      <p className="text-xs text-slate-500">
                        {value.restrictToMapped
                          ? "Unmapped combinations are blocked in the buyer configurator."
                          : "Unmapped combinations automatically fall back to a VezaOne Configuration ID."}
                      </p>
                    </>
                  )}

                  {/* MODE 2: FORMULA BUILDER */}
                  {value.partNumberMode === "formula" && (
                    <div className="flex flex-col gap-5 min-w-0">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor="formula-prefix"
                            className="text-xs font-semibold text-slate-600"
                          >
                            Base prefix
                          </Label>
                          <Input
                            id="formula-prefix"
                            value={value.formula.basePrefix}
                            onChange={(e) =>
                              updateSchema((prev) => ({
                                ...prev,
                                formula: {
                                  ...prev.formula,
                                  basePrefix: e.target.value,
                                },
                              }))
                            }
                            placeholder="e.g., 3M-X5"
                            className="shadow-none tabular-nums"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor="formula-sep"
                            className="text-xs font-semibold text-slate-600"
                          >
                            Separator
                          </Label>
                          <Select
                            value={
                              value.formula.separator === ""
                                ? NONE_SEPARATOR_VALUE
                                : value.formula.separator
                            }
                            onValueChange={(v) =>
                              updateSchema((prev) => ({
                                ...prev,
                                formula: {
                                  ...prev.formula,
                                  separator: (v === NONE_SEPARATOR_VALUE
                                    ? ""
                                    : v) as FormulaSeparator,
                                },
                              }))
                            }
                          >
                            <SelectTrigger
                              id="formula-sep"
                              className="w-full min-w-0 shadow-none"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="-">Hyphen (-)</SelectItem>
                              <SelectItem value="/">Slash (/)</SelectItem>
                              <SelectItem value=".">Period (.)</SelectItem>
                              <SelectItem value={NONE_SEPARATOR_VALUE}>
                                None
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor="formula-empty"
                            className="text-xs font-semibold text-slate-600"
                          >
                            Empty selection rule
                          </Label>
                          <Select
                            value={value.formula.emptyRule}
                            onValueChange={(v) =>
                              updateSchema((prev) => ({
                                ...prev,
                                formula: {
                                  ...prev.formula,
                                  emptyRule: v as FormulaEmptyRule,
                                },
                              }))
                            }
                          >
                            <SelectTrigger
                              id="formula-empty"
                              className="w-full min-w-0 shadow-none"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="omit">Omit token</SelectItem>
                              <SelectItem value="fallback">
                                Use fallback code
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {value.formula.emptyRule === "fallback" && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="flex flex-col gap-1.5">
                            <Label
                              htmlFor="formula-fallback"
                              className="text-xs font-semibold text-slate-600"
                            >
                              Fallback code
                            </Label>
                            <Input
                              id="formula-fallback"
                              value={value.formula.fallbackCode}
                              onChange={(e) =>
                                updateSchema((prev) => ({
                                  ...prev,
                                  formula: {
                                    ...prev.formula,
                                    fallbackCode: normalizeCodeToken(
                                      e.target.value
                                    ),
                                  },
                                }))
                              }
                              placeholder="e.g., N0"
                              className="shadow-none tabular-nums"
                            />
                          </div>
                        </div>
                      )}

                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/60 p-3 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#34466a]">
                            Multi-select rule: Prefix + joined codes
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Edit option SKU codes inside each section card above.
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                          {value.formula.basePrefix.trim() && (
                            <span className="inline-flex items-center rounded-[5px] border border-blue-200 bg-white px-2 py-0.5 font-semibold text-[#081b49]">
                              {value.formula.basePrefix.trim()}
                            </span>
                          )}
                          {orderedFormulaTokens
                            .filter((t) => t.enabled)
                            .map((t, idx) => {
                              const sec = sectionMap.get(t.sectionId)
                              if (!sec) return null
                              return (
                                <React.Fragment key={t.sectionId}>
                                  {(idx > 0 ||
                                    value.formula.basePrefix.trim()) &&
                                    value.formula.separator && (
                                      <span className="text-slate-400 font-semibold">
                                        {value.formula.separator}
                                      </span>
                                    )}
                                  <span className="inline-flex items-center rounded-[5px] border border-[var(--border-field)] bg-white px-2 py-0.5 font-medium text-[#34466a]">
                                    {t.prefix ? `${t.prefix} + ` : ""}
                                    {sec.title}
                                  </span>
                                </React.Fragment>
                              )
                            })}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <Label className="text-xs font-semibold text-slate-600">
                          Token sequence
                        </Label>
                        {orderedFormulaTokens.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            Add custom sections above to include them in the formula sequence.
                          </p>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {orderedFormulaTokens.map((rule, idx) => {
                              const sec = sectionMap.get(rule.sectionId)
                              if (!sec) return null
                              return (
                                <div
                                  key={rule.sectionId}
                                  className={cn(
                                    "flex flex-wrap items-center gap-2.5 rounded-lg border px-3 py-2",
                                    rule.enabled
                                      ? "border-[var(--border-subtle)] bg-white"
                                      : "border-slate-200/70 bg-slate-50/70 opacity-75"
                                  )}
                                >
                                  <Switch
                                    checked={rule.enabled}
                                    onCheckedChange={(checked) =>
                                      updateFormulaToken(rule.sectionId, {
                                        enabled: checked,
                                      })
                                    }
                                    aria-label={`Include ${sec.title} in formula`}
                                  />
                                  <div className="min-w-[120px] flex-1">
                                    <p className="text-sm font-medium text-[#081b49] truncate">
                                      {sec.title}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {getControlTypeMeta(sec.type).shortLabel}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Label className="text-[11px] text-slate-500">
                                      Prefix
                                    </Label>
                                    <Input
                                      value={rule.prefix ?? ""}
                                      onChange={(e) =>
                                        updateFormulaToken(rule.sectionId, {
                                          prefix: normalizeCodeToken(
                                            e.target.value
                                          ),
                                        })
                                      }
                                      placeholder="None"
                                      className="h-8 w-[72px] bg-white shadow-none tabular-nums text-xs"
                                      disabled={!rule.enabled}
                                    />
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      disabled={idx === 0}
                                      aria-label={`Move ${sec.title} token up`}
                                      onClick={() => moveFormulaToken(idx, -1)}
                                    >
                                      <ArrowUpIcon className="size-3.5" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-sm"
                                      disabled={
                                        idx === orderedFormulaTokens.length - 1
                                      }
                                      aria-label={`Move ${sec.title} token down`}
                                      onClick={() => moveFormulaToken(idx, 1)}
                                    >
                                      <ArrowDownIcon className="size-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* MODE 3: BASE SKU + CONFIG ID */}
                  {value.partNumberMode === "base_plus_id" && (
                    <div className="flex flex-col gap-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/60 p-3.5">
                          <span className="text-xs font-medium text-slate-500">
                            Product base SKU
                          </span>
                          <p className="mt-1 text-base font-semibold text-[#081b49] tabular-nums break-all">
                            {baseSku || "SKU-PENDING"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/60 p-3.5">
                          <span className="text-xs font-medium text-slate-500">
                            Auto-generated Configuration ID
                          </span>
                          <p className="mt-1 text-base font-semibold text-[#0754ca] tabular-nums break-all">
                            {resolved.secondaryCode}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor="config-id-prefix"
                            className="text-xs font-semibold text-slate-600"
                          >
                            Configuration ID prefix
                          </Label>
                          <Input
                            id="config-id-prefix"
                            value={value.configIdPrefix ?? ""}
                            onChange={(e) =>
                              updateSchema((prev) => ({
                                ...prev,
                                configIdPrefix: e.target.value
                                  .toUpperCase()
                                  .replace(/\s+/g, ""),
                              }))
                            }
                            placeholder={`VZ-${(productModel || "CFG").toUpperCase()}`}
                            className="shadow-none tabular-nums"
                          />
                        </div>
                      </div>

                      <p className="text-xs text-slate-500">
                        Use this mode when there is no dynamic OEM part number. Buyers keep the product base SKU alongside a unique VezaOne Configuration ID generated from their active selections.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* RIGHT COLUMN: Light-Blue Live Preview Card */}
            <aside className="xl:sticky xl:top-4 min-w-0">
              <div className="rounded-[var(--radius-panel)] border border-[var(--border-subtle)] bg-[var(--surface-tint)] p-5 shadow-[var(--shadow-card)] flex flex-col gap-4 min-w-0">
                {/* Preview Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-semibold text-[#081b49]">
                      Your configuration
                    </h3>
                    <p className="text-xs text-slate-500">
                      Live buyer preview
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetPreview}
                    className="h-8 bg-white px-2.5 text-xs shadow-none shrink-0"
                  >
                    <RotateCcwIcon className="size-3.5" />
                    Reset preview
                  </Button>
                </div>

                {/* Live Resolved Part Number Display */}
                <div className="rounded-lg border border-[var(--border-subtle)] bg-white p-3.5 flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {value.partNumberMode === "base_plus_id"
                        ? "Base SKU"
                        : "Resolved part number"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyResolvedSku}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#0754ca] hover:bg-blue-50 transition-colors cursor-pointer"
                    >
                      {copiedSku ? (
                        <>
                          <CheckIcon className="size-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <CopyIcon className="size-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <p
                    className={cn(
                      "text-xl font-bold tracking-tight tabular-nums break-all leading-snug",
                      resolved.status === "unmapped_blocked"
                        ? "text-[#c62828]"
                        : "text-[#081b49]"
                    )}
                  >
                    {resolved.partNumber}
                  </p>

                  {resolved.secondaryCode && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                      <span className="text-slate-500">
                        {value.partNumberMode === "base_plus_id"
                          ? "Configuration ID:"
                          : resolved.status === "fallback"
                            ? "Base SKU:"
                            : "Reference ID:"}
                      </span>
                      <span className="rounded-[5px] bg-[var(--surface-tint)] border border-[var(--border-subtle)] px-1.5 py-0.5 font-semibold text-[#0754ca]">
                        {resolved.secondaryCode}
                      </span>
                    </div>
                  )}

                  <div className="pt-0.5 flex items-center gap-1.5 text-[11px] font-medium">
                    {resolved.status === "unmapped_blocked" ? (
                      <span className="inline-flex items-center gap-1 text-[#c62828]">
                        <AlertTriangleIcon className="size-3 shrink-0" />
                        {resolved.statusLabel}
                      </span>
                    ) : resolved.status === "fallback" ? (
                      <span className="text-amber-700">
                        {resolved.statusLabel}
                      </span>
                    ) : (
                      <span className="text-emerald-700">
                        {resolved.statusLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Interactive Preview Controls */}
                {value.sections.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Add sections on the left to preview interactive buyer choices here.
                  </p>
                ) : (
                  <div className="flex flex-col gap-4 min-w-0">
                    {value.sections.map((section) => (
                      <div key={section.id} className="flex flex-col gap-2 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#081b49]">
                            {section.title}
                            {section.required && (
                              <span className="ml-0.5 text-[#c62828]">*</span>
                            )}
                          </span>
                          {section.type === "multi_cards" && (
                            <span className="text-[11px] text-slate-500">
                              Select any
                            </span>
                          )}
                        </div>

                        {/* Color Swatch Cards */}
                        {section.type === "swatch_cards" && (
                          <div className="grid grid-cols-2 gap-1.5">
                            {section.options.map((opt) => {
                              const selected =
                                previewSelections.values[section.id] === opt.id
                              const reachable = isOptionInAnyMapping(
                                value,
                                section.id,
                                opt.id
                              )
                              const darkBg = getLightTextOnHex(opt.colorHex)
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setPreviewSingleValue(section.id, opt.id)
                                  }
                                  className={cn(
                                    "flex items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0",
                                    selected
                                      ? "border-[#0754ca] bg-white ring-1 ring-[#0754ca]/30"
                                      : reachable
                                        ? "border-[var(--border-subtle)] bg-white/80 hover:bg-white hover:border-[var(--border-field)]"
                                        : "border-dashed border-slate-300 bg-white/40 opacity-55"
                                  )}
                                >
                                  <span
                                    className="flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-black/15"
                                    style={{
                                      backgroundColor:
                                        opt.colorHex ?? "#0754CA",
                                    }}
                                  >
                                    {selected && (
                                      <CheckIcon
                                        className={cn(
                                          "size-3 stroke-[2.5]",
                                          darkBg
                                            ? "text-white"
                                            : "text-[#081b49]"
                                        )}
                                      />
                                    )}
                                  </span>
                                  <span className="truncate text-xs font-medium text-[#081b49]">
                                    {opt.label}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {/* Single-select Cards */}
                        {section.type === "single_cards" && (
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-2">
                            {section.options.map((opt) => {
                              const selected =
                                previewSelections.values[section.id] === opt.id
                              const reachable = isOptionInAnyMapping(
                                value,
                                section.id,
                                opt.id
                              )
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setPreviewSingleValue(section.id, opt.id)
                                  }
                                  className={cn(
                                    "flex flex-col gap-0.5 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0",
                                    selected
                                      ? "border-[#0754ca] bg-white ring-1 ring-[#0754ca]/30"
                                      : reachable
                                        ? "border-[var(--border-subtle)] bg-white/80 hover:bg-white hover:border-[var(--border-field)]"
                                        : "border-dashed border-slate-300 bg-white/40 opacity-55"
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-1.5 w-full">
                                    <span className="text-xs font-semibold text-[#081b49] truncate">
                                      {opt.label}
                                    </span>
                                    <span
                                      className={cn(
                                        "size-3.5 shrink-0 rounded-full border flex items-center justify-center",
                                        selected
                                          ? "border-[#0754ca] bg-[#0754ca]"
                                          : "border-slate-300 bg-white"
                                      )}
                                    >
                                      {selected && (
                                        <span className="size-1.5 rounded-full bg-white" />
                                      )}
                                    </span>
                                  </div>
                                  {opt.sublabel && (
                                    <span className="text-[11px] text-slate-500 line-clamp-1">
                                      {opt.sublabel}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {/* Multi-select Cards */}
                        {section.type === "multi_cards" && (
                          <div className="flex flex-col gap-1.5">
                            {section.options.map((opt) => {
                              const current = previewSelections.values[section.id]
                              const selected =
                                Array.isArray(current) &&
                                current.includes(opt.id)
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    togglePreviewMultiValue(section.id, opt.id)
                                  }
                                  className={cn(
                                    "flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0",
                                    selected
                                      ? "border-[#0754ca] bg-white ring-1 ring-[#0754ca]/30"
                                      : "border-[var(--border-subtle)] bg-white/80 hover:bg-white hover:border-[var(--border-field)]"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                                      selected
                                        ? "border-[#0754ca] bg-[#0754ca] text-white"
                                        : "border-slate-300 bg-white"
                                    )}
                                  >
                                    {selected && (
                                      <CheckIcon className="size-3 stroke-[2.5]" />
                                    )}
                                  </span>
                                  <div className="flex flex-col min-w-0 flex-1">
                                    <span className="text-xs font-semibold text-[#081b49] truncate">
                                      {opt.label}
                                    </span>
                                    {opt.sublabel && (
                                      <span className="text-[11px] text-slate-500 truncate">
                                        {opt.sublabel}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        )}

                        {/* Dropdown Select Group */}
                        {section.type === "dropdown_select" && (
                          <div className="flex flex-col gap-2">
                            {(section.dropdownFields ?? []).map((field) => (
                              <div
                                key={field.id}
                                className="flex flex-col gap-1"
                              >
                                <Label className="text-[11px] font-medium text-slate-600">
                                  {field.label}
                                </Label>
                                <Select
                                  value={String(
                                    previewSelections.values[field.id] ?? ""
                                  )}
                                  onValueChange={(v) =>
                                    setPreviewSingleValue(field.id, v)
                                  }
                                >
                                  <SelectTrigger className="h-8 w-full min-w-0 bg-white text-xs shadow-none">
                                    <SelectValue placeholder="Choose option" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {field.options.map((opt) => (
                                      <SelectItem key={opt.id} value={opt.id}>
                                        {opt.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Text / Notes Input */}
                        {section.type === "text_input" && (
                          <div className="flex flex-col gap-1">
                            <Input
                              value={String(
                                previewSelections.values[section.id] ?? ""
                              )}
                              onChange={(e) =>
                                setPreviewSingleValue(
                                  section.id,
                                  e.target.value
                                )
                              }
                              placeholder={
                                section.placeholder || "Enter text note..."
                              }
                              className="h-8 bg-white text-xs shadow-none"
                            />
                            {section.helperText && (
                              <span className="text-[11px] text-slate-500">
                                {section.helperText}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Number / Measurement Input */}
                        {section.type === "number_input" && (
                          <div className="flex flex-col gap-1">
                            <div className="relative flex items-center">
                              <Input
                                type="number"
                                min={section.min}
                                max={section.max}
                                value={String(
                                  previewSelections.values[section.id] ?? ""
                                )}
                                onChange={(e) =>
                                  setPreviewSingleValue(
                                    section.id,
                                    e.target.value
                                  )
                                }
                                placeholder={section.placeholder || "0"}
                                className={cn(
                                  "h-8 bg-white text-xs tabular-nums shadow-none",
                                  section.unit && "pr-12"
                                )}
                              />
                              {section.unit && (
                                <span className="pointer-events-none absolute right-2.5 text-xs font-medium text-slate-500 tabular-nums">
                                  {section.unit}
                                </span>
                              )}
                            </div>
                            {section.helperText && (
                              <span className="text-[11px] text-slate-500">
                                {section.helperText}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <Separator className="bg-[var(--border-subtle)]" />

                {/* Active Selections Summary */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[#081b49]">
                    Active selections
                  </span>
                  {summaryRows.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No selections active yet.
                    </p>
                  ) : (
                    <dl className="flex flex-col gap-1.5 text-xs">
                      {summaryRows.map((row) => (
                        <div
                          key={row.id}
                          className="flex items-start justify-between gap-3"
                        >
                          <dt className="text-slate-500 shrink-0">
                            {row.label}
                          </dt>
                          <dd className="flex items-center justify-end gap-1.5 text-right font-medium text-[#081b49] min-w-0 break-words">
                            {row.colorHex && (
                              <span
                                className="size-2.5 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: row.colorHex }}
                              />
                            )}
                            <span>{row.value}</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Modals (stopPropagation on form submit so parent ProductDetailEditor form never submits) */}
      <AddSectionDialog
        open={addSectionOpen}
        onOpenChange={setAddSectionOpen}
        onSubmit={handleAddSection}
      />

      <AddMappingDialog
        open={addMappingOpen}
        onOpenChange={setAddMappingOpen}
        schema={value}
        initialSelections={previewSelections}
        onSubmit={(row) => {
          updateSchema((prev) => ({
            ...prev,
            lookupMappings: [...prev.lookupMappings, row],
          }))
          toast.success(`Added mapping ${row.sku}`)
        }}
      />

      <ImportMappingsCsvDialog
        open={importCsvOpen}
        onOpenChange={setImportCsvOpen}
        schema={value}
        onImport={(rows) => {
          updateSchema((prev) => ({
            ...prev,
            lookupMappings: [...prev.lookupMappings, ...rows],
          }))
          toast.success(
            `Imported ${rows.length} SKU ${rows.length === 1 ? "mapping" : "mappings"}`
          )
        }}
      />

      <ConfirmRemoveDialog
        open={Boolean(pendingRemoval)}
        onOpenChange={(open) => {
          if (!open) setPendingRemoval(null)
        }}
        title={pendingRemoval?.title ?? "Remove item?"}
        description={pendingRemoval?.description ?? ""}
        confirmLabel={pendingRemoval?.confirmLabel ?? "Remove"}
        onConfirm={() => {
          pendingRemoval?.onConfirm()
          setPendingRemoval(null)
        }}
      />
    </>
  )
}

/* ==================== DIALOG: ADD SECTION ==================== */

function AddSectionDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: {
    title: string
    type: ConfiguratorControlType
    required: boolean
    unit?: string
    placeholder?: string
  }) => void
}) {
  const [title, setTitle] = React.useState("")
  const [type, setType] = React.useState<ConfiguratorControlType>("single_cards")
  const [required, setRequired] = React.useState(true)
  const [unit, setUnit] = React.useState("mm")
  const [placeholder, setPlaceholder] = React.useState("")

  React.useEffect(() => {
    if (open) {
      setTitle("")
      setType("single_cards")
      setRequired(true)
      setUnit("mm")
      setPlaceholder("")
    }
  }, [open])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      toast.error("Enter a section title")
      return
    }
    onSubmit({
      title: cleanTitle,
      type,
      required,
      unit: type === "number_input" ? unit.trim() || "mm" : undefined,
      placeholder:
        type === "text_input" ? placeholder.trim() || undefined : undefined,
    })
    onOpenChange(false)
  }

  const selectedMeta = getControlTypeMeta(type)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add section</DialogTitle>
          <DialogDescription>
            Create a custom configurator section for buyer choices, notes, or measurements.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-cfg-section-title">Section title</Label>
            <Input
              id="modal-cfg-section-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Shell colour, Harness size, Lanyard length"
              className="shadow-none"
              autoFocus
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-cfg-section-type">Control type</Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as ConfiguratorControlType)}
            >
              <SelectTrigger
                id="modal-cfg-section-type"
                className="w-full min-w-0 shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONFIGURATOR_CONTROL_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>
                    {ct.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-500">{selectedMeta.description}</p>
          </div>

          {type === "number_input" && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-cfg-unit">Unit suffix</Label>
              <Input
                id="modal-cfg-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g., m, mm, kg"
                className="shadow-none tabular-nums"
              />
            </div>
          )}

          {type === "text_input" && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-cfg-placeholder">
                Placeholder text (optional)
              </Label>
              <Input
                id="modal-cfg-placeholder"
                value={placeholder}
                onChange={(e) => setPlaceholder(e.target.value)}
                placeholder="e.g., Enter engraving or special requirement"
                className="shadow-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/50 px-3.5 py-2.5">
            <div className="flex flex-col">
              <Label
                htmlFor="modal-cfg-required"
                className="text-sm font-medium text-[#081b49] cursor-pointer"
              >
                Required selection
              </Label>
              <span className="text-xs text-slate-500">
                Buyers must choose or fill this section before saving.
              </span>
            </div>
            <Switch
              id="modal-cfg-required"
              checked={required}
              onCheckedChange={setRequired}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add section</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== DIALOG: ADD SKU MAPPING ==================== */

function AddMappingDialog({
  open,
  onOpenChange,
  schema,
  initialSelections,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  schema: ConfiguratorSchema
  initialSelections: PreviewSelectionState
  onSubmit: (row: SkuMappingRow) => void
}) {
  const [sku, setSku] = React.useState("")
  const [label, setLabel] = React.useState("")
  const [choices, setChoices] = React.useState<Record<string, string | string[]>>(
    {}
  )

  React.useEffect(() => {
    if (open) {
      setSku("")
      setLabel("")
      setChoices({ ...initialSelections.values })
    }
  }, [open, initialSelections])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    const cleanSku = sku.trim()
    if (!cleanSku) {
      toast.error("Enter an OEM part number")
      return
    }

    const selections: Record<string, string | string[]> = {}
    for (const section of schema.sections) {
      if (section.type === "dropdown_select") {
        for (const field of section.dropdownFields ?? []) {
          const v = choices[field.id]
          if (typeof v === "string" && v && v !== "__ANY__") {
            selections[field.id] = v
          }
        }
      } else if (section.type === "multi_cards") {
        const v = choices[section.id]
        if (Array.isArray(v) && v.length > 0) {
          selections[section.id] = v
        }
      } else if (
        section.type === "swatch_cards" ||
        section.type === "single_cards"
      ) {
        const v = choices[section.id]
        if (typeof v === "string" && v && v !== "__ANY__") {
          selections[section.id] = v
        }
      }
    }

    onSubmit({
      id: uid("map"),
      sku: cleanSku,
      label: label.trim() || undefined,
      selections,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add SKU mapping</DialogTitle>
          <DialogDescription>
            Link a specific option combination to an exact OEM or ERP part number.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="modal-map-sku">OEM part number</Label>
              <Input
                id="modal-map-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g., 70071684599"
                className="shadow-none tabular-nums"
                autoFocus
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="modal-map-label">Label / note (optional)</Label>
              <Input
                id="modal-map-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Utility crew pack"
                className="shadow-none"
              />
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold text-[#34466a]">
              Option combination
            </span>
            {schema.sections.map((section) => {
              if (
                section.type === "swatch_cards" ||
                section.type === "single_cards"
              ) {
                return (
                  <div key={section.id} className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                      {section.title}
                    </Label>
                    <Select
                      value={
                        typeof choices[section.id] === "string"
                          ? (choices[section.id] as string)
                          : "__ANY__"
                      }
                      onValueChange={(v) =>
                        setChoices((prev) => ({ ...prev, [section.id]: v }))
                      }
                    >
                      <SelectTrigger className="w-full min-w-0 shadow-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__ANY__">Any option</SelectItem>
                        {section.options.map((opt) => (
                          <SelectItem key={opt.id} value={opt.id}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )
              }

              if (section.type === "multi_cards") {
                const selectedIds = Array.isArray(choices[section.id])
                  ? (choices[section.id] as string[])
                  : []
                return (
                  <div key={section.id} className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                      {section.title} (leave unchecked for any)
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      {section.options.map((opt) => {
                        const checked = selectedIds.includes(opt.id)
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setChoices((prev) => {
                                const prevArr = Array.isArray(prev[section.id])
                                  ? (prev[section.id] as string[])
                                  : []
                                return {
                                  ...prev,
                                  [section.id]: checked
                                    ? prevArr.filter((id) => id !== opt.id)
                                    : [...prevArr, opt.id],
                                }
                              })
                            }
                            className={cn(
                              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                              checked
                                ? "border-[#0754ca] bg-blue-50 text-[#0754ca]"
                                : "border-[var(--border-field)] bg-white text-slate-600 hover:bg-slate-50"
                            )}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              }

              if (section.type === "dropdown_select") {
                return (section.dropdownFields ?? []).map((field) => (
                  <div key={field.id} className="flex flex-col gap-1.5">
                    <Label className="text-xs font-semibold text-[var(--text-primary)]">
                      {field.label}
                    </Label>
                    <Select
                      value={
                        typeof choices[field.id] === "string"
                          ? (choices[field.id] as string)
                          : "__ANY__"
                      }
                      onValueChange={(v) =>
                        setChoices((prev) => ({ ...prev, [field.id]: v }))
                      }
                    >
                      <SelectTrigger className="w-full min-w-0 shadow-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__ANY__">Any option</SelectItem>
                        {field.options.map((opt) => (
                          <SelectItem key={opt.id} value={opt.id}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))
              }

              return null
            })}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add mapping</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== DIALOG: IMPORT MAPPINGS CSV ==================== */

function ImportMappingsCsvDialog({
  open,
  onOpenChange,
  schema,
  onImport,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  schema: ConfiguratorSchema
  onImport: (rows: SkuMappingRow[]) => void
}) {
  const [csvText, setCsvText] = React.useState("")
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) setCsvText("")
  }, [open])

  const parsed = React.useMemo(
    () => (csvText.trim() ? parseMappingsCsv(csvText, schema) : null),
    [csvText, schema]
  )

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setCsvText(String(reader.result ?? ""))
    }
    reader.readAsText(file)
  }

  function handleDownloadSample() {
    const content = buildSampleMappingsCsv(schema)
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "sku-mappings-sample.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!parsed || parsed.rows.length === 0) {
      toast.error("No valid SKU mapping rows found")
      return
    }
    onImport(parsed.rows)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import SKU mappings CSV</DialogTitle>
          <DialogDescription>
            Match column headers to section titles and include a required{" "}
            <span className="font-semibold text-[#081b49]">SKU</span> column.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="shadow-none"
            >
              <UploadIcon className="size-3.5" />
              Choose CSV file
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDownloadSample}
              className="text-[#0754ca] hover:bg-blue-50"
            >
              <DownloadIcon className="size-3.5" />
              Download sample CSV
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="csv-paste-input" className="text-xs font-semibold text-[var(--text-primary)]">
              Or paste CSV rows
            </Label>
            <Textarea
              id="csv-paste-input"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={buildSampleMappingsCsv(schema)}
              rows={6}
              className="text-xs tabular-nums shadow-none"
            />
          </div>

          {parsed && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/60 px-3 py-2.5 text-xs flex flex-col gap-1">
              <p className="font-semibold text-[#081b49] tabular-nums">
                Ready to import {parsed.rows.length}{" "}
                {parsed.rows.length === 1 ? "mapping" : "mappings"}
              </p>
              {parsed.errors.length > 0 && (
                <ul className="list-disc pl-4 text-[#c62828] space-y-0.5">
                  {parsed.errors.slice(0, 3).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!parsed || parsed.rows.length === 0}
            >
              Import mappings
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
