import type { FieldConfig } from "@/src/wireframe"
import {
  CERTIFICATION_STANDARDS,
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  type CertificationStandard,
  type ProductTypeItem,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"

export {
  CERTIFICATION_STANDARDS,
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  type CertificationStandard,
  type ProductTypeItem,
  type SpecTemplate,
}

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
  specTemplateId?: string
  productTypes?: ProductTypeItem[]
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
  /** @deprecated Legacy reference only — specification templates are assigned at the subcategory or product-type level. */
  specTemplateId?: string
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
    updatedAt: "14 Dec 2026",
    subcategories: [
      {
        id: "sub-1-1",
        name: "Safety Helmets",
        slug: "safety-helmets",
        productCount: 92,
        specTemplateId: "TPL-HELMET",
        productTypes: [
          { id: "pt-helmet-std", name: "Standard Helmet", slug: "standard-helmet" },
          { id: "pt-helmet-vented", name: "Vented Helmet", slug: "vented-helmet" },
          { id: "pt-helmet-fullbrim", name: "Full Brim Helmet", slug: "full-brim-helmet" },
        ],
      },
      {
        id: "sub-1-2",
        name: "Bump Caps",
        slug: "bump-caps",
        productCount: 31,
        specTemplateId: "TPL-BUMPCAP-DRAFT",
      },
      {
        id: "sub-1-3",
        name: "Face Shields",
        slug: "face-shields",
        productCount: 38,
        specTemplateId: "TPL-EYE",
      },
      {
        id: "sub-1-4",
        name: "Helmet Lights",
        slug: "helmet-lights",
        productCount: 23,
        // Intentionally unassigned to demonstrate unconfigured subcategory
      },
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
    updatedAt: "12 Dec 2026",
    subcategories: [
      {
        id: "sub-2-1",
        name: "Safety Glasses",
        slug: "safety-glasses",
        productCount: 84,
        specTemplateId: "TPL-EYE",
      },
      {
        id: "sub-2-2",
        name: "Goggles",
        slug: "goggles",
        productCount: 46,
        specTemplateId: "TPL-EYE",
      },
      {
        id: "sub-2-3",
        name: "Welding Helmets",
        slug: "welding-helmets",
        productCount: 32,
      },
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
    updatedAt: "11 Dec 2026",
    subcategories: [
      {
        id: "sub-3-1",
        name: "Half-Mask Respirators",
        slug: "half-mask-respirators",
        productCount: 54,
        specTemplateId: "TPL-RESP",
      },
      {
        id: "sub-3-2",
        name: "Full-Face Respirators",
        slug: "full-face-respirators",
        productCount: 36,
        specTemplateId: "TPL-RESP",
      },
      {
        id: "sub-3-3",
        name: "Disposable Masks",
        slug: "disposable-masks",
        productCount: 68,
        specTemplateId: "TPL-RESP",
      },
      {
        id: "sub-3-4",
        name: "Filters & Cartridges",
        slug: "filters-and-cartridges",
        productCount: 60,
      },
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
    updatedAt: "10 Dec 2026",
    subcategories: [
      {
        id: "sub-4-1",
        name: "Cut-Resistant Gloves",
        slug: "cut-resistant-gloves",
        productCount: 112,
        specTemplateId: "TPL-GLOVE",
      },
      {
        id: "sub-4-2",
        name: "Chemical Gloves",
        slug: "chemical-gloves",
        productCount: 79,
        specTemplateId: "TPL-GLOVE",
      },
      {
        id: "sub-4-3",
        name: "Insulated Gloves",
        slug: "insulated-gloves",
        productCount: 54,
        specTemplateId: "TPL-GLOVE",
      },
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
    updatedAt: "09 Dec 2026",
    subcategories: [
      {
        id: "sub-5-1",
        name: "Full-Body Harnesses",
        slug: "full-body-harnesses",
        productCount: 58,
        specTemplateId: "TPL-HARNESS",
      },
      {
        id: "sub-5-2",
        name: "Lanyards",
        slug: "lanyards",
        productCount: 44,
        specTemplateId: "TPL-LANYARD",
        productTypes: [
          { id: "pt-lanyard-shock", name: "Energy-Absorbing Lanyard", slug: "energy-absorbing-lanyard" },
          { id: "pt-lanyard-pos", name: "Work Positioning Lanyard", slug: "work-positioning-lanyard" },
        ],
      },
      {
        id: "sub-5-3",
        name: "Self-Retracting Lifelines",
        slug: "self-retracting-lifelines",
        productCount: 36,
      },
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
    updatedAt: "08 Dec 2026",
    subcategories: [
      {
        id: "sub-6-1",
        name: "Earplugs",
        slug: "earplugs",
        productCount: 42,
        specTemplateId: "TPL-HEARING",
      },
      {
        id: "sub-6-2",
        name: "Earmuffs",
        slug: "earmuffs",
        productCount: 35,
        specTemplateId: "TPL-HEARING",
      },
      {
        id: "sub-6-3",
        name: "Communication Headsets",
        slug: "communication-headsets",
        productCount: 19,
      },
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
    updatedAt: "06 Dec 2026",
    subcategories: [
      {
        id: "sub-7-1",
        name: "Safety Boots",
        slug: "safety-boots",
        productCount: 52,
        specTemplateId: "TPL-FOOT",
      },
      {
        id: "sub-7-2",
        name: "ESD Footwear",
        slug: "esd-footwear",
        productCount: 28,
        specTemplateId: "TPL-FOOT",
      },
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
    updatedAt: "05 Dec 2026",
    subcategories: [
      {
        id: "sub-8-1",
        name: "High-Visibility Vests",
        slug: "high-visibility-vests",
        productCount: 64,
        specTemplateId: "TPL-CLOTHING",
      },
      {
        id: "sub-8-2",
        name: "Flame-Resistant Coveralls",
        slug: "flame-resistant-coveralls",
        productCount: 48,
        specTemplateId: "TPL-CLOTHING",
      },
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
    updatedAt: "13 Dec 2026",
    subcategories: [
      {
        id: "sub-9-1",
        name: "Fire Extinguishers",
        slug: "fire-extinguishers",
        productCount: 31,
        specTemplateId: "TPL-EXTINGUISHER",
        productTypes: [
          { id: "pt-ext-portable", name: "Portable Extinguisher", slug: "portable-extinguisher" },
          { id: "pt-ext-wheeled", name: "Wheeled Extinguisher", slug: "wheeled-extinguisher" },
        ],
      },
      {
        id: "sub-9-2",
        name: "Fire Blankets",
        slug: "fire-blankets",
        productCount: 18,
        specTemplateId: "TPL-BLANKET",
      },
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
      "Portable multi-gas detectors, personal dosimeters, calibration gases, and air quality monitoring instruments.",
    status: "Active",
    featured: false,
    linkedProducts: 44,
    updatedAt: "14 Dec 2026",
    subcategories: [
      {
        id: "sub-17-1",
        name: "Multi-Gas Detectors",
        slug: "multi-gas-detectors",
        productCount: 21,
        specTemplateId: "TPL-MULTIGAS",
      },
      {
        id: "sub-17-2",
        name: "Noise Dosimeters",
        slug: "noise-dosimeters",
        productCount: 11,
      },
      {
        id: "sub-17-3",
        name: "Calibration Gases",
        slug: "calibration-gases",
        productCount: 7,
        specTemplateId: "TPL-CALGAS",
      },
      {
        id: "sub-17-4",
        name: "Air Sampling Pumps",
        slug: "air-sampling-pumps",
        productCount: 5,
      },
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
    placeholder: "Select status...",
    required: true,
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
    placeholder: "Select status...",
    required: true,
    options: [
      { label: "Active", value: "Active" },
      { label: "Draft", value: "Draft" },
    ],
  },
]
