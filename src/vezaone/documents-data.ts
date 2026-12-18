import type { FieldConfig } from "@/src/wireframe"

export type TechnicalDocType =
  | "Datasheet"
  | "User Manual"
  | "Certification"
  | "Care & Maintenance Guide"

export type TechnicalDocStatus = "Published" | "Needs review" | "Missing primary"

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
  updatedAt: string
}

export interface CourseLessonModule {
  id: string
  title: string
  duration: string
}

export type CourseStatus = "Active" | "Draft"

export interface TrainingCourseRecord extends Record<string, unknown> {
  id: string
  title: string
  summary: string
  level: "Foundational" | "Intermediate" | "Advanced"
  duration: string
  enrolledLearners: number
  status: CourseStatus
  coverFileName: string
  coverPreviewUrl?: string
  lessonModules: CourseLessonModule[]
  linkedProductIds: string[]
  updatedAt: string
}

export const TECHNICAL_DOC_TYPES: TechnicalDocType[] = [
  "Datasheet",
  "User Manual",
  "Certification",
  "Care & Maintenance Guide",
]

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
    id: "DOC-408",
    title: "BW Clip4 Multi-Gas Detector Primary Datasheet",
    docType: "Datasheet",
    productId: "PRD-007",
    productName: "BW Clip4 4-Gas Detector",
    manufacturer: "BW Technologies",
    fileName: "",
    fileSize: "—",
    version: "Pending",
    language: "English",
    isPrimaryDatasheet: true,
    status: "Missing primary",
    notes: "Primary PDF datasheet required before next enterprise procurement sync.",
    updatedAt: "1 week ago",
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
  {
    id: "DOC-410",
    title: "JSP EVO VistaShield Primary Technical Datasheet",
    docType: "Datasheet",
    productId: "PRD-010",
    productName: "EVO VistaShield Helmet",
    manufacturer: "JSP",
    fileName: "",
    fileSize: "—",
    version: "Pending",
    language: "English",
    isPrimaryDatasheet: true,
    status: "Missing primary",
    notes: "Awaiting revised EN 397 / EN 166 combined datasheet from JSP.",
    updatedAt: "2 weeks ago",
  },
]

export const INITIAL_TRAINING_COURSES: TrainingCourseRecord[] = [
  {
    id: "CRS-01",
    title: "PPE Essentials",
    summary:
      "Core selection, fit verification, and inspection fundamentals across head, eye, hand, hearing, and respiratory PPE.",
    level: "Foundational",
    duration: "45 min",
    enrolledLearners: 640,
    status: "Active",
    coverFileName: "course-ppe-essentials-cover.jpg",
    lessonModules: [
      { id: "m-101", title: "Hazard assessment and PPE hierarchy", duration: "10 min" },
      { id: "m-102", title: "Reading ANSI, EN, and NIOSH markings", duration: "12 min" },
      { id: "m-103", title: "Daily pre-use inspection & retirement rules", duration: "13 min" },
      { id: "m-104", title: "Knowledge check & completion certificate", duration: "10 min" },
    ],
    linkedProductIds: ["PRD-001", "PRD-004", "PRD-005", "PRD-006"],
    updatedAt: "2 days ago",
  },
  {
    id: "CRS-02",
    title: "Working at Height",
    summary:
      "Fall arrest system geometry, harness fitting, anchor point selection, and dropped-object head protection protocols.",
    level: "Intermediate",
    duration: "60 min",
    enrolledLearners: 485,
    status: "Active",
    coverFileName: "course-working-at-height-cover.jpg",
    lessonModules: [
      { id: "m-201", title: "Fall clearance calculation and anchor ratings", duration: "15 min" },
      { id: "m-202", title: "Donning and inspecting full-body harnesses", duration: "15 min" },
      { id: "m-203", title: "Chinstrap helmets and EN 12492 impact zones", duration: "15 min" },
      { id: "m-204", title: "Suspension trauma awareness & rescue plan", duration: "15 min" },
    ],
    linkedProductIds: ["PRD-001", "PRD-002", "PRD-009"],
    updatedAt: "4 days ago",
  },
  {
    id: "CRS-03",
    title: "Electrical Safety",
    summary:
      "Arc-flash boundary awareness, Class E dielectric head protection, insulated gloves, and lockout/tagout verification.",
    level: "Advanced",
    duration: "55 min",
    enrolledLearners: 410,
    status: "Active",
    coverFileName: "course-electrical-safety-cover.jpg",
    lessonModules: [
      { id: "m-301", title: "Shock vs. arc-flash hazard boundaries", duration: "15 min" },
      { id: "m-302", title: "ANSI Class E helmets & voltage-rated gloves", duration: "15 min" },
      { id: "m-303", title: "Dielectric testing intervals & storage care", duration: "15 min" },
      { id: "m-304", title: "Scenario assessment", duration: "10 min" },
    ],
    linkedProductIds: ["PRD-001", "PRD-003", "PRD-010"],
    updatedAt: "1 week ago",
  },
  {
    id: "CRS-04",
    title: "Fire Safety",
    summary:
      "Thermal hazard identification, flame-resistant gear selection, atmospheric gas monitoring, and emergency egress procedures.",
    level: "Intermediate",
    duration: "50 min",
    enrolledLearners: 315,
    status: "Active",
    coverFileName: "course-fire-safety-cover.jpg",
    lessonModules: [
      { id: "m-401", title: "Fire classes and thermal PPE standards", duration: "12 min" },
      { id: "m-402", title: "Portable gas detection & alarm response", duration: "14 min" },
      { id: "m-403", title: "Respiratory escape & emergency muster", duration: "14 min" },
      { id: "m-404", title: "Final competency check", duration: "10 min" },
    ],
    linkedProductIds: ["PRD-007", "PRD-008"],
    updatedAt: "2 weeks ago",
  },
]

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
  {
    name: "fileName",
    label: "File name",
    type: "text",
    placeholder: "e.g., product-datasheet-v1.pdf",
  },
  {
    name: "version",
    label: "Version",
    type: "text",
    placeholder: "e.g., v1.0",
  },
]

export const NEW_COURSE_FIELDS: FieldConfig[] = [
  {
    name: "title",
    label: "Course title",
    type: "text",
    placeholder: "e.g., Confined Space Entry",
    required: true,
  },
  {
    name: "level",
    label: "Skill level",
    type: "select",
    options: [
      { label: "Foundational", value: "Foundational" },
      { label: "Intermediate", value: "Intermediate" },
      { label: "Advanced", value: "Advanced" },
    ],
    required: true,
  },
  {
    name: "duration",
    label: "Estimated duration",
    type: "text",
    placeholder: "e.g., 45 min",
    required: true,
  },
  {
    name: "summary",
    label: "Course summary",
    type: "textarea",
    placeholder: "Short overview displayed on the Build Skills. Work Safer. catalog...",
  },
]
