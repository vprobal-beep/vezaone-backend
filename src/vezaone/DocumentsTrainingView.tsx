import * as React from "react"
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  CheckIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  FileTextIcon,
  GraduationCapIcon,
  ImageIcon,
  Link2Icon,
  Loader2Icon,
  PinIcon,
  PlusIcon,
  SaveIcon,
  SparklesIcon,
  StarIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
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
import { MetricStrip, type MetricItem } from "@/src/wireframe"
import {
  VEZAONE_CATEGORIES,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import {
  formatDisplayUrl,
  incrementDocumentVersion,
  INITIAL_TECHNICAL_DOCUMENTS,
  INITIAL_TRAINING_LINKS,
  normalizeExternalUrl,
  simulateFetchOpenGraphMetadata,
  TECHNICAL_DOC_TYPES,
  type TechnicalDocStatus,
  type TechnicalDocType,
  type TechnicalDocumentRecord,
  type TrainingLinkRecord,
  type TrainingLinkStatus,
} from "@/src/vezaone/documents-data"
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
import { getCategoryIconPathByName } from "@/src/vezaone/CategoryIcon"
import type { TaxonomyCategory } from "@/src/vezaone/taxonomy-data"

export type DocumentsTab = "documents" | "training-links"

const DOCS_TABLE_ID = "documents-technical"
const TRAINING_LINKS_TABLE_ID = "documents-training-links"

interface TrainingLinkRow extends TrainingLinkRecord {
  placementValues: string[]
  placementLabel: string
  primaryCategory: string
  linkedSkuCount: number
}

interface DocumentsTrainingViewProps {
  products: VezaOneProduct[]
  categories?: TaxonomyCategory[]
  trainingLinks?: TrainingLinkRecord[]
  setTrainingLinks?: React.Dispatch<React.SetStateAction<TrainingLinkRecord[]>>
  initialTab?: DocumentsTab | null
  onClearInitialTab?: () => void
  onOpenProduct?: (productId: string) => void
  currentUserKey?: string
}

function DocStatusBadge({ status }: { status: string }) {
  return <StatusIndicator status={status} />
}

function TrainingThumbnail({
  title,
  thumbnailUrl,
  linkedCategoryNames,
  size = "row",
}: {
  title: string
  thumbnailUrl?: string
  linkedCategoryNames: string[]
  size?: "row" | "preview"
}) {
  const categoryIconSrc = getCategoryIconPathByName(linkedCategoryNames[0])
  const dims =
    size === "preview"
      ? "h-28 w-44 rounded-md"
      : "h-11 w-16 rounded-md mt-0.5"

  if (thumbnailUrl) {
    return (
      <div
        className={`relative ${dims} shrink-0 overflow-hidden border border-[var(--border-subtle)] bg-slate-100`}
      >
        <img
          src={thumbnailUrl}
          alt={title ? `${title} thumbnail` : "Training card thumbnail"}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    )
  }

  return (
    <div
      className={`flex ${dims} shrink-0 items-center justify-center border border-[var(--border-subtle)] bg-[var(--surface-tint)] text-[var(--blue)]`}
    >
      {categoryIconSrc ? (
        <img
          src={categoryIconSrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className={
            size === "preview"
              ? "size-8 object-contain"
              : "size-5 object-contain"
          }
        />
      ) : (
        <GraduationCapIcon className={size === "preview" ? "size-7" : "size-4"} />
      )}
    </div>
  )
}

function formatLinkedSummary(
  link: TrainingLinkRecord,
  productCountByCategory: Map<string, number>
): { primary: string; secondary?: string; mobileText: string } {
  const catCount = link.linkedCategoryNames.length
  if (catCount === 0) {
    const label = link.pinToHomepage ? "Homepage only" : "Unassigned"
    return { primary: label, mobileText: label }
  }
  const skuCount = link.linkedCategoryNames.reduce(
    (sum, cat) => sum + (productCountByCategory.get(cat) ?? 0),
    0
  )
  const skuLabel = `${skuCount} ${skuCount === 1 ? "SKU" : "SKUs"}`
  if (catCount === 1) {
    const catName = link.linkedCategoryNames[0]
    return {
      primary: catName,
      secondary: skuLabel,
      mobileText: `${catName} · ${skuLabel}`,
    }
  }
  const primary = `${catCount} categories · ${skuLabel}`
  return {
    primary,
    secondary: link.linkedCategoryNames.join(", "),
    mobileText: primary,
  }
}

export function DocumentsTrainingView({
  products,
  categories,
  trainingLinks: controlledTrainingLinks,
  setTrainingLinks: controlledSetTrainingLinks,
  initialTab,
  onClearInitialTab,
  onOpenProduct,
  currentUserKey = DEFAULT_TABLE_USER_KEY,
}: DocumentsTrainingViewProps) {
  const [activeTab, setActiveTab] = React.useState<DocumentsTab>(
    initialTab ?? "documents"
  )
  const [documents, setDocuments] = React.useState<TechnicalDocumentRecord[]>(
    INITIAL_TECHNICAL_DOCUMENTS
  )
  const [internalTrainingLinks, setInternalTrainingLinks] = React.useState<
    TrainingLinkRecord[]
  >(INITIAL_TRAINING_LINKS)
  const trainingLinks = controlledTrainingLinks ?? internalTrainingLinks
  const setTrainingLinks =
    controlledSetTrainingLinks ?? setInternalTrainingLinks

  const availableCategoryNames = React.useMemo<string[]>(() => {
    if (categories && categories.length > 0) {
      return categories.map((c) => c.name)
    }
    return [...VEZAONE_CATEGORIES]
  }, [categories])

  // Drill-down IDs
  const [editingDocId, setEditingDocId] = React.useState<string | null>(null)
  const [editingLinkId, setEditingLinkId] = React.useState<string | null>(null)
  const [creatingLink, setCreatingLink] = React.useState(false)

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab)
      setEditingDocId(null)
      setEditingLinkId(null)
      setCreatingLink(false)
      onClearInitialTab?.()
    }
  }, [initialTab, onClearInitialTab])

  // Create document dialog
  const [createDocOpen, setCreateDocOpen] = React.useState(false)
  const [pendingDeleteDoc, setPendingDeleteDoc] =
    React.useState<TechnicalDocumentRecord | null>(null)
  const [pendingDeleteLink, setPendingDeleteLink] =
    React.useState<TrainingLinkRecord | null>(null)

  // Unconditional drill-down lookups (Rules of Hooks safe)
  const editingDoc = React.useMemo(
    () => documents.find((d) => d.id === editingDocId) ?? null,
    [documents, editingDocId]
  )
  const editingLink = React.useMemo(
    () => trainingLinks.find((l) => l.id === editingLinkId) ?? null,
    [trainingLinks, editingLinkId]
  )

  const productCountByCategory = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
    }
    return counts
  }, [products])

  // ==================== CONFIG: TECHNICAL DOCUMENTS ====================
  const docFilterFields = React.useMemo<
    FilterFieldConfig<TechnicalDocumentRecord>[]
  >(
    () => [
      {
        key: "manufacturer",
        label: "OEM",
        type: "select",
        getValue: (d) => d.manufacturer,
        getOptions: (rows) =>
          Array.from(
            new Set(rows.map((d) => d.manufacturer.trim()).filter(Boolean))
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((mfr) => ({ value: mfr, label: mfr })),
        allowEmptyChecks: false,
      },
      {
        key: "docType",
        label: "Document type",
        type: "select",
        getValue: (d) => d.docType,
        getOptions: () => TECHNICAL_DOC_TYPES.map((t) => ({ value: t, label: t })),
        allowEmptyChecks: false,
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (d) => d.status,
        getOptions: () => [
          { value: "Published", label: "Published" },
          { value: "Needs review", label: "Needs review" },
          { value: "Rejected", label: "Rejected" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "isPrimaryDatasheet",
        label: "Primary datasheet",
        type: "boolean",
        getValue: (d) => d.isPrimaryDatasheet,
      },
      {
        key: "title",
        label: "Document title",
        type: "text",
        getValue: (d) => d.title,
      },
      {
        key: "productName",
        label: "Linked product",
        type: "text",
        getValue: (d) => d.productName,
      },
      {
        key: "productId",
        label: "Product ID",
        type: "text",
        getValue: (d) => d.productId,
      },
      {
        key: "fileName",
        label: "File name",
        type: "text",
        getValue: (d) => d.fileName,
      },
      {
        key: "version",
        label: "Version",
        type: "text",
        getValue: (d) => d.version,
      },
      {
        key: "language",
        label: "Language",
        type: "select",
        getValue: (d) => d.language,
        getOptions: (rows) =>
          Array.from(
            new Set(rows.map((d) => d.language.trim()).filter(Boolean))
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((lang) => ({ value: lang, label: lang })),
      },
      {
        key: "updatedAt",
        label: "Updated",
        type: "date",
        getValue: (d) => d.updatedAt,
      },
    ],
    []
  )

  const docColumns = React.useMemo<TableColumnDef<TechnicalDocumentRecord>[]>(
    () => [
      {
        key: "document",
        label: "Document",
        header: "Document",
        locked: true,
        gridTemplate: "minmax(240px, 2.8fr)",
        render: (doc) => (
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground mt-0.5">
              <FileTextIcon className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-medium text-foreground">
                  {doc.title}
                </span>
                {doc.isPrimaryDatasheet && (
                  <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-normal leading-none text-muted-foreground whitespace-nowrap">
                    Primary
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                {doc.fileName} · {doc.version}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "docType",
        label: "Type",
        header: "Type",
        gridTemplate: "minmax(130px, 1.3fr)",
        render: (doc) => (
          <span className="text-xs text-muted-foreground">{doc.docType}</span>
        ),
      },
      {
        key: "product",
        label: "Linked product",
        header: "Linked product",
        gridTemplate: "minmax(190px, 2fr)",
        render: (doc) => (
          <div className="flex flex-col min-w-0">
            <span className="text-sm text-foreground truncate">
              {doc.manufacturer} · {doc.productName}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {doc.productId} · {doc.updatedAt}
            </span>
          </div>
        ),
      },
      {
        key: "manufacturer",
        label: "OEM",
        header: "OEM",
        defaultVisible: false,
        gridTemplate: "minmax(110px, 1fr)",
        render: (doc) => (
          <span className="text-sm text-foreground truncate">
            {doc.manufacturer}
          </span>
        ),
      },
      {
        key: "language",
        label: "Language",
        header: "Language",
        defaultVisible: false,
        gridTemplate: "minmax(110px, 1fr)",
        render: (doc) => (
          <span className="text-xs text-muted-foreground truncate">
            {doc.language}
          </span>
        ),
      },
      {
        key: "version",
        label: "Version",
        header: "Version",
        defaultVisible: false,
        gridTemplate: "minmax(90px, 0.8fr)",
        render: (doc) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {doc.version}
          </span>
        ),
      },
      {
        key: "updatedAt",
        label: "Updated",
        header: "Updated",
        defaultVisible: false,
        gridTemplate: "minmax(105px, 0.9fr)",
        render: (doc) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {doc.updatedAt}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(115px, 1fr)",
        render: (doc) => <DocStatusBadge status={doc.status} />,
      },
    ],
    []
  )

  const docGroupingOptions = React.useMemo<
    TableGroupingOption<TechnicalDocumentRecord>[]
  >(
    () => [
      {
        key: "manufacturer",
        label: "OEM",
        getGroupValue: (d) => d.manufacturer,
      },
      {
        key: "docType",
        label: "Document type",
        getGroupValue: (d) => d.docType,
      },
      {
        key: "status",
        label: "Status",
        getGroupValue: (d) => d.status,
      },
      {
        key: "isPrimaryDatasheet",
        label: "Primary datasheet",
        getGroupValue: (d) =>
          d.isPrimaryDatasheet ? "Primary datasheet" : "Supporting document",
      },
      {
        key: "language",
        label: "Language",
        getGroupValue: (d) => d.language,
      },
    ],
    []
  )

  const docDefaultPreferences = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["manufacturer", "docType", "status"],
      columnOrder: docColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        docColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [docColumns]
  )

  const docSearchPredicate = React.useCallback(
    (d: TechnicalDocumentRecord, q: string) =>
      d.title.toLowerCase().includes(q) ||
      d.productName.toLowerCase().includes(q) ||
      d.manufacturer.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      d.productId.toLowerCase().includes(q) ||
      d.docType.toLowerCase().includes(q),
    []
  )

  const docsTable = useConfigurableTableState<TechnicalDocumentRecord>({
    tableId: DOCS_TABLE_ID,
    currentUserKey,
    level: "advanced",
    rows: documents,
    fields: docFilterFields,
    columns: docColumns,
    groupingOptions: docGroupingOptions,
    defaultPreferences: docDefaultPreferences,
    searchPredicate: docSearchPredicate,
  })

  const docsGridStyle = React.useMemo(
    () => docsTable.buildGridStyle("80px"),
    [docsTable]
  )

  // ==================== CONFIG: TRAINING LINKS ====================
  const trainingLinkRows = React.useMemo<TrainingLinkRow[]>(
    () =>
      trainingLinks.map((link) => {
        const placementValues: string[] = []
        if (link.pinToHomepage) placementValues.push("homepage")
        if (link.linkedCategoryNames.length > 0)
          placementValues.push("category")
        const placementLabel =
          link.pinToHomepage && link.linkedCategoryNames.length > 0
            ? "Homepage & Category"
            : link.pinToHomepage
              ? "Homepage only"
              : link.linkedCategoryNames.length > 0
                ? "Category linked"
                : "Unassigned"
        const linkedSkuCount = link.linkedCategoryNames.reduce(
          (sum, cat) => sum + (productCountByCategory.get(cat) ?? 0),
          0
        )
        return {
          ...link,
          placementValues,
          placementLabel,
          primaryCategory: link.linkedCategoryNames[0] ?? "Unassigned",
          linkedSkuCount,
        }
      }),
    [trainingLinks, productCountByCategory]
  )

  const linkFilterFields = React.useMemo<FilterFieldConfig<TrainingLinkRow>[]>(
    () => [
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (l) => l.status,
        getOptions: () => [
          { value: "Active", label: "Active" },
          { value: "Hidden", label: "Hidden" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "placement",
        label: "Placement",
        type: "multiselect",
        getValue: (l) => l.placementValues,
        getOptions: () => [
          { value: "homepage", label: "Homepage pinned" },
          { value: "category", label: "Category linked" },
        ],
        formatValue: (v) =>
          v === "homepage"
            ? "Homepage pinned"
            : v === "category"
              ? "Category linked"
              : v,
      },
      {
        key: "linkedCategoryNames",
        label: "Categories",
        type: "multiselect",
        getValue: (l) => l.linkedCategoryNames,
        getOptions: (rows) =>
          Array.from(
            new Set([
              ...availableCategoryNames,
              ...rows.flatMap((r) => r.linkedCategoryNames),
            ])
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((name) => ({ value: name, label: name })),
      },
      {
        key: "pinToHomepage",
        label: "Homepage pinned",
        type: "boolean",
        getValue: (l) => l.pinToHomepage,
      },
      {
        key: "title",
        label: "Title",
        type: "text",
        getValue: (l) => l.title,
      },
      {
        key: "summary",
        label: "Summary",
        type: "text",
        getValue: (l) => l.summary,
      },
      {
        key: "externalUrl",
        label: "Destination URL",
        type: "text",
        getValue: (l) => l.externalUrl,
      },
      {
        key: "durationLabel",
        label: "Duration",
        type: "text",
        getValue: (l) => l.durationLabel ?? "",
      },
      {
        key: "linkedSkuCount",
        label: "Linked SKUs",
        type: "number",
        getValue: (l) => l.linkedSkuCount,
      },
      {
        key: "updatedAt",
        label: "Updated",
        type: "date",
        getValue: (l) => l.updatedAt,
      },
    ],
    [availableCategoryNames]
  )

  const linkColumns = React.useMemo<TableColumnDef<TrainingLinkRow>[]>(
    () => [
      {
        key: "trainingCard",
        label: "Training card",
        header: "Training card",
        locked: true,
        gridTemplate: "minmax(250px, 2.8fr)",
        render: (link) => (
          <div className="flex items-start gap-3 min-w-0">
            <TrainingThumbnail
              title={link.title}
              thumbnailUrl={link.thumbnailUrl}
              linkedCategoryNames={link.linkedCategoryNames}
              size="row"
            />
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-medium text-foreground">
                  {link.title}
                </span>
                {link.pinToHomepage && (
                  <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[10px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                    Homepage
                  </span>
                )}
                {link.durationLabel && (
                  <span className="inline-flex items-center rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-normal leading-none text-muted-foreground tabular-nums whitespace-nowrap">
                    {link.durationLabel}
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                {link.summary}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "destinationUrl",
        label: "Destination URL",
        header: "Destination URL",
        gridTemplate: "minmax(180px, 2fr)",
        render: (link) => {
          const href = normalizeExternalUrl(link.externalUrl)
          const displayUrl = formatDisplayUrl(link.externalUrl)
          return href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={href}
              className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-xs text-[var(--text-link)] hover:underline underline-offset-4"
            >
              <span className="truncate">{displayUrl}</span>
              <ExternalLinkIcon className="size-3.5 shrink-0" />
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )
        },
      },
      {
        key: "linkedTo",
        label: "Linked to",
        header: "Linked to",
        gridTemplate: "minmax(150px, 1.5fr)",
        render: (link) => {
          const linkedSummary = formatLinkedSummary(
            link,
            productCountByCategory
          )
          return (
            <div className="flex flex-col min-w-0 text-xs tabular-nums">
              <span className="text-foreground font-medium truncate">
                {linkedSummary.primary}
              </span>
              {linkedSummary.secondary && (
                <span className="text-muted-foreground truncate mt-0.5">
                  {linkedSummary.secondary}
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: "durationLabel",
        label: "Duration",
        header: "Duration",
        defaultVisible: false,
        gridTemplate: "minmax(96px, 0.8fr)",
        render: (link) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {link.durationLabel || "—"}
          </span>
        ),
      },
      {
        key: "updatedAt",
        label: "Updated",
        header: "Updated",
        defaultVisible: false,
        gridTemplate: "minmax(105px, 0.9fr)",
        render: (link) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {link.updatedAt}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (link) => <DocStatusBadge status={link.status} />,
      },
    ],
    [productCountByCategory]
  )

  const linkGroupingOptions = React.useMemo<
    TableGroupingOption<TrainingLinkRow>[]
  >(
    () => [
      {
        key: "status",
        label: "Status",
        getGroupValue: (l) => l.status,
      },
      {
        key: "placement",
        label: "Placement",
        getGroupValue: (l) => l.placementLabel,
      },
      {
        key: "primaryCategory",
        label: "Primary category",
        getGroupValue: (l) => l.primaryCategory,
      },
      {
        key: "pinToHomepage",
        label: "Homepage pinned",
        getGroupValue: (l) =>
          l.pinToHomepage ? "Pinned to homepage" : "Not pinned",
      },
    ],
    []
  )

  const linkDefaultPreferences = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["status", "placement"],
      columnOrder: linkColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        linkColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [linkColumns]
  )

  const linkSearchPredicate = React.useCallback(
    (link: TrainingLinkRow, q: string) =>
      link.title.toLowerCase().includes(q) ||
      link.summary.toLowerCase().includes(q) ||
      link.externalUrl.toLowerCase().includes(q) ||
      link.linkedCategoryNames.some((c) => c.toLowerCase().includes(q)),
    []
  )

  const linksTable = useConfigurableTableState<TrainingLinkRow>({
    tableId: TRAINING_LINKS_TABLE_ID,
    currentUserKey,
    level: "simple",
    simpleFilterKeys: ["status", "placement"],
    rows: trainingLinkRows,
    fields: linkFilterFields,
    columns: linkColumns,
    groupingOptions: linkGroupingOptions,
    defaultPreferences: linkDefaultPreferences,
    searchPredicate: linkSearchPredicate,
  })

  const linksGridStyle = React.useMemo(
    () => linksTable.buildGridStyle("80px"),
    [linksTable]
  )

  // Live KPI metrics
  const docDelta = documents.length - INITIAL_TECHNICAL_DOCUMENTS.length
  const totalDocumentsDisplay = 3420 + docDelta
  const needsReviewCount = documents.filter(
    (d) => d.status === "Needs review"
  ).length
  const activeTrainingLinksCount = trainingLinks.filter(
    (l) => l.status === "Active"
  ).length
  const productsWithTrainingCount = React.useMemo(() => {
    const activeLinks = trainingLinks.filter((l) => l.status === "Active")
    return products.filter((p) =>
      activeLinks.some((link) => link.linkedCategoryNames.includes(p.category))
    ).length
  }, [products, trainingLinks])

  const metrics: MetricItem[] = [
    {
      id: "doc-total",
      label: "Total documents",
      value: totalDocumentsDisplay.toLocaleString(),
      helper: "Datasheets, manuals, certs & guides",
    },
    {
      id: "doc-needs-review",
      label: "Needs review",
      value: needsReviewCount,
      helper: "Uploaded files awaiting verification",
    },
    {
      id: "trn-active",
      label: "Active training links",
      value: activeTrainingLinksCount,
      helper: "External training cards live on VezaOne",
    },
    {
      id: "trn-products",
      label: "Products with training",
      value: productsWithTrainingCount,
      helper: "Catalog SKUs showing training cards",
    },
  ]

  // Drill-down 1: Document Detail Editor
  if (editingDoc) {
    return (
      <TechnicalDocumentEditor
        doc={editingDoc}
        products={products}
        onBack={() => setEditingDocId(null)}
        onUpdateDocument={(updated) => {
          setDocuments((prev) =>
            prev.map((d) => (d.id === updated.id ? updated : d))
          )
        }}
        onSave={(updated) => {
          setDocuments((prev) =>
            prev.map((d) => (d.id === updated.id ? updated : d))
          )
          setEditingDocId(null)
          toast.success(`Saved document "${updated.title}"`)
        }}
        onDelete={(id) => {
          const target = documents.find((d) => d.id === id)
          setDocuments((prev) => prev.filter((d) => d.id !== id))
          setEditingDocId(null)
          if (target) toast.success(`Removed document "${target.title}"`)
        }}
        onOpenProduct={onOpenProduct}
      />
    )
  }

  // Drill-down 2: Add / Edit External Training Link
  if (creatingLink || editingLink) {
    const blankDraft: TrainingLinkRecord = {
      id: `TRN-${String(trainingLinks.length + 1).padStart(2, "0")}`,
      title: "",
      summary: "",
      externalUrl: "",
      durationLabel: "",
      thumbnailUrl: undefined,
      thumbnailSource: "fallback",
      status: "" as TrainingLinkStatus,
      pinToHomepage: false,
      homepageOrder: undefined,
      linkedCategoryNames: [],
      updatedAt: "Just now",
    }

    return (
      <TrainingLinkEditor
        link={editingLink ?? blankDraft}
        isNew={creatingLink}
        products={products}
        categoryNames={availableCategoryNames}
        onBack={() => {
          setCreatingLink(false)
          setEditingLinkId(null)
        }}
        onSave={(saved) => {
          if (creatingLink) {
            setTrainingLinks((prev) => [saved, ...prev])
            setCreatingLink(false)
            toast.success(`Added training link "${saved.title}"`)
          } else {
            setTrainingLinks((prev) =>
              prev.map((l) => (l.id === saved.id ? saved : l))
            )
            setEditingLinkId(null)
            toast.success(`Saved training link "${saved.title}"`)
          }
        }}
        onDelete={
          editingLink
            ? (id) => {
                const target = trainingLinks.find((l) => l.id === id)
                setTrainingLinks((prev) => prev.filter((l) => l.id !== id))
                setEditingLinkId(null)
                if (target) {
                  toast.success(`Removed training link "${target.title}"`)
                }
              }
            : undefined
        }
      />
    )
  }

  function renderDocActions(doc: TechnicalDocumentRecord) {
    return (
      <ActionOverflowMenu
        triggerAriaLabel={`Actions for ${doc.title}`}
        triggerTitle="Document actions"
        actions={[
          {
            key: "view",
            label: "View details",
            icon: <EyeIcon className="size-3.5" />,
            onSelect: () => setEditingDocId(doc.id),
          },
          doc.status !== "Published"
            ? {
                key: "publish",
                label: "Approve & publish",
                icon: <CheckCircle2Icon className="size-3.5" />,
                onSelect: () => {
                  setDocuments((prev) =>
                    prev.map((d) =>
                      d.id === doc.id
                        ? { ...d, status: "Published", updatedAt: "Just now" }
                        : d
                    )
                  )
                  toast.success(`Published "${doc.title}"`)
                },
              }
            : {
                key: "review",
                label: "Mark as needs review",
                icon: <EyeOffIcon className="size-3.5" />,
                onSelect: () => {
                  setDocuments((prev) =>
                    prev.map((d) =>
                      d.id === doc.id
                        ? {
                            ...d,
                            status: "Needs review",
                            updatedAt: "Just now",
                          }
                        : d
                    )
                  )
                  toast.success(`Marked "${doc.title}" as Needs review`)
                },
              },
          doc.docType === "Datasheet" &&
            !doc.isPrimaryDatasheet && {
              key: "primary",
              label: "Set as primary datasheet",
              icon: <StarIcon className="size-3.5" />,
              onSelect: () => {
                setDocuments((prev) =>
                  prev.map((d) =>
                    d.productId === doc.productId && d.docType === "Datasheet"
                      ? {
                          ...d,
                          isPrimaryDatasheet: d.id === doc.id,
                          updatedAt:
                            d.id === doc.id ? "Just now" : d.updatedAt,
                        }
                      : d
                  )
                )
                toast.success(
                  `Set "${doc.title}" as primary datasheet for ${doc.productName}`
                )
              },
            },
          {
            key: "delete",
            label: "Delete document",
            icon: <Trash2Icon className="size-3.5" />,
            destructive: true,
            onSelect: () => setPendingDeleteDoc(doc),
          },
        ]}
      />
    )
  }

  function renderTrainingLinkActions(link: TrainingLinkRow) {
    return (
      <ActionOverflowMenu
        triggerAriaLabel={`Actions for ${link.title}`}
        triggerTitle="Training link actions"
        actions={[
          {
            key: "view",
            label: "View details",
            icon: <EyeIcon className="size-3.5" />,
            onSelect: () => setEditingLinkId(link.id),
          },
          {
            key: "pin",
            label: link.pinToHomepage
              ? "Unpin from homepage"
              : "Pin to homepage",
            icon: <PinIcon className="size-3.5" />,
            onSelect: () => {
              const nextPinned = !link.pinToHomepage
              const nextOrder =
                trainingLinks.filter((l) => l.pinToHomepage).length + 1
              setTrainingLinks((prev) =>
                prev.map((l) =>
                  l.id === link.id
                    ? {
                        ...l,
                        pinToHomepage: nextPinned,
                        homepageOrder: nextPinned ? nextOrder : l.homepageOrder,
                        updatedAt: "Just now",
                      }
                    : l
                )
              )
              toast.success(
                nextPinned
                  ? `Pinned "${link.title}" to homepage`
                  : `Unpinned "${link.title}" from homepage`
              )
            },
          },
          {
            key: "toggle-status",
            label: link.status === "Active" ? "Hide link" : "Activate link",
            icon:
              link.status === "Active" ? (
                <EyeOffIcon className="size-3.5" />
              ) : (
                <CheckCircle2Icon className="size-3.5" />
              ),
            onSelect: () => {
              const nextStatus: TrainingLinkStatus =
                link.status === "Active" ? "Hidden" : "Active"
              setTrainingLinks((prev) =>
                prev.map((l) =>
                  l.id === link.id
                    ? { ...l, status: nextStatus, updatedAt: "Just now" }
                    : l
                )
              )
              toast.success(
                nextStatus === "Active"
                  ? `Activated "${link.title}"`
                  : `Hid "${link.title}"`
              )
            },
          },
          {
            key: "delete",
            label: "Delete training link",
            icon: <Trash2Icon className="size-3.5" />,
            destructive: true,
            onSelect: () => setPendingDeleteLink(link),
          },
        ]}
      />
    )
  }

  function renderDocumentRow(doc: TechnicalDocumentRecord) {
    return (
      <div
        key={doc.id}
        onClick={() => setEditingDocId(doc.id)}
        className="hover:bg-muted/35 transition-colors cursor-pointer"
      >
        {/* Mobile stacked card */}
        <div className="flex flex-col gap-3 p-4 lg:hidden">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground mt-0.5">
                <FileTextIcon className="size-4" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium text-foreground">
                    {doc.title}
                  </span>
                  {doc.isPrimaryDatasheet && (
                    <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-normal leading-none text-muted-foreground whitespace-nowrap">
                      Primary
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground tabular-nums truncate mt-0.5">
                  {doc.fileName} · {doc.version}
                </span>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                  <span>{doc.docType}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {doc.manufacturer} {doc.productName}
                  </span>
                  <DocStatusBadge status={doc.status} />
                </div>
              </div>
            </div>
            {renderDocActions(doc)}
          </div>
        </div>

        {/* Desktop dynamic CSS grid row */}
        <div
          style={docsGridStyle}
          className="hidden lg:grid items-center gap-3 px-4 py-3.5"
        >
          {docsTable.visibleColumns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "min-w-0",
                col.align === "right" && "text-right",
                col.className
              )}
            >
              {col.render(doc)}
            </div>
          ))}
          <div className="min-w-0 flex justify-end">
            {renderDocActions(doc)}
          </div>
        </div>
      </div>
    )
  }

  function renderTrainingLinkRow(link: TrainingLinkRow) {
    const href = normalizeExternalUrl(link.externalUrl)
    const displayUrl = formatDisplayUrl(link.externalUrl)
    const linkedSummary = formatLinkedSummary(link, productCountByCategory)

    return (
      <div
        key={link.id}
        onClick={() => setEditingLinkId(link.id)}
        className="hover:bg-muted/35 transition-colors cursor-pointer"
      >
        {/* Mobile stacked card */}
        <div className="flex flex-col gap-3 p-4 lg:hidden">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <TrainingThumbnail
                title={link.title}
                thumbnailUrl={link.thumbnailUrl}
                linkedCategoryNames={link.linkedCategoryNames}
                size="row"
              />
              <div className="flex flex-col min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-medium text-foreground">
                    {link.title}
                  </span>
                  {link.pinToHomepage && (
                    <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[10px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                      Homepage
                    </span>
                  )}
                  {link.durationLabel && (
                    <span className="inline-flex items-center rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-normal leading-none text-muted-foreground tabular-nums whitespace-nowrap">
                      {link.durationLabel}
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                  {link.summary}
                </span>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs text-muted-foreground">
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[var(--text-link)] hover:underline truncate max-w-[220px]"
                    >
                      <span className="truncate">{displayUrl}</span>
                      <ExternalLinkIcon className="size-3 shrink-0" />
                    </a>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{linkedSummary.mobileText}</span>
                  <DocStatusBadge status={link.status} />
                </div>
              </div>
            </div>
            {renderTrainingLinkActions(link)}
          </div>
        </div>

        {/* Desktop dynamic CSS grid row */}
        <div
          style={linksGridStyle}
          className="hidden lg:grid items-center gap-3 px-4 py-3.5"
        >
          {linksTable.visibleColumns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "min-w-0",
                col.align === "right" && "text-right",
                col.className
              )}
            >
              {col.render(link)}
            </div>
          ))}
          <div className="min-w-0 flex justify-end">
            {renderTrainingLinkActions(link)}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "Documents & Training" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Documents & Training
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Maintain verified technical datasheets, compliance certificates, and external Build Skills. Work Safer. training links.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as DocumentsTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
          <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
            <TabsTrigger
              value="documents"
              className="whitespace-nowrap shrink-0"
            >
              <span>Technical documents</span>
              <TabCount count={documents.length} />
            </TabsTrigger>
            <TabsTrigger
              value="training-links"
              className="whitespace-nowrap shrink-0"
            >
              <span>Training links</span>
              <TabCount count={trainingLinks.length} />
            </TabsTrigger>
          </TabsList>

          <Button
            onClick={() =>
              activeTab === "training-links"
                ? setCreatingLink(true)
                : setCreateDocOpen(true)
            }
            className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
          >
            <PlusIcon className="size-4" />
            {activeTab === "training-links"
              ? "Add training link"
              : "Upload document"}
          </Button>
        </div>

        <TabDescription className="pt-1">
          {activeTab === "training-links"
            ? "Manage external safety and product training links shown on the storefront."
            : "Upload and link datasheets, manuals, and compliance certificates to products."}
        </TabDescription>

        {/* TAB 1: TECHNICAL DOCUMENTS */}
        <TabsContent value="documents" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<TechnicalDocumentRecord>
              level={docsTable.level}
              fields={docFilterFields}
              allRows={documents}
              appliedRules={docsTable.appliedRules}
              onApplyRules={docsTable.handleApplyRules}
              onUpdatePinnedRule={docsTable.handleUpdatePinnedRule}
              onRemoveRule={docsTable.handleRemoveRule}
              onClearFilters={docsTable.handleClearFilters}
              search={docsTable.search}
              onSearchChange={docsTable.setSearch}
              searchPlaceholder="Search title, product, or file name..."
              shownCount={docsTable.filteredRows.length}
              totalCount={documents.length}
              entitySingular="document"
              entityPlural="documents"
              preferences={docsTable.preferences}
              defaultPreferences={docDefaultPreferences}
              columns={docColumns}
              groupingOptions={docGroupingOptions}
              onSavePreferences={docsTable.persistPreferences}
            />

            {docsTable.activeGroupingOption &&
              docsTable.groupedRows &&
              docsTable.groupedRows.length > 0 && (
                <ConfigurableGroupStrip
                  groupLabel={docsTable.activeGroupingOption.label}
                  groupCount={docsTable.groupedRows.length}
                  allCollapsed={docsTable.allGroupsCollapsed}
                  onToggleAll={docsTable.toggleAllGroupsCollapsed}
                  onClearGrouping={() =>
                    docsTable.persistPreferences({
                      ...docsTable.preferences,
                      groupBy: "none",
                    })
                  }
                />
              )}

            {docsTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No technical documents match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search or document type filter, or upload a new technical file.
                </p>
                {docsTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={docsTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={docsGridStyle}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {docsTable.visibleColumns.map((col) => (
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

                {docsTable.groupedRows ? (
                  <div className="divide-y divide-border">
                    {docsTable.groupedRows.map((group) => {
                      const collapsed = Boolean(
                        docsTable.collapsedGroups[group.key]
                      )
                      return (
                        <div key={group.key}>
                          <ConfigurableGroupHeader
                            label={group.label}
                            count={group.rows.length}
                            collapsed={collapsed}
                            onToggle={() =>
                              docsTable.toggleGroupCollapsed(group.key)
                            }
                          />
                          {!collapsed && (
                            <div className="divide-y divide-border border-t border-border/70">
                              {group.rows.map(renderDocumentRow)}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {docsTable.filteredRows.map(renderDocumentRow)}
                  </div>
                )}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 2: EXTERNAL TRAINING LINKS */}
        <TabsContent value="training-links" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<TrainingLinkRow>
              level={linksTable.level}
              simpleFilterKeys={linksTable.simpleFilterKeys}
              fields={linkFilterFields}
              allRows={trainingLinkRows}
              appliedRules={linksTable.appliedRules}
              onApplyRules={linksTable.handleApplyRules}
              onUpdatePinnedRule={linksTable.handleUpdatePinnedRule}
              onRemoveRule={linksTable.handleRemoveRule}
              onClearFilters={linksTable.handleClearFilters}
              search={linksTable.search}
              onSearchChange={linksTable.setSearch}
              searchPlaceholder="Search title, URL, or category..."
              shownCount={linksTable.filteredRows.length}
              totalCount={trainingLinkRows.length}
              entitySingular="training link"
              entityPlural="training links"
              preferences={linksTable.preferences}
              defaultPreferences={linkDefaultPreferences}
              columns={linkColumns}
              groupingOptions={[]}
              onSavePreferences={linksTable.persistPreferences}
            />

            {linksTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No training links match your filter
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Reset your search or placement filter, or add a new external training link for Build Skills. Work Safer.
                </p>
                {linksTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={linksTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={linksGridStyle}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {linksTable.visibleColumns.map((col) => (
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
                  {linksTable.filteredRows.map(renderTrainingLinkRow)}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Document Dialog */}
      <CreateTechnicalDocumentDialog
        open={createDocOpen}
        onOpenChange={setCreateDocOpen}
        onSubmit={({ title, docType, fileName, fileSize }) => {
          const nextId = `DOC-${401 + documents.length}`
          const created: TechnicalDocumentRecord = {
            id: nextId,
            title,
            docType,
            productId: products[0]?.id ?? "PRD-001",
            productName: products[0]?.name ?? "SecureFit X5000 Safety Helmet",
            manufacturer: products[0]?.manufacturer ?? "3M",
            fileName,
            fileSize,
            version: "v1.0",
            language: "English",
            isPrimaryDatasheet: false,
            status: "Published",
            notes: "",
            updatedAt: "Just now",
          }
          setDocuments((prev) => [created, ...prev])
          setEditingDocId(nextId)
          toast.success(`Added document "${created.title}" (v1.0)`)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteDoc !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteDoc(null)
        }}
        title={
          pendingDeleteDoc
            ? `Delete ${pendingDeleteDoc.title}?`
            : "Delete document?"
        }
        description={
          pendingDeleteDoc
            ? `This will remove "${pendingDeleteDoc.title}" (${pendingDeleteDoc.fileName}) from technical documents.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete document"
        onConfirm={() => {
          if (!pendingDeleteDoc) return
          const target = pendingDeleteDoc
          setDocuments((prev) => prev.filter((d) => d.id !== target.id))
          toast.success(`Removed document "${target.title}"`)
          setPendingDeleteDoc(null)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteLink !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteLink(null)
        }}
        title={
          pendingDeleteLink
            ? `Delete ${pendingDeleteLink.title}?`
            : "Delete training link?"
        }
        description={
          pendingDeleteLink
            ? `This will remove "${pendingDeleteLink.title}" from external training links.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete training link"
        onConfirm={() => {
          if (!pendingDeleteLink) return
          const target = pendingDeleteLink
          setTrainingLinks((prev) => prev.filter((l) => l.id !== target.id))
          toast.success(`Removed training link "${target.title}"`)
          setPendingDeleteLink(null)
        }}
      />
    </div>
  )
}

/* ==================== HELPER: FILE SIZE FORMATTER ==================== */

const MAX_DOC_FILE_BYTES = 20 * 1024 * 1024

function formatDocumentFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024))
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`
}

/* ==================== DIALOG: ADD TECHNICAL DOCUMENT ==================== */

function CreateTechnicalDocumentDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: {
    title: string
    docType: TechnicalDocType
    fileName: string
    fileSize: string
  }) => void
}) {
  const [title, setTitle] = React.useState("")
  const [docType, setDocType] = React.useState<TechnicalDocType | "">("")
  const [selectedFile, setSelectedFile] = React.useState<{
    name: string
    size: string
  } | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    if (open) {
      setTitle("")
      setDocType("")
      setSelectedFile(null)
      setIsDragging(false)
    }
  }, [open])

  function processFile(file: File | undefined) {
    if (!file) return
    if (file.size > MAX_DOC_FILE_BYTES) {
      toast.error("File exceeds the 20 MB maximum size")
      return
    }
    setSelectedFile({
      name: file.name,
      size: formatDocumentFileSize(file.size),
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error("Enter a document title")
      return
    }
    if (!docType) {
      toast.error("Select a document type")
      return
    }
    if (!selectedFile) {
      toast.error("Upload a document file before adding")
      return
    }
    onSubmit({
      title: trimmedTitle,
      docType,
      fileName: selectedFile.name,
      fileSize: selectedFile.size,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add technical document</DialogTitle>
          <DialogDescription>
            Register a datasheet, user manual, certification, or maintenance guide.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-doc-title">Document title</Label>
            <Input
              id="new-doc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 3M SecureFit X5000 Technical Datasheet"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Document type</Label>
            <Select
              value={docType}
              onValueChange={(v) => setDocType(v as TechnicalDocType)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select document type..." />
              </SelectTrigger>
              <SelectContent>
                {TECHNICAL_DOC_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Document file</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => {
                processFile(e.target.files?.[0])
                e.target.value = ""
              }}
            />

            {selectedFile ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600">
                    <FileTextIcon className="size-4" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-slate-900 truncate tabular-nums">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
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
                    aria-label="Remove selected file"
                    onClick={() => setSelectedFile(null)}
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
                  isDragging
                    ? "border-blue-400 bg-blue-50/40"
                    : "border-slate-300 bg-slate-50/50 hover:bg-slate-50 hover:border-blue-400"
                }`}
              >
                <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500">
                  <UploadIcon className="size-4" />
                </div>
                <p className="text-sm font-medium text-slate-900">
                  Click to upload or drag and drop
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  PDF preferred · Max 20 MB
                </p>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Version v1.0 is assigned automatically. Re-uploading a file later will auto-increment the version.
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add document</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== SUB-VIEW 1: TECHNICAL DOCUMENT EDITOR ==================== */

function getAttachedFileTheme(status: TechnicalDocStatus) {
  switch (status) {
    case "Needs review":
      return {
        box: "border-amber-200 bg-amber-50/70",
        iconTile: "border-amber-200/80 bg-amber-100/70 text-amber-700",
        badge: "border-amber-200/90 bg-amber-100/80 text-amber-800",
        dot: "bg-amber-600",
        divider: "border-amber-200/80",
      }
    case "Rejected":
      return {
        box: "border-red-200 bg-red-50/60",
        iconTile: "border-red-200/80 bg-red-100/70 text-red-700",
        badge: "border-red-200/90 bg-red-100/80 text-red-800",
        dot: "bg-red-600",
        divider: "border-red-200/80",
      }
    case "Published":
    default:
      return {
        box: "bg-muted/25",
        iconTile: "bg-background text-muted-foreground",
        badge: "",
        dot: "",
        divider: "border-border",
      }
  }
}

function TechnicalDocumentEditor({
  doc,
  products,
  onBack,
  onUpdateDocument,
  onSave,
  onDelete,
  onOpenProduct,
}: {
  doc: TechnicalDocumentRecord
  products: VezaOneProduct[]
  onBack: () => void
  onUpdateDocument: (updated: TechnicalDocumentRecord) => void
  onSave: (updated: TechnicalDocumentRecord) => void
  onDelete: (id: string) => void
  onOpenProduct?: (productId: string) => void
}) {
  const [draft, setDraft] = React.useState<TechnicalDocumentRecord>(doc)
  const [denyDialogOpen, setDenyDialogOpen] = React.useState(false)
  const [denyReason, setDenyReason] = React.useState("")
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(doc)
  }, [doc])

  const fileTheme = getAttachedFileTheme(draft.status)

  function handleApproveDocument() {
    const updated: TechnicalDocumentRecord = {
      ...draft,
      status: "Published",
      reviewNote: undefined,
      updatedAt: "Just now",
    }
    setDraft(updated)
    onUpdateDocument(updated)
    toast.success("Document approved and published.")
  }

  function handleConfirmDeny(e: React.FormEvent) {
    e.preventDefault()
    const trimmedReason = denyReason.trim()
    const updated: TechnicalDocumentRecord = {
      ...draft,
      status: "Rejected",
      reviewNote: trimmedReason || undefined,
      updatedAt: "Just now",
    }
    setDraft(updated)
    onUpdateDocument(updated)
    setDenyDialogOpen(false)
    setDenyReason("")
    toast.success(
      "Document rejected. Upload a corrected file or notify the OEM partner."
    )
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.title.trim()) {
      toast.error("Enter a document title")
      return
    }
    onSave({
      ...draft,
      title: draft.title.trim(),
      updatedAt: "Just now",
    })
  }

  return (
    <>
      <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Documents & Training", onClick: onBack },
              { label: draft.title || "Untitled document" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.title}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.docType}</span>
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
              title="Delete document?"
              description={
                <>
                  This removes{" "}
                  <span className="font-semibold text-[#081b49]">
                    {draft.title}
                  </span>{" "}
                  from the technical document library.
                </>
              }
              confirmLabel="Delete document"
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
              Document details
            </CardTitle>
            <CardDescription>
              Metadata, classification, and PDF source attached to the catalog item.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="doc-title">Document title</Label>
              <Input
                id="doc-title"
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>Document type</Label>
                <Select
                  value={draft.docType}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      docType: v as TechnicalDocType,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TECHNICAL_DOC_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label>Document status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: v as TechnicalDocStatus,
                      reviewNote:
                        v === "Rejected" ? prev.reviewNote : undefined,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Published">Published</SelectItem>
                    <SelectItem value="Needs review">Needs review</SelectItem>
                    <SelectItem value="Rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="doc-version">Revision / version</Label>
                <Input
                  id="doc-version"
                  value={draft.version}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, version: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="doc-lang">Language</Label>
                <Input
                  id="doc-lang"
                  value={draft.language}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, language: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="doc-notes">Verification notes</Label>
              <Textarea
                id="doc-notes"
                rows={3}
                value={draft.notes}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, notes: e.target.value }))
                }
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-2.5">
              <Label>Attached file</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  if (file.size > MAX_DOC_FILE_BYTES) {
                    toast.error("File exceeds the 20 MB maximum size")
                    e.target.value = ""
                    return
                  }
                  const sizeLabel = formatDocumentFileSize(file.size)
                  const nextVersion = incrementDocumentVersion(draft.version)
                  const wasRejected = draft.status === "Rejected"
                  const nextStatus: TechnicalDocStatus = wasRejected
                    ? "Needs review"
                    : draft.status
                  const updated: TechnicalDocumentRecord = {
                    ...draft,
                    fileName: file.name,
                    fileSize: sizeLabel,
                    version: nextVersion,
                    updatedAt: "Just now",
                    status: nextStatus,
                    reviewNote: wasRejected ? undefined : draft.reviewNote,
                  }
                  setDraft(updated)
                  onUpdateDocument(updated)
                  e.target.value = ""
                  toast.success(
                    wasRejected
                      ? `Uploaded corrected file "${file.name}" (${nextVersion}) · Moved to Needs review`
                      : `Replaced with "${file.name}" · Auto-updated to ${nextVersion}`
                  )
                }}
              />
              <div
                className={`flex flex-col gap-3 rounded-md border border-dashed p-4 transition-colors duration-200 ${fileTheme.box}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-md border transition-colors ${fileTheme.iconTile}`}
                    >
                      <FileTextIcon className="size-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium tabular-nums truncate">
                          {draft.fileName}
                        </span>
                        {draft.status !== "Published" && (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap ${fileTheme.badge}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${fileTheme.dot}`}
                            />
                            {draft.status}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        PDF preferred · Max 20 MB · Current size:{" "}
                        {draft.fileSize} · Re-uploading auto-increments version
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className={`shrink-0 whitespace-nowrap ${draft.status !== "Published" ? "bg-white" : ""}`}
                  >
                    <UploadIcon className="size-3.5" />
                    Replace file
                  </Button>
                </div>

                {draft.status === "Needs review" && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2.5 border-t pt-3 ${fileTheme.divider}`}
                  >
                    <span className="text-xs font-medium text-amber-900">
                      Pending verification review
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleApproveDocument}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white border-transparent whitespace-nowrap"
                      >
                        <CheckIcon className="size-3.5" />
                        <span>Approve</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDenyReason(draft.reviewNote ?? "")
                          setDenyDialogOpen(true)
                        }}
                        className="bg-white border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800 whitespace-nowrap"
                      >
                        <XIcon className="size-3.5" />
                        <span>Deny</span>
                      </Button>
                    </div>
                  </div>
                )}

                {draft.status === "Rejected" && (
                  <div
                    className={`flex items-start gap-2.5 border-t pt-3 ${fileTheme.divider}`}
                  >
                    <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-red-600" />
                    <div className="flex flex-col gap-0.5 min-w-0 text-xs">
                      {draft.reviewNote ? (
                        <p className="text-red-900 leading-relaxed">
                          <span className="font-semibold">Reviewer note:</span>{" "}
                          {draft.reviewNote}
                        </p>
                      ) : (
                        <p className="font-medium text-red-900">
                          Document rejected during verification review.
                        </p>
                      )}
                      <p className="text-red-800/80">
                        Upload a corrected file or notify the OEM partner to submit a new revision.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 h-fit border-[#D8E6F5] bg-[#F7FAFE]">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Product linkage
            </CardTitle>
            <CardDescription>
              Associate this file with a catalog product and designate primary datasheet status.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Linked catalog product</Label>
              <Select
                value={draft.productId}
                onValueChange={(id) => {
                  const found = products.find((p) => p.id === id)
                  if (!found) return
                  setDraft((prev) => ({
                    ...prev,
                    productId: found.id,
                    productName: found.name,
                    manufacturer: found.manufacturer,
                  }))
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.manufacturer} · {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {onOpenProduct && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={() => onOpenProduct(draft.productId)}
              >
                <ExternalLinkIcon className="size-3.5" />
                Open linked product
              </Button>
            )}

            <Separator />

            <div className="flex items-start justify-between gap-4 rounded-md border p-3">
              <div className="flex flex-col">
                <Label htmlFor="primary-ds-toggle">
                  Primary product datasheet
                </Label>
                <span className="text-xs text-muted-foreground mt-0.5">
                  Shown as the main download CTA on the public product page.
                </span>
              </div>
              <Switch
                id="primary-ds-toggle"
                checked={draft.isPrimaryDatasheet}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, isPrimaryDatasheet: checked }))
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </form>

      <Dialog
        open={denyDialogOpen}
        onOpenChange={(open) => {
          setDenyDialogOpen(open)
          if (!open) setDenyReason("")
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleConfirmDeny} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle className="font-heading text-lg font-semibold">
                Deny document?
              </DialogTitle>
              <DialogDescription>
                This marks{" "}
                <span className="font-medium text-foreground">
                  {draft.title}
                </span>{" "}
                as rejected and prompts an admin or OEM partner to upload a corrected file.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-2">
              <Label htmlFor="deny-reviewer-note">
                Reason / reviewer note{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="deny-reviewer-note"
                placeholder="e.g., Expired certificate or wrong revision"
                value={denyReason}
                onChange={(e) => setDenyReason(e.target.value)}
                autoFocus
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDenyDialogOpen(false)
                  setDenyReason("")
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-red-600 hover:bg-red-700 text-white border-transparent"
              >
                Deny document
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

/* ==================== SUB-VIEW 2: EXTERNAL TRAINING LINK EDITOR ==================== */

function TrainingLinkEditor({
  link,
  isNew,
  products,
  categoryNames,
  onBack,
  onSave,
  onDelete,
}: {
  link: TrainingLinkRecord
  isNew: boolean
  products: VezaOneProduct[]
  categoryNames: string[]
  onBack: () => void
  onSave: (updated: TrainingLinkRecord) => void
  onDelete?: (id: string) => void
}) {
  const [draft, setDraft] = React.useState<TrainingLinkRecord>(link)
  const [fetchingPreview, setFetchingPreview] = React.useState(false)
  const [showImageUrlInput, setShowImageUrlInput] = React.useState(false)
  const [customImageUrl, setCustomImageUrl] = React.useState("")
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(link)
    setShowImageUrlInput(false)
    setCustomImageUrl("")
  }, [link])

  const productCountByCategory = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
    }
    return counts
  }, [products])

  const normalizedTestHref = normalizeExternalUrl(draft.externalUrl)

  function handleFetchPreview() {
    if (!draft.externalUrl.trim()) {
      toast.error("Enter an external training URL first")
      return
    }
    setFetchingPreview(true)
    window.setTimeout(() => {
      const preview = simulateFetchOpenGraphMetadata(draft.externalUrl)
      setDraft((prev) => ({
        ...prev,
        externalUrl: normalizeExternalUrl(prev.externalUrl),
        title: prev.title.trim() ? prev.title : preview.title,
        summary: prev.summary.trim() ? prev.summary : preview.summary,
        durationLabel: prev.durationLabel?.trim()
          ? prev.durationLabel
          : preview.durationLabel,
        thumbnailUrl: preview.thumbnailUrl,
        thumbnailFileName: undefined,
        thumbnailSource: "og",
        linkedCategoryNames:
          prev.linkedCategoryNames.length > 0
            ? prev.linkedCategoryNames
            : preview.suggestedCategories.filter((c) =>
                categoryNames.includes(c)
              ),
      }))
      setFetchingPreview(false)
      toast.success("Fetched Open Graph preview metadata")
    }, 320)
  }

  function handleApplyCustomImageUrl() {
    const trimmed = customImageUrl.trim()
    if (!trimmed) {
      toast.error("Enter an image URL")
      return
    }
    setDraft((prev) => ({
      ...prev,
      thumbnailUrl: normalizeExternalUrl(trimmed),
      thumbnailFileName: undefined,
      thumbnailSource: "url",
    }))
    setShowImageUrlInput(false)
    setCustomImageUrl("")
    toast.success("Updated thumbnail image URL")
  }

  function toggleCategory(catName: string) {
    setDraft((prev) => {
      const exists = prev.linkedCategoryNames.includes(catName)
      return {
        ...prev,
        linkedCategoryNames: exists
          ? prev.linkedCategoryNames.filter((c) => c !== catName)
          : [...prev.linkedCategoryNames, catName],
      }
    })
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.externalUrl.trim()) {
      toast.error("Enter the external destination URL")
      return
    }
    if (!draft.title.trim()) {
      toast.error("Enter a training card title")
      return
    }
    if (!draft.status) {
      toast.error("Select a status")
      return
    }
    onSave({
      ...draft,
      status: draft.status,
      externalUrl: normalizeExternalUrl(draft.externalUrl),
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      durationLabel: draft.durationLabel?.trim() || undefined,
      homepageOrder: draft.pinToHomepage ? draft.homepageOrder : undefined,
      updatedAt: "Just now",
    })
  }

  const thumbnailCaption =
    draft.thumbnailSource === "upload" && draft.thumbnailFileName
      ? `Uploaded: ${draft.thumbnailFileName}`
      : draft.thumbnailSource === "url"
        ? "Custom image URL override"
        : draft.thumbnailSource === "og" && draft.thumbnailUrl
          ? "Auto-fetched Open Graph preview"
          : "Using category-matched fallback icon"

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Documents & Training", onClick: onBack },
              {
                label: isNew
                  ? draft.title.trim() || "Add training link"
                  : draft.title || "Edit training link",
              },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {isNew
                ? draft.title.trim() || "Add training link"
                : draft.title || "Edit training link"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>Build Skills. Work Safer.</span>
              {draft.status && (
                <>
                  <span aria-hidden="true">·</span>
                  <StatusIndicator status={draft.status} />
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isNew && onDelete && (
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
                title="Delete training link?"
                description={
                  <>
                    This removes{" "}
                    <span className="font-semibold text-[#081b49]">
                      {draft.title}
                    </span>{" "}
                    from VezaOne&apos;s homepage and linked product pages. The external training website is not affected.
                  </>
                }
                confirmLabel="Delete training link"
                onConfirm={() => onDelete(draft.id)}
              />
            </AlertDialog>
          )}

          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>{isNew ? "Add training link" : "Save changes"}</span>
          </Button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: External URL, Thumbnail & Card Details */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                External URL & preview
              </CardTitle>
              <CardDescription>
                Destination page on the external training website. Fetch Open Graph metadata to auto-fill card details and thumbnail.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="trn-url">External URL</Label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1 min-w-0">
                    <Link2Icon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="trn-url"
                      type="url"
                      value={draft.externalUrl}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          externalUrl: e.target.value,
                        }))
                      }
                      placeholder="https://training.vezaone.com/courses/..."
                      className="pl-8"
                      required
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleFetchPreview}
                      disabled={fetchingPreview}
                      className="h-10 px-3.5 whitespace-nowrap"
                    >
                      {fetchingPreview ? (
                        <Loader2Icon className="size-3.5 animate-spin" />
                      ) : (
                        <SparklesIcon className="size-3.5" />
                      )}
                      <span>Fetch preview</span>
                    </Button>

                    {normalizedTestHref ? (
                      <Button
                        type="button"
                        variant="outline"
                        asChild
                        className="h-10 px-3.5 whitespace-nowrap"
                      >
                        <a
                          href={normalizedTestHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>Test link</span>
                          <ExternalLinkIcon className="size-3.5" />
                        </a>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="h-10 px-3.5 whitespace-nowrap"
                      >
                        <span>Test link</span>
                        <ExternalLinkIcon className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Hybrid Thumbnail (Auto-Fetch + Manual Override) */}
              <div className="flex flex-col gap-2.5">
                <Label>Thumbnail image</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    setDraft((prev) => ({
                      ...prev,
                      thumbnailUrl: URL.createObjectURL(file),
                      thumbnailFileName: file.name,
                      thumbnailSource: "upload",
                    }))
                    toast.success(`Selected thumbnail "${file.name}"`)
                  }}
                />
                <div className="flex flex-col gap-4 rounded-md border border-dashed bg-muted/20 p-4 sm:flex-row sm:items-center">
                  <TrainingThumbnail
                    title={draft.title}
                    thumbnailUrl={draft.thumbnailUrl}
                    linkedCategoryNames={draft.linkedCategoryNames}
                    size="preview"
                  />

                  <div className="flex flex-1 flex-col gap-2 min-w-0">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-foreground">
                        {draft.thumbnailUrl
                          ? "Card thumbnail preview"
                          : "Category fallback icon"}
                      </span>
                      <span className="text-xs text-muted-foreground mt-0.5">
                        {thumbnailCaption}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="whitespace-nowrap"
                      >
                        <UploadIcon className="size-3.5" />
                        <span>Replace image</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowImageUrlInput((prev) => !prev)}
                        className="whitespace-nowrap"
                      >
                        <ImageIcon className="size-3.5" />
                        <span>Image URL</span>
                      </Button>
                    </div>

                    {showImageUrlInput && (
                      <div className="flex items-center gap-2 pt-1">
                        <Input
                          type="url"
                          value={customImageUrl}
                          onChange={(e) => setCustomImageUrl(e.target.value)}
                          placeholder="https://cdn.example.com/training-cover.jpg"
                          className="text-xs md:text-xs"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleApplyCustomImageUrl}
                          className="h-10 px-3.5 whitespace-nowrap shrink-0"
                        >
                          Apply
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Card details
              </CardTitle>
              <CardDescription>
                Copy and visibility settings displayed on VezaOne training cards.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="trn-title">Title</Label>
                <Input
                  id="trn-title"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g., Confined Space Entry"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="trn-summary">Short summary</Label>
                <Textarea
                  id="trn-summary"
                  rows={2}
                  value={draft.summary}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, summary: e.target.value }))
                  }
                  placeholder="1–2 lines explaining what workers learn on the external course page."
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="trn-duration">
                    Duration or level label (optional)
                  </Label>
                  <Input
                    id="trn-duration"
                    value={draft.durationLabel ?? ""}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        durationLabel: e.target.value,
                      }))
                    }
                    placeholder="e.g., 45 min or 45 min · Foundational"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Status</Label>
                  <Select
                    value={draft.status}
                    onValueChange={(v) =>
                      setDraft((prev) => ({
                        ...prev,
                        status: v as TrainingLinkStatus,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Hidden">Hidden</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Placement & Targeting */}
        <div className="flex flex-col gap-6 lg:col-span-5 lg:relative">
          <Card className="flex flex-col lg:absolute lg:inset-0 border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader className="shrink-0">
              <CardTitle className="font-heading text-base font-semibold">
                Placement & targeting
              </CardTitle>
              <CardDescription>
                Choose whether this training card appears on the homepage and which product categories inherit it.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-5 min-h-0">
              {/* Homepage Pin Toggle + Order */}
              <div className="shrink-0 flex flex-col gap-3 rounded-md border border-[#D8E6F5] bg-white p-3.5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col">
                    <Label
                      htmlFor="trn-pin-homepage"
                      className="text-sm font-medium flex items-center gap-1.5"
                    >
                      <PinIcon className="size-3.5 text-[var(--blue)]" />
                      <span>
                        Pin to homepage (&ldquo;Build Skills. Work Safer.&rdquo;)
                      </span>
                    </Label>
                    <span className="text-xs text-muted-foreground mt-0.5">
                      Display this card in the public homepage training strip.
                    </span>
                  </div>
                  <Switch
                    id="trn-pin-homepage"
                    checked={draft.pinToHomepage}
                    onCheckedChange={(checked) =>
                      setDraft((prev) => ({
                        ...prev,
                        pinToHomepage: checked,
                      }))
                    }
                  />
                </div>

                {draft.pinToHomepage && (
                  <div className="flex items-center justify-between gap-3 border-t pt-3">
                    <div className="flex flex-col">
                      <Label
                        htmlFor="trn-homepage-order"
                        className="text-xs font-medium text-foreground"
                      >
                        Display order (optional)
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        Lower numbers appear first on the homepage shelf.
                      </span>
                    </div>
                    <Input
                      id="trn-homepage-order"
                      type="number"
                      min={1}
                      max={20}
                      placeholder="e.g., 1"
                      value={draft.homepageOrder ?? ""}
                      onChange={(e) => {
                        const val = e.target.value
                        setDraft((prev) => ({
                          ...prev,
                          homepageOrder: val ? Number(val) : undefined,
                        }))
                      }}
                      className="w-20 text-xs md:text-xs tabular-nums"
                    />
                  </div>
                )}
              </div>

              {/* Linked Categories Multi-Select */}
              <div className="flex flex-1 flex-col gap-2 min-h-0">
                <div className="shrink-0 flex items-center justify-between gap-2">
                  <Label>
                    Linked categories
                  </Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {draft.linkedCategoryNames.length} selected
                  </span>
                </div>
                <p className="shrink-0 text-xs text-muted-foreground">
                  Products in selected categories automatically inherit this training card.
                </p>
                <div className="max-h-72 lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto rounded-md border border-[#D8E6F5] bg-white divide-y divide-border">
                  {categoryNames.map((catName) => {
                    const checked = draft.linkedCategoryNames.includes(catName)
                    const skuCount = productCountByCategory.get(catName) ?? 0
                    return (
                      <label
                        key={catName}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-muted/35 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleCategory(catName)}
                          />
                          <span className="text-sm text-foreground truncate">
                            {catName}
                          </span>
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                          {skuCount} {skuCount === 1 ? "SKU" : "SKUs"}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
