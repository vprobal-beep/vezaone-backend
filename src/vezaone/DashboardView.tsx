import * as React from "react"
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  PlusIcon,
  StarIcon,
  XIcon,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MetricStrip, type MetricItem } from "@/src/wireframe"
import {
  formatLifecycleLabel,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import type { BusinessRegistrationRecord } from "@/src/vezaone/enterprise-data"
import {
  INITIAL_MANUFACTURERS,
  type BrandClaimRecord,
  type ManufacturerRecord,
} from "@/src/vezaone/manufacturers-data"

const MAX_FEATURED_SLOTS = 5

interface DashboardViewProps {
  products: VezaOneProduct[]
  setProducts: React.Dispatch<React.SetStateAction<VezaOneProduct[]>>
  manufacturers: ManufacturerRecord[]
  claims: BrandClaimRecord[]
  registrations: BusinessRegistrationRecord[]
  onOpenProduct: (productId: string) => void
  onOpenClaim: (claimId: string) => void
  onOpenRegistration: (registrationId: string) => void
  onNavigateCatalog: () => void
  onNavigateManufacturers: () => void
  onNavigateRegistrations: () => void
}

export function DashboardView({
  products,
  setProducts,
  manufacturers,
  claims,
  registrations,
  onOpenProduct,
  onOpenClaim,
  onOpenRegistration,
  onNavigateCatalog,
  onNavigateManufacturers,
  onNavigateRegistrations,
}: DashboardViewProps) {
  const [pinCandidateId, setPinCandidateId] = React.useState<string>("")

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
  const featuredProducts = React.useMemo(
    () => products.filter((p) => p.featured).slice(0, MAX_FEATURED_SLOTS),
    [products]
  )
  const unfeaturedCandidates = React.useMemo(
    () => products.filter((p) => !p.featured && p.lifecycle === "Active"),
    [products]
  )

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
      label: "Active manufacturers",
      value: activeManufacturersDisplay.toLocaleString(),
      helper: `${412 + (oemManagedCount - INITIAL_MANUFACTURERS.filter((m) => m.stewardship === "OEM Managed").length)} OEM managed`,
    },
    {
      id: "dash-pending-claims",
      label: "Pending OEM claims",
      value: pendingClaims.length,
      helper: `${pendingRegistrations.length} business registration${pendingRegistrations.length === 1 ? "" : "s"} pending`,
    },
    {
      id: "dash-in-review",
      label: "Products in review",
      value: lifecycleQueue.length,
      helper: "In Review & In Progress workflow items",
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

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Operational overview of live PPE catalog curation, OEM stewardship claims, business registrations, and homepage merchandising.
          </p>
        </div>

        <Button
          onClick={onNavigateCatalog}
          className="whitespace-nowrap shrink-0"
        >
          Open catalog & specs
          <ArrowRightIcon className="size-4" />
        </Button>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Action Queues: Pending OEM claims & Business registrations side-by-side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Queue A: Pending OEM claims */}
        <Card className="shadow-none overflow-hidden flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
            <div>
              <CardTitle className="font-heading text-base font-semibold">
                Pending OEM claims ({pendingClaims.length})
              </CardTitle>
              <CardDescription className="mt-1">
                Brand ownership transfer requests awaiting corporate proof verification.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="whitespace-nowrap shrink-0 text-xs"
              onClick={onNavigateManufacturers}
            >
              View all claims
            </Button>
          </CardHeader>
          <CardContent className="p-0 border-t flex-1">
            {pendingClaims.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">No pending OEM claims</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All submitted brand stewardship claims have been reviewed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {pendingClaims.slice(0, 5).map((claim) => (
                  <div
                    key={claim.id}
                    onClick={() => onOpenClaim(claim.id)}
                    className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/35 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {claim.brandName}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span className="font-mono truncate">
                          {claim.corporateEmail}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {claim.affectedSkus} SKUs
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto whitespace-nowrap shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpenClaim(claim.id)
                      }}
                    >
                      View details
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Queue B: Business registrations */}
        <Card className="shadow-none overflow-hidden flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
            <div>
              <CardTitle className="font-heading text-base font-semibold">
                Business registrations ({pendingRegistrations.length})
              </CardTitle>
              <CardDescription className="mt-1">
                Incoming applications from the public Register your business form awaiting review.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="whitespace-nowrap shrink-0 text-xs"
              onClick={onNavigateRegistrations}
            >
              View queue
            </Button>
          </CardHeader>
          <CardContent className="p-0 border-t flex-1">
            {pendingRegistrations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">
                  No pending business registrations
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All incoming company applications have been reviewed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {pendingRegistrations.slice(0, 5).map((reg) => (
                  <div
                    key={reg.id}
                    onClick={() => onOpenRegistration(reg.id)}
                    className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/35 transition-colors cursor-pointer"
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
                        <span className="font-mono truncate">
                          {reg.corporateEmail}
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto whitespace-nowrap shrink-0"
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
          </CardContent>
        </Card>
      </div>

      {/* Queue C: Lifecycle queue */}
      <Card className="shadow-none overflow-hidden">
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
          <div>
            <CardTitle className="font-heading text-base font-semibold">
              Lifecycle queue ({lifecycleQueue.length})
            </CardTitle>
            <CardDescription className="mt-1">
              Products currently in In Review or In Progress awaiting approval.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="whitespace-nowrap shrink-0 text-xs"
            onClick={onNavigateCatalog}
          >
            View catalog
          </Button>
        </CardHeader>
        <CardContent className="p-0 border-t">
          {lifecycleQueue.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <CheckCircle2Icon className="size-5 text-muted-foreground mb-2" />
              <p className="text-sm font-medium">Lifecycle queue is clear</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                No products are waiting in In Review or In Progress.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {lifecycleQueue.map((product) => (
                <div
                  key={product.id}
                  onClick={() => onOpenProduct(product.id)}
                  className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-foreground truncate">
                      {product.manufacturer} · {product.name}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span className="font-mono">{product.sku}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.category}</span>
                      <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium leading-none text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400">
                        {formatLifecycleLabel(product.lifecycle)}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto whitespace-nowrap shrink-0"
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
        </CardContent>
      </Card>

      {/* 4. Homepage Merchandising Card */}
      <Card className="shadow-none overflow-hidden">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
              <StarIcon className="size-4 text-muted-foreground" />
              Homepage merchandising
            </CardTitle>
            <CardDescription className="mt-1">
              Pinned featured products shown on the VezaOne homepage ({featuredProducts.length} of {MAX_FEATURED_SLOTS} slots used). Reorder priority or remove items below.
            </CardDescription>
          </div>

          {featuredProducts.length < MAX_FEATURED_SLOTS &&
            unfeaturedCandidates.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
                <Select
                  value={pinCandidateId}
                  onValueChange={setPinCandidateId}
                >
                  <SelectTrigger className="w-full sm:w-56">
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
                  size="sm"
                  disabled={!pinCandidateId}
                  onClick={handlePinProduct}
                  className="whitespace-nowrap shrink-0"
                >
                  <PlusIcon className="size-3.5" />
                  Pin product
                </Button>
              </div>
            )}
        </CardHeader>

        <CardContent className="p-0 border-t">
          {featuredProducts.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-muted-foreground">
              No products are pinned to the homepage yet. Select an active product above or toggle &ldquo;Featured on homepage&rdquo; inside any product editor.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {featuredProducts.map((product, idx) => (
                <div
                  key={product.id}
                  className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-muted/50 font-mono text-xs font-medium text-muted-foreground tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {product.manufacturer} · {product.name}
                        </span>
                        <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted-foreground">
                          Featured
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground truncate">
                        {product.category} · {product.productType} ·{" "}
                        <span className="font-mono">{product.sku}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 justify-end">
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
                      size="sm"
                      className="text-destructive hover:text-destructive whitespace-nowrap"
                      onClick={() => handleRemoveFeatured(product)}
                    >
                      <XIcon className="size-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
