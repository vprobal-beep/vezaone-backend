import * as React from "react"
import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { TabCount, Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  MetricStrip,
  RecordDialog,
  ResourceTable,
  type ColumnConfig,
  type MetricItem,
} from "@/src/wireframe"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { ProductDetailEditor } from "@/src/vezaone/ProductDetailEditor"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import { FilterSelect } from "@/src/vezaone/TableFilterToolbar"
import {
  createDefaultProductDetail,
  formatLifecycleLabel,
  INITIAL_VEZAONE_PRODUCTS,
  NEW_PRODUCT_FIELDS,
  VEZAONE_CATEGORIES,
  VEZAONE_LIFECYCLE_OPTIONS,
  VEZAONE_STANDARDS,
  type StewardshipType,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import {
  INITIAL_TRAINING_LINKS,
  type TrainingLinkRecord,
} from "@/src/vezaone/documents-data"

type StewardshipTab = "all" | "oem" | "vezaone"

function StewardshipPill({ value }: { value: StewardshipType }) {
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

function LifecyclePill({ status }: { status: VezaOneProduct["lifecycle"] }) {
  return <StatusIndicator status={status} label={formatLifecycleLabel(status)} />
}

interface CatalogSpecsViewProps {
  products?: VezaOneProduct[]
  setProducts?: React.Dispatch<React.SetStateAction<VezaOneProduct[]>>
  trainingLinks?: TrainingLinkRecord[]
  setTrainingLinks?: React.Dispatch<React.SetStateAction<TrainingLinkRecord[]>>
  initialEditingProductId?: string | null
  onClearInitialEditingProductId?: () => void
  onManageTrainingLinks?: () => void
}

export function CatalogSpecsView({
  products: controlledProducts,
  setProducts: controlledSetProducts,
  trainingLinks: controlledTrainingLinks,
  setTrainingLinks: controlledSetTrainingLinks,
  initialEditingProductId,
  onClearInitialEditingProductId,
  onManageTrainingLinks,
}: CatalogSpecsViewProps = {}) {
  const [internalProducts, setInternalProducts] = React.useState<
    VezaOneProduct[]
  >(INITIAL_VEZAONE_PRODUCTS)
  const products = controlledProducts ?? internalProducts
  const setProducts = controlledSetProducts ?? setInternalProducts

  const [internalTrainingLinks, setInternalTrainingLinks] = React.useState<
    TrainingLinkRecord[]
  >(INITIAL_TRAINING_LINKS)
  const trainingLinks = controlledTrainingLinks ?? internalTrainingLinks
  const setTrainingLinks =
    controlledSetTrainingLinks ?? setInternalTrainingLinks

  const [editingProductId, setEditingProductId] = React.useState<string | null>(
    initialEditingProductId ?? null
  )
  const [activeTab, setActiveTab] = React.useState<StewardshipTab>("all")
  const [manufacturerFilter, setManufacturerFilter] =
    React.useState<string>("all")
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all")
  const [standardFilter, setStandardFilter] = React.useState<string>("all")
  const [createOpen, setCreateOpen] = React.useState(false)
  const [pendingBulkDeleteIds, setPendingBulkDeleteIds] = React.useState<
    string[] | null
  >(null)

  React.useEffect(() => {
    if (initialEditingProductId) {
      setEditingProductId(initialEditingProductId)
      onClearInitialEditingProductId?.()
    }
  }, [initialEditingProductId, onClearInitialEditingProductId])

  const editingProduct = React.useMemo(
    () => products.find((p) => p.id === editingProductId) ?? null,
    [products, editingProductId]
  )

  const totalCount = products.length
  const oemCount = products.filter((p) => p.stewardship === "OEM Managed").length
  const vezaCount = products.filter(
    (p) => p.stewardship === "VezaOne Managed"
  ).length
  const activeCount = products.filter((p) => p.lifecycle === "Active").length

  const metrics: MetricItem[] = [
    {
      id: "cat-total",
      label: "Listed products",
      value: totalCount,
      helper: `${activeCount} active · ${totalCount - activeCount} workflow or retired`,
    },
    {
      id: "cat-oem",
      label: "OEM managed",
      value: oemCount,
      helper: `${totalCount > 0 ? Math.round((oemCount / totalCount) * 100) : 0}% of catalog`,
    },
    {
      id: "cat-veza",
      label: "VezaOne managed",
      value: vezaCount,
      helper: `${totalCount > 0 ? Math.round((vezaCount / totalCount) * 100) : 0}% of catalog`,
    },
  ]

  const manufacturerOptions = React.useMemo(
    () =>
      Array.from(
        new Set(products.map((p) => p.manufacturer.trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
    [products]
  )

  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      if (activeTab === "oem" && p.stewardship !== "OEM Managed") return false
      if (activeTab === "vezaone" && p.stewardship !== "VezaOne Managed")
        return false
      if (manufacturerFilter !== "all" && p.manufacturer !== manufacturerFilter)
        return false
      if (categoryFilter !== "all" && p.category !== categoryFilter)
        return false
      if (standardFilter !== "all" && !p.standards.includes(standardFilter))
        return false
      return true
    })
  }, [products, activeTab, manufacturerFilter, categoryFilter, standardFilter])

  const columns: ColumnConfig<VezaOneProduct>[] = [
    {
      key: "sku",
      header: "SKU / Part #",
      className:
        "hidden xl:table-cell w-32 text-xs text-muted-foreground tabular-nums",
      render: (row) => row.sku,
    },
    {
      key: "name",
      header: "Product & model",
      className: "whitespace-normal",
      render: (row) => (
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {row.manufacturer} · {row.name}
            </span>
            {row.featured && (
              <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[11px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                Featured
              </span>
            )}
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Model: {row.model}
            <span className="xl:hidden tabular-nums">
              {" "}
              · SKU: {row.sku}
            </span>
            {row.standards.length > 0 && (
              <span className="xl:hidden tabular-nums">
                {" "}
                · {row.standards.join(" / ")}
              </span>
            )}
            <span className="tabular-nums"> · Updated {row.updatedAt}</span>
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category & type",
      className: "whitespace-normal",
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-sm text-[var(--text-primary)]">{row.category}</span>
          <span className="text-xs text-[var(--text-muted)]">
            {row.productType}
          </span>
        </div>
      ),
    },
    {
      key: "standards",
      header: "Standards",
      className: "hidden xl:table-cell tabular-nums text-xs text-[var(--text-muted)]",
      render: (row) =>
        row.standards.length > 0 ? row.standards.join(" · ") : "—",
    },
    {
      key: "stewardship",
      header: "Stewardship",
      className: "whitespace-nowrap",
      render: (row) => <StewardshipPill value={row.stewardship} />,
    },
    {
      key: "lifecycle",
      header: "Lifecycle (internal)",
      className: "whitespace-nowrap",
      render: (row) => <LifecyclePill status={row.lifecycle} />,
    },
    {
      key: "viewDetails",
      header: "",
      align: "right",
      className: "w-28",
      render: (row) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="whitespace-nowrap"
          onClick={(e) => {
            e.stopPropagation()
            setEditingProductId(row.id)
          }}
        >
          View details
        </Button>
      ),
    },
  ]

  if (editingProduct) {
    return (
      <ProductDetailEditor
        product={editingProduct}
        allProducts={products}
        trainingLinks={trainingLinks}
        onBack={() => setEditingProductId(null)}
        onManageTrainingLinks={onManageTrainingLinks}
        onAddTrainingLink={(link) =>
          setTrainingLinks((prev) => [link, ...prev])
        }
        onSave={(updated) => {
          setProducts((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          )
          setEditingProductId(null)
          toast.success(`Saved changes to ${updated.manufacturer} ${updated.name}`)
        }}
        onDelete={(id) => {
          const target = products.find((p) => p.id === id)
          setProducts((prev) => prev.filter((p) => p.id !== id))
          setEditingProductId(null)
          if (target) {
            toast.success(`Removed ${target.name} (${target.sku})`)
          }
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Section Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "Catalog & Specs" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Catalog & Specs
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Master product and SKU registry powering search results, product detail pages, comparisons, and configurators.
          </p>
        </div>
      </div>

      {/* Catalog Summary Strip */}
      <MetricStrip metrics={metrics} />

      {/* Stewardship Tabs + Inline Primary CTA & Table */}
      <div className="flex flex-col gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as StewardshipTab)}
          className="w-full"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
            <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
              <TabsTrigger value="all" className="whitespace-nowrap shrink-0">
                <span>All products</span>
                <TabCount count={totalCount} />
              </TabsTrigger>
              <TabsTrigger value="oem" className="whitespace-nowrap shrink-0">
                <span>OEM managed</span>
                <TabCount count={oemCount} />
              </TabsTrigger>
              <TabsTrigger value="vezaone" className="whitespace-nowrap shrink-0">
                <span>VezaOne managed</span>
                <TabCount count={vezaCount} />
              </TabsTrigger>
            </TabsList>

            <Button
              onClick={() => setCreateOpen(true)}
              className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              New product
            </Button>
          </div>
        </Tabs>

        {/* Master Product Table */}
        <ResourceTable
        rows={filteredProducts}
        totalRowsCount={
          activeTab === "oem"
            ? oemCount
            : activeTab === "vezaone"
              ? vezaCount
              : totalCount
        }
        columns={columns}
        searchPlaceholder="Search product, model, SKU, or OEM..."
        filterLabel="Lifecycle"
        filterOptions={VEZAONE_LIFECYCLE_OPTIONS}
        getFilterValue={(row) => row.lifecycle}
        getSearchText={(row) =>
          `${row.sku} ${row.manufacturer} ${row.name} ${row.model} ${row.category} ${row.productType}`
        }
        toolbarExtras={
          <>
            <FilterSelect
              label="OEM"
              value={manufacturerFilter}
              onValueChange={setManufacturerFilter}
              options={manufacturerOptions.map((mfr) => ({
                value: mfr,
                label: mfr,
              }))}
            />
            <FilterSelect
              label="Category"
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              options={VEZAONE_CATEGORIES.map((cat) => ({
                value: cat,
                label: cat,
              }))}
            />
            <FilterSelect
              label="Standards"
              value={standardFilter}
              onValueChange={setStandardFilter}
              options={VEZAONE_STANDARDS.map((std) => ({
                value: std,
                label: std,
              }))}
            />
          </>
        }
        hasExtraFilters={
          manufacturerFilter !== "all" ||
          categoryFilter !== "all" ||
          standardFilter !== "all"
        }
        onResetExtraFilters={() => {
          setManufacturerFilter("all")
          setCategoryFilter("all")
          setStandardFilter("all")
        }}
        onRowClick={(row) => setEditingProductId(row.id)}
        renderMobileRow={(row) => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {row.manufacturer} · {row.name}
                </span>
                {row.featured && (
                  <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[11px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                    Featured
                  </span>
                )}
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                <span>Model: {row.model}</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">SKU: {row.sku}</span>
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                <span>{row.category}</span>
                <span aria-hidden="true"> · </span>
                <span>{row.productType}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                <StewardshipPill value={row.stewardship} />
                <LifecyclePill status={row.lifecycle} />
                {row.standards.length > 0 && (
                  <span className="tabular-nums text-[var(--text-muted)]">
                    {row.standards.join(" / ")}
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto whitespace-nowrap"
                onClick={(e) => {
                  e.stopPropagation()
                  setEditingProductId(row.id)
                }}
              >
                View details
              </Button>
            </div>
          </div>
        )}
        bulkActionLabel="Delete selected"
        onBulkAction={(ids) => {
          setPendingBulkDeleteIds(ids)
        }}
        emptyTitle="No products match the selected filters"
        emptyDescription="Clear the category, standard, or stewardship filter—or add a new product to the VezaOne catalog."
        />
      </div>

      {/* Create New Product Dialog */}
      <RecordDialog<VezaOneProduct>
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New catalog product"
        description="Register a product, model, and SKU for specification curation."
        fields={NEW_PRODUCT_FIELDS}
        initialValues={{
          id: "",
          sku: "",
          manufacturer: "3M",
          name: "",
          model: "",
          category: "Head Protection",
          productType: "Safety Helmet",
          standards: ["ANSI"],
          stewardship: "VezaOne Managed",
          lifecycle: "Draft",
          updatedAt: "Just now",
          ...createDefaultProductDetail("Head Protection", "Safety Helmet", [
            "ANSI",
          ]),
        }}
        submitLabel="Add to catalog"
        onSubmit={(values) => {
          const nextId = `PRD-${String(products.length + 1).padStart(3, "0")}`
          const defaults = createDefaultProductDetail(
            values.category,
            values.productType,
            ["ANSI"]
          )
          const created: VezaOneProduct = {
            ...values,
            ...defaults,
            id: nextId,
            standards: ["ANSI"],
            updatedAt: "Just now",
          }
          setProducts((prev) => [created, ...prev])
          setActiveTab("all")
          setEditingProductId(nextId)
          toast.success(
            `Added ${created.manufacturer} ${created.name} (${created.sku})`
          )
        }}
      />

      <ConfirmRemoveDialog
        open={pendingBulkDeleteIds !== null}
        onOpenChange={(open) => {
          if (!open) setPendingBulkDeleteIds(null)
        }}
        title={
          pendingBulkDeleteIds && pendingBulkDeleteIds.length === 1
            ? "Delete selected product?"
            : `Delete ${pendingBulkDeleteIds?.length ?? 0} selected products?`
        }
        description="This will remove the selected product(s) and their linked specifications from the catalog. This action cannot be undone."
        confirmLabel={
          pendingBulkDeleteIds && pendingBulkDeleteIds.length === 1
            ? "Delete product"
            : "Delete products"
        }
        onConfirm={() => {
          if (!pendingBulkDeleteIds) return
          const ids = pendingBulkDeleteIds
          setProducts((prev) => prev.filter((p) => !ids.includes(p.id)))
          toast.success(`Removed ${ids.length} product(s) from catalog`)
          setPendingBulkDeleteIds(null)
        }}
      />
    </div>
  )
}
