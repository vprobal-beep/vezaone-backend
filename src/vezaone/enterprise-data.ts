import type { FieldConfig } from "@/src/wireframe"

export type PlanTier = "Enterprise" | "Business" | "Trial"
export type AccountStatus = "Active" | "Trial" | "Suspended"
export type SyncHealth = "Healthy" | "Degraded" | "Paused" | "Not configured"

export type BusinessRegistrationStatus =
  | "Pending review"
  | "Approved"
  | "Changes requested"
  | "Rejected"

export interface BusinessAccountRecord extends Record<string, unknown> {
  id: string
  organization: string
  industry: string
  contactEmail: string
  planTier: PlanTier
  activeSeats: number
  seatLimit: number
  status: AccountStatus
  erpConnector: string
  procurementSyncStatus: SyncHealth
  lastSyncAt: string
  features: {
    enterpriseSearch: boolean
    complianceReports: boolean
    apiAccess: boolean
    customCatalogViews: boolean
  }
}

export interface BusinessRegistrationRecord extends Record<string, unknown> {
  id: string
  brandName: string
  monogram: string
  legalCompanyName: string
  website: string
  country: string
  companyEmail: string
  headquartersAddress: string
  description: string
  yearEstablished: string
  companyType: string
  employeeCount: string
  primaryIndustry: string
  registrationNumber: string
  logoFileName: string
  contactName: string
  jobTitle: string
  corporateEmail: string
  phoneNumber: string
  submittedAt: string
  status: BusinessRegistrationStatus
  reviewNote?: string
}

export interface ApiKeyRecord extends Record<string, unknown> {
  id: string
  label: string
  accountName: string
  maskedKey: string
  rateLimit: string
  scope: "Read-only catalog" | "Catalog + Compliance" | "Full Procurement Sync"
  webhookUrl: string
  syncHealth: SyncHealth
  status: "Active" | "Revoked"
  lastUsedAt: string
  createdAt: string
}

export interface BulkExportRecord extends Record<string, unknown> {
  id: string
  name: string
  accountName: string
  format: "CSV" | "JSON"
  exportType: "Catalog Snapshot" | "Compliance Report" | "Procurement Delta"
  schedule: "Daily · 02:00 UTC" | "Weekly · Mon 04:00 UTC" | "On-demand"
  recordCount: number
  status: "Completed" | "Scheduled" | "Failed"
  lastRunAt: string
}

export const INITIAL_BUSINESS_ACCOUNTS: BusinessAccountRecord[] = [
  {
    id: "ACC-101",
    organization: "3M",
    industry: "Manufacturing",
    contactEmail: "r.lin@mmm.com",
    planTier: "Enterprise",
    activeSeats: 142,
    seatLimit: 200,
    status: "Active",
    erpConnector: "SAP Ariba",
    procurementSyncStatus: "Degraded",
    lastSyncAt: "2h ago (retry queued)",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: true,
      customCatalogViews: true,
    },
  },
  {
    id: "ACC-102",
    organization: "Honeywell",
    industry: "Utilities & Energy",
    contactEmail: "daniel.mercer@honeywell.com",
    planTier: "Enterprise",
    activeSeats: 215,
    seatLimit: 250,
    status: "Active",
    erpConnector: "Coupa Procurement",
    procurementSyncStatus: "Healthy",
    lastSyncAt: "18m ago",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: true,
      customCatalogViews: true,
    },
  },
  {
    id: "ACC-103",
    organization: "MSA",
    industry: "Oil & Gas",
    contactEmail: "dkovacs@msasafety.com",
    planTier: "Enterprise",
    activeSeats: 96,
    seatLimit: 120,
    status: "Active",
    erpConnector: "Oracle Fusion ERP",
    procurementSyncStatus: "Healthy",
    lastSyncAt: "35m ago",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: true,
      customCatalogViews: false,
    },
  },
  {
    id: "ACC-104",
    organization: "uvex",
    industry: "Construction",
    contactEmail: "k.bauer@uvex-safety.de",
    planTier: "Business",
    activeSeats: 48,
    seatLimit: 60,
    status: "Active",
    erpConnector: "NetSuite",
    procurementSyncStatus: "Healthy",
    lastSyncAt: "1h ago",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: false,
      customCatalogViews: false,
    },
  },
  {
    id: "ACC-105",
    organization: "Ansell",
    industry: "Chemical & Pharma",
    contactEmail: "priya.nair@ansell.com",
    planTier: "Enterprise",
    activeSeats: 118,
    seatLimit: 150,
    status: "Active",
    erpConnector: "SAP S/4HANA",
    procurementSyncStatus: "Healthy",
    lastSyncAt: "24m ago",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: true,
      customCatalogViews: true,
    },
  },
  {
    id: "ACC-106",
    organization: "BW Technologies",
    industry: "Oil & Gas",
    contactEmail: "loconnor@bwtechnologies.com",
    planTier: "Business",
    activeSeats: 34,
    seatLimit: 50,
    status: "Active",
    erpConnector: "None configured",
    procurementSyncStatus: "Not configured",
    lastSyncAt: "Not configured",
    features: {
      enterpriseSearch: true,
      complianceReports: false,
      apiAccess: false,
      customCatalogViews: false,
    },
  },
  {
    id: "ACC-107",
    organization: "Scott Safety",
    industry: "Mining",
    contactEmail: "h.abbott@scottsafety.com",
    planTier: "Business",
    activeSeats: 41,
    seatLimit: 60,
    status: "Active",
    erpConnector: "Webhook bridge",
    procurementSyncStatus: "Healthy",
    lastSyncAt: "48m ago",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: true,
      customCatalogViews: false,
    },
  },
  {
    id: "ACC-108",
    organization: "JSP",
    industry: "Construction",
    contactEmail: "api-ops@jspsafety.com",
    planTier: "Trial",
    activeSeats: 12,
    seatLimit: 25,
    status: "Trial",
    erpConnector: "Webhook sandbox",
    procurementSyncStatus: "Healthy",
    lastSyncAt: "Yesterday",
    features: {
      enterpriseSearch: true,
      complianceReports: true,
      apiAccess: true,
      customCatalogViews: false,
    },
  },
]

export const INITIAL_BUSINESS_REGISTRATIONS: BusinessRegistrationRecord[] = [
  {
    id: "REG-201",
    brandName: "NordShield Safety",
    monogram: "NS",
    legalCompanyName: "NordShield Industrial Safety AB",
    website: "https://www.nordshield-safety.example",
    country: "Sweden",
    companyEmail: "info@nordshield-safety.example",
    headquartersAddress: "Industrivägen 18, 412 63 Gothenburg, Sweden",
    description:
      "European PPE OEM specializing in Class E dielectric helmets, arc-flash face shields, and cold-weather utility hand protection certified to EN and IEC standards.",
    yearEstablished: "2008",
    companyType: "OEM",
    employeeCount: "250–500",
    primaryIndustry: "Utilities & Energy",
    registrationNumber: "SE-556742-9018",
    logoFileName: "nordshield-safety-logo.svg",
    contactName: "Astrid Holm",
    jobTitle: "Head of Product Compliance",
    corporateEmail: "astrid.holm@nordshield-safety.example",
    phoneNumber: "+46 31 780 4210",
    submittedAt: "Dec 18, 2026",
    status: "Pending review",
  },
  {
    id: "REG-202",
    brandName: "Valkyrie Height Safety",
    monogram: "VH",
    legalCompanyName: "Valkyrie Fall Arrest Technologies GmbH",
    website: "https://www.valkyriesafety.example",
    country: "Germany",
    companyEmail: "contact@valkyriesafety.example",
    headquartersAddress: "Gewerbepark Süd 44, 82041 Oberhaching, Germany",
    description:
      "Engineered fall protection systems including ergonomic EN 361 full-body harnesses, dual self-retracting lifelines, and confined-space rescue tripods for high-rise construction crews.",
    yearEstablished: "2014",
    companyType: "OEM",
    employeeCount: "100–250",
    primaryIndustry: "Construction",
    registrationNumber: "HRB 219844 (Munich)",
    logoFileName: "valkyrie-height-mark.svg",
    contactName: "Markus Krause",
    jobTitle: "Director of Commercial Operations",
    corporateEmail: "m.krause@valkyriesafety.example",
    phoneNumber: "+49 89 6139 2040",
    submittedAt: "Dec 17, 2026",
    status: "Pending review",
  },
  {
    id: "REG-203",
    brandName: "Kestrel Detection Labs",
    monogram: "KD",
    legalCompanyName: "Kestrel Gas & Atmospheric Instruments Inc.",
    website: "https://www.kestrellabs.example",
    country: "United States",
    companyEmail: "compliance@kestrellabs.example",
    headquartersAddress: "1420 Energy Corridor Blvd, Suite 400, Houston, TX 77079",
    description:
      "Industrial atmospheric monitoring supplier providing intrinsically safe 4-gas detectors, bump-test docking stations, and fleet telemetry integrations for upstream oil & gas facilities.",
    yearEstablished: "2011",
    companyType: "OEM & Enterprise Supplier",
    employeeCount: "50–100",
    primaryIndustry: "Oil & Gas",
    registrationNumber: "US-TX-801492310",
    logoFileName: "kestrel-detection-wordmark.png",
    contactName: "Dev Patel",
    jobTitle: "VP of Safety Solutions",
    corporateEmail: "d.patel@kestrellabs.example",
    phoneNumber: "+1 (713) 555-0194",
    submittedAt: "Dec 15, 2026",
    status: "Pending review",
  },
]

export const INITIAL_API_KEYS: ApiKeyRecord[] = [
  {
    id: "KEY-301",
    label: "Honeywell Coupa Production",
    accountName: "Honeywell",
    maskedKey: "vz_live_••••••••8a4f",
    rateLimit: "1,200 req/min",
    scope: "Full Procurement Sync",
    webhookUrl: "https://erp.honeywell-safety.example/webhooks/vezaone",
    syncHealth: "Healthy",
    status: "Active",
    lastUsedAt: "2m ago",
    createdAt: "Jan 14, 2026",
  },
  {
    id: "KEY-302",
    label: "3M SAP Ariba Delta Feed",
    accountName: "3M",
    maskedKey: "vz_live_••••••••3c91",
    rateLimit: "1,200 req/min",
    scope: "Full Procurement Sync",
    webhookUrl: "https://ariba-bridge.3m-safety.example/delta",
    syncHealth: "Degraded",
    status: "Active",
    lastUsedAt: "2h ago",
    createdAt: "Feb 02, 2026",
  },
  {
    id: "KEY-303",
    label: "MSA EHS Compliance Pull",
    accountName: "MSA",
    maskedKey: "vz_live_••••••••7e12",
    rateLimit: "600 req/min",
    scope: "Catalog + Compliance",
    webhookUrl: "https://ehs.msasafety.example/api/ppe-sync",
    syncHealth: "Healthy",
    status: "Active",
    lastUsedAt: "14m ago",
    createdAt: "Mar 19, 2026",
  },
  {
    id: "KEY-304",
    label: "JSP Sandbox Search",
    accountName: "JSP",
    maskedKey: "vz_test_••••••••4b20",
    rateLimit: "120 req/min",
    scope: "Read-only catalog",
    webhookUrl: "https://sandbox.jspsafety.example/vezaone",
    syncHealth: "Healthy",
    status: "Active",
    lastUsedAt: "Yesterday",
    createdAt: "Apr 05, 2026",
  },
  {
    id: "KEY-305",
    label: "Legacy uvex Staging Key",
    accountName: "uvex",
    maskedKey: "vz_live_••••••••9f04",
    rateLimit: "300 req/min",
    scope: "Read-only catalog",
    webhookUrl: "https://staging.uvex-safety.example/hooks/ppe",
    syncHealth: "Paused",
    status: "Revoked",
    lastUsedAt: "18 days ago",
    createdAt: "Nov 11, 2025",
  },
]

export const INITIAL_BULK_EXPORTS: BulkExportRecord[] = [
  {
    id: "EXP-501",
    name: "Honeywell Full Approved PPE Catalog",
    accountName: "Honeywell",
    format: "JSON",
    exportType: "Catalog Snapshot",
    schedule: "Daily · 02:00 UTC",
    recordCount: 1840,
    status: "Completed",
    lastRunAt: "Today, 02:04 UTC",
  },
  {
    id: "EXP-502",
    name: "3M ERP Delta Sync",
    accountName: "3M",
    format: "CSV",
    exportType: "Procurement Delta",
    schedule: "Daily · 02:00 UTC",
    recordCount: 642,
    status: "Failed",
    lastRunAt: "Today, 02:09 UTC",
  },
  {
    id: "EXP-503",
    name: "Ansell Q4 ANSI & EN Compliance Audit",
    accountName: "Ansell",
    format: "CSV",
    exportType: "Compliance Report",
    schedule: "Weekly · Mon 04:00 UTC",
    recordCount: 912,
    status: "Completed",
    lastRunAt: "Monday, 04:02 UTC",
  },
  {
    id: "EXP-504",
    name: "uvex Eyewear & Head Protection Feed",
    accountName: "uvex",
    format: "JSON",
    exportType: "Catalog Snapshot",
    schedule: "Weekly · Mon 04:00 UTC",
    recordCount: 418,
    status: "Scheduled",
    lastRunAt: "Scheduled for Mon 04:00 UTC",
  },
  {
    id: "EXP-505",
    name: "Global Verified Head Protection Extract",
    accountName: "VezaOne Internal Ops",
    format: "CSV",
    exportType: "Compliance Report",
    schedule: "On-demand",
    recordCount: 310,
    status: "Completed",
    lastRunAt: "Yesterday, 16:40 UTC",
  },
]

export function buildNewAccountFields(activeIndustries: string[]): FieldConfig[] {
  return [
    {
      name: "organization",
      label: "Organization name",
      type: "text",
      placeholder: "e.g., Dräger Safety",
      required: true,
    },
    {
      name: "industry",
      label: "Primary industry",
      type: "select",
      placeholder: "Select primary industry...",
      options: activeIndustries.map((ind) => ({ label: ind, value: ind })),
      required: true,
    },
    {
      name: "contactEmail",
      label: "Admin contact email",
      type: "text",
      placeholder: "e.g., safety@company.com",
      required: true,
    },
    {
      name: "planTier",
      label: "Plan tier",
      type: "select",
      placeholder: "Select plan tier...",
      options: [
        { label: "Enterprise", value: "Enterprise" },
        { label: "Business", value: "Business" },
        { label: "Trial", value: "Trial" },
      ],
      required: true,
    },
  ]
}

export const NEW_API_KEY_FIELDS: FieldConfig[] = [
  {
    name: "label",
    label: "Key label",
    type: "text",
    placeholder: "e.g., SAP Production Sync",
    required: true,
  },
  {
    name: "accountName",
    label: "API subscriber",
    type: "text",
    placeholder: "e.g., Honeywell",
    required: true,
  },
  {
    name: "scope",
    label: "Access scope",
    type: "select",
    options: [
      { label: "Read-only catalog", value: "Read-only catalog" },
      { label: "Catalog + Compliance", value: "Catalog + Compliance" },
      { label: "Full Procurement Sync", value: "Full Procurement Sync" },
    ],
    required: true,
  },
  {
    name: "rateLimit",
    label: "Rate limit",
    type: "select",
    options: [
      { label: "120 req/min", value: "120 req/min" },
      { label: "300 req/min", value: "300 req/min" },
      { label: "600 req/min", value: "600 req/min" },
      { label: "1,200 req/min", value: "1,200 req/min" },
    ],
    required: true,
  },
]

export const NEW_EXPORT_FIELDS: FieldConfig[] = [
  {
    name: "name",
    label: "Export job name",
    type: "text",
    placeholder: "e.g., Q1 Certified Catalog Snapshot",
    required: true,
  },
  {
    name: "accountName",
    label: "API subscriber",
    type: "text",
    placeholder: "e.g., Ansell",
    required: true,
  },
  {
    name: "format",
    label: "Output format",
    type: "select",
    placeholder: "Select output format...",
    options: [
      { label: "CSV", value: "CSV" },
      { label: "JSON", value: "JSON" },
    ],
    required: true,
  },
  {
    name: "exportType",
    label: "Export type",
    type: "select",
    placeholder: "Select export type...",
    options: [
      { label: "Catalog Snapshot", value: "Catalog Snapshot" },
      { label: "Compliance Report", value: "Compliance Report" },
      { label: "Procurement Delta", value: "Procurement Delta" },
    ],
    required: true,
  },
  {
    name: "schedule",
    label: "Schedule",
    type: "select",
    placeholder: "Select schedule...",
    options: [
      { label: "Daily · 02:00 UTC", value: "Daily · 02:00 UTC" },
      { label: "Weekly · Mon 04:00 UTC", value: "Weekly · Mon 04:00 UTC" },
      { label: "On-demand", value: "On-demand" },
    ],
    required: true,
  },
]
