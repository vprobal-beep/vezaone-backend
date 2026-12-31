import * as React from "react"
import {
  AlertTriangleIcon,
  AppWindowIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BarChart3Icon,
  BoxIcon,
  CheckCircle2Icon,
  CheckIcon,
  Columns2Icon,
  FactoryIcon,
  FileSearchIcon,
  HistoryIcon,
  InfoIcon,
  LayoutGridIcon,
  PinIcon,
  PlusIcon,
  RotateCcwIcon,
  Rows3Icon,
  SlidersHorizontalIcon,
  StoreIcon,
  Trash2Icon,
  UserRoundPlusIcon,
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
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import {
  formatLifecycleLabel,
  type ProductLifecycleStatus,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import { parseMixedDate } from "@/src/vezaone/configurable-table"
import { CategoryIcon } from "@/src/vezaone/CategoryIcon"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import type { TrainingLinkRecord } from "@/src/vezaone/documents-data"
import type {
  BulkExportRecord,
  BusinessAccountRecord,
  BusinessRegistrationRecord,
} from "@/src/vezaone/enterprise-data"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { INITIAL_AUDIT_EVENTS } from "@/src/vezaone/governance-data"
import {
  INITIAL_MANUFACTURERS,
  resolveBrandLogoUrl,
  type BrandClaimRecord,
  type ManufacturerRecord,
} from "@/src/vezaone/manufacturers-data"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import type {
  CategoryIconKey,
  TaxonomyCategory,
} from "@/src/vezaone/taxonomy-data"

const MAX_FEATURED_SLOTS = 5
const DASHBOARD_PREFS_STORAGE_KEY = "vezaone_admin_dashboard_prefs_v3"

const LIFECYCLE_SERIES_CONFIG: Array<{
  status: ProductLifecycleStatus
  label: string
  color: string
  dotClass: string
}> = [
  {
    status: "Active",
    label: "Active",
    color: "#0754ca",
    dotClass: "bg-[#0754ca]",
  },
  {
    status: "In Review",
    label: "In review",
    color: "#ffc400",
    dotClass: "bg-[#ffc400]",
  },
  {
    status: "In Progress",
    label: "In progress",
    color: "#f97316",
    dotClass: "bg-[#f97316]",
  },
  {
    status: "Approved",
    label: "Approved",
    color: "#10b981",
    dotClass: "bg-[#10b981]",
  },
  {
    status: "Draft",
    label: "Draft",
    color: "#7cb3f5",
    dotClass: "bg-[#7cb3f5]",
  },
  {
    status: "Deprecated",
    label: "Deprecated",
    color: "#8b5cf6",
    dotClass: "bg-[#8b5cf6]",
  },
  {
    status: "Obsolete",
    label: "Obsolete",
    color: "#64748b",
    dotClass: "bg-[#64748b]",
  },
  {
    status: "Rejected",
    label: "Rejected",
    color: "#e11d48",
    dotClass: "bg-[#e11d48]",
  },
  {
    status: "Archived",
    label: "Archived",
    color: "#94a3b8",
    dotClass: "bg-[#94a3b8]",
  },
]

type AttentionTab = "claims" | "registrations" | "lifecycle"
type DashboardLayoutId = "bento" | "stacked" | "split" | "tabbed"
type WorkspaceViewTab = "operations" | "merchandising"
type DashboardWidgetKey =
  | "kpis"
  | "attention"
  | "lifecycle"
  | "completeness"
  | "audit"
  | "merchandising"

interface DashboardPreferences {
  layout: DashboardLayoutId
  visibleWidgets: Record<DashboardWidgetKey, boolean>
}

const DEFAULT_WIDGET_VISIBILITY: Record<DashboardWidgetKey, boolean> = {
  kpis: true,
  attention: true,
  lifecycle: true,
  completeness: true,
  audit: true,
  merchandising: true,
}

const DEFAULT_DASHBOARD_PREFS: DashboardPreferences = {
  layout: "bento",
  visibleWidgets: { ...DEFAULT_WIDGET_VISIBILITY },
}

const WIDGET_SETTINGS_ITEMS: Array<{
  key: DashboardWidgetKey
  label: string
  description: string
}> = [
  {
    key: "kpis",
    label: "KPI summary cards",
    description: "Active products, active OEMs, claims, and review queue counts.",
  },
  {
    key: "attention",
    label: "Needs your attention",
    description: "Tabbed queue for profile claims, OEM registrations, and lifecycle.",
  },
  {
    key: "lifecycle",
    label: "Product lifecycle",
    description: "Donut breakdown of Active, In review, Draft, and other statuses.",
  },
  {
    key: "completeness",
    label: "Catalog completeness",
    description: "Documentation and specification readiness across leading categories.",
  },
  {
    key: "audit",
    label: "Recent audit activity",
    description: "Latest governance, stewardship, and lifecycle actions timeline.",
  },
  {
    key: "merchandising",
    label: "Homepage merchandising",
    description: "Featured product thumbnails and homepage slot summary counts.",
  },
]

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
    description: "Balanced 3-row command grid with queues, lifecycle, and insights.",
    icon: LayoutGridIcon,
  },
  {
    id: "stacked",
    label: "Stacked",
    shortLabel: "Stacked",
    description: "Full-width approval queues above summary metrics and featured shelves.",
    icon: Rows3Icon,
  },
  {
    id: "split",
    label: "Split command (60 / 40)",
    shortLabel: "Split command",
    description: "Queues, completeness, and audit log beside a merchandising rail.",
    icon: Columns2Icon,
  },
  {
    id: "tabbed",
    label: "Tabbed workspace",
    shortLabel: "Tabbed workspace",
    description: "Toggle cleanly between operations queues and homepage merchandising.",
    icon: AppWindowIcon,
  },
]

function readStoredPrefs(): DashboardPreferences {
  if (typeof window === "undefined") {
    return {
      layout: DEFAULT_DASHBOARD_PREFS.layout,
      visibleWidgets: { ...DEFAULT_WIDGET_VISIBILITY },
    }
  }
  try {
    const raw = window.localStorage.getItem(DASHBOARD_PREFS_STORAGE_KEY)
    if (!raw) {
      return {
        layout: DEFAULT_DASHBOARD_PREFS.layout,
        visibleWidgets: { ...DEFAULT_WIDGET_VISIBILITY },
      }
    }
    const parsed = JSON.parse(raw) as Partial<DashboardPreferences>
    const validLayout =
      parsed.layout === "bento" ||
      parsed.layout === "stacked" ||
      parsed.layout === "split" ||
      parsed.layout === "tabbed"
        ? parsed.layout
        : "bento"
    const visibleWidgets: Record<DashboardWidgetKey, boolean> = {
      ...DEFAULT_WIDGET_VISIBILITY,
    }
    if (parsed.visibleWidgets && typeof parsed.visibleWidgets === "object") {
      for (const item of WIDGET_SETTINGS_ITEMS) {
        if (typeof parsed.visibleWidgets[item.key] === "boolean") {
          visibleWidgets[item.key] = parsed.visibleWidgets[item.key] as boolean
        }
      }
    }
    return { layout: validLayout, visibleWidgets }
  } catch {
    return {
      layout: DEFAULT_DASHBOARD_PREFS.layout,
      visibleWidgets: { ...DEFAULT_WIDGET_VISIBILITY },
    }
  }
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

function BrandLogoThumb({
  logoUrl,
  brandName,
  className = "size-9",
}: {
  logoUrl?: string
  brandName: string
  className?: string
}) {
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => {
    setFailed(false)
  }, [logoUrl])

  const initials = brandName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || brandName.slice(0, 2).toUpperCase()

  return (
    <div
      className={`${className} shrink-0 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-white p-1 flex items-center justify-center overflow-hidden`}
    >
      {logoUrl && !failed ? (
        <img
          src={logoUrl}
          alt={`${brandName} logo`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-h-full max-w-full w-auto h-auto object-contain"
        />
      ) : (
        <span className="text-[11px] font-semibold text-[var(--text-secondary)] tracking-tight select-none">
          {initials}
        </span>
      )}
    </div>
  )
}

function ProductLandscapeThumb({
  product,
  categoryIconKey,
  onClick,
}: {
  product: VezaOneProduct
  categoryIconKey: CategoryIconKey
  onClick: () => void
}) {
  const primaryPhoto =
    product.photos.find((ph) => ph.isPrimary) ?? product.photos[0]
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    setFailed(false)
  }, [primaryPhoto?.url])

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${product.manufacturer} · ${product.name}`}
      className="group relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-tint)] text-left transition-all hover:border-[#9dc0ea] hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/35 cursor-pointer"
    >
      {primaryPhoto?.url && !failed ? (
        <img
          src={primaryPhoto.url}
          alt={`${product.manufacturer} ${product.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#f4f9fc] to-[#e6f0fb] px-2 text-center">
          <CategoryIcon
            iconKey={categoryIconKey}
            className="size-5 text-[var(--blue)] shrink-0"
          />
          <span className="max-w-full truncate text-[10px] font-medium text-[var(--text-secondary)]">
            {product.model || product.sku}
          </span>
        </div>
      )}
    </button>
  )
}

function ProductSmallSquareThumb({
  product,
  categoryIconKey,
}: {
  product: VezaOneProduct
  categoryIconKey: CategoryIconKey
}) {
  const primaryPhoto =
    product.photos.find((ph) => ph.isPrimary) ?? product.photos[0]
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    setFailed(false)
  }, [primaryPhoto?.url])

  return (
    <div className="size-9 shrink-0 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-tint)] flex items-center justify-center overflow-hidden">
      {primaryPhoto?.url && !failed ? (
        <img
          src={primaryPhoto.url}
          alt={`${product.manufacturer} ${product.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <CategoryIcon
          iconKey={categoryIconKey}
          className="size-4 text-[var(--blue)]"
        />
      )}
    </div>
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
  onNavigateCatalogLifecycle?: (status: ProductLifecycleStatus) => void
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
  onOpenProduct,
  onOpenClaim,
  onOpenRegistration,
  onNavigateCatalog,
  onNavigateCatalogLifecycle,
  onNavigateTaxonomy,
  onNavigateTrainingLinks,
  onNavigateManufacturers,
  onNavigateRegistrations,
  onNavigateAuditLog,
}: DashboardViewProps) {
  const [prefs, setPrefs] = React.useState<DashboardPreferences>(readStoredPrefs)
  const [workspaceView, setWorkspaceView] =
    React.useState<WorkspaceViewTab>("operations")
  const [attentionTab, setAttentionTab] = React.useState<AttentionTab>("claims")
  const [hoveredLifecycleStatus, setHoveredLifecycleStatus] = React.useState<
    ProductLifecycleStatus | null
  >(null)
  const [focusedLifecycleStatus, setFocusedLifecycleStatus] = React.useState<
    ProductLifecycleStatus | null
  >(null)
  const [pinCandidateId, setPinCandidateId] = React.useState<string>("")
  const [customizeOpen, setCustomizeOpen] = React.useState(false)
  const [merchandisingModalOpen, setMerchandisingModalOpen] =
    React.useState(false)
  const [pendingRemoveFeatured, setPendingRemoveFeatured] =
    React.useState<VezaOneProduct | null>(null)
  const attentionInboxRef = React.useRef<HTMLDivElement | null>(null)

  const layout = prefs.layout
  const visibleWidgets = prefs.visibleWidgets

  React.useEffect(() => {
    try {
      window.localStorage.setItem(
        DASHBOARD_PREFS_STORAGE_KEY,
        JSON.stringify(prefs)
      )
    } catch {
      // Ignore storage access errors
    }
  }, [prefs])

  const setLayout = React.useCallback((nextLayout: DashboardLayoutId) => {
    setPrefs((prev) => ({ ...prev, layout: nextLayout }))
  }, [])

  const toggleWidgetVisibility = React.useCallback(
    (key: DashboardWidgetKey, checked: boolean) => {
      setPrefs((prev) => ({
        ...prev,
        visibleWidgets: {
          ...prev.visibleWidgets,
          [key]: checked,
        },
      }))
    },
    []
  )

  const resetDashboardPrefs = React.useCallback(() => {
    setPrefs({
      layout: DEFAULT_DASHBOARD_PREFS.layout,
      visibleWidgets: { ...DEFAULT_WIDGET_VISIBILITY },
    })
    toast.success("Dashboard widgets and layout reset to defaults")
  }, [])

  const focusAttentionTab = React.useCallback(
    (tab: AttentionTab) => {
      setAttentionTab(tab)
      if (!prefs.visibleWidgets.attention) {
        setPrefs((prev) => ({
          ...prev,
          visibleWidgets: { ...prev.visibleWidgets, attention: true },
        }))
      }
      if (layout === "tabbed") {
        setWorkspaceView("operations")
      }
      requestAnimationFrame(() => {
        attentionInboxRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        })
      })
    },
    [layout, prefs.visibleWidgets.attention]
  )

  const categoryIconLookup = React.useMemo(() => {
    const map = new Map<string, CategoryIconKey>()
    for (const cat of categories) {
      map.set(cat.name, cat.iconKey)
    }
    return map
  }, [categories])

  // Aggregated live counts across modules
  const activeProductsCount = React.useMemo(
    () => products.filter((p) => p.lifecycle === "Active").length,
    [products]
  )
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

  const recentAuditEvents = React.useMemo(
    () =>
      INITIAL_AUDIT_EVENTS.filter(
        (evt) => ENABLE_API_FEATURE || evt.category !== "API"
      ).slice(0, 4),
    []
  )
  const latestThreeAuditEvents = React.useMemo(
    () => recentAuditEvents.slice(0, 3),
    [recentAuditEvents]
  )

  // Product lifecycle donut distribution across distinct real statuses
  const lifecycleSummary = React.useMemo(() => {
    const total = products.length
    const countsByStatus = new Map<ProductLifecycleStatus, number>()
    for (const product of products) {
      countsByStatus.set(
        product.lifecycle,
        (countsByStatus.get(product.lifecycle) ?? 0) + 1
      )
    }

    const items: Array<{
      status: ProductLifecycleStatus
      label: string
      count: number
      shareLabel: string
      color: string
      dotClass: string
    }> = []

    const configuredStatuses = new Set<ProductLifecycleStatus>()
    for (const cfg of LIFECYCLE_SERIES_CONFIG) {
      configuredStatuses.add(cfg.status)
      const count = countsByStatus.get(cfg.status) ?? 0
      if (count > 0) {
        items.push({
          status: cfg.status,
          label: cfg.label,
          count,
          shareLabel:
            total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0.0%",
          color: cfg.color,
          dotClass: cfg.dotClass,
        })
      }
    }

    // Defensive fallback if an unexpected status value appears at runtime
    for (const [status, count] of countsByStatus.entries()) {
      if (!configuredStatuses.has(status) && count > 0) {
        items.push({
          status,
          label: status,
          count,
          shareLabel:
            total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0.0%",
          color: "#94a3b8",
          dotClass: "bg-slate-400",
        })
      }
    }

    return { total, items }
  }, [products])

  // Truthful monthly footer metrics computed from distinct product IDs
  const lifecycleMonthlyFooter = React.useMemo(() => {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth()
    const updatedProductIds = new Set<string>()

    for (const product of products) {
      const parsedMs = parseMixedDate(product.updatedAt, now)
      if (parsedMs === null) continue
      const dt = new Date(parsedMs)
      if (dt.getFullYear() === currentYear && dt.getMonth() === currentMonth) {
        updatedProductIds.add(product.id)
      }
    }

    return [
      {
        key: "added",
        label: "Added this month",
        value: null as number | null,
        unavailableReason:
          "Unavailable: catalog product records do not store a creation timestamp or creation event log.",
      },
      {
        key: "published",
        label: "Published this month",
        value: null as number | null,
        unavailableReason:
          "Unavailable: catalog product records do not store a publication timestamp or status-transition log.",
      },
      {
        key: "updated",
        label: "Updated this month",
        value: updatedProductIds.size,
        unavailableReason: undefined as string | undefined,
      },
    ]
  }, [products])

  // Catalog completeness per category from live product data
  const categoryCompletenessTop4 = React.useMemo(() => {
    const grouped = new Map<string, VezaOneProduct[]>()
    for (const product of products) {
      const list = grouped.get(product.category) ?? []
      list.push(product)
      grouped.set(product.category, list)
    }

    const rows: Array<{
      id: string
      name: string
      percent: number
      skuCount: number
      linkedProducts: number
    }> = []

    for (const cat of categories) {
      if (cat.status !== "Active") continue
      const catProducts = grouped.get(cat.name) ?? []
      if (catProducts.length === 0) continue

      let totalScore = 0
      for (const p of catProducts) {
        let score = 0
        if (p.photos.length > 0) score += 25
        if (p.documents.some((d) => d.docType === "Technical Datasheet")) {
          score += 25
        }
        if (p.complianceStandards.some((c) => c.status === "Verified")) {
          score += 25
        }
        if (
          Object.keys(p.specValues).length >= 3 &&
          p.summary.trim().length > 0
        ) {
          score += 25
        }
        totalScore += score
      }

      rows.push({
        id: cat.id,
        name: cat.name,
        percent: Math.round(totalScore / catProducts.length),
        skuCount: catProducts.length,
        linkedProducts: cat.linkedProducts,
      })
    }

    return rows
      .sort(
        (a, b) =>
          b.linkedProducts - a.linkedProducts ||
          b.skuCount - a.skuCount ||
          b.percent - a.percent
      )
      .slice(0, 4)
  }, [categories, products])

  const mfrDelta = manufacturers.length - INITIAL_MANUFACTURERS.length
  const activeManufacturersDisplay = 1240 + mfrDelta
  const oemManagedCount = manufacturers.filter(
    (m) => m.stewardship === "OEM Managed"
  ).length

  const kpiCards: Array<{
    id: string
    label: string
    value: string | number
    helper: string
    icon: React.ComponentType<{ className?: string }>
    onClick?: () => void
  }> = [
    {
      id: "dash-active-products",
      label: "Active products",
      value: activeProductsCount,
      helper: `${products.length} total catalog SKUs`,
      icon: BoxIcon,
    },
    {
      id: "dash-active-mfr",
      label: "Active OEMs",
      value: activeManufacturersDisplay.toLocaleString(),
      helper: `${412 + (oemManagedCount - INITIAL_MANUFACTURERS.filter((m) => m.stewardship === "OEM Managed").length)} OEM managed`,
      icon: FactoryIcon,
    },
    {
      id: "dash-pending-claims",
      label: "Pending profile claims",
      value: pendingClaims.length,
      helper: `${pendingRegistrations.length} OEM registration${pendingRegistrations.length === 1 ? "" : "s"} pending`,
      icon: UserRoundPlusIcon,
      onClick: () => focusAttentionTab("claims"),
    },
    {
      id: "dash-in-review",
      label: "Products in review",
      value: lifecycleQueue.length,
      helper: "In Review & In Progress items",
      icon: FileSearchIcon,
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

  function renderDashboardKpiStrip() {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((metric) => {
          const Icon = metric.icon
          const isInteractive = Boolean(metric.onClick)
          return (
            <div
              key={metric.id}
              role={isInteractive ? "button" : undefined}
              tabIndex={isInteractive ? 0 : undefined}
              onClick={metric.onClick}
              onKeyDown={
                isInteractive
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        metric.onClick?.()
                      }
                    }
                  : undefined
              }
              className={`relative rounded-[var(--radius-card)] border border-[#D8E6F5] kpi-blueprint-grid px-4 py-3.5 transition-all duration-150 hover:border-[#9dc0ea] hover:shadow-[var(--shadow-card-hover)] ${
                isInteractive
                  ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/40"
                  : ""
              }`}
            >
              {/* Corner blueprint marks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 size-2.5 border-t-[1.5px] border-l-[1.5px] border-[#1D4ED8]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 size-2.5 border-t-[1.5px] border-r-[1.5px] border-[#1D4ED8]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 size-2.5 border-b-[1.5px] border-l-[1.5px] border-[#1D4ED8]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 size-2.5 border-b-[1.5px] border-r-[1.5px] border-[#1D4ED8]/80"
              />

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                    {metric.label}
                  </p>
                  <p className="mt-1 font-heading text-[26px] font-bold leading-tight tracking-tight text-[var(--blue)] tabular-nums">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums truncate">
                    {metric.helper}
                  </p>
                </div>
                <Icon className="size-8 stroke-[1.35] text-[var(--blue)] shrink-0" />
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  function renderAttentionInbox({
    maxItemsPerTab,
    fullHeight = false,
  }: {
    maxItemsPerTab?: number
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

    return (
      <Card
        ref={attentionInboxRef}
        className={`${fullHeight ? "h-full" : ""} flex flex-col py-0 gap-0 overflow-hidden rounded-[var(--radius-card)] border-[#EFE1AC] bg-white scroll-mt-20 min-w-0`}
      >
        <Tabs
          value={attentionTab}
          onValueChange={(v) => setAttentionTab(v as AttentionTab)}
          className="w-full flex-1 flex flex-col gap-0"
        >
          <div className="border-b border-[#EFE1AC] bg-[#FFFDF2]">
            <div className="px-4 pt-3.5 pb-1 flex items-center justify-between gap-2">
              <h2 className="font-heading text-[15px] font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <AlertTriangleIcon className="size-4 text-amber-600 shrink-0" />
                <span>Needs your attention</span>
              </h2>
            </div>

            <div className="px-4">
              <TabsList className="flex-wrap h-auto w-full justify-start border-b-0 -mb-px gap-3 sm:gap-5 min-h-0">
                <TabsTrigger
                  value="claims"
                  className="min-h-10 py-2.5 px-1 text-[13px] whitespace-nowrap shrink-0"
                >
                  <span>Profile claims</span>
                  <TabCount count={pendingClaims.length} />
                </TabsTrigger>
                <TabsTrigger
                  value="registrations"
                  className="min-h-10 py-2.5 px-1 text-[13px] whitespace-nowrap shrink-0"
                >
                  <span>OEM registrations</span>
                  <TabCount count={pendingRegistrations.length} />
                </TabsTrigger>
                <TabsTrigger
                  value="lifecycle"
                  className="min-h-10 py-2.5 px-1 text-[13px] whitespace-nowrap shrink-0"
                >
                  <span>Lifecycle queue</span>
                  <TabCount count={lifecycleQueue.length} />
                </TabsTrigger>
              </TabsList>
            </div>
          </div>
          {/* Tab 1: Profile claims */}
          <TabsContent value="claims" className="mt-0 flex-1 flex flex-col bg-white">
            {pendingClaims.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 px-4 text-center">
                <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">No pending profile claims</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All submitted brand stewardship claims have been reviewed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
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
                      className="flex flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between bg-white hover:bg-[var(--surface-tint)]/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <BrandLogoThumb
                          logoUrl={claimLogoUrl}
                          brandName={claim.brandName}
                        />
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                            {claim.brandName}
                          </span>
                          <span className="text-xs text-[var(--text-muted)] truncate">
                            {claim.requesterName} · {claim.corporateEmail}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-12 sm:pl-0">
                        <span className="w-20 sm:text-right text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {claim.affectedSkus} SKUs
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="bg-white whitespace-nowrap shrink-0"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenClaim(claim.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: OEM registrations */}
          <TabsContent
            value="registrations"
            className="mt-0 flex-1 flex flex-col bg-white"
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
              <div className="divide-y divide-[var(--border-subtle)]">
                {visibleRegistrations.map((reg) => {
                  const regLogoUrl = resolveBrandLogoUrl(
                    reg.brandName,
                    manufacturers
                  )
                  return (
                    <div
                      key={reg.id}
                      onClick={() => onOpenRegistration(reg.id)}
                      className="flex flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between bg-white hover:bg-[var(--surface-tint)]/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <BrandLogoThumb
                          logoUrl={regLogoUrl}
                          brandName={reg.brandName}
                        />
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                            {reg.brandName}
                          </span>
                          <span className="text-xs text-[var(--text-muted)] truncate">
                            {reg.contactName} · {reg.corporateEmail}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-12 sm:pl-0">
                        <span className="max-w-28 sm:text-right text-xs text-[var(--text-muted)] truncate whitespace-nowrap">
                          {reg.country}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="bg-white whitespace-nowrap shrink-0"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenRegistration(reg.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* Tab 3: Lifecycle queue */}
          <TabsContent
            value="lifecycle"
            className="mt-0 flex-1 flex flex-col bg-white"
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
              <div className="divide-y divide-[var(--border-subtle)]">
                {visibleLifecycle.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => onOpenProduct(product.id)}
                    className="flex flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between bg-white hover:bg-[var(--surface-tint)]/55 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <ProductSmallSquareThumb
                        product={product}
                        categoryIconKey={
                          categoryIconLookup.get(product.category) ?? "package"
                        }
                      />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                          {product.manufacturer} · {product.name}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] truncate tabular-nums">
                          {product.sku} · {product.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-12 sm:pl-0">
                      <StatusIndicator
                        status={product.lifecycle}
                        label={formatLifecycleLabel(product.lifecycle)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="bg-white whitespace-nowrap shrink-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenProduct(product.id)
                        }}
                      >
                        View details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Slim Footer Bar */}
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-tint)]/65 px-4 py-2.5">
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {attentionTab === "claims"
                ? pendingClaims.length === 0
                  ? "No pending claims"
                  : `Showing ${visibleClaims.length} of ${pendingClaims.length} pending claims`
                : attentionTab === "registrations"
                  ? pendingRegistrations.length === 0
                    ? "No pending registrations"
                    : `Showing ${visibleRegistrations.length} of ${pendingRegistrations.length} registrations`
                  : lifecycleQueue.length === 0
                    ? "No products in review"
                    : `Showing ${visibleLifecycle.length} of ${lifecycleQueue.length} items`}
            </span>
            {attentionTab === "claims" ? (
              <ViewAllLink
                label="View all"
                onClick={onNavigateManufacturers}
              />
            ) : attentionTab === "registrations" ? (
              <ViewAllLink
                label="View all"
                onClick={onNavigateRegistrations}
              />
            ) : (
              <ViewAllLink label="View all" onClick={onNavigateCatalog} />
            )}
          </div>
        </Tabs>
      </Card>
    )
  }

  function renderProductLifecycleCard() {
    const cx = 100
    const cy = 100
    const ringR = 95.5
    const strokeWidth = 4.5
    const gapPx = 3
    const centerGapRad = (gapPx + strokeWidth) / ringR
    const minArcSpan = 0.002
    const insideLabelMinAngle = 0.9
    const labelR = ringR * 0.53

    const openLifecycleInCatalog = (status: ProductLifecycleStatus) => {
      if (onNavigateCatalogLifecycle) {
        onNavigateCatalogLifecycle(status)
      } else {
        onNavigateCatalog()
      }
    }

    const total = lifecycleSummary.total
    const items = lifecycleSummary.items
    const isSingleSlice = items.length === 1

    const defaultHighlightStatus =
      items.find((item) => item.status === "Active")?.status ??
      items[0]?.status ??
      null
    const highlightedStatus =
      hoveredLifecycleStatus ?? focusedLifecycleStatus ?? defaultHighlightStatus

    let cursorAngle = -Math.PI / 2
    const segments = items.map((seg) => {
      const fraction = total > 0 ? seg.count / total : 0
      const rawSpan = fraction * Math.PI * 2
      const rawStart = cursorAngle
      const rawEnd = cursorAngle + rawSpan
      const midAngle = rawStart + rawSpan / 2
      cursorAngle = rawEnd

      const sx1 = cx + ringR * Math.cos(rawStart)
      const sy1 = cy + ringR * Math.sin(rawStart)
      const sx2 = cx + ringR * Math.cos(rawEnd)
      const sy2 = cy + ringR * Math.sin(rawEnd)
      const sectorLargeArc = rawSpan > Math.PI ? 1 : 0
      const sectorPath = `M ${cx} ${cy} L ${sx1.toFixed(3)} ${sy1.toFixed(
        3
      )} A ${ringR} ${ringR} 0 ${sectorLargeArc} 1 ${sx2.toFixed(
        3
      )} ${sy2.toFixed(3)} Z`

      let drawStart = rawStart
      let drawEnd = rawEnd
      if (!isSingleSlice) {
        const availableSpan = rawSpan - centerGapRad
        if (availableSpan >= minArcSpan) {
          drawStart = rawStart + centerGapRad / 2
          drawEnd = rawEnd - centerGapRad / 2
        } else {
          drawStart = midAngle - minArcSpan / 2
          drawEnd = midAngle + minArcSpan / 2
        }
      }
      const drawSpan = Math.max(minArcSpan, drawEnd - drawStart)
      const ax1 = cx + ringR * Math.cos(drawStart)
      const ay1 = cy + ringR * Math.sin(drawStart)
      const ax2 = cx + ringR * Math.cos(drawEnd)
      const ay2 = cy + ringR * Math.sin(drawEnd)
      const arcLargeFlag = drawSpan > Math.PI ? 1 : 0
      const arcPath = `M ${ax1.toFixed(3)} ${ay1.toFixed(
        3
      )} A ${ringR} ${ringR} 0 ${arcLargeFlag} 1 ${ax2.toFixed(3)} ${ay2.toFixed(
        3
      )}`

      const fitsInside = isSingleSlice || rawSpan >= insideLabelMinAngle
      const labelX = isSingleSlice ? cx : cx + labelR * Math.cos(midAngle)
      const labelY = isSingleSlice ? cy : cy + labelR * Math.sin(midAngle)

      // Position narrow-slice callout smoothly in open white chart interior opposite the narrow wedge
      const tooltipXPct = 50 - Math.cos(midAngle) * 8
      const tooltipYPct = 50 - Math.sin(midAngle) * 10

      return {
        ...seg,
        rawSpan,
        midAngle,
        sectorPath,
        arcPath,
        fitsInside,
        labelX,
        labelY,
        tooltipXPct,
        tooltipYPct,
      }
    })

    return (
      <Card className="h-full flex-1 flex flex-col py-0 gap-0 overflow-hidden rounded-[var(--radius-card)] border-[var(--border-subtle)] bg-white min-w-0">
        <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-tint)] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BoxIcon className="size-4 text-[var(--blue)] shrink-0" />
            <h2 className="font-heading text-sm font-semibold text-[var(--text-primary)] truncate">
              Product lifecycle
            </h2>
          </div>
          <ViewAllLink label="View catalog" onClick={onNavigateCatalog} />
        </div>

        <div className="px-4 py-3 flex-1 flex flex-col md:flex-row items-center gap-4 md:gap-5 min-w-0">
          {total === 0 ? (
            <div className="w-full py-8 text-center text-xs text-[var(--text-muted)]">
              No catalog products recorded yet.
            </div>
          ) : (
            <>
              {/* Left (~40%): Segmented Circular Outline + Single Highlighted Wedge */}
              <div className="w-full md:w-[40%] shrink-0 flex items-center justify-center">
                <div
                  onMouseLeave={() => setHoveredLifecycleStatus(null)}
                  className="relative w-[190px] sm:w-[196px] md:w-full md:max-w-[198px] aspect-square flex items-center justify-center"
                >
                  <svg
                    viewBox="0 0 200 200"
                    className="size-full"
                    role="img"
                    aria-label={`Product lifecycle breakdown across ${total} total products`}
                  >
                    <desc>
                      {segments
                        .map(
                          (seg) =>
                            `${seg.label}: ${seg.count} products (${seg.shareLabel})`
                        )
                        .join(", ")}
                    </desc>

                    {/* Layer 1: Exact proportional hit & highlight wedges */}
                    <g>
                      {segments.map((seg) => {
                        const isHighlighted = highlightedStatus === seg.status
                        if (isSingleSlice) {
                          return (
                            <circle
                              key={seg.status}
                              cx={cx}
                              cy={cy}
                              r={ringR}
                              fill={seg.color}
                              fillOpacity={isHighlighted ? 0.18 : 0}
                              stroke="none"
                              onMouseEnter={() =>
                                setHoveredLifecycleStatus(seg.status)
                              }
                              onClick={() => openLifecycleInCatalog(seg.status)}
                              className="cursor-pointer transition-[fill-opacity] duration-[250ms] ease-out motion-reduce:transition-none"
                            />
                          )
                        }
                        return (
                          <path
                            key={seg.status}
                            d={seg.sectorPath}
                            fill={seg.color}
                            fillOpacity={isHighlighted ? 0.18 : 0}
                            stroke="none"
                            onMouseEnter={() =>
                              setHoveredLifecycleStatus(seg.status)
                            }
                            onClick={() => openLifecycleInCatalog(seg.status)}
                            className="cursor-pointer transition-[fill-opacity] duration-[250ms] ease-out motion-reduce:transition-none"
                          />
                        )
                      })}
                    </g>

                    {/* Layer 2: Thin segmented circular outline */}
                    <g pointerEvents="none">
                      {segments.map((seg) =>
                        isSingleSlice ? (
                          <circle
                            key={seg.status}
                            cx={cx}
                            cy={cy}
                            r={ringR}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={strokeWidth}
                          />
                        ) : (
                          <path
                            key={seg.status}
                            d={seg.arcPath}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                          />
                        )
                      )}
                    </g>

                    {/* Layer 3: Interior percentage for wide wedges only */}
                    <g pointerEvents="none">
                      {segments
                        .filter((seg) => seg.fitsInside)
                        .map((seg) => {
                          const isHighlighted = highlightedStatus === seg.status
                          return (
                            <text
                              key={seg.status}
                              x={seg.labelX}
                              y={seg.labelY}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#081b49"
                              fontSize="15.5"
                              fontWeight="700"
                              style={{
                                opacity: isHighlighted ? 1 : 0,
                                fontVariantNumeric: "tabular-nums",
                              }}
                              className="select-none transition-opacity duration-[250ms] ease-out motion-reduce:transition-none"
                            >
                              {seg.shareLabel}
                            </text>
                          )
                        })}
                    </g>
                  </svg>

                  {/* Non-clipped floating callout in open white space for narrow slices */}
                  {segments
                    .filter((seg) => !seg.fitsInside)
                    .map((seg) => {
                      const isHighlighted = highlightedStatus === seg.status
                      return (
                        <div
                          key={seg.status}
                          aria-hidden="true"
                          style={{
                            left: `${seg.tooltipXPct.toFixed(1)}%`,
                            top: `${seg.tooltipYPct.toFixed(1)}%`,
                          }}
                          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-[var(--radius-small)] bg-[#081b49] px-2.5 py-1 text-[11px] font-semibold leading-none text-white shadow-[0_2px_8px_rgba(8,27,73,0.16)] whitespace-nowrap tabular-nums transition-opacity duration-[250ms] ease-out motion-reduce:transition-none ${
                            isHighlighted ? "opacity-100" : "opacity-0"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full shrink-0 ${seg.dotClass}`}
                          />
                          <span>{`${seg.label} · ${seg.shareLabel}`}</span>
                        </div>
                      )
                    })}
                </div>
              </div>

              {/* Right (~60%): Distinct Status / Products / Share Table */}
              <div className="w-full md:w-[60%] md:flex-1 min-w-0 flex flex-col justify-center">
                <div className="grid grid-cols-[minmax(0,1fr)_56px_48px] items-center gap-2 border-b border-[var(--border-subtle)] px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  <span>Status</span>
                  <span className="text-right">Products</span>
                  <span className="text-right">Share</span>
                </div>
                <div
                  onMouseLeave={() => setHoveredLifecycleStatus(null)}
                  className="divide-y divide-[var(--border-subtle)]/80"
                >
                  {segments.map((item) => {
                    const isHighlighted = highlightedStatus === item.status
                    return (
                      <button
                        key={item.status}
                        type="button"
                        onClick={() => openLifecycleInCatalog(item.status)}
                        onMouseEnter={() =>
                          setHoveredLifecycleStatus(item.status)
                        }
                        onFocus={() => setFocusedLifecycleStatus(item.status)}
                        onBlur={() =>
                          setFocusedLifecycleStatus((prev) =>
                            prev === item.status ? null : prev
                          )
                        }
                        aria-label={`Filter catalog by ${item.label}: ${item.count} products (${item.shareLabel})`}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_56px_48px] items-center gap-2 rounded-[var(--radius-small)] px-2 py-[4px] text-left transition-colors duration-[250ms] ease-out motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--blue)]/40 ${
                          isHighlighted
                            ? "bg-[var(--surface-tint)]"
                            : "hover:bg-[var(--surface-tint)]/70"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`size-2 rounded-full shrink-0 ${item.dotClass}`}
                          />
                          <span className="text-xs font-medium text-[var(--text-primary)] leading-4 truncate">
                            {item.label}
                          </span>
                        </span>
                        <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums text-right leading-4">
                          {item.count}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] tabular-nums text-right leading-4">
                          {item.shareLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Softly Tinted Blue Monthly Summary Footer */}
        <div className="mt-auto grid grid-cols-3 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--surface-tint)]">
          {lifecycleMonthlyFooter.map((metric) => (
            <div
              key={metric.key}
              className="px-2.5 py-2 flex flex-col items-center justify-center text-center min-w-0"
            >
              <span className="text-[11px] font-medium text-[var(--text-muted)] leading-tight truncate max-w-full">
                {metric.label}
              </span>
              {metric.unavailableReason ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={`${metric.label}: unavailable. ${metric.unavailableReason}`}
                      className="mt-0.5 inline-flex items-center justify-center rounded-[var(--radius-small)] px-1.5 font-heading text-sm font-bold leading-tight text-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/35 cursor-help"
                    >
                      —
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-w-xs text-xs leading-relaxed"
                  >
                    {metric.unavailableReason}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <span className="mt-0.5 font-heading text-sm font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                  {metric.value}
                </span>
              )}
            </div>
          ))}
        </div>
      </Card>
    )
  }

  function renderCatalogCompletenessCard() {
    return (
      <Card className="h-full flex flex-col py-0 gap-0 overflow-hidden rounded-[var(--radius-card)] border-[var(--border-subtle)] bg-white min-w-0">
        <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-tint)] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3Icon className="size-4 text-[var(--blue)] shrink-0" />
            <h2 className="font-heading text-sm font-semibold text-[var(--text-primary)] truncate">
              Catalog completeness
            </h2>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="How catalog completeness is calculated"
                className="inline-flex size-6 items-center justify-center rounded-[var(--radius-small)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--blue)] transition-colors cursor-pointer"
              >
                <InfoIcon className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
              Average SKU completeness per category across 4 signals (25% each):
              primary photo, technical datasheet, verified compliance standard,
              and 3+ specification values with summary.
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="px-4 py-3.5 flex-1 flex flex-col justify-center gap-3">
          {categoryCompletenessTop4.length === 0 ? (
            <div className="py-6 text-center text-xs text-[var(--text-muted)]">
              No active categories with catalog SKUs yet.
            </div>
          ) : (
            categoryCompletenessTop4.map((cat) => (
              <div key={cat.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                    {cat.name}
                  </span>
                  <span className="text-xs font-semibold text-[var(--blue)] tabular-nums shrink-0">
                    {cat.percent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6effa]">
                  <div
                    className="h-full rounded-full bg-[var(--blue)] transition-all duration-200"
                    style={{ width: `${cat.percent}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    )
  }

  function renderRecentAuditTimelineCard() {
    return (
      <Card className="h-full flex flex-col py-0 gap-0 overflow-hidden rounded-[var(--radius-card)] border-[var(--border-subtle)] bg-white min-w-0">
        <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-tint)] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <HistoryIcon className="size-4 text-[var(--blue)] shrink-0" />
            <h2 className="font-heading text-sm font-semibold text-[var(--text-primary)] truncate">
              Recent audit activity
            </h2>
          </div>
          <ViewAllLink label="View audit log" onClick={onNavigateAuditLog} />
        </div>

        <div className="px-4 py-3.5 flex-1 flex flex-col justify-center">
          {latestThreeAuditEvents.length === 0 ? (
            <div className="py-6 text-center text-xs text-[var(--text-muted)]">
              No recent audit events recorded.
            </div>
          ) : (
            <div className="relative flex flex-col gap-3">
              {latestThreeAuditEvents.length > 1 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 bottom-2 left-[4px] w-px bg-[var(--border-subtle)]"
                />
              )}
              {latestThreeAuditEvents.map((evt) => (
                <button
                  key={evt.id}
                  type="button"
                  onClick={onNavigateAuditLog}
                  className="group relative flex items-start gap-3 text-left rounded-[var(--radius-small)] py-0.5 pr-1 hover:bg-[var(--surface-tint)]/55 transition-colors cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="relative z-10 mt-1.5 size-[9px] rounded-full bg-[var(--blue)] ring-2 ring-white shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate group-hover:text-[var(--blue)] transition-colors">
                      {evt.action}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate tabular-nums mt-0.5">
                      {evt.actor} · {evt.target} · {evt.timestamp}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>
    )
  }

  function renderHomepageMerchandisingSummaryCard() {
    const thumbProducts = featuredProducts.slice(0, 3)
    const emptySlotsCount = Math.max(0, 3 - thumbProducts.length)

    return (
      <Card className="h-full flex flex-col py-0 gap-0 overflow-hidden rounded-[var(--radius-card)] border-[var(--border-subtle)] bg-white min-w-0">
        <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-tint)] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <StoreIcon className="size-4 text-[var(--blue)] shrink-0" />
            <h2 className="font-heading text-sm font-semibold text-[var(--text-primary)] truncate">
              Homepage merchandising
            </h2>
          </div>
          <ViewAllLink
            label="Manage homepage"
            onClick={() => setMerchandisingModalOpen(true)}
          />
        </div>

        <div className="px-4 py-3.5 flex-1 flex flex-col justify-between gap-3">
          {thumbProducts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-[var(--radius-control)] border border-dashed border-[var(--border-field)] bg-[var(--surface-tint)]/40 px-4 py-5 text-center">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                No featured products pinned yet
              </p>
              <button
                type="button"
                onClick={() => setMerchandisingModalOpen(true)}
                className="mt-1.5 text-xs font-semibold text-[var(--text-link)] hover:underline underline-offset-4 cursor-pointer"
              >
                Pin homepage products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {thumbProducts.map((product) => (
                <ProductLandscapeThumb
                  key={product.id}
                  product={product}
                  categoryIconKey={
                    categoryIconLookup.get(product.category) ?? "package"
                  }
                  onClick={() => onOpenProduct(product.id)}
                />
              ))}
              {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                <button
                  key={`empty-slot-${idx}`}
                  type="button"
                  onClick={() => setMerchandisingModalOpen(true)}
                  aria-label="Pin featured product"
                  className="aspect-[16/10] w-full rounded-[var(--radius-control)] border border-dashed border-[var(--border-field)] bg-[var(--surface-tint)]/40 flex items-center justify-center text-[var(--text-muted)] hover:border-[var(--blue)] hover:text-[var(--blue)] transition-colors cursor-pointer"
                >
                  <PlusIcon className="size-4" />
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--border-subtle)] pt-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs text-[var(--text-muted)] truncate">
                Featured products
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                {featuredProducts.length}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs text-[var(--text-muted)] truncate">
                Training links
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                {pinnedTrainingLinks.length}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs text-[var(--text-muted)] truncate">
                Categories
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                {popularCategories.length}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs text-[var(--text-muted)] truncate">
                OEMs
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                {popularManufacturers.length}
              </span>
            </div>
          </div>
        </div>
      </Card>
    )
  }

  // Preserved merchandising manager cards (used inside Manage Homepage dialog & legacy layouts)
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
                onClick={() => {
                  setMerchandisingModalOpen(false)
                  onNavigateCatalog()
                }}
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
                    className="h-8 px-3 whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="size-3.5" />
                    Pin product
                  </Button>
                </div>
              )}
            {!compact && (
              <ViewAllLink
                label="View all products"
                onClick={() => {
                  setMerchandisingModalOpen(false)
                  onNavigateCatalog()
                }}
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
                      : "flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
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
                    className={`flex items-center gap-1.5 shrink-0 ${
                      compact ? "justify-end pl-10" : "justify-end"
                    }`}
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="whitespace-nowrap"
                      onClick={() => {
                        setMerchandisingModalOpen(false)
                        onOpenProduct(product.id)
                      }}
                    >
                      View details
                    </Button>
                    <ActionOverflowMenu
                      triggerVariant="outline"
                      triggerAriaLabel={`Actions for ${product.name}`}
                      actions={[
                        {
                          key: "move-up",
                          label: "Move up",
                          icon: <ArrowUpIcon className="size-3.5" />,
                          disabled: idx === 0,
                          onSelect: () => moveFeaturedProduct(product.id, -1),
                        },
                        {
                          key: "move-down",
                          label: "Move down",
                          icon: <ArrowDownIcon className="size-3.5" />,
                          disabled: idx === featuredProducts.length - 1,
                          onSelect: () => moveFeaturedProduct(product.id, 1),
                        },
                        {
                          key: "remove",
                          label: "Remove from featured",
                          icon: <Trash2Icon className="size-3.5" />,
                          destructive: true,
                          onSelect: () => setPendingRemoveFeatured(product),
                        },
                      ]}
                    />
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
              onClick={() => {
                setMerchandisingModalOpen(false)
                onNavigateTaxonomy()
              }}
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
              External training cards pinned in Documents &amp; Training.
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
              onClick={() => {
                setMerchandisingModalOpen(false)
                onNavigateTrainingLinks()
              }}
            />
          </div>
        </Card>

        {/* Shelf 3: Popular OEMs */}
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
                  <BrandLogoThumb
                    key={mfr.id}
                    logoUrl={logoUrl}
                    brandName={mfr.name}
                    className="size-10"
                  />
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
              onClick={() => {
                setMerchandisingModalOpen(false)
                onNavigateManufacturers()
              }}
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

  const showRow2Right = visibleWidgets.lifecycle
  const showRow2Left = visibleWidgets.attention
  const row3VisibleCount =
    (visibleWidgets.completeness ? 1 : 0) +
    (visibleWidgets.audit ? 1 : 0) +
    (visibleWidgets.merchandising ? 1 : 0)
  const allWidgetsHidden =
    !visibleWidgets.kpis &&
    !showRow2Left &&
    !showRow2Right &&
    row3VisibleCount === 0

  return (
    <div className="flex flex-col gap-4 lg:-mx-2 lg:-my-2.5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text-primary)] leading-none text-balance">
              Dashboard
            </h1>
          </div>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Monitor catalog health, review OEM requests, and manage homepage
            content.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => setCustomizeOpen(true)}
            className="gap-2 border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:bg-[var(--surface-tint)] hover:border-[#b5cde8] whitespace-nowrap shrink-0"
          >
            <SlidersHorizontalIcon className="size-4 text-[var(--blue)]" />
            <span>Customize widgets</span>
          </Button>
        </div>
      </div>

      {/* Empty state if all widgets turned off */}
      {allWidgetsHidden && (
        <Card className="p-8 text-center flex flex-col items-center justify-center gap-2 bg-white">
          <LayoutGridIcon className="size-6 text-[var(--blue)]" />
          <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            All dashboard widgets are hidden
          </h2>
          <p className="text-xs text-[var(--text-muted)] max-w-sm">
            Enable individual widgets in Customize widgets or restore the default
            bento layout.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCustomizeOpen(true)}
            >
              Customize widgets
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={resetDashboardPrefs}
            >
              Reset to defaults
            </Button>
          </div>
        </Card>
      )}

      {/* Row 1: Blueprint KPI Strip */}
      {visibleWidgets.kpis && renderDashboardKpiStrip()}

      {/* Default Layout: Compact Bento (Row 2: 57/43, Row 3: 3 equal cards) */}
      {layout === "bento" && (
        <>
          {(showRow2Left || showRow2Right) && (
            <div
              className={`grid grid-cols-1 gap-4 items-stretch ${
                showRow2Left && showRow2Right
                  ? "lg:grid-cols-[minmax(0,57fr)_minmax(0,43fr)]"
                  : ""
              }`}
            >
              {showRow2Left && (
                <div className="min-w-0 flex flex-col">
                  {renderAttentionInbox({ maxItemsPerTab: 4, fullHeight: true })}
                </div>
              )}

              {showRow2Right && (
                <div className="min-w-0 flex flex-col h-full">
                  {renderProductLifecycleCard()}
                </div>
              )}
            </div>
          )}

          {row3VisibleCount > 0 && (
            <div
              className={`grid grid-cols-1 gap-4 items-stretch ${
                row3VisibleCount === 3
                  ? "lg:grid-cols-3"
                  : row3VisibleCount === 2
                    ? "lg:grid-cols-2"
                    : ""
              }`}
            >
              {visibleWidgets.completeness && renderCatalogCompletenessCard()}
              {visibleWidgets.audit && renderRecentAuditTimelineCard()}
              {visibleWidgets.merchandising &&
                renderHomepageMerchandisingSummaryCard()}
            </div>
          )}
        </>
      )}

      {/* Layout 2: Stacked (Accessible via Customize widgets) */}
      {layout === "stacked" && (
        <div className="flex flex-col gap-4">
          {visibleWidgets.attention && renderAttentionInbox()}
          {(visibleWidgets.lifecycle ||
            visibleWidgets.completeness ||
            visibleWidgets.audit) && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 items-stretch">
              {visibleWidgets.lifecycle && renderProductLifecycleCard()}
              {visibleWidgets.completeness && renderCatalogCompletenessCard()}
              {visibleWidgets.audit && renderRecentAuditTimelineCard()}
            </div>
          )}
          {visibleWidgets.merchandising && renderHomepageMerchandisingCard()}
        </div>
      )}

      {/* Layout 3: Split command (60 / 40) */}
      {layout === "split" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 min-w-0 flex flex-col gap-4">
            {visibleWidgets.attention && renderAttentionInbox()}
            {visibleWidgets.completeness && renderCatalogCompletenessCard()}
            {visibleWidgets.audit && renderRecentAuditTimelineCard()}
          </div>

          <div className="lg:col-span-5 min-w-0 flex flex-col gap-4">
            {visibleWidgets.lifecycle && renderProductLifecycleCard()}
            {visibleWidgets.merchandising &&
              renderHomepageMerchandisingCard({
                compact: true,
                stackedShelves: true,
              })}
          </div>
        </div>
      )}

      {/* Layout 4: Tabbed workspace */}
      {layout === "tabbed" && (
        <Tabs
          value={workspaceView}
          onValueChange={(v) => setWorkspaceView(v as WorkspaceViewTab)}
          className="w-full gap-4"
        >
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger
              value="operations"
              className="whitespace-nowrap shrink-0"
            >
              <span>Operations &amp; queues</span>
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

          <TabDescription className="-mt-1">
            {workspaceView === "merchandising"
              ? "Curate featured products and promotional shelves on the storefront."
              : "Product lifecycle breakdown, completeness, and pending items requiring admin review."}
          </TabDescription>

          <TabsContent value="operations" className="mt-0 flex flex-col gap-4">
            {visibleWidgets.lifecycle && renderProductLifecycleCard()}
            {visibleWidgets.attention && renderAttentionInbox()}
            {(visibleWidgets.completeness || visibleWidgets.audit) && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-stretch">
                {visibleWidgets.completeness && renderCatalogCompletenessCard()}
                {visibleWidgets.audit && renderRecentAuditTimelineCard()}
              </div>
            )}
          </TabsContent>

          <TabsContent value="merchandising" className="mt-0">
            {renderHomepageMerchandisingCard()}
          </TabsContent>
        </Tabs>
      )}

      {/* Customize Widgets Settings Dialog */}
      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Customize dashboard widgets</DialogTitle>
            <DialogDescription>
              Toggle visible dashboard cards or switch layout arrangement.
              Preferences are saved automatically in your browser.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-5 pb-4">
            {/* Widget Visibility List */}
            <div className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Visible widgets
              </p>
              <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-white">
                {WIDGET_SETTINGS_ITEMS.map((item) => {
                  const checked = visibleWidgets[item.key]
                  const inputId = `dash-widget-${item.key}`
                  return (
                    <label
                      key={item.key}
                      htmlFor={inputId}
                      className="flex items-start gap-3 px-3.5 py-2.5 hover:bg-[var(--surface-tint)]/60 transition-colors cursor-pointer"
                    >
                      <Checkbox
                        id={inputId}
                        checked={checked}
                        onCheckedChange={(next) =>
                          toggleWidgetVisibility(item.key, next === true)
                        }
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                          {item.label}
                        </span>
                        <span className="block text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                          {item.description}
                        </span>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Layout Mode Selection */}
            <div className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Dashboard layout
              </p>
              <div className="grid grid-cols-1 gap-2">
                {DASHBOARD_LAYOUT_OPTIONS.map((option) => {
                  const Icon = option.icon
                  const isActive = layout === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setLayout(option.id)}
                      className={`flex items-start gap-3 rounded-[var(--radius-card)] border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        isActive
                          ? "border-[var(--blue)] bg-[var(--surface-tint)]"
                          : "border-[var(--border-subtle)] bg-white hover:bg-[var(--surface-tint)]/50"
                      }`}
                    >
                      <Icon
                        className={`size-4 shrink-0 mt-0.5 ${
                          isActive
                            ? "text-[var(--blue)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-[13px] font-semibold leading-snug ${
                            isActive
                              ? "text-[var(--blue)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {option.label}
                        </span>
                        <span className="block text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                          {option.description}
                        </span>
                      </div>
                      {isActive && (
                        <CheckIcon className="size-4 text-[var(--blue)] shrink-0 mt-0.5" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={resetDashboardPrefs}
              className="gap-1.5"
            >
              <RotateCcwIcon className="size-3.5" />
              <span>Reset to defaults</span>
            </Button>
            <Button type="button" onClick={() => setCustomizeOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Homepage Merchandising Drawer/Dialog */}
      <Dialog
        open={merchandisingModalOpen}
        onOpenChange={setMerchandisingModalOpen}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <StoreIcon className="size-4 text-[var(--blue)] shrink-0" />
              <span>Manage homepage merchandising</span>
            </DialogTitle>
            <DialogDescription>
              Pin or reorder featured products, review popular categories,
              training links, and OEM strips displayed on the VezaOne homepage.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 pb-4">
            {renderFeaturedProductsCard()}
            {renderMerchandisingShelves({ stacked: true })}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMerchandisingModalOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
