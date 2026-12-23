export type ConfiguratorControlType =
  | "swatch_cards"
  | "single_cards"
  | "multi_cards"
  | "dropdown_select"
  | "text_input"
  | "number_input"

export type PartNumberMode = "lookup" | "formula" | "base_plus_id"

export type FormulaSeparator = "-" | "/" | "." | ""

export type FormulaEmptyRule = "omit" | "fallback"

export type FormulaMultiSelectRule = "prefix_joined"

export type ConfiguratorTemplateId =
  | "blank"
  | "safety_helmet"
  | "respirator"
  | "fall_harness"
  | "safety_eyewear"

export interface ConfiguratorOption {
  id: string
  label: string
  sublabel?: string
  code?: string
  colorHex?: string
  isDefault?: boolean
}

export interface ConfiguratorDropdownField {
  id: string
  label: string
  required?: boolean
  options: ConfiguratorOption[]
}

export interface ConfiguratorSection {
  id: string
  title: string
  type: ConfiguratorControlType
  required: boolean
  collapsed?: boolean
  options: ConfiguratorOption[]
  dropdownFields?: ConfiguratorDropdownField[]
  placeholder?: string
  helperText?: string
  defaultText?: string
  textTokenCode?: string
  unit?: string
  min?: number
  max?: number
  defaultNumber?: string
  numberCodePrefix?: string
}

export interface SkuMappingRow {
  id: string
  sku: string
  label?: string
  selections: Record<string, string | string[]>
}

export interface FormulaTokenRule {
  sectionId: string
  enabled: boolean
  prefix?: string
}

export interface FormulaConfig {
  basePrefix: string
  separator: FormulaSeparator
  tokens: FormulaTokenRule[]
  multiSelectRule: FormulaMultiSelectRule
  emptyRule: FormulaEmptyRule
  fallbackCode: string
}

export interface ConfiguratorSchema {
  enabled: boolean
  partNumberMode: PartNumberMode
  templateId?: ConfiguratorTemplateId
  sections: ConfiguratorSection[]
  lookupMappings: SkuMappingRow[]
  restrictToMapped: boolean
  formula: FormulaConfig
  configIdPrefix?: string
}

export interface PreviewSelectionState {
  /** Keyed by sectionId (or dropdown fieldId for dropdown_select) */
  values: Record<string, string | string[]>
}

export interface ControlTypeMeta {
  value: ConfiguratorControlType
  label: string
  shortLabel: string
  description: string
}

export const CONFIGURATOR_CONTROL_TYPES: ControlTypeMeta[] = [
  {
    value: "swatch_cards",
    label: "Color swatch cards",
    shortLabel: "Color swatches",
    description: "Single-select visual cards with a hex color swatch.",
  },
  {
    value: "single_cards",
    label: "Single-select cards",
    shortLabel: "Single select",
    description: "Radio-style cards where buyers choose one option.",
  },
  {
    value: "multi_cards",
    label: "Multi-select cards",
    shortLabel: "Multi select",
    description: "Checkbox cards allowing zero, one, or multiple selections.",
  },
  {
    value: "dropdown_select",
    label: "Dropdown select",
    shortLabel: "Dropdown group",
    description:
      "Compact dropdown fields. Supports grouping multiple fields under one section.",
  },
  {
    value: "text_input",
    label: "Text / notes input",
    shortLabel: "Text input",
    description: "Free-text field for engraving, decals, or special notes.",
  },
  {
    value: "number_input",
    label: "Number / measurement",
    shortLabel: "Measurement",
    description: "Numeric input with a custom unit suffix (e.g., m, mm, kg).",
  },
]

export const STARTER_TEMPLATE_OPTIONS: {
  value: ConfiguratorTemplateId
  label: string
  description: string
}[] = [
  {
    value: "blank",
    label: "Blank canvas",
    description: "Start empty and add your own sections.",
  },
  {
    value: "safety_helmet",
    label: "Safety helmet",
    description: "Shell colour, suspension, size, accessories, certifications.",
  },
  {
    value: "respirator",
    label: "Respirator",
    description: "Mask size, facepiece style, cartridges, strap & hygiene.",
  },
  {
    value: "fall_harness",
    label: "Fall harness",
    description: "Harness size, D-ring layout, leg buckles, lanyard length.",
  },
  {
    value: "safety_eyewear",
    label: "Safety eyewear",
    description: "Frame colour, lens tint, coatings, and fit options.",
  },
]

export function getControlTypeMeta(
  type: ConfiguratorControlType
): ControlTypeMeta {
  return (
    CONFIGURATOR_CONTROL_TYPES.find((item) => item.value === type) ??
    CONFIGURATOR_CONTROL_TYPES[1]
  )
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now()
    .toString(36)
    .slice(-4)}`
}

/**
 * Returns the selectable keys that participate in lookup mappings or preview state.
 * For dropdown_select, each inner field becomes its own key (`field.id`).
 */
export function getSelectionKeyForDropdownField(fieldId: string): string {
  return fieldId
}

export function getDefaultSelections(
  schema: ConfiguratorSchema
): PreviewSelectionState {
  const values: Record<string, string | string[]> = {}

  for (const section of schema.sections) {
    if (section.type === "swatch_cards" || section.type === "single_cards") {
      const def = section.options.find((o) => o.isDefault) ?? section.options[0]
      values[section.id] = def ? def.id : ""
    } else if (section.type === "multi_cards") {
      values[section.id] = section.options
        .filter((o) => o.isDefault)
        .map((o) => o.id)
    } else if (section.type === "dropdown_select") {
      for (const field of section.dropdownFields ?? []) {
        const def = field.options.find((o) => o.isDefault) ?? field.options[0]
        values[field.id] = def ? def.id : ""
      }
    } else if (section.type === "text_input") {
      values[section.id] = section.defaultText ?? ""
    } else if (section.type === "number_input") {
      values[section.id] = section.defaultNumber ?? ""
    }
  }

  return { values }
}

/**
 * Syncs the formula token sequence so newly added sections appear (disabled by default)
 * and deleted sections are removed without disturbing existing order.
 */
export function syncFormulaTokens(
  sections: ConfiguratorSection[],
  existingTokens: FormulaTokenRule[]
): FormulaTokenRule[] {
  const validIds = new Set(sections.map((s) => s.id))
  const kept = existingTokens.filter((t) => validIds.has(t.sectionId))
  const keptIds = new Set(kept.map((t) => t.sectionId))

  const additions: FormulaTokenRule[] = []
  for (const section of sections) {
    if (!keptIds.has(section.id)) {
      additions.push({
        sectionId: section.id,
        enabled: false,
      })
    }
  }

  return [...kept, ...additions]
}

export function normalizeCodeToken(raw: string | undefined): string {
  return (raw ?? "").trim().toUpperCase().replace(/\s+/g, "")
}

/** Deterministic 4-digit Config ID hash based on active selections. */
export function generateConfigId(
  schema: ConfiguratorSchema,
  selections: PreviewSelectionState,
  model?: string
): string {
  const prefix = (
    schema.configIdPrefix?.trim() ||
    `VZ-${(model || "CFG").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "CFG"}`
  ).toUpperCase()

  const canonicalParts: string[] = []
  for (const section of schema.sections) {
    if (section.type === "dropdown_select") {
      for (const field of section.dropdownFields ?? []) {
        const val = selections.values[field.id]
        canonicalParts.push(`${field.id}:${Array.isArray(val) ? val.join(",") : val ?? ""}`)
      }
    } else {
      const val = selections.values[section.id]
      canonicalParts.push(`${section.id}:${Array.isArray(val) ? [...val].sort().join(",") : val ?? ""}`)
    }
  }

  const input = canonicalParts.join("|")
  let hash = 5381
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i)
  }
  const codeNum = (Math.abs(hash) % 9000) + 1000
  return `${prefix}-${codeNum}`
}

/**
 * Checks if a SKU lookup mapping row matches the current selection state.
 * Only keys explicitly defined on `row.selections` are required to match.
 */
export function doesMappingMatch(
  row: SkuMappingRow,
  selections: PreviewSelectionState
): boolean {
  const keys = Object.keys(row.selections)
  if (keys.length === 0) return false

  return keys.every((key) => {
    const expected = row.selections[key]
    const actual = selections.values[key]

    if (Array.isArray(expected)) {
      const actualArr = Array.isArray(actual) ? actual : actual ? [actual] : []
      if (expected.length === 0) return actualArr.length === 0
      const a = [...actualArr].sort()
      const b = [...expected].sort()
      return a.length === b.length && a.every((v, idx) => v === b[idx])
    }

    if (!expected) return true
    return actual === expected
  })
}

export function findBestMappingMatch(
  schema: ConfiguratorSchema,
  selections: PreviewSelectionState
): SkuMappingRow | null {
  let best: SkuMappingRow | null = null
  let bestSpecificity = -1

  for (const row of schema.lookupMappings) {
    if (!doesMappingMatch(row, selections)) continue
    const specificity = Object.keys(row.selections).filter((k) => {
      const val = row.selections[k]
      return Array.isArray(val) ? val.length > 0 : Boolean(val)
    }).length
    if (specificity > bestSpecificity) {
      best = row
      bestSpecificity = specificity
    }
  }

  return best
}

/**
 * Used when `restrictToMapped` is enabled in lookup mode:
 * checks whether selecting `optionId` in `sectionId` is present in at least one valid mapping
 * compatible with the currently selected single-value options from earlier sections.
 */
export function isOptionInAnyMapping(
  schema: ConfiguratorSchema,
  key: string,
  optionId: string
): boolean {
  if (!schema.restrictToMapped || schema.partNumberMode !== "lookup") return true
  if (schema.lookupMappings.length === 0) return true

  let keyAppearsInMappings = false
  for (const row of schema.lookupMappings) {
    if (!(key in row.selections)) continue
    keyAppearsInMappings = true
    const val = row.selections[key]
    if (Array.isArray(val)) {
      if (val.includes(optionId)) return true
    } else if (!val || val === optionId) {
      return true
    }
  }

  return !keyAppearsInMappings
}

export interface ResolvedPartNumberResult {
  partNumber: string
  secondaryCode?: string
  status: "matched" | "formula" | "config_id" | "fallback" | "unmapped_blocked"
  statusLabel: string
  formulaParts?: string[]
  matchedMapping?: SkuMappingRow | null
}

export function resolvePartNumber(
  schema: ConfiguratorSchema,
  selections: PreviewSelectionState,
  baseSku: string,
  model?: string
): ResolvedPartNumberResult {
  const cleanBaseSku = baseSku.trim() || "SKU-PENDING"

  if (schema.partNumberMode === "base_plus_id") {
    const configId = generateConfigId(schema, selections, model)
    return {
      partNumber: cleanBaseSku,
      secondaryCode: configId,
      status: "config_id",
      statusLabel: "Base SKU + Config ID",
    }
  }

  if (schema.partNumberMode === "lookup") {
    const match = findBestMappingMatch(schema, selections)
    if (match && match.sku.trim()) {
      return {
        partNumber: match.sku.trim(),
        status: "matched",
        statusLabel: "Matched OEM SKU",
        matchedMapping: match,
      }
    }

    const fallbackId = generateConfigId(schema, selections, model)
    if (schema.restrictToMapped) {
      return {
        partNumber: "No mapped SKU",
        secondaryCode: fallbackId,
        status: "unmapped_blocked",
        statusLabel: "Combination not in lookup table",
      }
    }

    return {
      partNumber: fallbackId,
      secondaryCode: cleanBaseSku,
      status: "fallback",
      statusLabel: "Unmapped — Config ID fallback",
    }
  }

  // Formula mode
  const { basePrefix, separator, tokens, emptyRule, fallbackCode } =
    schema.formula
  const parts: string[] = []
  const prefixClean = basePrefix.trim()
  if (prefixClean) {
    parts.push(prefixClean)
  }

  const sectionById = new Map(schema.sections.map((s) => [s.id, s]))
  const fallback = fallbackCode.trim()

  for (const rule of tokens) {
    if (!rule.enabled) continue
    const section = sectionById.get(rule.sectionId)
    if (!section) continue

    let tokenValue = ""
    const rulePrefix = (rule.prefix ?? "").trim()

    if (section.type === "swatch_cards" || section.type === "single_cards") {
      const selectedId = selections.values[section.id]
      const opt = section.options.find((o) => o.id === selectedId)
      const rawCode = opt?.code?.trim() || ""
      tokenValue = rawCode ? `${rulePrefix}${rawCode}` : ""
    } else if (section.type === "multi_cards") {
      const rawIds = selections.values[section.id]
      const ids = Array.isArray(rawIds) ? rawIds : []
      const codes = ids
        .map((id) => section.options.find((o) => o.id === id)?.code?.trim() || "")
        .filter(Boolean)
      if (codes.length > 0) {
        tokenValue = `${rulePrefix}${codes.join("")}`
      }
    } else if (section.type === "dropdown_select") {
      const fieldCodes: string[] = []
      for (const field of section.dropdownFields ?? []) {
        const selectedId = selections.values[field.id]
        const opt = field.options.find((o) => o.id === selectedId)
        const c = opt?.code?.trim() || ""
        if (c) fieldCodes.push(c)
      }
      if (fieldCodes.length > 0) {
        tokenValue = `${rulePrefix}${fieldCodes.join("")}`
      }
    } else if (section.type === "text_input") {
      const val = String(selections.values[section.id] ?? "").trim()
      if (val) {
        tokenValue = section.textTokenCode?.trim() || `${rulePrefix}TXT`
      }
    } else if (section.type === "number_input") {
      const val = String(selections.values[section.id] ?? "").trim()
      if (val) {
        const numPrefix = section.numberCodePrefix?.trim() || rulePrefix
        tokenValue = `${numPrefix}${val}`
      }
    }

    if (tokenValue) {
      parts.push(tokenValue)
    } else if (emptyRule === "fallback" && fallback) {
      parts.push(`${rulePrefix}${fallback}`)
    }
  }

  return {
    partNumber: parts.length > 0 ? parts.join(separator) : cleanBaseSku,
    status: "formula",
    statusLabel: "Formula-generated code",
    formulaParts: parts,
  }
}

export function getSelectionSummaryRows(
  schema: ConfiguratorSchema,
  selections: PreviewSelectionState
): { id: string; label: string; value: string; colorHex?: string }[] {
  const rows: { id: string; label: string; value: string; colorHex?: string }[] =
    []

  for (const section of schema.sections) {
    if (section.type === "swatch_cards" || section.type === "single_cards") {
      const val = selections.values[section.id]
      const opt = section.options.find((o) => o.id === val)
      if (opt) {
        rows.push({
          id: section.id,
          label: section.title,
          value: opt.label,
          colorHex: section.type === "swatch_cards" ? opt.colorHex : undefined,
        })
      }
    } else if (section.type === "multi_cards") {
      const val = selections.values[section.id]
      const ids = Array.isArray(val) ? val : []
      const labels = ids
        .map((id) => section.options.find((o) => o.id === id)?.label)
        .filter((l): l is string => Boolean(l))
      if (labels.length > 0) {
        rows.push({
          id: section.id,
          label: section.title,
          value: labels.join(", "),
        })
      }
    } else if (section.type === "dropdown_select") {
      for (const field of section.dropdownFields ?? []) {
        const val = selections.values[field.id]
        const opt = field.options.find((o) => o.id === val)
        if (opt) {
          rows.push({
            id: field.id,
            label: field.label,
            value: opt.label,
          })
        }
      }
    } else if (section.type === "text_input") {
      const val = String(selections.values[section.id] ?? "").trim()
      if (val) {
        rows.push({
          id: section.id,
          label: section.title,
          value: val,
        })
      }
    } else if (section.type === "number_input") {
      const val = String(selections.values[section.id] ?? "").trim()
      if (val) {
        rows.push({
          id: section.id,
          label: section.title,
          value: section.unit?.trim() ? `${val} ${section.unit.trim()}` : val,
        })
      }
    }
  }

  return rows
}

/** Formats a SKU mapping row's selection combination into readable labels. */
export function formatMappingCombination(
  schema: ConfiguratorSchema,
  row: SkuMappingRow
): string {
  const parts: string[] = []

  for (const section of schema.sections) {
    if (section.type === "dropdown_select") {
      for (const field of section.dropdownFields ?? []) {
        const val = row.selections[field.id]
        if (typeof val === "string" && val) {
          const opt = field.options.find((o) => o.id === val)
          if (opt) parts.push(opt.label)
        }
      }
    } else if (section.type === "multi_cards") {
      const val = row.selections[section.id]
      if (Array.isArray(val) && val.length > 0) {
        const labels = val
          .map((id) => section.options.find((o) => o.id === id)?.label)
          .filter((l): l is string => Boolean(l))
        if (labels.length > 0) parts.push(labels.join(" + "))
      }
    } else {
      const val = row.selections[section.id]
      if (typeof val === "string" && val) {
        const opt = section.options.find((o) => o.id === val)
        if (opt) parts.push(opt.label)
      }
    }
  }

  return parts.length > 0 ? parts.join(" · ") : "Any combination"
}

/**
 * Parses CSV lines into SKU mapping rows by matching header column names to
 * section titles / dropdown field labels, and cell values to option labels or SKU codes.
 */
export function parseMappingsCsv(
  csvText: string,
  schema: ConfiguratorSchema
): { rows: SkuMappingRow[]; errors: string[] } {
  const errors: string[] = []
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return {
      rows: [],
      errors: [
        "Include a header row (with a SKU column) and at least one mapping row.",
      ],
    }
  }

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = []
    let current = ""
    let inQuotes = false
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"'
          i += 1
        } else {
          inQuotes = !inQuotes
        }
      } else if (ch === "," && !inQuotes) {
        out.push(current.trim())
        current = ""
      } else {
        current += ch
      }
    }
    out.push(current.trim())
    return out
  }

  const headers = splitCsvLine(lines[0])
  const skuColIdx = headers.findIndex((h) =>
    /^(sku|part\s*number|part\s*#|oem\s*sku|oem\s*part)$/i.test(h)
  )
  if (skuColIdx === -1) {
    return {
      rows: [],
      errors: [
        'Missing required "SKU" or "Part number" column in the header row.',
      ],
    }
  }

  const labelColIdx = headers.findIndex((h) => /^(label|note|notes|name)$/i.test(h))

  const keyLookup: {
    colIdx: number
    key: string
    isMulti: boolean
    options: ConfiguratorOption[]
  }[] = []

  headers.forEach((header, colIdx) => {
    if (colIdx === skuColIdx || colIdx === labelColIdx) return
    const normalized = header.toLowerCase()
    for (const section of schema.sections) {
      if (section.type === "dropdown_select") {
        for (const field of section.dropdownFields ?? []) {
          if (field.label.toLowerCase() === normalized) {
            keyLookup.push({
              colIdx,
              key: field.id,
              isMulti: false,
              options: field.options,
            })
          }
        }
      } else if (section.title.toLowerCase() === normalized) {
        keyLookup.push({
          colIdx,
          key: section.id,
          isMulti: section.type === "multi_cards",
          options: section.options,
        })
      }
    }
  })

  const rows: SkuMappingRow[] = []
  for (let lineIdx = 1; lineIdx < lines.length; lineIdx += 1) {
    const cols = splitCsvLine(lines[lineIdx])
    const sku = (cols[skuColIdx] ?? "").trim()
    if (!sku) {
      errors.push(`Row ${lineIdx + 1}: missing SKU value (skipped).`)
      continue
    }

    const selections: Record<string, string | string[]> = {}
    for (const match of keyLookup) {
      const rawCell = (cols[match.colIdx] ?? "").trim()
      if (!rawCell) continue

      const findOptionId = (token: string): string | undefined => {
        const lower = token.toLowerCase()
        return match.options.find(
          (o) =>
            o.label.toLowerCase() === lower ||
            (o.code && o.code.toLowerCase() === lower)
        )?.id
      }

      if (match.isMulti) {
        const ids = rawCell
          .split(/[;|+]/)
          .map((t) => findOptionId(t.trim()))
          .filter((id): id is string => Boolean(id))
        if (ids.length > 0) selections[match.key] = ids
      } else {
        const id = findOptionId(rawCell)
        if (id) selections[match.key] = id
      }
    }

    rows.push({
      id: uid("map"),
      sku,
      label: labelColIdx !== -1 ? cols[labelColIdx]?.trim() || undefined : undefined,
      selections,
    })
  }

  return { rows, errors }
}

/** Builds a downloadable sample CSV matching the product's current sections. */
export function buildSampleMappingsCsv(schema: ConfiguratorSchema): string {
  const columns: string[] = []
  const sampleRow: string[] = []

  for (const section of schema.sections) {
    if (section.type === "swatch_cards" || section.type === "single_cards") {
      columns.push(section.title)
      sampleRow.push(section.options[0]?.label ?? "")
    } else if (section.type === "multi_cards") {
      columns.push(section.title)
      sampleRow.push(section.options[0]?.label ?? "")
    } else if (section.type === "dropdown_select") {
      for (const field of section.dropdownFields ?? []) {
        columns.push(field.label)
        sampleRow.push(field.options[0]?.label ?? "")
      }
    }
  }

  columns.push("SKU")
  sampleRow.push("OEM-100201")
  return `${columns.join(",")}\n${sampleRow.join(",")}`
}

/* ==========================================================================
   Starter Templates
   ========================================================================== */

export function createStarterTemplate(
  templateId: ConfiguratorTemplateId
): ConfiguratorSchema {
  if (templateId === "blank") {
    return {
      enabled: true,
      partNumberMode: "base_plus_id",
      templateId: "blank",
      sections: [],
      lookupMappings: [],
      restrictToMapped: false,
      formula: {
        basePrefix: "",
        separator: "-",
        tokens: [],
        multiSelectRule: "prefix_joined",
        emptyRule: "omit",
        fallbackCode: "N0",
      },
    }
  }

  if (templateId === "safety_helmet") {
    return createX5000HelmetConfigurator()
  }

  if (templateId === "respirator") {
    const styleSec: ConfiguratorSection = {
      id: "sec-resp-style",
      title: "Facepiece style",
      type: "single_cards",
      required: true,
      options: [
        { id: "rs-half", label: "Half facepiece", sublabel: "Compact nose & mouth seal", code: "HF", isDefault: true },
        { id: "rs-full", label: "Full facepiece", sublabel: "Integrated eye protection", code: "FF" },
      ],
    }
    const sizeSec: ConfiguratorSection = {
      id: "sec-resp-size",
      title: "Mask size",
      type: "single_cards",
      required: true,
      options: [
        { id: "rsz-s", label: "Small", sublabel: "Narrower face profile", code: "S" },
        { id: "rsz-m", label: "Medium", sublabel: "Standard adult fit", code: "M", isDefault: true },
        { id: "rsz-l", label: "Large", sublabel: "Wider face profile", code: "L" },
      ],
    }
    const cartSec: ConfiguratorSection = {
      id: "sec-resp-cart",
      title: "Cartridges & filters",
      type: "multi_cards",
      required: false,
      options: [
        { id: "rc-p100", label: "P100 particulate", sublabel: "Oil & non-oil aerosols", code: "P1", isDefault: true },
        { id: "rc-ov", label: "Organic vapour", sublabel: "Solvents & paints", code: "OV" },
        { id: "rc-ag", label: "Acid gas", sublabel: "Chlorine / HCl protection", code: "AG" },
      ],
    }
    const notesSec: ConfiguratorSection = {
      id: "sec-resp-notes",
      title: "Fit-test notes",
      type: "text_input",
      required: false,
      options: [],
      placeholder: "Optional crew label or fit-test protocol note",
      helperText: "Shown on saved buyer configurations.",
    }
    return {
      enabled: true,
      partNumberMode: "formula",
      templateId: "respirator",
      sections: [styleSec, sizeSec, cartSec, notesSec],
      lookupMappings: [
        {
          id: "rmap-1",
          sku: "MSA-420-M-P100",
          selections: {
            "sec-resp-style": "rs-half",
            "sec-resp-size": "rsz-m",
            "sec-resp-cart": ["rc-p100"],
          },
        },
      ],
      restrictToMapped: false,
      formula: {
        basePrefix: "RESP",
        separator: "-",
        tokens: [
          { sectionId: styleSec.id, enabled: true },
          { sectionId: sizeSec.id, enabled: true },
          { sectionId: cartSec.id, enabled: true },
          { sectionId: notesSec.id, enabled: false },
        ],
        multiSelectRule: "prefix_joined",
        emptyRule: "omit",
        fallbackCode: "N0",
      },
    }
  }

  if (templateId === "fall_harness") {
    const sizeSec: ConfiguratorSection = {
      id: "sec-fh-size",
      title: "Harness size",
      type: "single_cards",
      required: true,
      options: [
        { id: "fhs-s", label: "S / M", sublabel: "160–180 cm", code: "SM" },
        { id: "fhs-u", label: "Universal (M / L)", sublabel: "170–190 cm", code: "ML", isDefault: true },
        { id: "fhs-xl", label: "XL / 2XL", sublabel: "185–205 cm", code: "XL" },
      ],
    }
    const dringSec: ConfiguratorSection = {
      id: "sec-fh-dring",
      title: "D-ring configuration",
      type: "single_cards",
      required: true,
      options: [
        { id: "fhd-1", label: "1-point dorsal", sublabel: "Standard fall arrest", code: "D1", isDefault: true },
        { id: "fhd-2", label: "2-point front & dorsal", sublabel: "Ladder & restraint", code: "D2" },
        { id: "fhd-4", label: "4-point positioning", sublabel: "Tower & work positioning", code: "D4" },
      ],
    }
    const buckleSec: ConfiguratorSection = {
      id: "sec-fh-buckle",
      title: "Leg buckles & extras",
      type: "dropdown_select",
      required: false,
      options: [],
      dropdownFields: [
        {
          id: "fhf-leg",
          label: "Leg buckle style",
          options: [
            { id: "fhl-qc", label: "Quick-connect", code: "QC", isDefault: true },
            { id: "fhl-pt", label: "Pass-through", code: "PT" },
            { id: "fhl-tb", label: "Tongue buckle", code: "TB" },
          ],
        },
        {
          id: "fhf-pad",
          label: "Comfort padding",
          options: [
            { id: "fhp-std", label: "Standard webbing", code: "S", isDefault: true },
            { id: "fhp-pro", label: "Breathable shoulder pad", code: "P" },
          ],
        },
      ],
    }
    const lanyardSec: ConfiguratorSection = {
      id: "sec-fh-lanyard",
      title: "Lanyard length",
      type: "number_input",
      required: false,
      options: [],
      unit: "m",
      min: 0.5,
      max: 3,
      defaultNumber: "1.8",
      placeholder: "e.g., 1.8",
      helperText: "Specify shock-absorbing lanyard length if bundled.",
      numberCodePrefix: "L",
    }
    return {
      enabled: true,
      partNumberMode: "formula",
      templateId: "fall_harness",
      sections: [sizeSec, dringSec, buckleSec, lanyardSec],
      lookupMappings: [],
      restrictToMapped: false,
      formula: {
        basePrefix: "FH",
        separator: "-",
        tokens: [
          { sectionId: sizeSec.id, enabled: true },
          { sectionId: dringSec.id, enabled: true },
          { sectionId: buckleSec.id, enabled: true },
          { sectionId: lanyardSec.id, enabled: true },
        ],
        multiSelectRule: "prefix_joined",
        emptyRule: "omit",
        fallbackCode: "N0",
      },
    }
  }

  // safety_eyewear
  const frameSec: ConfiguratorSection = {
    id: "sec-eye-frame",
    title: "Frame colour",
    type: "swatch_cards",
    required: true,
    options: [
      { id: "ef-blk", label: "Matte black", colorHex: "#1E293B", code: "BK", isDefault: true },
      { id: "ef-blu", label: "Slate blue", colorHex: "#1D4ED8", code: "BL" },
      { id: "ef-gry", label: "Anthracite grey", colorHex: "#64748B", code: "GY" },
    ],
  }
  const lensSec: ConfiguratorSection = {
    id: "sec-eye-lens",
    title: "Lens tint",
    type: "single_cards",
    required: true,
    options: [
      { id: "el-clr", label: "Clear", sublabel: "Indoor / general use", code: "CLR", isDefault: true },
      { id: "el-smk", label: "Smoke grey", sublabel: "Outdoor glare reduction", code: "SMK" },
      { id: "el-amb", label: "Amber", sublabel: "Low-light contrast", code: "AMB" },
    ],
  }
  const coatSec: ConfiguratorSection = {
    id: "sec-eye-coat",
    title: "Lens coatings",
    type: "multi_cards",
    required: false,
    options: [
      { id: "ec-af", label: "Anti-fog", sublabel: "Interior condensation shield", code: "AF", isDefault: true },
      { id: "ec-as", label: "Anti-scratch", sublabel: "Hardened outer coat", code: "AS" },
      { id: "ec-uv", label: "UV400", sublabel: "Blocks UVA & UVB", code: "UV" },
    ],
  }
  return {
    enabled: true,
    partNumberMode: "formula",
    templateId: "safety_eyewear",
    sections: [frameSec, lensSec, coatSec],
    lookupMappings: [],
    restrictToMapped: false,
    formula: {
      basePrefix: "EYE",
      separator: "-",
      tokens: [
        { sectionId: frameSec.id, enabled: true },
        { sectionId: lensSec.id, enabled: true },
        { sectionId: coatSec.id, enabled: true },
      ],
      multiSelectRule: "prefix_joined",
      emptyRule: "omit",
      fallbackCode: "N0",
    },
  }
}

/**
 * Real pre-populated schema for PRD-001: 3M SecureFit™ Safety Helmet (X5000).
 */
export function createX5000HelmetConfigurator(): ConfiguratorSchema {
  return {
    enabled: true,
    partNumberMode: "lookup",
    templateId: "safety_helmet",
    restrictToMapped: false,
    configIdPrefix: "VZ-X5000",
    sections: [
      {
        id: "x5-shell-colour",
        title: "Shell colour",
        type: "swatch_cards",
        required: true,
        options: [
          { id: "col-black", label: "Black", sublabel: "Matte finish", code: "K", colorHex: "#1E293B", isDefault: true },
          { id: "col-white", label: "White", sublabel: "High reflectance", code: "W", colorHex: "#FFFFFF" },
          { id: "col-yellow", label: "Yellow", sublabel: "General site visibility", code: "Y", colorHex: "#FACC15" },
          { id: "col-blue", label: "Blue", sublabel: "Royal blue shell", code: "B", colorHex: "#0754CA" },
          { id: "col-red", label: "Red", sublabel: "Emergency & lead crews", code: "R", colorHex: "#DC2626" },
          { id: "col-green", label: "Green", sublabel: "Safety officers", code: "G", colorHex: "#16A34A" },
          { id: "col-hivis", label: "High-visibility green", sublabel: "Low-light sites", code: "HG", colorHex: "#A3E635" },
          { id: "col-orange", label: "Orange", sublabel: "Road & utility crews", code: "O", colorHex: "#F97316" },
        ],
      },
      {
        id: "x5-suspension",
        title: "Suspension type",
        type: "single_cards",
        required: true,
        options: [
          { id: "sus-4pt", label: "4-point ratchet", sublabel: "Standard Pressure Diffusion fit", code: "4R", isDefault: true },
          { id: "sus-6pt", label: "6-point ratchet", sublabel: "Extended weight distribution", code: "6R" },
          { id: "sus-pin", label: "4-point pinlock", sublabel: "Lightweight manual sizing", code: "4P" },
        ],
      },
      {
        id: "x5-size",
        title: "Size / fit",
        type: "single_cards",
        required: true,
        options: [
          { id: "sz-s", label: "S", sublabel: "53–55 cm", code: "S" },
          { id: "sz-m", label: "M", sublabel: "56–58 cm", code: "M", isDefault: true },
          { id: "sz-l", label: "L", sublabel: "59–61 cm", code: "L" },
          { id: "sz-xl", label: "XL", sublabel: "62–63 cm", code: "XL" },
        ],
      },
      {
        id: "x5-accessories",
        title: "Accessories",
        type: "multi_cards",
        required: false,
        options: [
          { id: "acc-visor", label: "Clear face visor", sublabel: "Short anti-fog shield", code: "V1" },
          { id: "acc-muffs", label: "PELTOR earmuffs", sublabel: "30 mm slot-mounted", code: "EM" },
          { id: "acc-chin", label: "4-point chin strap", sublabel: "Selector buckle included", code: "CS" },
          { id: "acc-refl", label: "Reflective decal kit", sublabel: "High-visibility strips", code: "RK" },
        ],
      },
      {
        id: "x5-certifications",
        title: "Certifications",
        type: "multi_cards",
        required: false,
        options: [
          { id: "cert-ansi", label: "ANSI Z89.1", sublabel: "Type I, Class C", code: "A24", isDefault: true },
          { id: "cert-en397", label: "EN 397", sublabel: "Industrial helmet", code: "E39" },
          { id: "cert-en12492", label: "EN 12492", sublabel: "Working at height", code: "E12" },
        ],
      },
      {
        id: "x5-additional",
        title: "Additional options",
        type: "dropdown_select",
        required: false,
        options: [],
        dropdownFields: [
          {
            id: "x5-add-reflective",
            label: "Reflective markings",
            options: [
              { id: "ref-opt", label: "Optional", code: "RO", isDefault: true },
              { id: "ref-inc", label: "Included", code: "RI" },
              { id: "ref-no", label: "None", code: "RN" },
            ],
          },
          {
            id: "x5-add-branding",
            label: "Custom branding",
            options: [
              { id: "brd-std", label: "Standard shell", code: "ST", isDefault: true },
              { id: "brd-logo", label: "Pad print logo", code: "LG" },
            ],
          },
          {
            id: "x5-add-pack",
            label: "Packaging",
            options: [
              { id: "pkg-ind", label: "Individual box", code: "P1", isDefault: true },
              { id: "pkg-bulk", label: "Bulk carton (10 pack)", code: "P10" },
            ],
          },
        ],
      },
    ],
    lookupMappings: [
      {
        id: "x5-map-1",
        sku: "70071684532",
        label: "Flagship configuration",
        selections: {
          "x5-shell-colour": "col-black",
          "x5-suspension": "sus-4pt",
          "x5-size": "sz-m",
          "x5-certifications": ["cert-ansi"],
        },
      },
      {
        id: "x5-map-2",
        sku: "70071684540",
        label: "High-visibility white",
        selections: {
          "x5-shell-colour": "col-white",
          "x5-suspension": "sus-6pt",
          "x5-size": "sz-l",
          "x5-certifications": ["cert-ansi", "cert-en397"],
        },
      },
      {
        id: "x5-map-3",
        sku: "70071684565",
        label: "Utility yellow kit",
        selections: {
          "x5-shell-colour": "col-yellow",
          "x5-suspension": "sus-4pt",
          "x5-size": "sz-m",
          "x5-accessories": ["acc-chin"],
          "x5-certifications": ["cert-en397"],
        },
      },
      {
        id: "x5-map-4",
        sku: "70071684581",
        label: "Rescue red kit",
        selections: {
          "x5-shell-colour": "col-red",
          "x5-suspension": "sus-6pt",
          "x5-size": "sz-l",
          "x5-accessories": ["acc-visor", "acc-chin"],
          "x5-certifications": ["cert-en12492"],
        },
      },
    ],
    formula: {
      basePrefix: "3M-X5",
      separator: "-",
      tokens: [
        { sectionId: "x5-shell-colour", enabled: true },
        { sectionId: "x5-suspension", enabled: true },
        { sectionId: "x5-size", enabled: true },
        { sectionId: "x5-accessories", enabled: true },
        { sectionId: "x5-certifications", enabled: true },
        { sectionId: "x5-additional", enabled: false },
      ],
      multiSelectRule: "prefix_joined",
      emptyRule: "omit",
      fallbackCode: "N0",
    },
  }
}

export function createDefaultConfiguratorForCategory(
  category: string
): ConfiguratorSchema {
  if (category === "Head Protection") {
    const schema = createStarterTemplate("safety_helmet")
    return {
      ...schema,
      lookupMappings: [],
      partNumberMode: "formula",
    }
  }
  if (category === "Respiratory Protection") {
    return createStarterTemplate("respirator")
  }
  if (category === "Fall Protection") {
    return createStarterTemplate("fall_harness")
  }
  if (category === "Eye Protection") {
    return createStarterTemplate("safety_eyewear")
  }
  return {
    ...createStarterTemplate("blank"),
    enabled: false,
  }
}
