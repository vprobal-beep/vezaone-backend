import type { FieldConfig } from "@/src/wireframe"

export type TechnicalDocType =
  | "Datasheet"
  | "User Manual"
  | "Certification"
  | "Care & Maintenance Guide"

export type TechnicalDocStatus = "Published" | "Needs review" | "Rejected"

export interface TechnicalDocumentRecord extends Record<string, unknown> {
  id: string
  title: string
  docType: TechnicalDocType
  productId: string
  productName: string
  manufacturer: string
  fileName: string
  fileSize: string
  version: string
  language: string
  isPrimaryDatasheet: boolean
  status: TechnicalDocStatus
  notes: string
  reviewNote?: string
  updatedAt: string
}

export type TrainingLinkStatus = "Active" | "Hidden"

export interface TrainingLinkRecord extends Record<string, unknown> {
  id: string
  title: string
  summary: string
  externalUrl: string
  durationLabel?: string
  thumbnailUrl?: string
  thumbnailFileName?: string
  thumbnailSource?: "og" | "upload" | "url" | "fallback"
  status: TrainingLinkStatus
  pinToHomepage: boolean
  homepageOrder?: number
  linkedCategoryNames: string[]
  updatedAt: string
}

export const TECHNICAL_DOC_TYPES: TechnicalDocType[] = [
  "Datasheet",
  "User Manual",
  "Certification",
  "Care & Maintenance Guide",
]

function buildTrainingThumbSvg({
  badge,
  title,
  accent,
  bgStart,
  bgEnd,
}: {
  badge: string
  title: string
  accent: string
  bgStart: string
  bgEnd: string
}): string {
  const safeBadge = badge.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  const safeTitle = title.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgStart}"/>
      <stop offset="100%" stop-color="${bgEnd}"/>
    </linearGradient>
  </defs>
  <rect width="320" height="200" fill="url(#g)"/>
  <circle cx="276" cy="36" r="64" fill="${accent}" fill-opacity="0.16"/>
  <circle cx="292" cy="172" r="48" fill="#ffffff" fill-opacity="0.08"/>
  <rect x="20" y="20" width="5" height="24" rx="2.5" fill="${accent}"/>
  <text x="34" y="37" fill="#dbeafe" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" letter-spacing="0.06em">${safeBadge.toUpperCase()}</text>
  <text x="20" y="132" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700">${safeTitle}</text>
  <rect x="20" y="150" width="112" height="4" rx="2" fill="${accent}"/>
  <text x="20" y="176" fill="#bfdbfe" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500">Build Skills. Work Safer.</text>
</svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

export interface FetchedOpenGraphPreview {
  title: string
  summary: string
  durationLabel: string
  thumbnailUrl: string
  suggestedCategories: string[]
}

const OG_PRESETS: Array<{
  keywords: string[]
  preview: FetchedOpenGraphPreview
}> = [
  {
    keywords: ["ppe", "essential", "basic", "intro", "selection"],
    preview: {
      title: "PPE Essentials",
      summary:
        "Core selection, fit verification, and daily inspection fundamentals across head, eye, hand, and respiratory PPE.",
      durationLabel: "45 min · Foundational",
      thumbnailUrl: buildTrainingThumbSvg({
        badge: "VezaOne Training",
        title: "PPE Essentials",
        accent: "#facc15",
        bgStart: "#0f2d6b",
        bgEnd: "#1d4ed8",
      }),
      suggestedCategories: ["Head Protection", "Eye & Face Protection"],
    },
  },
  {
    keywords: ["height", "fall", "harness", "anchor", "climb"],
    preview: {
      title: "Working at Height",
      summary:
        "Fall arrest geometry, full-body harness fitting, anchor ratings, and EN 12492 chinstrap helmet protocols.",
      durationLabel: "60 min · Intermediate",
      thumbnailUrl: buildTrainingThumbSvg({
        badge: "Fall Arrest",
        title: "Working at Height",
        accent: "#fbbf24",
        bgStart: "#1e3a5f",
        bgEnd: "#0e7490",
      }),
      suggestedCategories: ["Fall Protection", "Head Protection"],
    },
  },
  {
    keywords: ["electric", "arc", "dielectric", "voltage", "loto"],
    preview: {
      title: "Electrical Safety",
      summary:
        "Arc-flash boundary awareness, Class E dielectric head protection, voltage-rated gloves, and LOTO verification.",
      durationLabel: "55 min · Advanced",
      thumbnailUrl: buildTrainingThumbSvg({
        badge: "Arc & Shock",
        title: "Electrical Safety",
        accent: "#fde047",
        bgStart: "#172554",
        bgEnd: "#1e40af",
      }),
      suggestedCategories: ["Head Protection"],
    },
  },
  {
    keywords: ["fire", "thermal", "gas", "egress", "flame"],
    preview: {
      title: "Fire Safety & Gas Monitoring",
      summary:
        "Thermal hazard identification, flame-resistant gear selection, multi-gas detector response, and emergency egress.",
      durationLabel: "50 min · Intermediate",
      thumbnailUrl: buildTrainingThumbSvg({
        badge: "Thermal & Gas",
        title: "Fire Safety",
        accent: "#fb923c",
        bgStart: "#3b1728",
        bgEnd: "#9a3412",
      }),
      suggestedCategories: ["Gas Detection", "Respiratory Protection"],
    },
  },
  {
    keywords: ["respirat", "mask", "cartridge", "fit", "niosh", "confined"],
    preview: {
      title: "Respiratory Fit & Cartridge Selection",
      summary:
        "Qualitative and quantitative fit testing, NIOSH filter pairing, and half-mask decontamination procedures.",
      durationLabel: "40 min · Foundational",
      thumbnailUrl: buildTrainingThumbSvg({
        badge: "Respiratory",
        title: "Respiratory Fit",
        accent: "#38bdf8",
        bgStart: "#0f2942",
        bgEnd: "#0369a1",
      }),
      suggestedCategories: ["Respiratory Protection"],
    },
  },
  {
    keywords: ["glove", "hand", "cut", "abrasion", "chemical"],
    preview: {
      title: "Hand Protection & Cut Resistance",
      summary:
        "Understanding ANSI/ISEA 105 and EN 388 ratings to match glove coatings to mechanical and chemical hazards.",
      durationLabel: "35 min · Foundational",
      thumbnailUrl: buildTrainingThumbSvg({
        badge: "Hand Safety",
        title: "Cut Resistance",
        accent: "#34d399",
        bgStart: "#0c332d",
        bgEnd: "#047857",
      }),
      suggestedCategories: ["Hand Protection"],
    },
  },
]

export function simulateFetchOpenGraphMetadata(
  rawUrl: string
): FetchedOpenGraphPreview {
  const normalized = rawUrl.trim().toLowerCase()
  const matched = OG_PRESETS.find((preset) =>
    preset.keywords.some((kw) => normalized.includes(kw))
  )
  if (matched) {
    return matched.preview
  }

  let derivedTitle = "Workplace Safety Training"
  let hostname = "training.vezaone.com"
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`
    const parsed = new URL(withProtocol)
    hostname = parsed.hostname.replace(/^www\./, "")
    const slug = parsed.pathname
      .split("/")
      .filter(Boolean)
      .pop()
    if (slug) {
      derivedTitle = slug
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .slice(0, 48)
    }
  } catch {
    // Fallback title
  }

  return {
    title: derivedTitle,
    summary: `External safety training card hosted on ${hostname} covering hazard identification, PPE selection, and inspection practices.`,
    durationLabel: "40 min",
    thumbnailUrl: buildTrainingThumbSvg({
      badge: hostname,
      title: derivedTitle.slice(0, 22),
      accent: "#60a5fa",
      bgStart: "#0f172a",
      bgEnd: "#1e3a8a",
    }),
    suggestedCategories: [],
  }
}

export function formatDisplayUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return "—"
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    const parsed = new URL(withProtocol)
    const host = parsed.hostname.replace(/^www\./, "")
    const path = parsed.pathname === "/" ? "" : parsed.pathname
    return `${host}${path}`
  } catch {
    return trimmed.replace(/^https?:\/\//i, "")
  }
}

export function normalizeExternalUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ""
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export const INITIAL_TECHNICAL_DOCUMENTS: TechnicalDocumentRecord[] = [
  {
    id: "DOC-401",
    title: "3M SecureFit X5000 Technical Datasheet",
    docType: "Datasheet",
    productId: "PRD-001",
    productName: "SecureFit X5000 Safety Helmet",
    manufacturer: "3M",
    fileName: "3m-securefit-x5000-datasheet-rev4.pdf",
    fileSize: "1.8 MB",
    version: "Rev 4.2",
    language: "English",
    isPrimaryDatasheet: true,
    status: "Published",
    notes: "Primary technical datasheet linked on product detail page and PDF export.",
    updatedAt: "Today, 09:40",
  },
  {
    id: "DOC-402",
    title: "3M SecureFit X5000 ANSI Z89.1 Certificate of Compliance",
    docType: "Certification",
    productId: "PRD-001",
    productName: "SecureFit X5000 Safety Helmet",
    manufacturer: "3M",
    fileName: "3m-x5000-ansi-z89-1-cert-2026.pdf",
    fileSize: "640 KB",
    version: "Rev C",
    language: "English",
    isPrimaryDatasheet: false,
    status: "Needs review",
    notes: "Uploaded by 3M OEM steward; awaiting expiration date verification.",
    updatedAt: "45m ago",
  },
  {
    id: "DOC-403",
    title: "Honeywell Miller H500 Inspection & Care Guide",
    docType: "Care & Maintenance Guide",
    productId: "PRD-002",
    productName: "Miller H500 Full-Body Harness",
    manufacturer: "Honeywell",
    fileName: "miller-h500-inspection-care-guide.pdf",
    fileSize: "2.4 MB",
    version: "v2.1",
    language: "English / Spanish",
    isPrimaryDatasheet: false,
    status: "Published",
    notes: "Covers pre-use webbing inspection, fall indicator checks, and cleaning limits.",
    updatedAt: "Yesterday",
  },
  {
    id: "DOC-404",
    title: "MSA V-Gard 500 User Instructions & Suspension Fit",
    docType: "User Manual",
    productId: "PRD-003",
    productName: "V-Gard 500 Slotted Cap",
    manufacturer: "MSA",
    fileName: "msa-vgard-500-user-manual.pdf",
    fileSize: "3.1 MB",
    version: "v5.0",
    language: "Multi-language",
    isPrimaryDatasheet: false,
    status: "Published",
    notes: "Includes Fas-Trac III ratchet assembly and dielectric warning statements.",
    updatedAt: "2 days ago",
  },
  {
    id: "DOC-405",
    title: "uvex pheos cx2 Spec Sheet & Lens Coating Matrix",
    docType: "Datasheet",
    productId: "PRD-004",
    productName: "pheos cx2 Safety Spectacles",
    manufacturer: "uvex",
    fileName: "uvex-pheos-cx2-datasheet.pdf",
    fileSize: "1.2 MB",
    version: "v3.4",
    language: "English",
    isPrimaryDatasheet: true,
    status: "Published",
    notes: "Verified EN 166 / ANSI Z87.1 optical class 1 performance summary.",
    updatedAt: "3 days ago",
  },
  {
    id: "DOC-406",
    title: "Ansell HyFlex 11-840 Abrasion & Cut Test Certificate",
    docType: "Certification",
    productId: "PRD-005",
    productName: "HyFlex 11-840 Industrial Glove",
    manufacturer: "Ansell",
    fileName: "ansell-hyflex-11-840-en388-cert.pdf",
    fileSize: "890 KB",
    version: "2026 Ed.",
    language: "English",
    isPrimaryDatasheet: false,
    status: "Published",
    notes: "EN 388:2016 4131A and ANSI/ISEA 105 test lab certificate.",
    updatedAt: "4 days ago",
  },
  {
    id: "DOC-407",
    title: "3M Rugged Comfort 6500 Half-Mask User Manual",
    docType: "User Manual",
    productId: "PRD-006",
    productName: "Rugged Comfort 6500 Half-Mask",
    manufacturer: "3M",
    fileName: "3m-6500-quick-latch-manual.pdf",
    fileSize: "4.0 MB",
    version: "v6.1",
    language: "English",
    isPrimaryDatasheet: false,
    status: "Published",
    notes: "Includes cartridge pairing chart and qualitative fit test instructions.",
    updatedAt: "5 days ago",
  },
  {
    id: "DOC-409",
    title: "Scott Safety Promask Single Filter Care & Decontamination",
    docType: "Care & Maintenance Guide",
    productId: "PRD-008",
    productName: "Promask Single Filter Full Face",
    manufacturer: "Scott Safety",
    fileName: "scott-promask-decon-guide.pdf",
    fileSize: "1.5 MB",
    version: "v1.9",
    language: "English",
    isPrimaryDatasheet: false,
    status: "Published",
    notes: "Approved sanitizing agents and diaphragm inspection cadence.",
    updatedAt: "1 week ago",
  },
]

export const INITIAL_TRAINING_LINKS: TrainingLinkRecord[] = [
  {
    id: "TRN-01",
    title: "PPE Essentials",
    summary:
      "Core selection, fit verification, and inspection fundamentals across head, eye, hand, hearing, and respiratory PPE.",
    externalUrl: "https://training.vezaone.com/courses/ppe-essentials",
    durationLabel: "45 min",
    thumbnailUrl: buildTrainingThumbSvg({
      badge: "VezaOne Training",
      title: "PPE Essentials",
      accent: "#facc15",
      bgStart: "#0f2d6b",
      bgEnd: "#1d4ed8",
    }),
    thumbnailSource: "og",
    status: "Active",
    pinToHomepage: true,
    homepageOrder: 1,
    linkedCategoryNames: ["Head Protection"],
    updatedAt: "2 days ago",
  },
  {
    id: "TRN-02",
    title: "Working at Height",
    summary:
      "Fall arrest system geometry, harness fitting, anchor point selection, and dropped-object head protection protocols.",
    externalUrl: "https://training.vezaone.com/courses/working-at-height",
    durationLabel: "60 min",
    thumbnailUrl: buildTrainingThumbSvg({
      badge: "Fall Arrest",
      title: "Working at Height",
      accent: "#fbbf24",
      bgStart: "#1e3a5f",
      bgEnd: "#0e7490",
    }),
    thumbnailSource: "og",
    status: "Active",
    pinToHomepage: true,
    homepageOrder: 2,
    linkedCategoryNames: ["Fall Protection"],
    updatedAt: "4 days ago",
  },
  {
    id: "TRN-03",
    title: "Electrical Safety",
    summary:
      "Arc-flash boundary awareness, Class E dielectric head protection, insulated gloves, and lockout/tagout verification.",
    externalUrl: "https://training.vezaone.com/courses/electrical-safety",
    durationLabel: "55 min",
    thumbnailUrl: buildTrainingThumbSvg({
      badge: "Arc & Shock",
      title: "Electrical Safety",
      accent: "#fde047",
      bgStart: "#172554",
      bgEnd: "#1e40af",
    }),
    thumbnailSource: "og",
    status: "Active",
    pinToHomepage: true,
    homepageOrder: 3,
    linkedCategoryNames: [],
    updatedAt: "1 week ago",
  },
  {
    id: "TRN-04",
    title: "Fire Safety",
    summary:
      "Thermal hazard identification, flame-resistant gear selection, atmospheric gas monitoring, and emergency egress procedures.",
    externalUrl: "https://training.vezaone.com/courses/fire-safety",
    durationLabel: "50 min",
    thumbnailUrl: buildTrainingThumbSvg({
      badge: "Thermal & Gas",
      title: "Fire Safety",
      accent: "#fb923c",
      bgStart: "#3b1728",
      bgEnd: "#9a3412",
    }),
    thumbnailSource: "og",
    status: "Active",
    pinToHomepage: true,
    homepageOrder: 4,
    linkedCategoryNames: ["Gas Detection"],
    updatedAt: "2 weeks ago",
  },
  {
    id: "TRN-05",
    title: "Respiratory Fit & Cartridge Selection",
    summary:
      "Qualitative and quantitative fit testing, NIOSH filter pairing, and half-mask decontamination schedules.",
    externalUrl: "https://training.vezaone.com/courses/respiratory-fit-testing",
    durationLabel: "40 min",
    thumbnailSource: "fallback",
    status: "Hidden",
    pinToHomepage: false,
    linkedCategoryNames: ["Respiratory Protection"],
    updatedAt: "3 weeks ago",
  },
]

export function incrementDocumentVersion(current: string): string {
  const trimmed = current.trim()
  if (!trimmed || trimmed.toLowerCase() === "pending") {
    return "v1.0"
  }

  const vMajorZero = trimmed.match(/^v(\d+)\.0$/i)
  if (vMajorZero) {
    return `v${Number(vMajorZero[1]) + 1}.0`
  }

  const vSem = trimmed.match(/^v(\d+)\.(\d+)$/i)
  if (vSem) {
    return `v${vSem[1]}.${Number(vSem[2]) + 1}`
  }

  const revNum = trimmed.match(/^rev\s+(\d+)\.(\d+)$/i)
  if (revNum) {
    return `Rev ${revNum[1]}.${Number(revNum[2]) + 1}`
  }

  const revLetter = trimmed.match(/^rev\s+([A-Y])$/i)
  if (revLetter) {
    const nextChar = String.fromCharCode(revLetter[1].toUpperCase().charCodeAt(0) + 1)
    return `Rev ${nextChar}`
  }

  const yearEd = trimmed.match(/^(\d{4})\s+ed\.?$/i)
  if (yearEd) {
    return `${yearEd[1]} Ed. (Rev 2)`
  }

  return "v2.0"
}

export const NEW_DOCUMENT_FIELDS: FieldConfig[] = [
  {
    name: "title",
    label: "Document title",
    type: "text",
    placeholder: "e.g., 3M SecureFit X5000 Technical Datasheet",
    required: true,
  },
  {
    name: "docType",
    label: "Document type",
    type: "select",
    options: TECHNICAL_DOC_TYPES.map((t) => ({ label: t, value: t })),
    required: true,
  },
]
