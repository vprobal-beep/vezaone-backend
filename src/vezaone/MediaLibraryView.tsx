import * as React from "react"
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  EyeIcon,
  ImageIcon,
  ImagesIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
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
import { cn } from "@/lib/utils"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import {
  formatLifecycleLabel,
  VEZAONE_LIFECYCLE_OPTIONS,
  type ProductPhoto,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import { ConfigurableTableToolbar } from "@/src/vezaone/ConfigurableTableToolbar"
import {
  DEFAULT_TABLE_USER_KEY,
  type FilterFieldConfig,
  type TableColumnDef,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { useConfigurableTableState } from "@/src/vezaone/useConfigurableTable"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import { MetricStrip, type MetricItem } from "@/src/wireframe"

type MediaListTab = "uploaded" | "all"

const MEDIA_PRODUCTS_TABLE_ID = "platform-media-products-v2"
const MIN_PHOTO_LONGEST_EDGE_PX = 800
const RECOMMENDED_PHOTO_LONGEST_EDGE_PX = 2000
const MAX_PHOTO_FILE_BYTES = 15 * 1024 * 1024

interface ProductMediaRow extends Record<string, unknown> {
  id: string
  name: string
  sku: string
  model: string
  manufacturer: string
  category: string
  subcategory: string
  lifecycle: VezaOneProduct["lifecycle"]
  updatedAt: string
  photoCount: number
  hasPhotos: boolean
  formats: string[]
  formatsLabel: string
  primaryPhoto: ProductPhoto | null
  photos: ProductPhoto[]
  product: VezaOneProduct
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
  compact = false,
}: {
  url: string
  alt: string
  className?: string
  fallbackLabel?: string
  compact?: boolean
}) {
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    setFailed(false)
  }, [url])

  if (!url || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-100/70 text-center text-muted-foreground">
        <ImageIcon
          className={
            compact
              ? "size-4 text-muted-foreground/60"
              : "size-7 text-muted-foreground/50"
          }
        />
        {!compact && (
          <span className="px-3 text-[11px] font-medium">{fallbackLabel}</span>
        )}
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
  const [activeTab, setActiveTab] = React.useState<MediaListTab>("uploaded")
  const [selectedProductId, setSelectedProductId] = React.useState<
    string | null
  >(null)
  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [uploadTargetProductId, setUploadTargetProductId] = React.useState<
    string | undefined
  >(undefined)
  const [previewTarget, setPreviewTarget] = React.useState<{
    productId: string
    photoId: string
  } | null>(null)
  const [pendingRemoval, setPendingRemoval] = React.useState<{
    product: VezaOneProduct
    photo: ProductPhoto
  } | null>(null)

  const allProductRows = React.useMemo<ProductMediaRow[]>(() => {
    return products.map((product) => {
      const primaryPhoto =
        product.photos.find((p) => p.isPrimary) ?? product.photos[0] ?? null
      const formats = Array.from(new Set(product.photos.map((p) => p.format)))
      return {
        id: product.id,
        name: product.name,
        sku: product.sku,
        model: product.model,
        manufacturer: product.manufacturer,
        category: product.category,
        subcategory: product.subcategory,
        lifecycle: product.lifecycle,
        updatedAt: product.updatedAt,
        photoCount: product.photos.length,
        hasPhotos: product.photos.length > 0,
        formats,
        formatsLabel: formats.join(" · "),
        primaryPhoto,
        photos: product.photos,
        product,
      }
    })
  }, [products])

  const productsWithPhotos = React.useMemo(
    () => allProductRows.filter((row) => row.hasPhotos),
    [allProductRows]
  )

  const tabRows = React.useMemo(
    () => (activeTab === "uploaded" ? productsWithPhotos : allProductRows),
    [activeTab, productsWithPhotos, allProductRows]
  )

  const selectedProduct = React.useMemo(
    () =>
      selectedProductId
        ? (products.find((p) => p.id === selectedProductId) ?? null)
        : null,
    [products, selectedProductId]
  )

  const filterFields = React.useMemo<FilterFieldConfig<ProductMediaRow>[]>(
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
        key: "lifecycle",
        label: "Lifecycle",
        type: "select",
        getValue: (r) => r.lifecycle,
        getOptions: () =>
          VEZAONE_LIFECYCLE_OPTIONS.map((opt) => ({
            value: opt.value,
            label: opt.label,
          })),
        formatValue: (v) =>
          formatLifecycleLabel(v as VezaOneProduct["lifecycle"]),
        allowEmptyChecks: false,
      },
      {
        key: "formats",
        label: "Format",
        type: "multiselect",
        getValue: (r) => r.formats,
        getOptions: () => [
          { value: "JPG", label: "JPG" },
          { value: "PNG", label: "PNG" },
          { value: "WEBP", label: "WEBP" },
        ],
      },
      {
        key: "hasPhotos",
        label: "Has photos",
        type: "boolean",
        getValue: (r) => r.hasPhotos,
      },
      {
        key: "name",
        label: "Product name",
        type: "text",
        getValue: (r) => r.name,
      },
      {
        key: "sku",
        label: "SKU",
        type: "text",
        getValue: (r) => r.sku,
      },
      {
        key: "photoCount",
        label: "Photo count",
        type: "number",
        getValue: (r) => r.photoCount,
      },
    ],
    []
  )

  const columns = React.useMemo<TableColumnDef<ProductMediaRow>[]>(
    () => [
      {
        key: "product",
        label: "Product",
        header: "Product",
        locked: true,
        gridTemplate: "minmax(260px, 2.7fr)",
        render: (row) => (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-slate-50">
              {row.primaryPhoto ? (
                <PhotoPreviewImage
                  url={row.primaryPhoto.url}
                  alt={row.name}
                  className="h-full w-full object-contain p-0.5"
                  compact
                />
              ) : (
                <ImageIcon className="size-4 text-muted-foreground/50" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {row.name}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                <span className="font-mono">{row.sku}</span> · Model {row.model}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "manufacturer",
        label: "OEM",
        header: "OEM",
        gridTemplate: "minmax(110px, 1fr)",
        render: (row) => (
          <span className="text-sm text-foreground truncate">
            {row.manufacturer}
          </span>
        ),
      },
      {
        key: "category",
        label: "Category",
        header: "Category",
        gridTemplate: "minmax(140px, 1.3fr)",
        render: (row) => (
          <div className="flex flex-col min-w-0">
            <span className="text-sm text-foreground truncate">
              {row.category}
            </span>
            <span className="text-xs text-muted-foreground truncate mt-0.5">
              {row.subcategory}
            </span>
          </div>
        ),
      },
      {
        key: "media",
        label: "Uploaded media",
        header: "Uploaded media",
        gridTemplate: "minmax(150px, 1.3fr)",
        render: (row) => (
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-foreground tabular-nums">
              {row.photoCount} {row.photoCount === 1 ? "photo" : "photos"}
            </span>
            <span className="text-xs text-muted-foreground truncate mt-0.5 tabular-nums">
              {row.primaryPhoto
                ? `${row.primaryPhoto.title}${row.formatsLabel ? ` · ${row.formatsLabel}` : ""}`
                : "No photos uploaded"}
            </span>
          </div>
        ),
      },
      {
        key: "lifecycle",
        label: "Lifecycle",
        header: "Lifecycle",
        gridTemplate: "minmax(120px, 1fr)",
        render: (row) => (
          <StatusIndicator status={formatLifecycleLabel(row.lifecycle)} />
        ),
      },
      {
        key: "updatedAt",
        label: "Updated",
        header: "Updated",
        defaultVisible: false,
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (row) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {row.updatedAt}
          </span>
        ),
      },
    ],
    []
  )

  const defaultPreferences = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["manufacturer", "category"],
      columnOrder: columns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        columns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [columns]
  )

  const searchPredicate = React.useCallback(
    (row: ProductMediaRow, q: string) =>
      row.name.toLowerCase().includes(q) ||
      row.sku.toLowerCase().includes(q) ||
      row.model.toLowerCase().includes(q) ||
      row.manufacturer.toLowerCase().includes(q) ||
      row.category.toLowerCase().includes(q) ||
      row.photos.some((p) => p.title.toLowerCase().includes(q)),
    []
  )

  const mediaTable = useConfigurableTableState<ProductMediaRow>({
    tableId: MEDIA_PRODUCTS_TABLE_ID,
    currentUserKey,
    level: "standard",
    rows: tabRows,
    fields: filterFields,
    columns,
    groupingOptions: [],
    defaultPreferences,
    searchPredicate,
  })

  const tableGridStyle = React.useMemo(
    () => mediaTable.buildGridStyle("72px"),
    [mediaTable]
  )

  const totalPhotosCount = React.useMemo(
    () => products.reduce((sum, p) => sum + p.photos.length, 0),
    [products]
  )
  const productsWithPhotosCount = productsWithPhotos.length
  const primaryPhotosCount = React.useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + p.photos.filter((ph) => ph.isPrimary).length,
        0
      ),
    [products]
  )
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

  const livePreviewTarget = React.useMemo(() => {
    if (!previewTarget) return null
    const product = products.find((p) => p.id === previewTarget.productId)
    if (!product) return null
    const photo = product.photos.find((ph) => ph.id === previewTarget.photoId)
    if (!photo) return null
    return { product, photo }
  }, [products, previewTarget])

  function handleSetPrimaryPhoto(product: VezaOneProduct, photo: ProductPhoto) {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id
          ? {
              ...item,
              updatedAt: "Just now",
              photos: item.photos.map((p) => ({
                ...p,
                isPrimary: p.id === photo.id,
              })),
            }
          : item
      )
    )
    toast.success(`Set "${photo.title}" as primary photo for ${product.name}`)
  }

  function handleRemovePhoto(product: VezaOneProduct, photo: ProductPhoto) {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id
          ? {
              ...item,
              updatedAt: "Just now",
              photos: item.photos.filter((p) => p.id !== photo.id),
            }
          : item
      )
    )
    if (
      previewTarget &&
      previewTarget.productId === product.id &&
      previewTarget.photoId === photo.id
    ) {
      setPreviewTarget(null)
    }
    toast.success(`Removed "${photo.title}" from ${product.name}`)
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
    toast.success(
      `Uploaded "${payload.title}" to ${targetProduct.manufacturer} ${targetProduct.name}`
    )
  }

  const sharedOverlays = (
    <>
      {/* Photo Preview Lightbox Dialog */}
      <Dialog
        open={Boolean(livePreviewTarget)}
        onOpenChange={(open) => {
          if (!open) setPreviewTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          {livePreviewTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="pr-6">
                  {livePreviewTarget.photo.title}
                </DialogTitle>
                <DialogDescription className="tabular-nums">
                  {livePreviewTarget.product.manufacturer} ·{" "}
                  {livePreviewTarget.product.name} (
                  {livePreviewTarget.product.sku}) ·{" "}
                  {livePreviewTarget.photo.dimensions} ·{" "}
                  {livePreviewTarget.photo.format}
                  {livePreviewTarget.photo.isPrimary
                    ? " · Primary photo"
                    : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="flex max-h-[60vh] min-h-[260px] w-full items-center justify-center overflow-hidden rounded-md border border-border bg-slate-50/80">
                <PhotoPreviewImage
                  url={livePreviewTarget.photo.url}
                  alt={`${livePreviewTarget.product.name} — ${livePreviewTarget.photo.title}`}
                  className="max-h-[58vh] w-full object-contain p-4"
                />
              </div>

              <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {!livePreviewTarget.photo.isPrimary && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleSetPrimaryPhoto(
                          livePreviewTarget.product,
                          livePreviewTarget.photo
                        )
                      }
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
                        const productId = livePreviewTarget.product.id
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
                    onClick={() =>
                      setPendingRemoval({
                        product: livePreviewTarget.product,
                        photo: livePreviewTarget.photo,
                      })
                    }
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
                {pendingRemoval.photo.title}
              </span>{" "}
              from {pendingRemoval.product.manufacturer}{" "}
              {pendingRemoval.product.name}?
              {pendingRemoval.photo.isPrimary
                ? " Another photo should be marked as primary afterward."
                : ""}
            </>
          ) : null
        }
        confirmLabel="Remove photo"
        onConfirm={() => {
          if (pendingRemoval) {
            handleRemovePhoto(pendingRemoval.product, pendingRemoval.photo)
            setPendingRemoval(null)
          }
        }}
      />
    </>
  )

  /* ==================== DETAILED VIEW: ALL MEDIA FOR SELECTED PRODUCT ==================== */
  if (selectedProduct) {
    return (
      <>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 min-w-0">
              <WorkspaceBreadcrumb
                items={[
                  {
                    label: "Media",
                    onClick: () => setSelectedProductId(null),
                  },
                  { label: selectedProduct.name },
                ]}
              />
              <div className="flex items-start gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedProductId(null)}
                  className="mt-0.5 whitespace-nowrap shrink-0"
                >
                  <ArrowLeftIcon className="size-4" />
                  <span>Back to Media</span>
                </Button>
                <div className="min-w-0">
                  <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                    {selectedProduct.name}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    <span className="font-medium text-foreground/85">
                      {selectedProduct.manufacturer}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{selectedProduct.sku}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProduct.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {selectedProduct.photos.length}{" "}
                      {selectedProduct.photos.length === 1 ? "photo" : "photos"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <StatusIndicator
                      status={formatLifecycleLabel(selectedProduct.lifecycle)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenProduct && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenProduct(selectedProduct.id)}
                  className="whitespace-nowrap shrink-0"
                >
                  <ExternalLinkIcon className="size-4" />
                  Open product
                </Button>
              )}
              <Button
                type="button"
                onClick={() => {
                  setUploadTargetProductId(selectedProduct.id)
                  setUploadOpen(true)
                }}
                className="whitespace-nowrap shrink-0"
              >
                <PlusIcon className="size-4" />
                Upload photo
              </Button>
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-1">
                <CardTitle className="font-heading text-base font-semibold">
                  Product media ({selectedProduct.photos.length})
                </CardTitle>
                <CardDescription>
                  All photos uploaded for {selectedProduct.manufacturer}{" "}
                  {selectedProduct.name}. Click any photo to inspect full
                  resolution or manage primary status.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {selectedProduct.photos.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-md border border-dashed py-12 px-4 text-center">
                  <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground">
                    <ImageIcon className="size-5" />
                  </div>
                  <p className="font-heading text-base font-medium text-foreground">
                    No photos uploaded for this product
                  </p>
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    Upload packshots or gallery imagery for{" "}
                    {selectedProduct.name} to display it in the catalog.
                  </p>
                  <Button
                    type="button"
                    className="mt-4"
                    onClick={() => {
                      setUploadTargetProductId(selectedProduct.id)
                      setUploadOpen(true)
                    }}
                  >
                    <PlusIcon className="size-4" />
                    Upload photo
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {selectedProduct.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="flex flex-col justify-between overflow-hidden rounded-md border border-border bg-white transition-colors hover:border-[#b5cde8]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTarget({
                            productId: selectedProduct.id,
                            photoId: photo.id,
                          })
                        }
                        aria-label={`Preview ${photo.title}`}
                        className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden border-b border-border bg-slate-50/75 cursor-pointer"
                      >
                        <PhotoPreviewImage
                          url={photo.url}
                          alt={`${selectedProduct.name} — ${photo.title}`}
                          className="h-full w-full object-contain p-2 transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      </button>

                      <div className="flex items-start justify-between gap-2 p-3">
                        <div className="flex flex-col min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewTarget({
                                productId: selectedProduct.id,
                                photoId: photo.id,
                              })
                            }
                            className="text-left text-sm font-medium text-foreground truncate hover:text-[var(--blue)] transition-colors cursor-pointer"
                            title={photo.title}
                          >
                            {photo.title}
                          </button>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                            <span>{photo.dimensions}</span>
                            <span aria-hidden="true">·</span>
                            <span>{photo.format}</span>
                            {photo.isPrimary && (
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
                          triggerAriaLabel={`Actions for ${photo.title}`}
                          triggerTitle="Photo actions"
                          actions={[
                            {
                              key: "preview",
                              label: "Preview photo",
                              icon: <EyeIcon className="size-3.5" />,
                              onSelect: () =>
                                setPreviewTarget({
                                  productId: selectedProduct.id,
                                  photoId: photo.id,
                                }),
                            },
                            !photo.isPrimary && {
                              key: "primary",
                              label: "Set as primary",
                              icon: <StarIcon className="size-3.5" />,
                              onSelect: () =>
                                handleSetPrimaryPhoto(selectedProduct, photo),
                            },
                            {
                              key: "remove",
                              label: "Remove photo",
                              icon: <Trash2Icon className="size-3.5" />,
                              destructive: true,
                              onSelect: () =>
                                setPendingRemoval({
                                  product: selectedProduct,
                                  photo,
                                }),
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
        </div>

        {sharedOverlays}
      </>
    )
  }

  function renderRowActions(row: ProductMediaRow) {
    return (
      <ActionOverflowMenu
        triggerAriaLabel={`Actions for ${row.name}`}
        triggerTitle="Product media actions"
        actions={[
          {
            key: "view-media",
            label: "View all media",
            icon: <ImagesIcon className="size-3.5" />,
            onSelect: () => setSelectedProductId(row.id),
          },
          {
            key: "upload-photo",
            label: "Upload photo",
            icon: <PlusIcon className="size-3.5" />,
            onSelect: () => {
              setUploadTargetProductId(row.id)
              setUploadOpen(true)
            },
          },
          onOpenProduct && {
            key: "open-product",
            label: "Open product",
            icon: <ExternalLinkIcon className="size-3.5" />,
            onSelect: () => onOpenProduct(row.id),
          },
        ]}
      />
    )
  }

  function renderProductRow(row: ProductMediaRow) {
    return (
      <div
        key={row.id}
        onClick={() => setSelectedProductId(row.id)}
        className="hover:bg-muted/35 transition-colors cursor-pointer"
      >
        {/* Mobile / tablet stacked row */}
        <div className="flex flex-col gap-3 p-4 lg:hidden">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-slate-50">
                {row.primaryPhoto ? (
                  <PhotoPreviewImage
                    url={row.primaryPhoto.url}
                    alt={row.name}
                    className="h-full w-full object-contain p-0.5"
                    compact
                  />
                ) : (
                  <ImageIcon className="size-4 text-muted-foreground/50" />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-foreground truncate">
                  {row.name}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  {row.manufacturer} ·{" "}
                  <span className="font-mono">{row.sku}</span>
                </span>
              </div>
            </div>
            {renderRowActions(row)}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
            <span>
              {row.category} · {row.photoCount}{" "}
              {row.photoCount === 1 ? "photo" : "photos"}
            </span>
            <StatusIndicator status={formatLifecycleLabel(row.lifecycle)} />
          </div>
        </div>

        {/* Desktop grid row */}
        <div
          style={tableGridStyle}
          className="hidden lg:grid items-center gap-3 px-4 py-3.5"
        >
          {mediaTable.visibleColumns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "min-w-0",
                col.align === "right" && "text-right",
                col.className
              )}
            >
              {col.render(row)}
            </div>
          ))}
          <div className="min-w-0 flex justify-end">{renderRowActions(row)}</div>
        </div>
      </div>
    )
  }

  /* ==================== LIST VIEW FIRST ==================== */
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
            Browse uploaded product imagery by catalog SKU. Select any product row to view all of its uploaded photos.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Primary Action */}
      <div className="flex flex-col gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as MediaListTab)}
          className="w-full"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
            <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
              <TabsTrigger
                value="uploaded"
                className="whitespace-nowrap shrink-0"
              >
                <span>Products with photos</span>
                <TabCount count={productsWithPhotos.length} />
              </TabsTrigger>
              <TabsTrigger value="all" className="whitespace-nowrap shrink-0">
                <span>All catalog products</span>
                <TabCount count={allProductRows.length} />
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
            {activeTab === "uploaded"
              ? "Products with uploaded packshots or gallery imagery. Click a product to open its full media gallery."
              : "Every catalog product, including SKUs missing imagery. Click any row to view or upload product photos."}
          </TabDescription>
        </Tabs>

        {/* 4. Product Media List Table */}
        <Card className="overflow-hidden py-0 gap-0">
          <ConfigurableTableToolbar<ProductMediaRow>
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
            searchPlaceholder="Search product, SKU, OEM, or photo title..."
            shownCount={mediaTable.filteredRows.length}
            totalCount={tabRows.length}
            entitySingular="product"
            entityPlural="products"
            preferences={mediaTable.preferences}
            defaultPreferences={defaultPreferences}
            columns={columns}
            groupingOptions={[]}
            onSavePreferences={mediaTable.persistPreferences}
          />

          {mediaTable.filteredRows.length === 0 ? (
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground">
                <ImageIcon className="size-5" />
              </div>
              <p className="font-heading text-base font-medium text-foreground">
                {mediaTable.isFiltered
                  ? "No products match the active filters"
                  : "No product photos uploaded yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md">
                {mediaTable.isFiltered
                  ? "Reset your search or filter selections to view matching catalog products."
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
            <div className="overflow-x-auto">
              <div
                style={tableGridStyle}
                className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {mediaTable.visibleColumns.map((col) => (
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

              <div className="divide-y divide-border">
                {mediaTable.filteredRows.map(renderProductRow)}
              </div>
            </div>
          )}
        </Card>
      </div>

      {sharedOverlays}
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
