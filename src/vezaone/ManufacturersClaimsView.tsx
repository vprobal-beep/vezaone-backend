import * as React from "react"
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  FileCheck2Icon,
  GlobeIcon,
  ImageIcon,
  PlusIcon,
  SaveIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UploadIcon,
  UserPlusIcon,
  XCircleIcon,
  XIcon,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { MetricStrip, RecordDialog, type MetricItem } from "@/src/wireframe"
import type { StewardshipType, VezaOneProduct } from "@/src/vezaone/catalog-data"
import {
  INITIAL_BRAND_GUIDELINES,
  INITIAL_MANUFACTURERS,
  NEW_GUIDELINE_FIELDS,
  NEW_MANUFACTURER_FIELDS,
  type BrandClaimRecord,
  type BrandGuidelineRecord,
  type ClaimStatus,
  type ManufacturerRecord,
  type ManufacturerStatus,
} from "@/src/vezaone/manufacturers-data"

type ManufacturersTab = "manufacturers" | "claims" | "guidelines"

interface ManufacturersClaimsViewProps {
  manufacturers: ManufacturerRecord[]
  setManufacturers: React.Dispatch<React.SetStateAction<ManufacturerRecord[]>>
  claims: BrandClaimRecord[]
  setClaims: React.Dispatch<React.SetStateAction<BrandClaimRecord[]>>
  products: VezaOneProduct[]
  initialClaimId?: string | null
  onClearInitialClaimId?: () => void
  onOpenProduct?: (productId: string) => void
}

function StewardshipBadge({ value }: { value: StewardshipType }) {
  if (value === "OEM Managed") {
    return (
      <span className="inline-flex items-center rounded border border-border bg-primary/5 px-2 py-0.5 text-[11px] font-medium leading-none text-foreground whitespace-nowrap">
        OEM Managed
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap">
      VezaOne Managed
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Active" || status === "Approved" || status === "Published") {
    return (
      <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium leading-none text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400 whitespace-nowrap">
        {status}
      </span>
    )
  }
  if (status === "Pending") {
    return (
      <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium leading-none text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400 whitespace-nowrap">
        {status}
      </span>
    )
  }
  if (status === "Rejected") {
    return (
      <span className="inline-flex items-center rounded border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium leading-none text-destructive whitespace-nowrap">
        {status}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap">
      {status}
    </span>
  )
}

export function ManufacturersClaimsView({
  manufacturers,
  setManufacturers,
  claims,
  setClaims,
  products,
  initialClaimId,
  onClearInitialClaimId,
  onOpenProduct,
}: ManufacturersClaimsViewProps) {
  const [activeTab, setActiveTab] = React.useState<ManufacturersTab>(
    initialClaimId ? "claims" : "manufacturers"
  )
  const [guidelines, setGuidelines] = React.useState<BrandGuidelineRecord[]>(
    INITIAL_BRAND_GUIDELINES
  )

  // Drill-down states
  const [editingMfrId, setEditingMfrId] = React.useState<string | null>(null)
  const [reviewingClaimId, setReviewingClaimId] = React.useState<string | null>(
    initialClaimId ?? null
  )
  const [editingGuidelineId, setEditingGuidelineId] = React.useState<
    string | null
  >(null)

  React.useEffect(() => {
    if (initialClaimId) {
      setActiveTab("claims")
      setReviewingClaimId(initialClaimId)
      setEditingMfrId(null)
      setEditingGuidelineId(null)
      onClearInitialClaimId?.()
    }
  }, [initialClaimId, onClearInitialClaimId])

  // Filters
  const [mfrSearch, setMfrSearch] = React.useState("")
  const [mfrStewardshipFilter, setMfrStewardshipFilter] =
    React.useState<string>("all")
  const [mfrStatusFilter, setMfrStatusFilter] = React.useState<string>("all")

  const [claimSearch, setClaimSearch] = React.useState("")
  const [claimStatusFilter, setClaimStatusFilter] =
    React.useState<string>("all")

  const [gdlSearch, setGdlSearch] = React.useState("")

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

  const metrics: MetricItem[] = [
    {
      id: "mfr-total",
      label: "Total manufacturers",
      value: totalManufacturersDisplay.toLocaleString(),
      helper: "Verified directory + reference OEMs",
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
      helper: "Awaiting stewardship verification",
    },
  ]

  // Filtered lists
  const filteredManufacturers = React.useMemo(() => {
    const q = mfrSearch.trim().toLowerCase()
    return manufacturers.filter((m) => {
      if (
        mfrStewardshipFilter !== "all" &&
        m.stewardship !== mfrStewardshipFilter
      )
        return false
      if (mfrStatusFilter !== "all" && m.status !== mfrStatusFilter)
        return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.headquarters.toLowerCase().includes(q) ||
        m.website.toLowerCase().includes(q)
      )
    })
  }, [manufacturers, mfrSearch, mfrStewardshipFilter, mfrStatusFilter])

  const filteredClaims = React.useMemo(() => {
    const q = claimSearch.trim().toLowerCase()
    return claims.filter((c) => {
      if (claimStatusFilter !== "all" && c.status !== claimStatusFilter)
        return false
      if (!q) return true
      return (
        c.brandName.toLowerCase().includes(q) ||
        c.corporateEmail.toLowerCase().includes(q) ||
        c.requesterName.toLowerCase().includes(q)
      )
    })
  }, [claims, claimSearch, claimStatusFilter])

  const filteredGuidelines = React.useMemo(() => {
    const q = gdlSearch.trim().toLowerCase()
    if (!q) return guidelines
    return guidelines.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.scope.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q)
    )
  }, [guidelines, gdlSearch])

  // Unconditional drill-down lookups (Rules of Hooks safe)
  const editingMfr = React.useMemo(
    () => manufacturers.find((m) => m.id === editingMfrId) ?? null,
    [manufacturers, editingMfrId]
  )
  const reviewingClaim = React.useMemo(
    () => claims.find((c) => c.id === reviewingClaimId) ?? null,
    [claims, reviewingClaimId]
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
    toast.success(`Rejected claim request for ${claim.brandName}`)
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
          if (target) toast.success(`Removed manufacturer ${target.name}`)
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
        onBack={() => setReviewingClaimId(null)}
        onApprove={() => handleApproveClaim(reviewingClaim)}
        onReject={(reason) => handleRejectClaim(reviewingClaim, reason)}
      />
    )
  }

  // Drill-down 3: Brand Guideline Editor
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

  const hasMfrFilters =
    Boolean(mfrSearch.trim()) ||
    mfrStewardshipFilter !== "all" ||
    mfrStatusFilter !== "all"

  const hasClaimFilters =
    Boolean(claimSearch.trim()) || claimStatusFilter !== "all"

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          Manufacturers & Claims
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage the OEM directory, review brand stewardship claim requests, and maintain asset guidelines.
        </p>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as ManufacturersTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger
              value="manufacturers"
              className="whitespace-nowrap shrink-0"
            >
              All manufacturers ({manufacturers.length})
            </TabsTrigger>
            <TabsTrigger value="claims" className="whitespace-nowrap shrink-0">
              Claim requests ({pendingClaimsCount})
            </TabsTrigger>
            <TabsTrigger
              value="guidelines"
              className="whitespace-nowrap shrink-0"
            >
              Brand guidelines ({guidelines.length})
            </TabsTrigger>
          </TabsList>

          {activeTab !== "claims" && (
            <Button
              onClick={() =>
                activeTab === "guidelines"
                  ? setCreateGuidelineOpen(true)
                  : setCreateMfrOpen(true)
              }
              className="self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              {activeTab === "guidelines"
                ? "Add guideline"
                : "Add manufacturer"}
            </Button>
          )}
        </div>

        {/* TAB 1: ALL MANUFACTURERS */}
        <TabsContent value="manufacturers" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={mfrSearch}
                onChange={(e) => setMfrSearch(e.target.value)}
                placeholder="Search brand name or headquarters..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={mfrStewardshipFilter}
                onValueChange={setMfrStewardshipFilter}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                  <SelectValue placeholder="Stewardship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All stewardship</SelectItem>
                  <SelectItem value="OEM Managed">OEM Managed</SelectItem>
                  <SelectItem value="VezaOne Managed">
                    VezaOne Managed
                  </SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={mfrStatusFilter}
                onValueChange={setMfrStatusFilter}
              >
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                </SelectContent>
              </Select>

              {hasMfrFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMfrSearch("")
                    setMfrStewardshipFilter("all")
                    setMfrStatusFilter("all")
                  }}
                >
                  <XIcon className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          <Card className="shadow-none overflow-hidden">
            {filteredManufacturers.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No manufacturers match the selected filters
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  Reset your search or stewardship filter, or add a new manufacturer profile.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-5">Brand</div>
                  <div className="col-span-2">Total products</div>
                  <div className="col-span-2">Stewardship</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredManufacturers.map((mfr) => (
                    <div
                      key={mfr.id}
                      onClick={() => setEditingMfrId(mfr.id)}
                      className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 lg:col-span-5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/50 font-mono text-xs font-semibold text-foreground">
                          {mfr.monogram}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-foreground truncate">
                            {mfr.name}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {mfr.headquarters}
                          </span>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 lg:hidden">
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {mfr.totalProducts} products
                            </span>
                            <StewardshipBadge value={mfr.stewardship} />
                            <StatusBadge status={mfr.status} />
                          </div>
                        </div>
                      </div>

                      <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                        {mfr.totalProducts} products
                      </div>

                      <div className="hidden lg:block lg:col-span-2">
                        <StewardshipBadge value={mfr.stewardship} />
                      </div>

                      <div className="hidden lg:block lg:col-span-1">
                        <StatusBadge status={mfr.status} />
                      </div>

                      <div className="lg:col-span-2 flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto whitespace-nowrap"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingMfrId(mfr.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 2: CLAIM REQUESTS */}
        <TabsContent value="claims" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={claimSearch}
                onChange={(e) => setClaimSearch(e.target.value)}
                placeholder="Search brand, requester, or corporate email..."
                className="pl-9"
              />
            </div>

            <Select
              value={claimStatusFilter}
              onValueChange={setClaimStatusFilter}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            {hasClaimFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setClaimSearch("")
                  setClaimStatusFilter("all")
                }}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            {filteredClaims.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No brand claims match your filter
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  All submitted OEM stewardship claims will appear here for review.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-3">Brand & requester</div>
                  <div className="col-span-3">Corporate email</div>
                  <div className="col-span-3">Submitted proof</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredClaims.map((claim) => (
                    <div
                      key={claim.id}
                      onClick={() => setReviewingClaimId(claim.id)}
                      className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col min-w-0 lg:col-span-3">
                        <span className="text-sm font-medium text-foreground">
                          {claim.brandName}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          {claim.requesterName} · {claim.affectedSkus} SKUs
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 lg:hidden">
                          <span className="font-mono text-xs text-muted-foreground truncate">
                            {claim.corporateEmail}
                          </span>
                          <StatusBadge status={claim.status} />
                        </div>
                      </div>

                      <div className="hidden lg:block lg:col-span-3 font-mono text-xs text-muted-foreground truncate">
                        {claim.corporateEmail}
                      </div>

                      <div className="hidden lg:flex lg:col-span-3 items-center gap-1.5 text-xs text-muted-foreground min-w-0">
                        <FileCheck2Icon className="size-3.5 shrink-0" />
                        <span className="truncate font-mono">
                          {claim.proofFileName}
                        </span>
                      </div>

                      <div className="hidden lg:block lg:col-span-1">
                        <StatusBadge status={claim.status} />
                      </div>

                      <div className="lg:col-span-2 flex justify-end">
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
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 3: BRAND GUIDELINES */}
        <TabsContent value="guidelines" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={gdlSearch}
                onChange={(e) => setGdlSearch(e.target.value)}
                placeholder="Search brand guidelines..."
                className="pl-9"
              />
            </div>
            {gdlSearch && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setGdlSearch("")}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
              <div className="col-span-5">Guideline rule</div>
              <div className="col-span-2">Scope</div>
              <div className="col-span-2">Version & updated</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-2 text-right" />
            </div>

            <div className="divide-y divide-border">
              {filteredGuidelines.map((gdl) => (
                <div
                  key={gdl.id}
                  onClick={() => setEditingGuidelineId(gdl.id)}
                  className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col min-w-0 lg:col-span-5">
                    <span className="text-sm font-medium text-foreground">
                      {gdl.title}
                    </span>
                    <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {gdl.summary}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground lg:hidden">
                      <span>{gdl.scope}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{gdl.version}</span>
                      <StatusBadge status={gdl.status} />
                    </div>
                  </div>

                  <div className="hidden lg:block lg:col-span-2 text-xs text-muted-foreground">
                    {gdl.scope}
                  </div>

                  <div className="hidden lg:block lg:col-span-2 text-xs text-muted-foreground tabular-nums">
                    <span className="font-mono">{gdl.version}</span> ·{" "}
                    {gdl.updatedAt}
                  </div>

                  <div className="hidden lg:block lg:col-span-1">
                    <StatusBadge status={gdl.status} />
                  </div>

                  <div className="lg:col-span-2 flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingGuidelineId(gdl.id)
                      }}
                    >
                      View details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Manufacturer Dialog */}
      <RecordDialog<ManufacturerRecord>
        open={createMfrOpen}
        onOpenChange={setCreateMfrOpen}
        title="Add manufacturer"
        description="Register an OEM brand profile in the VezaOne directory."
        fields={NEW_MANUFACTURER_FIELDS}
        initialValues={{
          id: "",
          name: "",
          monogram: "",
          website: "",
          headquarters: "",
          bio: "",
          logoFileName: "",
          totalProducts: 0,
          stewardship: "VezaOne Managed",
          status: "Active",
          assignedUsers: [],
          updatedAt: "Just now",
        }}
        submitLabel="Add manufacturer"
        onSubmit={(values) => {
          const nextId = `MFR-${String(manufacturers.length + 1).padStart(3, "0")}`
          const created: ManufacturerRecord = {
            ...values,
            id: nextId,
            monogram: values.name.trim().slice(0, 2).toUpperCase() || "OM",
            bio: `Industrial PPE manufacturer profile for ${values.name.trim()}.`,
            logoFileName: "",
            totalProducts: 0,
            assignedUsers: [],
            updatedAt: "Just now",
          }
          setManufacturers((prev) => [created, ...prev])
          setEditingMfrId(nextId)
          toast.success(`Added manufacturer "${created.name}"`)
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
          scope: "Brand assets",
          version: "v1.0",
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
    </div>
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
  const [newUserRole, setNewUserRole] = React.useState("OEM Catalog Lead")
  const logoInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(manufacturer)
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
    if (!newUserName.trim() || !newUserEmail.trim()) {
      toast.error("Enter both user name and corporate email")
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
          role: newUserRole.trim() || "OEM Editor",
        },
      ],
    }))
    setNewUserName("")
    setNewUserEmail("")
    toast.success("Assigned OEM user")
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to manufacturers & claims</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.stewardship}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.status}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.name}
            </h1>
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
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {draft.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes the manufacturer profile from the directory. Linked catalog products will remain intact.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(draft.id)}>
                  Delete manufacturer
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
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
        <Card className="shadow-none lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Brand profile
            </CardTitle>
            <CardDescription>
              Public manufacturer bio, corporate details, and brand logo shown on VezaOne manufacturer pages.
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
                  className="font-mono uppercase"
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

            <div className="flex flex-col gap-2.5">
              <Label>Brand logo</Label>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/svg+xml,image/png,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  setDraft((prev) => ({
                    ...prev,
                    logoFileName: file.name,
                    logoPreviewUrl: URL.createObjectURL(file),
                  }))
                  toast.success(`Selected logo "${file.name}"`)
                }}
              />
              <div className="flex flex-col gap-3 rounded-md border border-dashed bg-muted/25 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-md border bg-background overflow-hidden">
                    {draft.logoPreviewUrl ? (
                      <img
                        src={draft.logoPreviewUrl}
                        alt={`${draft.name} logo`}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImageIcon className="size-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium truncate">
                      {draft.logoFileName || "No logo uploaded"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      SVG or transparent PNG · Min 800 px wide
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  className="shrink-0"
                >
                  <UploadIcon className="size-3.5" />
                  Upload logo
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="shadow-none">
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
                <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <RadioGroupItem value="OEM Managed" className="mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">OEM Managed</span>
                    <span className="text-xs text-muted-foreground">
                      Brand team updates specs and datasheets directly.
                    </span>
                  </div>
                </label>
                <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <RadioGroupItem value="VezaOne Managed" className="mt-0.5" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">VezaOne Managed</span>
                    <span className="text-xs text-muted-foreground">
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
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Assigned OEM users ({draft.assignedUsers.length})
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
                <div className="divide-y divide-border rounded-md border">
                  {draft.assignedUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between gap-2 p-2.5"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium truncate">
                          {user.name}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono truncate">
                          {user.email} · {user.role}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            assignedUsers: prev.assignedUsers.filter(
                              (u) => u.id !== user.id
                            ),
                          }))
                        }
                      >
                        <XIcon className="size-3.5" />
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
                    className="h-8 text-xs"
                  />
                  <Input
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Corporate email"
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    placeholder="Role title"
                    className="h-8 text-xs flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddUser}
                    className="h-8 text-xs whitespace-nowrap"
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
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Linked catalog products ({linkedProducts.length} in active registry)
          </CardTitle>
          <CardDescription>
            Sample SKUs currently assigned to {draft.name} in Catalog & Specs.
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
                    <span className="text-xs text-muted-foreground font-mono">
                      SKU: {prod.sku} · {prod.category} · {prod.lifecycle}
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
  )
}

/* ==================== SUB-VIEW: CLAIM REVIEW SCREEN ==================== */

function ClaimReviewDetail({
  claim,
  onBack,
  onApprove,
  onReject,
}: {
  claim: BrandClaimRecord
  onBack: () => void
  onApprove: () => void
  onReject: (reason: string) => void
}) {
  const [rejectionReason, setRejectionReason] = React.useState(
    claim.rejectionReason ?? ""
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to manufacturers & claims</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono tabular-nums">
              <span>{claim.id}</span>
              <span aria-hidden="true">·</span>
              <span>Submitted {claim.submittedAt}</span>
              <span aria-hidden="true">·</span>
              <StatusBadge status={claim.status} />
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              Brand claim: {claim.brandName}
            </h1>
          </div>
        </div>

        {claim.status === "Pending" && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive whitespace-nowrap"
              onClick={() => onReject(rejectionReason)}
            >
              <XCircleIcon className="size-4" />
              Reject
            </Button>
            <Button
              type="button"
              size="sm"
              className="whitespace-nowrap"
              onClick={onApprove}
            >
              <CheckCircle2Icon className="size-4" />
              Approve & transfer stewardship
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="shadow-none lg:col-span-7">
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
                <p className="text-sm font-mono mt-0.5 truncate">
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
                <div className="flex items-center gap-2 text-sm font-mono font-medium">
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

        <Card className="shadow-none lg:col-span-5 h-fit">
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

  React.useEffect(() => {
    setDraft(guideline)
  }, [guideline])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave({ ...draft, updatedAt: "Just now" })
      }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to manufacturers & claims</span>
          </Button>
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.version}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.scope}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => onDelete(draft.id)}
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

      <Card className="shadow-none">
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
                className="font-mono"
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
            <Label>Compliance rules ({draft.rules.length})</Label>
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
                    className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        rules: prev.rules.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    <XIcon className="size-3.5" />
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
                size="sm"
                onClick={() => {
                  if (!newRule.trim()) return
                  setDraft((prev) => ({
                    ...prev,
                    rules: [...prev.rules, newRule.trim()],
                  }))
                  setNewRule("")
                }}
              >
                Add rule
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
