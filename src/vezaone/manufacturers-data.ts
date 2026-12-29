import type { FieldConfig } from "@/src/wireframe"
import type { StewardshipType } from "@/src/vezaone/catalog-data"

export type ManufacturerStatus = "Active" | "Draft"
export type ClaimStatus = "Pending" | "Approved" | "Rejected"

export interface AssignedOemUser {
  id: string
  name: string
  email: string
  role: string
}

export interface ManufacturerRecord extends Record<string, unknown> {
  id: string
  name: string
  monogram: string
  website: string
  headquarters: string
  bio: string
  logoFileName: string
  logoPreviewUrl?: string
  coverBannerFileName?: string
  coverBannerUrl?: string
  totalProducts: number
  stewardship: StewardshipType
  status: ManufacturerStatus
  featuredOnHomepage?: boolean
  assignedUsers: AssignedOemUser[]
  updatedAt: string
}

export interface BrandClaimRecord extends Record<string, unknown> {
  id: string
  manufacturerId?: string
  brandName: string
  requesterName: string
  corporateEmail: string
  domainMatch: boolean
  proofFileName: string
  proofSummary: string
  affectedSkus: number
  submittedAt: string
  status: ClaimStatus
  rejectionReason?: string
}

export interface BrandGuidelineRecord extends Record<string, unknown> {
  id: string
  title: string
  scope: "Brand assets" | "Technical datasheets" | "Compliance proof" | "Catalog naming"
  version: string
  status: "Published" | "Draft"
  summary: string
  rules: string[]
  updatedAt: string
}

export const BRAND_LOGO_ASSETS: Record<string, string> = {
  "3m": "/assets/brands/3m.svg",
  honeywell: "/assets/brands/honeywell.svg",
  msa: "/assets/brands/msa.svg",
  uvex: "/assets/brands/uvex.svg",
  ansell: "/assets/brands/ansell.svg",
  "bw technologies": "/assets/brands/bw-technologies.png",
  "scott safety": "/assets/brands/scott-safety.svg",
  jsp: "/assets/brands/jsp.png",
  "dräger safety": "/assets/brands/draeger.svg",
  "draeger safety": "/assets/brands/draeger.svg",
  "dräger": "/assets/brands/draeger.svg",
  draeger: "/assets/brands/draeger.svg",
}

export function resolveBrandLogoUrl(
  brandName: string,
  manufacturers?: ManufacturerRecord[],
  manufacturerId?: string
): string | undefined {
  const normalized = brandName.trim().toLowerCase()
  if (manufacturers) {
    const matched =
      (manufacturerId
        ? manufacturers.find((m) => m.id === manufacturerId)
        : undefined) ??
      manufacturers.find((m) => m.name.trim().toLowerCase() === normalized)
    if (matched?.logoPreviewUrl) return matched.logoPreviewUrl
  }
  return BRAND_LOGO_ASSETS[normalized]
}

export const INITIAL_MANUFACTURERS: ManufacturerRecord[] = [
  {
    id: "MFR-001",
    name: "3M",
    monogram: "3M",
    website: "https://www.3m.com/safety",
    headquarters: "Saint Paul, Minnesota, USA",
    bio: "Global industrial safety OEM producing SecureFit™ helmets, PELTOR™ hearing systems, and certified respiratory protection.",
    logoFileName: "3m-wordmark-vector.svg",
    logoPreviewUrl: "/assets/brands/3m.svg",
    coverBannerFileName: "3m-safety-workbench-banner.jpg",
    coverBannerUrl: "/assets/brands/3m-cover-banner.jpg",
    totalProducts: 412,
    stewardship: "OEM Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "16 Dec 2026",
    assignedUsers: [
      { id: "u-3m-1", name: "Rachel Lin", email: "r.lin@mmm.com", role: "OEM Catalog Lead" },
      { id: "u-3m-2", name: "Marcus Weber", email: "m.weber@mmm.com", role: "Compliance Specialist" },
    ],
  },
  {
    id: "MFR-002",
    name: "Honeywell",
    monogram: "HW",
    website: "https://automation.honeywell.com/safety",
    headquarters: "Charlotte, North Carolina, USA",
    bio: "Industrial PPE portfolio spanning North® head protection, Howard Leight® hearing protection, and Miller® fall arrest systems.",
    logoFileName: "honeywell-brand-mark.svg",
    logoPreviewUrl: "/assets/brands/honeywell.svg",
    totalProducts: 328,
    stewardship: "VezaOne Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "15 Dec 2026",
    assignedUsers: [],
  },
  {
    id: "MFR-003",
    name: "MSA",
    monogram: "MS",
    website: "https://us.msasafety.com",
    headquarters: "Cranberry Township, Pennsylvania, USA",
    bio: "Safety engineering specialist behind V-Gard® industrial helmets, Advantage® respirators, and ALTAIR® portable gas detectors.",
    logoFileName: "msa-safety-logo.svg",
    logoPreviewUrl: "/assets/brands/msa.svg",
    totalProducts: 294,
    stewardship: "OEM Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "14 Dec 2026",
    assignedUsers: [
      { id: "u-msa-1", name: "David Kovacs", email: "dkovacs@msasafety.com", role: "Global Product Data Manager" },
    ],
  },
  {
    id: "MFR-004",
    name: "uvex",
    monogram: "UV",
    website: "https://www.uvex-safety.com",
    headquarters: "Fürth, Germany",
    bio: "European safety eyewear, pheos helmets, and ergonomic protective footwear OEM adhering to strict EN and ISO standards.",
    logoFileName: "uvex-safety-mark.svg",
    logoPreviewUrl: "/assets/brands/uvex.svg",
    totalProducts: 215,
    stewardship: "VezaOne Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "12 Dec 2026",
    assignedUsers: [],
  },
  {
    id: "MFR-005",
    name: "Ansell",
    monogram: "AN",
    website: "https://www.ansell.com",
    headquarters: "Melbourne, Australia",
    bio: "Global leader in mechanical cut-resistant gloves, chemical barrier suits, and industrial hand protection technologies.",
    logoFileName: "ansell-corporate.svg",
    logoPreviewUrl: "/assets/brands/ansell.svg",
    totalProducts: 267,
    stewardship: "OEM Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "11 Dec 2026",
    assignedUsers: [
      { id: "u-ans-1", name: "Priya Nair", email: "priya.nair@ansell.com", role: "Regional PIM Admin" },
    ],
  },
  {
    id: "MFR-006",
    name: "BW Technologies",
    monogram: "BW",
    website: "https://www.gasmonitors.com",
    headquarters: "Calgary, Alberta, Canada",
    bio: "Portable single-gas and multi-gas detection instruments engineered for confined space entry and oil & gas field crews.",
    logoFileName: "bw-technologies-mark.png",
    logoPreviewUrl: "/assets/brands/bw-technologies.png",
    totalProducts: 98,
    stewardship: "VezaOne Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "09 Dec 2026",
    assignedUsers: [],
  },
  {
    id: "MFR-007",
    name: "Scott Safety",
    monogram: "SS",
    website: "https://www.scottsafety.com",
    headquarters: "Monroe, North Carolina, USA",
    bio: "Self-contained breathing apparatus (SCBA), thermal imaging cameras, and respiratory gear for industrial and fire brigades.",
    logoFileName: "scott-safety-logo.svg",
    logoPreviewUrl: "/assets/brands/scott-safety.svg",
    totalProducts: 148,
    stewardship: "VezaOne Managed",
    status: "Active",
    featuredOnHomepage: true,
    updatedAt: "08 Dec 2026",
    assignedUsers: [],
  },
  {
    id: "MFR-008",
    name: "JSP",
    monogram: "JS",
    website: "https://www.jspsafety.com",
    headquarters: "Oxfordshire, United Kingdom",
    bio: "Independent European OEM of EVO® above-the-neck PPE, respiratory half-masks, and workplace fall protection.",
    logoFileName: "jsp-safety-mark.png",
    logoPreviewUrl: "/assets/brands/jsp.png",
    totalProducts: 176,
    stewardship: "VezaOne Managed",
    status: "Draft",
    featuredOnHomepage: false,
    updatedAt: "05 Dec 2026",
    assignedUsers: [],
  },
]

export const INITIAL_BRAND_CLAIMS: BrandClaimRecord[] = [
  {
    id: "CLM-104",
    manufacturerId: "MFR-007",
    brandName: "Scott Safety",
    requesterName: "Hannah Abbott",
    corporateEmail: "h.abbott@scottsafety.com",
    domainMatch: true,
    proofFileName: "scott-safety-authorization-letter-2026.pdf",
    proofSummary: "Signed OEM brand stewardship authorization letter on corporate letterhead + DNS TXT verification token.",
    affectedSkus: 148,
    submittedAt: "18 Dec 2026",
    status: "Pending",
  },
  {
    id: "CLM-103",
    manufacturerId: "MFR-002",
    brandName: "Honeywell",
    requesterName: "Daniel Mercer",
    corporateEmail: "daniel.mercer@honeywell.com",
    domainMatch: true,
    proofFileName: "honeywell-ppe-pim-delegation.pdf",
    proofSummary: "Global Industrial Safety PIM governance memo naming Daniel Mercer as authorized VezaOne OEM steward.",
    affectedSkus: 328,
    submittedAt: "17 Dec 2026",
    status: "Pending",
  },
  {
    id: "CLM-102",
    manufacturerId: "MFR-004",
    brandName: "uvex",
    requesterName: "Katrin Bauer",
    corporateEmail: "k.bauer@uvex-safety.de",
    domainMatch: true,
    proofFileName: "uvex-safety-group-trademark-proof.pdf",
    proofSummary: "EUIPO trademark registration certificate and corporate IT domain attestation.",
    affectedSkus: 215,
    submittedAt: "16 Dec 2026",
    status: "Pending",
  },
  {
    id: "CLM-101",
    manufacturerId: "MFR-006",
    brandName: "BW Technologies",
    requesterName: "Liam O'Connor",
    corporateEmail: "loconnor@bwtechnologies.com",
    domainMatch: true,
    proofFileName: "bw-gas-detection-brand-claim.pdf",
    proofSummary: "Product compliance officer verification letter and ISO 9001 facility certificate.",
    affectedSkus: 98,
    submittedAt: "15 Dec 2026",
    status: "Pending",
  },
  {
    id: "CLM-100",
    manufacturerId: "MFR-008",
    brandName: "JSP",
    requesterName: "Oliver Grant",
    corporateEmail: "ogrant@jspsafety.com",
    domainMatch: true,
    proofFileName: "jsp-uk-stewardship-request.pdf",
    proofSummary: "UK Companies House extract and signed authorization from JSP Technical Director.",
    affectedSkus: 176,
    submittedAt: "14 Dec 2026",
    status: "Pending",
  },
  {
    id: "CLM-099",
    brandName: "Dräger Safety",
    requesterName: "Sven Richter",
    corporateEmail: "sven.richter@draeger.com",
    domainMatch: true,
    proofFileName: "draeger-safety-oem-onboarding.pdf",
    proofSummary: "Corporate domain verification and OEM catalog onboarding agreement for respiratory and gas detection lines.",
    affectedSkus: 192,
    submittedAt: "12 Dec 2026",
    status: "Pending",
  },
]

export const INITIAL_BRAND_GUIDELINES: BrandGuidelineRecord[] = [
  {
    id: "GDL-01",
    title: "OEM logo and wordmark specification",
    scope: "Brand assets",
    version: "v2.4",
    status: "Published",
    summary: "Defines accepted logo formats, clear-space padding, and monochrome dark/light variants across OEM profiles.",
    rules: [
      "Primary brand logos must be provided in SVG or transparent PNG (minimum 800 px wide).",
      "No promotional ribbons, taglines, or distributor overlays inside the brand mark container.",
      "Maintain at least 16% clear space around the wordmark on profile cards.",
    ],
    updatedAt: "14 Dec 2026",
  },
  {
    id: "GDL-02",
    title: "Datasheet revision and watermark policy",
    scope: "Technical datasheets",
    version: "v1.9",
    status: "Published",
    summary: "Standardizes revision numbering, clean PDF structure, and prohibition of reseller price watermarks on technical datasheets.",
    rules: [
      "Technical datasheets must originate directly from the OEM without reseller overlays or pricing tables.",
      "Every file must include a visible publication or revision date.",
      "PDFs must have selectable text for VezaOne spec indexing.",
    ],
    updatedAt: "10 Dec 2026",
  },
  {
    id: "GDL-03",
    title: "High-resolution product packshot standards",
    scope: "Brand assets",
    version: "v2.1",
    status: "Published",
    summary: "Image dimension, lighting, and background neutrality requirements for catalog thumbnails and photo galleries.",
    rules: [
      "Primary front profile packshots must be square (minimum 1000 × 1000 px) on a neutral light or transparent background.",
      "Secondary lifestyle photos must clearly show compliant PPE usage.",
      "File naming should reference model or SKU code.",
    ],
    updatedAt: "06 Dec 2026",
  },
  {
    id: "GDL-04",
    title: "Certification proof and notified body rules",
    scope: "Compliance proof",
    version: "v3.0",
    status: "Published",
    summary: "Verification checklist for ANSI, EN, NIOSH, and CSA certificates uploaded during OEM stewardship claims.",
    rules: [
      "EU Declarations of Conformity must cite the notified body number and PPE Regulation (EU) 2016/425.",
      "NIOSH approval numbers must match the exact model and filter assembly listed.",
      "Expired test reports are automatically flagged for OEM renewal.",
    ],
    updatedAt: "01 Dec 2026",
  },
  {
    id: "GDL-05",
    title: "Product naming and trademark formatting",
    scope: "Catalog naming",
    version: "v1.5",
    status: "Draft",
    summary: "Ensures consistent OEM prefixing, model codes, and trademark symbol usage across search and comparison views.",
    rules: [
      "Do not repeat the OEM name inside the product title field.",
      "Place the exact OEM model number in the dedicated Model field rather than appending to the title.",
      "Use standard Unicode symbols (™, ®) sparingly on primary product series names.",
    ],
    updatedAt: "28 Nov 2026",
  },
]

export const NEW_MANUFACTURER_FIELDS: FieldConfig[] = [
  {
    name: "name",
    label: "Brand name",
    type: "text",
    placeholder: "e.g., Petzl",
    required: true,
  },
  {
    name: "website",
    label: "Corporate website",
    type: "text",
    placeholder: "https://www.petzl.com",
    required: true,
  },
  {
    name: "headquarters",
    label: "Headquarters",
    type: "text",
    placeholder: "e.g., Crolles, France",
  },
  {
    name: "stewardship",
    label: "Stewardship",
    type: "select",
    options: [
      { label: "VezaOne Managed", value: "VezaOne Managed" },
      { label: "OEM Managed", value: "OEM Managed" },
    ],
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

export const NEW_GUIDELINE_FIELDS: FieldConfig[] = [
  {
    name: "title",
    label: "Guideline title",
    type: "text",
    placeholder: "e.g., Regional label translation rules",
    required: true,
  },
  {
    name: "scope",
    label: "Scope",
    type: "select",
    placeholder: "Select scope...",
    required: true,
    options: [
      { label: "Brand assets", value: "Brand assets" },
      { label: "Technical datasheets", value: "Technical datasheets" },
      { label: "Compliance proof", value: "Compliance proof" },
      { label: "Catalog naming", value: "Catalog naming" },
    ],
  },
  {
    name: "version",
    label: "Version",
    type: "text",
    placeholder: "e.g., v1.0",
    required: true,
  },
  {
    name: "summary",
    label: "Summary",
    type: "textarea",
    placeholder: "Explain what this guideline enforces...",
    required: true,
  },
]
