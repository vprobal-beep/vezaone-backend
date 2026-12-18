import type { FieldConfig } from "@/src/wireframe"

export type TaxonomyStatus = "Active" | "Draft"

export type CategoryIconKey =
  | "hard-hat"
  | "eye"
  | "wind"
  | "hand"
  | "anchor"
  | "ear"
  | "footprints"
  | "shirt"
  | "flame"
  | "siren"
  | "layers"
  | "wrench"
  | "shield"
  | "building"
  | "cross"
  | "droplets"
  | "activity"
  | "package"

export interface SubcategoryItem {
  id: string
  name: string
  slug: string
  productCount: number
}

export interface TaxonomyCategory extends Record<string, unknown> {
  id: string
  name: string
  slug: string
  iconKey: CategoryIconKey
  description: string
  status: TaxonomyStatus
  featured: boolean
  linkedProducts: number
  specTemplateId: string
  subcategories: SubcategoryItem[]
  updatedAt: string
}

export interface TaxonomyIndustry extends Record<string, unknown> {
  id: string
  name: string
  slug: string
  summary: string
  bannerFileName: string
  bannerPreviewUrl?: string
  status: TaxonomyStatus
  mappedCategoryIds: string[]
  linkedProducts: number
  updatedAt: string
}

export type SpecFieldInputType =
  | "Text"
  | "Number + Unit"
  | "Dropdown"
  | "Toggle"

export interface SpecTemplateField {
  id: string
  label: string
  inputType: SpecFieldInputType
  unit?: string
  options?: string
  required: boolean
  showInComparison: boolean
}

export const CERTIFICATION_STANDARDS = [
  "ANSI",
  "EN",
  "NIOSH",
  "CSA",
  "OSHA",
  "ISO",
] as const

export type CertificationStandard = (typeof CERTIFICATION_STANDARDS)[number]

export interface SpecTemplate extends Record<string, unknown> {
  id: string
  name: string
  categoryId: string
  standards: CertificationStandard[]
  standardCodes: string[]
  fields: SpecTemplateField[]
  updatedAt: string
}

export function slugifyTaxonomyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export const INITIAL_TAXONOMY_CATEGORIES: TaxonomyCategory[] = [
  {
    id: "CAT-01",
    name: "Head Protection",
    slug: "head-protection",
    iconKey: "hard-hat",
    description:
      "Industrial safety helmets, bump caps, mounted visors, and helmet lighting engineered for impact and electrical protection.",
    status: "Active",
    featured: true,
    linkedProducts: 184,
    specTemplateId: "TPL-01",
    updatedAt: "14 Dec 2026",
    subcategories: [
      { id: "sub-1-1", name: "Safety Helmets", slug: "safety-helmets", productCount: 92 },
      { id: "sub-1-2", name: "Bump Caps", slug: "bump-caps", productCount: 31 },
      { id: "sub-1-3", name: "Face Shields", slug: "face-shields", productCount: 38 },
      { id: "sub-1-4", name: "Helmet Lights", slug: "helmet-lights", productCount: 23 },
    ],
  },
  {
    id: "CAT-02",
    name: "Eye & Face Protection",
    slug: "eye-and-face-protection",
    iconKey: "eye",
    description:
      "Impact-rated safety eyewear, chemical splash goggles, and auto-darkening welding helmets.",
    status: "Active",
    featured: true,
    linkedProducts: 162,
    specTemplateId: "TPL-05",
    updatedAt: "12 Dec 2026",
    subcategories: [
      { id: "sub-2-1", name: "Safety Glasses", slug: "safety-glasses", productCount: 84 },
      { id: "sub-2-2", name: "Goggles", slug: "goggles", productCount: 46 },
      { id: "sub-2-3", name: "Welding Helmets", slug: "welding-helmets", productCount: 32 },
    ],
  },
  {
    id: "CAT-03",
    name: "Respiratory Protection",
    slug: "respiratory-protection",
    iconKey: "wind",
    description:
      "Particulate respirators, reusable half-mask and full-face systems, and gas or vapor cartridges.",
    status: "Active",
    featured: true,
    linkedProducts: 218,
    specTemplateId: "TPL-02",
    updatedAt: "11 Dec 2026",
    subcategories: [
      { id: "sub-3-1", name: "Half-Mask Respirators", slug: "half-mask-respirators", productCount: 54 },
      { id: "sub-3-2", name: "Full-Face Respirators", slug: "full-face-respirators", productCount: 36 },
      { id: "sub-3-3", name: "Disposable Masks", slug: "disposable-masks", productCount: 68 },
      { id: "sub-3-4", name: "Filters & Cartridges", slug: "filters-and-cartridges", productCount: 60 },
    ],
  },
  {
    id: "CAT-04",
    name: "Hand Protection",
    slug: "hand-protection",
    iconKey: "hand",
    description:
      "Cut-resistant, chemical barrier, and arc-rated insulated industrial work gloves.",
    status: "Active",
    featured: false,
    linkedProducts: 245,
    specTemplateId: "TPL-03",
    updatedAt: "10 Dec 2026",
    subcategories: [
      { id: "sub-4-1", name: "Cut-Resistant Gloves", slug: "cut-resistant-gloves", productCount: 112 },
      { id: "sub-4-2", name: "Chemical Gloves", slug: "chemical-gloves", productCount: 79 },
      { id: "sub-4-3", name: "Insulated Gloves", slug: "insulated-gloves", productCount: 54 },
    ],
  },
  {
    id: "CAT-05",
    name: "Fall Protection",
    slug: "fall-protection",
    iconKey: "anchor",
    description:
      "Full-body safety harnesses, energy-absorbing lanyards, and self-retracting lifelines for work at height.",
    status: "Active",
    featured: false,
    linkedProducts: 138,
    specTemplateId: "TPL-04",
    updatedAt: "09 Dec 2026",
    subcategories: [
      { id: "sub-5-1", name: "Full-Body Harnesses", slug: "full-body-harnesses", productCount: 58 },
      { id: "sub-5-2", name: "Lanyards", slug: "lanyards", productCount: 44 },
      { id: "sub-5-3", name: "Self-Retracting Lifelines", slug: "self-retracting-lifelines", productCount: 36 },
    ],
  },
  {
    id: "CAT-06",
    name: "Hearing Protection",
    slug: "hearing-protection",
    iconKey: "ear",
    description:
      "Attenuating earplugs, helmet-mounted earmuffs, and active communication headsets.",
    status: "Active",
    featured: false,
    linkedProducts: 96,
    specTemplateId: "TPL-06",
    updatedAt: "08 Dec 2026",
    subcategories: [
      { id: "sub-6-1", name: "Earplugs", slug: "earplugs", productCount: 42 },
      { id: "sub-6-2", name: "Earmuffs", slug: "earmuffs", productCount: 35 },
      { id: "sub-6-3", name: "Communication Headsets", slug: "communication-headsets", productCount: 19 },
    ],
  },
  {
    id: "CAT-07",
    name: "Foot Protection",
    slug: "foot-protection",
    iconKey: "footprints",
    description:
      "Composite-toe and steel-toe safety boots, ESD shoes, and chemical-resistant overshoes.",
    status: "Active",
    featured: false,
    linkedProducts: 124,
    specTemplateId: "TPL-07",
    updatedAt: "06 Dec 2026",
    subcategories: [
      { id: "sub-7-1", name: "Safety Boots", slug: "safety-boots", productCount: 52 },
      { id: "sub-7-2", name: "ESD Footwear", slug: "esd-footwear", productCount: 28 },
      { id: "sub-7-3", name: "Metatarsal Guards", slug: "metatarsal-guards", productCount: 21 },
      { id: "sub-7-4", name: "Chemical Overshoes", slug: "chemical-overshoes", productCount: 23 },
    ],
  },
  {
    id: "CAT-08",
    name: "Safety Clothing",
    slug: "safety-clothing",
    iconKey: "shirt",
    description:
      "High-visibility garments, flame-resistant coveralls, and chemical protective suits.",
    status: "Active",
    featured: false,
    linkedProducts: 176,
    specTemplateId: "TPL-08",
    updatedAt: "05 Dec 2026",
    subcategories: [
      { id: "sub-8-1", name: "High-Visibility Vests", slug: "high-visibility-vests", productCount: 64 },
      { id: "sub-8-2", name: "Flame-Resistant Coveralls", slug: "flame-resistant-coveralls", productCount: 48 },
      { id: "sub-8-3", name: "Chemical Suits", slug: "chemical-suits", productCount: 39 },
      { id: "sub-8-4", name: "Thermal Workwear", slug: "thermal-workwear", productCount: 25 },
    ],
  },
  {
    id: "CAT-09",
    name: "Fire Safety",
    slug: "fire-safety",
    iconKey: "flame",
    description:
      "Turnout gear, fire blankets, portable extinguishers, and heat-resistant barriers.",
    status: "Active",
    featured: false,
    linkedProducts: 74,
    specTemplateId: "TPL-09",
    updatedAt: "04 Dec 2026",
    subcategories: [
      { id: "sub-9-1", name: "Fire Extinguishers", slug: "fire-extinguishers", productCount: 31 },
      { id: "sub-9-2", name: "Fire Blankets", slug: "fire-blankets", productCount: 18 },
      { id: "sub-9-3", name: "Structural Turnout Gear", slug: "structural-turnout-gear", productCount: 14 },
      { id: "sub-9-4", name: "Smoke Hoods", slug: "smoke-hoods", productCount: 11 },
    ],
  },
  {
    id: "CAT-10",
    name: "Emergency Equipment",
    slug: "emergency-equipment",
    iconKey: "siren",
    description:
      "Eyewash stations, drench showers, evacuation chairs, and emergency lighting.",
    status: "Active",
    featured: false,
    linkedProducts: 62,
    specTemplateId: "TPL-10",
    updatedAt: "03 Dec 2026",
    subcategories: [
      { id: "sub-10-1", name: "Eyewash Stations", slug: "eyewash-stations", productCount: 24 },
      { id: "sub-10-2", name: "Safety Showers", slug: "safety-showers", productCount: 16 },
      { id: "sub-10-3", name: "Evacuation Equipment", slug: "evacuation-equipment", productCount: 12 },
      { id: "sub-10-4", name: "Rescue Stretchers", slug: "rescue-stretchers", productCount: 10 },
    ],
  },
  {
    id: "CAT-11",
    name: "Safety Accessories",
    slug: "safety-accessories",
    iconKey: "layers",
    description:
      "Helmet adapters, chin straps, eyewear retainers, and clip-on glove holders.",
    status: "Active",
    featured: false,
    linkedProducts: 115,
    specTemplateId: "TPL-11",
    updatedAt: "02 Dec 2026",
    subcategories: [
      { id: "sub-11-1", name: "Helmet Mounts & Adapters", slug: "helmet-mounts-and-adapters", productCount: 41 },
      { id: "sub-11-2", name: "Lens Cleaning Kits", slug: "lens-cleaning-kits", productCount: 29 },
      { id: "sub-11-3", name: "Reflective Decals", slug: "reflective-decals", productCount: 26 },
      { id: "sub-11-4", name: "Storage Cases & Bags", slug: "storage-cases-and-bags", productCount: 19 },
    ],
  },
  {
    id: "CAT-12",
    name: "Tools & Maintenance",
    slug: "tools-and-maintenance",
    iconKey: "wrench",
    description:
      "Insulated hand tools, tethering kits, and non-sparking maintenance equipment.",
    status: "Active",
    featured: false,
    linkedProducts: 88,
    specTemplateId: "TPL-12",
    updatedAt: "01 Dec 2026",
    subcategories: [
      { id: "sub-12-1", name: "Insulated Hand Tools", slug: "insulated-hand-tools", productCount: 38 },
      { id: "sub-12-2", name: "Tool Tethers", slug: "tool-tethers", productCount: 27 },
      { id: "sub-12-3", name: "Non-Sparking Tools", slug: "non-sparking-tools", productCount: 23 },
    ],
  },
  {
    id: "CAT-13",
    name: "Workplace Safety",
    slug: "workplace-safety",
    iconKey: "shield",
    description:
      "Lockout/tagout kits, hazard signage, and ergonomic anti-fatigue matting.",
    status: "Active",
    featured: false,
    linkedProducts: 109,
    specTemplateId: "TPL-13",
    updatedAt: "29 Nov 2026",
    subcategories: [
      { id: "sub-13-1", name: "Lockout / Tagout Kits", slug: "lockout-tagout-kits", productCount: 46 },
      { id: "sub-13-2", name: "Safety Signage", slug: "safety-signage", productCount: 34 },
      { id: "sub-13-3", name: "Anti-Fatigue Mats", slug: "anti-fatigue-mats", productCount: 17 },
      { id: "sub-13-4", name: "Machine Guards", slug: "machine-guards", productCount: 12 },
    ],
  },
  {
    id: "CAT-14",
    name: "Facility Safety",
    slug: "facility-safety",
    iconKey: "building",
    description:
      "Traffic barriers, convex mirrors, floor marking tape, and flammable storage cabinets.",
    status: "Active",
    featured: false,
    linkedProducts: 83,
    specTemplateId: "TPL-14",
    updatedAt: "27 Nov 2026",
    subcategories: [
      { id: "sub-14-1", name: "Barriers & Bollards", slug: "barriers-and-bollards", productCount: 28 },
      { id: "sub-14-2", name: "Floor Marking Systems", slug: "floor-marking-systems", productCount: 24 },
      { id: "sub-14-3", name: "Flammable Cabinets", slug: "flammable-cabinets", productCount: 19 },
      { id: "sub-14-4", name: "Inspection Mirrors", slug: "inspection-mirrors", productCount: 12 },
    ],
  },
  {
    id: "CAT-15",
    name: "First Aid & Medical",
    slug: "first-aid-and-medical",
    iconKey: "cross",
    description:
      "Workplace first aid cabinets, trauma kits, burn dressings, and AED accessories.",
    status: "Active",
    featured: false,
    linkedProducts: 69,
    specTemplateId: "TPL-15",
    updatedAt: "25 Nov 2026",
    subcategories: [
      { id: "sub-15-1", name: "First Aid Kits", slug: "first-aid-kits", productCount: 31 },
      { id: "sub-15-2", name: "Burn Care Supplies", slug: "burn-care-supplies", productCount: 18 },
      { id: "sub-15-3", name: "Trauma & Bleed Control", slug: "trauma-and-bleed-control", productCount: 20 },
    ],
  },
  {
    id: "CAT-16",
    name: "Spill Control & Environment",
    slug: "spill-control-and-environment",
    iconKey: "droplets",
    description:
      "Spill containment pallets, universal sorbents, and hazmat neutralizing kits.",
    status: "Active",
    featured: false,
    linkedProducts: 57,
    specTemplateId: "TPL-16",
    updatedAt: "22 Nov 2026",
    subcategories: [
      { id: "sub-16-1", name: "Spill Kits", slug: "spill-kits", productCount: 24 },
      { id: "sub-16-2", name: "Sorbent Pads & Rolls", slug: "sorbent-pads-and-rolls", productCount: 19 },
      { id: "sub-16-3", name: "Containment Pallets", slug: "containment-pallets", productCount: 14 },
    ],
  },
  {
    id: "CAT-17",
    name: "Industrial Hygiene",
    slug: "industrial-hygiene",
    iconKey: "activity",
    description:
      "Portable multi-gas detectors, personal dosimeters, and air quality monitoring instruments.",
    status: "Draft",
    featured: false,
    linkedProducts: 44,
    specTemplateId: "TPL-17",
    updatedAt: "18 Nov 2026",
    subcategories: [
      { id: "sub-17-1", name: "Multi-Gas Detectors", slug: "multi-gas-detectors", productCount: 21 },
      { id: "sub-17-2", name: "Noise Dosimeters", slug: "noise-dosimeters", productCount: 11 },
      { id: "sub-17-3", name: "Calibration Gases", slug: "calibration-gases", productCount: 7 },
      { id: "sub-17-4", name: "Air Sampling Pumps", slug: "air-sampling-pumps", productCount: 5 },
    ],
  },
  {
    id: "CAT-18",
    name: "Other Products",
    slug: "other-products",
    iconKey: "package",
    description:
      "Specialized safety equipment, hydration packs, and compliance documentation kits.",
    status: "Draft",
    featured: false,
    linkedProducts: 29,
    specTemplateId: "TPL-18",
    updatedAt: "15 Nov 2026",
    subcategories: [
      { id: "sub-18-1", name: "Heat Stress Relief", slug: "heat-stress-relief", productCount: 12 },
      { id: "sub-18-2", name: "Site Compliance Kits", slug: "site-compliance-kits", productCount: 10 },
      { id: "sub-18-3", name: "Custom PPE Bundles", slug: "custom-ppe-bundles", productCount: 7 },
    ],
  },
]

export const INITIAL_TAXONOMY_INDUSTRIES: TaxonomyIndustry[] = [
  {
    id: "IND-01",
    name: "Manufacturing",
    slug: "manufacturing",
    summary:
      "High-throughput assembly lines, CNC machining, metal fabrication, and robotics cells requiring impact, cut, and hearing protection.",
    bannerFileName: "industry-manufacturing-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-01",
      "CAT-02",
      "CAT-03",
      "CAT-04",
      "CAT-06",
      "CAT-07",
      "CAT-13",
    ],
    linkedProducts: 412,
    updatedAt: "14 Dec 2026",
  },
  {
    id: "IND-02",
    name: "Construction",
    slug: "construction",
    summary:
      "Commercial building sites, civil infrastructure, scaffolding, and heavy equipment operations with strict head and fall arrest standards.",
    bannerFileName: "industry-construction-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-01",
      "CAT-02",
      "CAT-04",
      "CAT-05",
      "CAT-06",
      "CAT-07",
      "CAT-08",
    ],
    linkedProducts: 386,
    updatedAt: "13 Dec 2026",
  },
  {
    id: "IND-03",
    name: "Oil & Gas",
    slug: "oil-and-gas",
    summary:
      "Upstream drilling, offshore platforms, and downstream refining environments demanding FR garments, gas detection, and respiratory protection.",
    bannerFileName: "industry-oil-gas-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-01",
      "CAT-03",
      "CAT-05",
      "CAT-08",
      "CAT-09",
      "CAT-16",
      "CAT-17",
    ],
    linkedProducts: 294,
    updatedAt: "12 Dec 2026",
  },
  {
    id: "IND-04",
    name: "Mining",
    slug: "mining",
    summary:
      "Surface and underground extraction operations requiring heavy-duty helmets, cap lamps, particulate filtration, and fall arrest systems.",
    bannerFileName: "industry-mining-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-01",
      "CAT-03",
      "CAT-05",
      "CAT-06",
      "CAT-07",
      "CAT-17",
    ],
    linkedProducts: 248,
    updatedAt: "11 Dec 2026",
  },
  {
    id: "IND-05",
    name: "Healthcare",
    slug: "healthcare",
    summary:
      "Hospitals, clinical laboratories, and emergency medical responders relying on certified respirators, splash protection, and medical supplies.",
    bannerFileName: "industry-healthcare-banner.jpg",
    status: "Active",
    mappedCategoryIds: ["CAT-02", "CAT-03", "CAT-04", "CAT-10", "CAT-15"],
    linkedProducts: 174,
    updatedAt: "10 Dec 2026",
  },
  {
    id: "IND-06",
    name: "Utilities & Energy",
    slug: "utilities-and-energy",
    summary:
      "Power generation, substations, and transmission line maintenance requiring Class E dielectric head protection and insulated tools.",
    bannerFileName: "industry-utilities-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-01",
      "CAT-02",
      "CAT-04",
      "CAT-05",
      "CAT-08",
      "CAT-12",
      "CAT-13",
    ],
    linkedProducts: 263,
    updatedAt: "09 Dec 2026",
  },
  {
    id: "IND-07",
    name: "Chemical & Pharma",
    slug: "chemical-and-pharma",
    summary:
      "Process plants, cleanrooms, and hazardous material handling requiring chemical barrier gloves, splash goggles, and spill containment.",
    bannerFileName: "industry-chemical-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-02",
      "CAT-03",
      "CAT-04",
      "CAT-08",
      "CAT-10",
      "CAT-16",
      "CAT-17",
    ],
    linkedProducts: 229,
    updatedAt: "08 Dec 2026",
  },
  {
    id: "IND-08",
    name: "Logistics & Warehousing",
    slug: "logistics-and-warehousing",
    summary:
      "Distribution centers, cold storage, and freight yards focused on high-visibility clothing, foot protection, and facility traffic barriers.",
    bannerFileName: "industry-logistics-banner.jpg",
    status: "Active",
    mappedCategoryIds: ["CAT-01", "CAT-04", "CAT-07", "CAT-08", "CAT-14"],
    linkedProducts: 198,
    updatedAt: "07 Dec 2026",
  },
  {
    id: "IND-09",
    name: "Food & Beverage",
    slug: "food-and-beverage",
    summary:
      "Sanitary processing plants and bottling lines requiring metal-detectable hearing protection, cut gloves, and slip-resistant footwear.",
    bannerFileName: "industry-food-banner.jpg",
    status: "Active",
    mappedCategoryIds: ["CAT-02", "CAT-04", "CAT-06", "CAT-07", "CAT-15"],
    linkedProducts: 152,
    updatedAt: "05 Dec 2026",
  },
  {
    id: "IND-10",
    name: "Agriculture",
    slug: "agriculture",
    summary:
      "Crop spraying, grain handling, and machinery maintenance requiring particulate/vapor filtration, eye shields, and hearing protection.",
    bannerFileName: "industry-agriculture-banner.jpg",
    status: "Active",
    mappedCategoryIds: ["CAT-02", "CAT-03", "CAT-04", "CAT-06", "CAT-07"],
    linkedProducts: 118,
    updatedAt: "04 Dec 2026",
  },
  {
    id: "IND-11",
    name: "Automotive",
    slug: "automotive",
    summary:
      "Stamping plants, paint booths, EV battery assembly, and service bays requiring cut-resistant, respiratory, and insulated PPE.",
    bannerFileName: "industry-automotive-banner.jpg",
    status: "Active",
    mappedCategoryIds: [
      "CAT-02",
      "CAT-03",
      "CAT-04",
      "CAT-06",
      "CAT-07",
      "CAT-12",
    ],
    linkedProducts: 234,
    updatedAt: "03 Dec 2026",
  },
]

export const INITIAL_SPEC_TEMPLATES: SpecTemplate[] = [
  {
    id: "TPL-01",
    name: "Head Protection Standard",
    categoryId: "CAT-01",
    standards: ["ANSI", "EN"],
    standardCodes: ["ANSI Z89.1", "EN 397"],
    updatedAt: "14 Dec 2026",
    fields: [
      { id: "f-hp-1", label: "Shell material", inputType: "Dropdown", options: "ABS, HDPE, Polycarbonate, Fiberglass", required: true, showInComparison: true },
      { id: "f-hp-2", label: "Suspension points", inputType: "Dropdown", options: "4-point, 6-point, 8-point", required: true, showInComparison: true },
      { id: "f-hp-3", label: "Ventilation type", inputType: "Dropdown", options: "Vented, Non-vented", required: true, showInComparison: true },
      { id: "f-hp-4", label: "Electrical rating", inputType: "Dropdown", options: "Class C, Class E, Class G", required: true, showInComparison: true },
      { id: "f-hp-5", label: "Weight", inputType: "Number + Unit", unit: "g", required: true, showInComparison: true },
      { id: "f-hp-6", label: "Head size range", inputType: "Text", required: false, showInComparison: true },
      { id: "f-hp-7", label: "Accessory slot width", inputType: "Number + Unit", unit: "mm", required: false, showInComparison: false },
      { id: "f-hp-8", label: "Chin strap included", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-02",
    name: "Respiratory Protection Standard",
    categoryId: "CAT-03",
    standards: ["NIOSH", "EN"],
    standardCodes: ["NIOSH", "EN 149"],
    updatedAt: "13 Dec 2026",
    fields: [
      { id: "f-rp-1", label: "Respirator type", inputType: "Dropdown", options: "Disposable, Half-mask, Full-face, PAPR", required: true, showInComparison: true },
      { id: "f-rp-2", label: "Filter class", inputType: "Dropdown", options: "N95, P100, FFP2, FFP3, ABEK1", required: true, showInComparison: true },
      { id: "f-rp-3", label: "Assigned protection factor (APF)", inputType: "Number + Unit", unit: "APF", required: true, showInComparison: true },
      { id: "f-rp-4", label: "Facepiece seal material", inputType: "Dropdown", options: "Silicone, Thermoplastic elastomer, EPDM", required: true, showInComparison: true },
      { id: "f-rp-5", label: "Connection type", inputType: "Dropdown", options: "Bayonet, Threaded EN 148-1, Clip-on", required: true, showInComparison: true },
      { id: "f-rp-6", label: "Exhalation valve", inputType: "Toggle", required: false, showInComparison: true },
      { id: "f-rp-7", label: "Available sizes", inputType: "Text", required: true, showInComparison: true },
      { id: "f-rp-8", label: "Weight", inputType: "Number + Unit", unit: "g", required: false, showInComparison: false },
      { id: "f-rp-9", label: "Speaking diaphragm", inputType: "Toggle", required: false, showInComparison: false },
      { id: "f-rp-10", label: "Shelf life", inputType: "Number + Unit", unit: "years", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-03",
    name: "Hand Protection Standard",
    categoryId: "CAT-04",
    standards: ["ANSI", "EN"],
    standardCodes: ["ANSI/ISEA 105", "EN 388"],
    updatedAt: "11 Dec 2026",
    fields: [
      { id: "f-hn-1", label: "Cut resistance level", inputType: "Dropdown", options: "A1, A2, A3, A4, A5, A6, A7, A9", required: true, showInComparison: true },
      { id: "f-hn-2", label: "EN 388 performance code", inputType: "Text", required: true, showInComparison: true },
      { id: "f-hn-3", label: "Liner material", inputType: "Dropdown", options: "HPPE, Nylon, Aramid, Cotton, Nylon/Spandex", required: true, showInComparison: true },
      { id: "f-hn-4", label: "Palm coating", inputType: "Dropdown", options: "Nitrile foam, Polyurethane, Latex, Neoprene, Uncoated", required: true, showInComparison: true },
      { id: "f-hn-5", label: "Gauge", inputType: "Number + Unit", unit: "GG", required: false, showInComparison: true },
      { id: "f-hn-6", label: "Cuff style", inputType: "Dropdown", options: "Knit wrist, Gauntlet, Safety cuff", required: false, showInComparison: false },
      { id: "f-hn-7", label: "Touchscreen compatible", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-04",
    name: "Fall Protection Standard",
    categoryId: "CAT-05",
    standards: ["ANSI", "EN"],
    standardCodes: ["ANSI Z359", "EN 361"],
    updatedAt: "10 Dec 2026",
    fields: [
      { id: "f-fp-1", label: "Maximum user weight", inputType: "Number + Unit", unit: "kg", required: true, showInComparison: true },
      { id: "f-fp-2", label: "D-ring configuration", inputType: "Dropdown", options: "Dorsal only, Dorsal + Sternal, Dorsal + Side, Full 5-point", required: true, showInComparison: true },
      { id: "f-fp-3", label: "Webbing material", inputType: "Dropdown", options: "Polyester, Nomex/Kevlar, Water-repellent polyester", required: true, showInComparison: true },
      { id: "f-fp-4", label: "Buckle style", inputType: "Dropdown", options: "Quick-connect, Tongue buckle, Pass-through", required: true, showInComparison: true },
      { id: "f-fp-5", label: "Hardware material", inputType: "Dropdown", options: "Aluminum, Zinc-plated steel, Stainless steel", required: true, showInComparison: true },
      { id: "f-fp-6", label: "Fall impact indicator", inputType: "Toggle", required: true, showInComparison: true },
      { id: "f-fp-7", label: "Weight", inputType: "Number + Unit", unit: "kg", required: false, showInComparison: true },
      { id: "f-fp-8", label: "Lanyard keepers", inputType: "Toggle", required: false, showInComparison: false },
      { id: "f-fp-9", label: "Service life", inputType: "Number + Unit", unit: "years", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-05",
    name: "Eye & Face Protection Standard",
    categoryId: "CAT-02",
    standards: ["ANSI", "EN", "CSA"],
    standardCodes: ["ANSI Z87.1", "EN 166"],
    updatedAt: "09 Dec 2026",
    fields: [
      { id: "f-ef-1", label: "Lens material", inputType: "Dropdown", options: "Polycarbonate, Acetate, Trivex", required: true, showInComparison: true },
      { id: "f-ef-2", label: "Lens tint", inputType: "Dropdown", options: "Clear, Grey, Amber, Indoor/Outdoor, IR Shade 5", required: true, showInComparison: true },
      { id: "f-ef-3", label: "Anti-fog coating", inputType: "Toggle", required: true, showInComparison: true },
      { id: "f-ef-4", label: "Anti-scratch coating", inputType: "Toggle", required: true, showInComparison: true },
      { id: "f-ef-5", label: "UV protection", inputType: "Number + Unit", unit: "%", required: false, showInComparison: true },
      { id: "f-ef-6", label: "Frame style", inputType: "Dropdown", options: "Frameless, Half-frame, Full-frame, Over-the-glass", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-06",
    name: "Hearing Protection Standard",
    categoryId: "CAT-06",
    standards: ["ANSI", "EN"],
    standardCodes: ["ANSI S3.19", "EN 352"],
    updatedAt: "08 Dec 2026",
    fields: [
      { id: "f-hr-1", label: "Noise reduction rating (NRR)", inputType: "Number + Unit", unit: "dB", required: true, showInComparison: true },
      { id: "f-hr-2", label: "Single number rating (SNR)", inputType: "Number + Unit", unit: "dB", required: true, showInComparison: true },
      { id: "f-hr-3", label: "Mounting style", inputType: "Dropdown", options: "Headband, Helmet-mounted, Neckband, Corded earplug", required: true, showInComparison: true },
      { id: "f-hr-4", label: "Dielectric construction", inputType: "Toggle", required: false, showInComparison: true },
      { id: "f-hr-5", label: "Active electronics / Bluetooth", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-07",
    name: "Foot Protection Standard",
    categoryId: "CAT-07",
    standards: ["ANSI", "EN", "ISO"],
    standardCodes: ["ASTM F2413", "EN ISO 20345"],
    updatedAt: "06 Dec 2026",
    fields: [
      { id: "f-ft-1", label: "Toe cap material", inputType: "Dropdown", options: "Composite, Steel, Aluminum", required: true, showInComparison: true },
      { id: "f-ft-2", label: "Safety rating", inputType: "Dropdown", options: "S1P, S3, S3S, S5", required: true, showInComparison: true },
      { id: "f-ft-3", label: "Slip resistance", inputType: "Dropdown", options: "SRA, SRB, SRC", required: true, showInComparison: true },
      { id: "f-ft-4", label: "Puncture-resistant midsole", inputType: "Toggle", required: false, showInComparison: true },
      { id: "f-ft-5", label: "Waterproof membrane", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-08",
    name: "Safety Clothing Standard",
    categoryId: "CAT-08",
    standards: ["ANSI", "EN", "ISO"],
    standardCodes: ["ANSI/ISEA 107", "EN ISO 20471"],
    updatedAt: "05 Dec 2026",
    fields: [
      { id: "f-sc-1", label: "Visibility class", inputType: "Dropdown", options: "Class 1, Class 2, Class 3", required: true, showInComparison: true },
      { id: "f-sc-2", label: "Fabric weight", inputType: "Number + Unit", unit: "gsm", required: true, showInComparison: true },
      { id: "f-sc-3", label: "Flame resistant (FR)", inputType: "Toggle", required: true, showInComparison: true },
      { id: "f-sc-4", label: "Arc thermal rating (ATPV)", inputType: "Number + Unit", unit: "cal/cm²", required: false, showInComparison: true },
      { id: "f-sc-5", label: "Wash cycles rated", inputType: "Number + Unit", unit: "cycles", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-09",
    name: "Fire Safety Standard",
    categoryId: "CAT-09",
    standards: ["EN", "OSHA", "ISO"],
    standardCodes: ["NFPA 10", "EN 3"],
    updatedAt: "04 Dec 2026",
    fields: [
      { id: "f-fs-1", label: "Fire class rating", inputType: "Text", required: true, showInComparison: true },
      { id: "f-fs-2", label: "Agent capacity", inputType: "Number + Unit", unit: "kg", required: true, showInComparison: true },
      { id: "f-fs-3", label: "Operating temperature range", inputType: "Text", required: false, showInComparison: true },
      { id: "f-fs-4", label: "Rechargeable unit", inputType: "Toggle", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-10",
    name: "Emergency Equipment Standard",
    categoryId: "CAT-10",
    standards: ["ANSI", "EN", "OSHA"],
    standardCodes: ["ANSI Z358.1", "EN 15154"],
    updatedAt: "03 Dec 2026",
    fields: [
      { id: "f-em-1", label: "Flow rate", inputType: "Number + Unit", unit: "L/min", required: true, showInComparison: true },
      { id: "f-em-2", label: "Mounting configuration", inputType: "Dropdown", options: "Wall-mounted, Pedestal, Portable, Plumbed", required: true, showInComparison: true },
      { id: "f-em-3", label: "Minimum flush duration", inputType: "Number + Unit", unit: "min", required: true, showInComparison: true },
      { id: "f-em-4", label: "Freeze-protected", inputType: "Toggle", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-11",
    name: "Safety Accessories Standard",
    categoryId: "CAT-11",
    standards: ["ISO"],
    standardCodes: ["ISO 9001"],
    updatedAt: "02 Dec 2026",
    fields: [
      { id: "f-sa-1", label: "Compatible product series", inputType: "Text", required: true, showInComparison: true },
      { id: "f-sa-2", label: "Primary material", inputType: "Text", required: true, showInComparison: true },
      { id: "f-sa-3", label: "Pack quantity", inputType: "Number + Unit", unit: "pcs", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-12",
    name: "Tools & Maintenance Standard",
    categoryId: "CAT-12",
    standards: ["EN", "OSHA", "ISO"],
    standardCodes: ["IEC 60900", "ANSI/ISEA 121"],
    updatedAt: "01 Dec 2026",
    fields: [
      { id: "f-tm-1", label: "Voltage insulation rating", inputType: "Number + Unit", unit: "V", required: true, showInComparison: true },
      { id: "f-tm-2", label: "Tether load capacity", inputType: "Number + Unit", unit: "kg", required: false, showInComparison: true },
      { id: "f-tm-3", label: "Non-sparking alloy", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-13",
    name: "Workplace Safety Standard",
    categoryId: "CAT-13",
    standards: ["OSHA", "ANSI", "ISO"],
    standardCodes: ["OSHA 1910.147", "ISO 7010"],
    updatedAt: "29 Nov 2026",
    fields: [
      { id: "f-ws-1", label: "Application environment", inputType: "Dropdown", options: "Indoor, Outdoor, Washdown, High-voltage", required: true, showInComparison: true },
      { id: "f-ws-2", label: "Material construction", inputType: "Text", required: true, showInComparison: true },
      { id: "f-ws-3", label: "Padlock shackle diameter", inputType: "Number + Unit", unit: "mm", required: false, showInComparison: false },
    ],
  },
  {
    id: "TPL-14",
    name: "Facility Safety Standard",
    categoryId: "CAT-14",
    standards: ["OSHA", "ISO"],
    standardCodes: ["OSHA 1910.106", "EN 14470"],
    updatedAt: "27 Nov 2026",
    fields: [
      { id: "f-fc-1", label: "Dimensions (W × D × H)", inputType: "Text", required: true, showInComparison: true },
      { id: "f-fc-2", label: "Load / impact rating", inputType: "Number + Unit", unit: "kJ", required: false, showInComparison: true },
      { id: "f-fc-3", label: "Outdoor UV stabilized", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-15",
    name: "First Aid & Medical Standard",
    categoryId: "CAT-15",
    standards: ["ANSI", "OSHA"],
    standardCodes: ["ANSI/ISEA Z308.1"],
    updatedAt: "25 Nov 2026",
    fields: [
      { id: "f-fa-1", label: "ANSI kit class", inputType: "Dropdown", options: "Class A, Class B", required: true, showInComparison: true },
      { id: "f-fa-2", label: "Person capacity", inputType: "Number + Unit", unit: "people", required: true, showInComparison: true },
      { id: "f-fa-3", label: "Case type", inputType: "Dropdown", options: "Type I, Type II, Type III, Type IV", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-16",
    name: "Spill Control Standard",
    categoryId: "CAT-16",
    standards: ["OSHA", "ISO"],
    standardCodes: ["EPA 40 CFR 264", "ISO 14001"],
    updatedAt: "22 Nov 2026",
    fields: [
      { id: "f-sp-1", label: "Absorption capacity", inputType: "Number + Unit", unit: "L", required: true, showInComparison: true },
      { id: "f-sp-2", label: "Fluid compatibility", inputType: "Dropdown", options: "Universal, Oil-only, Hazmat / Chemical", required: true, showInComparison: true },
      { id: "f-sp-3", label: "Wheeled container", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
  {
    id: "TPL-17",
    name: "Industrial Hygiene Standard",
    categoryId: "CAT-17",
    standards: ["CSA", "EN", "ISO"],
    standardCodes: ["ATEX Zone 0", "CSA Class I Div 1"],
    updatedAt: "18 Nov 2026",
    fields: [
      { id: "f-ih-1", label: "Detected gases", inputType: "Text", required: true, showInComparison: true },
      { id: "f-ih-2", label: "Battery runtime", inputType: "Number + Unit", unit: "hrs", required: true, showInComparison: true },
      { id: "f-ih-3", label: "Ingress protection", inputType: "Dropdown", options: "IP65, IP66, IP67, IP68", required: true, showInComparison: true },
      { id: "f-ih-4", label: "Intrinsic safety certified", inputType: "Toggle", required: true, showInComparison: true },
    ],
  },
  {
    id: "TPL-18",
    name: "General PPE Standard",
    categoryId: "CAT-18",
    standards: ["ISO"],
    standardCodes: ["ISO 9001"],
    updatedAt: "15 Nov 2026",
    fields: [
      { id: "f-gp-1", label: "Primary material", inputType: "Text", required: true, showInComparison: true },
      { id: "f-gp-2", label: "Operating temperature", inputType: "Text", required: false, showInComparison: true },
      { id: "f-gp-3", label: "Reusable", inputType: "Toggle", required: false, showInComparison: true },
    ],
  },
]

export const NEW_CATEGORY_FIELDS: FieldConfig[] = [
  {
    name: "name",
    label: "Category name",
    type: "text",
    placeholder: "e.g., Thermal Protection",
    required: true,
  },
  {
    name: "description",
    label: "Short description",
    type: "textarea",
    placeholder: "Summarize the PPE types grouped under this category...",
    required: true,
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "Active", value: "Active" },
      { label: "Draft", value: "Draft" },
    ],
  },
  {
    name: "featured",
    label: "Featured on homepage",
    type: "switch",
    description: "Pin this category in the Popular Categories showcase.",
  },
]

export const NEW_INDUSTRY_FIELDS: FieldConfig[] = [
  {
    name: "name",
    label: "Industry name",
    type: "text",
    placeholder: "e.g., Aerospace & Defense",
    required: true,
  },
  {
    name: "summary",
    label: "Short summary",
    type: "textarea",
    placeholder: "Describe key workplace hazards and safety requirements...",
    required: true,
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "Active", value: "Active" },
      { label: "Draft", value: "Draft" },
    ],
  },
]
