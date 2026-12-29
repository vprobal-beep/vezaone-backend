import * as React from "react"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  EyeIcon,
  ImageIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import {
  formatLifecycleLabel,
  type ProductPhoto,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import { CategoryIcon } from "@/src/vezaone/CategoryIcon"
import { ConfigurableTableToolbar } from "@/src/vezaone/ConfigurableTableToolbar"
import {
  DEFAULT_TABLE_USER_KEY,
  type FilterFieldConfig,
  type TableColumnDef,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { useConfigurableTableState } from "@/src/vezaone/useConfigurableTable"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import { MetricStrip, type MetricItem } from "@/src/wireframe"

type MediaFilterTab = "all" | "primary"

const MEDIA_TABLE_ID = "platform-media-photos"
const MIN_PHOTO_LONGEST_EDGE_PX = 800
const RECOMMENDED_PHOTO_LONGEST_EDGE_PX = 2000
const MAX_PHOTO_FILE_BYTES = 15 * 1024 * 1024

interface MediaPhotoRow extends Record<string, unknown> {
  id: string
  photoId: string
  productId: string
  productName: string
  sku: string
  manufacturer: string
  category: string
  lifecycle: VezaOneProduct["lifecycle"]
  title: string
  dimensions: string
  format: ProductPhoto["format"]
  url: string
  isPrimary: boolean
  photo: ProductPhoto
  product: VezaOneProduct
}

interface ProductMediaGroup {
  product: VezaOneProduct
  photos: MediaPhotoRow[]
}

interface MediaLibraryViewProps {
  products: VezaOneProduct[]
  setProducts: React.Dispatch<React.SetStateAction<VezaOneProduct[]>>
  onOpenProduct?: (productId: string) => void
  currentUserKey?: string
}

function formatUploadFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function detectPhotoFormat(fileName: string): ProductPhoto["format"] {
  const ext = fileName.split(".").pop()?.toLowerCase()
  if (ext === "jpg" || ext === "jpeg") return "JPG"
  if (ext === "webp") return "WEBP"
  return "PNG"
}

function PhotoPreviewImage({
  url,
  alt,
  className = "h-full w-full object-contain p-2",
  fallbackLabel = "Preview unavailable",
}: {
  url: string
  alt: string
  className?: string
  fallbackLabel?: string
}) {
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    setFailed(false)
  }, [url])

  if (!url || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100/70 px-3 text-center text-muted-foreground">
        <ImageIcon className="size-7 text-muted-foreground/50" />
        <span className="text-[11px] font-medium">{fallbackLabel}</span>
      </div>
    )
  }

  return (
    <img
      src={url}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}

export function MediaLibraryView({
  products,
  setProducts,
  onOpenProduct,
  currentUserKey = DEFAULT_TABLE_USER_KEY,
}: MediaLibraryViewProps) {
  const [activeTab, setActiveTab] = React.useState<MediaFilterTab>("all")
  const [collapsedProducts, setCollapsedProducts] = React.useState<
    Record<string, boolean>
  >({})
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [uploadTargetProductId, setUploadTargetProductId] = React.useState<
    string | undefined
  >(undefined)
  const [previewTarget, setPreviewTarget] = React.useState<{
    productId: string
    photoId: string
  } | null>(null)
  const [pendingRemoval, setPendingRemoval] =
    React.useState<MediaPhotoRow | null>(null)

  const allPhotoRows = React.useMemo<MediaPhotoRow[]>(() => {
    const rows: MediaPhotoRow[] = []
    for (const product of products) {
      for (const photo of product.photos) {
        rows.push({
          id: `${product.id}:${photo.id}`,
          photoId: photo.id,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          manufacturer: product.manufacturer,
          category: product.category,
          lifecycle: product.lifecycle,
          title: photo.title,
          dimensions: photo.dimensions,
          format: photo.format,
          url: photo.url,
          isPrimary: Boolean(photo.isPrimary),
          photo,
          product,
        })
      }
    }
    return rows
  }, [products])

  const tabRows = React.useMemo(() => {
    if (activeTab === "primary") {
      return allPhotoRows.filter((row) => row.isPrimary)
    }
    return allPhotoRows
  }, [allPhotoRows, activeTab])

  const filterFields = React.useMemo<FilterFieldConfig<MediaPhotoRow>[]>(
    () => [
      {
        key: "manufacturer",
        label: "OEM",
        type: "select",
        getValue: (r) => r.manufacturer,
        getOptions: (rows) =>
          Array.from(
            new Set(rows.map((r) => r.manufacturer.trim()).filter(Boolean))
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((m) => ({ value: m, label: m })),
        allowEmptyChecks: false,
      },
      {
        key: "category",
        label: "Category",
        type: "select",
        getValue: (r) => r.category,
        getOptions: (rows) =>
          Array.from(
            new Set(rows.map((r) => r.category.trim()).filter(Boolean))
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((cat) => ({ value: cat, label: cat })),
        allowEmptyChecks: false,
      },
      {
        key: "format",
        label: "Format",
        type: "select",
        getValue: (r) => r.format,
        getOptions: () => [
          { value: "JPG", label: "JPG" },
          { value: "PNG", label: "PNG" },
          { value: "WEBP", label: "WEBP" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "isPrimary",
        label: "Primary photo",
        type: "boolean",
        getValue: (r) => r.isPrimary,
      },
      {
        key: "productName",
        label: "Product name",
        type: "text",
        getValue: (r) => r.productName,
      },
      {
        key: "sku",
        label: "SKU",
        type: "text",
        getValue: (r) => r.sku,
      },
      {
        key: "title",
        label: "Photo title",
        type: "text",
        getValue: (r) => r.title,
      },
    ],
    []
  )

  const columns = React.useMemo<TableColumnDef<MediaPhotoRow>[]>(() => [], [])

  const defaultPreferences = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["manufacturer", "category"],
      columnOrder: [],
      visibleColumns: {},
      groupBy: "none",
    }),
    []
  )

  const searchPredicate = React.useCallback(
    (row: MediaPhotoRow, q: string) =>
      row.title.toLowerCase().includes(q) ||
      row.productName.toLowerCase().includes(q) ||
      row.sku.toLowerCase().includes(q) ||
      row.manufacturer.toLowerCase().includes(q) ||
      row.category.toLowerCase().includes(q) ||
      row.format.toLowerCase().includes(q),
    []
  )

  const mediaTable = useConfigurableTableState<MediaPhotoRow>({
    tableId: MEDIA_TABLE_ID,
    currentUserKey,
    level: "standard",
    rows: tabRows,
    fields: filterFields,
    columns,
    groupingOptions: [],
    defaultPreferences,
    searchPredicate,
  })

  const productGroups = React.useMemo<ProductMediaGroup[]>(() => {
    const map = new Map<string, ProductMediaGroup>()
    for (const row of mediaTable.filteredRows) {
      const existing = map.get(row.productId)
      if (existing) {
        existing.photos.push(row)
      } else {
        map.set(row.productId, {
          product: row.product,
          photos: [row],
        })
      }
    }
    return Array.from(map.values())
  }, [mediaTable.filteredRows])

  const allGroupsCollapsed =
    productGroups.length > 0 &&
    productGroups.every((g) => Boolean(collapsedProducts[g.product.id]))

  function toggleProductCollapsed(productId: string) {
    setCollapsedProducts((prev) => ({
      ...prev,
      [productId]: !prev[productId],
    }))
  }

  function toggleAllGroups() {
    if (allGroupsCollapsed) {
      setCollapsedProducts({})
    } else {
      setCollapsedProducts(
        Object.fromEntries(productGroups.map((g) => [g.product.id, true]))
      )
    }
  }

  const totalPhotosCount = allPhotoRows.length
  const productsWithPhotosCount = products.filter(
    (p) => p.photos.length > 0
  ).length
  const primaryPhotosCount = allPhotoRows.filter((r) => r.isPrimary).length
  const productsWithoutPhotosCount = products.length - productsWithPhotosCount

  const metrics: MetricItem[] = [
    {
      id: "media-total",
      label: "Total photos",
      value: totalPhotosCount,
      helper: "Uploaded across product galleries",
    },
    {
      id: "media-products",
      label: "Products with photos",
      value: productsWithPhotosCount,
      helper: `Of ${products.length} catalog products`,
    },
    {
      id: "media-primary",
      label: "Primary images",
      value: primaryPhotosCount,
      helper: "Hero packshots shown in listings",
    },
    {
      id: "media-missing",
      label: "Missing imagery",
      value: productsWithoutPhotosCount,
      helper: "Catalog products with 0 photos",
    },
  ]

  const livePreviewRow = React.useMemo(() => {
    if (!previewTarget) return null
    return (
      allPhotoRows.find(
        (row) =>
          row.productId === previewTarget.productId &&
          row.photoId === previewTarget.photoId
      ) ?? null
    )
  }, [allPhotoRows, previewTarget])

  function handleSetPrimaryPhoto(row: MediaPhotoRow) {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === row.productId
          ? {
              ...product,
              updatedAt: "Just now",
              photos: product.photos.map((photo) => ({
                ...photo,
                isPrimary: photo.id === row.photoId,
              })),
            }
          : product
      )
    )
    toast.success(
      `Set "${row.title}" as primary photo for ${row.productName}`
    )
  }

  function handleRemovePhoto(row: MediaPhotoRow) {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === row.productId
          ? {
              ...product,
              updatedAt: "Just now",
              photos: product.photos.filter(
                (photo) => photo.id !== row.photoId
              ),
            }
          : product
      )
    )
    if (
      previewTarget &&
      previewTarget.productId === row.productId &&
      previewTarget.photoId === row.photoId
    ) {
      setPreviewTarget(null)
    }
    toast.success(`Removed "${row.title}" from ${row.productName}`)
  }

  function handleUploadPhoto(payload: {
    productId: string
    title: string
    dimensions: string
    format: ProductPhoto["format"]
    url: string
    isPrimary: boolean
  }) {
    const targetProduct = products.find((p) => p.id === payload.productId)
    if (!targetProduct) return

    const newPhotoId = `ph-${Date.now()}`
    setProducts((prev) =>
      prev.map((product) => {
        if (product.id !== payload.productId) return product
        const shouldBePrimary =
          payload.isPrimary || product.photos.length === 0
        const existingPhotos = shouldBePrimary
          ? product.photos.map((p) => ({ ...p, isPrimary: false }))
          : product.photos
        return {
          ...product,
          updatedAt: "Just now",
          photos: [
            ...existingPhotos,
            {
              id: newPhotoId,
              title: payload.title,
              dimensions: payload.dimensions,
              format: payload.format,
              url: payload.url,
              isPrimary: shouldBePrimary,
            },
          ],
        }
      })
    )
    setCollapsedProducts((prev) => ({
      ...prev,
      [payload.productId]: false,
    }))
    toast.success(
      `Uploaded "${payload.title}" to ${targetProduct.manufacturer} ${targetProduct.name}`
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Section Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "Media" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Media
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Browse, verify, and manage all uploaded product photos grouped by product across the catalog.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Primary Action */}
      <div className="flex flex-col gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as MediaFilterTab)}
          className="w-full"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
            <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
              <TabsTrigger value="all" className="whitespace-nowrap shrink-0">
                <span>Uploaded photos</span>
                <TabCount count={totalPhotosCount} />
              </TabsTrigger>
              <TabsTrigger
                value="primary"
                className="whitespace-nowrap shrink-0"
              >
                <span>Primary only</span>
                <TabCount count={primaryPhotosCount} />
              </TabsTrigger>
            </TabsList>

            <Button
              type="button"
              onClick={() => {
                setUploadTargetProductId(undefined)
                setUploadOpen(true)
              }}
              className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              Upload photo
            </Button>
          </div>

          <TabDescription className="pt-1">
            {activeTab === "primary"
              ? "Primary hero images displayed in search results and category shelves, grouped by product."
              : "All uploaded packshots and product gallery imagery organized by catalog product."}
          </TabDescription>
        </Tabs>

        {/* 4. Filterable Grouped Photo Gallery */}
        <Card className="overflow-hidden py-0 gap-0">
          <ConfigurableTableToolbar<MediaPhotoRow>
            level={mediaTable.level}
            fields={filterFields}
            allRows={tabRows}
            appliedRules={mediaTable.appliedRules}
            onApplyRules={mediaTable.handleApplyRules}
            onUpdatePinnedRule={mediaTable.handleUpdatePinnedRule}
            onRemoveRule={mediaTable.handleRemoveRule}
            onClearFilters={mediaTable.handleClearFilters}
            search={mediaTable.search}
            onSearchChange={mediaTable.setSearch}
            searchPlaceholder="Search photo title, product, SKU, or OEM..."
            shownCount={mediaTable.filteredRows.length}
            totalCount={tabRows.length}
            entitySingular="photo"
            entityPlural="photos"
            preferences={mediaTable.preferences}
            defaultPreferences={defaultPreferences}
            columns={columns}
            groupingOptions={[]}
            onSavePreferences={mediaTable.persistPreferences}
          />

          {productGroups.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[var(--surface-tint)]/55 px-4 py-2 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Grouped by product ·{" "}
                <span className="font-medium text-foreground">
                  {productGroups.length}{" "}
                  {productGroups.length === 1 ? "product" : "products"}
                </span>{" "}
                · {mediaTable.filteredRows.length}{" "}
                {mediaTable.filteredRows.length === 1 ? "photo" : "photos"}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleAllGroups}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground whitespace-nowrap shrink-0"
              >
                {allGroupsCollapsed ? (
                  <>
                    <ChevronsUpDownIcon className="size-3.5" />
                    Expand all
                  </>
                ) : (
                  <>
                    <ChevronsDownUpIcon className="size-3.5" />
                    Collapse all
                  </>
                )}
              </Button>
            </div>
          )}

          {productGroups.length === 0 ? (
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground">
                <ImageIcon className="size-5" />
              </div>
              <p className="font-heading text-base font-medium text-foreground">
                {mediaTable.isFiltered
                  ? "No uploaded photos match the active filters"
                  : "No product photos uploaded yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md">
                {mediaTable.isFiltered
                  ? "Reset your search or filter selections to inspect uploaded product photos."
                  : "Upload studio packshots or product imagery to associate them with catalog SKUs."}
              </p>
              <div className="mt-4 flex items-center gap-2">
                {mediaTable.isFiltered && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={mediaTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => {
                    setUploadTargetProductId(undefined)
                    setUploadOpen(true)
                  }}
                >
                  <PlusIcon className="size-4" />
                  Upload photo
                </Button>
              </div>
            </CardContent>
          ) : (
            <div className="divide-y divide-border">
              {productGroups.map(({ product, photos }) => {
                const isCollapsed = Boolean(collapsedProducts[product.id])
                return (
                  <section
                    key={product.id}
                    aria-label={`${product.manufacturer} ${product.name} photos`}
                  >
                    {/* Product Group Header */}
                    <div className="flex flex-col gap-2.5 bg-[var(--surface-tint)]/75 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={() => toggleProductCollapsed(product.id)}
                        aria-expanded={!isCollapsed}
                        className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer group"
                      >
                        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground group-hover:bg-white/80 group-hover:text-foreground transition-colors">
                          {isCollapsed ? (
                            <ChevronRightIcon className="size-4" />
                          ) : (
                            <ChevronDownIcon className="size-4" />
                          )}
                        </span>
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-white">
                          <CategoryIcon
                            categoryName={product.category}
                            className="size-4"
                          />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                            <span className="text-sm font-semibold text-foreground truncate">
                              {product.name}
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {photos.length}{" "}
                              {photos.length === 1 ? "photo" : "photos"}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
                            <span className="font-medium text-foreground/80">
                              {product.manufacturer}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {product.sku}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatLifecycleLabel(product.lifecycle)}</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 pl-9 sm:pl-0 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setUploadTargetProductId(product.id)
                            setUploadOpen(true)
                          }}
                          className="h-8 bg-white text-xs whitespace-nowrap shrink-0"
                        >
                          <PlusIcon className="size-3.5" />
                          Add photo
                        </Button>
                        {onOpenProduct && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onOpenProduct(product.id)}
                            className="h-8 text-xs text-[var(--text-link)] hover:text-[var(--blue)] whitespace-nowrap shrink-0"
                          >
                            <span>Open product</span>
                            <ExternalLinkIcon className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Grouped Photo Grid */}
                    {!isCollapsed && (
                      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 bg-white">
                        {photos.map((row) => (
                          <div
                            key={row.id}
                            className="flex flex-col justify-between overflow-hidden rounded-md border border-border bg-white transition-colors hover:border-[#b5cde8]"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewTarget({
                                  productId: row.productId,
                                  photoId: row.photoId,
                                })
                              }
                              aria-label={`Preview ${row.title} for ${row.productName}`}
                              className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden border-b border-border bg-slate-50/75 cursor-pointer"
                            >
                              <PhotoPreviewImage
                                url={row.url}
                                alt={`${row.productName} — ${row.title}`}
                                className="h-full w-full object-contain p-2 transition-transform duration-200 group-hover:scale-[1.02]"
                              />
                            </button>

                            <div className="flex items-start justify-between gap-2 p-3">
                              <div className="flex flex-col min-w-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewTarget({
                                      productId: row.productId,
                                      photoId: row.photoId,
                                    })
                                  }
                                  className="text-left text-sm font-medium text-foreground truncate hover:text-[var(--blue)] transition-colors cursor-pointer"
                                  title={row.title}
                                >
                                  {row.title}
                                </button>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                                  <span>{row.dimensions}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{row.format}</span>
                                  {row.isPrimary && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-medium text-[var(--blue)]">
                                        Primary
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <ActionOverflowMenu
                                buttonSize="size-7"
                                triggerAriaLabel={`Actions for ${row.title}`}
                                triggerTitle="Photo actions"
                                actions={[
                                  {
                                    key: "preview",
                                    label: "Preview photo",
                                    icon: <EyeIcon className="size-3.5" />,
                                    onSelect: () =>
                                      setPreviewTarget({
                                        productId: row.productId,
                                        photoId: row.photoId,
                                      }),
                                  },
                                  !row.isPrimary && {
                                    key: "primary",
                                    label: "Set as primary",
                                    icon: <StarIcon className="size-3.5" />,
                                    onSelect: () => handleSetPrimaryPhoto(row),
                                  },
                                  onOpenProduct && {
                                    key: "open-product",
                                    label: "Open product",
                                    icon: (
                                      <ExternalLinkIcon className="size-3.5" />
                                    ),
                                    onSelect: () =>
                                      onOpenProduct(row.productId),
                                  },
                                  {
                                    key: "remove",
                                    label: "Remove photo",
                                    icon: <Trash2Icon className="size-3.5" />,
                                    destructive: true,
                                    onSelect: () => setPendingRemoval(row),
                                  },
                                ]}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Photo Preview Lightbox Dialog */}
      <Dialog
        open={Boolean(livePreviewRow)}
        onOpenChange={(open) => {
          if (!open) setPreviewTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          {livePreviewRow && (
            <>
              <DialogHeader>
                <DialogTitle className="pr-6">
                  {livePreviewRow.title}
                </DialogTitle>
                <DialogDescription className="tabular-nums">
                  {livePreviewRow.manufacturer} · {livePreviewRow.productName} (
                  {livePreviewRow.sku}) · {livePreviewRow.dimensions} ·{" "}
                  {livePreviewRow.format}
                  {livePreviewRow.isPrimary ? " · Primary photo" : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="flex max-h-[60vh] min-h-[260px] w-full items-center justify-center overflow-hidden rounded-md border border-border bg-slate-50/80">
                <PhotoPreviewImage
                  url={livePreviewRow.url}
                  alt={`${livePreviewRow.productName} — ${livePreviewRow.title}`}
                  className="max-h-[58vh] w-full object-contain p-4"
                />
              </div>

              <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {!livePreviewRow.isPrimary && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetPrimaryPhoto(livePreviewRow)}
                    >
                      <StarIcon className="size-3.5" />
                      Set as primary
                    </Button>
                  )}
                  {onOpenProduct && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const productId = livePreviewRow.productId
                        setPreviewTarget(null)
                        onOpenProduct(productId)
                      }}
                    >
                      <ExternalLinkIcon className="size-3.5" />
                      Open product
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setPendingRemoval(livePreviewRow)}
                  >
                    <Trash2Icon className="size-3.5" />
                    Remove photo
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewTarget(null)}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Upload Photo Dialog */}
      <UploadMediaPhotoDialog
        open={uploadOpen}
        onOpenChange={(open) => {
          setUploadOpen(open)
          if (!open) setUploadTargetProductId(undefined)
        }}
        products={products}
        lockedProductId={uploadTargetProductId}
        onSubmit={handleUploadPhoto}
      />

      {/* Remove Photo Confirmation */}
      <ConfirmRemoveDialog
        open={Boolean(pendingRemoval)}
        onOpenChange={(open) => {
          if (!open) setPendingRemoval(null)
        }}
        title="Remove photo?"
        description={
          pendingRemoval ? (
            <>
              Remove{" "}
              <span className="inline-block rounded bg-[var(--surface-tint)] px-1.5 py-0.5 font-semibold text-[#081b49] border border-[var(--border-subtle)]">
                {pendingRemoval.title}
              </span>{" "}
              from {pendingRemoval.manufacturer} {pendingRemoval.productName}?
              {pendingRemoval.isPrimary
                ? " Another photo should be marked as primary afterward."
                : ""}
            </>
          ) : null
        }
        confirmLabel="Remove photo"
        onConfirm={() => {
          if (pendingRemoval) {
            handleRemovePhoto(pendingRemoval)
            setPendingRemoval(null)
          }
        }}
      />
    </div>
  )
}

function UploadMediaPhotoDialog({
  open,
  onOpenChange,
  products,
  lockedProductId,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: VezaOneProduct[]
  lockedProductId?: string
  onSubmit: (payload: {
    productId: string
    title: string
    dimensions: string
    format: ProductPhoto["format"]
    url: string
    isPrimary: boolean
  }) => void
}) {
  const [productId, setProductId] = React.useState("")
  const [title, setTitle] = React.useState("")
  const [dimensions, setDimensions] = React.useState("")
  const [format, setFormat] = React.useState<ProductPhoto["format"] | "">("")
  const [assetUrl, setAssetUrl] = React.useState("")
  const [isPrimary, setIsPrimary] = React.useState(false)
  const [selectedFile, setSelectedFile] = React.useState<{
    name: string
    size: string
    dataUrl: string
    width: number
    height: number
    longestEdge: number
  } | null>(null)
  const [uploadError, setUploadError] = React.useState<string | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    if (open) {
      setProductId(lockedProductId ?? "")
      setTitle("")
      setDimensions("")
      setFormat("")
      setAssetUrl("")
      setIsPrimary(false)
      setSelectedFile(null)
      setUploadError(null)
      setIsDragging(false)
    }
  }, [open, lockedProductId])

  const lockedProduct = React.useMemo(
    () =>
      lockedProductId
        ? (products.find((p) => p.id === lockedProductId) ?? null)
        : null,
    [products, lockedProductId]
  )

  function processFile(file: File | undefined) {
    if (!file) return
    setUploadError(null)

    const ext = file.name.split(".").pop()?.toLowerCase()
    const isSupported =
      file.type === "image/png" ||
      file.type === "image/jpeg" ||
      file.type === "image/webp" ||
      ext === "png" ||
      ext === "jpg" ||
      ext === "jpeg" ||
      ext === "webp"
    if (!isSupported) {
      setUploadError(
        "Unsupported file format. Please upload a PNG, JPG, or WEBP image."
      )
      return
    }

    if (file.size > MAX_PHOTO_FILE_BYTES) {
      setUploadError("Image exceeds the 15 MB maximum size.")
      return
    }

    const detectedFormat = detectPhotoFormat(file.name)
    const size = formatUploadFileSize(file.size)
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : ""
      if (!dataUrl) {
        setUploadError("Unable to read the selected image file.")
        return
      }
      const probe = new Image()
      probe.onload = () => {
        const width = probe.naturalWidth
        const height = probe.naturalHeight
        const longestEdge = Math.max(width, height)

        if (longestEdge < MIN_PHOTO_LONGEST_EDGE_PX) {
          setSelectedFile(null)
          setUploadError(
            "Image is too small. Minimum 800 px on the longest edge required."
          )
          return
        }

        setUploadError(null)
        setFormat(detectedFormat)
        setDimensions(`${width} × ${height} px`)
        setSelectedFile({
          name: file.name,
          size,
          dataUrl,
          width,
          height,
          longestEdge,
        })
        if (!title.trim()) {
          const base = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")
          setTitle(base.charAt(0).toUpperCase() + base.slice(1))
        }
      }
      probe.onerror = () => {
        setSelectedFile(null)
        setUploadError(
          "Could not inspect image dimensions. Please try another file."
        )
      }
      probe.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!productId) {
      toast.error("Select a product")
      return
    }
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error("Enter a photo title")
      return
    }
    if (uploadError) {
      toast.error(uploadError)
      return
    }
    const resolvedUrl = selectedFile?.dataUrl || assetUrl.trim()
    if (!resolvedUrl) {
      toast.error("Upload an image file or enter an image URL")
      return
    }
    const resolvedFormat =
      format ||
      (assetUrl.trim() ? detectPhotoFormat(assetUrl.trim()) : "JPG")
    onSubmit({
      productId,
      title: trimmedTitle,
      dimensions: dimensions.trim() || "2000 × 1500 px",
      format: resolvedFormat,
      url: resolvedUrl,
      isPrimary,
    })
    onOpenChange(false)
  }

  const isBelowRecommended =
    selectedFile !== null &&
    selectedFile.longestEdge >= MIN_PHOTO_LONGEST_EDGE_PX &&
    selectedFile.longestEdge < RECOMMENDED_PHOTO_LONGEST_EDGE_PX

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload product photo</DialogTitle>
          <DialogDescription>
            {lockedProduct
              ? `Add product imagery for ${lockedProduct.manufacturer} ${lockedProduct.name} (${lockedProduct.sku}).`
              : "Upload high-resolution imagery or link an asset URL for a catalog product."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          {!lockedProduct && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="media-upload-product">Product</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger id="media-upload-product">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.manufacturer} — {product.name} ({product.sku})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="media-upload-title">Photo title</Label>
            <Input
              id="media-upload-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Helmet — front profile"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Image file</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                processFile(e.target.files?.[0])
                e.target.value = ""
              }}
            />

            {selectedFile ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                    <img
                      src={selectedFile.dataUrl}
                      alt={selectedFile.name}
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {format} · {selectedFile.width} × {selectedFile.height} px ·{" "}
                      {selectedFile.size}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="whitespace-nowrap"
                  >
                    Replace
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove selected image"
                    onClick={() => {
                      setSelectedFile(null)
                      setUploadError(null)
                    }}
                    className="size-8 text-slate-500 hover:text-destructive"
                  >
                    <XIcon className="size-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  processFile(e.dataTransfer.files?.[0])
                }}
                className={`border border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${
                  uploadError
                    ? "border-red-300 bg-red-50/40 hover:border-red-400"
                    : isDragging
                      ? "border-blue-400 bg-blue-50/40"
                      : "border-slate-300 bg-slate-50/50 hover:bg-slate-50 hover:border-blue-400"
                }`}
              >
                <div className="mx-auto mb-2.5 flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500">
                  <UploadIcon className="size-4" />
                </div>
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-blue-700">
                    Click to upload
                  </span>{" "}
                  or drag and drop
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Recommended ≥ {RECOMMENDED_PHOTO_LONGEST_EDGE_PX} px · Min{" "}
                  {MIN_PHOTO_LONGEST_EDGE_PX} px · PNG, JPG, or WEBP · Max 15 MB
                </p>
              </div>
            )}

            {uploadError && (
              <p className="text-xs text-red-600">{uploadError}</p>
            )}
            {isBelowRecommended && (
              <p className="text-xs text-amber-700 tabular-nums">
                Image meets the {MIN_PHOTO_LONGEST_EDGE_PX} px minimum, though{" "}
                {RECOMMENDED_PHOTO_LONGEST_EDGE_PX} px or higher is recommended.
              </p>
            )}
          </div>

          {!selectedFile && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="media-upload-url">Or image URL</Label>
                <Input
                  id="media-upload-url"
                  value={assetUrl}
                  onChange={(e) => setAssetUrl(e.target.value)}
                  placeholder="https://... or /assets/..."
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="media-upload-format">Format</Label>
                <Select
                  value={format}
                  onValueChange={(v) => setFormat(v as ProductPhoto["format"])}
                >
                  <SelectTrigger id="media-upload-format">
                    <SelectValue placeholder="Format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="JPG">JPG</SelectItem>
                    <SelectItem value="PNG">PNG</SelectItem>
                    <SelectItem value="WEBP">WEBP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
            <Checkbox
              checked={isPrimary}
              onCheckedChange={(checked) => setIsPrimary(Boolean(checked))}
            />
            <span>Set as primary product photo</span>
          </label>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Upload photo</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
