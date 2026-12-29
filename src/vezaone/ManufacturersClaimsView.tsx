import * as React from "react"
import {
  ArchiveIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  CopyIcon,
  EyeIcon,
  FileCheck2Icon,
  GlobeIcon,
  ImageIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  SaveIcon,
  ShieldCheckIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  UserIcon,
  UserPlusIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { MetricStrip, RecordDialog, type MetricItem } from "@/src/wireframe"
import {
  formatLifecycleLabel,
  type StewardshipType,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import type {
  BusinessRegistrationRecord,
  BusinessRegistrationStatus,
} from "@/src/vezaone/enterprise-data"
import {
  INITIAL_BRAND_GUIDELINES,
  INITIAL_MANUFACTURERS,
  NEW_GUIDELINE_FIELDS,
  resolveBrandLogoUrl,
  type BrandClaimRecord,
  type BrandGuidelineRecord,
  type ClaimStatus,
  type ManufacturerRecord,
  type ManufacturerStatus,
} from "@/src/vezaone/manufacturers-data"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import { cn } from "@/lib/utils"
import {
  DEFAULT_TABLE_USER_KEY,
  type FilterFieldConfig,
  type TableColumnDef,
  type TableGroupingOption,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import {
  ConfigurableGroupHeader,
  ConfigurableGroupStrip,
  ConfigurableTableToolbar,
} from "@/src/vezaone/ConfigurableTableToolbar"
import { useConfigurableTableState } from "@/src/vezaone/useConfigurableTable"

export type ManufacturersTab =
  | "manufacturers"
  | "claims"
  | "registrations"
  | "guidelines"

interface ManufacturersClaimsViewProps {
  manufacturers: ManufacturerRecord[]
  setManufacturers: React.Dispatch<React.SetStateAction<ManufacturerRecord[]>>
  claims: BrandClaimRecord[]
  setClaims: React.Dispatch<React.SetStateAction<BrandClaimRecord[]>>
  registrations: BusinessRegistrationRecord[]
  setRegistrations: React.Dispatch<
    React.SetStateAction<BusinessRegistrationRecord[]>
  >
  products: VezaOneProduct[]
  initialManufacturerId?: string | null
  onClearInitialManufacturerId?: () => void
  initialClaimId?: string | null
  onClearInitialClaimId?: () => void
  initialRegistrationId?: string | null
  onClearInitialRegistrationId?: () => void
  initialTab?: ManufacturersTab | null
  onClearInitialTab?: () => void
  onOpenProduct?: (productId: string) => void
  currentUserKey?: string
}

function BrandLogoMark({
  name,
  monogram,
  logoUrl,
  size = "row",
}: {
  name: string
  monogram?: string
  logoUrl?: string
  size?: "row" | "header"
}) {
  const dimensions =
    size === "header" ? "size-11 p-1.5" : "size-9 p-1.5"

  if (logoUrl) {
    return (
      <div
        className={`flex ${dimensions} shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white overflow-hidden`}
      >
        <img
          src={logoUrl}
          alt={`${name} logo`}
          className="max-h-full max-w-full w-auto h-auto object-contain"
          loading="lazy"
        />
      </div>
    )
  }

  return (
    <div
      className={`flex ${size === "header" ? "size-11" : "size-9"} shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-muted/50 tabular-nums text-xs font-semibold text-foreground`}
    >
      {monogram || name.trim().slice(0, 2).toUpperCase()}
    </div>
  )
}

function StewardshipBadge({ value }: { value: StewardshipType }) {
  if (value === "OEM Managed") {
    return (
      <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#f2dc84] bg-[#fef0b5] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#081b49] whitespace-nowrap">
        OEM Managed
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#bedaf5] bg-[#d9ecfd] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#081b49] whitespace-nowrap">
      VezaOne Managed
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  return <StatusIndicator status={status} />
}

export function ManufacturersClaimsView({
  manufacturers,
  setManufacturers,
  claims,
  setClaims,
  registrations,
  setRegistrations,
  products,
  initialManufacturerId,
  onClearInitialManufacturerId,
  initialClaimId,
  onClearInitialClaimId,
  initialRegistrationId,
  onClearInitialRegistrationId,
  initialTab,
  onClearInitialTab,
  onOpenProduct,
  currentUserKey = DEFAULT_TABLE_USER_KEY,
}: ManufacturersClaimsViewProps) {
  const [activeTab, setActiveTab] = React.useState<ManufacturersTab>(
    initialRegistrationId
      ? "registrations"
      : initialClaimId
        ? "claims"
        : (initialTab ?? "manufacturers")
  )
  const [guidelines, setGuidelines] = React.useState<BrandGuidelineRecord[]>(
    INITIAL_BRAND_GUIDELINES
  )

  // Drill-down states
  const [editingMfrId, setEditingMfrId] = React.useState<string | null>(
    initialManufacturerId ?? null
  )
  const [reviewingClaimId, setReviewingClaimId] = React.useState<string | null>(
    initialClaimId ?? null
  )
  const [reviewingRegId, setReviewingRegId] = React.useState<string | null>(
    initialRegistrationId ?? null
  )
  const [editingGuidelineId, setEditingGuidelineId] = React.useState<
    string | null
  >(null)
  const [pendingDeleteMfr, setPendingDeleteMfr] =
    React.useState<ManufacturerRecord | null>(null)
  const [pendingDeleteGuideline, setPendingDeleteGuideline] =
    React.useState<BrandGuidelineRecord | null>(null)

  React.useEffect(() => {
    if (initialManufacturerId) {
      setActiveTab("manufacturers")
      setEditingMfrId(initialManufacturerId)
      setReviewingClaimId(null)
      setReviewingRegId(null)
      setEditingGuidelineId(null)
      onClearInitialManufacturerId?.()
    }
  }, [initialManufacturerId, onClearInitialManufacturerId])

  React.useEffect(() => {
    if (initialClaimId) {
      setActiveTab("claims")
      setReviewingClaimId(initialClaimId)
      setEditingMfrId(null)
      setReviewingRegId(null)
      setEditingGuidelineId(null)
      onClearInitialClaimId?.()
    }
  }, [initialClaimId, onClearInitialClaimId])

  React.useEffect(() => {
    if (initialRegistrationId) {
      setActiveTab("registrations")
      setReviewingRegId(initialRegistrationId)
      setEditingMfrId(null)
      setReviewingClaimId(null)
      setEditingGuidelineId(null)
      onClearInitialRegistrationId?.()
      onClearInitialTab?.()
    } else if (initialTab) {
      setActiveTab(initialTab)
      setEditingMfrId(null)
      setReviewingClaimId(null)
      setReviewingRegId(null)
      setEditingGuidelineId(null)
      onClearInitialTab?.()
    }
  }, [
    initialRegistrationId,
    initialTab,
    onClearInitialRegistrationId,
    onClearInitialTab,
  ])

  // Create dialogs
  const [createMfrOpen, setCreateMfrOpen] = React.useState(false)
  const [createGuidelineOpen, setCreateGuidelineOpen] = React.useState(false)

  // Live KPI math anchored to requested directory totals
  const initialOemSeed = INITIAL_MANUFACTURERS.filter(
    (m) => m.stewardship === "OEM Managed"
  ).length
  const currentOemSeed = manufacturers.filter(
    (m) => m.stewardship === "OEM Managed"
  ).length
  const mfrDelta = manufacturers.length - INITIAL_MANUFACTURERS.length
  const oemDelta = currentOemSeed - initialOemSeed

  const totalManufacturersDisplay = 1240 + mfrDelta
  const oemManagedDisplay = 412 + oemDelta
  const vezaManagedDisplay = Math.max(
    0,
    totalManufacturersDisplay - oemManagedDisplay
  )
  const pendingClaimsCount = claims.filter((c) => c.status === "Pending").length
  const pendingRegistrationsCount = registrations.filter(
    (r) => r.status === "Pending review"
  ).length

  const metrics: MetricItem[] = [
    {
      id: "mfr-total",
      label: "Total OEMs",
      value: totalManufacturersDisplay.toLocaleString(),
      helper: "Verified directory + reference OEM",
    },
    {
      id: "mfr-oem",
      label: "OEM managed",
      value: oemManagedDisplay.toLocaleString(),
      helper: `${Math.round((oemManagedDisplay / Math.max(1, totalManufacturersDisplay)) * 100)}% of directory`,
    },
    {
      id: "mfr-veza",
      label: "VezaOne managed",
      value: vezaManagedDisplay.toLocaleString(),
      helper: "Curated by VezaOne catalog team",
    },
    {
      id: "mfr-claims",
      label: "Pending claims",
      value: pendingClaimsCount,
      helper:
        pendingRegistrationsCount > 0
          ? `${pendingRegistrationsCount} OEM registration${pendingRegistrationsCount === 1 ? "" : "s"} pending`
          : "Awaiting stewardship verification",
    },
  ]

  // ----- Tab 1: All OEMs -----
  const mfrFilterFields = React.useMemo<FilterFieldConfig<ManufacturerRecord>[]>(
    () => [
      {
        key: "stewardship",
        label: "Stewardship",
        type: "select",
        getValue: (r) => r.stewardship,
        getOptions: () => [
          { value: "OEM Managed", label: "OEM Managed" },
          { value: "VezaOne Managed", label: "VezaOne Managed" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (r) => r.status,
        getOptions: () => [
          { value: "Active", label: "Active" },
          { value: "Draft", label: "Draft" },
        ],
        allowEmptyChecks: false,
      },
      { key: "name", label: "Brand name", type: "text", getValue: (r) => r.name },
      {
        key: "headquarters",
        label: "Headquarters",
        type: "text",
        getValue: (r) => r.headquarters,
      },
      {
        key: "featuredOnHomepage",
        label: "Featured",
        type: "boolean",
        getValue: (r) => Boolean(r.featuredOnHomepage),
      },
      {
        key: "totalProducts",
        label: "Total products",
        type: "number",
        getValue: (r) => r.totalProducts,
      },
      {
        key: "updatedAt",
        label: "Updated",
        type: "date",
        getValue: (r) => r.updatedAt,
      },
    ],
    []
  )

  const mfrColumns = React.useMemo<TableColumnDef<ManufacturerRecord>[]>(
    () => [
      {
        key: "brand",
        label: "Brand",
        header: "Brand",
        locked: true,
        gridTemplate: "minmax(250px, 2.8fr)",
        render: (mfr) => (
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark
              name={mfr.name}
              monogram={mfr.monogram}
              logoUrl={mfr.logoPreviewUrl ?? resolveBrandLogoUrl(mfr.name)}
            />
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-medium text-foreground truncate">
                  {mfr.name}
                </span>
                {mfr.featuredOnHomepage && (
                  <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[10px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                    Featured
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground truncate">
                {mfr.headquarters}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "totalProducts",
        label: "Total products",
        header: "Total products",
        gridTemplate: "minmax(115px, 1fr)",
        render: (mfr) => (
          <span className="text-sm text-muted-foreground tabular-nums">
            {mfr.totalProducts} products
          </span>
        ),
      },
      {
        key: "stewardship",
        label: "Stewardship",
        header: "Stewardship",
        gridTemplate: "minmax(135px, 1.2fr)",
        render: (mfr) => <StewardshipBadge value={mfr.stewardship} />,
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(88px, 0.8fr)",
        render: (mfr) => <StatusBadge status={mfr.status} />,
      },
      {
        key: "updatedAt",
        label: "Updated",
        header: "Updated",
        defaultVisible: false,
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (mfr) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {mfr.updatedAt}
          </span>
        ),
      },
    ],
    []
  )

  const mfrGroupingOptions = React.useMemo<
    TableGroupingOption<ManufacturerRecord>[]
  >(
    () => [
      {
        key: "stewardship",
        label: "Stewardship",
        getGroupValue: (r) => r.stewardship,
      },
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
      {
        key: "featured",
        label: "Featured",
        getGroupValue: (r) =>
          r.featuredOnHomepage ? "Featured" : "Not featured",
      },
    ],
    []
  )

  const mfrDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["stewardship", "status"],
      columnOrder: mfrColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        mfrColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [mfrColumns]
  )

  const mfrTable = useConfigurableTableState<ManufacturerRecord>({
    tableId: "oems-directory",
    currentUserKey,
    level: "advanced",
    rows: manufacturers,
    fields: mfrFilterFields,
    columns: mfrColumns,
    groupingOptions: mfrGroupingOptions,
    defaultPreferences: mfrDefaultPrefs,
    searchPredicate: (m, q) =>
      m.name.toLowerCase().includes(q) ||
      m.headquarters.toLowerCase().includes(q) ||
      m.website.toLowerCase().includes(q),
  })

  // ----- Tab 2: Profile Claims -----
  const claimFilterFields = React.useMemo<FilterFieldConfig<BrandClaimRecord>[]>(
    () => [
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (r) => r.status,
        getOptions: () => [
          { value: "Pending", label: "Pending" },
          { value: "Approved", label: "Approved" },
          { value: "Rejected", label: "Rejected" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "brandName",
        label: "Brand name",
        type: "text",
        getValue: (r) => r.brandName,
      },
      {
        key: "requesterName",
        label: "Requester",
        type: "text",
        getValue: (r) => r.requesterName,
      },
      {
        key: "corporateEmail",
        label: "Corporate email",
        type: "text",
        getValue: (r) => r.corporateEmail,
      },
      {
        key: "domainMatch",
        label: "Domain match",
        type: "boolean",
        getValue: (r) => r.domainMatch,
      },
      {
        key: "affectedSkus",
        label: "Affected SKUs",
        type: "number",
        getValue: (r) => r.affectedSkus,
      },
      {
        key: "submittedAt",
        label: "Submitted",
        type: "date",
        getValue: (r) => r.submittedAt,
      },
    ],
    []
  )

  const claimColumns = React.useMemo<TableColumnDef<BrandClaimRecord>[]>(
    () => [
      {
        key: "brand",
        label: "Brand & requester",
        header: "Brand & requester",
        locked: true,
        gridTemplate: "minmax(210px, 2fr)",
        render: (claim) => (
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogoMark
              name={claim.brandName}
              logoUrl={resolveBrandLogoUrl(
                claim.brandName,
                manufacturers,
                claim.manufacturerId
              )}
            />
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {claim.brandName}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {claim.requesterName} · {claim.affectedSkus} SKUs
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "corporateEmail",
        label: "Corporate email",
        header: "Corporate email",
        gridTemplate: "minmax(180px, 1.6fr)",
        render: (claim) => (
          <span className="tabular-nums text-xs text-muted-foreground truncate block">
            {claim.corporateEmail}
          </span>
        ),
      },
      {
        key: "proof",
        label: "Submitted proof",
        header: "Submitted proof",
        gridTemplate: "minmax(170px, 1.5fr)",
        render: (claim) => (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
            <FileCheck2Icon className="size-3.5 shrink-0" />
            <span className="truncate tabular-nums">{claim.proofFileName}</span>
          </div>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(92px, 0.8fr)",
        render: (claim) => <StatusBadge status={claim.status} />,
      },
      {
        key: "submittedAt",
        label: "Submitted",
        header: "Submitted",
        defaultVisible: false,
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (claim) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {claim.submittedAt}
          </span>
        ),
      },
    ],
    [manufacturers]
  )

  const claimGroupingOptions = React.useMemo<
    TableGroupingOption<BrandClaimRecord>[]
  >(
    () => [
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
      {
        key: "domainMatch",
        label: "Domain match",
        getGroupValue: (r) => (r.domainMatch ? "Verified domain" : "Mismatch"),
      },
    ],
    []
  )

  const claimDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["status"],
      columnOrder: claimColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        claimColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [claimColumns]
  )

  const claimTable = useConfigurableTableState<BrandClaimRecord>({
    tableId: "oems-claims",
    currentUserKey,
    level: "standard",
    rows: claims,
    fields: claimFilterFields,
    columns: claimColumns,
    groupingOptions: claimGroupingOptions,
    defaultPreferences: claimDefaultPrefs,
    searchPredicate: (c, q) =>
      c.brandName.toLowerCase().includes(q) ||
      c.corporateEmail.toLowerCase().includes(q) ||
      c.requesterName.toLowerCase().includes(q),
  })

  // ----- Tab 3: OEM Registrations -----
  const regFilterFields = React.useMemo<
    FilterFieldConfig<BusinessRegistrationRecord>[]
  >(
    () => [
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (r) => r.status,
        getOptions: () => [
          { value: "Pending review", label: "Pending review" },
          { value: "Approved", label: "Approved" },
          { value: "Changes requested", label: "Changes requested" },
          { value: "Rejected", label: "Rejected" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "country",
        label: "Country",
        type: "multiselect",
        getValue: (r) => r.country,
        getOptions: (rows) =>
          Array.from(new Set(rows.map((r) => r.country).filter(Boolean)))
            .sort()
            .map((v) => ({ value: v, label: v })),
      },
      {
        key: "primaryIndustry",
        label: "Primary industry",
        type: "multiselect",
        getValue: (r) => r.primaryIndustry,
        getOptions: (rows) =>
          Array.from(
            new Set(rows.map((r) => r.primaryIndustry).filter(Boolean))
          )
            .sort()
            .map((v) => ({ value: v, label: v })),
      },
      {
        key: "brandName",
        label: "Brand name",
        type: "text",
        getValue: (r) => r.brandName,
      },
      {
        key: "legalCompanyName",
        label: "Legal company",
        type: "text",
        getValue: (r) => r.legalCompanyName,
      },
      {
        key: "contactName",
        label: "Representative",
        type: "text",
        getValue: (r) => r.contactName,
      },
      {
        key: "corporateEmail",
        label: "Representative email",
        type: "text",
        getValue: (r) => r.corporateEmail,
      },
      {
        key: "submittedAt",
        label: "Submitted",
        type: "date",
        getValue: (r) => r.submittedAt,
      },
    ],
    []
  )

  const regColumns = React.useMemo<
    TableColumnDef<BusinessRegistrationRecord>[]
  >(
    () => [
      {
        key: "company",
        label: "Company / Brand",
        header: "Company / Brand",
        locked: true,
        gridTemplate: "minmax(200px, 1.9fr)",
        render: (reg) => (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/50 tabular-nums text-xs font-semibold text-foreground">
              {reg.monogram}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {reg.brandName}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {reg.legalCompanyName}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "countryIndustry",
        label: "Country & industry",
        header: "Country & industry",
        gridTemplate: "minmax(140px, 1.3fr)",
        render: (reg) => (
          <div className="flex flex-col min-w-0 text-xs">
            <span className="text-sm text-foreground truncate">
              {reg.country}
            </span>
            <span className="text-muted-foreground truncate">
              {reg.primaryIndustry}
            </span>
          </div>
        ),
      },
      {
        key: "representative",
        label: "Representative email",
        header: "Representative email",
        gridTemplate: "minmax(190px, 1.8fr)",
        render: (reg) => (
          <div className="flex flex-col min-w-0">
            <span className="tabular-nums text-[13px] font-medium text-foreground truncate">
              {reg.corporateEmail}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {reg.contactName} · {reg.jobTitle}
            </span>
          </div>
        ),
      },
      {
        key: "submittedAt",
        label: "Submitted",
        header: "Submitted",
        gridTemplate: "minmax(95px, 0.85fr)",
        render: (reg) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {reg.submittedAt}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(115px, 0.95fr)",
        render: (reg) => <StatusBadge status={reg.status} />,
      },
    ],
    []
  )

  const regGroupingOptions = React.useMemo<
    TableGroupingOption<BusinessRegistrationRecord>[]
  >(
    () => [
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
      { key: "country", label: "Country", getGroupValue: (r) => r.country },
      {
        key: "primaryIndustry",
        label: "Primary industry",
        getGroupValue: (r) => r.primaryIndustry,
      },
    ],
    []
  )

  const regDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["status"],
      columnOrder: regColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        regColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [regColumns]
  )

  const regTable = useConfigurableTableState<BusinessRegistrationRecord>({
    tableId: "oems-registrations",
    currentUserKey,
    level: "standard",
    rows: registrations,
    fields: regFilterFields,
    columns: regColumns,
    groupingOptions: regGroupingOptions,
    defaultPreferences: regDefaultPrefs,
    searchPredicate: (r, q) =>
      r.brandName.toLowerCase().includes(q) ||
      r.legalCompanyName.toLowerCase().includes(q) ||
      r.country.toLowerCase().includes(q) ||
      r.primaryIndustry.toLowerCase().includes(q) ||
      r.corporateEmail.toLowerCase().includes(q),
  })

  // ----- Tab 4: Brand Guidelines -----
  const gdlFilterFields = React.useMemo<
    FilterFieldConfig<BrandGuidelineRecord>[]
  >(
    () => [
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (r) => r.status,
        getOptions: () => [
          { value: "Published", label: "Published" },
          { value: "Draft", label: "Draft" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "scope",
        label: "Scope",
        type: "multiselect",
        getValue: (r) => r.scope,
        getOptions: () => [
          { value: "Brand assets", label: "Brand assets" },
          { value: "Technical datasheets", label: "Technical datasheets" },
          { value: "Compliance proof", label: "Compliance proof" },
          { value: "Catalog naming", label: "Catalog naming" },
        ],
      },
      { key: "title", label: "Title", type: "text", getValue: (r) => r.title },
      {
        key: "summary",
        label: "Summary",
        type: "text",
        getValue: (r) => r.summary,
      },
      {
        key: "version",
        label: "Version",
        type: "text",
        getValue: (r) => r.version,
      },
      {
        key: "updatedAt",
        label: "Updated",
        type: "date",
        getValue: (r) => r.updatedAt,
      },
    ],
    []
  )

  const gdlColumns = React.useMemo<TableColumnDef<BrandGuidelineRecord>[]>(
    () => [
      {
        key: "guideline",
        label: "Guideline rule",
        header: "Guideline rule",
        locked: true,
        gridTemplate: "minmax(250px, 2.8fr)",
        render: (gdl) => (
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-foreground truncate">
              {gdl.title}
            </span>
            <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {gdl.summary}
            </span>
          </div>
        ),
      },
      {
        key: "scope",
        label: "Scope",
        header: "Scope",
        gridTemplate: "minmax(140px, 1.2fr)",
        render: (gdl) => (
          <span className="text-xs text-muted-foreground">{gdl.scope}</span>
        ),
      },
      {
        key: "versionUpdated",
        label: "Version & updated",
        header: "Version & updated",
        gridTemplate: "minmax(135px, 1.1fr)",
        render: (gdl) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {gdl.version} · {gdl.updatedAt}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(95px, 0.85fr)",
        render: (gdl) => <StatusBadge status={gdl.status} />,
      },
    ],
    []
  )

  const gdlGroupingOptions = React.useMemo<
    TableGroupingOption<BrandGuidelineRecord>[]
  >(
    () => [
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
      { key: "scope", label: "Scope", getGroupValue: (r) => r.scope },
    ],
    []
  )

  const gdlDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["status", "scope"],
      columnOrder: gdlColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        gdlColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [gdlColumns]
  )

  const gdlTable = useConfigurableTableState<BrandGuidelineRecord>({
    tableId: "oems-brand-guidelines",
    currentUserKey,
    level: "simple",
    simpleFilterKeys: [],
    rows: guidelines,
    fields: gdlFilterFields,
    columns: gdlColumns,
    groupingOptions: gdlGroupingOptions,
    defaultPreferences: gdlDefaultPrefs,
    searchPredicate: (g, q) =>
      g.title.toLowerCase().includes(q) ||
      g.scope.toLowerCase().includes(q) ||
      g.summary.toLowerCase().includes(q),
  })

  // Unconditional drill-down lookups (Rules of Hooks safe)
  const editingMfr = React.useMemo(
    () => manufacturers.find((m) => m.id === editingMfrId) ?? null,
    [manufacturers, editingMfrId]
  )
  const reviewingClaim = React.useMemo(
    () => claims.find((c) => c.id === reviewingClaimId) ?? null,
    [claims, reviewingClaimId]
  )
  const reviewingRegistration = React.useMemo(
    () => registrations.find((r) => r.id === reviewingRegId) ?? null,
    [registrations, reviewingRegId]
  )
  const editingGuideline = React.useMemo(
    () => guidelines.find((g) => g.id === editingGuidelineId) ?? null,
    [guidelines, editingGuidelineId]
  )

  function handleApproveClaim(claim: BrandClaimRecord) {
    setClaims((prev) =>
      prev.map((c) =>
        c.id === claim.id
          ? { ...c, status: "Approved" as ClaimStatus, rejectionReason: undefined }
          : c
      )
    )
    setManufacturers((prev) => {
      const match = prev.find(
        (m) =>
          m.id === claim.manufacturerId ||
          m.name.toLowerCase() === claim.brandName.toLowerCase()
      )
      if (match) {
        return prev.map((m) =>
          m.id === match.id
            ? {
                ...m,
                stewardship: "OEM Managed",
                status: "Active",
                updatedAt: "Just now",
                assignedUsers: m.assignedUsers.some(
                  (u) => u.email === claim.corporateEmail
                )
                  ? m.assignedUsers
                  : [
                      ...m.assignedUsers,
                      {
                        id: `u-${Date.now()}`,
                        name: claim.requesterName,
                        email: claim.corporateEmail,
                        role: "OEM Account Steward",
                      },
                    ],
              }
            : m
        )
      }
      const nextId = `MFR-${String(prev.length + 1).padStart(3, "0")}`
      return [
        {
          id: nextId,
          name: claim.brandName,
          monogram: claim.brandName.slice(0, 2).toUpperCase(),
          website: `https://${claim.corporateEmail.split("@")[1] ?? "example.com"}`,
          headquarters: "Verified corporate HQ",
          bio: `Verified OEM profile onboarded via stewardship claim ${claim.id}.`,
          logoFileName: `${claim.brandName.toLowerCase().replace(/\s+/g, "-")}.svg`,
          logoPreviewUrl: resolveBrandLogoUrl(claim.brandName),
          totalProducts: claim.affectedSkus,
          stewardship: "OEM Managed",
          status: "Active",
          updatedAt: "Just now",
          assignedUsers: [
            {
              id: `u-${Date.now()}`,
              name: claim.requesterName,
              email: claim.corporateEmail,
              role: "OEM Account Steward",
            },
          ],
        },
        ...prev,
      ]
    })
    setReviewingClaimId(null)
    toast.success(
      `Approved claim and transferred ${claim.brandName} to OEM Managed`
    )
  }

  function handleRejectClaim(claim: BrandClaimRecord, reason: string) {
    setClaims((prev) =>
      prev.map((c) =>
        c.id === claim.id
          ? {
              ...c,
              status: "Rejected" as ClaimStatus,
              rejectionReason: reason.trim() || "Insufficient proof of ownership.",
            }
          : c
      )
    )
    setReviewingClaimId(null)
    toast.success(`Rejected profile claim for ${claim.brandName}`)
  }

  function handleApproveRegistration(reg: BusinessRegistrationRecord) {
    setRegistrations((prev) =>
      prev.map((item) =>
        item.id === reg.id
          ? {
              ...item,
              status: "Approved" as BusinessRegistrationStatus,
              reviewNote: undefined,
            }
          : item
      )
    )

    setManufacturers((prev) => {
      const exists = prev.some(
        (m) => m.name.toLowerCase() === reg.brandName.toLowerCase()
      )
      if (exists) return prev
      const nextId = `MFR-${String(prev.length + 1).padStart(3, "0")}`
      return [
        {
          id: nextId,
          name: reg.brandName,
          monogram: reg.monogram,
          website: reg.website,
          headquarters: reg.headquartersAddress || reg.country,
          bio: reg.description,
          logoFileName: reg.logoFileName,
          logoPreviewUrl: resolveBrandLogoUrl(reg.brandName),
          totalProducts: 0,
          stewardship: "OEM Managed",
          status: "Active",
          featuredOnHomepage: false,
          updatedAt: "Just now",
          assignedUsers: [
            {
              id: `u-${Date.now()}`,
              name: reg.contactName,
              email: reg.corporateEmail,
              role: reg.jobTitle || "OEM Account Steward",
            },
          ],
        },
        ...prev,
      ]
    })

    setReviewingRegId(null)
    toast.success(`Approved ${reg.brandName} and published profile to All OEMs`)
  }

  function handleRejectOrRequestChanges(
    reg: BusinessRegistrationRecord,
    decision: "Changes requested" | "Rejected",
    note: string
  ) {
    setRegistrations((prev) =>
      prev.map((item) =>
        item.id === reg.id
          ? {
              ...item,
              status: decision,
              reviewNote:
                note.trim() ||
                (decision === "Changes requested"
                  ? "Please verify company registration details and re-submit."
                  : "Application did not meet VezaOne verification requirements."),
            }
          : item
      )
    )
    setReviewingRegId(null)
    toast.success(
      decision === "Changes requested"
        ? `Requested changes from ${reg.brandName}`
        : `Rejected registration for ${reg.brandName}`
    )
  }

  // Drill-down 1: Brand Profile Editor
  if (editingMfr) {
    return (
      <BrandProfileEditor
        manufacturer={editingMfr}
        linkedProducts={products.filter(
          (p) => p.manufacturer.toLowerCase() === editingMfr.name.toLowerCase()
        )}
        onBack={() => setEditingMfrId(null)}
        onSave={(updated) => {
          setManufacturers((prev) =>
            prev.map((m) => (m.id === updated.id ? updated : m))
          )
          setEditingMfrId(null)
          toast.success(`Saved brand profile for ${updated.name}`)
        }}
        onDelete={(id) => {
          const target = manufacturers.find((m) => m.id === id)
          setManufacturers((prev) => prev.filter((m) => m.id !== id))
          setEditingMfrId(null)
          if (target) toast.success(`Removed OEM ${target.name}`)
        }}
        onOpenProduct={onOpenProduct}
      />
    )
  }

  // Drill-down 2: Claim Review Screen
  if (reviewingClaim) {
    return (
      <ClaimReviewDetail
        claim={reviewingClaim}
        logoUrl={resolveBrandLogoUrl(
          reviewingClaim.brandName,
          manufacturers,
          reviewingClaim.manufacturerId
        )}
        onBack={() => setReviewingClaimId(null)}
        onApprove={() => handleApproveClaim(reviewingClaim)}
        onReject={(reason) => handleRejectClaim(reviewingClaim, reason)}
      />
    )
  }

  // Drill-down 3: OEM Registration Review Screen
  if (reviewingRegistration) {
    return (
      <RegistrationReviewDetail
        registration={reviewingRegistration}
        onBack={() => setReviewingRegId(null)}
        onApprove={() => handleApproveRegistration(reviewingRegistration)}
        onRejectOrRequest={(decision, note) =>
          handleRejectOrRequestChanges(reviewingRegistration, decision, note)
        }
      />
    )
  }

  // Drill-down 4: Brand Guideline Editor
  if (editingGuideline) {
    return (
      <BrandGuidelineEditor
        guideline={editingGuideline}
        onBack={() => setEditingGuidelineId(null)}
        onSave={(updated) => {
          setGuidelines((prev) =>
            prev.map((g) => (g.id === updated.id ? updated : g))
          )
          setEditingGuidelineId(null)
          toast.success(`Saved guideline "${updated.title}"`)
        }}
        onDelete={(id) => {
          const target = guidelines.find((g) => g.id === id)
          setGuidelines((prev) => prev.filter((g) => g.id !== id))
          setEditingGuidelineId(null)
          if (target) toast.success(`Removed guideline "${target.title}"`)
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "OEMs" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              OEMs
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage the OEM directory, review stewardship claims and OEM registrations, and maintain asset guidelines.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as ManufacturersTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
          <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
            <TabsTrigger
              value="manufacturers"
              className="whitespace-nowrap shrink-0"
            >
              <span>All OEMs</span>
              <TabCount count={manufacturers.length} />
            </TabsTrigger>
            <TabsTrigger value="claims" className="whitespace-nowrap shrink-0">
              <span>Profile Claims</span>
              <TabCount count={pendingClaimsCount} />
            </TabsTrigger>
            <TabsTrigger
              value="registrations"
              className="whitespace-nowrap shrink-0"
            >
              <span>OEM registrations</span>
              <TabCount count={pendingRegistrationsCount} />
            </TabsTrigger>
            <TabsTrigger
              value="guidelines"
              className="whitespace-nowrap shrink-0"
            >
              <span>Brand guidelines</span>
              <TabCount count={guidelines.length} />
            </TabsTrigger>
          </TabsList>

          {activeTab !== "claims" && activeTab !== "registrations" && (
            <Button
              onClick={() =>
                activeTab === "guidelines"
                  ? setCreateGuidelineOpen(true)
                  : setCreateMfrOpen(true)
              }
              className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              {activeTab === "guidelines"
                ? "Add guideline"
                : "Add OEM"}
            </Button>
          )}
        </div>

        <TabDescription className="pt-1">
          {activeTab === "claims"
            ? "Review brand ownership requests and approve account transfers."
            : activeTab === "registrations"
              ? "Evaluate applications from manufacturers requesting a new VezaOne listing."
              : activeTab === "guidelines"
                ? "Set logo, naming, and asset standards for partner profiles."
                : "Browse, edit, and verify manufacturer profiles across the catalog."}
        </TabDescription>

        {/* TAB 1: ALL MANUFACTURERS */}
        <TabsContent value="manufacturers" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<ManufacturerRecord>
              level={mfrTable.level}
              fields={mfrFilterFields}
              allRows={manufacturers}
              appliedRules={mfrTable.appliedRules}
              onApplyRules={mfrTable.handleApplyRules}
              onUpdatePinnedRule={mfrTable.handleUpdatePinnedRule}
              onRemoveRule={mfrTable.handleRemoveRule}
              onClearFilters={mfrTable.handleClearFilters}
              search={mfrTable.search}
              onSearchChange={mfrTable.setSearch}
              searchPlaceholder="Search brand name or headquarters..."
              shownCount={mfrTable.filteredRows.length}
              totalCount={manufacturers.length}
              entitySingular="OEM"
              entityPlural="OEMs"
              preferences={mfrTable.preferences}
              defaultPreferences={mfrDefaultPrefs}
              columns={mfrColumns}
              groupingOptions={mfrGroupingOptions}
              onSavePreferences={mfrTable.persistPreferences}
            />
            {mfrTable.activeGroupingOption &&
              mfrTable.groupedRows &&
              mfrTable.groupedRows.length > 0 && (
                <ConfigurableGroupStrip
                  groupLabel={mfrTable.activeGroupingOption.label}
                  groupCount={mfrTable.groupedRows.length}
                  allCollapsed={mfrTable.allGroupsCollapsed}
                  onToggleAll={mfrTable.toggleAllGroupsCollapsed}
                  onClearGrouping={() =>
                    mfrTable.persistPreferences({
                      ...mfrTable.preferences,
                      groupBy: "none",
                    })
                  }
                />
              )}
            {mfrTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No OEMs match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search or filters, or add a new OEM profile.
                </p>
                {mfrTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={mfrTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={mfrTable.buildGridStyle("80px")}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {mfrTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.align === "right" && "text-right",
                        col.headerClassName
                      )}
                    >
                      {col.header}
                    </div>
                  ))}
                  <div className="text-right">Actions</div>
                </div>

                {(() => {
                  const renderMfrActions = (mfr: ManufacturerRecord) => (
                    <ActionOverflowMenu
                      triggerAriaLabel={`Actions for ${mfr.name}`}
                      actions={[
                        {
                          key: "view",
                          label: "View details",
                          icon: <EyeIcon className="size-3.5" />,
                          onSelect: () => setEditingMfrId(mfr.id),
                        },
                        {
                          key: "featured",
                          label: mfr.featuredOnHomepage
                            ? "Unfeature from homepage"
                            : "Feature on homepage",
                          icon: <StarIcon className="size-3.5" />,
                          onSelect: () => {
                            const nextFeatured = !mfr.featuredOnHomepage
                            setManufacturers((prev) =>
                              prev.map((item) =>
                                item.id === mfr.id
                                  ? {
                                      ...item,
                                      featuredOnHomepage: nextFeatured,
                                      updatedAt: "Just now",
                                    }
                                  : item
                              )
                            )
                            toast.success(
                              nextFeatured
                                ? `Featured "${mfr.name}" on homepage`
                                : `Removed "${mfr.name}" from homepage`
                            )
                          },
                        },
                        {
                          key: "status",
                          label:
                            mfr.status === "Active"
                              ? "Move to Draft"
                              : "Activate OEM",
                          icon:
                            mfr.status === "Active" ? (
                              <ArchiveIcon className="size-3.5" />
                            ) : (
                              <CheckCircle2Icon className="size-3.5" />
                            ),
                          onSelect: () => {
                            const nextStatus: ManufacturerStatus =
                              mfr.status === "Active" ? "Draft" : "Active"
                            setManufacturers((prev) =>
                              prev.map((item) =>
                                item.id === mfr.id
                                  ? {
                                      ...item,
                                      status: nextStatus,
                                      updatedAt: "Just now",
                                    }
                                  : item
                              )
                            )
                            toast.success(
                              `Updated "${mfr.name}" status to ${nextStatus}`
                            )
                          },
                        },
                        {
                          key: "delete",
                          label: "Delete OEM",
                          icon: <Trash2Icon className="size-3.5" />,
                          destructive: true,
                          onSelect: () => setPendingDeleteMfr(mfr),
                        },
                      ]}
                    />
                  )

                  const renderMfrRow = (mfr: ManufacturerRecord) => (
                    <div
                      key={mfr.id}
                      onClick={() => setEditingMfrId(mfr.id)}
                      className="hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col gap-3 p-4 lg:hidden">
                        <div className="flex items-center gap-3 min-w-0">
                          <BrandLogoMark
                            name={mfr.name}
                            monogram={mfr.monogram}
                            logoUrl={
                              mfr.logoPreviewUrl ??
                              resolveBrandLogoUrl(mfr.name)
                            }
                          />
                          <div className="flex flex-col min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-medium text-foreground truncate">
                                {mfr.name}
                              </span>
                              {mfr.featuredOnHomepage && (
                                <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[10px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                                  Featured
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground truncate">
                              {mfr.headquarters}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {mfr.totalProducts} products
                              </span>
                              <StewardshipBadge value={mfr.stewardship} />
                              <StatusBadge status={mfr.status} />
                            </div>
                          </div>
                        </div>
                        <div
                          className="flex justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {renderMfrActions(mfr)}
                        </div>
                      </div>
                      <div
                        style={mfrTable.buildGridStyle("80px")}
                        className="hidden lg:grid items-center gap-3 px-4 py-3.5"
                      >
                        {mfrTable.visibleColumns.map((col) => (
                          <div
                            key={col.key}
                            className={cn(
                              "min-w-0",
                              col.align === "right" && "text-right",
                              col.className
                            )}
                          >
                            {col.render(mfr)}
                          </div>
                        ))}
                        <div
                          className="flex justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {renderMfrActions(mfr)}
                        </div>
                      </div>
                    </div>
                  )

                  if (mfrTable.groupedRows) {
                    return (
                      <div className="divide-y divide-border">
                        {mfrTable.groupedRows.map((group) => {
                          const collapsed = Boolean(
                            mfrTable.collapsedGroups[group.key]
                          )
                          return (
                            <div key={group.key}>
                              <ConfigurableGroupHeader
                                label={group.label}
                                count={group.rows.length}
                                collapsed={collapsed}
                                onToggle={() =>
                                  mfrTable.toggleGroupCollapsed(group.key)
                                }
                              />
                              {!collapsed && (
                                <div className="divide-y divide-border border-t border-border/70">
                                  {group.rows.map(renderMfrRow)}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                  }

                  return (
                    <div className="divide-y divide-border">
                      {mfrTable.filteredRows.map(renderMfrRow)}
                    </div>
                  )
                })()}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 2: PROFILE CLAIMS */}
        <TabsContent value="claims" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<BrandClaimRecord>
              level={claimTable.level}
              fields={claimFilterFields}
              allRows={claims}
              appliedRules={claimTable.appliedRules}
              onApplyRules={claimTable.handleApplyRules}
              onUpdatePinnedRule={claimTable.handleUpdatePinnedRule}
              onRemoveRule={claimTable.handleRemoveRule}
              onClearFilters={claimTable.handleClearFilters}
              search={claimTable.search}
              onSearchChange={claimTable.setSearch}
              searchPlaceholder="Search brand, requester, or corporate email..."
              shownCount={claimTable.filteredRows.length}
              totalCount={claims.length}
              entitySingular="claim"
              entityPlural="claims"
              preferences={claimTable.preferences}
              defaultPreferences={claimDefaultPrefs}
              columns={claimColumns}
              groupingOptions={[]}
              onSavePreferences={claimTable.persistPreferences}
            />
            {claimTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No brand claims match your filter
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  All submitted OEM stewardship claims will appear here for review.
                </p>
                {claimTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={claimTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={claimTable.buildGridStyle("124px")}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {claimTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.align === "right" && "text-right",
                        col.headerClassName
                      )}
                    >
                      {col.header}
                    </div>
                  ))}
                  <div className="text-right" />
                </div>

                {(() => {
                  const renderClaimRow = (claim: BrandClaimRecord) => (
                    <div
                      key={claim.id}
                      onClick={() => setReviewingClaimId(claim.id)}
                      className="hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col gap-3 p-4 lg:hidden">
                        <div className="flex items-center gap-3 min-w-0">
                          <BrandLogoMark
                            name={claim.brandName}
                            logoUrl={resolveBrandLogoUrl(
                              claim.brandName,
                              manufacturers,
                              claim.manufacturerId
                            )}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-medium text-foreground truncate">
                              {claim.brandName}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {claim.requesterName} · {claim.affectedSkus} SKUs
                            </span>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              <span className="tabular-nums text-xs text-muted-foreground truncate">
                                {claim.corporateEmail}
                              </span>
                              <StatusBadge status={claim.status} />
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto whitespace-nowrap"
                            onClick={(e) => {
                              e.stopPropagation()
                              setReviewingClaimId(claim.id)
                            }}
                          >
                            View details
                          </Button>
                        </div>
                      </div>
                      <div
                        style={claimTable.buildGridStyle("124px")}
                        className="hidden lg:grid items-center gap-3 px-4 py-3.5"
                      >
                        {claimTable.visibleColumns.map((col) => (
                          <div
                            key={col.key}
                            className={cn(
                              "min-w-0",
                              col.align === "right" && "text-right",
                              col.className
                            )}
                          >
                            {col.render(claim)}
                          </div>
                        ))}
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="whitespace-nowrap"
                            onClick={(e) => {
                              e.stopPropagation()
                              setReviewingClaimId(claim.id)
                            }}
                          >
                            View details
                          </Button>
                        </div>
                      </div>
                    </div>
                  )

                  return (
                    <div className="divide-y divide-border">
                      {claimTable.filteredRows.map(renderClaimRow)}
                    </div>
                  )
                })()}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 3: OEM REGISTRATIONS */}
        <TabsContent value="registrations" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<BusinessRegistrationRecord>
              level={regTable.level}
              fields={regFilterFields}
              allRows={registrations}
              appliedRules={regTable.appliedRules}
              onApplyRules={regTable.handleApplyRules}
              onUpdatePinnedRule={regTable.handleUpdatePinnedRule}
              onRemoveRule={regTable.handleRemoveRule}
              onClearFilters={regTable.handleClearFilters}
              search={regTable.search}
              onSearchChange={regTable.setSearch}
              searchPlaceholder="Search company, country, industry, or email..."
              shownCount={regTable.filteredRows.length}
              totalCount={registrations.length}
              entitySingular="registration"
              entityPlural="registrations"
              preferences={regTable.preferences}
              defaultPreferences={regDefaultPrefs}
              columns={regColumns}
              groupingOptions={[]}
              onSavePreferences={regTable.persistPreferences}
            />
            {regTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No OEM registrations match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Incoming applications from the public Register your OEM form will appear here for approval.
                </p>
                {regTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={regTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={regTable.buildGridStyle("124px")}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {regTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.align === "right" && "text-right",
                        col.headerClassName
                      )}
                    >
                      {col.header}
                    </div>
                  ))}
                  <div className="text-right" />
                </div>

                {(() => {
                  const renderRegRow = (reg: BusinessRegistrationRecord) => (
                    <div
                      key={reg.id}
                      onClick={() => setReviewingRegId(reg.id)}
                      className="hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col gap-3 p-4 lg:hidden">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/50 tabular-nums text-xs font-semibold text-foreground">
                            {reg.monogram}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-medium text-foreground truncate">
                              {reg.brandName}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {reg.legalCompanyName}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                              <span>{reg.country}</span>
                              <span aria-hidden="true">·</span>
                              <span>{reg.primaryIndustry}</span>
                              <StatusBadge status={reg.status} />
                            </div>
                            <span className="text-xs tabular-nums text-muted-foreground truncate mt-0.5">
                              {reg.corporateEmail} · {reg.submittedAt}
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto whitespace-nowrap"
                            onClick={(e) => {
                              e.stopPropagation()
                              setReviewingRegId(reg.id)
                            }}
                          >
                            View details
                          </Button>
                        </div>
                      </div>
                      <div
                        style={regTable.buildGridStyle("124px")}
                        className="hidden lg:grid items-center gap-3 px-4 py-3.5"
                      >
                        {regTable.visibleColumns.map((col) => (
                          <div
                            key={col.key}
                            className={cn(
                              "min-w-0",
                              col.align === "right" && "text-right",
                              col.className
                            )}
                          >
                            {col.render(reg)}
                          </div>
                        ))}
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="whitespace-nowrap"
                            onClick={(e) => {
                              e.stopPropagation()
                              setReviewingRegId(reg.id)
                            }}
                          >
                            View details
                          </Button>
                        </div>
                      </div>
                    </div>
                  )

                  return (
                    <div className="divide-y divide-border">
                      {regTable.filteredRows.map(renderRegRow)}
                    </div>
                  )
                })()}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 4: BRAND GUIDELINES */}
        <TabsContent value="guidelines" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<BrandGuidelineRecord>
              level={gdlTable.level}
              simpleFilterKeys={gdlTable.simpleFilterKeys}
              fields={gdlFilterFields}
              allRows={guidelines}
              appliedRules={gdlTable.appliedRules}
              onApplyRules={gdlTable.handleApplyRules}
              onUpdatePinnedRule={gdlTable.handleUpdatePinnedRule}
              onRemoveRule={gdlTable.handleRemoveRule}
              onClearFilters={gdlTable.handleClearFilters}
              search={gdlTable.search}
              onSearchChange={gdlTable.setSearch}
              searchPlaceholder="Search brand guidelines..."
              shownCount={gdlTable.filteredRows.length}
              totalCount={guidelines.length}
              entitySingular="guideline"
              entityPlural="guidelines"
              preferences={gdlTable.preferences}
              defaultPreferences={gdlDefaultPrefs}
              columns={gdlColumns}
              groupingOptions={[]}
              onSavePreferences={gdlTable.persistPreferences}
            />
            {gdlTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No brand guidelines match your search
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try another search term or clear filters to see all guidelines.
                </p>
                {gdlTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={gdlTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={gdlTable.buildGridStyle("80px")}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {gdlTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.align === "right" && "text-right",
                        col.headerClassName
                      )}
                    >
                      {col.header}
                    </div>
                  ))}
                  <div className="text-right">Actions</div>
                </div>

                {(() => {
                  const renderGdlActions = (gdl: BrandGuidelineRecord) => (
                    <ActionOverflowMenu
                      triggerAriaLabel={`Actions for ${gdl.title}`}
                      actions={[
                        {
                          key: "view",
                          label: "View details",
                          icon: <EyeIcon className="size-3.5" />,
                          onSelect: () => setEditingGuidelineId(gdl.id),
                        },
                        {
                          key: "duplicate",
                          label: "Duplicate guideline",
                          icon: <CopyIcon className="size-3.5" />,
                          onSelect: () => {
                            const nextId = `GDL-${String(guidelines.length + 1).padStart(2, "0")}-${String(Date.now()).slice(-3)}`
                            const copy: BrandGuidelineRecord = {
                              ...gdl,
                              id: nextId,
                              title: `${gdl.title} (Copy)`,
                              status: "Draft",
                              rules: [...gdl.rules],
                              updatedAt: "Just now",
                            }
                            setGuidelines((prev) => [copy, ...prev])
                            toast.success(`Duplicated guideline "${gdl.title}" as Draft`)
                          },
                        },
                        {
                          key: "status",
                          label:
                            gdl.status === "Published"
                              ? "Move to Draft"
                              : "Publish guideline",
                          icon:
                            gdl.status === "Published" ? (
                              <ArchiveIcon className="size-3.5" />
                            ) : (
                              <CheckCircle2Icon className="size-3.5" />
                            ),
                          onSelect: () => {
                            const nextStatus =
                              gdl.status === "Published" ? "Draft" : "Published"
                            setGuidelines((prev) =>
                              prev.map((item) =>
                                item.id === gdl.id
                                  ? {
                                      ...item,
                                      status: nextStatus,
                                      updatedAt: "Just now",
                                    }
                                  : item
                              )
                            )
                            toast.success(
                              `Updated "${gdl.title}" status to ${nextStatus}`
                            )
                          },
                        },
                        {
                          key: "delete",
                          label: "Delete guideline",
                          icon: <Trash2Icon className="size-3.5" />,
                          destructive: true,
                          onSelect: () => setPendingDeleteGuideline(gdl),
                        },
                      ]}
                    />
                  )

                  const renderGdlRow = (gdl: BrandGuidelineRecord) => (
                    <div
                      key={gdl.id}
                      onClick={() => setEditingGuidelineId(gdl.id)}
                      className="hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col gap-3 p-4 lg:hidden">
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-foreground">
                            {gdl.title}
                          </span>
                          <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {gdl.summary}
                          </span>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                            <span>{gdl.scope}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{gdl.version}</span>
                            <StatusBadge status={gdl.status} />
                          </div>
                        </div>
                        <div
                          className="flex justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {renderGdlActions(gdl)}
                        </div>
                      </div>
                      <div
                        style={gdlTable.buildGridStyle("80px")}
                        className="hidden lg:grid items-center gap-3 px-4 py-3.5"
                      >
                        {gdlTable.visibleColumns.map((col) => (
                          <div
                            key={col.key}
                            className={cn(
                              "min-w-0",
                              col.align === "right" && "text-right",
                              col.className
                            )}
                          >
                            {col.render(gdl)}
                          </div>
                        ))}
                        <div
                          className="flex justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {renderGdlActions(gdl)}
                        </div>
                      </div>
                    </div>
                  )

                  return (
                    <div className="divide-y divide-border">
                      {gdlTable.filteredRows.map(renderGdlRow)}
                    </div>
                  )
                })()}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Manufacturer Dialog */}
      <CreateManufacturerDialog
        open={createMfrOpen}
        onOpenChange={setCreateMfrOpen}
        onSubmit={(values) => {
          const nextId = `MFR-${String(manufacturers.length + 1).padStart(3, "0")}`
          const resolvedLogo =
            values.logoPreviewUrl ?? resolveBrandLogoUrl(values.name)
          const created: ManufacturerRecord = {
            ...values,
            id: nextId,
            monogram: values.name.trim().slice(0, 2).toUpperCase() || "OM",
            bio:
              values.bio.trim() ||
              `Industrial PPE OEM profile for ${values.name.trim()}.`,
            logoFileName:
              values.logoFileName ||
              (resolvedLogo ? resolvedLogo.split("/").pop() ?? "" : ""),
            logoPreviewUrl: resolvedLogo,
            totalProducts: 0,
            assignedUsers: [],
            updatedAt: "Just now",
          }
          setManufacturers((prev) => [created, ...prev])
          setEditingMfrId(nextId)
          toast.success(`Added OEM "${created.name}"`)
        }}
      />

      {/* Create Guideline Dialog */}
      <RecordDialog<BrandGuidelineRecord>
        open={createGuidelineOpen}
        onOpenChange={setCreateGuidelineOpen}
        title="Add brand guideline"
        description="Create an asset, datasheet, or compliance guideline for OEM partners."
        fields={NEW_GUIDELINE_FIELDS}
        initialValues={{
          id: "",
          title: "",
          scope: "" as BrandGuidelineRecord["scope"],
          version: "",
          status: "Draft",
          summary: "",
          rules: [],
          updatedAt: "Just now",
        }}
        submitLabel="Add guideline"
        onSubmit={(values) => {
          const nextId = `GDL-${String(guidelines.length + 1).padStart(2, "0")}`
          const created: BrandGuidelineRecord = {
            ...values,
            id: nextId,
            status: "Draft",
            rules: ["Provide OEM-approved source files without third-party watermarks."],
            updatedAt: "Just now",
          }
          setGuidelines((prev) => [created, ...prev])
          setEditingGuidelineId(nextId)
          toast.success(`Added guideline "${created.title}"`)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteMfr !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteMfr(null)
        }}
        title={
          pendingDeleteMfr ? `Delete ${pendingDeleteMfr.name}?` : "Delete OEM?"
        }
        description={
          pendingDeleteMfr
            ? `This will remove ${pendingDeleteMfr.name} from the OEM directory. Existing catalog listings will remain unlinked.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete OEM"
        onConfirm={() => {
          if (!pendingDeleteMfr) return
          const target = pendingDeleteMfr
          setManufacturers((prev) => prev.filter((m) => m.id !== target.id))
          toast.success(`Removed OEM ${target.name}`)
          setPendingDeleteMfr(null)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteGuideline !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteGuideline(null)
        }}
        title={
          pendingDeleteGuideline
            ? `Delete ${pendingDeleteGuideline.title}?`
            : "Delete guideline?"
        }
        description={
          pendingDeleteGuideline
            ? `This will remove "${pendingDeleteGuideline.title}" from brand guidelines.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete guideline"
        onConfirm={() => {
          if (!pendingDeleteGuideline) return
          const target = pendingDeleteGuideline
          setGuidelines((prev) => prev.filter((g) => g.id !== target.id))
          toast.success(`Removed guideline "${target.title}"`)
          setPendingDeleteGuideline(null)
        }}
      />
    </div>
  )
}

/* ==================== SHARED: BRAND MEDIA FIELDS ==================== */

function BrandMediaFields({
  brandName,
  logoFileName,
  logoPreviewUrl,
  coverBannerFileName,
  coverBannerUrl,
  onSelectLogo,
  onRemoveLogo,
  onSelectBanner,
  onRemoveBanner,
}: {
  brandName: string
  logoFileName: string
  logoPreviewUrl?: string
  coverBannerFileName?: string
  coverBannerUrl?: string
  onSelectLogo: (fileName: string, previewUrl: string) => void
  onRemoveLogo?: () => void
  onSelectBanner: (fileName: string, previewUrl: string) => void
  onRemoveBanner: () => void
}) {
  const logoInputRef = React.useRef<HTMLInputElement | null>(null)
  const bannerInputRef = React.useRef<HTMLInputElement | null>(null)
  const [confirmRemoveLogoOpen, setConfirmRemoveLogoOpen] =
    React.useState(false)
  const [confirmRemoveBannerOpen, setConfirmRemoveBannerOpen] =
    React.useState(false)

  const hasLogo = Boolean(logoPreviewUrl || logoFileName.trim())
  const hasBanner = Boolean(coverBannerUrl || coverBannerFileName?.trim())

  return (
    <div className="flex flex-col gap-5">
      {/* Brand Logo (1:1 Square) */}
      <div className="flex flex-col gap-2">
        <Label>Brand logo</Label>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/svg+xml,image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            onSelectLogo(file.name, URL.createObjectURL(file))
            e.target.value = ""
            toast.success(`Selected logo "${file.name}"`)
          }}
        />
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-lg border border-slate-200 bg-white flex items-center justify-center p-2 shrink-0 overflow-hidden">
              {logoPreviewUrl ? (
                <img
                  src={logoPreviewUrl}
                  alt={`${brandName || "Brand"} logo`}
                  className="max-h-full max-w-full w-auto h-auto object-contain"
                />
              ) : (
                <ImageIcon className="size-5 text-slate-400" />
              )}
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-sm font-medium text-slate-900 truncate">
                {logoFileName || "No logo uploaded"}
              </span>
              <span className="text-xs text-slate-500">
                1:1 square · 400 × 400 px recommended (min 240 × 240 px) · SVG or transparent PNG
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => logoInputRef.current?.click()}
              className="whitespace-nowrap"
            >
              <UploadIcon className="size-3.5" />
              {hasLogo ? "Replace logo" : "Upload logo"}
            </Button>
            {hasLogo && onRemoveLogo && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove logo"
                onClick={() => setConfirmRemoveLogoOpen(true)}
                className="size-8 text-slate-500 hover:text-destructive shrink-0"
              >
                <Trash2Icon className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Profile Cover Banner (5:1 Wide) */}
      <div className="flex flex-col gap-2">
        <Label>Profile cover banner</Label>
        <input
          ref={bannerInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            onSelectBanner(file.name, URL.createObjectURL(file))
            e.target.value = ""
            toast.success(`Selected cover banner "${file.name}"`)
          }}
        />
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-3.5">
          <div className="h-24 w-full rounded-lg border border-slate-200 overflow-hidden relative bg-white">
            {coverBannerUrl ? (
              <>
                <img
                  src={coverBannerUrl}
                  alt={`${brandName || "Brand"} profile cover banner`}
                  className="h-full w-full object-cover object-right"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/95 via-white/75 to-transparent"
                />
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center gap-2 text-xs text-slate-500">
                <ImageIcon className="size-4 text-slate-400 shrink-0" />
                <span>No cover banner uploaded</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-sm font-medium text-slate-900 truncate">
                {coverBannerFileName || "No cover banner uploaded"}
              </span>
              <span className="text-xs text-slate-500">
                5:1 wide · 1600 × 320 px recommended (min 1200 × 240 px) · JPG, PNG, or WebP · Keep key visuals on the right for text legibility
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => bannerInputRef.current?.click()}
                className="whitespace-nowrap"
              >
                <UploadIcon className="size-3.5" />
                {hasBanner ? "Replace banner" : "Upload banner"}
              </Button>
              {hasBanner && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove banner"
                  onClick={() => setConfirmRemoveBannerOpen(true)}
                  className="size-8 text-slate-500 hover:text-destructive shrink-0"
                >
                  <Trash2Icon className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {onRemoveLogo && (
        <ConfirmRemoveDialog
          open={confirmRemoveLogoOpen}
          onOpenChange={setConfirmRemoveLogoOpen}
          title="Remove brand logo?"
          description={`This will remove "${logoFileName || "the brand logo"}" from ${brandName || "this brand profile"}. You can upload a new logo at any time.`}
          confirmLabel="Remove logo"
          onConfirm={() => {
            onRemoveLogo()
            toast.success("Removed brand logo")
            setConfirmRemoveLogoOpen(false)
          }}
        />
      )}

      <ConfirmRemoveDialog
        open={confirmRemoveBannerOpen}
        onOpenChange={setConfirmRemoveBannerOpen}
        title="Remove cover banner?"
        description={`This will remove "${coverBannerFileName || "the cover banner"}" from ${brandName || "this brand profile"}. You can upload a new banner at any time.`}
        confirmLabel="Remove banner"
        onConfirm={() => {
          onRemoveBanner()
          toast.success("Removed cover banner")
          setConfirmRemoveBannerOpen(false)
        }}
      />
    </div>
  )
}

/* ==================== DIALOG: CREATE MANUFACTURER ==================== */

function CreateManufacturerDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ManufacturerRecord) => void
}) {
  const createInitialState = React.useCallback(
    (): ManufacturerRecord => ({
      id: "",
      name: "",
      monogram: "",
      website: "",
      headquarters: "",
      bio: "",
      logoFileName: "",
      logoPreviewUrl: undefined,
      coverBannerFileName: "",
      coverBannerUrl: undefined,
      totalProducts: 0,
      stewardship: "" as StewardshipType,
      status: "" as ManufacturerStatus,
      assignedUsers: [],
      updatedAt: "Just now",
    }),
    []
  )

  const [form, setForm] = React.useState<ManufacturerRecord>(createInitialState)

  React.useEffect(() => {
    if (open) setForm(createInitialState())
  }, [open, createInitialState])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error("Enter a brand name")
      return
    }
    if (!form.website.trim()) {
      toast.error("Enter a corporate website")
      return
    }
    if (!form.stewardship) {
      toast.error("Select stewardship")
      return
    }
    if (!form.status) {
      toast.error("Select a status")
      return
    }
    onSubmit(form)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add OEM</DialogTitle>
          <DialogDescription>
            Register an OEM brand profile in the VezaOne directory.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-mfr-name">Brand name</Label>
              <Input
                id="new-mfr-name"
                value={form.name}
                placeholder="e.g., Petzl"
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-mfr-hq">Headquarters</Label>
              <Input
                id="new-mfr-hq"
                value={form.headquarters}
                placeholder="e.g., Crolles, France"
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, headquarters: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="new-mfr-website">Corporate website</Label>
            <Input
              id="new-mfr-website"
              value={form.website}
              placeholder="https://www.petzl.com"
              onChange={(e) =>
                setForm((prev) => ({ ...prev, website: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Stewardship</Label>
              <Select
                value={form.stewardship}
                onValueChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    stewardship: v as StewardshipType,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select stewardship..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VezaOne Managed">VezaOne Managed</SelectItem>
                  <SelectItem value="OEM Managed">OEM Managed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    status: v as ManufacturerStatus,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <BrandMediaFields
            brandName={form.name}
            logoFileName={form.logoFileName}
            logoPreviewUrl={form.logoPreviewUrl}
            coverBannerFileName={form.coverBannerFileName}
            coverBannerUrl={form.coverBannerUrl}
            onSelectLogo={(fileName, previewUrl) =>
              setForm((prev) => ({
                ...prev,
                logoFileName: fileName,
                logoPreviewUrl: previewUrl,
              }))
            }
            onRemoveLogo={() =>
              setForm((prev) => ({
                ...prev,
                logoFileName: "",
                logoPreviewUrl: undefined,
              }))
            }
            onSelectBanner={(fileName, previewUrl) =>
              setForm((prev) => ({
                ...prev,
                coverBannerFileName: fileName,
                coverBannerUrl: previewUrl,
              }))
            }
            onRemoveBanner={() =>
              setForm((prev) => ({
                ...prev,
                coverBannerFileName: "",
                coverBannerUrl: undefined,
              }))
            }
          />

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add OEM</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== SUB-VIEW: BRAND PROFILE EDITOR ==================== */

function BrandProfileEditor({
  manufacturer,
  linkedProducts,
  onBack,
  onSave,
  onDelete,
  onOpenProduct,
}: {
  manufacturer: ManufacturerRecord
  linkedProducts: VezaOneProduct[]
  onBack: () => void
  onSave: (updated: ManufacturerRecord) => void
  onDelete: (id: string) => void
  onOpenProduct?: (productId: string) => void
}) {
  const [draft, setDraft] = React.useState<ManufacturerRecord>(manufacturer)
  const [newUserName, setNewUserName] = React.useState("")
  const [newUserEmail, setNewUserEmail] = React.useState("")
  const [newUserRole, setNewUserRole] = React.useState("")
  const [pendingUserRemove, setPendingUserRemove] = React.useState<{
    id: string
    name: string
    email: string
  } | null>(null)

  React.useEffect(() => {
    setDraft(manufacturer)
    setNewUserName("")
    setNewUserEmail("")
    setNewUserRole("")
    setPendingUserRemove(null)
  }, [manufacturer])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim()) {
      toast.error("Enter a brand name")
      return
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      monogram:
        draft.monogram.trim().toUpperCase() ||
        draft.name.trim().slice(0, 2).toUpperCase(),
      updatedAt: "Just now",
    })
  }

  function handleAddUser() {
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserRole.trim()) {
      toast.error("Enter user name, corporate email, and role title")
      return
    }
    setDraft((prev) => ({
      ...prev,
      assignedUsers: [
        ...prev.assignedUsers,
        {
          id: `u-${Date.now()}`,
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          role: newUserRole.trim(),
        },
      ],
    }))
    setNewUserName("")
    setNewUserEmail("")
    setNewUserRole("")
    toast.success("Assigned OEM user")
  }

  return (
    <>
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "OEMs", onClick: onBack },
              { label: draft.name || "OEM" },
            ]}
          />
          <div>
            <div className="flex items-center gap-3">
              <BrandLogoMark
                name={draft.name}
                monogram={draft.monogram}
                logoUrl={
                  draft.logoFileName
                    ? (draft.logoPreviewUrl ?? resolveBrandLogoUrl(draft.name))
                    : draft.logoPreviewUrl
                }
                size="header"
              />
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                {draft.name}
              </h1>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.stewardship}</span>
              <span aria-hidden="true">·</span>
              <StatusIndicator status={draft.status} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive whitespace-nowrap"
              >
                <Trash2Icon className="size-4" />
                <span>Delete</span>
              </Button>
            </AlertDialogTrigger>
            <ConfirmRemoveContent
              title={`Delete ${draft.name}?`}
              description={
                <>
                  This removes{" "}
                  <span className="font-semibold text-[#081b49]">
                    {draft.name}
                  </span>{" "}
                  from the OEM directory. Linked catalog products will remain intact.
                </>
              }
              confirmLabel="Delete OEM"
              onConfirm={() => onDelete(draft.id)}
            />
          </AlertDialog>

          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Brand profile
            </CardTitle>
            <CardDescription>
              Public OEM bio, corporate details, and brand logo shown on VezaOne OEM pages.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2 sm:col-span-2">
                <Label htmlFor="mfr-name">Brand name</Label>
                <Input
                  id="mfr-name"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="mfr-monogram">Monogram</Label>
                <Input
                  id="mfr-monogram"
                  value={draft.monogram}
                  maxLength={3}
                  className="tabular-nums uppercase"
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, monogram: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="mfr-website">Corporate website</Label>
                <Input
                  id="mfr-website"
                  value={draft.website}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, website: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="mfr-hq">Headquarters</Label>
                <Input
                  id="mfr-hq"
                  value={draft.headquarters}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      headquarters: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="mfr-bio">Brand bio</Label>
              <Textarea
                id="mfr-bio"
                rows={3}
                value={draft.bio}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, bio: e.target.value }))
                }
              />
            </div>

            <Separator />

            <BrandMediaFields
              brandName={draft.name}
              logoFileName={draft.logoFileName}
              logoPreviewUrl={
                draft.logoFileName
                  ? (draft.logoPreviewUrl ?? resolveBrandLogoUrl(draft.name))
                  : draft.logoPreviewUrl
              }
              coverBannerFileName={draft.coverBannerFileName}
              coverBannerUrl={draft.coverBannerUrl}
              onSelectLogo={(fileName, previewUrl) =>
                setDraft((prev) => ({
                  ...prev,
                  logoFileName: fileName,
                  logoPreviewUrl: previewUrl,
                }))
              }
              onRemoveLogo={() =>
                setDraft((prev) => ({
                  ...prev,
                  logoFileName: "",
                  logoPreviewUrl: undefined,
                }))
              }
              onSelectBanner={(fileName, previewUrl) =>
                setDraft((prev) => ({
                  ...prev,
                  coverBannerFileName: fileName,
                  coverBannerUrl: previewUrl,
                }))
              }
              onRemoveBanner={() =>
                setDraft((prev) => ({
                  ...prev,
                  coverBannerFileName: "",
                  coverBannerUrl: undefined,
                }))
              }
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Stewardship & status
              </CardTitle>
              <CardDescription>
                Controls whether the brand profile is curated internally or managed by verified OEM users.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <RadioGroup
                value={draft.stewardship}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    stewardship: v as StewardshipType,
                  }))
                }
                className="flex flex-col gap-2.5"
              >
                <label
                  className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors ${
                    draft.stewardship === "OEM Managed"
                      ? "border-[#e6c84f] bg-[#fef0b5]/75"
                      : "border-[#D8E6F5] bg-white hover:border-[#f2dc84] hover:bg-[#fef9df]/60"
                  }`}
                >
                  <RadioGroupItem
                    value="OEM Managed"
                    className="mt-0.5 border-[#d8c068] data-checked:border-[#c99700] data-checked:bg-[#c99700] focus-visible:border-[#c99700] focus-visible:ring-[#c99700]/25"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#081b49]">
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full bg-[#e6a800]"
                      />
                      OEM Managed
                    </span>
                    <span
                      className={`text-xs ${
                        draft.stewardship === "OEM Managed"
                          ? "text-[#5c4b14]"
                          : "text-muted-foreground"
                      }`}
                    >
                      Brand team updates specs and datasheets directly.
                    </span>
                  </div>
                </label>
                <label
                  className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors ${
                    draft.stewardship === "VezaOne Managed"
                      ? "border-[#9bc6ef] bg-[#d9ecfd]/80"
                      : "border-[#D8E6F5] bg-white hover:border-[#bedaf5] hover:bg-[#eef6fe]/70"
                  }`}
                >
                  <RadioGroupItem value="VezaOne Managed" className="mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#081b49]">
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full bg-[#0754ca]"
                      />
                      VezaOne Managed
                    </span>
                    <span
                      className={`text-xs ${
                        draft.stewardship === "VezaOne Managed"
                          ? "text-[#294c70]"
                          : "text-muted-foreground"
                      }`}
                    >
                      Curated by VezaOne catalog specialists.
                    </span>
                  </div>
                </label>
              </RadioGroup>

              <div className="flex flex-col gap-2">
                <Label>Profile status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: v as ManufacturerStatus,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-[var(--radius-field)] border border-[var(--border-subtle)] bg-[var(--surface-tint)]/50 px-3 py-2.5">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">
                    Featured in Popular OEMs
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Display brand card in the VezaOne homepage OEM strip.
                  </span>
                </div>
                <Switch
                  checked={Boolean(draft.featuredOnHomepage)}
                  onCheckedChange={(checked) =>
                    setDraft((prev) => ({
                      ...prev,
                      featuredOnHomepage: checked,
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <span>Assigned OEM users</span>
                <TabCount count={draft.assignedUsers.length} />
              </CardTitle>
              <CardDescription>
                Authorized brand representatives with OEM portal edit access.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {draft.assignedUsers.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  No OEM portal users assigned yet.
                </p>
              ) : (
                <div className="divide-y divide-border rounded-md border border-[#D8E6F5] bg-white">
                  {draft.assignedUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between gap-2 p-2.5"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium truncate">
                          {user.name}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums truncate">
                          {user.email} · {user.role}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${user.name}`}
                        className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() =>
                          setPendingUserRemove({
                            id: user.id,
                            name: user.name,
                            email: user.email,
                          })
                        }
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Full name"
                  />
                  <Input
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Corporate email"
                    className="tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    placeholder="Role title"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddUser}
                    className="h-10 px-3.5 whitespace-nowrap shrink-0"
                  >
                    <UserPlusIcon className="size-3.5" />
                    Assign user
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Linked Products */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
            <span>Linked catalog products</span>
            <TabCount count={linkedProducts.length} />
          </CardTitle>
          <CardDescription>
            Sample SKUs currently assigned to {draft.name} in Product Catalog.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {linkedProducts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">
              No demo registry products currently linked to {draft.name}.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-md border">
              {linkedProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium">
                      {prod.name} ({prod.model})
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      SKU: {prod.sku} · {prod.category} ·{" "}
                      {formatLifecycleLabel(prod.lifecycle)}
                    </span>
                  </div>
                  {onOpenProduct && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenProduct(prod.id)}
                      className="w-full sm:w-auto whitespace-nowrap"
                    >
                      Open product
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </form>

    <ConfirmRemoveDialog
      open={pendingUserRemove !== null}
      onOpenChange={(open) => {
        if (!open) setPendingUserRemove(null)
      }}
      title="Remove assigned user?"
      description={
        pendingUserRemove ? (
          <>
            Remove{" "}
            <span className="font-semibold text-[#081b49]">
              {pendingUserRemove.name}
            </span>{" "}
            ({pendingUserRemove.email}) from {draft.name}? They will lose access to this brand&apos;s catalog management.
          </>
        ) : (
          ""
        )
      }
      confirmLabel="Remove user"
      onConfirm={() => {
        if (!pendingUserRemove) return
        setDraft((prev) => ({
          ...prev,
          assignedUsers: prev.assignedUsers.filter(
            (u) => u.id !== pendingUserRemove.id
          ),
        }))
        setPendingUserRemove(null)
      }}
    />
    </>
  )
}

/* ==================== SUB-VIEW: CLAIM REVIEW SCREEN ==================== */

function ClaimReviewDetail({
  claim,
  logoUrl,
  onBack,
  onApprove,
  onReject,
}: {
  claim: BrandClaimRecord
  logoUrl?: string
  onBack: () => void
  onApprove: () => void
  onReject: (reason: string) => void
}) {
  const [rejectionReason, setRejectionReason] = React.useState(
    claim.rejectionReason ?? ""
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb
          items={[
            { label: "OEMs", onClick: onBack },
            { label: `Brand claim: ${claim.brandName}` },
          ]}
        />
        <div>
          <div className="flex items-center gap-3">
            <BrandLogoMark
              name={claim.brandName}
              logoUrl={logoUrl}
              size="header"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Brand claim: {claim.brandName}
            </h1>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>{claim.id}</span>
            <span aria-hidden="true">·</span>
            <span>Submitted {claim.submittedAt}</span>
            <span aria-hidden="true">·</span>
            <StatusBadge status={claim.status} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Requester & domain verification
            </CardTitle>
            <CardDescription>
              Confirm corporate email identity and submitted documentation before transferring catalog ownership.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-md border p-3">
                <span className="text-xs text-muted-foreground">Requester</span>
                <p className="text-sm font-medium mt-0.5">
                  {claim.requesterName}
                </p>
              </div>
              <div className="rounded-md border p-3">
                <span className="text-xs text-muted-foreground">
                  Corporate email
                </span>
                <p className="text-sm tabular-nums mt-0.5 truncate">
                  {claim.corporateEmail}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-md border p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-muted-foreground">
                    Domain check
                  </span>
                  <p className="text-sm font-medium mt-0.5">
                    {claim.domainMatch
                      ? "Corporate domain verified"
                      : "Manual review required"}
                  </p>
                </div>
                <GlobeIcon className="size-4 text-muted-foreground shrink-0" />
              </div>
              <div className="rounded-md border p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-muted-foreground">
                    Affected catalog scope
                  </span>
                  <p className="text-sm font-medium tabular-nums mt-0.5">
                    {claim.affectedSkus} SKUs transferred
                  </p>
                </div>
                <ShieldCheckIcon className="size-4 text-muted-foreground shrink-0" />
              </div>
            </div>

            <Separator />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-foreground">
                Submitted proof of ownership
              </span>
              <div className="rounded-md border bg-muted/30 p-3.5 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm tabular-nums font-medium">
                  <FileCheck2Icon className="size-4 text-muted-foreground shrink-0" />
                  <span className="truncate">{claim.proofFileName}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {claim.proofSummary}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 h-fit border-[#D8E6F5] bg-[#F7FAFE]">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Review decision
            </CardTitle>
            <CardDescription>
              Approving immediately flips {claim.brandName} to OEM Managed and grants the requester OEM portal stewardship.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="claim-reject-note">
                Review or rejection note (optional)
              </Label>
              <Textarea
                id="claim-reject-note"
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Add verification notes or a reason if rejecting this claim..."
                disabled={claim.status !== "Pending"}
              />
            </div>

            {claim.status === "Pending" ? (
              <div className="flex flex-col gap-2">
                <Button type="button" onClick={onApprove} className="w-full">
                  <CheckCircle2Icon className="size-4" />
                  Approve & transfer stewardship
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onReject(rejectionReason)}
                  className="w-full text-destructive hover:text-destructive"
                >
                  <XCircleIcon className="size-4" />
                  Reject claim
                </Button>
              </div>
            ) : (
              <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                This claim has already been marked as{" "}
                <strong className="text-foreground">{claim.status}</strong>.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* ==================== SUB-VIEW: BRAND GUIDELINE EDITOR ==================== */

function BrandGuidelineEditor({
  guideline,
  onBack,
  onSave,
  onDelete,
}: {
  guideline: BrandGuidelineRecord
  onBack: () => void
  onSave: (updated: BrandGuidelineRecord) => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = React.useState<BrandGuidelineRecord>(guideline)
  const [newRule, setNewRule] = React.useState("")
  const [deleteGuidelineOpen, setDeleteGuidelineOpen] = React.useState(false)
  const [pendingRuleRemove, setPendingRuleRemove] = React.useState<{
    index: number
    text: string
  } | null>(null)

  React.useEffect(() => {
    setDraft(guideline)
    setDeleteGuidelineOpen(false)
    setPendingRuleRemove(null)
  }, [guideline])

  return (
    <>
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave({ ...draft, updatedAt: "Just now" })
      }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "OEMs", onClick: onBack },
              { label: draft.title || "Asset guideline" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.title}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.version}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.scope}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteGuidelineOpen(true)}
          >
            <Trash2Icon className="size-4" />
            Delete
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm">
            <SaveIcon className="size-4" />
            Save changes
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Guideline details
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="gdl-title">Title</Label>
              <Input
                id="gdl-title"
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="gdl-ver">Version</Label>
              <Input
                id="gdl-ver"
                value={draft.version}
                className="tabular-nums"
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, version: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Scope</Label>
              <Select
                value={draft.scope}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    scope: v as BrandGuidelineRecord["scope"],
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Brand assets">Brand assets</SelectItem>
                  <SelectItem value="Technical datasheets">
                    Technical datasheets
                  </SelectItem>
                  <SelectItem value="Compliance proof">
                    Compliance proof
                  </SelectItem>
                  <SelectItem value="Catalog naming">Catalog naming</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select
                value={draft.status}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    status: v as "Published" | "Draft",
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Published">Published</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="gdl-summary">Summary</Label>
            <Textarea
              id="gdl-summary"
              rows={3}
              value={draft.summary}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, summary: e.target.value }))
              }
            />
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <Label>
              <span>Compliance rules</span>
              <TabCount count={draft.rules.length} />
            </Label>
            <div className="divide-y divide-border rounded-md border">
              {draft.rules.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 p-3 text-sm"
                >
                  <span>{rule}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove compliance rule"
                    className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() =>
                      setPendingRuleRemove({ index: idx, text: rule })
                    }
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Input
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="Add compliance rule..."
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!newRule.trim()) return
                  setDraft((prev) => ({
                    ...prev,
                    rules: [...prev.rules, newRule.trim()],
                  }))
                  setNewRule("")
                }}
                className="h-10 px-3.5 whitespace-nowrap shrink-0"
              >
                Add rule
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>

    <ConfirmRemoveDialog
      open={deleteGuidelineOpen}
      onOpenChange={setDeleteGuidelineOpen}
      title="Delete asset guideline?"
      description={`This will permanently delete "${draft.title}" (${draft.version}) and all of its compliance rules.`}
      confirmLabel="Delete guideline"
      onConfirm={() => onDelete(draft.id)}
    />

    <ConfirmRemoveDialog
      open={pendingRuleRemove !== null}
      onOpenChange={(open) => {
        if (!open) setPendingRuleRemove(null)
      }}
      title="Remove compliance rule?"
      description={
        pendingRuleRemove ? (
          <>
            Remove{" "}
            <span className="font-semibold text-[#081b49]">
              {pendingRuleRemove.text}
            </span>{" "}
            from {draft.title}?
          </>
        ) : (
          ""
        )
      }
      confirmLabel="Remove rule"
      onConfirm={() => {
        if (!pendingRuleRemove) return
        setDraft((prev) => ({
          ...prev,
          rules: prev.rules.filter((_, i) => i !== pendingRuleRemove.index),
        }))
        setPendingRuleRemove(null)
      }}
    />
    </>
  )
}

/* ==================== SUB-VIEW 4: OEM REGISTRATION REVIEW DETAIL ==================== */

function RegistrationReviewDetail({
  registration,
  onBack,
  onApprove,
  onRejectOrRequest,
}: {
  registration: BusinessRegistrationRecord
  onBack: () => void
  onApprove: () => void
  onRejectOrRequest: (
    decision: "Changes requested" | "Rejected",
    note: string
  ) => void
}) {
  const [reviewNote, setReviewNote] = React.useState(
    registration.reviewNote ?? ""
  )

  React.useEffect(() => {
    setReviewNote(registration.reviewNote ?? "")
  }, [registration])

  const isPending = registration.status === "Pending review"

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb
          items={[
            { label: "OEMs", onClick: onBack },
            { label: registration.brandName || "Registration" },
          ]}
        />
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            {registration.brandName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>{registration.id}</span>
            <span aria-hidden="true">·</span>
            <span>Submitted {registration.submittedAt}</span>
            <span aria-hidden="true">·</span>
            <StatusBadge status={registration.status} />
          </div>
        </div>
      </div>

      {/* Two clean cards mirroring the public Register your OEM form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Card 1: Company details */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
              <ClipboardCheckIcon className="size-4 text-muted-foreground" />
              Company details
            </CardTitle>
            <CardDescription>
              OEM profile fields submitted via the public Register your OEM form.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {/* Logo placeholder + brand header */}
            <div className="flex items-center gap-4 rounded-md border border-dashed bg-muted/25 p-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-md border bg-background tabular-nums text-sm font-semibold text-foreground">
                {registration.monogram}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-foreground">
                  {registration.brandName}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums truncate">
                  {registration.logoFileName || "No logo file uploaded"}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5">
                  Submitted brand logo asset
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  OEM / Brand name
                </p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.brandName}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Legal company name
                </p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.legalCompanyName}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Official website
                </p>
                <p className="text-sm tabular-nums text-foreground mt-0.5 flex items-center gap-1.5 break-all">
                  <GlobeIcon className="size-3.5 text-muted-foreground shrink-0" />
                  <span>{registration.website}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Country</p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.country}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Company email</p>
                <p className="text-sm tabular-nums text-foreground mt-0.5 break-all">
                  {registration.companyEmail}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Primary industry
                </p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.primaryIndustry}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Headquarters address
              </p>
              <p className="text-sm text-foreground mt-0.5 flex items-start gap-1.5">
                <MapPinIcon className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <span>{registration.headquartersAddress}</span>
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Company description
              </p>
              <p className="text-sm text-foreground mt-1 leading-relaxed">
                {registration.description}
              </p>
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Year established
                </p>
                <p className="text-sm font-medium tabular-nums text-foreground mt-0.5">
                  {registration.yearEstablished}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Company type</p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.companyType}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Employee count</p>
                <p className="text-sm font-medium tabular-nums text-foreground mt-0.5">
                  {registration.employeeCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Company registration number
                </p>
                <p className="text-sm tabular-nums text-foreground mt-0.5 break-all">
                  {registration.registrationNumber}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Representative details + review notes */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <UserIcon className="size-4 text-muted-foreground" />
                Representative details
              </CardTitle>
              <CardDescription>
                Primary authorized point of contact for account onboarding and verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <p className="text-xs text-muted-foreground">Contact name</p>
                  <p className="text-sm font-medium text-foreground mt-0.5">
                    {registration.contactName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Job title</p>
                  <p className="text-sm font-medium text-foreground mt-0.5">
                    {registration.jobTitle}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Corporate email
                  </p>
                  <p className="text-sm tabular-nums text-foreground mt-0.5 flex items-center gap-1.5 break-all">
                    <MailIcon className="size-3.5 text-muted-foreground shrink-0" />
                    <span>{registration.corporateEmail}</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Phone number</p>
                  <p className="text-sm tabular-nums text-foreground mt-0.5 flex items-center gap-1.5">
                    <PhoneIcon className="size-3.5 text-muted-foreground shrink-0" />
                    <span>{registration.phoneNumber}</span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Review decision
              </CardTitle>
              <CardDescription>
                Approving publishes {registration.brandName} to All OEMs. Add an optional note with your decision.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="reg-review-note">
                  Review or rejection note (optional)
                </Label>
                <Textarea
                  id="reg-review-note"
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={
                    isPending
                      ? "Add verification notes or requested changes..."
                      : "No review notes recorded."
                  }
                />
                {registration.reviewNote && (
                  <p className="text-xs text-muted-foreground">
                    Last recorded note: {registration.reviewNote}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  disabled={registration.status === "Approved"}
                  onClick={onApprove}
                  className="w-full"
                >
                  <CheckCircle2Icon className="size-4" />
                  <span>
                    {registration.status === "Approved"
                      ? "Profile published"
                      : "Approve & publish profile"}
                  </span>
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full text-destructive hover:text-destructive"
                    >
                      <XCircleIcon className="size-4" />
                      <span>Request changes / Reject</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Request changes or reject {registration.brandName}?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Choose whether to ask {registration.contactName} for updated company details or decline this registration.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="flex flex-col gap-2 py-1">
                      <Label htmlFor="reg-dialog-note">Reviewer note</Label>
                      <Textarea
                        id="reg-dialog-note"
                        rows={3}
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        placeholder="Specify missing registration proof, domain verification issues, or required corrections..."
                      />
                    </div>
                    <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-muted text-foreground hover:bg-muted/80"
                        onClick={() =>
                          onRejectOrRequest("Changes requested", reviewNote)
                        }
                      >
                        Request changes
                      </AlertDialogAction>
                      <AlertDialogAction
                        className="bg-destructive text-white hover:bg-destructive/90"
                        onClick={() =>
                          onRejectOrRequest("Rejected", reviewNote)
                        }
                      >
                        Reject application
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

