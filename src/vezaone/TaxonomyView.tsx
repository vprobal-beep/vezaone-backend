import * as React from "react"
import {
  ArchiveIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import {
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  MetricStrip,
  RecordDialog,
  type FieldConfig,
  type MetricItem,
} from "@/src/wireframe"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import { AttributeLibraryView } from "@/src/vezaone/AttributeLibraryView"
import { CategoryDetailEditor } from "@/src/vezaone/CategoryDetailEditor"
import { ConfirmRemoveDialog } from "@/src/vezaone/ConfirmRemoveDialog"
import { IndustryDetailEditor } from "@/src/vezaone/IndustryDetailEditor"
import { SpecTemplateDetailEditor } from "@/src/vezaone/SpecTemplateDetailEditor"
import {
  getTemplateAssignments,
  getTemplateProductCount,
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  type ProductSpecHolder,
  type SpecAttributeDefinition,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"
import {
  INITIAL_TAXONOMY_CATEGORIES,
  INITIAL_TAXONOMY_INDUSTRIES,
  NEW_CATEGORY_FIELDS,
  NEW_INDUSTRY_FIELDS,
  slugifyTaxonomyName,
  type SubcategoryItem,
  type TaxonomyCategory,
  type TaxonomyIndustry,
  type TaxonomyStatus,
} from "@/src/vezaone/taxonomy-data"
import { CategoryIcon } from "@/src/vezaone/CategoryIcon"
import { SecondarySegmentedControl } from "@/src/vezaone/SecondarySegmentedControl"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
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

type TaxonomyTab = "categories" | "industries" | "specifications"
type SpecificationsSubView = "templates" | "attributes"

function StatusPill({ status }: { status: TaxonomyStatus }) {
  return <StatusIndicator status={status} />
}

interface TaxonomyViewProps {
  categories?: TaxonomyCategory[]
  setCategories?: React.Dispatch<React.SetStateAction<TaxonomyCategory[]>>
  industries?: TaxonomyIndustry[]
  setIndustries?: React.Dispatch<React.SetStateAction<TaxonomyIndustry[]>>
  templates?: SpecTemplate[]
  setTemplates?: React.Dispatch<React.SetStateAction<SpecTemplate[]>>
  attributes?: SpecAttributeDefinition[]
  setAttributes?: React.Dispatch<React.SetStateAction<SpecAttributeDefinition[]>>
  products?: ProductSpecHolder[]
  onViewTemplateProducts?: (templateId: string) => void
  onRecordAudit?: (action: string, target: string) => void
  initialTab?: TaxonomyTab | null
  initialTemplateId?: string | null
  onClearInitialNavigation?: () => void
  currentUserKey?: string
}

export function TaxonomyView({
  categories: controlledCategories,
  setCategories: controlledSetCategories,
  industries: controlledIndustries,
  setIndustries: controlledSetIndustries,
  templates: controlledTemplates,
  setTemplates: controlledSetTemplates,
  attributes: controlledAttributes,
  setAttributes: controlledSetAttributes,
  products = [],
  onViewTemplateProducts,
  onRecordAudit,
  initialTab,
  initialTemplateId,
  onClearInitialNavigation,
  currentUserKey = DEFAULT_TABLE_USER_KEY,
}: TaxonomyViewProps = {}) {
  const [activeTab, setActiveTab] = React.useState<TaxonomyTab>(
    initialTemplateId ? "specifications" : (initialTab ?? "categories")
  )
  const [specsSubView, setSpecsSubView] =
    React.useState<SpecificationsSubView>("templates")

  const [internalCategories, setInternalCategories] = React.useState<
    TaxonomyCategory[]
  >(INITIAL_TAXONOMY_CATEGORIES)
  const categories = controlledCategories ?? internalCategories
  const setCategories = controlledSetCategories ?? setInternalCategories

  const [internalIndustries, setInternalIndustries] = React.useState<
    TaxonomyIndustry[]
  >(INITIAL_TAXONOMY_INDUSTRIES)
  const industries = controlledIndustries ?? internalIndustries
  const setIndustries = controlledSetIndustries ?? setInternalIndustries

  const [internalTemplates, setInternalTemplates] = React.useState<
    SpecTemplate[]
  >(INITIAL_SPEC_TEMPLATES)
  const templates = controlledTemplates ?? internalTemplates
  const setTemplates = controlledSetTemplates ?? setInternalTemplates

  const [internalAttributes, setInternalAttributes] = React.useState<
    SpecAttributeDefinition[]
  >(INITIAL_SPEC_ATTRIBUTES)
  const attributes = controlledAttributes ?? internalAttributes
  const setAttributes = controlledSetAttributes ?? setInternalAttributes

  // Detail drill-down states
  const [editingCategoryId, setEditingCategoryId] = React.useState<
    string | null
  >(null)
  const [focusSubcategoryId, setFocusSubcategoryId] = React.useState<
    string | null
  >(null)
  const [editingIndustryId, setEditingIndustryId] = React.useState<
    string | null
  >(null)
  const [editingTemplateId, setEditingTemplateId] = React.useState<
    string | null
  >(initialTemplateId ?? null)

  React.useEffect(() => {
    if (initialTemplateId) {
      setActiveTab("specifications")
      setSpecsSubView("templates")
      setEditingCategoryId(null)
      setEditingIndustryId(null)
      setEditingTemplateId(initialTemplateId)
      onClearInitialNavigation?.()
    } else if (initialTab) {
      setActiveTab(initialTab)
      onClearInitialNavigation?.()
    }
  }, [initialTab, initialTemplateId, onClearInitialNavigation])

  // Expanded category accordion rows (all closed by default)
  const [expandedCategoryIds, setExpandedCategoryIds] = React.useState<
    string[]
  >([])

  // Create dialogs
  const [createCategoryOpen, setCreateCategoryOpen] = React.useState(false)
  const [createIndustryOpen, setCreateIndustryOpen] = React.useState(false)
  const [createTemplateOpen, setCreateTemplateOpen] = React.useState(false)
  const [createAttributeOpen, setCreateAttributeOpen] = React.useState(false)
  const [pendingDeleteCategory, setPendingDeleteCategory] =
    React.useState<TaxonomyCategory | null>(null)
  const [pendingDeleteIndustry, setPendingDeleteIndustry] =
    React.useState<TaxonomyIndustry | null>(null)

  const templateMap = React.useMemo(
    () => new Map(templates.map((t) => [t.id, t])),
    [templates]
  )

  // KPI calculations (live from state)
  const totalCategories = categories.length
  const activeCategoryCount = categories.filter(
    (c) => c.status === "Active"
  ).length
  const featuredCategoryCount = categories.filter((c) => c.featured).length
  const totalSubcategories = categories.reduce(
    (sum, cat) => sum + cat.subcategories.length,
    0
  )
  const activeIndustriesCount = industries.filter(
    (i) => i.status === "Active"
  ).length
  const totalTemplates = templates.length
  const activeTemplatesCount = templates.filter(
    (t) => t.status === "Active"
  ).length
  const activeAttributesCount = attributes.filter(
    (a) => a.status === "Active"
  ).length

  const metrics: MetricItem[] = [
    {
      id: "tax-categories",
      label: "Total categories",
      value: totalCategories,
      helper: `${activeCategoryCount} active · ${featuredCategoryCount} featured`,
    },
    {
      id: "tax-subcategories",
      label: "Total subcategories",
      value: totalSubcategories,
      helper: `Across ${totalCategories} parent categories`,
    },
    {
      id: "tax-industries",
      label: "Active industries",
      value: activeIndustriesCount,
      helper: `${industries.length} total industry profiles`,
    },
    {
      id: "tax-specifications",
      label: "Specification templates",
      value: totalTemplates,
      helper: `${activeTemplatesCount} active · ${activeAttributesCount} shared attributes`,
    },
  ]

  // ----- Tab 1: Categories (tree CSS grid) -----
  type CategoryRow = TaxonomyCategory & {
    subcategoryCount: number
    subcategoryNames: string[]
    assignedCount: number
    coveragePct: number
  }

  const categoryRows = React.useMemo<CategoryRow[]>(
    () =>
      categories.map((cat) => {
        const subCount = cat.subcategories.length
        const assignedCount = cat.subcategories.filter((s) =>
          Boolean(s.specTemplateId)
        ).length
        return {
          ...cat,
          subcategoryCount: subCount,
          subcategoryNames: cat.subcategories.map((s) => s.name),
          assignedCount,
          coveragePct:
            subCount > 0 ? Math.round((assignedCount / subCount) * 100) : 0,
        }
      }),
    [categories]
  )

  const categoryFilterFields = React.useMemo<FilterFieldConfig<CategoryRow>[]>(
    () => [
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
      {
        key: "featured",
        label: "Featured",
        type: "boolean",
        getValue: (r) => r.featured,
      },
      {
        key: "name",
        label: "Category name",
        type: "text",
        getValue: (r) => r.name,
      },
      {
        key: "slug",
        label: "Slug",
        type: "text",
        getValue: (r) => r.slug,
      },
      {
        key: "subcategoryNames",
        label: "Subcategory",
        type: "multiselect",
        getValue: (r) => r.subcategoryNames,
        getOptions: (rows) =>
          Array.from(new Set(rows.flatMap((r) => r.subcategoryNames)))
            .sort()
            .map((v) => ({ value: v, label: v })),
      },
      {
        key: "subcategoryCount",
        label: "Subcategories count",
        type: "number",
        getValue: (r) => r.subcategoryCount,
      },
      {
        key: "coveragePct",
        label: "Spec coverage (%)",
        type: "number",
        getValue: (r) => r.coveragePct,
      },
      {
        key: "linkedProducts",
        label: "Linked products",
        type: "number",
        getValue: (r) => r.linkedProducts,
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

  const categoryColumns = React.useMemo<TableColumnDef<CategoryRow>[]>(
    () => [
      {
        key: "category",
        label: "Category",
        header: "Category",
        locked: true,
        gridTemplate: "minmax(250px, 2.8fr)",
        render: (cat) => {
          const isExpanded = expandedCategoryIds.includes(cat.id)
          return (
            <div className="flex items-center gap-3 min-w-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleExpandCategory(cat.id)
                }}
                aria-expanded={isExpanded}
                aria-label={`${isExpanded ? "Collapse" : "Expand"} ${cat.name} subcategories`}
              >
                {isExpanded ? (
                  <ChevronDownIcon className="size-4" />
                ) : (
                  <ChevronRightIcon className="size-4" />
                )}
              </Button>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-[#d6e4f7] bg-[#f4f8fe]">
                <CategoryIcon iconKey={cat.iconKey} className="size-5" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleExpandCategory(cat.id)
                    }}
                    className="text-left text-sm font-medium text-foreground hover:underline cursor-pointer truncate"
                  >
                    {cat.name}
                  </button>
                  {cat.featured && (
                    <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[11px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                      Featured
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground truncate">
                  /{cat.slug} · {cat.subcategories.length} subcategories
                </span>
              </div>
            </div>
          )
        },
      },
      {
        key: "specCoverage",
        label: "Spec coverage",
        header: "Spec coverage",
        gridTemplate: "minmax(120px, 1.1fr)",
        render: (cat) => (
          <span
            className={cn(
              "text-xs tabular-nums",
              cat.assignedCount === 0
                ? "text-amber-700"
                : cat.assignedCount < cat.subcategories.length
                  ? "text-foreground"
                  : "text-emerald-700"
            )}
          >
            {cat.assignedCount}/{cat.subcategories.length} templated
          </span>
        ),
      },
      {
        key: "linkedProducts",
        label: "Linked products",
        header: "Linked products",
        gridTemplate: "minmax(115px, 1fr)",
        render: (cat) => (
          <span className="text-sm text-muted-foreground tabular-nums">
            {cat.linkedProducts} products
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(88px, 0.8fr)",
        render: (cat) => <StatusPill status={cat.status} />,
      },
      {
        key: "updatedAt",
        label: "Updated",
        header: "Updated",
        defaultVisible: false,
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (cat) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {cat.updatedAt}
          </span>
        ),
      },
    ],
    [expandedCategoryIds]
  )

  const categoryGroupingOptions = React.useMemo<
    TableGroupingOption<CategoryRow>[]
  >(
    () => [
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
      {
        key: "featured",
        label: "Featured",
        getGroupValue: (r) => (r.featured ? "Featured" : "Not featured"),
      },
    ],
    []
  )

  const categoryDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["status", "featured"],
      columnOrder: categoryColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        categoryColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [categoryColumns]
  )

  const categoryTable = useConfigurableTableState<CategoryRow>({
    tableId: "taxonomy-categories",
    currentUserKey,
    level: "simple",
    simpleFilterKeys: ["status"],
    rows: categoryRows,
    fields: categoryFilterFields,
    columns: categoryColumns,
    groupingOptions: categoryGroupingOptions,
    defaultPreferences: categoryDefaultPrefs,
    searchPredicate: (cat, q) =>
      cat.name.toLowerCase().includes(q) ||
      cat.slug.toLowerCase().includes(q) ||
      cat.subcategories.some((sub) => sub.name.toLowerCase().includes(q)),
  })

  // Auto-expand categories when a search query or subcategory filter rule matches a child.
  const activeSubcategoryFilterValues = React.useMemo(() => {
    const vals = new Set<string>()
    for (const r of categoryTable.appliedRules) {
      if (r.fieldKey !== "subcategoryNames") continue
      if (Array.isArray(r.value)) {
        r.value.forEach((v) => vals.add(v.toLowerCase()))
      } else if (typeof r.value === "string" && r.value.trim()) {
        vals.add(r.value.trim().toLowerCase())
      }
    }
    return vals
  }, [categoryTable.appliedRules])

  // ----- Tab 2: Industries -----
  type IndustryRow = TaxonomyIndustry & { mappedCategoryCount: number }

  const industryRows = React.useMemo<IndustryRow[]>(
    () =>
      industries.map((ind) => ({
        ...ind,
        mappedCategoryCount: ind.mappedCategoryIds.length,
      })),
    [industries]
  )

  const industryFilterFields = React.useMemo<FilterFieldConfig<IndustryRow>[]>(
    () => [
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
      {
        key: "name",
        label: "Industry name",
        type: "text",
        getValue: (r) => r.name,
      },
      {
        key: "summary",
        label: "Summary",
        type: "text",
        getValue: (r) => r.summary,
      },
      {
        key: "mappedCategoryCount",
        label: "Mapped categories",
        type: "number",
        getValue: (r) => r.mappedCategoryCount,
      },
      {
        key: "linkedProducts",
        label: "Linked products",
        type: "number",
        getValue: (r) => r.linkedProducts,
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

  const industryColumns = React.useMemo<TableColumnDef<IndustryRow>[]>(
    () => [
      {
        key: "industry",
        label: "Industry",
        header: "Industry",
        locked: true,
        gridTemplate: "minmax(250px, 2.8fr)",
        render: (ind) => (
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-foreground truncate">
              {ind.name}
            </span>
            <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {ind.summary}
            </span>
          </div>
        ),
      },
      {
        key: "mappedCategories",
        label: "Mapped categories",
        header: "Mapped categories",
        gridTemplate: "minmax(130px, 1.1fr)",
        render: (ind) => (
          <span className="text-sm text-muted-foreground tabular-nums">
            {ind.mappedCategoryCount} categories
          </span>
        ),
      },
      {
        key: "linkedProducts",
        label: "Linked products",
        header: "Linked products",
        gridTemplate: "minmax(120px, 1fr)",
        render: (ind) => (
          <span className="text-sm text-muted-foreground tabular-nums">
            {ind.linkedProducts} products
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(88px, 0.8fr)",
        render: (ind) => <StatusPill status={ind.status} />,
      },
      {
        key: "updatedAt",
        label: "Updated",
        header: "Updated",
        defaultVisible: false,
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (ind) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {ind.updatedAt}
          </span>
        ),
      },
    ],
    []
  )

  const industryGroupingOptions = React.useMemo<
    TableGroupingOption<IndustryRow>[]
  >(
    () => [
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
    ],
    []
  )

  const industryDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["status"],
      columnOrder: industryColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        industryColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [industryColumns]
  )

  const industryTable = useConfigurableTableState<IndustryRow>({
    tableId: "taxonomy-industries",
    currentUserKey,
    level: "simple",
    simpleFilterKeys: ["status"],
    rows: industryRows,
    fields: industryFilterFields,
    columns: industryColumns,
    groupingOptions: industryGroupingOptions,
    defaultPreferences: industryDefaultPrefs,
    searchPredicate: (ind, q) =>
      ind.name.toLowerCase().includes(q) ||
      ind.summary.toLowerCase().includes(q),
  })

  // ----- Tab 3: Specification Templates (HTML table) -----
  type TemplateRow = SpecTemplate & {
    primaryCategoryName: string
    assignmentCategoryIds: string[]
    assignmentSubcategoryIds: string[]
    assignmentLabels: string[]
    assignments: ReturnType<typeof getTemplateAssignments>
    attributeCount: number
    requiredCount: number
    productCount: number
  }

  const templateRows = React.useMemo<TemplateRow[]>(
    () =>
      templates.map((tpl) => {
        const assignments = getTemplateAssignments(tpl.id, categories)
        const catIds = Array.from(
          new Set([
            tpl.categoryId,
            ...assignments.map((a) => a.categoryId),
          ])
        )
        const primaryCat =
          categories.find((c) => c.id === tpl.categoryId)?.name ?? "Uncategorized"
        return {
          ...tpl,
          primaryCategoryName: primaryCat,
          assignmentCategoryIds: catIds,
          assignmentSubcategoryIds: Array.from(
            new Set(assignments.map((a) => a.subcategoryId))
          ),
          assignmentLabels: assignments.map((a) => a.label),
          assignments,
          attributeCount: tpl.attributes.length,
          requiredCount: tpl.attributes.filter((a) => a.required).length,
          productCount: getTemplateProductCount(
            tpl.id,
            templates,
            categories,
            products
          ),
        }
      }),
    [templates, categories, products]
  )

  const templateFilterFields = React.useMemo<FilterFieldConfig<TemplateRow>[]>(
    () => [
      {
        key: "category",
        label: "Category",
        type: "multiselect",
        getValue: (r) => r.assignmentCategoryIds,
        getOptions: () =>
          categories.map((c) => ({ value: c.id, label: c.name })),
        formatValue: (id) =>
          categories.find((c) => c.id === id)?.name ?? id,
      },
      {
        key: "subcategory",
        label: "Subcategory",
        type: "multiselect",
        getValue: (r) => r.assignmentSubcategoryIds,
        getOptions: () =>
          categories.flatMap((c) =>
            c.subcategories.map((s) => ({
              value: s.id,
              label: `${c.name} › ${s.name}`,
            }))
          ),
        formatValue: (id) => {
          for (const c of categories) {
            const sub = c.subcategories.find((s) => s.id === id)
            if (sub) return `${c.name} › ${sub.name}`
          }
          return id
        },
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (r) => r.status,
        getOptions: () => [
          { value: "Active", label: "Active" },
          { value: "Draft", label: "Draft" },
          { value: "Archived", label: "Archived" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "name",
        label: "Template name",
        type: "text",
        getValue: (r) => r.name,
      },
      {
        key: "id",
        label: "Template ID",
        type: "text",
        getValue: (r) => r.id,
      },
      {
        key: "standards",
        label: "Standards",
        type: "multiselect",
        getValue: (r) => r.suggestedStandardCodes,
        getOptions: (rows) =>
          Array.from(new Set(rows.flatMap((r) => r.suggestedStandardCodes)))
            .sort()
            .map((code) => ({ value: code, label: code })),
      },
      {
        key: "attributeCount",
        label: "Attributes",
        type: "number",
        getValue: (r) => r.attributeCount,
      },
      {
        key: "requiredCount",
        label: "Required attributes",
        type: "number",
        getValue: (r) => r.requiredCount,
      },
      {
        key: "productCount",
        label: "Products",
        type: "number",
        getValue: (r) => r.productCount,
      },
      {
        key: "updatedAt",
        label: "Updated",
        type: "date",
        getValue: (r) => r.updatedAt,
      },
    ],
    [categories]
  )

  const templateColumns = React.useMemo<TableColumnDef<TemplateRow>[]>(
    () => [
      {
        key: "name",
        label: "Template Name",
        header: "Template Name",
        locked: true,
        render: (tpl) => (
          <div className="flex flex-col min-w-0">
            <span className="font-medium text-foreground">{tpl.name}</span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {tpl.id}
            </span>
          </div>
        ),
      },
      {
        key: "assignments",
        label: "Assigned Subcategories / Product Types",
        header: "Assigned Subcategories / Product Types",
        render: (tpl) => {
          const visibleAssignments = tpl.assignments.slice(0, 2)
          const hiddenCount = tpl.assignments.length - visibleAssignments.length
          if (tpl.assignments.length === 0) {
            return (
              <span className="text-xs text-muted-foreground">Unassigned</span>
            )
          }
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {visibleAssignments.map((ref) => (
                <span
                  key={`${ref.kind}-${ref.subcategoryId}-${ref.productTypeId ?? "sub"}`}
                  className="inline-flex items-center rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] leading-none text-foreground whitespace-nowrap"
                >
                  {ref.label}
                </span>
              ))}
              {hiddenCount > 0 && (
                <span className="inline-flex items-center rounded border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[11px] font-medium leading-none text-[#0754ca] whitespace-nowrap">
                  +{hiddenCount} more
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: "attributes",
        label: "Attributes",
        header: "Attributes",
        align: "right",
        headerClassName: "w-20",
        render: (tpl) => (
          <span className="text-xs tabular-nums text-foreground">
            {tpl.attributeCount}
          </span>
        ),
      },
      {
        key: "required",
        label: "Required",
        header: "Required",
        align: "right",
        headerClassName: "w-20",
        render: (tpl) => (
          <span className="text-xs tabular-nums text-muted-foreground">
            {tpl.requiredCount}
          </span>
        ),
      },
      {
        key: "products",
        label: "Products",
        header: "Products",
        align: "right",
        headerClassName: "w-20",
        render: (tpl) =>
          tpl.productCount > 0 && onViewTemplateProducts ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onViewTemplateProducts(tpl.id)
              }}
              className="text-xs tabular-nums text-[var(--text-link)] font-medium hover:underline cursor-pointer"
              title="View associated products in Product Catalog"
            >
              {tpl.productCount}
            </button>
          ) : (
            <span className="text-xs tabular-nums text-muted-foreground">
              {tpl.productCount}
            </span>
          ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        headerClassName: "w-24",
        render: (tpl) => <StatusIndicator status={tpl.status} />,
      },
      {
        key: "updated",
        label: "Updated",
        header: "Updated",
        headerClassName: "w-28",
        render: (tpl) => (
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {tpl.updatedAt}
          </span>
        ),
      },
    ],
    [onViewTemplateProducts]
  )

  const templateGroupingOptions = React.useMemo<
    TableGroupingOption<TemplateRow>[]
  >(
    () => [
      { key: "status", label: "Status", getGroupValue: (r) => r.status },
      {
        key: "category",
        label: "Category",
        getGroupValue: (r) => r.primaryCategoryName,
      },
    ],
    []
  )

  const templateDefaultPrefs = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["category", "subcategory", "status"],
      columnOrder: templateColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        templateColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [templateColumns]
  )

  const templateTable = useConfigurableTableState<TemplateRow>({
    tableId: "taxonomy-spec-templates",
    currentUserKey,
    level: "advanced",
    rows: templateRows,
    fields: templateFilterFields,
    columns: templateColumns,
    groupingOptions: templateGroupingOptions,
    defaultPreferences: templateDefaultPrefs,
    searchPredicate: (tpl, q) =>
      tpl.name.toLowerCase().includes(q) ||
      tpl.id.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q) ||
      tpl.primaryCategoryName.toLowerCase().includes(q) ||
      tpl.assignmentLabels.some((lbl) => lbl.toLowerCase().includes(q)) ||
      tpl.suggestedStandardCodes.some((c) => c.toLowerCase().includes(q)),
  })

  const newTemplateFields: FieldConfig[] = React.useMemo(
    () => [
      {
        name: "name",
        label: "Template name",
        type: "text",
        placeholder: "e.g., Turnout Gear",
        required: true,
      },
      {
        name: "categoryId",
        label: "Primary category",
        type: "select",
        placeholder: "Select primary category...",
        required: true,
        options: categories.map((c) => ({ label: c.name, value: c.id })),
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        placeholder: "Describe which products use this template...",
      },
    ],
    [categories]
  )

  function toggleExpandCategory(id: string) {
    setExpandedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function handleSaveAttribute(attr: SpecAttributeDefinition, isNew: boolean) {
    setAttributes((prev) =>
      isNew
        ? [attr, ...prev]
        : prev.map((a) => (a.id === attr.id ? attr : a))
    )
    toast.success(
      isNew
        ? `Created attribute "${attr.name}"`
        : `Updated attribute "${attr.name}"`
    )
    onRecordAudit?.(
      isNew ? "Created specification attribute" : "Updated specification attribute",
      attr.name
    )
  }

  function handleArchiveAttribute(id: string) {
    const target = attributes.find((a) => a.id === id)
    if (!target) return
    setAttributes((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: "Archived", updatedAt: "Just now" } : a
      )
    )
    toast.success(`Archived attribute "${target.name}"`)
    onRecordAudit?.("Archived specification attribute", target.name)
  }

  function handleDeleteAttribute(id: string) {
    const target = attributes.find((a) => a.id === id)
    setAttributes((prev) => prev.filter((a) => a.id !== id))
    if (target) {
      toast.success(`Deleted attribute "${target.name}"`)
      onRecordAudit?.("Deleted specification attribute", target.name)
    }
  }

  function handleSaveTemplateWithAssignments(
    updated: SpecTemplate,
    nextAssignments: { subcategoryIds: string[]; productTypeIds: string[] }
  ) {
    setTemplates((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    )
    // Apply single-template-per-subcategory / product-type cleanly (prevents conflicts!)
    const subSet = new Set(nextAssignments.subcategoryIds)
    const ptSet = new Set(nextAssignments.productTypeIds)
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        subcategories: cat.subcategories.map((sub) => {
          let nextSubTplId = sub.specTemplateId
          if (subSet.has(sub.id)) {
            nextSubTplId = updated.id
          } else if (sub.specTemplateId === updated.id) {
            nextSubTplId = undefined
          }

          const nextProductTypes = sub.productTypes?.map((pt) => {
            if (ptSet.has(pt.id)) {
              return { ...pt, specTemplateId: updated.id }
            }
            if (pt.specTemplateId === updated.id) {
              return { ...pt, specTemplateId: undefined }
            }
            return pt
          })

          return {
            ...sub,
            specTemplateId: nextSubTplId,
            productTypes: nextProductTypes,
          }
        }),
      }))
    )
    setEditingTemplateId(null)
    toast.success(`Saved changes to ${updated.name}`)
    onRecordAudit?.("Updated specification template", updated.name)
  }

  function handleDuplicateTemplate(source: SpecTemplate) {
    const nextId = `TPL-${String(Date.now()).slice(-4)}`
    const copy: SpecTemplate = {
      ...source,
      id: nextId,
      name: `${source.name} (Copy)`,
      status: "Draft",
      attributes: source.attributes.map((a) => ({ ...a })),
      groups: source.groups.map((g) => ({ ...g })),
      updatedAt: "Just now",
    }
    setTemplates((prev) => [copy, ...prev])
    setEditingTemplateId(nextId)
    toast.success(`Duplicated "${source.name}" as draft`)
    onRecordAudit?.("Duplicated specification template", copy.name)
  }

  function handleArchiveTemplate(id: string) {
    const target = templates.find((t) => t.id === id)
    if (!target) return
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: "Archived", updatedAt: "Just now" } : t
      )
    )
    toast.success(`Archived template "${target.name}"`)
    onRecordAudit?.("Archived specification template", target.name)
  }

  function handleCreateTemplateForSubcategory(
    categoryId: string,
    sub: SubcategoryItem
  ) {
    const nextId = `TPL-${String(Date.now()).slice(-4)}`
    const created: SpecTemplate = {
      id: nextId,
      name: sub.name,
      description: `Specification template for ${sub.name}.`,
      categoryId,
      suggestedStandards: [],
      suggestedStandardCodes: [],
      groups: [],
      attributes: [],
      status: "Draft",
      updatedAt: "Just now",
    }
    setTemplates((prev) => [created, ...prev])
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === categoryId
          ? {
              ...cat,
              subcategories: cat.subcategories.map((s) =>
                s.id === sub.id ? { ...s, specTemplateId: nextId } : s
              ),
            }
          : cat
      )
    )
    setEditingCategoryId(null)
    setFocusSubcategoryId(null)
    setActiveTab("specifications")
    setSpecsSubView("templates")
    setEditingTemplateId(nextId)
    toast.success(`Created template "${sub.name}" and assigned to ${sub.name}`)
    onRecordAudit?.("Created specification template", created.name)
  }

  function handlePrimaryCta() {
    if (activeTab === "categories") setCreateCategoryOpen(true)
    else if (activeTab === "industries") setCreateIndustryOpen(true)
    else if (specsSubView === "attributes") setCreateAttributeOpen(true)
    else setCreateTemplateOpen(true)
  }

  const primaryCtaLabel =
    activeTab === "categories"
      ? "Add category"
      : activeTab === "industries"
        ? "Add industry"
        : specsSubView === "attributes"
          ? "Add attribute"
          : "Add template"

  // Resolve active drill-down records unconditionally before any early returns (Rules of Hooks)
  const editingCategory = React.useMemo(
    () => categories.find((c) => c.id === editingCategoryId) ?? null,
    [categories, editingCategoryId]
  )
  const editingIndustry = React.useMemo(
    () => industries.find((i) => i.id === editingIndustryId) ?? null,
    [industries, editingIndustryId]
  )
  const editingTemplate = React.useMemo(
    () => templates.find((t) => t.id === editingTemplateId) ?? null,
    [templates, editingTemplateId]
  )

  // Drill-down: Category Detail Editor
  if (editingCategory) {
    return (
      <CategoryDetailEditor
        category={editingCategory}
        templates={templates}
        focusSubcategoryId={focusSubcategoryId}
        onBack={() => {
          setEditingCategoryId(null)
          setFocusSubcategoryId(null)
        }}
        onSave={(updated) => {
          setCategories((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c))
          )
          setEditingCategoryId(null)
          setFocusSubcategoryId(null)
          toast.success(`Saved changes to ${updated.name}`)
        }}
        onDelete={(id) => {
          const target = categories.find((c) => c.id === id)
          setCategories((prev) => prev.filter((c) => c.id !== id))
          setEditingCategoryId(null)
          setFocusSubcategoryId(null)
          if (target) toast.success(`Removed category ${target.name}`)
        }}
        onOpenTemplate={(templateId) => {
          setEditingCategoryId(null)
          setFocusSubcategoryId(null)
          setActiveTab("specifications")
          setSpecsSubView("templates")
          setEditingTemplateId(templateId)
        }}
        onCreateTemplateForSubcategory={handleCreateTemplateForSubcategory}
      />
    )
  }

  // Drill-down: Industry Detail Editor
  if (editingIndustry) {
    return (
      <IndustryDetailEditor
        industry={editingIndustry}
        categories={categories}
        onBack={() => setEditingIndustryId(null)}
        onSave={(updated) => {
          setIndustries((prev) =>
            prev.map((i) => (i.id === updated.id ? updated : i))
          )
          setEditingIndustryId(null)
          toast.success(`Saved changes to ${updated.name}`)
        }}
        onDelete={(id) => {
          const target = industries.find((i) => i.id === id)
          setIndustries((prev) => prev.filter((i) => i.id !== id))
          setEditingIndustryId(null)
          if (target) toast.success(`Removed industry ${target.name}`)
        }}
      />
    )
  }

  // Drill-down: Specification Template Detail Editor
  if (editingTemplate) {
    return (
      <SpecTemplateDetailEditor
        template={editingTemplate}
        allTemplates={templates}
        categories={categories}
        attributes={attributes}
        products={products}
        onBack={() => setEditingTemplateId(null)}
        onSave={handleSaveTemplateWithAssignments}
        onDuplicate={handleDuplicateTemplate}
        onArchive={handleArchiveTemplate}
        onDelete={(id) => {
          const target = templates.find((t) => t.id === id)
          setTemplates((prev) => prev.filter((t) => t.id !== id))
          setEditingTemplateId(null)
          if (target) {
            toast.success(`Deleted template ${target.name}`)
            onRecordAudit?.("Deleted specification template", target.name)
          }
        }}
        onSaveAttribute={handleSaveAttribute}
        onArchiveAttribute={handleArchiveAttribute}
        onViewProducts={onViewTemplateProducts}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "Taxonomy" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Taxonomy
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage product categories, industries, specification templates, and the shared Attribute Library.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Primary Tab Navigation + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as TaxonomyTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
          <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
            <TabsTrigger value="categories" className="whitespace-nowrap shrink-0">
              <span>Categories</span>
              <TabCount count={totalCategories} />
            </TabsTrigger>
            <TabsTrigger value="industries" className="whitespace-nowrap shrink-0">
              <span>Industries</span>
              <TabCount count={industries.length} />
            </TabsTrigger>
            <TabsTrigger value="specifications" className="whitespace-nowrap shrink-0">
              <span>Specifications</span>
              <TabCount count={totalTemplates} />
            </TabsTrigger>
          </TabsList>

          <Button
            onClick={handlePrimaryCta}
            className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
          >
            <PlusIcon className="size-4" />
            {primaryCtaLabel}
          </Button>
        </div>

        <TabDescription className="pt-1">
          {activeTab === "industries"
            ? "Group products by work sector for targeted discovery and filtering."
            : activeTab === "specifications"
              ? "Define reusable attributes once and assign specification templates to subcategories or product types."
              : "Organize parent categories and subcategories; templates attach at the subcategory or product-type level."}
        </TabDescription>

        {/* ================= TAB 1: CATEGORIES ================= */}
        <TabsContent value="categories" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<CategoryRow>
              level={categoryTable.level}
              simpleFilterKeys={categoryTable.simpleFilterKeys}
              fields={categoryFilterFields}
              allRows={categoryRows}
              appliedRules={categoryTable.appliedRules}
              onApplyRules={categoryTable.handleApplyRules}
              onUpdatePinnedRule={categoryTable.handleUpdatePinnedRule}
              onRemoveRule={categoryTable.handleRemoveRule}
              onClearFilters={categoryTable.handleClearFilters}
              search={categoryTable.search}
              onSearchChange={categoryTable.setSearch}
              searchPlaceholder="Search by category or subcategory name..."
              shownCount={categoryTable.filteredRows.length}
              totalCount={categoryRows.length}
              entitySingular="category"
              entityPlural="categories"
              preferences={categoryTable.preferences}
              defaultPreferences={categoryDefaultPrefs}
              columns={categoryColumns}
              groupingOptions={[]}
              onSavePreferences={categoryTable.persistPreferences}
            />

            {categoryTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No categories match the current filter
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or filters—or add a new product category.
                </p>
                <div className="flex items-center gap-3 mt-5">
                  {categoryTable.isFiltered && (
                    <Button
                      variant="outline"
                      onClick={categoryTable.handleClearFilters}
                    >
                      Clear filters
                    </Button>
                  )}
                  <Button onClick={() => setCreateCategoryOpen(true)}>
                    Add category
                  </Button>
                </div>
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={categoryTable.buildGridStyle("80px")}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {categoryTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.key === "category" && "pl-10",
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
                  const renderCategoryTreeRow = (cat: CategoryRow) => {
                    const q = categoryTable.search.trim().toLowerCase()
                    const childMatchesSearch =
                      Boolean(q) &&
                      cat.subcategories.some((s) =>
                        s.name.toLowerCase().includes(q)
                      )
                    const childMatchesFilter =
                      activeSubcategoryFilterValues.size > 0 &&
                      cat.subcategories.some((s) =>
                        activeSubcategoryFilterValues.has(s.name.toLowerCase())
                      )
                    const isExpanded =
                      expandedCategoryIds.includes(cat.id) ||
                      childMatchesSearch ||
                      childMatchesFilter
                    const catGridStyle = categoryTable.buildGridStyle("80px")
                    const renderCategoryActions = () => (
                      <ActionOverflowMenu
                        triggerAriaLabel={`Actions for ${cat.name}`}
                        actions={[
                          {
                            key: "view",
                            label: "View details",
                            icon: <EyeIcon className="size-3.5" />,
                            onSelect: () => {
                              setFocusSubcategoryId(null)
                              setEditingCategoryId(cat.id)
                            },
                          },
                          {
                            key: "featured",
                            label: cat.featured
                              ? "Remove from featured"
                              : "Mark as featured",
                            icon: <StarIcon className="size-3.5" />,
                            onSelect: () => {
                              const nextFeatured = !cat.featured
                              setCategories((prev) =>
                                prev.map((c) =>
                                  c.id === cat.id
                                    ? {
                                        ...c,
                                        featured: nextFeatured,
                                        updatedAt: "Just now",
                                      }
                                    : c
                                )
                              )
                              toast.success(
                                nextFeatured
                                  ? `Marked "${cat.name}" as featured`
                                  : `Removed "${cat.name}" from featured`
                              )
                            },
                          },
                          {
                            key: "status",
                            label:
                              cat.status === "Active"
                                ? "Move to Draft"
                                : "Activate category",
                            icon:
                              cat.status === "Active" ? (
                                <ArchiveIcon className="size-3.5" />
                              ) : (
                                <CheckCircle2Icon className="size-3.5" />
                              ),
                            onSelect: () => {
                              const nextStatus: TaxonomyStatus =
                                cat.status === "Active" ? "Draft" : "Active"
                              setCategories((prev) =>
                                prev.map((c) =>
                                  c.id === cat.id
                                    ? {
                                        ...c,
                                        status: nextStatus,
                                        updatedAt: "Just now",
                                      }
                                    : c
                                )
                              )
                              toast.success(
                                `Updated "${cat.name}" status to ${nextStatus}`
                              )
                            },
                          },
                          {
                            key: "delete",
                            label: "Delete category",
                            icon: <Trash2Icon className="size-3.5" />,
                            destructive: true,
                            onSelect: () => setPendingDeleteCategory(cat),
                          },
                        ]}
                      />
                    )

                    return (
                      <div key={cat.id}>
                        {/* Mobile stacked card */}
                        <div className="flex flex-col gap-3 p-4 lg:hidden hover:bg-muted/35 transition-colors">
                          <div className="flex items-start gap-3 min-w-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7 shrink-0 text-muted-foreground hover:text-foreground mt-0.5"
                              onClick={() => toggleExpandCategory(cat.id)}
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? "Collapse" : "Expand"} ${cat.name} subcategories`}
                            >
                              {isExpanded ? (
                                <ChevronDownIcon className="size-4" />
                              ) : (
                                <ChevronRightIcon className="size-4" />
                              )}
                            </Button>

                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-[#d6e4f7] bg-[#f4f8fe]">
                              <CategoryIcon
                                iconKey={cat.iconKey}
                                className="size-5"
                              />
                            </div>

                            <div className="flex flex-col min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleExpandCategory(cat.id)}
                                  className="text-left text-sm font-medium text-foreground hover:underline cursor-pointer"
                                >
                                  {cat.name}
                                </button>
                                {cat.featured && (
                                  <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[11px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                                    Featured
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-muted-foreground truncate">
                                /{cat.slug} · {cat.subcategories.length} subcategories
                              </span>
                            </div>
                          </div>

                          <div className="flex justify-end pl-10">
                            {renderCategoryActions()}
                          </div>
                        </div>

                        {/* Desktop dynamic CSS grid */}
                        <div
                          style={catGridStyle}
                          className="hidden lg:grid items-center gap-3 px-4 py-3.5 hover:bg-muted/35 transition-colors"
                        >
                          {categoryTable.visibleColumns.map((col) => (
                            <div
                              key={col.key}
                              className={cn(
                                "min-w-0",
                                col.align === "right" && "text-right",
                                col.className
                              )}
                            >
                              {col.render(cat)}
                            </div>
                          ))}
                          <div className="flex justify-end">
                            {renderCategoryActions()}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t bg-muted/25 divide-y divide-border/70">
                            {cat.subcategories.length === 0 ? (
                              <div className="px-4 py-3 pl-14 text-xs text-muted-foreground">
                                No subcategories defined. Click &ldquo;View details&rdquo; to add subcategories.
                              </div>
                            ) : (
                              cat.subcategories.map((sub) => {
                                const subTpl = sub.specTemplateId
                                  ? templateMap.get(sub.specTemplateId) ?? null
                                  : null
                                const isChildMatch =
                                  (Boolean(q) &&
                                    sub.name.toLowerCase().includes(q)) ||
                                  activeSubcategoryFilterValues.has(
                                    sub.name.toLowerCase()
                                  )
                                return (
                                  <div
                                    key={sub.id}
                                    className={cn(
                                      "flex flex-col gap-2 px-4 py-2.5 pl-12 sm:pl-16 sm:flex-row sm:items-center sm:justify-between",
                                      isChildMatch && "bg-blue-50/45"
                                    )}
                                  >
                                    <div className="flex flex-col min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm text-foreground">
                                          {sub.name}
                                        </span>
                                        {subTpl ? (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveTab("specifications")
                                              setSpecsSubView("templates")
                                              setEditingTemplateId(subTpl.id)
                                            }}
                                            className="inline-flex items-center rounded border border-[#d6e4f7] bg-[#f4f8fe] px-1.5 py-0.5 text-[11px] font-medium leading-none text-[#0754ca] hover:bg-[#e5f2fd] cursor-pointer"
                                          >
                                            {subTpl.name}
                                          </button>
                                        ) : (
                                          <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] leading-none text-amber-800">
                                            No template assigned
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[11px] tabular-nums text-muted-foreground truncate">
                                        /{cat.slug}/{sub.slug}
                                        {sub.productTypes &&
                                        sub.productTypes.length > 0
                                          ? ` · ${sub.productTypes.length} product types`
                                          : ""}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                                      <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                                        {sub.productCount} products
                                      </span>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 px-2 text-xs leading-none text-muted-foreground hover:text-foreground whitespace-nowrap"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          setFocusSubcategoryId(sub.id)
                                          setEditingCategoryId(cat.id)
                                        }}
                                      >
                                        <PencilIcon className="size-3" />
                                        Manage
                                      </Button>
                                    </div>
                                  </div>
                                )
                              })
                            )}
                          </div>
                        )}
                      </div>
                    )
                  }

                  return (
                    <div className="divide-y divide-border">
                      {categoryTable.filteredRows.map(renderCategoryTreeRow)}
                    </div>
                  )
                })()}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* ================= TAB 2: INDUSTRIES ================= */}
        <TabsContent value="industries" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<IndustryRow>
              level={industryTable.level}
              simpleFilterKeys={industryTable.simpleFilterKeys}
              fields={industryFilterFields}
              allRows={industryRows}
              appliedRules={industryTable.appliedRules}
              onApplyRules={industryTable.handleApplyRules}
              onUpdatePinnedRule={industryTable.handleUpdatePinnedRule}
              onRemoveRule={industryTable.handleRemoveRule}
              onClearFilters={industryTable.handleClearFilters}
              search={industryTable.search}
              onSearchChange={industryTable.setSearch}
              searchPlaceholder="Search industries..."
              shownCount={industryTable.filteredRows.length}
              totalCount={industryRows.length}
              entitySingular="industry"
              entityPlural="industries"
              preferences={industryTable.preferences}
              defaultPreferences={industryDefaultPrefs}
              columns={industryColumns}
              groupingOptions={[]}
              onSavePreferences={industryTable.persistPreferences}
            />

            {industryTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No industries match the current filter
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or filters—or add a new industry profile.
                </p>
                <div className="flex items-center gap-3 mt-5">
                  {industryTable.isFiltered && (
                    <Button
                      variant="outline"
                      onClick={industryTable.handleClearFilters}
                    >
                      Clear filters
                    </Button>
                  )}
                  <Button onClick={() => setCreateIndustryOpen(true)}>
                    Add industry
                  </Button>
                </div>
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={industryTable.buildGridStyle("80px")}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {industryTable.visibleColumns.map((col) => (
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
                  const renderIndustryActions = (ind: IndustryRow) => (
                    <ActionOverflowMenu
                      triggerAriaLabel={`Actions for ${ind.name}`}
                      actions={[
                        {
                          key: "view",
                          label: "View details",
                          icon: <EyeIcon className="size-3.5" />,
                          onSelect: () => setEditingIndustryId(ind.id),
                        },
                        {
                          key: "status",
                          label:
                            ind.status === "Active"
                              ? "Move to Draft"
                              : "Activate industry",
                          icon:
                            ind.status === "Active" ? (
                              <ArchiveIcon className="size-3.5" />
                            ) : (
                              <CheckCircle2Icon className="size-3.5" />
                            ),
                          onSelect: () => {
                            const nextStatus: TaxonomyStatus =
                              ind.status === "Active" ? "Draft" : "Active"
                            setIndustries((prev) =>
                              prev.map((i) =>
                                i.id === ind.id
                                  ? {
                                      ...i,
                                      status: nextStatus,
                                      updatedAt: "Just now",
                                    }
                                  : i
                              )
                            )
                            toast.success(
                              `Updated "${ind.name}" status to ${nextStatus}`
                            )
                          },
                        },
                        {
                          key: "delete",
                          label: "Delete industry",
                          icon: <Trash2Icon className="size-3.5" />,
                          destructive: true,
                          onSelect: () => setPendingDeleteIndustry(ind),
                        },
                      ]}
                    />
                  )

                  const renderIndustryRow = (ind: IndustryRow) => (
                    <div
                      key={ind.id}
                      onClick={() => setEditingIndustryId(ind.id)}
                      className="hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col gap-3 p-4 lg:hidden">
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-foreground">
                            {ind.name}
                          </span>
                          <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {ind.summary}
                          </span>
                        </div>
                        <div
                          className="flex justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {renderIndustryActions(ind)}
                        </div>
                      </div>
                      <div
                        style={industryTable.buildGridStyle("80px")}
                        className="hidden lg:grid items-center gap-3 px-4 py-3.5"
                      >
                        {industryTable.visibleColumns.map((col) => (
                          <div
                            key={col.key}
                            className={cn(
                              "min-w-0",
                              col.align === "right" && "text-right",
                              col.className
                            )}
                          >
                            {col.render(ind)}
                          </div>
                        ))}
                        <div
                          className="flex justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {renderIndustryActions(ind)}
                        </div>
                      </div>
                    </div>
                  )

                  return (
                    <div className="divide-y divide-border">
                      {industryTable.filteredRows.map(renderIndustryRow)}
                    </div>
                  )
                })()}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* ================= TAB 3: SPECIFICATIONS ================= */}
        <TabsContent value="specifications" className="mt-2 flex flex-col gap-4">
          <SecondarySegmentedControl<SpecificationsSubView>
            ariaLabel="Specifications views"
            value={specsSubView}
            onValueChange={setSpecsSubView}
            options={[
              {
                value: "templates",
                label: "Specification Templates",
                count: templates.length,
              },
              {
                value: "attributes",
                label: "Attribute Library",
                count: attributes.length,
              },
            ]}
          />

          {specsSubView === "templates" ? (
            <Card className="overflow-hidden py-0 gap-0">
              <ConfigurableTableToolbar<TemplateRow>
                level={templateTable.level}
                fields={templateFilterFields}
                allRows={templateRows}
                appliedRules={templateTable.appliedRules}
                onApplyRules={templateTable.handleApplyRules}
                onUpdatePinnedRule={templateTable.handleUpdatePinnedRule}
                onRemoveRule={templateTable.handleRemoveRule}
                onClearFilters={templateTable.handleClearFilters}
                search={templateTable.search}
                onSearchChange={templateTable.setSearch}
                searchPlaceholder="Search template, subcategory, or standard..."
                shownCount={templateTable.filteredRows.length}
                totalCount={templateRows.length}
                entitySingular="template"
                entityPlural="templates"
                preferences={templateTable.preferences}
                defaultPreferences={templateDefaultPrefs}
                columns={templateColumns}
                groupingOptions={templateGroupingOptions}
                onSavePreferences={templateTable.persistPreferences}
              />

              {templateTable.activeGroupingOption &&
                templateTable.groupedRows &&
                templateTable.groupedRows.length > 0 && (
                  <ConfigurableGroupStrip
                    groupLabel={templateTable.activeGroupingOption.label}
                    groupCount={templateTable.groupedRows.length}
                    allCollapsed={templateTable.allGroupsCollapsed}
                    onToggleAll={templateTable.toggleAllGroupsCollapsed}
                    onClearGrouping={() =>
                      templateTable.persistPreferences({
                        ...templateTable.preferences,
                        groupBy: "none",
                      })
                    }
                  />
                )}

              {templateTable.filteredRows.length === 0 ? (
                <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                  <p className="font-heading text-base font-medium">
                    No specification templates match the current filter
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-md">
                    Clear your search or filters, or create a new template to assign to a subcategory or product type.
                  </p>
                  <div className="flex items-center gap-3 mt-5">
                    {templateTable.isFiltered && (
                      <Button
                        variant="outline"
                        onClick={templateTable.handleClearFilters}
                      >
                        Clear filters
                      </Button>
                    )}
                    <Button onClick={() => setCreateTemplateOpen(true)}>
                      Add template
                    </Button>
                  </div>
                </CardContent>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b bg-[var(--surface-tint)]/80 text-xs font-semibold text-[var(--text-secondary)]">
                        {templateTable.visibleColumns.map((col, idx) => (
                          <th
                            key={col.key}
                            className={cn(
                              idx === 0 ? "px-4 py-2.5" : "px-3 py-2.5",
                              col.align === "right" && "text-right",
                              col.headerClassName
                            )}
                          >
                            {col.header}
                          </th>
                        ))}
                        <th className="w-24 px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-white">
                      {(() => {
                        const renderTemplateTr = (tpl: TemplateRow) => (
                          <tr
                            key={tpl.id}
                            onClick={() => setEditingTemplateId(tpl.id)}
                            className="hover:bg-muted/35 transition-colors cursor-pointer"
                          >
                            {templateTable.visibleColumns.map((col, idx) => (
                              <td
                                key={col.key}
                                className={cn(
                                  idx === 0 ? "px-4 py-3" : "px-3 py-3",
                                  "align-top",
                                  col.align === "right" && "text-right",
                                  col.className
                                )}
                              >
                                {col.render(tpl)}
                              </td>
                            ))}
                            <td className="px-4 py-3 align-top">
                              <ActionOverflowMenu
                                buttonSize="size-7"
                                triggerAriaLabel={`Actions for ${tpl.name}`}
                                actions={[
                                  {
                                    key: "edit",
                                    label: "Edit template",
                                    icon: <PencilIcon className="size-3.5" />,
                                    onSelect: () => setEditingTemplateId(tpl.id),
                                  },
                                  {
                                    key: "duplicate",
                                    label: "Duplicate template",
                                    icon: <CopyIcon className="size-3.5" />,
                                    onSelect: () => handleDuplicateTemplate(tpl),
                                  },
                                  tpl.status !== "Archived" && {
                                    key: "archive",
                                    label: "Archive template",
                                    icon: <ArchiveIcon className="size-3.5" />,
                                    onSelect: () => handleArchiveTemplate(tpl.id),
                                  },
                                  tpl.productCount > 0 &&
                                    onViewTemplateProducts && {
                                      key: "view-products",
                                      label: "View associated products",
                                      icon: (
                                        <ExternalLinkIcon className="size-3.5" />
                                      ),
                                      onSelect: () =>
                                        onViewTemplateProducts(tpl.id),
                                    },
                                ]}
                              />
                            </td>
                          </tr>
                        )

                        if (templateTable.groupedRows) {
                          return templateTable.groupedRows.map((group) => {
                            const collapsed = Boolean(
                              templateTable.collapsedGroups[group.key]
                            )
                            return (
                              <React.Fragment key={group.key}>
                                <tr>
                                  <td
                                    colSpan={
                                      templateTable.visibleColumns.length + 1
                                    }
                                    className="p-0"
                                  >
                                    <ConfigurableGroupHeader
                                      label={group.label}
                                      count={group.rows.length}
                                      collapsed={collapsed}
                                      onToggle={() =>
                                        templateTable.toggleGroupCollapsed(
                                          group.key
                                        )
                                      }
                                    />
                                  </td>
                                </tr>
                                {!collapsed &&
                                  group.rows.map(renderTemplateTr)}
                              </React.Fragment>
                            )
                          })
                        }

                        return templateTable.filteredRows.map(renderTemplateTr)
                      })()}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : (
            <AttributeLibraryView
              attributes={attributes}
              templates={templates}
              products={products}
              onSaveAttribute={handleSaveAttribute}
              onArchiveAttribute={handleArchiveAttribute}
              onDeleteAttribute={handleDeleteAttribute}
              createOpen={createAttributeOpen}
              onCreateOpenChange={setCreateAttributeOpen}
              currentUserKey={currentUserKey}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Create Category Dialog */}
      <RecordDialog<TaxonomyCategory>
        open={createCategoryOpen}
        onOpenChange={setCreateCategoryOpen}
        title="Add category"
        description="Create a top-level category, then configure subcategories and assign specification templates."
        fields={NEW_CATEGORY_FIELDS}
        initialValues={{
          id: "",
          name: "",
          slug: "",
          iconKey: "package",
          description: "",
          status: "" as TaxonomyStatus,
          featured: false,
          linkedProducts: 0,
          subcategories: [],
          updatedAt: "Just now",
        }}
        submitLabel="Add category"
        onSubmit={(values) => {
          const nextId = `CAT-${String(categories.length + 1).padStart(2, "0")}`
          const created: TaxonomyCategory = {
            ...values,
            id: nextId,
            slug: slugifyTaxonomyName(values.name),
            iconKey: "package",
            linkedProducts: 0,
            subcategories: [],
            updatedAt: "Just now",
          }
          setCategories((prev) => [created, ...prev])
          setEditingCategoryId(nextId)
          toast.success(`Added category "${created.name}"`)
        }}
      />

      {/* Create Industry Dialog */}
      <RecordDialog<TaxonomyIndustry>
        open={createIndustryOpen}
        onOpenChange={setCreateIndustryOpen}
        title="Add industry"
        description="Register a workplace industry classification and map its relevant product categories."
        fields={NEW_INDUSTRY_FIELDS}
        initialValues={{
          id: "",
          name: "",
          slug: "",
          summary: "",
          bannerFileName: "",
          status: "" as TaxonomyStatus,
          mappedCategoryIds: [],
          linkedProducts: 0,
          updatedAt: "Just now",
        }}
        submitLabel="Add industry"
        onSubmit={(values) => {
          const nextId = `IND-${String(industries.length + 1).padStart(2, "0")}`
          const created: TaxonomyIndustry = {
            ...values,
            id: nextId,
            slug: slugifyTaxonomyName(values.name),
            bannerFileName: "",
            mappedCategoryIds: [],
            linkedProducts: 0,
            updatedAt: "Just now",
          }
          setIndustries((prev) => [created, ...prev])
          setEditingIndustryId(nextId)
          toast.success(`Added industry "${created.name}"`)
        }}
      />

      {/* Create Specification Template Dialog */}
      <RecordDialog<{
        name: string
        categoryId: string
        description: string
      }>
        open={createTemplateOpen}
        onOpenChange={setCreateTemplateOpen}
        title="Add specification template"
        description="Create a template, attach shared attributes from the Attribute Library, and assign it to subcategories or product types."
        fields={newTemplateFields}
        initialValues={{
          name: "",
          categoryId: "",
          description: "",
        }}
        submitLabel="Create template"
        onSubmit={(values) => {
          const nextId = `TPL-${String(Date.now()).slice(-4)}`
          const created: SpecTemplate = {
            id: nextId,
            name: values.name.trim(),
            description: (values.description ?? "").trim(),
            categoryId: values.categoryId,
            suggestedStandards: [],
            suggestedStandardCodes: [],
            groups: [],
            attributes: [],
            status: "Draft",
            updatedAt: "Just now",
          }
          setTemplates((prev) => [created, ...prev])
          setEditingTemplateId(nextId)
          toast.success(`Created specification template "${created.name}"`)
          onRecordAudit?.("Created specification template", created.name)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteCategory !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteCategory(null)
        }}
        title={
          pendingDeleteCategory
            ? `Delete ${pendingDeleteCategory.name}?`
            : "Delete category?"
        }
        description={
          pendingDeleteCategory
            ? `This will remove ${pendingDeleteCategory.name} and its ${pendingDeleteCategory.subcategories.length} subcategories from the taxonomy hierarchy.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete category"
        onConfirm={() => {
          if (!pendingDeleteCategory) return
          const target = pendingDeleteCategory
          setCategories((prev) => prev.filter((c) => c.id !== target.id))
          toast.success(`Removed category "${target.name}"`)
          onRecordAudit?.("Deleted taxonomy category", target.name)
          setPendingDeleteCategory(null)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteIndustry !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteIndustry(null)
        }}
        title={
          pendingDeleteIndustry
            ? `Delete ${pendingDeleteIndustry.name}?`
            : "Delete industry?"
        }
        description={
          pendingDeleteIndustry
            ? `This will remove ${pendingDeleteIndustry.name} from industry discovery and mappings.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete industry"
        onConfirm={() => {
          if (!pendingDeleteIndustry) return
          const target = pendingDeleteIndustry
          setIndustries((prev) => prev.filter((i) => i.id !== target.id))
          toast.success(`Removed industry "${target.name}"`)
          onRecordAudit?.("Deleted taxonomy industry", target.name)
          setPendingDeleteIndustry(null)
        }}
      />
    </div>
  )
}
