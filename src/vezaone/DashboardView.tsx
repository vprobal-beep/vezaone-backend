import * as React from "react"
import {
  ActivityIcon,
  AlertTriangleIcon,
  AppWindowIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  Columns2Icon,
  FileWarningIcon,
  FileX2Icon,
  LayoutGridIcon,
  PinIcon,
  PlusIcon,
  Rows3Icon,
  StoreIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { MetricStrip, type MetricItem } from "@/src/wireframe"
import {
  formatLifecycleLabel,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import {
  INITIAL_TECHNICAL_DOCUMENTS,
  type TrainingLinkRecord,
} from "@/src/vezaone/documents-data"
import {
  INITIAL_API_KEYS,
  type BulkExportRecord,
  type BusinessAccountRecord,
  type BusinessRegistrationRecord,
} from "@/src/vezaone/enterprise-data"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { INITIAL_AUDIT_EVENTS } from "@/src/vezaone/governance-data"
import {
  INITIAL_MANUFACTURERS,
  resolveBrandLogoUrl,
  type BrandClaimRecord,
  type ManufacturerRecord,
} from "@/src/vezaone/manufacturers-data"
import { CategoryIcon } from "@/src/vezaone/CategoryIcon"
import type { TaxonomyCategory } from "@/src/vezaone/taxonomy-data"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"

const MAX_FEATURED_SLOTS = 5
const LAYOUT_STORAGE_KEY = "vezaone_admin_dashboard_layout_v2"

type AttentionTab = "claims" | "registrations" | "lifecycle"
type DashboardLayoutId = "stacked" | "split" | "tabbed" | "bento"
type WorkspaceViewTab = "operations" | "merchandising"

interface LayoutOption {
  id: DashboardLayoutId
  label: string
  shortLabel: string
  description: string
  icon: React.ComponentType<{ className?: string }>
}

const DASHBOARD_LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: "bento",
    label: "Compact bento (Default)",
    shortLabel: "Compact bento",
    description: "Capped queues paired with live platform health and shelves.",
    icon: LayoutGridIcon,
  },
  {
    id: "stacked",
    label: "Stacked",
    shortLabel: "Stacked",
    description: "Full-width platform health and queues above featured shelves.",
    icon: Rows3Icon,
  },
  {
    id: "split",
    label: "Split command (60 / 40)",
    shortLabel: "Split command",
    description: "Queues, platform health, and audit log beside a merchandising rail.",
    icon: Columns2Icon,
  },
  {
    id: "tabbed",
    label: "Tabbed workspace",
    shortLabel: "Tabbed workspace",
    description: "Toggle cleanly between operations, platform health, and merchandising.",
    icon: AppWindowIcon,
  },
]

function readStoredLayout(): DashboardLayoutId {
  if (typeof window === "undefined") return "bento"
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY)
    if (
      raw === "stacked" ||
      raw === "split" ||
      raw === "tabbed" ||
      raw === "bento"
    ) {
      return raw
    }
  } catch {
    // Ignore storage access errors
  }
  return "bento"
}

function ViewAllLink({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center justify-center gap-1 text-xs leading-none font-semibold text-[var(--text-link)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
    >
      <span>{label}</span>
      <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </button>
  )
}

interface DashboardViewProps {
  products: VezaOneProduct[]
  setProducts: React.Dispatch<React.SetStateAction<VezaOneProduct[]>>
  categories: TaxonomyCategory[]
  trainingLinks: TrainingLinkRecord[]
  manufacturers: ManufacturerRecord[]
  claims: BrandClaimRecord[]
  registrations: BusinessRegistrationRecord[]
  businessAccounts: BusinessAccountRecord[]
  bulkExports: BulkExportRecord[]
  onOpenProduct: (productId: string) => void
  onOpenClaim: (claimId: string) => void
  onOpenRegistration: (registrationId: string) => void
  onNavigateCatalog: () => void
  onNavigateTaxonomy: () => void
  onNavigateDocuments: () => void
  onNavigateTrainingLinks: () => void
  onNavigateManufacturers: () => void
  onNavigateRegistrations: () => void
  onNavigateEnterpriseSync: () => void
  onNavigateEnterpriseExports: () => void
  onNavigateAuditLog: () => void
}

export function DashboardView({
  products,
  setProducts,
  categories,
  trainingLinks,
  manufacturers,
  claims,
  registrations,
  businessAccounts,
  bulkExports,
  onOpenProduct,
  onOpenClaim,
  onOpenRegistration,
  onNavigateCatalog,
  onNavigateTaxonomy,
  onNavigateDocuments,
  onNavigateTrainingLinks,
  onNavigateManufacturers,
  onNavigateRegistrations,
  onNavigateEnterpriseSync,
  onNavigateEnterpriseExports,
  onNavigateAuditLog,
}: DashboardViewProps) {
  const [layout, setLayout] = React.useState<DashboardLayoutId>(readStoredLayout)
  const [workspaceView, setWorkspaceView] =
    React.useState<WorkspaceViewTab>("operations")
  const [attentionTab, setAttentionTab] = React.useState<AttentionTab>("claims")
  const [pinCandidateId, setPinCandidateId] = React.useState<string>("")
  const [healthDrawerOpen, setHealthDrawerOpen] = React.useState(false)
  const attentionInboxRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, layout)
    } catch {
      // Ignore storage access errors
    }
  }, [layout])

  const focusAttentionTab = React.useCallback(
    (tab: AttentionTab) => {
      setAttentionTab(tab)
      if (layout === "tabbed") {
        setWorkspaceView("operations")
        requestAnimationFrame(() => {
          attentionInboxRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          })
        })
        return
      }
      attentionInboxRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    },
    [layout]
  )

  const activeLayoutOption =
    DASHBOARD_LAYOUT_OPTIONS.find((opt) => opt.id === layout) ??
    DASHBOARD_LAYOUT_OPTIONS[0]
  const ActiveLayoutIcon = activeLayoutOption.icon

  // Aggregated live counts across modules
  const activeProductsCount = products.filter(
    (p) => p.lifecycle === "Active"
  ).length
  const lifecycleQueue = React.useMemo(
    () =>
      products.filter(
        (p) => p.lifecycle === "In Review" || p.lifecycle === "In Progress"
      ),
    [products]
  )
  const pendingClaims = React.useMemo(
    () => claims.filter((c) => c.status === "Pending"),
    [claims]
  )
  const pendingRegistrations = React.useMemo(
    () => registrations.filter((r) => r.status === "Pending review"),
    [registrations]
  )
  const totalAttentionCount =
    pendingClaims.length + pendingRegistrations.length + lifecycleQueue.length

  const featuredProducts = React.useMemo(
    () => products.filter((p) => p.featured).slice(0, MAX_FEATURED_SLOTS),
    [products]
  )
  const unfeaturedCandidates = React.useMemo(
    () => products.filter((p) => !p.featured && p.lifecycle === "Active"),
    [products]
  )
  const popularCategories = React.useMemo(
    () => categories.filter((c) => c.featured && c.status === "Active"),
    [categories]
  )
  const pinnedTrainingLinks = React.useMemo(
    () =>
      trainingLinks
        .filter((link) => link.pinToHomepage && link.status === "Active")
        .sort(
          (a, b) =>
            (a.homepageOrder ?? Number.MAX_SAFE_INTEGER) -
            (b.homepageOrder ?? Number.MAX_SAFE_INTEGER)
        ),
    [trainingLinks]
  )
  const popularManufacturers = React.useMemo(
    () =>
      manufacturers.filter(
        (m) => m.featuredOnHomepage && m.status === "Active"
      ),
    [manufacturers]
  )

  // Live Platform Health signals (used in Compact bento layout)
  const productsMissingDatasheet = React.useMemo(
    () =>
      products.filter(
        (p) => !p.documents.some((d) => d.docType === "Technical Datasheet")
      ),
    [products]
  )
  const docsNeedingReviewCount = React.useMemo(
    () =>
      INITIAL_TECHNICAL_DOCUMENTS.filter(
        (d) => d.status === "Needs review" || d.status === "Rejected"
      ).length,
    []
  )
  const degradedAccounts = React.useMemo(
    () =>
      ENABLE_API_FEATURE
        ? businessAccounts.filter((a) => a.procurementSyncStatus === "Degraded")
        : [],
    [businessAccounts]
  )
  const degradedApiKeysCount = React.useMemo(
    () =>
      ENABLE_API_FEATURE
        ? INITIAL_API_KEYS.filter(
            (k) => k.status === "Active" && k.syncHealth === "Degraded"
          ).length
        : 0,
    []
  )
  const failedExports = React.useMemo(
    () =>
      ENABLE_API_FEATURE
        ? bulkExports.filter((exp) => exp.status === "Failed")
        : [],
    [bulkExports]
  )
  const recentAuditEvents = React.useMemo(
    () =>
      INITIAL_AUDIT_EVENTS.filter(
        (evt) =>
          evt.timestamp.toLowerCase().startsWith("today") &&
          (ENABLE_API_FEATURE || evt.category !== "API")
      ).slice(0, 4),
    []
  )
  const groupedRecentAuditEvents = React.useMemo(() => {
    const groups: {
      category: (typeof recentAuditEvents)[number]["category"]
      events: typeof recentAuditEvents
    }[] = []
    for (const evt of recentAuditEvents) {
      const existing = groups.find((g) => g.category === evt.category)
      if (existing) {
        existing.events.push(evt)
      } else {
        groups.push({ category: evt.category, events: [evt] })
      }
    }
    return groups
  }, [recentAuditEvents])

  const platformHealthStatus = React.useMemo(() => {
    const reasons: string[] = []
    if (ENABLE_API_FEATURE && degradedAccounts.length > 0) {
      reasons.push(
        `${degradedAccounts.length} ERP sync${degradedAccounts.length === 1 ? "" : "s"} failing`
      )
    }
    if (ENABLE_API_FEATURE && failedExports.length > 0) {
      reasons.push(
        `${failedExports.length} bulk export${failedExports.length === 1 ? "" : "s"} failed`
      )
    }
    if (productsMissingDatasheet.length > 0) {
      reasons.push(
        `${productsMissingDatasheet.length} product${productsMissingDatasheet.length === 1 ? "" : "s"} missing datasheets`
      )
    }
    if (docsNeedingReviewCount > 0) {
      reasons.push(
        `${docsNeedingReviewCount} document${docsNeedingReviewCount === 1 ? "" : "s"} awaiting review`
      )
    }

    if (
      ENABLE_API_FEATURE &&
      (degradedAccounts.length > 0 || failedExports.length > 0)
    ) {
      return {
        tier: "degraded" as const,
        label: "Degraded",
        tooltip: `Degraded: ${reasons.join(", ")}`,
      }
    }
    if (productsMissingDatasheet.length > 0 || docsNeedingReviewCount > 0) {
      return {
        tier: "attention" as const,
        label: "Attention needed",
        tooltip: `Attention needed: ${reasons.join(", ")}`,
      }
    }
    return {
      tier: "healthy" as const,
      label: "All healthy",
      tooltip: ENABLE_API_FEATURE
        ? "All healthy: Catalog datasheets, ERP syncs, and bulk exports are operational."
        : "All healthy: Catalog datasheets and documentation are operational.",
    }
  }, [
    degradedAccounts.length,
    failedExports.length,
    productsMissingDatasheet.length,
    docsNeedingReviewCount,
  ])

  const mfrDelta = manufacturers.length - INITIAL_MANUFACTURERS.length
  const activeManufacturersDisplay = 1240 + mfrDelta
  const oemManagedCount = manufacturers.filter(
    (m) => m.stewardship === "OEM Managed"
  ).length

  const metrics: MetricItem[] = [
    {
      id: "dash-active-products",
      label: "Active products",
      value: activeProductsCount,
      helper: `${products.length} total catalog SKUs`,
    },
    {
      id: "dash-active-mfr",
      label: "Active OEMs",
      value: activeManufacturersDisplay.toLocaleString(),
      helper: `${412 + (oemManagedCount - INITIAL_MANUFACTURERS.filter((m) => m.stewardship === "OEM Managed").length)} OEM managed`,
    },
    {
      id: "dash-pending-claims",
      label: "Pending profile claims",
      value: pendingClaims.length,
      helper: `${pendingRegistrations.length} OEM registration${pendingRegistrations.length === 1 ? "" : "s"} pending`,
      onClick: () => focusAttentionTab("claims"),
    },
    {
      id: "dash-in-review",
      label: "Products in review",
      value: lifecycleQueue.length,
      helper: "In Review & In Progress workflow items",
      onClick: () => focusAttentionTab("lifecycle"),
    },
  ]

  function moveFeaturedProduct(productId: string, direction: -1 | 1) {
    setProducts((prev) => {
      const featuredIndices = prev
        .map((p, idx) => (p.featured ? idx : -1))
        .filter((idx) => idx !== -1)
      const currentPos = featuredIndices.findIndex(
        (idx) => prev[idx].id === productId
      )
      if (currentPos === -1) return prev
      const targetPos = currentPos + direction
      if (targetPos < 0 || targetPos >= featuredIndices.length) return prev

      const idxA = featuredIndices[currentPos]
      const idxB = featuredIndices[targetPos]
      const next = [...prev]
      const temp = next[idxA]
      next[idxA] = next[idxB]
      next[idxB] = temp
      return next
    })
  }

  const [pendingRemoveFeatured, setPendingRemoveFeatured] =
    React.useState<VezaOneProduct | null>(null)

  function handleRemoveFeatured(product: VezaOneProduct) {
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, featured: false } : p))
    )
    toast.success(`Removed "${product.name}" from homepage featured products`)
  }

  function handlePinProduct() {
    if (!pinCandidateId) return
    if (featuredProducts.length >= MAX_FEATURED_SLOTS) {
      toast.error(`Maximum of ${MAX_FEATURED_SLOTS} featured products reached`)
      return
    }
    const target = products.find((p) => p.id === pinCandidateId)
    if (!target) return
    setProducts((prev) =>
      prev.map((p) => (p.id === pinCandidateId ? { ...p, featured: true } : p))
    )
    setPinCandidateId("")
    toast.success(`Pinned "${target.name}" to homepage`)
  }

  function renderAttentionInbox({
    maxItemsPerTab,
    compact = false,
    fullHeight = false,
  }: {
    maxItemsPerTab?: number
    compact?: boolean
    fullHeight?: boolean
  } = {}) {
    const visibleClaims = maxItemsPerTab
      ? pendingClaims.slice(0, maxItemsPerTab)
      : pendingClaims
    const visibleRegistrations = maxItemsPerTab
      ? pendingRegistrations.slice(0, maxItemsPerTab)
      : pendingRegistrations
    const visibleLifecycle = maxItemsPerTab
      ? lifecycleQueue.slice(0, maxItemsPerTab)
      : lifecycleQueue

    const rowPadding = "px-4"

    return (
      <Card
        ref={attentionInboxRef}
        className={`${fullHeight ? "h-full" : ""} flex flex-col pb-0 overflow-hidden scroll-mt-20 min-w-0 border-[#F2E5B5] bg-[#FFFDF2]`}
      >
        <CardHeader className="pb-1">
          <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
            <AlertTriangleIcon className="size-4 text-amber-600 shrink-0" />
            <span>Needs your attention</span>
          </CardTitle>
          <CardDescription className="mt-0.5">
            Pending approvals and workflow items requiring review.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0 flex-1 flex flex-col">
          <Tabs
            value={attentionTab}
            onValueChange={(v) => setAttentionTab(v as AttentionTab)}
            className="w-full flex-1 flex flex-col gap-0"
          >
            <div className={`${rowPadding} border-b border-[#EFE1AC]`}>
              <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
                <TabsTrigger
                  value="claims"
                  className="whitespace-nowrap shrink-0"
                >
                  <span>Profile claims</span>
                  <TabCount count={pendingClaims.length} />
                </TabsTrigger>
                <TabsTrigger
                  value="registrations"
                  className="whitespace-nowrap shrink-0"
                >
                  <span>OEM registrations</span>
                  <TabCount count={pendingRegistrations.length} />
                </TabsTrigger>
                <TabsTrigger
                  value="lifecycle"
                  className="whitespace-nowrap shrink-0"
                >
                  <span>Lifecycle queue</span>
                  <TabCount count={lifecycleQueue.length} />
                </TabsTrigger>
              </TabsList>
            </div>

            <TabDescription
              className={`${rowPadding} py-2 border-b border-[#F3E8BC]/70 bg-[#FFFDF2]`}
            >
              {attentionTab === "registrations"
                ? "New manufacturer applications awaiting review."
                : attentionTab === "lifecycle"
                  ? "Products waiting in review or active editing."
                  : "Brand ownership requests awaiting verification."}
            </TabDescription>

            {/* Tab 1: Profile claims */}
            <TabsContent value="claims" className="mt-0 flex-1 flex flex-col">
              {pendingClaims.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-10 px-4 text-center">
                  <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">No pending profile claims</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    All submitted brand stewardship claims have been reviewed.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#F3E8BC]">
                    {visibleClaims.map((claim) => {
                      const claimLogoUrl = resolveBrandLogoUrl(
                        claim.brandName,
                        manufacturers,
                        claim.manufacturerId
                      )
                      return (
                        <div
                          key={claim.id}
                          onClick={() => onOpenClaim(claim.id)}
                          className={`flex flex-col gap-3 ${rowPadding} py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FEF8DC]/75 transition-colors cursor-pointer`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {claimLogoUrl && (
                              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#E8DCA8] bg-white p-1.5 overflow-hidden">
                                <img
                                  src={claimLogoUrl}
                                  alt={`${claim.brandName} logo`}
                                  className="max-h-full max-w-full w-auto h-auto object-contain"
                                  loading="lazy"
                                />
                              </div>
                            )}
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-medium text-foreground truncate">
                                {claim.brandName}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                                <span className="tabular-nums truncate">
                                  {claim.corporateEmail}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {claim.affectedSkus} SKUs
                                </span>
                              </div>
                            </div>
                          </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto bg-white whitespace-nowrap shrink-0"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenClaim(claim.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                      )
                    })}
                  </div>
                </>
              )}
            </TabsContent>

            {/* Tab 2: Business registrations */}
            <TabsContent
              value="registrations"
              className="mt-0 flex-1 flex flex-col"
            >
              {pendingRegistrations.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-10 px-4 text-center">
                  <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">
                    No pending OEM registrations
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    All incoming company applications have been reviewed.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F3E8BC]">
                  {visibleRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      onClick={() => onOpenRegistration(reg.id)}
                      className={`flex flex-col gap-3 ${rowPadding} py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FEF8DC]/75 transition-colors cursor-pointer`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium text-foreground truncate">
                          {reg.brandName}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <span>{reg.country}</span>
                          <span aria-hidden="true">·</span>
                          <span>{reg.primaryIndustry}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums truncate">
                            {reg.corporateEmail}
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto bg-white whitespace-nowrap shrink-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenRegistration(reg.id)
                        }}
                      >
                        View details
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Tab 3: Lifecycle queue */}
            <TabsContent
              value="lifecycle"
              className="mt-0 flex-1 flex flex-col"
            >
              {lifecycleQueue.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-10 px-4 text-center">
                  <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">Lifecycle queue is clear</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    No products are waiting in In Review or In Progress.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F3E8BC]">
                  {visibleLifecycle.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => onOpenProduct(product.id)}
                      className={`flex flex-col gap-3 ${rowPadding} py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FEF8DC]/75 transition-colors cursor-pointer`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium text-foreground truncate">
                          {product.manufacturer} · {product.name}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <span className="tabular-nums">{product.sku}</span>
                          <span aria-hidden="true">·</span>
                          <span>{product.category}</span>
                          <span aria-hidden="true">·</span>
                          <StatusIndicator
                            status={product.lifecycle}
                            label={formatLifecycleLabel(product.lifecycle)}
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto bg-white whitespace-nowrap shrink-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenProduct(product.id)
                        }}
                      >
                        View details
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Unified Dynamic Footer Bar */}
            <div
              className={`mt-auto flex items-center justify-between gap-2 border-t border-[#EFE1AC] bg-[#FDF7DB]/70 ${rowPadding} py-2.5`}
            >
              <span className="text-xs text-muted-foreground tabular-nums">
                {attentionTab === "claims"
                  ? pendingClaims.length === 0
                    ? "No pending profile claims"
                    : visibleClaims.length < pendingClaims.length
                      ? `Showing top ${visibleClaims.length} of ${pendingClaims.length} pending profile claims`
                      : `Showing all ${pendingClaims.length} pending profile ${pendingClaims.length === 1 ? "claim" : "claims"}`
                  : attentionTab === "registrations"
                    ? pendingRegistrations.length === 0
                      ? "No pending OEM registrations"
                      : visibleRegistrations.length <
                          pendingRegistrations.length
                        ? `Showing top ${visibleRegistrations.length} of ${pendingRegistrations.length} pending registrations`
                        : `Showing all ${pendingRegistrations.length} pending OEM ${pendingRegistrations.length === 1 ? "registration" : "registrations"}`
                    : lifecycleQueue.length === 0
                      ? "No products waiting in review"
                      : visibleLifecycle.length < lifecycleQueue.length
                        ? `Showing top ${visibleLifecycle.length} of ${lifecycleQueue.length} products in review`
                        : `Showing all ${lifecycleQueue.length} ${lifecycleQueue.length === 1 ? "product" : "products"} in review`}
              </span>
              {attentionTab === "claims" ? (
                <ViewAllLink
                  label="View all claims"
                  onClick={onNavigateManufacturers}
                />
              ) : attentionTab === "registrations" ? (
                <ViewAllLink
                  label="View all registrations"
                  onClick={onNavigateRegistrations}
                />
              ) : (
                <ViewAllLink
                  label="View all products"
                  onClick={onNavigateCatalog}
                />
              )}
            </div>
          </Tabs>
        </CardContent>
      </Card>
    )
  }

  function renderFeaturedProductsCard({
    compact = false,
  }: { compact?: boolean } = {}) {
    return (
      <Card className="pb-0 overflow-hidden min-w-0 bg-white">
        <CardHeader
          className={
            compact
              ? "flex flex-col gap-3"
              : "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          }
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <span>Featured products</span>
                <TabCount count={featuredProducts.length} />
              </CardTitle>
              <CardDescription className="mt-0.5">
                {compact
                  ? `${featuredProducts.length} of ${MAX_FEATURED_SLOTS} homepage slots used.`
                  : `Pinned featured products shown on the VezaOne homepage (${featuredProducts.length} of ${MAX_FEATURED_SLOTS} slots used). Reorder priority or remove items below.`}
              </CardDescription>
            </div>
            {compact && (
              <ViewAllLink
                label="View all products"
                onClick={onNavigateCatalog}
              />
            )}
          </div>

          <div
            className={
              compact
                ? "flex flex-col gap-2"
                : "flex flex-wrap items-center gap-3 shrink-0"
            }
          >
            {featuredProducts.length < MAX_FEATURED_SLOTS &&
              unfeaturedCandidates.length > 0 && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
                  <Select
                    value={pinCandidateId}
                    onValueChange={setPinCandidateId}
                  >
                    <SelectTrigger
                      className={compact ? "w-full sm:flex-1" : "w-full sm:w-56"}
                    >
                      <SelectValue placeholder="Pin an active product..." />
                    </SelectTrigger>
                    <SelectContent>
                      {unfeaturedCandidates.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.manufacturer} · {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!pinCandidateId}
                    onClick={handlePinProduct}
                    className="h-10 px-3.5 whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="size-3.5" />
                    Pin product
                  </Button>
                </div>
              )}
            {!compact && (
              <ViewAllLink
                label="View all products"
                onClick={onNavigateCatalog}
              />
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0 border-t border-border">
          {featuredProducts.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              No products are pinned to the homepage yet. Select an active
              product above or toggle &ldquo;Featured on homepage&rdquo; inside
              any product editor.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {featuredProducts.map((product, idx) => (
                <div
                  key={product.id}
                  className={
                    compact
                      ? "flex flex-col gap-2.5 px-4 py-3"
                      : "flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  }
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-muted/50 text-xs font-medium text-muted-foreground tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {product.manufacturer} · {product.name}
                        </span>
                        <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[10px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                          Featured
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground truncate">
                        {product.category} · {product.productType} ·{" "}
                        <span className="tabular-nums">{product.sku}</span>
                      </span>
                    </div>
                  </div>

                  <div
                    className={`flex flex-wrap items-center gap-1.5 shrink-0 ${
                      compact ? "justify-between pl-10" : "justify-end"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={idx === 0}
                        onClick={() => moveFeaturedProduct(product.id, -1)}
                        aria-label={`Move ${product.name} up`}
                      >
                        <ArrowUpIcon className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={idx === featuredProducts.length - 1}
                        onClick={() => moveFeaturedProduct(product.id, 1)}
                        aria-label={`Move ${product.name} down`}
                      >
                        <ArrowDownIcon className="size-3.5" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="whitespace-nowrap"
                        onClick={() => onOpenProduct(product.id)}
                      >
                        View details
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                        aria-label={`Remove ${product.name} from featured products`}
                        title="Remove"
                        onClick={() => setPendingRemoveFeatured(product)}
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  function renderMerchandisingShelves({
    stacked = false,
  }: { stacked?: boolean } = {}) {
    return (
      <div
        className={
          stacked
            ? "flex flex-col gap-4"
            : "grid grid-cols-1 gap-4 lg:grid-cols-3"
        }
      >
        {/* Shelf 1: Popular categories */}
        <Card className="pb-0 flex flex-col min-w-0 bg-white">
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="font-heading text-[15px] font-semibold">
                Popular categories
              </CardTitle>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--blue)] tabular-nums whitespace-nowrap">
                <PinIcon className="size-3.5 shrink-0" />
                <span>{popularCategories.length} pinned</span>
              </span>
            </div>
            <CardDescription className="mt-0.5">
              Managed via category featured flags in Taxonomy.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              {popularCategories.slice(0, 5).map((cat) => (
                <span
                  key={cat.id}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-small)] border border-[var(--border-subtle)] bg-[var(--surface-tint)] px-2 py-1 text-xs font-normal text-[var(--text-primary)]"
                >
                  <CategoryIcon iconKey={cat.iconKey} className="size-3.5" />
                  <span>{cat.name}</span>
                </span>
              ))}
              {popularCategories.length > 5 && (
                <span className="inline-flex items-center rounded-[var(--radius-small)] px-1.5 py-1 text-xs text-[var(--text-muted)] tabular-nums">
                  +{popularCategories.length - 5} more
                </span>
              )}
            </div>
          </CardContent>
          <div className="mt-auto border-t border-[var(--border-subtle)] px-4 py-3 flex items-center justify-end">
            <ViewAllLink
              label="View all categories"
              onClick={onNavigateTaxonomy}
            />
          </div>
        </Card>

        {/* Shelf 2: Build Skills. Work Safer. */}
        <Card className="pb-0 flex flex-col min-w-0 bg-white">
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="font-heading text-[15px] font-semibold">
                Build Skills. Work Safer.
              </CardTitle>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--blue)] tabular-nums whitespace-nowrap">
                <PinIcon className="size-3.5 shrink-0" />
                <span>{pinnedTrainingLinks.length} pinned</span>
              </span>
            </div>
            <CardDescription className="mt-0.5">
              External training cards pinned in Documents & Training.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              {pinnedTrainingLinks.slice(0, 4).map((link) => (
                <span
                  key={link.id}
                  className="inline-flex items-center rounded-[var(--radius-small)] border border-[var(--border-subtle)] bg-[var(--surface-tint)] px-2 py-1 text-xs font-normal text-[var(--text-primary)]"
                >
                  {link.title}
                </span>
              ))}
              {pinnedTrainingLinks.length > 4 && (
                <span className="inline-flex items-center rounded-[var(--radius-small)] px-1.5 py-1 text-xs text-[var(--text-muted)] tabular-nums">
                  +{pinnedTrainingLinks.length - 4} more
                </span>
              )}
              {pinnedTrainingLinks.length === 0 && (
                <span className="text-xs text-[var(--text-muted)]">
                  No training links pinned yet.
                </span>
              )}
            </div>
          </CardContent>
          <div className="mt-auto border-t border-[var(--border-subtle)] px-4 py-3 flex items-center justify-end">
            <ViewAllLink
              label="View all training links"
              onClick={onNavigateTrainingLinks}
            />
          </div>
        </Card>

        {/* Shelf 3: Popular manufacturers */}
        <Card className="pb-0 flex flex-col min-w-0 bg-white">
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="font-heading text-[15px] font-semibold">
                Popular OEMs
              </CardTitle>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--blue)] tabular-nums whitespace-nowrap">
                <PinIcon className="size-3.5 shrink-0" />
                <span>{popularManufacturers.length} pinned</span>
              </span>
            </div>
            <CardDescription className="mt-0.5">
              Verified brands featured in the homepage logo strip.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 flex-1">
            <div className="flex flex-wrap gap-2">
              {popularManufacturers.slice(0, 6).map((mfr) => {
                const logoUrl =
                  mfr.logoPreviewUrl ?? resolveBrandLogoUrl(mfr.name)
                return (
                  <span
                    key={mfr.id}
                    title={mfr.name}
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-white p-1.5 text-xs font-semibold text-[var(--text-primary)] overflow-hidden"
                  >
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={mfr.name}
                        className="max-h-full max-w-full w-auto h-auto object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <span>{mfr.monogram || mfr.name.slice(0, 2).toUpperCase()}</span>
                    )}
                  </span>
                )
              })}
              {popularManufacturers.length > 6 && (
                <span className="inline-flex h-10 items-center rounded-lg px-1.5 text-xs text-[var(--text-muted)] tabular-nums">
                  +{popularManufacturers.length - 6} more
                </span>
              )}
            </div>
          </CardContent>
          <div className="mt-auto border-t border-[var(--border-subtle)] px-4 py-3 flex items-center justify-end">
            <ViewAllLink
              label="View all OEMs"
              onClick={onNavigateManufacturers}
            />
          </div>
        </Card>
      </div>
    )
  }

  function renderHomepageMerchandisingCard({
    compact = false,
    stackedShelves = false,
  }: {
    compact?: boolean
    stackedShelves?: boolean
  } = {}) {
    return (
      <Card className="overflow-hidden min-w-0 border-[#D8E6F5] bg-[#F7FAFE]">
        <CardHeader className="pb-1">
          <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
            <StoreIcon className="size-4 text-[var(--blue)] shrink-0" />
            <span>Homepage merchandising</span>
          </CardTitle>
          <CardDescription className="mt-0.5">
            {compact
              ? "Featured products and homepage shelf curation."
              : "Manage featured products, categories, training links, and brand strips shown on the public VezaOne homepage."}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2 flex flex-col gap-4">
          {renderFeaturedProductsCard({ compact })}
          {renderMerchandisingShelves({ stacked: stackedShelves })}
        </CardContent>
      </Card>
    )
  }

  function renderPlatformHealthStatusPill(side: "top" | "left" = "top") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <StatusIndicator
            status={platformHealthStatus.label}
            variant="tinted"
          />
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs text-xs">
          {platformHealthStatus.tooltip}
        </TooltipContent>
      </Tooltip>
    )
  }

  function renderPlatformHealthCard() {
    const cardToneClass =
      platformHealthStatus.tier === "degraded"
        ? "border-[#F6CDD1] bg-[#FFF5F5] hover:border-[#EDB2B8] hover:bg-[#FFECEE] focus-visible:ring-rose-500/25"
        : platformHealthStatus.tier === "attention"
          ? "border-amber-200 bg-amber-50/60 hover:border-amber-300 hover:bg-amber-50 focus-visible:ring-amber-500/25"
          : "border-emerald-200 bg-emerald-50/55 hover:border-emerald-300 hover:bg-emerald-50 focus-visible:ring-emerald-500/25"

    return (
      <Card
        role="button"
        tabIndex={0}
        onClick={() => setHealthDrawerOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            setHealthDrawerOpen(true)
          }
        }}
        aria-label="Open platform health details"
        className={`group py-0 gap-0 overflow-hidden min-w-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 ${cardToneClass}`}
      >
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-heading text-[15px] font-semibold text-foreground leading-tight">
                Platform health
              </span>
              {renderPlatformHealthStatusPill("top")}
            </div>

            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums truncate">
              {ENABLE_API_FEATURE ? (
                <>
                  <span
                    className={
                      degradedAccounts.length > 0
                        ? "font-medium text-rose-700"
                        : "text-muted-foreground"
                    }
                  >
                    {degradedAccounts.length} ERP sync
                    {degradedAccounts.length === 1 ? "" : "s"}
                  </span>
                  <span className="mx-1.5 text-muted-foreground/50">·</span>
                  <span
                    className={
                      failedExports.length > 0
                        ? "font-medium text-rose-700"
                        : "text-muted-foreground"
                    }
                  >
                    {failedExports.length} failed export
                    {failedExports.length === 1 ? "" : "s"}
                  </span>
                  <span className="mx-1.5 text-muted-foreground/50">·</span>
                </>
              ) : (
                <>
                  <span
                    className={
                      docsNeedingReviewCount > 0
                        ? "font-medium text-amber-700"
                        : "text-muted-foreground"
                    }
                  >
                    {docsNeedingReviewCount} doc
                    {docsNeedingReviewCount === 1 ? "" : "s"} awaiting review
                  </span>
                  <span className="mx-1.5 text-muted-foreground/50">·</span>
                </>
              )}
              <span
                className={
                  productsMissingDatasheet.length > 0
                    ? "font-medium text-amber-700"
                    : "text-muted-foreground"
                }
              >
                {productsMissingDatasheet.length} missing datasheet
                {productsMissingDatasheet.length === 1 ? "" : "s"}
              </span>
            </p>
          </div>

          <ChevronRightIcon
            className={`size-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
              platformHealthStatus.tier === "degraded"
                ? "text-rose-400 group-hover:text-rose-700"
                : platformHealthStatus.tier === "attention"
                  ? "text-amber-500 group-hover:text-amber-700"
                  : "text-emerald-500 group-hover:text-emerald-700"
            }`}
          />
        </div>
      </Card>
    )
  }

  function renderPlatformHealthDrawer() {
    const navigateFromDrawer = (fn: () => void) => {
      setHealthDrawerOpen(false)
      fn()
    }

    return (
      <Sheet open={healthDrawerOpen} onOpenChange={setHealthDrawerOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-md p-0 gap-0 bg-white flex flex-col"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pr-12 gap-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <SheetTitle className="font-heading text-base font-semibold">
                Platform health
              </SheetTitle>
              {renderPlatformHealthStatusPill("left")}
            </div>
            <SheetDescription className="text-xs text-muted-foreground">
              {ENABLE_API_FEATURE
                ? "Live catalog documentation, ERP syncs, and export status."
                : "Live catalog documentation and compliance review status."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3.5">
            {/* Signal 1: Products missing datasheets */}
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-white flex flex-col">
              <div className="p-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <FileWarningIcon className="size-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Products missing datasheets
                    </p>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      <span className="tabular-nums">
                        {docsNeedingReviewCount}
                      </span>{" "}
                      uploaded document
                      {docsNeedingReviewCount === 1 ? "" : "s"} awaiting review
                    </p>
                  </div>
                </div>
                <TabCount
                  count={productsMissingDatasheet.length}
                  active={productsMissingDatasheet.length === 0}
                  className={
                    productsMissingDatasheet.length > 0
                      ? "border-amber-200 bg-amber-50 font-medium text-amber-900"
                      : undefined
                  }
                />
              </div>
              <div className="border-t border-border/70 bg-[var(--surface-tint)]/35 px-4 py-2.5 flex items-center justify-end">
                <ViewAllLink
                  label="Open documents"
                  onClick={() => navigateFromDrawer(onNavigateDocuments)}
                />
              </div>
            </div>

            {ENABLE_API_FEATURE && (
              <>
                {/* Signal 2: Degraded ERP syncs */}
                <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-white flex flex-col">
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertTriangleIcon className="size-4 text-destructive shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          Degraded ERP syncs
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5 break-words">
                          {degradedAccounts.length > 0
                            ? `${degradedAccounts[0].organization} · ${degradedAccounts[0].erpConnector}`
                            : "All enterprise connectors healthy"}
                          {degradedApiKeysCount > 0 &&
                            ` (${degradedApiKeysCount} API key${degradedApiKeysCount === 1 ? "" : "s"})`}
                        </p>
                      </div>
                    </div>
                    <TabCount
                      count={degradedAccounts.length}
                      active={degradedAccounts.length === 0}
                      className={
                        degradedAccounts.length > 0
                          ? "border-rose-200 bg-rose-50 font-medium text-rose-800"
                          : undefined
                      }
                    />
                  </div>
                  <div className="border-t border-border/70 bg-[var(--surface-tint)]/35 px-4 py-2.5 flex items-center justify-end">
                    <ViewAllLink
                      label="Inspect API & sync"
                      onClick={() => navigateFromDrawer(onNavigateEnterpriseSync)}
                    />
                  </div>
                </div>

                {/* Signal 3: Failed bulk exports */}
                <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-white flex flex-col">
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <FileX2Icon className="size-4 text-rose-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          Failed bulk exports
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5 break-words">
                          {failedExports.length > 0
                            ? `${failedExports[0].name} · ${failedExports[0].lastRunAt}`
                            : "All scheduled bulk exports completed"}
                        </p>
                      </div>
                    </div>
                    <TabCount
                      count={failedExports.length}
                      active={failedExports.length === 0}
                      className={
                        failedExports.length > 0
                          ? "border-rose-200 bg-rose-50 font-medium text-rose-800"
                          : undefined
                      }
                    />
                  </div>
                  <div className="border-t border-border/70 bg-[var(--surface-tint)]/35 px-4 py-2.5 flex items-center justify-end">
                    <ViewAllLink
                      label="Inspect exports"
                      onClick={() =>
                        navigateFromDrawer(onNavigateEnterpriseExports)
                      }
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  function renderRecentAuditCard({
    fillHeight = false,
  }: { fillHeight?: boolean } = {}) {
    return (
      <Card
        className={`${fillHeight ? "flex-1" : ""} flex flex-col py-0 gap-0 overflow-hidden min-w-0 bg-white`}
      >
        <div className="px-4 py-3.5 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ActivityIcon className="size-4 text-[var(--blue)] shrink-0" />
            <h3 className="font-heading text-[15px] font-semibold text-foreground truncate">
              Recent audit activity
            </h3>
          </div>
          <TabCount count={recentAuditEvents.length} active />
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {groupedRecentAuditEvents.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              No audit activity recorded today.
            </div>
          ) : (
            groupedRecentAuditEvents.map((group) => (
              <div key={group.category} className="flex flex-col">
                <div className="px-4 pt-3 pb-1.5 flex items-center justify-between gap-2 bg-[var(--surface-tint)]/35">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--blue)] truncate">
                    {group.category}
                  </span>
                  {group.events.length > 1 && (
                    <span className="text-[10px] font-medium text-muted-foreground tabular-nums shrink-0">
                      {group.events.length}
                    </span>
                  )}
                </div>
                <div className="divide-y divide-border/60">
                  {group.events.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={onNavigateAuditLog}
                      className="w-full text-left px-4 py-2.5 flex flex-col gap-0.5 hover:bg-[var(--surface-tint)]/75 transition-colors cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[13px] font-medium text-foreground truncate min-w-0">
                          {evt.action}
                        </p>
                        <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap shrink-0">
                          {evt.timestamp}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {evt.actor} · {evt.target}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-auto border-t border-border bg-[var(--surface-tint)]/50 px-4 py-2.5 flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground tabular-nums truncate">
            Today&apos;s audit entries
          </span>
          <ViewAllLink label="View audit log" onClick={onNavigateAuditLog} />
        </div>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-7">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Dashboard
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Operational overview of live PPE catalog curation, OEM stewardship
            claims, OEM registrations, and homepage merchandising.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Layout Switcher Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="gap-2 border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:bg-[var(--surface-tint)] hover:border-[#b5cde8] aria-expanded:bg-white aria-expanded:border-[var(--blue)] aria-expanded:text-[var(--text-primary)] aria-expanded:ring-3 aria-expanded:ring-[var(--blue)]/15 whitespace-nowrap shrink-0 [&[aria-expanded=true]_[data-slot=layout-chevron]]:rotate-180"
              >
                <ActiveLayoutIcon className="size-3.5 text-[var(--blue)]" />
                <span className="text-xs leading-none font-normal text-muted-foreground">
                  Layout:
                </span>
                <span className="text-xs leading-none font-semibold text-foreground">
                  {activeLayoutOption.shortLabel}
                </span>
                <ChevronDownIcon
                  data-slot="layout-chevron"
                  className="size-3.5 text-muted-foreground transition-transform duration-150"
                />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="w-72 p-1.5">
              <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                Dashboard arrangement
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="mx-1 my-1" />
              <div className="flex flex-col gap-0.5">
                {DASHBOARD_LAYOUT_OPTIONS.map((option) => {
                  const Icon = option.icon
                  const isActive = layout === option.id
                  return (
                    <DropdownMenuItem
                      key={option.id}
                      onSelect={() => setLayout(option.id)}
                      className={`flex items-start gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2 cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[var(--surface-tint)] focus:bg-[var(--surface-tint)]"
                          : "focus:bg-[var(--surface-hover)]"
                      }`}
                    >
                      <Icon
                        className={`size-4 shrink-0 mt-0.5 ${
                          isActive ? "text-[var(--blue)]" : "text-muted-foreground"
                        }`}
                      />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span
                          className={`text-xs font-semibold leading-tight ${
                            isActive
                              ? "text-[var(--blue)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {option.label}
                        </span>
                        <span className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                          {option.description}
                        </span>
                      </div>
                      {isActive && (
                        <CheckIcon className="size-3.5 text-[var(--blue)] shrink-0 mt-0.5" />
                      )}
                    </DropdownMenuItem>
                  )
                })}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Zone 1: Clickable Blueprint KPI Strip (Shared across all 4 layouts) */}
      <MetricStrip metrics={metrics} />

      {/* Layout 1: Stacked */}
      {layout === "stacked" && (
        <>
          {renderPlatformHealthCard()}
          {renderAttentionInbox()}
          {renderHomepageMerchandisingCard()}
        </>
      )}

      {/* Layout 2: Split command (60 / 40) */}
      {layout === "split" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 min-w-0 flex flex-col gap-5">
            {renderAttentionInbox({ compact: true })}
            {renderPlatformHealthCard()}
            {renderRecentAuditCard()}
          </div>

          <div className="lg:col-span-5 min-w-0">
            {renderHomepageMerchandisingCard({
              compact: true,
              stackedShelves: true,
            })}
          </div>
        </div>
      )}

      {/* Layout 3: Tabbed workspace */}
      {layout === "tabbed" && (
        <Tabs
          value={workspaceView}
          onValueChange={(v) => setWorkspaceView(v as WorkspaceViewTab)}
          className="w-full gap-5"
        >
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger
              value="operations"
              className="whitespace-nowrap shrink-0"
            >
              <span>Operations & queues</span>
              <TabCount count={totalAttentionCount} />
            </TabsTrigger>
            <TabsTrigger
              value="merchandising"
              className="whitespace-nowrap shrink-0"
            >
              <span>Homepage merchandising</span>
              <TabCount count={featuredProducts.length} />
            </TabsTrigger>
          </TabsList>

          <TabDescription className="-mt-2">
            {workspaceView === "merchandising"
              ? "Curate featured products and promotional shelves on the storefront."
              : "System health metrics and pending items requiring admin review."}
          </TabDescription>

          <TabsContent value="operations" className="mt-0 flex flex-col gap-5">
            {renderPlatformHealthCard()}
            {renderAttentionInbox()}
          </TabsContent>

          <TabsContent value="merchandising" className="mt-0">
            {renderHomepageMerchandisingCard()}
          </TabsContent>
        </Tabs>
      )}

      {/* Layout 4: Compact bento (Default) */}
      {layout === "bento" && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-8 min-w-0 flex flex-col">
              {renderAttentionInbox({ maxItemsPerTab: 4, fullHeight: true })}
            </div>

            <div className="lg:col-span-4 min-w-0 flex flex-col gap-4">
              {renderPlatformHealthCard()}
              {renderRecentAuditCard({ fillHeight: true })}
            </div>
          </div>

          {renderHomepageMerchandisingCard()}
        </>
      )}

      {/* Right-side Platform Health Slide-Over Drawer */}
      {renderPlatformHealthDrawer()}

      <ConfirmRemoveDialog
        open={pendingRemoveFeatured !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRemoveFeatured(null)
        }}
        title="Remove from featured?"
        description={
          pendingRemoveFeatured
            ? `"${pendingRemoveFeatured.manufacturer} ${pendingRemoveFeatured.name}" will be unpinned from the homepage featured shelf. The product itself will remain in the catalog.`
            : ""
        }
        confirmLabel="Remove"
        onConfirm={() => {
          if (!pendingRemoveFeatured) return
          handleRemoveFeatured(pendingRemoveFeatured)
          setPendingRemoveFeatured(null)
        }}
      />
    </div>
  )
}
