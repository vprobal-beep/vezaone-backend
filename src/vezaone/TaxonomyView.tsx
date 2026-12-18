import * as React from "react"
import {
  ActivityIcon,
  AnchorIcon,
  Building2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  CrossIcon,
  DropletsIcon,
  EarIcon,
  EyeIcon,
  FlameIcon,
  FootprintsIcon,
  HandIcon,
  HardHatIcon,
  LayersIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  ShirtIcon,
  SirenIcon,
  SlidersHorizontalIcon,
  StarIcon,
  WindIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  MetricStrip,
  RecordDialog,
  type FieldConfig,
  type MetricItem,
} from "@/src/wireframe"
import { CategoryDetailEditor } from "@/src/vezaone/CategoryDetailEditor"
import { IndustryDetailEditor } from "@/src/vezaone/IndustryDetailEditor"
import { SpecTemplateDetailEditor } from "@/src/vezaone/SpecTemplateDetailEditor"
import {
  CERTIFICATION_STANDARDS,
  INITIAL_SPEC_TEMPLATES,
  INITIAL_TAXONOMY_CATEGORIES,
  INITIAL_TAXONOMY_INDUSTRIES,
  NEW_CATEGORY_FIELDS,
  NEW_INDUSTRY_FIELDS,
  slugifyTaxonomyName,
  type CategoryIconKey,
  type CertificationStandard,
  type SpecTemplate,
  type TaxonomyCategory,
  type TaxonomyIndustry,
  type TaxonomyStatus,
} from "@/src/vezaone/taxonomy-data"

type TaxonomyTab = "categories" | "industries" | "templates"

const CATEGORY_ICONS: Record<
  CategoryIconKey,
  React.ComponentType<{ className?: string }>
> = {
  "hard-hat": HardHatIcon,
  eye: EyeIcon,
  wind: WindIcon,
  hand: HandIcon,
  anchor: AnchorIcon,
  ear: EarIcon,
  footprints: FootprintsIcon,
  shirt: ShirtIcon,
  flame: FlameIcon,
  siren: SirenIcon,
  layers: LayersIcon,
  wrench: WrenchIcon,
  shield: ShieldIcon,
  building: Building2Icon,
  cross: CrossIcon,
  droplets: DropletsIcon,
  activity: ActivityIcon,
  package: PackageIcon,
}

function StatusPill({ status }: { status: TaxonomyStatus }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium leading-none text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400 whitespace-nowrap">
        Active
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap">
      Draft
    </span>
  )
}

interface TaxonomyViewProps {
  industries?: TaxonomyIndustry[]
  setIndustries?: React.Dispatch<React.SetStateAction<TaxonomyIndustry[]>>
}

export function TaxonomyView({
  industries: controlledIndustries,
  setIndustries: controlledSetIndustries,
}: TaxonomyViewProps = {}) {
  const [activeTab, setActiveTab] = React.useState<TaxonomyTab>("categories")

  const [categories, setCategories] = React.useState<TaxonomyCategory[]>(
    INITIAL_TAXONOMY_CATEGORIES
  )
  const [internalIndustries, setInternalIndustries] = React.useState<
    TaxonomyIndustry[]
  >(INITIAL_TAXONOMY_INDUSTRIES)
  const industries = controlledIndustries ?? internalIndustries
  const setIndustries = controlledSetIndustries ?? setInternalIndustries

  const [templates, setTemplates] = React.useState<SpecTemplate[]>(
    INITIAL_SPEC_TEMPLATES
  )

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
  >(null)

  // Expanded category accordion rows (default first category open)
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

  // Tab 3: Spec Templates filters
  const [tplSearch, setTplSearch] = React.useState("")
  const [tplStandardFilter, setTplStandardFilter] =
    React.useState<string>("all")

  // Create dialogs
  const [createCategoryOpen, setCreateCategoryOpen] = React.useState(false)
  const [createIndustryOpen, setCreateIndustryOpen] = React.useState(false)
  const [createTemplateOpen, setCreateTemplateOpen] = React.useState(false)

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
  const totalSpecFields = templates.reduce(
    (sum, tpl) => sum + tpl.fields.length,
    0
  )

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
      id: "tax-templates",
      label: "Spec templates",
      value: totalTemplates,
      helper: `${totalSpecFields} standardized spec fields`,
    },
  ]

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
        tplStandardFilter !== "all" &&
        !tpl.standards.includes(tplStandardFilter as CertificationStandard)
      ) {
        return false
      }
      if (!q) return true
      const catName =
        categories.find((c) => c.id === tpl.categoryId)?.name ?? ""
      return (
        tpl.name.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        tpl.standardCodes.some((code) => code.toLowerCase().includes(q)) ||
        tpl.standards.some((std) => std.toLowerCase().includes(q))
      )
    })
  }, [templates, categories, tplSearch, tplStandardFilter])

  const newTemplateFields: FieldConfig[] = React.useMemo(
    () => [
      {
        name: "name",
        label: "Template name",
        type: "text",
        placeholder: "e.g., Thermal Protection Standard",
        required: true,
      },
      {
        name: "categoryId",
        label: "Assigned category",
        type: "select",
        options: categories.map((c) => ({ label: c.name, value: c.id })),
      },
      {
        name: "standardCode",
        label: "Primary certification code",
        type: "text",
        placeholder: "e.g., ANSI Z89.1, EN 397",
      },
    ],
    [categories]
  )

  function toggleExpandCategory(id: string) {
    setExpandedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function handlePrimaryCta() {
    if (activeTab === "categories") setCreateCategoryOpen(true)
    else if (activeTab === "industries") setCreateIndustryOpen(true)
    else setCreateTemplateOpen(true)
  }

  const primaryCtaLabel =
    activeTab === "categories"
      ? "Add category"
      : activeTab === "industries"
        ? "Add industry"
        : "Add spec template"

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
          setActiveTab("templates")
          setEditingTemplateId(templateId)
        }}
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

  // Drill-down: Spec Template Detail Editor
  if (editingTemplate) {
    return (
      <SpecTemplateDetailEditor
        template={editingTemplate}
        categories={categories}
        onBack={() => setEditingTemplateId(null)}
        onSave={(updated) => {
          setTemplates((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t))
          )
          setEditingTemplateId(null)
          toast.success(`Saved changes to ${updated.name}`)
        }}
        onDelete={(id) => {
          const target = templates.find((t) => t.id === id)
          setTemplates((prev) => prev.filter((t) => t.id !== id))
          setEditingTemplateId(null)
          if (target) toast.success(`Removed spec template ${target.name}`)
        }}
      />
    )
  }

  const hasCategoryFilters =
    Boolean(catSearch.trim()) || catStatusFilter !== "all" || catFeaturedOnly
  const hasIndustryFilters =
    Boolean(indSearch.trim()) || indStatusFilter !== "all"
  const hasTemplateFilters =
    Boolean(tplSearch.trim()) || tplStandardFilter !== "all"

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          Taxonomy
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage PPE product categories, industry classifications, and standardized specification templates.
        </p>
      </div>

      {/* 2. KPI Strip (4 compact cards) */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tab Navigation + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as TaxonomyTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="categories" className="whitespace-nowrap shrink-0">
              Categories ({totalCategories})
            </TabsTrigger>
            <TabsTrigger value="industries" className="whitespace-nowrap shrink-0">
              Industries ({industries.length})
            </TabsTrigger>
            <TabsTrigger value="templates" className="whitespace-nowrap shrink-0">
              Spec templates ({totalTemplates})
            </TabsTrigger>
          </TabsList>

          <Button
            onClick={handlePrimaryCta}
            className="self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <PlusIcon className="size-4" />
            {primaryCtaLabel}
          </Button>
        </div>

        {/* ================= TAB 1: CATEGORIES ================= */}
        <TabsContent value="categories" className="mt-4 flex flex-col gap-3">
          {/* Filter / Search Bar */}
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder="Search by category or subcategory name..."
                className="pl-9"
                aria-label="Search by category or subcategory name"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={catStatusFilter}
                onValueChange={setCatStatusFilter}
              >
                <SelectTrigger className="w-full sm:w-40">
                  <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant={catFeaturedOnly ? "default" : "outline"}
                size="sm"
                onClick={() => setCatFeaturedOnly((prev) => !prev)}
                aria-pressed={catFeaturedOnly}
                className="h-9 whitespace-nowrap shrink-0"
              >
                <StarIcon
                  className={`size-3.5 ${
                    catFeaturedOnly ? "fill-current" : ""
                  }`}
                />
                Featured on homepage
              </Button>

              {hasCategoryFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCatSearch("")
                    setCatStatusFilter("all")
                    setCatFeaturedOnly(false)
                  }}
                  className="whitespace-nowrap shrink-0"
                >
                  <XIcon className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Expandable Parent-Child List */}
          <Card className="shadow-none overflow-hidden">
            {filteredCategories.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No categories match the current filter
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  Clear your search query, status filter, or homepage toggle—or add a new PPE category.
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
                {/* Desktop Column Header */}
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-5 pl-8">Category</div>
                  <div className="col-span-2">Subcategories</div>
                  <div className="col-span-2">Linked products</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredCategories.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat.iconKey] ?? PackageIcon
                    const q = catSearch.trim().toLowerCase()
                    const childMatchesSearch =
                      Boolean(q) &&
                      cat.subcategories.some((s) =>
                        s.name.toLowerCase().includes(q)
                      )
                    const isExpanded =
                      expandedCategoryIds.includes(cat.id) || childMatchesSearch

                    return (
                      <div key={cat.id}>
                        {/* Parent Row */}
                        <div className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors">
                          {/* Expand + Icon + Title */}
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

                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                              <Icon className="size-4" />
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
                                  <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap">
                                    Featured
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-muted-foreground truncate">
                                /{cat.slug}
                              </span>
                              {/* Mobile stacked metadata */}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-1.5 lg:hidden tabular-nums">
                                <span>
                                  {cat.subcategories.length} subcategories
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{cat.linkedProducts} products</span>
                                <span aria-hidden="true">·</span>
                                <StatusPill status={cat.status} />
                              </div>
                            </div>
                          </div>

                          {/* Desktop metadata columns */}
                          <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                            {cat.subcategories.length} subcategories
                          </div>

                          <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                            {cat.linkedProducts} products
                          </div>

                          <div className="hidden lg:block lg:col-span-1">
                            <StatusPill status={cat.status} />
                          </div>

                          {/* View Details Button */}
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

                        {/* Expanded Child Subcategories */}
                        {isExpanded && (
                          <div className="border-t bg-muted/25 divide-y divide-border/70">
                            {cat.subcategories.length === 0 ? (
                              <div className="px-4 py-3 pl-14 text-xs text-muted-foreground">
                                No subcategories defined. Click "View details" to add subcategories.
                              </div>
                            ) : (
                              cat.subcategories.map((sub) => (
                                <div
                                  key={sub.id}
                                  className="flex flex-col gap-2 px-4 py-2.5 pl-12 sm:pl-16 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="flex flex-col min-w-0">
                                    <span className="text-sm text-foreground">
                                      {sub.name}
                                    </span>
                                    <span className="text-[11px] font-mono text-muted-foreground truncate">
                                      /{cat.slug}/{sub.slug}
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
                                      className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground whitespace-nowrap"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setFocusSubcategoryId(sub.id)
                                        setEditingCategoryId(cat.id)
                                      }}
                                    >
                                      <PencilIcon className="size-3" />
                                      Quick edit
                                    </Button>
                                  </div>
                                </div>
                              ))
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
        <TabsContent value="industries" className="mt-4 flex flex-col gap-3">
          {/* Filter / Search Bar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={indSearch}
                onChange={(e) => setIndSearch(e.target.value)}
                placeholder="Search industries..."
                className="pl-9"
                aria-label="Search industries"
              />
            </div>

            <Select value={indStatusFilter} onValueChange={setIndStatusFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
              </SelectContent>
            </Select>

            {hasIndustryFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIndSearch("")
                  setIndStatusFilter("all")
                }}
                className="whitespace-nowrap shrink-0"
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          {/* Industries List */}
          <Card className="shadow-none overflow-hidden">
            {filteredIndustries.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No industries match the current filter
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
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
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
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
                        {/* Mobile stacked metadata */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-1.5 lg:hidden tabular-nums">
                          <span>
                            {ind.mappedCategoryIds.length} mapped categories
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{ind.linkedProducts} products</span>
                          <span aria-hidden="true">·</span>
                          <StatusPill status={ind.status} />
                        </div>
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

        {/* ================= TAB 3: SPEC TEMPLATES ================= */}
        <TabsContent value="templates" className="mt-4 flex flex-col gap-3">
          {/* Filter / Search Bar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={tplSearch}
                onChange={(e) => setTplSearch(e.target.value)}
                placeholder="Search template name, category, or standard..."
                className="pl-9"
                aria-label="Search spec templates"
              />
            </div>

            <Select
              value={tplStandardFilter}
              onValueChange={setTplStandardFilter}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="All standards" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All standards</SelectItem>
                {CERTIFICATION_STANDARDS.map((std) => (
                  <SelectItem key={std} value={std}>
                    {std}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasTemplateFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTplSearch("")
                  setTplStandardFilter("all")
                }}
                className="whitespace-nowrap shrink-0"
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          {/* Spec Templates List */}
          <Card className="shadow-none overflow-hidden">
            {filteredTemplates.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No spec templates match the current filter
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  Clear your search query or certification filter—or create a new specification template.
                </p>
                <div className="flex items-center gap-3 mt-5">
                  {hasTemplateFilters && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setTplSearch("")
                        setTplStandardFilter("all")
                      }}
                    >
                      Reset filters
                    </Button>
                  )}
                  <Button onClick={() => setCreateTemplateOpen(true)}>
                    Add spec template
                  </Button>
                </div>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-3">Template name</div>
                  <div className="col-span-2">Assigned category</div>
                  <div className="col-span-1">Fields</div>
                  <div className="col-span-3">Required standards</div>
                  <div className="col-span-1">Updated</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredTemplates.map((tpl) => {
                    const assignedCat = categories.find(
                      (c) => c.id === tpl.categoryId
                    )
                    const displayStandards =
                      tpl.standardCodes.length > 0
                        ? tpl.standardCodes
                        : tpl.standards

                    return (
                      <div
                        key={tpl.id}
                        onClick={() => setEditingTemplateId(tpl.id)}
                        className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                      >
                        <div className="flex flex-col min-w-0 lg:col-span-3">
                          <span className="text-sm font-medium text-foreground">
                            {tpl.name}
                          </span>
                          {/* Mobile stacked metadata */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-1 lg:hidden tabular-nums">
                            <span>
                              {assignedCat ? assignedCat.name : "Unassigned"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{tpl.fields.length} fields</span>
                            <span aria-hidden="true">·</span>
                            <span>Updated {tpl.updatedAt}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-2 lg:hidden">
                            {displayStandards.map((std) => (
                              <span
                                key={std}
                                className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap"
                              >
                                {std}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground truncate">
                          {assignedCat ? assignedCat.name : "Unassigned"}
                        </div>

                        <div className="hidden lg:block lg:col-span-1 text-sm text-muted-foreground tabular-nums whitespace-nowrap">
                          {tpl.fields.length} fields
                        </div>

                        <div className="hidden lg:flex lg:col-span-3 flex-wrap items-center gap-1.5">
                          {displayStandards.map((std) => (
                            <span
                              key={std}
                              className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap"
                            >
                              {std}
                            </span>
                          ))}
                        </div>

                        <div className="hidden lg:block lg:col-span-1 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {tpl.updatedAt}
                        </div>

                        <div className="lg:col-span-2 flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto whitespace-nowrap"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingTemplateId(tpl.id)
                            }}
                          >
                            View details
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Category Dialog */}
      <RecordDialog<TaxonomyCategory>
        open={createCategoryOpen}
        onOpenChange={setCreateCategoryOpen}
        title="Add category"
        description="Create a top-level PPE category and configure its subcategories and linked spec template."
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
          specTemplateId: "",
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
            specTemplateId: "",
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
        description="Register a workplace industry classification and map its relevant PPE categories."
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

      {/* Create Spec Template Dialog */}
      <RecordDialog<{
        name: string
        categoryId: string
        standardCode: string
      }>
        open={createTemplateOpen}
        onOpenChange={setCreateTemplateOpen}
        title="Add spec template"
        description="Define a reusable specification schema that auto-populates product forms."
        fields={newTemplateFields}
        initialValues={{
          name: "",
          categoryId: categories[0]?.id ?? "",
          standardCode: "ANSI, EN",
        }}
        submitLabel="Add spec template"
        onSubmit={(values) => {
          const nextId = `TPL-${String(templates.length + 1).padStart(2, "0")}`
          const parsedCodes = values.standardCode
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
          const inferredStandards = CERTIFICATION_STANDARDS.filter((std) =>
            values.standardCode.toUpperCase().includes(std)
          )
          const created: SpecTemplate = {
            id: nextId,
            name: values.name.trim(),
            categoryId: values.categoryId,
            standards:
              inferredStandards.length > 0 ? inferredStandards : ["ANSI"],
            standardCodes: parsedCodes.length > 0 ? parsedCodes : ["ANSI"],
            updatedAt: "Just now",
            fields: [
              {
                id: `f-${Date.now()}-1`,
                label: "Primary material",
                inputType: "Text",
                required: true,
                showInComparison: true,
              },
              {
                id: `f-${Date.now()}-2`,
                label: "Weight",
                inputType: "Number + Unit",
                unit: "g",
                required: false,
                showInComparison: true,
              },
            ],
          }
          setTemplates((prev) => [created, ...prev])
          setEditingTemplateId(nextId)
          toast.success(`Added spec template "${created.name}"`)
        }}
      />
    </div>
  )
}
