import type { TaxonomyCategory } from "@/src/vezaone/taxonomy-data"

export const CERTIFICATION_STANDARDS = [
  "ANSI",
  "EN",
  "NIOSH",
  "CSA",
  "OSHA",
  "ISO",
  "NFPA",
] as const

export type CertificationStandard = (typeof CERTIFICATION_STANDARDS)[number]

export type AttributeInputType =
  | "short_text"
  | "long_text"
  | "number"
  | "range"
  | "select"
  | "multiselect"
  | "boolean"
  | "date"

export const ATTRIBUTE_INPUT_TYPE_META: Record<
  AttributeInputType,
  { label: string; shortLabel: string; description: string }
> = {
  short_text: {
    label: "Short text",
    shortLabel: "Short text",
    description: "Single-line value such as a code, alloy, or model rating.",
  },
  long_text: {
    label: "Long text",
    shortLabel: "Long text",
    description: "Multi-line technical notes or composition description.",
  },
  number: {
    label: "Number",
    shortLabel: "Number",
    description: "Numeric measurement with optional unit, min/max, and precision.",
  },
  range: {
    label: "Numeric range",
    shortLabel: "Range",
    description: "Minimum and maximum numeric bounds sharing a unit (e.g., 53–63 cm).",
  },
  select: {
    label: "Single-select dropdown",
    shortLabel: "Single-select",
    description: "Choose one value from an ordered, standardized option list.",
  },
  multiselect: {
    label: "Multi-select dropdown",
    shortLabel: "Multi-select",
    description: "Choose one or more standardized options (e.g., detected gases).",
  },
  boolean: {
    label: "Yes / No",
    shortLabel: "Yes / No",
    description: "Binary capability or feature flag.",
  },
  date: {
    label: "Date",
    shortLabel: "Date",
    description: "Calendar date such as expiration or recertification date.",
  },
}

export const ATTRIBUTE_INPUT_TYPES: AttributeInputType[] = [
  "short_text",
  "long_text",
  "number",
  "range",
  "select",
  "multiselect",
  "boolean",
  "date",
]

export type SpecDefinitionStatus = "Draft" | "Active" | "Archived"

export interface SpecAttributeOption {
  id: string
  label: string
  value: string
}

export interface SpecAttributeDefinition extends Record<string, unknown> {
  id: string
  key: string
  name: string
  description: string
  inputType: AttributeInputType
  unit?: string
  min?: number
  max?: number
  precision?: number
  options?: SpecAttributeOption[]
  status: SpecDefinitionStatus
  updatedAt: string
}

export interface RangeValue {
  min?: number | ""
  max?: number | ""
}

export type SpecAttributeValue =
  | string
  | number
  | boolean
  | string[]
  | RangeValue
  | null
  | undefined

export interface SpecTemplateGroup {
  id: string
  name: string
  order: number
}

export interface TemplateAttributeEntry {
  attributeId: string
  required: boolean
  compare: boolean
  filter: boolean
  groupId?: string
  order: number
}

export interface SpecTemplate extends Record<string, unknown> {
  id: string
  name: string
  description: string
  categoryId: string
  suggestedStandards: CertificationStandard[]
  suggestedStandardCodes: string[]
  groups: SpecTemplateGroup[]
  attributes: TemplateAttributeEntry[]
  status: SpecDefinitionStatus
  updatedAt: string
}

export interface ProductTypeItem {
  id: string
  name: string
  slug: string
  specTemplateId?: string
}

export interface AdditionalSpecEntry {
  id: string
  label: string
  value: string
  unit?: string
}

export type ComplianceVerificationStatus =
  | "Pending"
  | "Verified"
  | "Expired"
  | "Not Applicable"

export interface ProductComplianceRecord {
  id: string
  code: string
  family: CertificationStandard
  status: ComplianceVerificationStatus
  referenceCode?: string
  linkedDocumentId?: string
}

export type UniversalSummaryFieldKey =
  | "manufacturer"
  | "model"
  | "sku"
  | "category"
  | "subcategory"
  | "productType"
  | "countryOfOrigin"
  | "standards"

export const UNIVERSAL_SUMMARY_FIELDS: {
  key: UniversalSummaryFieldKey
  label: string
}[] = [
  { key: "productType", label: "Product Type" },
  { key: "manufacturer", label: "OEM" },
  { key: "model", label: "Model" },
  { key: "sku", label: "SKU / Part Number" },
  { key: "category", label: "Category" },
  { key: "subcategory", label: "Subcategory" },
  { key: "countryOfOrigin", label: "Country of Origin" },
  { key: "standards", label: "Standards" },
]

export interface SummaryRef {
  id: string
  kind: "universal" | "attribute"
  key: string
}

export interface ProductSpecHolder {
  id: string
  categoryId?: string
  subcategoryId?: string
  productTypeId?: string
  lifecycle: string
  specValues: Record<string, SpecAttributeValue>
}

export function slugifyAttributeKey(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
}

export function isRangeValue(value: SpecAttributeValue): value is RangeValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    ("min" in value || "max" in value)
  )
}

export function hasSpecValue(
  attr: SpecAttributeDefinition | undefined,
  value: SpecAttributeValue
): boolean {
  if (value === null || value === undefined) return false
  if (attr?.inputType === "boolean" || typeof value === "boolean") {
    return typeof value === "boolean"
  }
  if (attr?.inputType === "multiselect" || Array.isArray(value)) {
    return Array.isArray(value) && value.length > 0
  }
  if (attr?.inputType === "range" || isRangeValue(value)) {
    if (!isRangeValue(value)) return false
    const hasMin = value.min !== undefined && value.min !== ""
    const hasMax = value.max !== undefined && value.max !== ""
    return hasMin || hasMax
  }
  if (typeof value === "number") {
    return Number.isFinite(value)
  }
  return String(value).trim().length > 0
}

/**
 * Single consistent formatter used across Key Specifications Summary,
 * Product Details, Comparison views, and future API payload previews.
 */
export function formatSpecValue(
  attr: SpecAttributeDefinition | undefined,
  value: SpecAttributeValue
): string {
  if (!hasSpecValue(attr, value)) return "—"

  if (typeof value === "boolean") {
    return value ? "Yes" : "No"
  }

  if (Array.isArray(value)) {
    const labels = value.map((v) => {
      const opt = attr?.options?.find((o) => o.value === v)
      return opt?.label ?? v
    })
    return labels.join(", ")
  }

  if (isRangeValue(value)) {
    const minText =
      value.min !== undefined && value.min !== "" ? String(value.min) : ""
    const maxText =
      value.max !== undefined && value.max !== "" ? String(value.max) : ""
    const unit = attr?.unit ? ` ${attr.unit}` : ""
    if (minText && maxText) return `${minText}–${maxText}${unit}`
    if (minText) return `≥ ${minText}${unit}`
    return `≤ ${maxText}${unit}`
  }

  if (attr?.inputType === "select" && typeof value === "string") {
    const opt = attr.options?.find((o) => o.value === value)
    return opt?.label ?? value
  }

  if (attr?.inputType === "number") {
    const num = typeof value === "number" ? value : Number(value)
    const formatted =
      Number.isFinite(num) && typeof attr.precision === "number"
        ? num.toFixed(attr.precision)
        : String(value)
    return attr.unit ? `${formatted} ${attr.unit}` : formatted
  }

  if (attr?.inputType === "date" && typeof value === "string") {
    const parsed = new Date(`${value}T00:00:00`)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    }
    return value
  }

  const str = String(value)
  return attr?.unit ? `${str} ${attr.unit}` : str
}

export function normalizeComparableName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(the|of|for|and|in|type|level)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function findSimilarAttributes(
  name: string,
  attributes: SpecAttributeDefinition[],
  excludeId?: string
): SpecAttributeDefinition[] {
  const cleaned = normalizeComparableName(name)
  if (cleaned.length < 3) return []
  const tokens = new Set(cleaned.split(" ").filter((t) => t.length >= 3))

  return attributes.filter((attr) => {
    if (attr.id === excludeId) return false
    const existing = normalizeComparableName(attr.name)
    if (!existing) return false
    if (existing === cleaned) return true
    if (existing.includes(cleaned) || cleaned.includes(existing)) return true
    const existingTokens = existing.split(" ").filter((t) => t.length >= 3)
    const overlap = existingTokens.filter((t) => tokens.has(t))
    return tokens.size > 0 && overlap.length >= Math.max(1, Math.min(tokens.size, existingTokens.length))
      ? overlap.length / Math.max(tokens.size, existingTokens.length) >= 0.6
      : false
  })
}

export interface TemplateAssignmentRef {
  kind: "subcategory" | "productType"
  categoryId: string
  categoryName: string
  subcategoryId: string
  subcategoryName: string
  productTypeId?: string
  productTypeName?: string
  label: string
}

export function getTemplateAssignments(
  templateId: string,
  categories: TaxonomyCategory[]
): TemplateAssignmentRef[] {
  const refs: TemplateAssignmentRef[] = []
  for (const cat of categories) {
    for (const sub of cat.subcategories) {
      if (sub.specTemplateId === templateId) {
        refs.push({
          kind: "subcategory",
          categoryId: cat.id,
          categoryName: cat.name,
          subcategoryId: sub.id,
          subcategoryName: sub.name,
          label: sub.name,
        })
      }
      for (const pt of sub.productTypes ?? []) {
        if (pt.specTemplateId === templateId) {
          refs.push({
            kind: "productType",
            categoryId: cat.id,
            categoryName: cat.name,
            subcategoryId: sub.id,
            subcategoryName: sub.name,
            productTypeId: pt.id,
            productTypeName: pt.name,
            label: `${sub.name} › ${pt.name}`,
          })
        }
      }
    }
  }
  return refs
}

export function resolveEffectiveTemplate(
  templates: SpecTemplate[],
  categories: TaxonomyCategory[],
  classification: {
    categoryId?: string
    subcategoryId?: string
    productTypeId?: string
  }
): {
  template: SpecTemplate | null
  source: "productType" | "subcategory" | "none"
} {
  const category = categories.find((c) => c.id === classification.categoryId)
  const subcategory = category?.subcategories.find(
    (s) => s.id === classification.subcategoryId
  )
  const productType = subcategory?.productTypes?.find(
    (pt) => pt.id === classification.productTypeId
  )

  if (productType?.specTemplateId) {
    const tpl = templates.find((t) => t.id === productType.specTemplateId)
    if (tpl) return { template: tpl, source: "productType" }
  }

  if (subcategory?.specTemplateId) {
    const tpl = templates.find((t) => t.id === subcategory.specTemplateId)
    if (tpl) return { template: tpl, source: "subcategory" }
  }

  return { template: null, source: "none" }
}

export function getAttributeUsage(
  attributeId: string,
  templates: SpecTemplate[],
  products: ProductSpecHolder[]
): {
  templateIds: string[]
  templateNames: string[]
  templateCount: number
  productCount: number
  optionUsageCounts: Record<string, number>
} {
  const usingTemplates = templates.filter((t) =>
    t.attributes.some((entry) => entry.attributeId === attributeId)
  )
  const optionUsageCounts: Record<string, number> = {}
  let productCount = 0

  for (const prod of products) {
    const val = prod.specValues[attributeId]
    if (val === undefined || val === null) continue
    if (typeof val === "string" && val.trim() === "") continue
    if (Array.isArray(val) && val.length === 0) continue
    if (isRangeValue(val) && (val.min === "" || val.min === undefined) && (val.max === "" || val.max === undefined)) {
      continue
    }
    productCount += 1
    if (typeof val === "string") {
      optionUsageCounts[val] = (optionUsageCounts[val] ?? 0) + 1
    } else if (Array.isArray(val)) {
      for (const item of val) {
        optionUsageCounts[item] = (optionUsageCounts[item] ?? 0) + 1
      }
    }
  }

  return {
    templateIds: usingTemplates.map((t) => t.id),
    templateNames: usingTemplates.map((t) => t.name),
    templateCount: usingTemplates.length,
    productCount,
    optionUsageCounts,
  }
}

export function getTemplateProductCount(
  templateId: string,
  templates: SpecTemplate[],
  categories: TaxonomyCategory[],
  products: ProductSpecHolder[]
): number {
  let count = 0
  for (const prod of products) {
    const resolved = resolveEffectiveTemplate(templates, categories, {
      categoryId: prod.categoryId,
      subcategoryId: prod.subcategoryId,
      productTypeId: prod.productTypeId,
    })
    if (resolved.template?.id === templateId) count += 1
  }
  return count
}

export function validateRequiredSpecs(
  specValues: Record<string, SpecAttributeValue>,
  template: SpecTemplate | null,
  attributes: SpecAttributeDefinition[]
): SpecAttributeDefinition[] {
  if (!template) return []
  const attrMap = new Map(attributes.map((a) => [a.id, a]))
  const missing: SpecAttributeDefinition[] = []

  const sorted = [...template.attributes].sort((a, b) => a.order - b.order)
  for (const entry of sorted) {
    if (!entry.required) continue
    const def = attrMap.get(entry.attributeId)
    if (!def || def.status === "Archived") continue
    if (!hasSpecValue(def, specValues[def.id])) {
      missing.push(def)
    }
  }
  return missing
}

export function validateNumericBounds(
  attr: SpecAttributeDefinition,
  value: SpecAttributeValue
): string | null {
  if (attr.inputType === "number" && value !== "" && value !== null && value !== undefined) {
    const num = typeof value === "number" ? value : Number(value)
    if (!Number.isFinite(num)) return "Enter a valid number."
    if (typeof attr.min === "number" && num < attr.min) {
      return `Must be at least ${attr.min}${attr.unit ? ` ${attr.unit}` : ""}.`
    }
    if (typeof attr.max === "number" && num > attr.max) {
      return `Must be at most ${attr.max}${attr.unit ? ` ${attr.unit}` : ""}.`
    }
  }
  if (attr.inputType === "range" && isRangeValue(value)) {
    const hasMin = value.min !== "" && value.min !== undefined
    const hasMax = value.max !== "" && value.max !== undefined
    if (hasMin && hasMax && Number(value.min) > Number(value.max)) {
      return "Minimum value cannot exceed maximum value."
    }
    if (hasMin && typeof attr.min === "number" && Number(value.min) < attr.min) {
      return `Minimum must be ≥ ${attr.min}${attr.unit ? ` ${attr.unit}` : ""}.`
    }
    if (hasMax && typeof attr.max === "number" && Number(value.max) > attr.max) {
      return `Maximum must be ≤ ${attr.max}${attr.unit ? ` ${attr.unit}` : ""}.`
    }
  }
  return null
}

export function diffClassificationChange(
  specValues: Record<string, SpecAttributeValue>,
  oldTemplate: SpecTemplate | null,
  newTemplate: SpecTemplate | null,
  attributes: SpecAttributeDefinition[]
): {
  retained: SpecAttributeDefinition[]
  incompatible: SpecAttributeDefinition[]
  newlyRequired: SpecAttributeDefinition[]
} {
  const attrMap = new Map(attributes.map((a) => [a.id, a]))
  const oldIds = new Set((oldTemplate?.attributes ?? []).map((e) => e.attributeId))
  const newIds = new Set((newTemplate?.attributes ?? []).map((e) => e.attributeId))

  const retained: SpecAttributeDefinition[] = []
  const incompatible: SpecAttributeDefinition[] = []

  for (const [attrId, val] of Object.entries(specValues)) {
    const def = attrMap.get(attrId)
    if (!def || !hasSpecValue(def, val)) continue
    if (newIds.has(attrId)) {
      retained.push(def)
    } else if (oldIds.has(attrId) || oldTemplate === null) {
      incompatible.push(def)
    } else {
      incompatible.push(def)
    }
  }

  const newlyRequired: SpecAttributeDefinition[] = []
  for (const entry of newTemplate?.attributes ?? []) {
    if (!entry.required) continue
    const def = attrMap.get(entry.attributeId)
    if (def && !hasSpecValue(def, specValues[entry.attributeId])) {
      newlyRequired.push(def)
    }
  }

  return { retained, incompatible, newlyRequired }
}

/**
 * Pure consistency helper: generates normalized API-ready specification JSON
 * straight from the single authoritative `specValues` map.
 */
export function buildProductApiSpecPayload(
  specValues: Record<string, SpecAttributeValue>,
  template: SpecTemplate | null,
  attributes: SpecAttributeDefinition[]
) {
  const attrMap = new Map(attributes.map((a) => [a.id, a]))
  if (!template) return []
  return [...template.attributes]
    .sort((a, b) => a.order - b.order)
    .map((entry) => {
      const def = attrMap.get(entry.attributeId)
      if (!def) return null
      const raw = specValues[def.id]
      return {
        attributeId: def.id,
        key: def.key,
        label: def.name,
        inputType: def.inputType,
        unit: def.unit ?? null,
        value: raw ?? null,
        displayValue: formatSpecValue(def, raw),
        required: entry.required,
        compare: entry.compare,
        filter: entry.filter,
      }
    })
    .filter(Boolean)
}

/**
 * Pure consistency helper: returns filterable attributes for a set of products.
 */
export function buildDynamicFilterDefs(
  template: SpecTemplate | null,
  attributes: SpecAttributeDefinition[]
) {
  if (!template) return []
  const attrMap = new Map(attributes.map((a) => [a.id, a]))
  return [...template.attributes]
    .filter((entry) => entry.filter)
    .sort((a, b) => a.order - b.order)
    .map((entry) => attrMap.get(entry.attributeId))
    .filter((def): def is SpecAttributeDefinition => Boolean(def))
}

function makeOpts(labels: string[]): SpecAttributeOption[] {
  return labels.map((label, idx) => ({
    id: `opt-${slugifyAttributeKey(label)}-${idx + 1}`,
    label,
    value: slugifyAttributeKey(label) || label.toLowerCase(),
  }))
}

export const INITIAL_SPEC_ATTRIBUTES: SpecAttributeDefinition[] = [
  // Shared cross-category attribute (reused across Helmets, Extinguishers, Multi-Gas, Harnesses, Respirators, etc.)
  {
    id: "attr-weight",
    key: "weight",
    name: "Weight",
    description: "Total unit weight including standard fitted assembly.",
    inputType: "number",
    unit: "kg",
    min: 0.01,
    max: 150,
    precision: 2,
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-primary-material",
    key: "primary_material",
    name: "Material",
    description: "Primary structural or woven construction material.",
    inputType: "short_text",
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "attr-operating-temp",
    key: "operating_temperature",
    name: "Operating Temperature",
    description: "Rated continuous ambient operating temperature bounds.",
    inputType: "range",
    unit: "°C",
    min: -60,
    max: 200,
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-length",
    key: "length",
    name: "Length",
    description: "Nominal overall length measurement.",
    inputType: "number",
    unit: "m",
    min: 0.05,
    max: 50,
    precision: 2,
    status: "Active",
    updatedAt: "10 Dec 2026",
  },
  {
    id: "attr-width",
    key: "width",
    name: "Width",
    description: "Nominal overall width measurement.",
    inputType: "number",
    unit: "m",
    min: 0.05,
    max: 20,
    precision: 2,
    status: "Active",
    updatedAt: "10 Dec 2026",
  },

  // Head Protection / Safety Helmets
  {
    id: "attr-shell-material",
    key: "shell_material",
    name: "Shell Material",
    description: "Outer helmet shell polymer or composite material.",
    inputType: "select",
    options: makeOpts(["ABS", "HDPE", "Polycarbonate", "Fiberglass"]),
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-suspension-points",
    key: "suspension_points",
    name: "Suspension Points",
    description: "Number of harness anchor points inside the shell.",
    inputType: "select",
    options: makeOpts(["4-point", "6-point", "8-point"]),
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-ventilation",
    key: "ventilation",
    name: "Ventilation",
    description: "Indicates whether integrated shell airflow vents are present.",
    inputType: "boolean",
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-head-size-range",
    key: "head_size_range",
    name: "Head Size Range",
    description: "Adjustable inner headband circumference range.",
    inputType: "range",
    unit: "cm",
    min: 48,
    max: 68,
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-electrical-rating",
    key: "electrical_rating",
    name: "Electrical Rating",
    description: "Dielectric classification for electrical shock protection.",
    inputType: "select",
    options: makeOpts(["Class C", "Class E", "Class G"]),
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-chin-strap",
    key: "chin_strap_included",
    name: "Chin Strap Included",
    description: "Supplied with factory-fitted retention chin strap.",
    inputType: "boolean",
    status: "Active",
    updatedAt: "12 Dec 2026",
  },

  // Hand Protection / Safety Gloves
  {
    id: "attr-glove-material",
    key: "glove_material",
    name: "Glove Material",
    description: "Base liner or shell material.",
    inputType: "select",
    options: makeOpts([
      "HPPE",
      "Nylon",
      "Aramid",
      "Nitrile",
      "Cotton",
      "Neoprene",
    ]),
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-coating-material",
    key: "coating_material",
    name: "Coating Material",
    description: "Palm or dipped grip coating compound.",
    inputType: "select",
    options: makeOpts([
      "Nitrile Foam",
      "Polyurethane",
      "Latex",
      "Neoprene",
      "Uncoated",
    ]),
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-cut-resistance",
    key: "cut_resistance",
    name: "Cut Resistance",
    description: "ANSI/ISEA 105 cut protection rating.",
    inputType: "select",
    options: makeOpts(["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9"]),
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-cuff-style",
    key: "cuff_style",
    name: "Cuff Style",
    description: "Wrist closure and cuff geometry.",
    inputType: "select",
    options: makeOpts(["Knit Wrist", "Gauntlet", "Safety Cuff", "Rolled Beaded"]),
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-thickness",
    key: "thickness",
    name: "Thickness",
    description: "Palm or barrier nominal thickness.",
    inputType: "number",
    unit: "mm",
    min: 0.05,
    max: 10,
    precision: 2,
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-touchscreen",
    key: "touchscreen_compatible",
    name: "Touchscreen Compatible",
    description: "Allows capacitive screen operation while worn.",
    inputType: "boolean",
    status: "Active",
    updatedAt: "09 Dec 2026",
  },

  // Fire Safety — Fire Extinguishers
  {
    id: "attr-extinguishing-agent",
    key: "extinguishing_agent",
    name: "Extinguishing Agent",
    description: "Active fire suppression medium contained in cylinder.",
    inputType: "select",
    options: makeOpts([
      "ABC Dry Chemical",
      "CO2",
      "Water",
      "AFFF Foam",
      "Clean Agent",
      "Wet Chemical",
    ]),
    status: "Active",
    updatedAt: "13 Dec 2026",
  },
  {
    id: "attr-agent-capacity",
    key: "agent_capacity",
    name: "Agent Capacity",
    description: "Fill weight of suppression agent.",
    inputType: "number",
    unit: "kg",
    min: 0.5,
    max: 100,
    precision: 1,
    status: "Active",
    updatedAt: "13 Dec 2026",
  },
  {
    id: "attr-discharge-duration",
    key: "discharge_duration",
    name: "Discharge Duration",
    description: "Continuous discharge time from full charge.",
    inputType: "number",
    unit: "s",
    min: 1,
    max: 180,
    precision: 0,
    status: "Active",
    updatedAt: "13 Dec 2026",
  },
  {
    id: "attr-operating-pressure",
    key: "operating_pressure",
    name: "Operating Pressure",
    description: "Nominal cylinder pressurization.",
    inputType: "number",
    unit: "bar",
    min: 1,
    max: 100,
    precision: 1,
    status: "Active",
    updatedAt: "13 Dec 2026",
  },
  {
    id: "attr-fire-class-rating",
    key: "fire_class_rating",
    name: "Fire Class Rating",
    description: "Applicable fire classes (e.g., A, B, C, K).",
    inputType: "multiselect",
    options: makeOpts(["Class A", "Class B", "Class C", "Class D", "Class F / K"]),
    status: "Active",
    updatedAt: "13 Dec 2026",
  },

  // Fire Safety — Fire Blankets
  {
    id: "attr-packaging-type",
    key: "packaging_type",
    name: "Packaging Type",
    description: "Storage container format for quick deployment.",
    inputType: "select",
    options: makeOpts([
      "Rigid Wall Case",
      "Soft PVC Pouch",
      "Quick-Release Canister",
      "Metal Cabinet",
    ]),
    status: "Active",
    updatedAt: "13 Dec 2026",
  },

  // Industrial Hygiene — Multi-Gas Detectors
  {
    id: "attr-sensor-type",
    key: "sensor_type",
    name: "Sensor Type",
    description: "Primary detection technology integrated into the instrument.",
    inputType: "select",
    options: makeOpts([
      "Electrochemical",
      "Catalytic Bead",
      "Infrared (NDIR)",
      "PID (Photoionization)",
    ]),
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-detected-gases",
    key: "detected_gases",
    name: "Detected Gases",
    description: "Target gases monitored simultaneously.",
    inputType: "multiselect",
    options: makeOpts(["O2", "LEL", "CO", "H2S", "SO2", "NH3", "Cl2", "NO2"]),
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-battery-runtime",
    key: "battery_runtime",
    name: "Battery Runtime",
    description: "Continuous operating runtime on a full charge.",
    inputType: "number",
    unit: "hrs",
    min: 1,
    max: 500,
    precision: 0,
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-ingress-protection",
    key: "ingress_protection",
    name: "Ingress Protection",
    description: "IP rating for dust and water resistance.",
    inputType: "select",
    options: makeOpts(["IP54", "IP65", "IP66", "IP67", "IP68"]),
    status: "Active",
    updatedAt: "14 Dec 2026",
  },

  // Industrial Hygiene — Calibration Gases
  {
    id: "attr-gas-composition",
    key: "gas_composition",
    name: "Gas Composition",
    description: "Certified blend of target and balance gases.",
    inputType: "long_text",
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-concentration",
    key: "concentration",
    name: "Concentration",
    description: "Nominal target gas concentration (e.g., 25 ppm H2S / 100 ppm CO).",
    inputType: "short_text",
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-cylinder-capacity",
    key: "cylinder_capacity",
    name: "Cylinder Capacity",
    description: "Gas volume contained in cylinder at standard pressure.",
    inputType: "number",
    unit: "L",
    min: 1,
    max: 500,
    precision: 0,
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "attr-expiration-date",
    key: "expiration_date",
    name: "Expiration Date",
    description: "Certified shelf-life expiration date for gas mixture.",
    inputType: "date",
    status: "Active",
    updatedAt: "14 Dec 2026",
  },

  // Fall Protection — Full-Body Harnesses & Lanyards
  {
    id: "attr-max-user-weight",
    key: "max_user_weight",
    name: "Maximum User Weight",
    description: "Rated maximum worker weight including tools and clothing.",
    inputType: "number",
    unit: "kg",
    min: 60,
    max: 300,
    precision: 0,
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "attr-dring-config",
    key: "d_ring_configuration",
    name: "D-Ring Configuration",
    description: "Attachment point locations on harness.",
    inputType: "select",
    options: makeOpts([
      "Dorsal Only",
      "Dorsal + Sternal",
      "Dorsal + Side",
      "Full 5-Point",
    ]),
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "attr-webbing-material",
    key: "webbing_material",
    name: "Webbing Material",
    description: "Structural webbing textile used in load-bearing straps.",
    inputType: "select",
    options: makeOpts([
      "Polyester",
      "Nomex / Kevlar",
      "Water-Repellent Polyester",
      "Nylon",
    ]),
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "attr-buckle-style",
    key: "buckle_style",
    name: "Buckle Style",
    description: "Primary chest and leg buckle fastener mechanism.",
    inputType: "select",
    options: makeOpts(["Quick-Connect", "Tongue Buckle", "Pass-Through"]),
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "attr-connector-type",
    key: "connector_type",
    name: "Connector Type",
    description: "End hardware attachment hooks or carabiners.",
    inputType: "select",
    options: makeOpts([
      "Snap Hook",
      "Rebar Hook",
      "Auto-Lock Carabiner",
      "Scaffold Hook",
    ]),
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "attr-energy-absorber",
    key: "energy_absorber",
    name: "Energy Absorber",
    description: "Includes integrated shock-absorbing pack.",
    inputType: "boolean",
    status: "Active",
    updatedAt: "12 Dec 2026",
  },

  // Eye & Face, Respiratory, Hearing, Foot, Clothing
  {
    id: "attr-lens-material",
    key: "lens_material",
    name: "Lens Material",
    description: "Optical lens substrate.",
    inputType: "select",
    options: makeOpts(["Polycarbonate", "Acetate", "Trivex"]),
    status: "Active",
    updatedAt: "09 Dec 2026",
  },
  {
    id: "attr-lens-tint",
    key: "lens_tint",
    name: "Lens Tint",
    description: "Optical tint or shade.",
    inputType: "select",
    options: makeOpts(["Clear", "Grey", "Amber", "Indoor / Outdoor", "IR Shade 5"]),
    status: "Active",
    updatedAt: "09 Dec 2026",
  },
  {
    id: "attr-anti-fog",
    key: "anti_fog_coating",
    name: "Anti-Fog Coating",
    description: "Factory-applied fog-resistant inner coating.",
    inputType: "boolean",
    status: "Active",
    updatedAt: "09 Dec 2026",
  },
  {
    id: "attr-filter-class",
    key: "filter_class",
    name: "Filter Class",
    description: "Particulate or gas filtration classification.",
    inputType: "select",
    options: makeOpts(["N95", "P100", "FFP2", "FFP3", "ABEK1"]),
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-apf",
    key: "assigned_protection_factor",
    name: "Assigned Protection Factor (APF)",
    description: "Workplace respiratory protection factor rating.",
    inputType: "number",
    unit: "APF",
    min: 5,
    max: 1000,
    precision: 0,
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "attr-nrr",
    key: "nrr",
    name: "Noise Reduction Rating (NRR)",
    description: "EPA acoustic attenuation rating.",
    inputType: "number",
    unit: "dB",
    min: 0,
    max: 40,
    precision: 0,
    status: "Active",
    updatedAt: "08 Dec 2026",
  },
  {
    id: "attr-snr",
    key: "snr",
    name: "Single Number Rating (SNR)",
    description: "European EN 352 attenuation rating.",
    inputType: "number",
    unit: "dB",
    min: 0,
    max: 45,
    precision: 0,
    status: "Active",
    updatedAt: "08 Dec 2026",
  },
  {
    id: "attr-toe-cap",
    key: "toe_cap_material",
    name: "Toe Cap Material",
    description: "Protective safety toe construction.",
    inputType: "select",
    options: makeOpts(["Composite", "Steel", "Aluminum"]),
    status: "Active",
    updatedAt: "06 Dec 2026",
  },
  {
    id: "attr-visibility-class",
    key: "visibility_class",
    name: "Visibility Class",
    description: "High-visibility garment classification.",
    inputType: "select",
    options: makeOpts(["Class 1", "Class 2", "Class 3"]),
    status: "Active",
    updatedAt: "05 Dec 2026",
  },
  {
    id: "attr-flame-resistant",
    key: "flame_resistant",
    name: "Flame Resistant (FR)",
    description: "Self-extinguishing flame-resistant textile.",
    inputType: "boolean",
    status: "Active",
    updatedAt: "05 Dec 2026",
  },
  {
    id: "attr-legacy-note",
    key: "legacy_catalog_code",
    name: "Legacy Catalog Code",
    description: "Deprecated internal import identifier retained for archived specs.",
    inputType: "short_text",
    status: "Archived",
    updatedAt: "01 Nov 2026",
  },
]

export const INITIAL_SPEC_TEMPLATES: SpecTemplate[] = [
  {
    id: "TPL-HELMET",
    name: "Safety Helmets",
    description:
      "Structured specification schema for industrial hard hats, vented climbing helmets, and dielectric full-brim helmets.",
    categoryId: "CAT-01",
    suggestedStandards: ["ANSI", "EN", "CSA"],
    suggestedStandardCodes: ["ANSI Z89.1", "EN 397", "EN 12492"],
    groups: [
      { id: "grp-hlm-1", name: "Construction & Fit", order: 0 },
      { id: "grp-hlm-2", name: "Protection & Features", order: 1 },
    ],
    attributes: [
      { attributeId: "attr-shell-material", required: true, compare: true, filter: true, groupId: "grp-hlm-1", order: 0 },
      { attributeId: "attr-suspension-points", required: true, compare: true, filter: true, groupId: "grp-hlm-1", order: 1 },
      { attributeId: "attr-head-size-range", required: false, compare: true, filter: false, groupId: "grp-hlm-1", order: 2 },
      { attributeId: "attr-weight", required: true, compare: true, filter: false, groupId: "grp-hlm-1", order: 3 },
      { attributeId: "attr-ventilation", required: true, compare: true, filter: true, groupId: "grp-hlm-2", order: 4 },
      { attributeId: "attr-electrical-rating", required: false, compare: true, filter: true, groupId: "grp-hlm-2", order: 5 },
      { attributeId: "attr-chin-strap", required: false, compare: true, filter: false, groupId: "grp-hlm-2", order: 6 },
    ],
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "TPL-GLOVE",
    name: "Safety Gloves",
    description:
      "Shared glove schema covering cut-resistant, chemical barrier, and insulated industrial hand protection.",
    categoryId: "CAT-04",
    suggestedStandards: ["ANSI", "EN"],
    suggestedStandardCodes: ["ANSI/ISEA 105", "EN 388"],
    groups: [
      { id: "grp-glv-1", name: "Materials & Coating", order: 0 },
      { id: "grp-glv-2", name: "Performance & Fit", order: 1 },
    ],
    attributes: [
      { attributeId: "attr-glove-material", required: true, compare: true, filter: true, groupId: "grp-glv-1", order: 0 },
      { attributeId: "attr-coating-material", required: true, compare: true, filter: true, groupId: "grp-glv-1", order: 1 },
      { attributeId: "attr-cut-resistance", required: true, compare: true, filter: true, groupId: "grp-glv-2", order: 2 },
      { attributeId: "attr-cuff-style", required: false, compare: true, filter: true, groupId: "grp-glv-2", order: 3 },
      { attributeId: "attr-thickness", required: false, compare: true, filter: false, groupId: "grp-glv-2", order: 4 },
      { attributeId: "attr-touchscreen", required: false, compare: true, filter: false, groupId: "grp-glv-2", order: 5 },
    ],
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "TPL-EXTINGUISHER",
    name: "Fire Extinguishers",
    description:
      "Portable and wheeled fire extinguisher ratings, suppression agent, discharge performance, and cylinder weight.",
    categoryId: "CAT-09",
    suggestedStandards: ["NFPA", "EN", "OSHA"],
    suggestedStandardCodes: ["NFPA 10", "EN 3"],
    groups: [
      { id: "grp-ext-1", name: "Agent & Capacity", order: 0 },
      { id: "grp-ext-2", name: "Discharge & Pressure", order: 1 },
    ],
    attributes: [
      { attributeId: "attr-extinguishing-agent", required: true, compare: true, filter: true, groupId: "grp-ext-1", order: 0 },
      { attributeId: "attr-agent-capacity", required: true, compare: true, filter: true, groupId: "grp-ext-1", order: 1 },
      { attributeId: "attr-fire-class-rating", required: true, compare: true, filter: true, groupId: "grp-ext-1", order: 2 },
      { attributeId: "attr-discharge-duration", required: true, compare: true, filter: false, groupId: "grp-ext-2", order: 3 },
      { attributeId: "attr-operating-pressure", required: false, compare: true, filter: false, groupId: "grp-ext-2", order: 4 },
      { attributeId: "attr-weight", required: true, compare: true, filter: false, groupId: "grp-ext-2", order: 5 },
    ],
    status: "Active",
    updatedAt: "13 Dec 2026",
  },
  {
    id: "TPL-BLANKET",
    name: "Fire Blankets",
    description:
      "Lightweight schema for woven fire blankets without pressurized cylinder or discharge attributes.",
    categoryId: "CAT-09",
    suggestedStandards: ["EN", "ISO"],
    suggestedStandardCodes: ["EN 1869"],
    groups: [],
    attributes: [
      { attributeId: "attr-primary-material", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-length", required: true, compare: true, filter: false, order: 1 },
      { attributeId: "attr-width", required: true, compare: true, filter: false, order: 2 },
      { attributeId: "attr-packaging-type", required: true, compare: true, filter: true, order: 3 },
    ],
    status: "Active",
    updatedAt: "13 Dec 2026",
  },
  {
    id: "TPL-MULTIGAS",
    name: "Multi-Gas Detectors",
    description:
      "Portable personal multi-gas monitoring instruments with sensor, battery, and ingress protection specs.",
    categoryId: "CAT-17",
    suggestedStandards: ["CSA", "EN", "ISO"],
    suggestedStandardCodes: ["ATEX Zone 0", "CSA Class I Div 1"],
    groups: [
      { id: "grp-mg-1", name: "Detection", order: 0 },
      { id: "grp-mg-2", name: "Power & Enclosure", order: 1 },
    ],
    attributes: [
      { attributeId: "attr-sensor-type", required: true, compare: true, filter: true, groupId: "grp-mg-1", order: 0 },
      { attributeId: "attr-detected-gases", required: true, compare: true, filter: true, groupId: "grp-mg-1", order: 1 },
      { attributeId: "attr-battery-runtime", required: true, compare: true, filter: true, groupId: "grp-mg-2", order: 2 },
      { attributeId: "attr-ingress-protection", required: true, compare: true, filter: true, groupId: "grp-mg-2", order: 3 },
      { attributeId: "attr-weight", required: false, compare: true, filter: false, groupId: "grp-mg-2", order: 4 },
    ],
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "TPL-CALGAS",
    name: "Calibration Gases",
    description:
      "Certified gas mixtures and bump-test cylinders — deliberately excludes battery or electronic sensor fields.",
    categoryId: "CAT-17",
    suggestedStandards: ["ISO", "OSHA"],
    suggestedStandardCodes: ["ISO 6142"],
    groups: [],
    attributes: [
      { attributeId: "attr-gas-composition", required: true, compare: true, filter: false, order: 0 },
      { attributeId: "attr-concentration", required: true, compare: true, filter: false, order: 1 },
      { attributeId: "attr-cylinder-capacity", required: true, compare: true, filter: true, order: 2 },
      { attributeId: "attr-expiration-date", required: true, compare: true, filter: false, order: 3 },
    ],
    status: "Active",
    updatedAt: "14 Dec 2026",
  },
  {
    id: "TPL-HARNESS",
    name: "Full-Body Harnesses",
    description:
      "Work-at-height harnesses capturing user weight rating, D-ring geometry, webbing, and buckle hardware.",
    categoryId: "CAT-05",
    suggestedStandards: ["ANSI", "EN"],
    suggestedStandardCodes: ["ANSI Z359.11", "EN 361"],
    groups: [],
    attributes: [
      { attributeId: "attr-max-user-weight", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-dring-config", required: true, compare: true, filter: true, order: 1 },
      { attributeId: "attr-webbing-material", required: true, compare: true, filter: true, order: 2 },
      { attributeId: "attr-buckle-style", required: true, compare: true, filter: true, order: 3 },
      { attributeId: "attr-weight", required: false, compare: true, filter: false, order: 4 },
    ],
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "TPL-LANYARD",
    name: "Lanyards",
    description:
      "Shock-absorbing and positioning lanyards capturing length, connector hardware, material, and energy absorber.",
    categoryId: "CAT-05",
    suggestedStandards: ["ANSI", "EN"],
    suggestedStandardCodes: ["ANSI Z359.13", "EN 355"],
    groups: [],
    attributes: [
      { attributeId: "attr-length", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-connector-type", required: true, compare: true, filter: true, order: 1 },
      { attributeId: "attr-primary-material", required: true, compare: true, filter: true, order: 2 },
      { attributeId: "attr-energy-absorber", required: true, compare: true, filter: true, order: 3 },
    ],
    status: "Active",
    updatedAt: "12 Dec 2026",
  },
  {
    id: "TPL-EYE",
    name: "Eye & Face Protection",
    description: "Safety eyewear, splash goggles, and visors optical and coating specs.",
    categoryId: "CAT-02",
    suggestedStandards: ["ANSI", "EN", "CSA"],
    suggestedStandardCodes: ["ANSI Z87.1", "EN 166"],
    groups: [],
    attributes: [
      { attributeId: "attr-lens-material", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-lens-tint", required: true, compare: true, filter: true, order: 1 },
      { attributeId: "attr-anti-fog", required: true, compare: true, filter: true, order: 2 },
    ],
    status: "Active",
    updatedAt: "09 Dec 2026",
  },
  {
    id: "TPL-RESP",
    name: "Respiratory Protection",
    description: "Reusable half-mask, full-face, and disposable particulate respirators.",
    categoryId: "CAT-03",
    suggestedStandards: ["NIOSH", "EN"],
    suggestedStandardCodes: ["NIOSH 42 CFR 84", "EN 149"],
    groups: [],
    attributes: [
      { attributeId: "attr-filter-class", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-apf", required: true, compare: true, filter: true, order: 1 },
      { attributeId: "attr-weight", required: false, compare: true, filter: false, order: 2 },
    ],
    status: "Active",
    updatedAt: "11 Dec 2026",
  },
  {
    id: "TPL-HEARING",
    name: "Hearing Protection",
    description: "Attenuation specifications for earplugs and earmuffs.",
    categoryId: "CAT-06",
    suggestedStandards: ["ANSI", "EN"],
    suggestedStandardCodes: ["ANSI S3.19", "EN 352"],
    groups: [],
    attributes: [
      { attributeId: "attr-nrr", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-snr", required: true, compare: true, filter: true, order: 1 },
      { attributeId: "attr-weight", required: false, compare: true, filter: false, order: 2 },
    ],
    status: "Active",
    updatedAt: "08 Dec 2026",
  },
  {
    id: "TPL-FOOT",
    name: "Foot Protection",
    description: "Safety footwear toe cap and rating specs.",
    categoryId: "CAT-07",
    suggestedStandards: ["ANSI", "EN", "ISO"],
    suggestedStandardCodes: ["ASTM F2413", "EN ISO 20345"],
    groups: [],
    attributes: [
      { attributeId: "attr-toe-cap", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-weight", required: false, compare: true, filter: false, order: 1 },
    ],
    status: "Active",
    updatedAt: "06 Dec 2026",
  },
  {
    id: "TPL-CLOTHING",
    name: "Safety Clothing",
    description: "High-visibility and flame-resistant garment specifications.",
    categoryId: "CAT-08",
    suggestedStandards: ["ANSI", "EN", "ISO"],
    suggestedStandardCodes: ["ANSI/ISEA 107", "EN ISO 20471"],
    groups: [],
    attributes: [
      { attributeId: "attr-visibility-class", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-flame-resistant", required: true, compare: true, filter: true, order: 1 },
    ],
    status: "Active",
    updatedAt: "05 Dec 2026",
  },
  {
    id: "TPL-BUMPCAP-DRAFT",
    name: "Bump Caps (Draft)",
    description: "Light-duty scalp impact protection schema currently under review.",
    categoryId: "CAT-01",
    suggestedStandards: ["EN"],
    suggestedStandardCodes: ["EN 812"],
    groups: [],
    attributes: [
      { attributeId: "attr-shell-material", required: true, compare: true, filter: true, order: 0 },
      { attributeId: "attr-ventilation", required: false, compare: true, filter: true, order: 1 },
      { attributeId: "attr-weight", required: false, compare: true, filter: false, order: 2 },
    ],
    status: "Draft",
    updatedAt: "10 Dec 2026",
  },
  {
    id: "TPL-LEGACY-GENERAL",
    name: "Legacy General PPE",
    description: "Archived generic schema kept for reference while migrating to subcategory templates.",
    categoryId: "CAT-18",
    suggestedStandards: ["ISO"],
    suggestedStandardCodes: ["ISO 9001"],
    groups: [],
    attributes: [
      { attributeId: "attr-primary-material", required: false, compare: false, filter: false, order: 0 },
      { attributeId: "attr-operating-temp", required: false, compare: false, filter: false, order: 1 },
    ],
    status: "Archived",
    updatedAt: "01 Nov 2026",
  },
]
