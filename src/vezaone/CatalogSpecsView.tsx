import * as React from "react"
import {
  ArchiveIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TabCount, Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MetricStrip, type MetricItem } from "@/src/wireframe"
import { ConfigurableTableToolbar } from "@/src/vezaone/ConfigurableTableToolbar"
import {
  applyFilterRules,
  buildTablePrefsStorageKey,
  countAppliedRules,
  loadTablePreferences,
  saveTablePreferences,
  type FilterFieldConfig,
  type FilterRule,
  type TableColumnDef,
  type TableGroupingOption,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import {
  CatalogBulkActionsDropdown,
  ImportProductsCsvDialog,
  exportProductsToCsv,
  type ParsedProductImportRow,
} from "@/src/vezaone/CatalogBulkActions"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import {
  CreateProductDialog,
  type CreateProductPayload,
} from "@/src/vezaone/CreateProductDialog"
import { ProductDetailEditor } from "@/src/vezaone/ProductDetailEditor"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import {
  compareLifecycleOrder,
  createDefaultProductDetail,
  formatLifecycleLabel,
  INITIAL_VEZAONE_PRODUCTS,
  type ProductLifecycleStatus,
  type StewardshipType,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import {
  INITIAL_TRAINING_LINKS,
  type TrainingLinkRecord,
} from "@/src/vezaone/documents-data"
import {
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  resolveEffectiveTemplate,
  type SpecAttributeDefinition,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"
import {
  INITIAL_TAXONOMY_CATEGORIES,
  type TaxonomyCategory,
} from "@/src/vezaone/taxonomy-data"

type StewardshipTab = "all" | "oem" | "vezaone"

const DEFAULT_USER_KEY = "superadmin@vezaone.example"
const TABLE_ID = "product-catalog"

function uniqueSortedOptions(values: string[]) {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
    .map((v) => ({ value: v, label: v }))
}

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

const PRODUCT_FILTER_FIELDS: FilterFieldConfig<VezaOneProduct>[] = [
  {
    key: "manufacturer",
    label: "OEM",
    type: "select",
    getValue: (row) => row.manufacturer,
    getOptions: (rows) => uniqueSortedOptions(rows.map((r) => r.manufacturer)),
    allowEmptyChecks: false,
  },
  {
    key: "lifecycle",
    label: "Lifecycle",
    type: "select",
    getValue: (row) => row.lifecycle,
    formatValue: (v) =>
      formatLifecycleLabel(v as VezaOneProduct["lifecycle"]),
    getOptions: (rows) =>
      Array.from(new Set(rows.map((r) => r.lifecycle)))
        .sort(compareLifecycleOrder)
        .map((v) => ({ value: v, label: formatLifecycleLabel(v) })),
    allowEmptyChecks: false,
  },
  {
    key: "category",
    label: "Category",
    type: "select",
    getValue: (row) => row.category,
    getOptions: (rows) => uniqueSortedOptions(rows.map((r) => r.category)),
    allowEmptyChecks: false,
  },
  {
    key: "standards",
    label: "Standards",
    type: "multiselect",
    getValue: (row) => row.standards,
    getOptions: (rows) =>
      uniqueSortedOptions(rows.flatMap((r) => r.standards ?? [])),
  },
  {
    key: "name",
    label: "Product name",
    type: "text",
    getValue: (row) => row.name,
    placeholder: "e.g. Helmet, Glove...",
  },
  {
    key: "model",
    label: "Model",
    type: "text",
    getValue: (row) => row.model,
    placeholder: "e.g. X5000",
  },
  {
    key: "sku",
    label: "SKU / Part #",
    type: "text",
    getValue: (row) => row.sku,
    placeholder: "e.g. MSA-VG1",
  },
  {
    key: "subcategory",
    label: "Subcategory",
    type: "select",
    getValue: (row) => row.subcategory,
    getOptions: (rows) => uniqueSortedOptions(rows.map((r) => r.subcategory)),
  },
  {
    key: "productType",
    label: "Product type",
    type: "select",
    getValue: (row) => row.productType,
    getOptions: (rows) => uniqueSortedOptions(rows.map((r) => r.productType)),
  },
  {
    key: "stewardship",
    label: "Stewardship",
    type: "select",
    getValue: (row) => row.stewardship,
    getOptions: (rows) => uniqueSortedOptions(rows.map((r) => r.stewardship)),
    allowEmptyChecks: false,
  },
  {
    key: "featured",
    label: "Featured",
    type: "boolean",
    getValue: (row) => row.featured,
    allowEmptyChecks: false,
  },
  {
    key: "updatedAt",
    label: "Updated date",
    type: "date",
    getValue: (row) => row.updatedAt,
  },
  {
    key: "countryOfOrigin",
    label: "Country of origin",
    type: "select",
    getValue: (row) => row.countryOfOrigin ?? "",
    getOptions: (rows) =>
      uniqueSortedOptions(rows.map((r) => r.countryOfOrigin ?? "")),
  },
  {
    key: "industries",
    label: "Industries",
    type: "multiselect",
    getValue: (row) => row.industries,
    getOptions: (rows) =>
      uniqueSortedOptions(rows.flatMap((r) => r.industries ?? [])),
  },
]

const PRODUCT_GROUPING_OPTIONS: TableGroupingOption<VezaOneProduct>[] = [
  {
    key: "manufacturer",
    label: "OEM",
    getGroupValue: (r) => r.manufacturer || "Unspecified",
  },
  {
    key: "category",
    label: "Category",
    getGroupValue: (r) => r.category || "Uncategorized",
  },
  {
    key: "subcategory",
    label: "Subcategory",
    getGroupValue: (r) => r.subcategory || "Unspecified",
  },
  {
    key: "productType",
    label: "Product type",
    getGroupValue: (r) => r.productType || "Unspecified",
  },
  {
    key: "lifecycle",
    label: "Lifecycle",
    getGroupValue: (r) => r.lifecycle,
    formatGroupLabel: (k) =>
      formatLifecycleLabel(k as VezaOneProduct["lifecycle"]),
  },
  {
    key: "stewardship",
    label: "Stewardship",
    getGroupValue: (r) => r.stewardship,
  },
  {
    key: "featured",
    label: "Featured",
    getGroupValue: (r) => (r.featured ? "Featured" : "Standard"),
  },
]

const PRODUCT_COLUMNS: TableColumnDef<VezaOneProduct>[] = [
  {
    key: "sku",
    label: "SKU / Part #",
    header: "SKU / Part #",
    defaultVisible: true,
    className: "w-36 text-xs text-muted-foreground tabular-nums",
    render: (row) => row.sku,
  },
  {
    key: "name",
    label: "Product & model",
    header: "Product & model",
    locked: true,
    defaultVisible: true,
    className: "whitespace-normal min-w-[240px]",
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
          <span className="xl:hidden tabular-nums"> · SKU: {row.sku}</span>
          <span className="tabular-nums"> · Updated {row.updatedAt}</span>
        </span>
      </div>
    ),
  },
  {
    key: "category",
    label: "Classification",
    header: "Classification",
    defaultVisible: true,
    className: "whitespace-normal",
    render: (row) => (
      <div className="flex flex-col">
        <span className="text-sm text-[var(--text-primary)]">
          {row.category}
        </span>
        <span className="text-xs text-[var(--text-muted)]">
          {row.subcategory || row.productType}
          {row.productType &&
          row.subcategory &&
          row.productType !== row.subcategory
            ? ` · ${row.productType}`
            : ""}
        </span>
      </div>
    ),
  },
  {
    key: "standards",
    label: "Standards",
    header: "Standards",
    defaultVisible: true,
    className: "tabular-nums text-xs text-[var(--text-muted)] whitespace-normal",
    render: (row) =>
      row.standards.length > 0 ? row.standards.join(" · ") : "—",
  },
  {
    key: "stewardship",
    label: "Stewardship",
    header: "Stewardship",
    defaultVisible: true,
    className: "whitespace-nowrap",
    render: (row) => <StewardshipPill value={row.stewardship} />,
  },
  {
    key: "lifecycle",
    label: "Lifecycle (internal)",
    header: "Lifecycle (internal)",
    defaultVisible: true,
    className: "whitespace-nowrap",
    render: (row) => <LifecyclePill status={row.lifecycle} />,
  },
  {
    key: "manufacturer",
    label: "OEM",
    header: "OEM",
    defaultVisible: false,
    className: "whitespace-nowrap text-xs text-[var(--text-primary)]",
    render: (row) => row.manufacturer,
  },
  {
    key: "countryOfOrigin",
    label: "Country of origin",
    header: "Country of origin",
    defaultVisible: false,
    className: "whitespace-nowrap text-xs text-[var(--text-muted)]",
    render: (row) => row.countryOfOrigin || "—",
  },
  {
    key: "featured",
    label: "Featured",
    header: "Featured",
    defaultVisible: false,
    className: "whitespace-nowrap text-xs text-[var(--text-muted)]",
    render: (row) => (row.featured ? "Yes" : "No"),
  },
  {
    key: "updatedAt",
    label: "Updated date",
    header: "Updated date",
    defaultVisible: false,
    className: "whitespace-nowrap text-xs text-[var(--text-muted)] tabular-nums",
    render: (row) => row.updatedAt || "—",
  },
]

const DEFAULT_PREFERENCES: TablePreferencesState = {
  pinnedFields: ["manufacturer", "lifecycle"],
  columnOrder: PRODUCT_COLUMNS.map((c) => c.key),
  visibleColumns: Object.fromEntries(
    PRODUCT_COLUMNS.map((c) => [c.key, c.locked ? true : Boolean(c.defaultVisible)])
  ),
  groupBy: "none",
}

interface CatalogSpecsViewProps {
  products?: VezaOneProduct[]
  setProducts?: React.Dispatch<React.SetStateAction<VezaOneProduct[]>>
  categories?: TaxonomyCategory[]
  templates?: SpecTemplate[]
  attributes?: SpecAttributeDefinition[]
  onSaveAttribute?: (attr: SpecAttributeDefinition, isNew: boolean) => void
  onOpenTemplate?: (templateId: string) => void
  trainingLinks?: TrainingLinkRecord[]
  setTrainingLinks?: React.Dispatch<React.SetStateAction<TrainingLinkRecord[]>>
  initialEditingProductId?: string | null
  onClearInitialEditingProductId?: () => void
  initialTemplateFilterId?: string | null
  onClearInitialTemplateFilterId?: () => void
  initialLifecycleFilter?: ProductLifecycleStatus | null
  onClearInitialLifecycleFilter?: () => void
  onManageTrainingLinks?: () => void
  onRecordAudit?: (action: string, target: string) => void
  currentUserKey?: string
}

export function CatalogSpecsView({
  products: controlledProducts,
  setProducts: controlledSetProducts,
  categories = INITIAL_TAXONOMY_CATEGORIES,
  templates = INITIAL_SPEC_TEMPLATES,
  attributes = INITIAL_SPEC_ATTRIBUTES,
  onSaveAttribute,
  onOpenTemplate,
  trainingLinks: controlledTrainingLinks,
  setTrainingLinks: controlledSetTrainingLinks,
  initialEditingProductId,
  onClearInitialEditingProductId,
  initialTemplateFilterId,
  onClearInitialTemplateFilterId,
  initialLifecycleFilter,
  onClearInitialLifecycleFilter,
  onManageTrainingLinks,
  onRecordAudit,
  currentUserKey = DEFAULT_USER_KEY,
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

  const storageKey = React.useMemo(
    () => buildTablePrefsStorageKey(currentUserKey, TABLE_ID),
    [currentUserKey]
  )

  const [preferences, setPreferences] = React.useState<TablePreferencesState>(
    () =>
      loadTablePreferences(
        storageKey,
        DEFAULT_PREFERENCES,
        PRODUCT_COLUMNS,
        PRODUCT_FILTER_FIELDS,
        PRODUCT_GROUPING_OPTIONS
      )
  )

  React.useEffect(() => {
    setPreferences(
      loadTablePreferences(
        storageKey,
        DEFAULT_PREFERENCES,
        PRODUCT_COLUMNS,
        PRODUCT_FILTER_FIELDS,
        PRODUCT_GROUPING_OPTIONS
      )
    )
  }, [storageKey])

  const persistPreferences = React.useCallback(
    (next: TablePreferencesState) => {
      setPreferences(next)
      saveTablePreferences(storageKey, next)
    },
    [storageKey]
  )

  const [editingProductId, setEditingProductId] = React.useState<string | null>(
    initialEditingProductId ?? null
  )
  const [activeTab, setActiveTab] = React.useState<StewardshipTab>("all")
  const [search, setSearch] = React.useState("")
  const [appliedRules, setAppliedRules] = React.useState<FilterRule[]>(() =>
    initialLifecycleFilter
      ? [
          {
            id: "pin-lifecycle",
            fieldKey: "lifecycle",
            operator: "is_any_of",
            value: [initialLifecycleFilter],
          },
        ]
      : []
  )
  const [templateFilterId, setTemplateFilterId] = React.useState<string | null>(
    initialLifecycleFilter ? null : (initialTemplateFilterId ?? null)
  )
  const [selectedIds, setSelectedIds] = React.useState<string[]>([])
  const [collapsedGroups, setCollapsedGroups] = React.useState<
    Record<string, boolean>
  >({})
  const [createOpen, setCreateOpen] = React.useState(false)
  const [bulkImportOpen, setBulkImportOpen] = React.useState(false)
  const [pendingBulkDeleteIds, setPendingBulkDeleteIds] = React.useState<
    string[] | null
  >(null)
  const [pendingDeleteProduct, setPendingDeleteProduct] =
    React.useState<VezaOneProduct | null>(null)

  React.useEffect(() => {
    if (initialEditingProductId) {
      setEditingProductId(initialEditingProductId)
      onClearInitialEditingProductId?.()
    }
  }, [initialEditingProductId, onClearInitialEditingProductId])

  React.useEffect(() => {
    if (initialTemplateFilterId) {
      setTemplateFilterId(initialTemplateFilterId)
      setEditingProductId(null)
      onClearInitialTemplateFilterId?.()
    }
  }, [initialTemplateFilterId, onClearInitialTemplateFilterId])

  React.useEffect(() => {
    if (initialLifecycleFilter) {
      setActiveTab("all")
      setSearch("")
      setTemplateFilterId(null)
      setEditingProductId(null)
      setSelectedIds([])
      setAppliedRules([
        {
          id: "pin-lifecycle",
          fieldKey: "lifecycle",
          operator: "is_any_of",
          value: [initialLifecycleFilter],
        },
      ])
      onClearInitialLifecycleFilter?.()
    }
  }, [initialLifecycleFilter, onClearInitialLifecycleFilter])

  const editingProduct = React.useMemo(
    () => products.find((p) => p.id === editingProductId) ?? null,
    [products, editingProductId]
  )

  const activeTemplateFilter = React.useMemo(
    () =>
      templateFilterId
        ? templates.find((t) => t.id === templateFilterId) ?? null
        : null,
    [templateFilterId, templates]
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

  // Apply tab + template filter + search + configurable filter rules
  const tabRows = React.useMemo(
    () =>
      products.filter((p) => {
        if (activeTab === "oem" && p.stewardship !== "OEM Managed") return false
        if (activeTab === "vezaone" && p.stewardship !== "VezaOne Managed")
          return false
        return true
      }),
    [products, activeTab]
  )

  const filteredProducts = React.useMemo(() => {
    const afterTemplate = templateFilterId
      ? tabRows.filter((p) => {
          const resolved = resolveEffectiveTemplate(templates, categories, {
            categoryId: p.categoryId,
            subcategoryId: p.subcategoryId,
            productTypeId: p.productTypeId,
          })
          return resolved.template?.id === templateFilterId
        })
      : tabRows

    const afterRules = applyFilterRules(
      afterTemplate,
      appliedRules,
      PRODUCT_FILTER_FIELDS
    )

    const q = search.trim().toLowerCase()
    if (!q) return afterRules
    return afterRules.filter((row) =>
      `${row.sku} ${row.manufacturer} ${row.name} ${row.model} ${row.category} ${row.subcategory} ${row.productType} ${row.standards.join(" ")} ${row.countryOfOrigin ?? ""}`
        .toLowerCase()
        .includes(q)
    )
  }, [
    tabRows,
    templateFilterId,
    templates,
    categories,
    appliedRules,
    search,
  ])

  // Keep selection strictly scoped to currently visible rows so hidden items are never acted on
  const visibleRowIdSet = React.useMemo(
    () => new Set(filteredProducts.map((r) => r.id)),
    [filteredProducts]
  )

  React.useEffect(() => {
    setSelectedIds((prev) => {
      const pruned = prev.filter((id) => visibleRowIdSet.has(id))
      return pruned.length === prev.length ? prev : pruned
    })
  }, [visibleRowIdSet])

  const visibleSelectedIds = React.useMemo(
    () => selectedIds.filter((id) => visibleRowIdSet.has(id)),
    [selectedIds, visibleRowIdSet]
  )

  const allSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((r) => visibleSelectedIds.includes(r.id))
  const someSelected =
    visibleSelectedIds.length > 0 && !allSelected

  function toggleAllVisible(checked: boolean) {
    setSelectedIds(checked ? filteredProducts.map((r) => r.id) : [])
  }

  function toggleOne(id: string, checked: boolean) {
    if (!visibleRowIdSet.has(id)) return
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id)
    )
  }

  // Ordered & visible columns
  const visibleColumns = React.useMemo(() => {
    const colMap = new Map(PRODUCT_COLUMNS.map((c) => [c.key, c]))
    return preferences.columnOrder
      .map((k) => colMap.get(k))
      .filter(
        (c): c is TableColumnDef<VezaOneProduct> =>
          c !== undefined &&
          (Boolean(c.locked) || Boolean(preferences.visibleColumns[c.key]))
      )
  }, [preferences.columnOrder, preferences.visibleColumns])

  // Row grouping
  const activeGroupingOption = React.useMemo(
    () =>
      preferences.groupBy === "none"
        ? null
        : PRODUCT_GROUPING_OPTIONS.find((g) => g.key === preferences.groupBy) ??
          null,
    [preferences.groupBy]
  )

  const groupedRows = React.useMemo(() => {
    if (!activeGroupingOption) return null
    const map = new Map<string, VezaOneProduct[]>()
    for (const row of filteredProducts) {
      const key = activeGroupingOption.getGroupValue(row)
      const list = map.get(key)
      if (list) list.push(row)
      else map.set(key, [row])
    }
    return Array.from(map.entries())
      .sort(([a], [b]) =>
        activeGroupingOption.key === "lifecycle"
          ? compareLifecycleOrder(a, b)
          : a.localeCompare(b, undefined, { sensitivity: "base" })
      )
      .map(([key, rows]) => ({
        key,
        label: activeGroupingOption.formatGroupLabel
          ? activeGroupingOption.formatGroupLabel(key)
          : key,
        rows,
      }))
  }, [filteredProducts, activeGroupingOption])

  const allGroupsCollapsed = Boolean(
    groupedRows &&
      groupedRows.length > 0 &&
      groupedRows.every((g) => collapsedGroups[g.key])
  )

  // Reset collapse state when grouping field changes
  React.useEffect(() => {
    setCollapsedGroups({})
  }, [preferences.groupBy])

  function handleApplyRules(nextRules: FilterRule[], nextPinnedFields: string[]) {
    setAppliedRules(nextRules)
    persistPreferences({
      ...preferences,
      pinnedFields: nextPinnedFields,
    })
  }

  function handleUpdatePinnedRule(fieldKey: string, nextRule: FilterRule | null) {
    setAppliedRules((prev) => {
      const without = prev.filter((r) => r.fieldKey !== fieldKey)
      return nextRule ? [...without, nextRule] : without
    })
  }

  function handleRemoveRule(ruleId: string) {
    setAppliedRules((prev) => prev.filter((r) => r.id !== ruleId))
  }

  function handleClearFilters() {
    setAppliedRules([])
    setSearch("")
    setTemplateFilterId(null)
    // Intentionally retains preferences.pinnedFields
  }

  const appliedRuleCount = React.useMemo(
    () => countAppliedRules(appliedRules, PRODUCT_FILTER_FIELDS),
    [appliedRules]
  )
  const anyFilterActive =
    appliedRuleCount > 0 || search.trim().length > 0 || Boolean(templateFilterId)

  function generateNextProductId(existing: VezaOneProduct[]): string {
    const existingIds = new Set(existing.map((p) => p.id))
    let seq = existing.length + 1
    let candidate = `PRD-${String(seq).padStart(3, "0")}`
    while (existingIds.has(candidate)) {
      seq += 1
      candidate = `PRD-${String(seq).padStart(3, "0")}`
    }
    return candidate
  }

  function handleCreateProduct(payload: CreateProductPayload) {
    const nextId = generateNextProductId(products)
    const resolved = resolveEffectiveTemplate(templates, categories, {
      categoryId: payload.categoryId,
      subcategoryId: payload.subcategoryId,
      productTypeId: payload.productTypeId,
    })
    const initialSummaryRefs = [
      { id: "sr-init-1", kind: "universal" as const, key: "productType" },
      ...(resolved.template?.attributes
        .slice(0, 3)
        .map((a, idx) => ({
          id: `sr-init-a-${idx}`,
          kind: "attribute" as const,
          key: a.attributeId,
        })) ?? []),
      { id: "sr-init-std", kind: "universal" as const, key: "standards" },
    ]
    const defaults = createDefaultProductDetail(
      payload.category,
      payload.productType,
      [],
      {},
      initialSummaryRefs
    )
    const created: VezaOneProduct = {
      id: nextId,
      sku: payload.sku,
      manufacturer: payload.manufacturer,
      name: payload.name,
      model: payload.model,
      categoryId: payload.categoryId,
      category: payload.category,
      subcategoryId: payload.subcategoryId,
      subcategory: payload.subcategory,
      productTypeId: payload.productTypeId,
      productType: payload.productType,
      stewardship: payload.stewardship,
      lifecycle: "Draft",
      updatedAt: "Just now",
      ...defaults,
    }
    setProducts((prev) => [created, ...prev])
    setActiveTab("all")
    setEditingProductId(nextId)
    toast.success(
      `Created draft ${created.manufacturer} ${created.name} (${created.sku})`
    )
    onRecordAudit?.("Created draft product", `${created.manufacturer} ${created.name}`)
  }

  function handleBulkExport() {
    const selectedSet = new Set(visibleSelectedIds)
    const targets = products.filter(
      (p) => visibleRowIdSet.has(p.id) && selectedSet.has(p.id)
    )
    if (targets.length === 0) return
    exportProductsToCsv(targets)
    toast.success(
      `Exported ${targets.length} ${targets.length === 1 ? "product" : "products"} to CSV`
    )
    onRecordAudit?.(
      "Exported catalog products",
      `${targets.length} selected ${targets.length === 1 ? "product" : "products"}`
    )
  }

  function handleBulkArchive() {
    const targetIds = visibleSelectedIds.filter((id) => visibleRowIdSet.has(id))
    if (targetIds.length === 0) return
    const targetSet = new Set(targetIds)
    const previousSnapshots = new Map<
      string,
      { lifecycle: VezaOneProduct["lifecycle"]; updatedAt: string }
    >()
    for (const p of products) {
      if (targetSet.has(p.id) && p.lifecycle !== "Archived") {
        previousSnapshots.set(p.id, {
          lifecycle: p.lifecycle,
          updatedAt: p.updatedAt,
        })
      }
    }
    const archivedCount = previousSnapshots.size
    if (archivedCount === 0) {
      toast.info("Selected product(s) are already archived")
      setSelectedIds([])
      return
    }
    setProducts((prev) =>
      prev.map((p) =>
        previousSnapshots.has(p.id)
          ? { ...p, lifecycle: "Archived", updatedAt: "Just now" }
          : p
      )
    )
    setSelectedIds([])
    toast.success(
      `Archived ${archivedCount} ${archivedCount === 1 ? "product" : "products"}`,
      {
        action: {
          label: "Undo",
          onClick: () => {
            setProducts((prev) =>
              prev.map((p) => {
                const snap = previousSnapshots.get(p.id)
                return snap
                  ? {
                      ...p,
                      lifecycle: snap.lifecycle,
                      updatedAt: snap.updatedAt,
                    }
                  : p
              })
            )
            toast.success("Restored previous lifecycle status")
          },
        },
      }
    )
    onRecordAudit?.(
      "Archived catalog products",
      `${archivedCount} ${archivedCount === 1 ? "product" : "products"}`
    )
  }

  function handleBulkImport(rows: ParsedProductImportRow[]) {
    if (rows.length === 0) return
    let updatedCount = 0
    let createdCount = 0

    setProducts((prev) => {
      const next = [...prev]
      const indexBySku = new Map<string, number>()
      next.forEach((p, idx) => {
        indexBySku.set(p.sku.trim().toLowerCase(), idx)
      })

      for (const row of rows) {
        const key = row.sku.trim().toLowerCase()
        const existingIdx = indexBySku.get(key)
        if (existingIdx !== undefined) {
          const current = next[existingIdx]
          next[existingIdx] = {
            ...current,
            name: row.name || current.name,
            manufacturer: row.manufacturer ?? current.manufacturer,
            model: row.model ?? current.model,
            category: row.category ?? current.category,
            subcategory: row.subcategory ?? current.subcategory,
            productType: row.productType ?? current.productType,
            stewardship: row.stewardship ?? current.stewardship,
            lifecycle: row.lifecycle ?? current.lifecycle,
            standards: row.standards ?? current.standards,
            industries: row.industries ?? current.industries,
            featured: row.featured ?? current.featured,
            countryOfOrigin: row.countryOfOrigin ?? current.countryOfOrigin,
            updatedAt: "Just now",
          }
          updatedCount++
        } else {
          const categoryObj =
            categories.find(
              (c) =>
                c.name.toLowerCase() === (row.category ?? "").toLowerCase()
            ) ?? categories[0]
          const subObj =
            categoryObj?.subcategories.find(
              (s) =>
                s.name.toLowerCase() === (row.subcategory ?? "").toLowerCase()
            ) ?? categoryObj?.subcategories[0]
          const catName = row.category || categoryObj?.name || "Head Protection"
          const subName =
            row.subcategory || subObj?.name || "Safety Helmets"
          const prodTypeName =
            row.productType || subObj?.productTypes?.[0]?.name || subName
          const resolved = resolveEffectiveTemplate(templates, categories, {
            categoryId: categoryObj?.id ?? "cat-head",
            subcategoryId: subObj?.id ?? "sub-helmets",
          })
          const initialSummaryRefs = [
            { id: "sr-imp-1", kind: "universal" as const, key: "productType" },
            ...(resolved.template?.attributes.slice(0, 3).map((a, idx) => ({
              id: `sr-imp-a-${idx}`,
              kind: "attribute" as const,
              key: a.attributeId,
            })) ?? []),
            { id: "sr-imp-std", kind: "universal" as const, key: "standards" },
          ]
          const defaults = createDefaultProductDetail(
            catName,
            prodTypeName,
            [],
            {},
            initialSummaryRefs
          )
          const newId = generateNextProductId(next)
          const created: VezaOneProduct = {
            ...defaults,
            id: newId,
            sku: row.sku,
            manufacturer: row.manufacturer || "VezaOne",
            name: row.name,
            model: row.model || row.sku,
            categoryId: categoryObj?.id ?? "cat-head",
            category: catName,
            subcategoryId: subObj?.id ?? "sub-helmets",
            subcategory: subName,
            productType: prodTypeName,
            countryOfOrigin: row.countryOfOrigin,
            industries:
              row.industries && row.industries.length > 0
                ? row.industries
                : defaults.industries,
            standards: row.standards ?? [],
            stewardship: row.stewardship ?? "VezaOne Managed",
            lifecycle: row.lifecycle ?? "Draft",
            featured: row.featured ?? defaults.featured,
            updatedAt: "Just now",
          }
          next.unshift(created)
          indexBySku.set(key, 0)
          next.forEach((p, idx) =>
            indexBySku.set(p.sku.trim().toLowerCase(), idx)
          )
          createdCount++
        }
      }
      return next
    })

    setSelectedIds([])
    toast.success(
      `Imported ${rows.length} ${rows.length === 1 ? "product" : "products"} (${updatedCount} updated, ${createdCount} added)`
    )
    onRecordAudit?.(
      "Bulk imported catalog products",
      `${updatedCount} updated, ${createdCount} added`
    )
  }

  if (editingProduct) {
    return (
      <ProductDetailEditor
        product={editingProduct}
        allProducts={products}
        categories={categories}
        templates={templates}
        attributes={attributes}
        onSaveAttribute={onSaveAttribute}
        onOpenTemplate={onOpenTemplate}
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
          onRecordAudit?.(
            "Updated product specifications",
            `${updated.manufacturer} ${updated.name}`
          )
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

  const totalColSpan = visibleColumns.length + 2 // fixed checkbox + fixed action column

  function handleDuplicateProduct(source: VezaOneProduct) {
    const existingIds = new Set(products.map((p) => p.id))
    let seq = products.length + 1
    let nextId = `PRD-${String(seq).padStart(3, "0")}`
    while (existingIds.has(nextId)) {
      seq += 1
      nextId = `PRD-${String(seq).padStart(3, "0")}`
    }
    const existingSkus = new Set(products.map((p) => p.sku.toLowerCase()))
    let skuCandidate = `${source.sku}-COPY`
    let copyIdx = 2
    while (existingSkus.has(skuCandidate.toLowerCase())) {
      skuCandidate = `${source.sku}-COPY-${copyIdx}`
      copyIdx += 1
    }
    const duplicated: VezaOneProduct = {
      ...source,
      id: nextId,
      sku: skuCandidate,
      name: `${source.name} (Copy)`,
      lifecycle: "Draft",
      featured: false,
      updatedAt: "Just now",
    }
    setProducts((prev) => [duplicated, ...prev])
    toast.success(`Duplicated "${source.name}" as Draft (${duplicated.sku})`)
    onRecordAudit?.(
      "Duplicated catalog product",
      `${duplicated.manufacturer} ${duplicated.name} (${duplicated.sku})`
    )
  }

  function handleToggleFeaturedProduct(row: VezaOneProduct) {
    const nextFeatured = !row.featured
    setProducts((prev) =>
      prev.map((p) =>
        p.id === row.id
          ? { ...p, featured: nextFeatured, updatedAt: "Just now" }
          : p
      )
    )
    toast.success(
      nextFeatured
        ? `Marked "${row.name}" as featured`
        : `Removed "${row.name}" from featured`
    )
    onRecordAudit?.(
      nextFeatured ? "Featured catalog product" : "Unfeatured catalog product",
      `${row.manufacturer} ${row.name}`
    )
  }

  function handleArchiveSingleProduct(row: VezaOneProduct) {
    if (row.lifecycle === "Archived") return
    const prevLifecycle = row.lifecycle
    const prevUpdatedAt = row.updatedAt
    setProducts((prev) =>
      prev.map((p) =>
        p.id === row.id
          ? { ...p, lifecycle: "Archived", updatedAt: "Just now" }
          : p
      )
    )
    toast.success(`Archived "${row.name}"`, {
      action: {
        label: "Undo",
        onClick: () => {
          setProducts((prev) =>
            prev.map((p) =>
              p.id === row.id
                ? { ...p, lifecycle: prevLifecycle, updatedAt: prevUpdatedAt }
                : p
            )
          )
          toast.success(`Restored "${row.name}" to ${prevLifecycle}`)
        },
      },
    })
    onRecordAudit?.(
      "Archived catalog product",
      `${row.manufacturer} ${row.name} (${row.sku})`
    )
  }

  function renderProductRowActions(row: VezaOneProduct) {
    return (
      <ActionOverflowMenu
        triggerAriaLabel={`Actions for ${row.manufacturer} ${row.name}`}
        actions={[
          {
            key: "view",
            label: "View details",
            icon: <EyeIcon className="size-3.5" />,
            onSelect: () => setEditingProductId(row.id),
          },
          {
            key: "duplicate",
            label: "Duplicate product",
            icon: <CopyIcon className="size-3.5" />,
            onSelect: () => handleDuplicateProduct(row),
          },
          {
            key: "export",
            label: "Export CSV",
            icon: <DownloadIcon className="size-3.5" />,
            onSelect: () => {
              exportProductsToCsv([row])
              toast.success(`Exported "${row.name}" to CSV`)
              onRecordAudit?.(
                "Exported catalog product",
                `${row.manufacturer} ${row.name} (${row.sku})`
              )
            },
          },
          {
            key: "featured",
            label: row.featured ? "Remove from featured" : "Mark as featured",
            icon: <StarIcon className="size-3.5" />,
            onSelect: () => handleToggleFeaturedProduct(row),
          },
          row.lifecycle !== "Archived" && {
            key: "archive",
            label: "Archive product",
            icon: <ArchiveIcon className="size-3.5" />,
            onSelect: () => handleArchiveSingleProduct(row),
          },
          {
            key: "delete",
            label: "Delete product",
            icon: <Trash2Icon className="size-3.5" />,
            destructive: true,
            onSelect: () => setPendingDeleteProduct(row),
          },
        ]}
      />
    )
  }

  function renderDesktopProductRow(row: VezaOneProduct) {
    const isSelected = visibleSelectedIds.includes(row.id)
    return (
      <TableRow
        key={row.id}
        data-state={isSelected ? "selected" : undefined}
        className="cursor-pointer"
        onClick={() => setEditingProductId(row.id)}
      >
        <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) => toggleOne(row.id, Boolean(checked))}
            aria-label={`Select ${row.manufacturer} ${row.name}`}
          />
        </TableCell>
        {visibleColumns.map((col) => (
          <TableCell
            key={col.key}
            className={`${col.align === "right" ? "text-right" : ""} ${col.className ?? ""}`}
          >
            {col.render(row)}
          </TableCell>
        ))}
        <TableCell
          className="w-20 text-right"
          onClick={(e) => e.stopPropagation()}
        >
          {renderProductRowActions(row)}
        </TableCell>
      </TableRow>
    )
  }

  function renderMobileProductRow(row: VezaOneProduct) {
    const isSelected = visibleSelectedIds.includes(row.id)
    return (
      <div
        key={row.id}
        data-state={isSelected ? "selected" : undefined}
        className="flex items-start gap-3 p-4 transition-colors data-[state=selected]:bg-[var(--surface-hover)] cursor-pointer hover:bg-[var(--surface-hover)]/55"
        onClick={() => setEditingProductId(row.id)}
      >
        <div
          className="pt-0.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) => toggleOne(row.id, Boolean(checked))}
            aria-label={`Select ${row.manufacturer} ${row.name}`}
          />
        </div>
        <div className="flex-1 min-w-0">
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
                <span>{row.subcategory || row.productType}</span>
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

            <div
              className="shrink-0 self-end sm:self-center"
              onClick={(e) => e.stopPropagation()}
            >
              {renderProductRowActions(row)}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Section Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "Product Catalog" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Product Catalog
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {ENABLE_API_FEATURE
              ? "Master product and SKU registry driven by shared specification templates across discovery, comparison, configurators, and API feeds."
              : "Master product and SKU registry driven by shared specification templates across discovery, comparison, and configurators."}
          </p>
        </div>
      </div>

      {/* Catalog Summary Strip */}
      <MetricStrip metrics={metrics} />

      {/* Active Template Filter Banner (when navigated from Taxonomy -> Specifications) */}
      {activeTemplateFilter && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-[#d6e4f7] bg-[#f4f8fe] px-3.5 py-2.5 text-xs text-[#1d3b66]">
          <span>
            Showing products using specification template{" "}
            <span className="font-semibold">{activeTemplateFilter.name}</span>.
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-[#1d3b66] hover:bg-[#e5f2fd]"
            onClick={() => setTemplateFilterId(null)}
          >
            <XIcon className="size-3.5" />
            Clear filter
          </Button>
        </div>
      )}

      {/* Stewardship Tabs + Inline Primary CTA & Configurable Table */}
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
          <TabDescription className="pt-1">
            {activeTab === "oem"
              ? "Products maintained directly by verified brand partners."
              : activeTab === "vezaone"
                ? "Unclaimed or house-curated listings maintained by VezaOne admins."
                : "Every product in the catalog across both OEM and VezaOne teams."}
          </TabDescription>
        </Tabs>

        {/* Unified Product Catalog Table Card */}
        <Card className="overflow-hidden py-0 gap-0">
          <ConfigurableTableToolbar
            level="advanced"
            fields={PRODUCT_FILTER_FIELDS}
            allRows={products}
            appliedRules={appliedRules}
            onApplyRules={handleApplyRules}
            onUpdatePinnedRule={handleUpdatePinnedRule}
            onRemoveRule={handleRemoveRule}
            onClearFilters={handleClearFilters}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search product, model, SKU, or OEM..."
            shownCount={filteredProducts.length}
            totalCount={tabRows.length}
            preferences={preferences}
            defaultPreferences={DEFAULT_PREFERENCES}
            columns={PRODUCT_COLUMNS}
            groupingOptions={PRODUCT_GROUPING_OPTIONS}
            onSavePreferences={persistPreferences}
            rightExtras={
              visibleSelectedIds.length > 0 ? (
                <CatalogBulkActionsDropdown
                  selectedCount={visibleSelectedIds.length}
                  onExport={handleBulkExport}
                  onImport={() => setBulkImportOpen(true)}
                  onDelete={() => setPendingBulkDeleteIds(visibleSelectedIds)}
                  onArchive={handleBulkArchive}
                />
              ) : undefined
            }
          />

          {/* Grouping Control Strip (only when row grouping is active) */}
          {activeGroupingOption && groupedRows && groupedRows.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-[var(--surface-tint)]/55 px-4 py-2 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span>
                  Grouped by{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {activeGroupingOption.label}
                  </span>
                </span>
                <TabCount count={groupedRows.length} />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (allGroupsCollapsed) {
                      setCollapsedGroups({})
                    } else {
                      setCollapsedGroups(
                        Object.fromEntries(
                          groupedRows.map((g) => [g.key, true])
                        )
                      )
                    }
                  }}
                  className="font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 cursor-pointer"
                >
                  {allGroupsCollapsed ? "Expand all" : "Collapse all"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    persistPreferences({ ...preferences, groupBy: "none" })
                  }
                  className="font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Clear grouping
                </button>
              </div>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
              <p className="font-heading text-base font-medium">
                No products match the selected filters
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md">
                Clear your active filter conditions or search query—or add a new product to the Product Catalog.
              </p>
              <div className="flex items-center gap-3 mt-5">
                {anyFilterActive && (
                  <Button variant="outline" onClick={handleClearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            </CardContent>
          ) : (
            <>
              {/* Responsive Stacked List (< lg) */}
              <div className="lg:hidden">
                <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--surface-tint)]/80 border-b border-[var(--border-subtle)]">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                    <Checkbox
                      checked={
                        allSelected
                          ? true
                          : someSelected
                            ? "indeterminate"
                            : false
                      }
                      onCheckedChange={(checked) =>
                        toggleAllVisible(Boolean(checked))
                      }
                      aria-label="Select all visible products"
                    />
                    <span className="inline-flex items-center gap-1.5">
                      <span>Select all</span>
                      <TabCount count={filteredProducts.length} />
                    </span>
                  </label>
                </div>

                {groupedRows ? (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {groupedRows.map((group) => {
                      const isCollapsed = Boolean(collapsedGroups[group.key])
                      return (
                        <div key={group.key}>
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [group.key]: !prev[group.key],
                              }))
                            }
                            aria-expanded={!isCollapsed}
                            className="flex w-full items-center justify-between gap-2 bg-[var(--surface-tint)]/65 px-4 py-2.5 text-left hover:bg-[var(--surface-hover)]/65 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 text-xs font-semibold text-foreground min-w-0">
                              {isCollapsed ? (
                                <ChevronRightIcon className="size-3.5 text-muted-foreground shrink-0" />
                              ) : (
                                <ChevronDownIcon className="size-3.5 text-muted-foreground shrink-0" />
                              )}
                              <span className="truncate">{group.label}</span>
                            </span>
                            <TabCount count={group.rows.length} />
                          </button>
                          {!isCollapsed && (
                            <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                              {group.rows.map(renderMobileProductRow)}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {filteredProducts.map(renderMobileProductRow)}
                  </div>
                )}
              </div>

              {/* Desktop Table (>= lg) with horizontal scroll safety when extra columns are enabled */}
              <div className="hidden lg:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={
                            allSelected
                              ? true
                              : someSelected
                                ? "indeterminate"
                                : false
                          }
                          onCheckedChange={(checked) =>
                            toggleAllVisible(Boolean(checked))
                          }
                          aria-label="Select all visible products"
                        />
                      </TableHead>
                      {visibleColumns.map((col) => (
                        <TableHead
                          key={col.key}
                          className={`${col.align === "right" ? "text-right" : ""} ${col.headerClassName ?? col.className ?? ""}`}
                        >
                          {col.header}
                        </TableHead>
                      ))}
                      <TableHead className="w-20 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groupedRows
                      ? groupedRows.map((group) => {
                          const isCollapsed = Boolean(collapsedGroups[group.key])
                          return (
                            <React.Fragment key={group.key}>
                              <TableRow className="bg-[var(--surface-tint)]/65 hover:bg-[var(--surface-hover)]/65">
                                <TableCell
                                  colSpan={totalColSpan}
                                  className="py-2 px-4"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCollapsedGroups((prev) => ({
                                        ...prev,
                                        [group.key]: !prev[group.key],
                                      }))
                                    }
                                    aria-expanded={!isCollapsed}
                                    className="flex w-full items-center gap-2 text-left text-xs font-semibold text-foreground cursor-pointer"
                                  >
                                    {isCollapsed ? (
                                      <ChevronRightIcon className="size-3.5 text-muted-foreground shrink-0" />
                                    ) : (
                                      <ChevronDownIcon className="size-3.5 text-muted-foreground shrink-0" />
                                    )}
                                    <span>{group.label}</span>
                                    <TabCount count={group.rows.length} />
                                  </button>
                                </TableCell>
                              </TableRow>
                              {!isCollapsed &&
                                group.rows.map(renderDesktopProductRow)}
                            </React.Fragment>
                          )
                        })
                      : filteredProducts.map(renderDesktopProductRow)}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Create New Product Dialog (cascading classification + auto-resolved template) */}
      <CreateProductDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        categories={categories}
        templates={templates}
        onCreate={handleCreateProduct}
      />

      <ImportProductsCsvDialog
        open={bulkImportOpen}
        onOpenChange={setBulkImportOpen}
        selectedProducts={products.filter(
          (p) =>
            visibleRowIdSet.has(p.id) && visibleSelectedIds.includes(p.id)
        )}
        existingProducts={products}
        onImport={handleBulkImport}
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
          // Extra guard: only ever delete IDs that are still visible
          const ids = pendingBulkDeleteIds.filter((id) =>
            visibleRowIdSet.has(id)
          )
          setProducts((prev) => prev.filter((p) => !ids.includes(p.id)))
          setSelectedIds([])
          toast.success(`Removed ${ids.length} product(s) from catalog`)
          onRecordAudit?.(
            "Deleted catalog products",
            `${ids.length} selected ${ids.length === 1 ? "product" : "products"}`
          )
          setPendingBulkDeleteIds(null)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteProduct !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteProduct(null)
        }}
        title={
          pendingDeleteProduct
            ? `Delete ${pendingDeleteProduct.name}?`
            : "Delete product?"
        }
        description={
          pendingDeleteProduct
            ? `This will remove ${pendingDeleteProduct.manufacturer} ${pendingDeleteProduct.name} (${pendingDeleteProduct.sku}) and its linked specifications from the catalog. This action cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete product"
        onConfirm={() => {
          if (!pendingDeleteProduct) return
          const target = pendingDeleteProduct
          setProducts((prev) => prev.filter((p) => p.id !== target.id))
          setSelectedIds((prev) => prev.filter((id) => id !== target.id))
          toast.success(`Removed "${target.name}" from catalog`)
          onRecordAudit?.(
            "Deleted catalog product",
            `${target.manufacturer} ${target.name} (${target.sku})`
          )
          setPendingDeleteProduct(null)
        }}
      />
    </div>
  )
}
