import {
  createDefaultConfiguratorForCategory,
  createX5000HelmetConfigurator,
  type ConfiguratorSchema,
} from "@/src/vezaone/configurator-schema"
import type {
  AdditionalSpecEntry,
  ProductComplianceRecord,
  SpecAttributeValue,
  SummaryRef,
} from "@/src/vezaone/spec-data"
import { EXTENDED_VEZAONE_PRODUCTS } from "@/src/vezaone/catalog-fixtures"

export type StewardshipType = "OEM Managed" | "VezaOne Managed"
export type ProductLifecycleStatus =
  | "Draft"
  | "In Progress"
  | "In Review"
  | "Approved"
  | "Rejected"
  | "Active"
  | "Deprecated"
  | "Obsolete"
  | "Archived"

export const VEZAONE_LIFECYCLE_OPTIONS: {
  value: ProductLifecycleStatus
  label: string
}[] = [
  { value: "Active", label: "Active" },
  { value: "Deprecated", label: "Deprecated" },
  { value: "Obsolete", label: "Obsolete" },
  { value: "Draft", label: "Draft (internal)" },
  { value: "In Progress", label: "In Progress (internal)" },
  { value: "In Review", label: "In Review (internal)" },
  { value: "Approved", label: "Approved (internal)" },
  { value: "Rejected", label: "Rejected (internal)" },
  { value: "Archived", label: "Archived (internal)" },
]

export function compareLifecycleOrder(a: string, b: string): number {
  const indexA = VEZAONE_LIFECYCLE_OPTIONS.findIndex((opt) => opt.value === a)
  const indexB = VEZAONE_LIFECYCLE_OPTIONS.findIndex((opt) => opt.value === b)
  const rankA = indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA
  const rankB = indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB
  if (rankA !== rankB) return rankA - rankB
  return a.localeCompare(b, undefined, { sensitivity: "base" })
}

export function formatLifecycleLabel(status: ProductLifecycleStatus): string {
  return (
    VEZAONE_LIFECYCLE_OPTIONS.find((opt) => opt.value === status)?.label ??
    status
  )
}

export interface SparePartLink {
  id: string
  partNumber: string
  name: string
  role: string
  compatibility: string
  available: boolean
}

export interface CompatibleProductLink {
  id: string
  manufacturer: string
  model: string
  name: string
  category: string
}

export interface ProductDocumentLink {
  id: string
  title: string
  docType:
    | "Technical Datasheet"
    | "User Manual"
    | "Certification"
    | "Product Brochure"
    | "Technical Drawing"
    | "Care & Maintenance Guide"
    | "Declaration of Conformity"
  format: "PDF" | "DOCX"
  size: string
  updatedAt: string
}

export interface ProductPhoto {
  id: string
  title: string
  dimensions: string
  format: "PNG" | "JPG" | "WEBP"
  url: string
  isPrimary?: boolean
}

export interface VezaOneProduct extends Record<string, unknown> {
  id: string
  sku: string
  manufacturer: string
  name: string
  model: string
  categoryId: string
  category: string
  subcategoryId: string
  subcategory: string
  productTypeId?: string
  productType: string
  countryOfOrigin?: string
  industries: string[]
  /** Derived certification families synced from complianceStandards for quick catalog filtering */
  standards: string[]
  complianceStandards: ProductComplianceRecord[]
  stewardship: StewardshipType
  lifecycle: ProductLifecycleStatus
  featured: boolean
  updatedAt: string
  summary: string
  keyFeatures: string[]
  /** Single authoritative source of structured specification values, keyed by stable attributeId */
  specValues: Record<string, SpecAttributeValue>
  /** Curated, reorderable list of universal or attribute keys rendered in Key Specifications Summary */
  summaryRefs: SummaryRef[]
  /** Unstandardized product-specific notes excluded from comparison and search filters by default */
  additionalSpecs: AdditionalSpecEntry[]
  /** Optional variant-level attribute overrides for configurator selections */
  variantSpecOverrides?: Record<string, Record<string, SpecAttributeValue>>
  configurator: ConfiguratorSchema
  spareParts: SparePartLink[]
  compatibleProducts: CompatibleProductLink[]
  documents: ProductDocumentLink[]
  photos: ProductPhoto[]
  applications: string[]
  trainingCourses: string[]
}

export const VEZAONE_CATEGORIES = [
  "Head Protection",
  "Eye & Face Protection",
  "Hearing Protection",
  "Respiratory Protection",
  "Hand Protection",
  "Foot Protection",
  "Fall Protection",
  "Safety Clothing",
  "Fire Safety",
  "Emergency Equipment",
  "Safety Accessories",
  "Tools & Maintenance",
  "Workplace Safety",
  "Facility Safety",
  "First Aid & Medical",
  "Spill Control & Environment",
  "Industrial Hygiene",
  "Other Products",
] as const

export const VEZAONE_INDUSTRIES = [
  "Construction",
  "Manufacturing",
  "Infrastructure",
  "Utilities",
  "Oil & Gas",
  "Electrical & Power",
  "Mining",
  "Logistics",
  "Telecommunication",
  "Chemical",
  "Marine",
  "Agriculture",
  "Emergency",
] as const

export const VEZAONE_MANUFACTURERS = [
  "3M",
  "Honeywell",
  "MSA",
  "uvex",
  "Ansell",
  "BW Technologies",
  "JSP",
  "Scott Safety",
  "Amerex",
  "FireShield",
] as const

export const VEZAONE_STANDARDS = [
  "ANSI",
  "EN",
  "NIOSH",
  "CSA",
  "OSHA",
  "ISO",
  "NFPA",
] as const

export function syncStandardsSummary(
  records: ProductComplianceRecord[]
): string[] {
  const families = new Set<string>()
  for (const rec of records) {
    if (rec.status === "Verified" || rec.status === "Pending") {
      families.add(rec.family)
    }
  }
  return Array.from(families)
}

export function createDefaultProductDetail(
  category: string,
  productType: string,
  complianceRecords: ProductComplianceRecord[] = [],
  specValues: Record<string, SpecAttributeValue> = {},
  summaryRefs?: SummaryRef[]
): Pick<
  VezaOneProduct,
  | "featured"
  | "industries"
  | "summary"
  | "keyFeatures"
  | "standards"
  | "complianceStandards"
  | "specValues"
  | "summaryRefs"
  | "additionalSpecs"
  | "configurator"
  | "spareParts"
  | "compatibleProducts"
  | "documents"
  | "photos"
  | "applications"
  | "trainingCourses"
> {
  const resolvedSummaryRefs: SummaryRef[] =
    summaryRefs ?? [
      { id: "sr-1", kind: "universal", key: "productType" },
      { id: "sr-2", kind: "universal", key: "model" },
      { id: "sr-3", kind: "universal", key: "standards" },
    ]
  return {
    featured: false,
    industries: ["Manufacturing", "Construction"],
    summary: `Industrial ${productType.toLowerCase()} engineered for workplace compliance and durability in ${category.toLowerCase()}.`,
    keyFeatures: [
      `Engineered for ${category.toLowerCase()} applications`,
      complianceRecords.length > 0
        ? `Assessed against ${complianceRecords.map((r) => r.code).join(" / ")}`
        : "OEM-tested industrial construction",
      "Ergonomic fit for extended shift wear",
    ],
    standards: syncStandardsSummary(complianceRecords),
    complianceStandards: complianceRecords,
    specValues,
    summaryRefs: resolvedSummaryRefs,
    additionalSpecs: [],
    configurator: createDefaultConfiguratorForCategory(category),
    spareParts: [],
    compatibleProducts: [],
    documents: [
      {
        id: "doc-def-1",
        title: "Technical Datasheet",
        docType: "Technical Datasheet",
        format: "PDF",
        size: "1.1 MB",
        updatedAt: "Nov 2026",
      },
    ],
    photos: [],
    applications: [
      "Manufacturing and production facilities",
      "Site inspections and supervision",
    ],
    trainingCourses: [`${category} Essentials`],
  }
}

export const INITIAL_VEZAONE_PRODUCTS: VezaOneProduct[] = [
  {
    id: "PRD-001",
    sku: "70071684532",
    manufacturer: "3M",
    name: "SecureFit™ Safety Helmet",
    model: "X5000",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-vented",
    productType: "Vented Helmet",
    countryOfOrigin: "United States",
    industries: ["Construction", "Manufacturing", "Infrastructure", "Utilities"],
    standards: ["ANSI", "EN"],
    complianceStandards: [
      {
        id: "cmp-x5-1",
        family: "ANSI",
        code: "ANSI Z89.1-2014",
        status: "Verified",
        referenceCode: "Cert #ANSI-X5-2026",
        linkedDocumentId: "doc-3",
      },
      {
        id: "cmp-x5-2",
        family: "EN",
        code: "EN 397:2012+A1:2012",
        status: "Verified",
        referenceCode: "CE-2797-X5000",
        linkedDocumentId: "doc-4",
      },
    ],
    stewardship: "OEM Managed",
    lifecycle: "Active",
    featured: true,
    updatedAt: "12 Sep 2026",
    summary:
      "The 3M SecureFit X5000 safety helmet features a ventilated shell, a 4-point suspension with Pressure Diffusion Technology, and a patented chin strap selector to switch between EN 12492 and EN 397 standards.",
    keyFeatures: [
      "Vented design for improved airflow",
      "4-point suspension with Pressure Diffusion Technology",
      "Multiple size options",
      "ANSI / EN certified",
    ],
    specValues: {
      "attr-shell-material": "abs",
      "attr-suspension-points": "4-point",
      "attr-head-size-range": { min: 53, max: 63 },
      "attr-weight": 0.37,
      "attr-ventilation": true,
      "attr-electrical-rating": "class-c",
      "attr-chin-strap": true,
    },
    summaryRefs: [
      { id: "sr-x5-1", kind: "universal", key: "productType" },
      { id: "sr-x5-2", kind: "universal", key: "model" },
      { id: "sr-x5-3", kind: "attribute", key: "attr-shell-material" },
      { id: "sr-x5-4", kind: "attribute", key: "attr-suspension-points" },
      { id: "sr-x5-5", kind: "attribute", key: "attr-head-size-range" },
      { id: "sr-x5-6", kind: "attribute", key: "attr-weight" },
      { id: "sr-x5-7", kind: "attribute", key: "attr-ventilation" },
      { id: "sr-x5-8", kind: "universal", key: "standards" },
      { id: "sr-x5-9", kind: "universal", key: "countryOfOrigin" },
    ],
    additionalSpecs: [
      { id: "add-x5-1", label: "Sweatband material", value: "Moisture-wicking foam" },
      { id: "add-x5-2", label: "Peak style", value: "Short peak" },
      { id: "add-x5-3", label: "Pressure diffusion", value: "UVicator sensor included" },
    ],
    configurator: createX5000HelmetConfigurator(),
    spareParts: [
      {
        id: "sp-1",
        partNumber: "X5-SUS-6PT",
        name: "6-Point Suspension Assembly",
        role: "Replacement suspension",
        compatibility: "X5000, X5500",
        available: true,
      },
      {
        id: "sp-2",
        partNumber: "X5-CHIN-01",
        name: "Adjustable Chin Strap",
        role: "Retention accessory",
        compatibility: "X5000 Series",
        available: true,
      },
      {
        id: "sp-3",
        partNumber: "X5-SWBD01",
        name: "Replacement Sweatband",
        role: "Comfort component",
        compatibility: "X5000, X5500",
        available: true,
      },
      {
        id: "sp-4",
        partNumber: "X5-VENT-04",
        name: "Ventilation Plug Set",
        role: "Shell component",
        compatibility: "X5000 Vented",
        available: true,
      },
      {
        id: "sp-5",
        partNumber: "X5-VIS-CLR",
        name: "Clear Face Visor",
        role: "Face protection",
        compatibility: "X5000 with visor mount",
        available: true,
      },
      {
        id: "sp-6",
        partNumber: "P3EG-PK",
        name: "Earmuff Adapter Kit",
        role: "Hearing protection",
        compatibility: "Select 3M PELTOR headsets",
        available: true,
      },
    ],
    compatibleProducts: [
      {
        id: "cp-1",
        manufacturer: "3M",
        model: "V9A",
        name: "Integrated Safety Glasses, Amber",
        category: "Eye & Face Protection",
      },
      {
        id: "cp-2",
        manufacturer: "3M",
        model: "V9G",
        name: "Integrated Safety Glasses, Grey",
        category: "Eye & Face Protection",
      },
      {
        id: "cp-3",
        manufacturer: "3M",
        model: "X5P3E",
        name: "PELTOR X5 Helmet-Mounted Earmuffs",
        category: "Hearing Protection",
      },
      {
        id: "cp-4",
        manufacturer: "3M",
        model: "X2P3E",
        name: "PELTOR X2 Helmet-Mounted Earmuffs",
        category: "Hearing Protection",
      },
    ],
    documents: [
      {
        id: "doc-1",
        title: "Technical Datasheet",
        docType: "Technical Datasheet",
        format: "PDF",
        size: "1.2 MB",
        updatedAt: "12 Sep 2026",
      },
      {
        id: "doc-2",
        title: "User Manual",
        docType: "User Manual",
        format: "DOCX",
        size: "3.8 MB",
        updatedAt: "08 Sep 2026",
      },
      {
        id: "doc-3",
        title: "ANSI Z89.1 Certification",
        docType: "Certification",
        format: "PDF",
        size: "640 KB",
        updatedAt: "04 Sep 2026",
      },
      {
        id: "doc-4",
        title: "EN 397 Certification",
        docType: "Certification",
        format: "PDF",
        size: "720 KB",
        updatedAt: "04 Sep 2026",
      },
      {
        id: "doc-5",
        title: "Product Brochure",
        docType: "Product Brochure",
        format: "PDF",
        size: "2.4 MB",
        updatedAt: "28 Aug 2026",
      },
      {
        id: "doc-6",
        title: "Technical Drawing",
        docType: "Technical Drawing",
        format: "DOCX",
        size: "980 KB",
        updatedAt: "20 Aug 2026",
      },
      {
        id: "doc-7",
        title: "Care and Maintenance Guide",
        docType: "Care & Maintenance Guide",
        format: "PDF",
        size: "850 KB",
        updatedAt: "14 Aug 2026",
      },
      {
        id: "doc-8",
        title: "Declaration of Conformity",
        docType: "Declaration of Conformity",
        format: "PDF",
        size: "520 KB",
        updatedAt: "02 Aug 2026",
      },
    ],
    photos: [
      {
        id: "ph-1",
        title: "SecureFit™ Safety Helmet — front profile",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/helmet-photo.jpg",
        isPrimary: true,
      },
      {
        id: "ph-2",
        title: "Safety Helmet — studio angle",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/homepage/cat-safety-helmet.jpg",
      },
    ],
    applications: [
      "Construction and infrastructure projects",
      "Manufacturing and production facilities",
      "Site inspections and supervision",
      "Equipment installation and maintenance",
      "Plant and facility operations",
      "Contractor and visitor site access",
    ],
    trainingCourses: [
      "Choosing the Right Safety Helmet",
      "Helmet Fitting & Adjustment",
      "Helmet Inspection & Care",
      "Helmet Accessories & Compatibility",
    ],
  },
  {
    id: "PRD-002",
    sku: "HON-A79R-01",
    manufacturer: "Honeywell",
    name: "North Safety Helmet",
    model: "A79R",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-std",
    productType: "Standard Helmet",
    countryOfOrigin: "USA",
    stewardship: "VezaOne Managed",
    lifecycle: "In Review",
    updatedAt: "Nov 22, 2026",
    ...createDefaultProductDetail(
      "Head Protection",
      "Standard Helmet",
      [{ id: "cmp-2-1", family: "ANSI", code: "ANSI Z89.1", status: "Pending" }],
      {
        "attr-shell-material": "hdpe",
        "attr-suspension-points": "4-point",
        "attr-weight": 0.41,
        "attr-ventilation": false,
        "attr-electrical-rating": "class-e",
        "attr-head-size-range": { min: 52, max: 62 },
      },
      [
        { id: "sr-2-1", kind: "attribute", key: "attr-shell-material" },
        { id: "sr-2-2", kind: "attribute", key: "attr-suspension-points" },
        { id: "sr-2-3", kind: "attribute", key: "attr-weight" },
        { id: "sr-2-4", kind: "attribute", key: "attr-electrical-rating" },
      ]
    ),
    photos: [
      {
        id: "ph-2-1",
        title: "North Peak A79R — workshop profile",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/honeywell-north-peak-a79r-workshop.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-003",
    sku: "MSA-VG1-00",
    manufacturer: "MSA",
    name: "V-Gard Safety Helmet",
    model: "VG1",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-std",
    productType: "Standard Helmet",
    countryOfOrigin: "USA",
    stewardship: "OEM Managed",
    lifecycle: "Active",
    updatedAt: "Nov 21, 2026",
    ...createDefaultProductDetail(
      "Head Protection",
      "Standard Helmet",
      [
        { id: "cmp-3-1", family: "ANSI", code: "ANSI Z89.1", status: "Verified" },
        { id: "cmp-3-2", family: "EN", code: "EN 397", status: "Verified" },
      ],
      {
        "attr-shell-material": "hdpe",
        "attr-suspension-points": "4-point",
        "attr-weight": 0.39,
        "attr-ventilation": false,
        "attr-electrical-rating": "class-e",
        "attr-head-size-range": { min: 53, max: 64 },
      },
      [
        { id: "sr-3-1", kind: "attribute", key: "attr-shell-material" },
        { id: "sr-3-2", kind: "attribute", key: "attr-weight" },
        { id: "sr-3-3", kind: "attribute", key: "attr-electrical-rating" },
        { id: "sr-3-4", kind: "universal", key: "standards" },
      ]
    ),
    photos: [
      {
        id: "ph-3-1",
        title: "V-Gard Safety Helmet — cap profile",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/msa-v-gard-cap-workshop.jpg",
        isPrimary: true,
      },
    ],
    featured: true,
  },
  {
    id: "PRD-004",
    sku: "UVX-9772330",
    manufacturer: "uvex",
    name: "Pheos Safety Helmet",
    model: "9772",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-vented",
    productType: "Vented Helmet",
    countryOfOrigin: "Germany",
    stewardship: "VezaOne Managed",
    lifecycle: "Approved",
    updatedAt: "Nov 20, 2026",
    ...createDefaultProductDetail(
      "Head Protection",
      "Vented Helmet",
      [{ id: "cmp-4-1", family: "EN", code: "EN 397", status: "Verified" }],
      {
        "attr-shell-material": "hdpe",
        "attr-suspension-points": "6-point",
        "attr-weight": 0.42,
        "attr-ventilation": true,
        "attr-electrical-rating": "class-c",
        "attr-head-size-range": { min: 51, max: 61 },
      },
      [
        { id: "sr-4-1", kind: "attribute", key: "attr-shell-material" },
        { id: "sr-4-2", kind: "attribute", key: "attr-weight" },
        { id: "sr-4-3", kind: "attribute", key: "attr-ventilation" },
      ]
    ),
    photos: [
      {
        id: "ph-4-1",
        title: "uvex Pheos B-WR — workshop view",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/uvex-pheos-b-wr-9772330-workshop.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-005",
    sku: "ANS-PF200",
    manufacturer: "Ansell",
    name: "PureFlo Safety Helmet",
    model: "PF200",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-std",
    productType: "Standard Helmet",
    stewardship: "OEM Managed",
    lifecycle: "Draft",
    updatedAt: "Nov 19, 2026",
    // Intentionally missing required Weight & Suspension Points so draft saving vs publish blocking is visible
    ...createDefaultProductDetail(
      "Head Protection",
      "Standard Helmet",
      [],
      {
        "attr-shell-material": "abs",
        "attr-ventilation": true,
      },
      [
        { id: "sr-5-1", kind: "attribute", key: "attr-shell-material" },
        { id: "sr-5-2", kind: "attribute", key: "attr-weight" },
        { id: "sr-5-3", kind: "attribute", key: "attr-suspension-points" },
      ]
    ),
    photos: [
      {
        id: "ph-5-1",
        title: "PureFlo PF200 — prototype view",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/pureflo-prototype.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-006",
    sku: "HON-L3B-01",
    manufacturer: "Honeywell",
    name: "Howard Full Brim Helmet",
    model: "L3B",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-fullbrim",
    productType: "Full Brim Helmet",
    countryOfOrigin: "USA",
    stewardship: "VezaOne Managed",
    lifecycle: "Active",
    updatedAt: "Nov 18, 2026",
    ...createDefaultProductDetail(
      "Head Protection",
      "Full Brim Helmet",
      [
        { id: "cmp-6-1", family: "ANSI", code: "ANSI Z89.1", status: "Verified" },
        { id: "cmp-6-2", family: "CSA", code: "CSA Z94.1", status: "Verified" },
      ],
      {
        "attr-shell-material": "fiberglass",
        "attr-suspension-points": "6-point",
        "attr-weight": 0.45,
        "attr-ventilation": false,
        "attr-electrical-rating": "class-e",
      }
    ),
    photos: [
      {
        id: "ph-6-1",
        title: "Howard Full Brim — shell profile",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/howard-full-brim-prototype.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-007",
    sku: "3M-H703R",
    manufacturer: "3M",
    name: "H-700 Safety Helmet",
    model: "H-700",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-std",
    productType: "Standard Helmet",
    stewardship: "OEM Managed",
    lifecycle: "Deprecated",
    updatedAt: "Nov 17, 2026",
    ...createDefaultProductDetail("Head Protection", "Standard Helmet", [], {
      "attr-shell-material": "hdpe",
      "attr-suspension-points": "4-point",
      "attr-weight": 0.36,
      "attr-ventilation": false,
    }),
    photos: [
      {
        id: "ph-7-1",
        title: "3M H-700 — workshop profile",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/3m-h-703r-workshop.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-008",
    sku: "MSA-VG500",
    manufacturer: "MSA",
    name: "V-Gard 500 Safety Helmet",
    model: "VG500",
    categoryId: "CAT-01",
    category: "Head Protection",
    subcategoryId: "sub-1-1",
    subcategory: "Safety Helmets",
    productTypeId: "pt-helmet-vented",
    productType: "Vented Helmet",
    stewardship: "OEM Managed",
    lifecycle: "Active",
    updatedAt: "Nov 16, 2026",
    ...createDefaultProductDetail(
      "Head Protection",
      "Vented Helmet",
      [
        { id: "cmp-8-1", family: "ANSI", code: "ANSI Z89.1", status: "Verified" },
        { id: "cmp-8-2", family: "EN", code: "EN 397", status: "Verified" },
      ],
      {
        "attr-shell-material": "abs",
        "attr-suspension-points": "6-point",
        "attr-weight": 0.38,
        "attr-ventilation": true,
        "attr-electrical-rating": "class-c",
      }
    ),
    photos: [
      {
        id: "ph-8-1",
        title: "MSA V-Gard 500 Vented — workshop view",
        dimensions: "1600 × 1200 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/msa-v-gard-500-vented-workshop.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-009",
    sku: "UVX-9192",
    manufacturer: "uvex",
    name: "Pheos Safety Glasses",
    model: "9192",
    categoryId: "CAT-02",
    category: "Eye & Face Protection",
    subcategoryId: "sub-2-1",
    subcategory: "Safety Glasses",
    productType: "Safety Glasses",
    countryOfOrigin: "Germany",
    stewardship: "VezaOne Managed",
    lifecycle: "Active",
    updatedAt: "Nov 15, 2026",
    ...createDefaultProductDetail(
      "Eye & Face Protection",
      "Safety Glasses",
      [{ id: "cmp-9-1", family: "EN", code: "EN 166", status: "Verified" }],
      {
        "attr-lens-material": "polycarbonate",
        "attr-lens-tint": "clear",
        "attr-anti-fog": true,
      },
      [
        { id: "sr-9-1", kind: "attribute", key: "attr-lens-material" },
        { id: "sr-9-2", kind: "attribute", key: "attr-lens-tint" },
        { id: "sr-9-3", kind: "attribute", key: "attr-anti-fog" },
        { id: "sr-9-4", kind: "universal", key: "standards" },
      ]
    ),
    photos: [
      {
        id: "ph-9-1",
        title: "uvex Pheos 9192 — clear lens profile",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/glasses-photo.jpg",
        isPrimary: true,
      },
    ],
    featured: true,
  },
  {
    id: "PRD-010",
    sku: "MSA-420-RES",
    manufacturer: "MSA",
    name: "Advantage® Respirator",
    model: "420",
    categoryId: "CAT-03",
    category: "Respiratory Protection",
    subcategoryId: "sub-3-1",
    subcategory: "Half-Mask Respirators",
    productType: "Half-Mask Respirator",
    stewardship: "OEM Managed",
    lifecycle: "In Progress",
    updatedAt: "Nov 14, 2026",
    ...createDefaultProductDetail(
      "Respiratory Protection",
      "Half-Mask Respirator",
      [{ id: "cmp-10-1", family: "NIOSH", code: "NIOSH 42 CFR 84", status: "Pending" }],
      {
        "attr-filter-class": "p100",
        "attr-apf": 10,
        "attr-weight": 0.14,
      },
      [
        { id: "sr-10-1", kind: "attribute", key: "attr-filter-class" },
        { id: "sr-10-2", kind: "attribute", key: "attr-apf" },
        { id: "sr-10-3", kind: "attribute", key: "attr-weight" },
      ]
    ),
    photos: [
      {
        id: "ph-10-1",
        title: "Advantage® 420 — half-mask profile",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/respirator-photo.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-011",
    sku: "HON-T4500",
    manufacturer: "Honeywell",
    name: "Titan™ Fall Arrest Harness",
    model: "T4500",
    categoryId: "CAT-05",
    category: "Fall Protection",
    subcategoryId: "sub-5-1",
    subcategory: "Full-Body Harnesses",
    productType: "Full-Body Harness",
    stewardship: "VezaOne Managed",
    lifecycle: "Rejected",
    updatedAt: "Nov 12, 2026",
    ...createDefaultProductDetail(
      "Fall Protection",
      "Full-Body Harness",
      [{ id: "cmp-11-1", family: "ANSI", code: "ANSI Z359.11", status: "Expired" }],
      {
        "attr-max-user-weight": 140,
        "attr-dring-config": "dorsal-only",
        "attr-webbing-material": "polyester",
        "attr-buckle-style": "tongue-buckle",
        "attr-weight": 1.65,
      },
      [
        { id: "sr-11-1", kind: "attribute", key: "attr-max-user-weight" },
        { id: "sr-11-2", kind: "attribute", key: "attr-dring-config" },
        { id: "sr-11-3", kind: "attribute", key: "attr-webbing-material" },
        { id: "sr-11-4", kind: "attribute", key: "attr-weight" },
      ]
    ),
    photos: [
      {
        id: "ph-11-1",
        title: "Titan™ T4500 — full-body harness view",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/harness-photo.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-012",
    sku: "ANS-H200",
    manufacturer: "Ansell",
    name: "NoiseBlock™ Earmuff",
    model: "H200",
    categoryId: "CAT-06",
    category: "Hearing Protection",
    subcategoryId: "sub-6-2",
    subcategory: "Earmuffs",
    productType: "Earmuff",
    stewardship: "OEM Managed",
    lifecycle: "Obsolete",
    updatedAt: "Nov 10, 2026",
    ...createDefaultProductDetail(
      "Hearing Protection",
      "Earmuff",
      [{ id: "cmp-12-1", family: "EN", code: "EN 352", status: "Verified" }],
      {
        "attr-nrr": 27,
        "attr-snr": 31,
        "attr-weight": 0.23,
      },
      [
        { id: "sr-12-1", kind: "attribute", key: "attr-nrr" },
        { id: "sr-12-2", kind: "attribute", key: "attr-snr" },
        { id: "sr-12-3", kind: "attribute", key: "attr-weight" },
      ]
    ),
    photos: [
      {
        id: "ph-12-1",
        title: "NoiseBlock™ H200 — passive earmuff",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/products/earmuff-photo.jpg",
        isPrimary: true,
      },
    ],
  },
  // Multi-category showcase products matching required templates
  {
    id: "PRD-013",
    sku: "AMX-B456-09",
    manufacturer: "Amerex",
    name: "ABC Dry Chemical Extinguisher",
    model: "B456",
    categoryId: "CAT-09",
    category: "Fire Safety",
    subcategoryId: "sub-9-1",
    subcategory: "Fire Extinguishers",
    productTypeId: "pt-ext-portable",
    productType: "Portable Extinguisher",
    countryOfOrigin: "USA",
    stewardship: "OEM Managed",
    lifecycle: "Active",
    updatedAt: "13 Dec 2026",
    ...createDefaultProductDetail(
      "Fire Safety",
      "Portable Extinguisher",
      [
        { id: "cmp-13-1", family: "NFPA", code: "NFPA 10", status: "Verified" },
        { id: "cmp-13-2", family: "OSHA", code: "OSHA 1910.157", status: "Verified" },
      ],
      {
        "attr-extinguishing-agent": "abc-dry-chemical",
        "attr-agent-capacity": 9.1,
        "attr-fire-class-rating": ["class-a", "class-b", "class-c"],
        "attr-discharge-duration": 22,
        "attr-operating-pressure": 13.4,
        "attr-weight": 13.6,
      },
      [
        { id: "sr-13-1", kind: "attribute", key: "attr-extinguishing-agent" },
        { id: "sr-13-2", kind: "attribute", key: "attr-agent-capacity" },
        { id: "sr-13-3", kind: "attribute", key: "attr-fire-class-rating" },
        { id: "sr-13-4", kind: "attribute", key: "attr-discharge-duration" },
        { id: "sr-13-5", kind: "attribute", key: "attr-weight" },
      ]
    ),
    photos: [
      {
        id: "ph-13-1",
        title: "Portable extinguisher — front profile",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "/src/assets/images/fire_extinguisher_abc_1798526335743.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-014",
    sku: "FSH-FB120",
    manufacturer: "FireShield",
    name: "Woven Fiberglass Fire Blanket",
    model: "FB-120",
    categoryId: "CAT-09",
    category: "Fire Safety",
    subcategoryId: "sub-9-2",
    subcategory: "Fire Blankets",
    productType: "Fire Blanket",
    countryOfOrigin: "United Kingdom",
    stewardship: "VezaOne Managed",
    lifecycle: "Active",
    updatedAt: "13 Dec 2026",
    ...createDefaultProductDetail(
      "Fire Safety",
      "Fire Blanket",
      [{ id: "cmp-14-1", family: "EN", code: "EN 1869:2019", status: "Verified" }],
      {
        "attr-primary-material": "Silicone-coated woven fiberglass",
        "attr-length": 1.8,
        "attr-width": 1.2,
        "attr-packaging-type": "rigid-wall-case",
      },
      [
        { id: "sr-14-1", kind: "attribute", key: "attr-primary-material" },
        { id: "sr-14-2", kind: "attribute", key: "attr-length" },
        { id: "sr-14-3", kind: "attribute", key: "attr-width" },
        { id: "sr-14-4", kind: "attribute", key: "attr-packaging-type" },
      ]
    ),
  },
  {
    id: "PRD-015",
    sku: "BW-MCXL-XWHM",
    manufacturer: "BW Technologies",
    name: "GasAlertMicroClip XL 4-Gas Detector",
    model: "MCXL-XWHM",
    categoryId: "CAT-17",
    category: "Industrial Hygiene",
    subcategoryId: "sub-17-1",
    subcategory: "Multi-Gas Detectors",
    productType: "Multi-Gas Detector",
    countryOfOrigin: "Canada",
    stewardship: "OEM Managed",
    lifecycle: "Active",
    updatedAt: "14 Dec 2026",
    ...createDefaultProductDetail(
      "Industrial Hygiene",
      "Multi-Gas Detector",
      [
        { id: "cmp-15-1", family: "CSA", code: "CSA Class I Div 1", status: "Verified" },
        { id: "cmp-15-2", family: "EN", code: "ATEX Zone 0", status: "Verified" },
      ],
      {
        "attr-sensor-type": "electrochemical",
        "attr-detected-gases": ["o2", "lel", "co", "h2s"],
        "attr-battery-runtime": 18,
        "attr-ingress-protection": "ip68",
        "attr-weight": 0.19,
      },
      [
        { id: "sr-15-1", kind: "attribute", key: "attr-detected-gases" },
        { id: "sr-15-2", kind: "attribute", key: "attr-battery-runtime" },
        { id: "sr-15-3", kind: "attribute", key: "attr-ingress-protection" },
        { id: "sr-15-4", kind: "attribute", key: "attr-weight" },
      ]
    ),
    photos: [
      {
        id: "ph-15-1",
        title: "4-Gas detector — LCD display",
        dimensions: "2000 × 1500 px",
        format: "JPG",
        url: "/src/assets/images/multi_gas_detector_1798526338298.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-016",
    sku: "MSA-CAL-10045035",
    manufacturer: "MSA",
    name: "4-Gas Calibration Cylinder",
    model: "RP-58L",
    categoryId: "CAT-17",
    category: "Industrial Hygiene",
    subcategoryId: "sub-17-3",
    subcategory: "Calibration Gases",
    productType: "Calibration Gas",
    countryOfOrigin: "USA",
    stewardship: "VezaOne Managed",
    lifecycle: "Active",
    updatedAt: "14 Dec 2026",
    ...createDefaultProductDetail(
      "Industrial Hygiene",
      "Calibration Gas",
      [{ id: "cmp-16-1", family: "ISO", code: "ISO 6142", status: "Verified" }],
      {
        "attr-gas-composition": "CO, H2S, CH4 (Methane), O2 balanced in Nitrogen (N2)",
        "attr-concentration": "60 ppm CO / 20 ppm H2S / 1.45% CH4 / 15% O2",
        "attr-cylinder-capacity": 58,
        "attr-expiration-date": "2028-06-30",
      },
      [
        { id: "sr-16-1", kind: "attribute", key: "attr-concentration" },
        { id: "sr-16-2", kind: "attribute", key: "attr-cylinder-capacity" },
        { id: "sr-16-3", kind: "attribute", key: "attr-expiration-date" },
      ]
    ),
  },
  {
    id: "PRD-017",
    sku: "ANS-HF11541-09",
    manufacturer: "Ansell",
    name: "HyFlex® Cut-Resistant Glove",
    model: "11-541",
    categoryId: "CAT-04",
    category: "Hand Protection",
    subcategoryId: "sub-4-1",
    subcategory: "Cut-Resistant Gloves",
    productType: "Cut-Resistant Glove",
    countryOfOrigin: "Sri Lanka",
    stewardship: "OEM Managed",
    lifecycle: "Active",
    updatedAt: "12 Dec 2026",
    ...createDefaultProductDetail(
      "Hand Protection",
      "Cut-Resistant Glove",
      [
        { id: "cmp-17-1", family: "ANSI", code: "ANSI/ISEA 105", status: "Verified" },
        { id: "cmp-17-2", family: "EN", code: "EN 388", status: "Verified" },
      ],
      {
        "attr-glove-material": "hppe",
        "attr-coating-material": "nitrile-foam",
        "attr-cut-resistance": "a4",
        "attr-cuff-style": "knit-wrist",
        "attr-thickness": 1.15,
        "attr-touchscreen": true,
      },
      [
        { id: "sr-17-1", kind: "attribute", key: "attr-glove-material" },
        { id: "sr-17-2", kind: "attribute", key: "attr-coating-material" },
        { id: "sr-17-3", kind: "attribute", key: "attr-cut-resistance" },
        { id: "sr-17-4", kind: "attribute", key: "attr-cuff-style" },
      ]
    ),
    photos: [
      {
        id: "ph-17-1",
        title: "HyFlex® 11-541 — cut-resistant glove",
        dimensions: "1440 × 1080 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/homepage/cat-cut-gloves.jpg",
        isPrimary: true,
      },
    ],
  },
  {
    id: "PRD-018",
    sku: "HON-MFLC-6FT",
    manufacturer: "Honeywell",
    name: "Miller Shock-Absorbing Lanyard",
    model: "MF-100",
    categoryId: "CAT-05",
    category: "Fall Protection",
    subcategoryId: "sub-5-2",
    subcategory: "Lanyards",
    productTypeId: "pt-lanyard-shock",
    productType: "Energy-Absorbing Lanyard",
    countryOfOrigin: "USA",
    stewardship: "VezaOne Managed",
    lifecycle: "Active",
    updatedAt: "12 Dec 2026",
    ...createDefaultProductDetail(
      "Fall Protection",
      "Energy-Absorbing Lanyard",
      [{ id: "cmp-18-1", family: "ANSI", code: "ANSI Z359.13", status: "Verified" }],
      {
        "attr-length": 1.83,
        "attr-connector-type": "snap-hook",
        "attr-primary-material": "Polyester tubular webbing",
        "attr-energy-absorber": true,
      },
      [
        { id: "sr-18-1", kind: "attribute", key: "attr-length" },
        { id: "sr-18-2", kind: "attribute", key: "attr-connector-type" },
        { id: "sr-18-3", kind: "attribute", key: "attr-primary-material" },
        { id: "sr-18-4", kind: "attribute", key: "attr-energy-absorber" },
      ]
    ),
    photos: [
      {
        id: "ph-18-1",
        title: "Shock-absorbing safety lanyard",
        dimensions: "1440 × 1080 px",
        format: "JPG",
        url: "https://vezaone-demo.pages.dev/images/homepage/cat-safety-lanyard.jpg",
        isPrimary: true,
      },
    ],
  },
  ...EXTENDED_VEZAONE_PRODUCTS,
]
