import * as React from "react"
import {
  ArchiveIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  ExternalLinkIcon,
  PencilIcon,
  PlusIcon,
  StarIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { AttributeLibraryView } from "@/src/vezaone/AttributeLibraryView"
import { CategoryDetailEditor } from "@/src/vezaone/CategoryDetailEditor"
import { IndustryDetailEditor } from "@/src/vezaone/IndustryDetailEditor"
import { SpecTemplateDetailEditor } from "@/src/vezaone/SpecTemplateDetailEditor"
import {
  getTemplateAssignments,
  getTemplateProductCount,
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  type ProductSpecHolder,
  type SpecAttributeDefinition,
  type SpecDefinitionStatus,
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
  FilterSelect,
  TableFilterToolbar,
} from "@/src/vezaone/TableFilterToolbar"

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

  // Expanded category accordion rows (default Head Protection & Fire Safety open)
  const [expandedCategoryIds, setExpandedCategoryIds] = React.useState<
    string[]
  >(["CAT-01"])

  // Tab 1: Categories filters
  const [catSearch, setCatSearch] = React.useState("")
  const [catStatusFilter, setCatStatusFilter] = React.useState<string>("all")
  const [catFeaturedOnly, setCatFeaturedOnly] = React.useState(false)

  // Tab 2: Industries filters
  const [indSearch, setIndSearch] = React.useState("")
  const [indStatusFilter, setIndStatusFilter] = React.useState<string>("all")

  // Tab 3: Specifications -> Templates filters
  const [tplSearch, setTplSearch] = React.useState("")
  const [tplCategoryFilter, setTplCategoryFilter] =
    React.useState<string>("all")
  const [tplSubcategoryFilter, setTplSubcategoryFilter] =
    React.useState<string>("all")
  const [tplStatusFilter, setTplStatusFilter] = React.useState<string>("all")

  // Create dialogs
  const [createCategoryOpen, setCreateCategoryOpen] = React.useState(false)
  const [createIndustryOpen, setCreateIndustryOpen] = React.useState(false)
  const [createTemplateOpen, setCreateTemplateOpen] = React.useState(false)
  const [createAttributeOpen, setCreateAttributeOpen] = React.useState(false)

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

  // Subcategory filter options scoped to selected category
  const tplSubcategoryOptions = React.useMemo(() => {
    const sourceCats =
      tplCategoryFilter === "all"
        ? categories
        : categories.filter((c) => c.id === tplCategoryFilter)
    return sourceCats.flatMap((c) =>
      c.subcategories.map((s) => ({
        value: s.id,
        label: tplCategoryFilter === "all" ? `${c.name} › ${s.name}` : s.name,
      }))
    )
  }, [categories, tplCategoryFilter])

  // Filtered lists
  const filteredCategories = React.useMemo(() => {
    const q = catSearch.trim().toLowerCase()
    return categories.filter((cat) => {
      if (catStatusFilter !== "all" && cat.status !== catStatusFilter)
        return false
      if (catFeaturedOnly && !cat.featured) return false
      if (!q) return true
      const matchParent =
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q)
      const matchChild = cat.subcategories.some((sub) =>
        sub.name.toLowerCase().includes(q)
      )
      return matchParent || matchChild
    })
  }, [categories, catSearch, catStatusFilter, catFeaturedOnly])

  const filteredIndustries = React.useMemo(() => {
    const q = indSearch.trim().toLowerCase()
    return industries.filter((ind) => {
      if (indStatusFilter !== "all" && ind.status !== indStatusFilter)
        return false
      if (!q) return true
      return (
        ind.name.toLowerCase().includes(q) ||
        ind.summary.toLowerCase().includes(q)
      )
    })
  }, [industries, indSearch, indStatusFilter])

  const filteredTemplates = React.useMemo(() => {
    const q = tplSearch.trim().toLowerCase()
    return templates.filter((tpl) => {
      if (
        tplStatusFilter !== "all" &&
        tpl.status !== (tplStatusFilter as SpecDefinitionStatus)
      ) {
        return false
      }
      const assignments = getTemplateAssignments(tpl.id, categories)
      if (tplCategoryFilter !== "all") {
        const matchesPrimary = tpl.categoryId === tplCategoryFilter
        const matchesAssigned = assignments.some(
          (a) => a.categoryId === tplCategoryFilter
        )
        if (!matchesPrimary && !matchesAssigned) return false
      }
      if (tplSubcategoryFilter !== "all") {
        if (!assignments.some((a) => a.subcategoryId === tplSubcategoryFilter)) {
          return false
        }
      }
      if (!q) return true
      const catName =
        categories.find((c) => c.id === tpl.categoryId)?.name ?? ""
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        assignments.some((a) => a.label.toLowerCase().includes(q)) ||
        tpl.suggestedStandardCodes.some((c) => c.toLowerCase().includes(q))
      )
    })
  }, [
    templates,
    categories,
    tplSearch,
    tplCategoryFilter,
    tplSubcategoryFilter,
    tplStatusFilter,
  ])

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

  const hasCategoryFilters =
    Boolean(catSearch.trim()) || catStatusFilter !== "all" || catFeaturedOnly
  const hasIndustryFilters =
    Boolean(indSearch.trim()) || indStatusFilter !== "all"
  const hasTemplateFilters =
    Boolean(tplSearch.trim()) ||
    tplCategoryFilter !== "all" ||
    tplSubcategoryFilter !== "all" ||
    tplStatusFilter !== "all"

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
          <p className="text-xs text-muted-foreground mt-0.5">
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
            <TableFilterToolbar
              search={catSearch}
              onSearchChange={setCatSearch}
              searchPlaceholder="Search by category or subcategory name..."
              shownCount={filteredCategories.length}
              totalCount={categories.length}
              hasActiveFilters={hasCategoryFilters}
              onReset={() => {
                setCatSearch("")
                setCatStatusFilter("all")
                setCatFeaturedOnly(false)
              }}
              filters={
                <>
                  <FilterSelect
                    label="Status"
                    value={catStatusFilter}
                    onValueChange={setCatStatusFilter}
                    options={[
                      { value: "Active", label: "Active" },
                      { value: "Draft", label: "Draft" },
                    ]}
                  />

                  <button
                    type="button"
                    onClick={() => setCatFeaturedOnly((prev) => !prev)}
                    aria-pressed={catFeaturedOnly}
                    className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-field)] border px-3 text-xs font-medium leading-normal whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      catFeaturedOnly
                        ? "border-blue-200 bg-blue-50/70 text-blue-700 hover:border-blue-300"
                        : "border-[var(--border-field)] bg-white text-[var(--text-primary)] hover:border-[#b5cde8]"
                    }`}
                  >
                    <StarIcon
                      className={`size-3.5 ${
                        catFeaturedOnly
                          ? "fill-current text-blue-600"
                          : "text-slate-400"
                      }`}
                    />
                    <span>Featured on homepage</span>
                  </button>
                </>
              }
            />
            {filteredCategories.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No categories match the current filter
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query, status filter, or homepage toggle—or add a new product category.
                </p>
                <div className="flex items-center gap-3 mt-5">
                  {hasCategoryFilters && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setCatSearch("")
                        setCatStatusFilter("all")
                        setCatFeaturedOnly(false)
                      }}
                    >
                      Reset filters
                    </Button>
                  )}
                  <Button onClick={() => setCreateCategoryOpen(true)}>
                    Add category
                  </Button>
                </div>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <div className="col-span-5 pl-10">Category</div>
                  <div className="col-span-2">Spec coverage</div>
                  <div className="col-span-2">Linked products</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredCategories.map((cat) => {
                    const q = catSearch.trim().toLowerCase()
                    const childMatchesSearch =
                      Boolean(q) &&
                      cat.subcategories.some((s) =>
                        s.name.toLowerCase().includes(q)
                      )
                    const isExpanded =
                      expandedCategoryIds.includes(cat.id) || childMatchesSearch
                    const assignedCount = cat.subcategories.filter((s) =>
                      Boolean(s.specTemplateId)
                    ).length

                    return (
                      <div key={cat.id}>
                        <div className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors">
                          <div className="flex items-start lg:items-center gap-3 lg:col-span-5 min-w-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-7 shrink-0 text-muted-foreground hover:text-foreground mt-0.5 lg:mt-0"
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

                          <div className="hidden lg:block lg:col-span-2 text-xs tabular-nums">
                            <span
                              className={
                                assignedCount === 0
                                  ? "text-amber-700"
                                  : assignedCount < cat.subcategories.length
                                    ? "text-foreground"
                                    : "text-emerald-700"
                              }
                            >
                              {assignedCount}/{cat.subcategories.length} templated
                            </span>
                          </div>

                          <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                            {cat.linkedProducts} products
                          </div>

                          <div className="hidden lg:block lg:col-span-1">
                            <StatusPill status={cat.status} />
                          </div>

                          <div className="lg:col-span-2 flex justify-end pl-10 lg:pl-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto whitespace-nowrap"
                              onClick={(e) => {
                                e.stopPropagation()
                                setFocusSubcategoryId(null)
                                setEditingCategoryId(cat.id)
                              }}
                            >
                              View details
                            </Button>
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
                                return (
                                  <div
                                    key={sub.id}
                                    className="flex flex-col gap-2 px-4 py-2.5 pl-12 sm:pl-16 sm:flex-row sm:items-center sm:justify-between"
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
                                        {sub.productTypes && sub.productTypes.length > 0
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
                  })}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* ================= TAB 2: INDUSTRIES ================= */}
        <TabsContent value="industries" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <TableFilterToolbar
              search={indSearch}
              onSearchChange={setIndSearch}
              searchPlaceholder="Search industries..."
              shownCount={filteredIndustries.length}
              totalCount={industries.length}
              hasActiveFilters={hasIndustryFilters}
              onReset={() => {
                setIndSearch("")
                setIndStatusFilter("all")
              }}
              filters={
                <FilterSelect
                  label="Status"
                  value={indStatusFilter}
                  onValueChange={setIndStatusFilter}
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Draft", label: "Draft" },
                  ]}
                />
              }
            />
            {filteredIndustries.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No industries match the current filter
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or status filter—or add a new industry profile.
                </p>
                <div className="flex items-center gap-3 mt-5">
                  {hasIndustryFilters && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIndSearch("")
                        setIndStatusFilter("all")
                      }}
                    >
                      Reset filters
                    </Button>
                  )}
                  <Button onClick={() => setCreateIndustryOpen(true)}>
                    Add industry
                  </Button>
                </div>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <div className="col-span-5">Industry</div>
                  <div className="col-span-2">Mapped categories</div>
                  <div className="col-span-2">Linked products</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredIndustries.map((ind) => (
                    <div
                      key={ind.id}
                      onClick={() => setEditingIndustryId(ind.id)}
                      className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex flex-col min-w-0 lg:col-span-5">
                        <span className="text-sm font-medium text-foreground">
                          {ind.name}
                        </span>
                        <span className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {ind.summary}
                        </span>
                      </div>
                      <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                        {ind.mappedCategoryIds.length} categories
                      </div>
                      <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                        {ind.linkedProducts} products
                      </div>
                      <div className="hidden lg:block lg:col-span-1">
                        <StatusPill status={ind.status} />
                      </div>
                      <div className="lg:col-span-2 flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto whitespace-nowrap"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingIndustryId(ind.id)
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
              <TableFilterToolbar
                search={tplSearch}
                onSearchChange={setTplSearch}
                searchPlaceholder="Search template, subcategory, or standard..."
                shownCount={filteredTemplates.length}
                totalCount={templates.length}
                hasActiveFilters={hasTemplateFilters}
                onReset={() => {
                  setTplSearch("")
                  setTplCategoryFilter("all")
                  setTplSubcategoryFilter("all")
                  setTplStatusFilter("all")
                }}
                filters={
                  <>
                    <FilterSelect
                      label="Category"
                      value={tplCategoryFilter}
                      onValueChange={(v) => {
                        setTplCategoryFilter(v)
                        setTplSubcategoryFilter("all")
                      }}
                      options={categories.map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))}
                    />
                    <FilterSelect
                      label="Subcategory"
                      value={tplSubcategoryFilter}
                      onValueChange={setTplSubcategoryFilter}
                      options={tplSubcategoryOptions}
                    />
                    <FilterSelect
                      label="Status"
                      value={tplStatusFilter}
                      onValueChange={setTplStatusFilter}
                      options={[
                        { value: "Active", label: "Active" },
                        { value: "Draft", label: "Draft" },
                        { value: "Archived", label: "Archived" },
                      ]}
                    />
                  </>
                }
              />

              {filteredTemplates.length === 0 ? (
                <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                  <p className="font-heading text-base font-medium">
                    No specification templates match the current filter
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-md">
                    Clear your search or filters, or create a new template to assign to a subcategory or product type.
                  </p>
                  <div className="flex items-center gap-3 mt-5">
                    {hasTemplateFilters && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setTplSearch("")
                          setTplCategoryFilter("all")
                          setTplSubcategoryFilter("all")
                          setTplStatusFilter("all")
                        }}
                      >
                        Reset filters
                      </Button>
                    )}
                    <Button onClick={() => setCreateTemplateOpen(true)}>
                      Add template
                    </Button>
                  </div>
                </CardContent>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b bg-[var(--surface-tint)]/80 text-xs font-semibold text-[var(--text-secondary)]">
                        <th className="px-4 py-2.5">Template Name</th>
                        <th className="px-3 py-2.5">Assigned Subcategories / Product Types</th>
                        <th className="w-20 px-3 py-2.5 text-right">Attributes</th>
                        <th className="w-20 px-3 py-2.5 text-right">Required</th>
                        <th className="w-20 px-3 py-2.5 text-right">Products</th>
                        <th className="w-24 px-3 py-2.5">Status</th>
                        <th className="w-28 px-3 py-2.5">Updated</th>
                        <th className="w-36 px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-white">
                      {filteredTemplates.map((tpl) => {
                        const assignments = getTemplateAssignments(
                          tpl.id,
                          categories
                        )
                        const visibleAssignments = assignments.slice(0, 2)
                        const hiddenCount =
                          assignments.length - visibleAssignments.length
                        const reqCount = tpl.attributes.filter(
                          (a) => a.required
                        ).length
                        const prodCount = getTemplateProductCount(
                          tpl.id,
                          templates,
                          categories,
                          products
                        )

                        return (
                          <tr
                            key={tpl.id}
                            onClick={() => setEditingTemplateId(tpl.id)}
                            className="hover:bg-muted/35 transition-colors cursor-pointer"
                          >
                            <td className="px-4 py-3 align-top">
                              <div className="flex flex-col min-w-0">
                                <span className="font-medium text-foreground">
                                  {tpl.name}
                                </span>
                                <span className="text-[11px] text-muted-foreground tabular-nums">
                                  {tpl.id}
                                </span>
                              </div>
                            </td>

                            <td className="px-3 py-3 align-top">
                              {assignments.length === 0 ? (
                                <span className="text-xs text-muted-foreground">
                                  Unassigned
                                </span>
                              ) : (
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
                              )}
                            </td>

                            <td className="px-3 py-3 align-top text-right text-xs tabular-nums text-foreground">
                              {tpl.attributes.length}
                            </td>
                            <td className="px-3 py-3 align-top text-right text-xs tabular-nums text-muted-foreground">
                              {reqCount}
                            </td>
                            <td className="px-3 py-3 align-top text-right text-xs tabular-nums">
                              {prodCount > 0 && onViewTemplateProducts ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onViewTemplateProducts(tpl.id)
                                  }}
                                  className="text-[var(--text-link)] font-medium hover:underline cursor-pointer"
                                  title="View associated products in Product Catalog"
                                >
                                  {prodCount}
                                </button>
                              ) : (
                                <span className="text-muted-foreground">
                                  {prodCount}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 align-top">
                              <StatusIndicator status={tpl.status} />
                            </td>
                            <td className="px-3 py-3 align-top text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                              {tpl.updatedAt}
                            </td>
                            <td className="px-4 py-3 align-top">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 text-muted-foreground hover:text-foreground"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setEditingTemplateId(tpl.id)
                                  }}
                                  aria-label={`Edit ${tpl.name}`}
                                  title="Edit template"
                                >
                                  <PencilIcon className="size-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 text-muted-foreground hover:text-foreground"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDuplicateTemplate(tpl)
                                  }}
                                  aria-label={`Duplicate ${tpl.name}`}
                                  title="Duplicate template"
                                >
                                  <CopyIcon className="size-3.5" />
                                </Button>
                                {tpl.status !== "Archived" && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 text-muted-foreground hover:text-foreground"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleArchiveTemplate(tpl.id)
                                    }}
                                    aria-label={`Archive ${tpl.name}`}
                                    title="Archive template"
                                  >
                                    <ArchiveIcon className="size-3.5" />
                                  </Button>
                                )}
                                {prodCount > 0 && onViewTemplateProducts && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 text-muted-foreground hover:text-foreground"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      onViewTemplateProducts(tpl.id)
                                    }}
                                    aria-label={`View products for ${tpl.name}`}
                                    title="View associated products"
                                  >
                                    <ExternalLinkIcon className="size-3.5" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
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
          status: "Active",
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
          status: "Active",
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
          categoryId: categories[0]?.id ?? "",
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
    </div>
  )
}
