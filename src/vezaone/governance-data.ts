import type { FieldConfig } from "@/src/wireframe"

export type AdminRoleName = string

export interface GovernanceUserRecord extends Record<string, unknown> {
  id: string
  name: string
  email: string
  role: AdminRoleName
  scopedManufacturer: string
  status: "Active" | "Invited" | "Suspended"
  lastActive: string
}

export type PermissionLevel = "No access" | "Read only" | "Edit only" | "Full access"

export interface RolePermissionRecord {
  id: string
  role: AdminRoleName
  description: string
  memberCount: number
  isCustom: boolean
  brandScoped: boolean
  permissions: {
    catalog: PermissionLevel
    taxonomy: PermissionLevel
    manufacturers: PermissionLevel
    documents: PermissionLevel
    enterprise: PermissionLevel
    governance: PermissionLevel
  }
}

export type AuditCategory = "Lifecycle" | "Stewardship" | "API" | "Governance"

export interface AuditEventRecord {
  id: string
  timestamp: string
  actor: string
  actorRole: AdminRoleName
  category: AuditCategory
  action: string
  target: string
  summary: string
  metadata: Record<string, string>
}

export type ServiceHealthStatus = "Operational" | "Degraded" | "Maintenance"

export interface SystemIndicatorRecord {
  id: string
  service: string
  region: string
  status: ServiceHealthStatus
  uptime: string
  note: string
}

export interface VerificationStandardRecord {
  id: string
  code: string
  region: string
  description: string
  status: "Active" | "Under review"
  updatedAt: string
}

export interface LegalDocLinkRecord {
  id: string
  label: string
  url: string
  category: "Documentation" | "Legal"
  updatedAt: string
}

export const INITIAL_GOVERNANCE_USERS: GovernanceUserRecord[] = [
  {
    id: "USR-001",
    name: "Elena Vance",
    email: "superadmin@vezaone.example",
    role: "Superadmin",
    scopedManufacturer: "All manufacturers",
    status: "Active",
    lastActive: "Online now",
  },
  {
    id: "USR-002",
    name: "Marcus Chen",
    email: "m.chen@vezaone.example",
    role: "Content Editor",
    scopedManufacturer: "All manufacturers",
    status: "Active",
    lastActive: "14m ago",
  },
  {
    id: "USR-003",
    name: "Priya Nair",
    email: "p.nair@vezaone.example",
    role: "LMS Editor",
    scopedManufacturer: "All manufacturers",
    status: "Active",
    lastActive: "1h ago",
  },
  {
    id: "USR-004",
    name: "Rachel Alvarez",
    email: "r.alvarez@3m.example",
    role: "OEM Partner",
    scopedManufacturer: "3M",
    status: "Active",
    lastActive: "35m ago",
  },
  {
    id: "USR-005",
    name: "Claire Bennett",
    email: "c.bennett@msasafety.example",
    role: "OEM Partner",
    scopedManufacturer: "MSA",
    status: "Active",
    lastActive: "3h ago",
  },
  {
    id: "USR-006",
    name: "Thomas Richter",
    email: "t.richter@ansell.example",
    role: "OEM Partner",
    scopedManufacturer: "Ansell",
    status: "Active",
    lastActive: "Yesterday",
  },
  {
    id: "USR-007",
    name: "Daniel Okafor",
    email: "d.okafor@scottsafety.example",
    role: "OEM Partner",
    scopedManufacturer: "Scott Safety",
    status: "Invited",
    lastActive: "Invite pending",
  },
]

export const INITIAL_ROLE_PERMISSIONS: RolePermissionRecord[] = [
  {
    id: "ROLE-01",
    role: "Superadmin",
    description:
      "Full administrative authority across catalog governance, OEM stewardship transfers, API keys, and system settings.",
    memberCount: 4,
    isCustom: false,
    brandScoped: false,
    permissions: {
      catalog: "Full access",
      taxonomy: "Full access",
      manufacturers: "Full access",
      documents: "Full access",
      enterprise: "Full access",
      governance: "Full access",
    },
  },
  {
    id: "ROLE-02",
    role: "Content Editor",
    description:
      "Curates VezaOne-managed SKUs, technical specifications, taxonomy templates, and datasheets.",
    memberCount: 12,
    isCustom: false,
    brandScoped: false,
    permissions: {
      catalog: "Edit only",
      taxonomy: "Edit only",
      manufacturers: "Read only",
      documents: "Edit only",
      enterprise: "No access",
      governance: "No access",
    },
  },
  {
    id: "ROLE-03",
    role: "LMS Editor",
    description:
      "Builds and maintains Build Skills. Work Safer. safety courses, lesson modules, and product links.",
    memberCount: 6,
    isCustom: false,
    brandScoped: false,
    permissions: {
      catalog: "Read only",
      taxonomy: "Read only",
      manufacturers: "No access",
      documents: "Full access",
      enterprise: "No access",
      governance: "No access",
    },
  },
  {
    id: "ROLE-04",
    role: "OEM Partner",
    description:
      "Brand-scoped portal access to manage owned products, upload certifications, and update brand profiles.",
    memberCount: 26,
    isCustom: false,
    brandScoped: true,
    permissions: {
      catalog: "Edit only",
      taxonomy: "Read only",
      manufacturers: "Edit only",
      documents: "Edit only",
      enterprise: "No access",
      governance: "No access",
    },
  },
]

export const INITIAL_AUDIT_EVENTS: AuditEventRecord[] = [
  {
    id: "AUD-901",
    timestamp: "Today, 10:12",
    actor: "Elena Vance",
    actorRole: "Superadmin",
    category: "Stewardship",
    action: "Approved OEM claim & transferred brand",
    target: "Ansell (MFR-005)",
    summary:
      "Verified corporate domain ansell.example and transferred 214 SKUs from VezaOne Managed to OEM Managed.",
    metadata: {
      claimId: "CLM-098",
      previousStewardship: "VezaOne Managed",
      newStewardship: "OEM Managed",
      affectedSkus: "214",
    },
  },
  {
    id: "AUD-902",
    timestamp: "Today, 09:44",
    actor: "Marcus Chen",
    actorRole: "Content Editor",
    category: "Lifecycle",
    action: "Moved product to In Review",
    target: "Honeywell · Miller H500 Full-Body Harness (PRD-002)",
    summary:
      "Updated ANSI Z359.11 dynamic drop test specifications and submitted SKU for Superadmin approval.",
    metadata: {
      sku: "HW-H500-BLK",
      fromStatus: "In Progress",
      toStatus: "In Review",
    },
  },
  {
    id: "AUD-903",
    timestamp: "Today, 08:30",
    actor: "Elena Vance",
    actorRole: "Superadmin",
    category: "API",
    action: "Revoked legacy staging API key",
    target: "Legacy Summit Staging Key (KEY-305)",
    summary:
      "Revoked inactive credential vz_live_••••••••9f04 following quarterly key rotation policy.",
    metadata: {
      account: "Summit Logistics & Cold Chain",
      keyPrefix: "vz_live_••••••••9f04",
      reason: "Scheduled credential rotation",
    },
  },
  {
    id: "AUD-904",
    timestamp: "Yesterday, 17:15",
    actor: "Rachel Alvarez",
    actorRole: "OEM Partner",
    category: "Lifecycle",
    action: "Uploaded revised ANSI certification",
    target: "3M · SecureFit X5000 Safety Helmet (PRD-001)",
    summary:
      "Attached 3m-x5000-ansi-z89-1-cert-2026.pdf (Rev C) for compliance queue verification.",
    metadata: {
      documentId: "DOC-402",
      standard: "ANSI Z89.1-2014 (R2019)",
      manufacturer: "3M",
    },
  },
  {
    id: "AUD-905",
    timestamp: "Yesterday, 14:05",
    actor: "Elena Vance",
    actorRole: "Superadmin",
    category: "Governance",
    action: "Updated OEM Partner role permissions",
    target: "Role: OEM Partner (ROLE-04)",
    summary:
      "Enabled datasheet upload capability within Documents & Training for brand-scoped OEM partners.",
    metadata: {
      module: "Documents & Training",
      previousAccess: "Read only",
      newAccess: "Edit only",
    },
  },
  {
    id: "AUD-906",
    timestamp: "2 days ago",
    actor: "Priya Nair",
    actorRole: "LMS Editor",
    category: "Lifecycle",
    action: "Published lesson module update",
    target: "Course: Working at Height (CRS-02)",
    summary:
      "Added EN 12492 chinstrap retention requirements and linked 3M SecureFit X5000.",
    metadata: {
      courseId: "CRS-02",
      enrolledLearners: "485",
    },
  },
]

export const INITIAL_SYSTEM_INDICATORS: SystemIndicatorRecord[] = [
  {
    id: "SYS-01",
    service: "Catalog Search & Spec Index",
    region: "Global Edge",
    status: "Operational",
    uptime: "99.98%",
    note: "Sub-40ms median query latency across 18 PPE categories.",
  },
  {
    id: "SYS-02",
    service: "Enterprise REST API & Webhooks",
    region: "US-East / EU-Central",
    status: "Operational",
    uptime: "99.95%",
    note: "All production API gateways responding normally.",
  },
  {
    id: "SYS-03",
    service: "Document CDN & PDF Pipeline",
    region: "Global CDN",
    status: "Operational",
    uptime: "99.99%",
    note: "Datasheet indexing and certificate previews active.",
  },
  {
    id: "SYS-04",
    service: "Build Skills. Work Safer. LMS",
    region: "US-East",
    status: "Operational",
    uptime: "99.97%",
    note: "Course streaming and certificate issuance operational.",
  },
]

export const INITIAL_VERIFICATION_STANDARDS: VerificationStandardRecord[] = [
  {
    id: "STD-01",
    code: "ANSI / ISEA",
    region: "North America",
    description:
      "Requires lab test report number and issue date for Z89.1, Z87.1, Z359, and ISEA 105 claims.",
    status: "Active",
    updatedAt: "3 days ago",
  },
  {
    id: "STD-02",
    code: "EN / CE PPE Regulation (EU) 2016/425",
    region: "European Union",
    description:
      "Requires Notified Body four-digit identifier and EU Declaration of Conformity PDF.",
    status: "Active",
    updatedAt: "1 week ago",
  },
  {
    id: "STD-03",
    code: "NIOSH 42 CFR Part 84",
    region: "United States",
    description:
      "Requires valid TC approval number verified against NIOSH Certified Equipment List.",
    status: "Active",
    updatedAt: "2 weeks ago",
  },
  {
    id: "STD-04",
    code: "CSA Group PPE Standards",
    region: "Canada",
    description:
      "Covers CSA Z94.1 head protection, Z94.3 eye protection, and Z259 fall protection.",
    status: "Under review",
    updatedAt: "3 weeks ago",
  },
]

export const INITIAL_LEGAL_LINKS: LegalDocLinkRecord[] = [
  {
    id: "LNK-01",
    label: "VezaOne API developer documentation",
    url: "https://docs.vezaone.example/api/v2",
    category: "Documentation",
    updatedAt: "2 days ago",
  },
  {
    id: "LNK-02",
    label: "OEM stewardship & verification handbook",
    url: "https://docs.vezaone.example/oem-stewardship",
    category: "Documentation",
    updatedAt: "1 week ago",
  },
  {
    id: "LNK-03",
    label: "Enterprise terms of service & SLA",
    url: "https://vezaone.example/legal/enterprise-sla",
    category: "Legal",
    updatedAt: "1 month ago",
  },
  {
    id: "LNK-04",
    label: "Data processing addendum (DPA) & privacy policy",
    url: "https://vezaone.example/legal/privacy-dpa",
    category: "Legal",
    updatedAt: "1 month ago",
  },
]

export function buildNewUserFields(availableRoles: string[]): FieldConfig[] {
  return [
    {
      name: "name",
      label: "Full name",
      type: "text",
      placeholder: "e.g., Jordan Lee",
      required: true,
    },
    {
      name: "email",
      label: "Work email",
      type: "text",
      placeholder: "e.g., j.lee@company.com",
      required: true,
    },
    {
      name: "role",
      label: "Assigned role",
      type: "select",
      options: availableRoles.map((r) => ({ label: r, value: r })),
      required: true,
    },
    {
      name: "scopedManufacturer",
      label: "Manufacturer scope (for brand-scoped roles)",
      type: "text",
      placeholder: "e.g., 3M or All manufacturers",
    },
  ]
}
