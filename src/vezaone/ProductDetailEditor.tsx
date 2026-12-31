import * as React from "react"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  FileTextIcon,
  ImageIcon,
  Link2Icon,
  PlusIcon,
  SaveIcon,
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  formatLifecycleLabel,
  syncStandardsSummary,
  VEZAONE_INDUSTRIES,
  VEZAONE_LIFECYCLE_OPTIONS,
  VEZAONE_MANUFACTURERS,
  type ProductDocumentLink,
  type ProductLifecycleStatus,
  type ProductPhoto,
  type StewardshipType,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import {
  formatDisplayUrl,
  INITIAL_TRAINING_LINKS,
  normalizeExternalUrl,
  type TrainingLinkRecord,
  type TrainingLinkStatus,
} from "@/src/vezaone/documents-data"
import {
  CERTIFICATION_STANDARDS,
  diffClassificationChange,
  formatSpecValue,
  hasSpecValue,
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  resolveEffectiveTemplate,
  UNIVERSAL_SUMMARY_FIELDS,
  validateNumericBounds,
  validateRequiredSpecs,
  type AdditionalSpecEntry,
  type CertificationStandard,
  type ComplianceVerificationStatus,
  type ProductComplianceRecord,
  type SpecAttributeDefinition,
  type SpecAttributeValue,
  type SpecTemplate,
  type SummaryRef,
  type UniversalSummaryFieldKey,
} from "@/src/vezaone/spec-data"
import {
  INITIAL_TAXONOMY_CATEGORIES,
  type TaxonomyCategory,
} from "@/src/vezaone/taxonomy-data"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import { AttributeDrawer } from "@/src/vezaone/AttributeDrawer"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { ConfiguratorBuilder } from "@/src/vezaone/ConfiguratorBuilder"
import { DynamicSpecForm } from "@/src/vezaone/DynamicSpecForm"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { KeyValueList, KeyValueRow } from "@/src/vezaone/KeyValueRow"
import { SecondarySegmentedControl } from "@/src/vezaone/SecondarySegmentedControl"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

type MediaSectionTab = "photos" | "documents" | "applications" | "training"

interface ProductDetailEditorProps {
  product: VezaOneProduct
  allProducts: VezaOneProduct[]
  categories?: TaxonomyCategory[]
  templates?: SpecTemplate[]
  attributes?: SpecAttributeDefinition[]
  onSaveAttribute?: (attr: SpecAttributeDefinition, isNew: boolean) => void
  onOpenTemplate?: (templateId: string) => void
  trainingLinks?: TrainingLinkRecord[]
  onBack: () => void
  onSave: (updated: VezaOneProduct) => void
  onDelete: (id: string) => void
  onManageTrainingLinks?: () => void
  onAddTrainingLink?: (link: TrainingLinkRecord) => void
}

const PUBLISH_STATUSES = new Set<ProductLifecycleStatus>(["Active", "Approved"])

export function ProductDetailEditor({
  product,
  allProducts,
  categories = INITIAL_TAXONOMY_CATEGORIES,
  templates = INITIAL_SPEC_TEMPLATES,
  attributes = INITIAL_SPEC_ATTRIBUTES,
  onSaveAttribute,
  onOpenTemplate,
  trainingLinks = INITIAL_TRAINING_LINKS,
  onBack,
  onSave,
  onDelete,
  onManageTrainingLinks,
  onAddTrainingLink,
}: ProductDetailEditorProps) {
  const [draft, setDraft] = React.useState<VezaOneProduct>(product)
  const [mediaSection, setMediaSection] =
    React.useState<MediaSectionTab>("photos")
  const [showRequiredErrors, setShowRequiredErrors] = React.useState(false)

  // Classification-change warning modal
  const [pendingClassification, setPendingClassification] = React.useState<{
    categoryId: string
    category: string
    subcategoryId: string
    subcategory: string
    productTypeId?: string
    productType: string
  } | null>(null)

  // Summary highlight picker
  const [addSummaryKey, setAddSummaryKey] = React.useState<string>("")

  // Additional spec entry + Promote to Attribute Library
  const [promotingAdditional, setPromotingAdditional] =
    React.useState<AdditionalSpecEntry | null>(null)

  // Quick-add compliance record
  const [newComplianceFamily, setNewComplianceFamily] =
    React.useState<CertificationStandard | "">("")
  const [newComplianceCode, setNewComplianceCode] = React.useState("")

  // Quick-add input states
  const [newFeature, setNewFeature] = React.useState("")
  const [compatProductId, setCompatProductId] = React.useState<string>("")
  const [addSparePartOpen, setAddSparePartOpen] = React.useState(false)
  const [addPhotoOpen, setAddPhotoOpen] = React.useState(false)
  const [addDocOpen, setAddDocOpen] = React.useState(false)
  const [addTrainingOpen, setAddTrainingOpen] = React.useState(false)
  const [addApplicationOpen, setAddApplicationOpen] = React.useState(false)
  const [pendingRemoval, setPendingRemoval] = React.useState<{
    title: string
    description: React.ReactNode
    confirmLabel: string
    onConfirm: () => void
  } | null>(null)

  React.useEffect(() => {
    setDraft(product)
    setMediaSection("photos")
    setShowRequiredErrors(false)
    setPendingClassification(null)
    setPromotingAdditional(null)
    setNewComplianceFamily("")
    setNewComplianceCode("")
    setAddSparePartOpen(false)
    setAddPhotoOpen(false)
    setAddDocOpen(false)
    setAddTrainingOpen(false)
    setAddApplicationOpen(false)
    setPendingRemoval(null)
  }, [product])

  const attrMap = React.useMemo(
    () => new Map(attributes.map((a) => [a.id, a])),
    [attributes]
  )

  const selectedCategory = React.useMemo(
    () => categories.find((c) => c.id === draft.categoryId) ?? null,
    [categories, draft.categoryId]
  )
  const selectedSubcategory = React.useMemo(
    () =>
      selectedCategory?.subcategories.find(
        (s) => s.id === draft.subcategoryId
      ) ?? null,
    [selectedCategory, draft.subcategoryId]
  )
  const availableProductTypes = selectedSubcategory?.productTypes ?? []

  const resolvedTemplateInfo = React.useMemo(
    () =>
      resolveEffectiveTemplate(templates, categories, {
        categoryId: draft.categoryId,
        subcategoryId: draft.subcategoryId,
        productTypeId: draft.productTypeId,
      }),
    [templates, categories, draft.categoryId, draft.subcategoryId, draft.productTypeId]
  )
  const activeTemplate = resolvedTemplateInfo.template

  const missingRequired = React.useMemo(
    () => validateRequiredSpecs(draft.specValues, activeTemplate, attributes),
    [draft.specValues, activeTemplate, attributes]
  )

  // Values stored in draft.specValues that do NOT belong to the current template (preserved on classification change!)
  const preservedAttributes = React.useMemo(() => {
    const activeIds = new Set(
      (activeTemplate?.attributes ?? []).map((e) => e.attributeId)
    )
    return Object.entries(draft.specValues)
      .filter(([attrId, val]) => {
        if (activeIds.has(attrId)) return false
        return hasSpecValue(attrMap.get(attrId), val)
      })
      .map(([attrId, val]) => ({
        attrId,
        def: attrMap.get(attrId),
        value: val,
      }))
  }, [draft.specValues, activeTemplate, attrMap])

  const classificationDiff = React.useMemo(() => {
    if (!pendingClassification) return null
    const nextResolved = resolveEffectiveTemplate(templates, categories, {
      categoryId: pendingClassification.categoryId,
      subcategoryId: pendingClassification.subcategoryId,
      productTypeId: pendingClassification.productTypeId,
    })
    return {
      nextTemplate: nextResolved.template,
      ...diffClassificationChange(
        draft.specValues,
        activeTemplate,
        nextResolved.template,
        attributes
      ),
    }
  }, [
    pendingClassification,
    templates,
    categories,
    draft.specValues,
    activeTemplate,
    attributes,
  ])

  const inheritedTrainingLinks = React.useMemo(
    () =>
      trainingLinks.filter((l) =>
        l.linkedCategoryNames.includes(draft.category)
      ),
    [trainingLinks, draft.category]
  )

  const compatibleCandidates = React.useMemo(() => {
    const linkedModels = new Set(draft.compatibleProducts.map((c) => c.model))
    return allProducts.filter(
      (p) => p.id !== draft.id && !linkedModels.has(p.model)
    )
  }, [allProducts, draft.id, draft.compatibleProducts])

  // Single-source resolver for Key Specifications Summary display
  function resolveSummaryItem(ref: SummaryRef): {
    label: string
    value: string
    sourceLabel: string
  } {
    if (ref.kind === "universal") {
      const key = ref.key as UniversalSummaryFieldKey
      const meta = UNIVERSAL_SUMMARY_FIELDS.find((f) => f.key === key)
      let val = "—"
      if (key === "standards") {
        val =
          draft.complianceStandards.length > 0
            ? draft.complianceStandards
                .map((c) => `${c.code} (${c.status})`)
                .join(", ")
            : "—"
      } else {
        const raw = draft[key]
        val = typeof raw === "string" && raw.trim() ? raw : "—"
      }
      return {
        label: meta?.label ?? ref.key,
        value: val,
        sourceLabel: "Product identity",
      }
    }
    const def = attrMap.get(ref.key)
    return {
      label: def?.name ?? ref.key,
      value: formatSpecValue(def, draft.specValues[ref.key]),
      sourceLabel: "Specification",
    }
  }

  // Options available to add into Key Specifications Summary
  const summaryPickerOptions = React.useMemo(() => {
    const used = new Set(draft.summaryRefs.map((r) => `${r.kind}:${r.key}`))
    const universals = UNIVERSAL_SUMMARY_FIELDS.filter(
      (f) => !used.has(`universal:${f.key}`)
    ).map((f) => ({
      value: `universal:${f.key}`,
      label: `${f.label} (Identity)`,
    }))
    const templateAttrs = (activeTemplate?.attributes ?? [])
      .map((entry) => attrMap.get(entry.attributeId))
      .filter((def): def is SpecAttributeDefinition => Boolean(def))
      .filter((def) => !used.has(`attribute:${def.id}`))
      .map((def) => ({
        value: `attribute:${def.id}`,
        label: `${def.name} (Spec)`,
      }))
    return [...universals, ...templateAttrs]
  }, [draft.summaryRefs, activeTemplate, attrMap])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()

    // Validate numeric bounds first
    if (activeTemplate) {
      for (const entry of activeTemplate.attributes) {
        const def = attrMap.get(entry.attributeId)
        if (!def) continue
        const err = validateNumericBounds(def, draft.specValues[def.id])
        if (err) {
          toast.error(`${def.name}: ${err}`)
          return
        }
      }
    }

    // Publication validation: Drafts can save incomplete; Active / Approved require all required specs
    if (PUBLISH_STATUSES.has(draft.lifecycle) && missingRequired.length > 0) {
      setShowRequiredErrors(true)
      toast.error(
        `Complete ${missingRequired.length} required specification(s) before marking as ${draft.lifecycle}: ${missingRequired.map((m) => m.name).join(", ")}.`
      )
      return
    }

    onSave({
      ...draft,
      standards: syncStandardsSummary(draft.complianceStandards),
      updatedAt: "Just now",
    })
  }

  function requestClassificationChange(next: {
    categoryId: string
    category: string
    subcategoryId: string
    subcategory: string
    productTypeId?: string
    productType: string
  }) {
    const nextResolved = resolveEffectiveTemplate(templates, categories, {
      categoryId: next.categoryId,
      subcategoryId: next.subcategoryId,
      productTypeId: next.productTypeId,
    })
    const templateChanges = nextResolved.template?.id !== activeTemplate?.id
    const hasExistingValues = Object.entries(draft.specValues).some(([id, v]) =>
      hasSpecValue(attrMap.get(id), v)
    )

    if (templateChanges && hasExistingValues) {
      setPendingClassification(next)
      return
    }
    setDraft((prev) => ({ ...prev, ...next }))
  }

  function applyPendingClassification() {
    if (!pendingClassification) return
    // Never silently delete existing spec values — keep them preserved in draft.specValues!
    setDraft((prev) => ({
      ...prev,
      ...pendingClassification,
    }))
    setPendingClassification(null)
    toast.success("Classification updated. Existing values were preserved.")
  }

  function handleSpecValueChange(
    attributeId: string,
    nextValue: SpecAttributeValue
  ) {
    setDraft((prev) => ({
      ...prev,
      specValues: {
        ...prev.specValues,
        [attributeId]: nextValue,
      },
    }))
  }

  function handleAddSummaryRef() {
    if (!addSummaryKey) return
    const [kind, key] = addSummaryKey.split(":") as [
      "universal" | "attribute",
      string,
    ]
    if (!key) return
    setDraft((prev) => ({
      ...prev,
      summaryRefs: [
        ...prev.summaryRefs,
        { id: `sr-${Date.now()}`, kind, key },
      ],
    }))
    setAddSummaryKey("")
  }

  function handleMoveSummaryRef(index: number, dir: -1 | 1) {
    const target = index + dir
    setDraft((prev) => {
      if (target < 0 || target >= prev.summaryRefs.length) return prev
      const next = [...prev.summaryRefs]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...prev, summaryRefs: next }
    })
  }

  function handleAddComplianceRecord(
    family: CertificationStandard | "",
    code: string
  ) {
    if (!family) {
      toast.error("Select a standard family")
      return
    }
    const trimmed = code.trim()
    if (!trimmed) {
      toast.error("Enter a standard code (e.g., ANSI Z89.1)")
      return
    }
    if (
      draft.complianceStandards.some(
        (c) => c.code.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast.error(`"${trimmed}" is already listed on this product`)
      return
    }
    const created: ProductComplianceRecord = {
      id: `cmp-${Date.now()}`,
      family,
      code: trimmed,
      status: "Pending",
    }
    setDraft((prev) => {
      const nextRecords = [...prev.complianceStandards, created]
      return {
        ...prev,
        complianceStandards: nextRecords,
        standards: syncStandardsSummary(nextRecords),
      }
    })
    setNewComplianceFamily("")
    setNewComplianceCode("")
  }

  function handleUpdateCompliance(
    recordId: string,
    patch: Partial<ProductComplianceRecord>
  ) {
    setDraft((prev) => {
      const nextRecords = prev.complianceStandards.map((rec) =>
        rec.id === recordId ? { ...rec, ...patch } : rec
      )
      return {
        ...prev,
        complianceStandards: nextRecords,
        standards: syncStandardsSummary(nextRecords),
      }
    })
  }

  function handleRemoveCompliance(recordId: string) {
    setDraft((prev) => {
      const nextRecords = prev.complianceStandards.filter(
        (rec) => rec.id !== recordId
      )
      return {
        ...prev,
        complianceStandards: nextRecords,
        standards: syncStandardsSummary(nextRecords),
      }
    })
  }

  function handleAddAdditionalSpec() {
    setDraft((prev) => ({
      ...prev,
      additionalSpecs: [
        ...prev.additionalSpecs,
        { id: `add-${Date.now()}`, label: "", value: "", unit: "" },
      ],
    }))
  }

  function handleUpdateAdditionalSpec(
    id: string,
    patch: Partial<AdditionalSpecEntry>
  ) {
    setDraft((prev) => ({
      ...prev,
      additionalSpecs: prev.additionalSpecs.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }))
  }

  function handleRemoveAdditionalSpec(id: string) {
    setDraft((prev) => ({
      ...prev,
      additionalSpecs: prev.additionalSpecs.filter((item) => item.id !== id),
    }))
  }

  function toggleIndustry(industry: string) {
    setDraft((prev) => {
      const exists = prev.industries.includes(industry)
      return {
        ...prev,
        industries: exists
          ? prev.industries.filter((i) => i !== industry)
          : [...prev.industries, industry],
      }
    })
  }

  function handleAddSparePart(payload: {
    partNumber: string
    name: string
    role: string
    compatibility: string
    available: boolean
  }) {
    setDraft((prev) => ({
      ...prev,
      spareParts: [
        ...prev.spareParts,
        {
          id: `sp-${Date.now()}`,
          partNumber: payload.partNumber,
          name: payload.name,
          role: payload.role,
          compatibility: payload.compatibility,
          available: payload.available,
        },
      ],
    }))
    toast.success(`Added spare part "${payload.name}"`)
  }

  function handleAddCompatibleProduct() {
    const chosen = allProducts.find((p) => p.id === compatProductId)
    if (!chosen) return
    setDraft((prev) => ({
      ...prev,
      compatibleProducts: [
        ...prev.compatibleProducts,
        {
          id: `cp-${Date.now()}`,
          manufacturer: chosen.manufacturer,
          model: chosen.model,
          name: chosen.name,
          category: chosen.category,
        },
      ],
    }))
    setCompatProductId("")
    toast.success(`Linked ${chosen.manufacturer} ${chosen.model}`)
  }

  function handleAddDocument(payload: {
    title: string
    docType: ProductDocumentLink["docType"]
    format: ProductDocumentLink["format"]
    size: string
  }) {
    setDraft((prev) => ({
      ...prev,
      documents: [
        {
          id: `doc-${Date.now()}`,
          title: payload.title,
          docType: payload.docType,
          format: payload.format,
          size: payload.size,
          updatedAt: "Just now",
        },
        ...prev.documents,
      ],
    }))
    toast.success(`Attached "${payload.title}" to product`)
  }

  function handleAddPhoto(payload: {
    title: string
    dimensions: string
    format: ProductPhoto["format"]
    url: string
    isPrimary: boolean
  }) {
    setDraft((prev) => {
      const shouldBePrimary = payload.isPrimary || prev.photos.length === 0
      const existing = shouldBePrimary
        ? prev.photos.map((p) => ({ ...p, isPrimary: false }))
        : prev.photos
      return {
        ...prev,
        photos: [
          ...existing,
          {
            id: `ph-${Date.now()}`,
            title: payload.title,
            dimensions: payload.dimensions,
            format: payload.format,
            url: payload.url,
            isPrimary: shouldBePrimary,
          },
        ],
      }
    })
    toast.success("Added photo to Product Photo Gallery")
  }

  function handleAddTrainingLink(link: TrainingLinkRecord) {
    if (onAddTrainingLink) {
      onAddTrainingLink(link)
      toast.success(`Added training link "${link.title}"`)
    }
  }

  const specTabCount =
    (activeTemplate?.attributes.length ?? 0) + draft.additionalSpecs.length

  const suggestedCodesNotAdded = React.useMemo(() => {
    if (!activeTemplate) return []
    const existing = new Set(
      draft.complianceStandards.map((c) => c.code.toLowerCase())
    )
    return activeTemplate.suggestedStandardCodes.filter(
      (code) => !existing.has(code.toLowerCase())
    )
  }, [activeTemplate, draft.complianceStandards])

  return (
    <>
      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Top Drill-Down Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <WorkspaceBreadcrumb
              items={[
                { label: "Product Catalog", onClick: onBack },
                { label: `${draft.manufacturer} ${draft.name}` },
              ]}
            />
            <div>
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                {draft.manufacturer} {draft.name} ({draft.model})
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span>{draft.id}</span>
                <span aria-hidden="true">·</span>
                <span>SKU: {draft.sku}</span>
                <span aria-hidden="true">·</span>
                <span>{draft.stewardship}</span>
                <span aria-hidden="true">·</span>
                <StatusIndicator
                  status={draft.lifecycle}
                  label={formatLifecycleLabel(draft.lifecycle)}
                />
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
                title={`Delete ${draft.name}?`}
                description={
                  <>
                    This will remove SKU{" "}
                    <span className="font-semibold text-[#081b49]">
                      {draft.sku}
                    </span>{" "}
                    and its linked specifications from the catalog.
                  </>
                }
                confirmLabel="Delete product"
                onConfirm={() => onDelete(draft.id)}
              />
            </AlertDialog>

            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              Discard
            </Button>

            <Button type="submit" size="sm" className="whitespace-nowrap">
              <SaveIcon className="size-4" />
              <span>Save Changes</span>
            </Button>
          </div>
        </div>

        {/* 5-Tab Frontend-Aligned Editor */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="overview" className="whitespace-nowrap shrink-0">
              Overview &amp; identity
            </TabsTrigger>
            <TabsTrigger value="specs" className="whitespace-nowrap shrink-0">
              <span>Specifications</span>
              <TabCount count={specTabCount} />
            </TabsTrigger>
            <TabsTrigger value="options" className="whitespace-nowrap shrink-0">
              Options &amp; configurator
            </TabsTrigger>
            <TabsTrigger value="interop" className="whitespace-nowrap shrink-0">
              <span>Spare parts &amp; compatibility</span>
              <TabCount
                count={draft.spareParts.length + draft.compatibleProducts.length}
              />
            </TabsTrigger>
            <TabsTrigger value="docs" className="whitespace-nowrap shrink-0">
              <span>Media, docs &amp; training</span>
              <TabCount
                count={
                  draft.photos.length +
                  draft.documents.length +
                  draft.applications.length +
                  inheritedTrainingLinks.length
                }
              />
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: OVERVIEW & IDENTITY */}
          <TabsContent value="overview" className="mt-2 flex flex-col gap-6">
            <TabDescription className="-mb-2">
              Core product details, classification, and curated summary references.
            </TabDescription>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="font-heading text-base font-semibold">
                    Product Identification
                  </CardTitle>
                  <CardDescription>
                    Core identity fields stored independently from technical specifications.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label>OEM</Label>
                      <Select
                        value={draft.manufacturer}
                        onValueChange={(v) =>
                          setDraft((prev) => ({ ...prev, manufacturer: v }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {VEZAONE_MANUFACTURERS.map((m) => (
                            <SelectItem key={m} value={m}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label htmlFor="det-name">Product Name</Label>
                      <Input
                        id="det-name"
                        value={draft.name}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, name: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="det-model">Model</Label>
                      <Input
                        id="det-model"
                        value={draft.model}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, model: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="det-sku">Part Number / SKU</Label>
                      <Input
                        id="det-sku"
                        value={draft.sku}
                        className="tabular-nums text-sm"
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, sku: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label>Lifecycle (Internal)</Label>
                      <Select
                        value={draft.lifecycle}
                        onValueChange={(v) =>
                          setDraft((prev) => ({
                            ...prev,
                            lifecycle: v as ProductLifecycleStatus,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {VEZAONE_LIFECYCLE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Cascading Classification: Category -> Subcategory -> Product Type */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label>Category</Label>
                      <Select
                        value={draft.categoryId}
                        onValueChange={(nextCatId) => {
                          const cat = categories.find((c) => c.id === nextCatId)
                          const firstSub = cat?.subcategories[0]
                          const firstPt = firstSub?.productTypes?.[0]
                          if (!cat || !firstSub) return
                          requestClassificationChange({
                            categoryId: cat.id,
                            category: cat.name,
                            subcategoryId: firstSub.id,
                            subcategory: firstSub.name,
                            productTypeId: firstPt?.id,
                            productType: firstPt?.name ?? firstSub.name,
                          })
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category..." />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Subcategory</Label>
                      <Select
                        value={draft.subcategoryId}
                        onValueChange={(nextSubId) => {
                          const sub = selectedCategory?.subcategories.find(
                            (s) => s.id === nextSubId
                          )
                          if (!selectedCategory || !sub) return
                          const firstPt = sub.productTypes?.[0]
                          requestClassificationChange({
                            categoryId: selectedCategory.id,
                            category: selectedCategory.name,
                            subcategoryId: sub.id,
                            subcategory: sub.name,
                            productTypeId: firstPt?.id,
                            productType: firstPt?.name ?? sub.name,
                          })
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select subcategory..." />
                        </SelectTrigger>
                        <SelectContent>
                          {(selectedCategory?.subcategories ?? []).map((sub) => (
                            <SelectItem key={sub.id} value={sub.id}>
                              {sub.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {availableProductTypes.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        <Label>Product Type</Label>
                        <Select
                          value={draft.productTypeId ?? ""}
                          onValueChange={(nextPtId) => {
                            const pt = availableProductTypes.find(
                              (p) => p.id === nextPtId
                            )
                            if (!selectedCategory || !selectedSubcategory || !pt)
                              return
                            requestClassificationChange({
                              categoryId: selectedCategory.id,
                              category: selectedCategory.name,
                              subcategoryId: selectedSubcategory.id,
                              subcategory: selectedSubcategory.name,
                              productTypeId: pt.id,
                              productType: pt.name,
                            })
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select product type..." />
                          </SelectTrigger>
                          <SelectContent>
                            {availableProductTypes.map((pt) => (
                              <SelectItem key={pt.id} value={pt.id}>
                                {pt.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <Label htmlFor="det-type">Product Type Label</Label>
                        <Input
                          id="det-type"
                          value={draft.productType}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              productType: e.target.value,
                            }))
                          }
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      <Label htmlFor="det-origin">Country of Origin</Label>
                      <Input
                        id="det-origin"
                        value={draft.countryOfOrigin ?? ""}
                        placeholder="e.g., United States"
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            countryOfOrigin: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="det-summary">Product Overview Summary</Label>
                    <Textarea
                      id="det-summary"
                      rows={3}
                      value={draft.summary}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, summary: e.target.value }))
                      }
                    />
                  </div>

                  <Separator />

                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label>Industries</Label>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {draft.industries.length} selected
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {VEZAONE_INDUSTRIES.map((ind) => (
                        <label
                          key={ind}
                          className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs cursor-pointer"
                        >
                          <Checkbox
                            checked={draft.industries.includes(ind)}
                            onCheckedChange={() => toggleIndustry(ind)}
                          />
                          <span className="truncate">{ind}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-col gap-6 lg:col-span-5">
                <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
                  <CardHeader>
                    <CardTitle className="font-heading text-base font-semibold">
                      Stewardship Ownership
                    </CardTitle>
                    <CardDescription>
                      Controls the OEM Managed vs. VezaOne Managed label shown on product cards and detail headers.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup
                      value={draft.stewardship}
                      onValueChange={(v) =>
                        setDraft((prev) => ({
                          ...prev,
                          stewardship: v as StewardshipType,
                        }))
                      }
                      className="flex flex-col gap-3"
                    >
                      <label
                        className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors ${
                          draft.stewardship === "OEM Managed"
                            ? "border-[#e6c84f] bg-[#fef0b5]/75"
                            : "border-[#D8E6F5] bg-white hover:border-[#f2dc84] hover:bg-[#fef9df]/60"
                        }`}
                      >
                        <RadioGroupItem
                          value="OEM Managed"
                          className="mt-0.5 border-[#d8c068] data-checked:border-[#c99700] data-checked:bg-[#c99700] focus-visible:border-[#c99700] focus-visible:ring-[#c99700]/25"
                        />
                        <div className="flex flex-col gap-0.5">
                          <span className="flex items-center gap-2 text-sm font-semibold text-[#081b49]">
                            <span
                              aria-hidden="true"
                              className="size-2 shrink-0 rounded-full bg-[#e6a800]"
                            />
                            OEM Managed
                          </span>
                          <span
                            className={`text-xs ${
                              draft.stewardship === "OEM Managed"
                                ? "text-[#5c4b14]"
                                : "text-muted-foreground"
                            }`}
                          >
                            Maintained directly by the verified OEM via the OEM Portal.
                          </span>
                        </div>
                      </label>
                      <label
                        className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors ${
                          draft.stewardship === "VezaOne Managed"
                            ? "border-[#9bc6ef] bg-[#d9ecfd]/80"
                            : "border-[#D8E6F5] bg-white hover:border-[#bedaf5] hover:bg-[#eef6fe]/70"
                        }`}
                      >
                        <RadioGroupItem
                          value="VezaOne Managed"
                          className="mt-0.5"
                        />
                        <div className="flex flex-col gap-0.5">
                          <span className="flex items-center gap-2 text-sm font-semibold text-[#081b49]">
                            <span
                              aria-hidden="true"
                              className="size-2 shrink-0 rounded-full bg-[#0754ca]"
                            />
                            VezaOne Managed
                          </span>
                          <span
                            className={`text-xs ${
                              draft.stewardship === "VezaOne Managed"
                                ? "text-[#294c70]"
                                : "text-muted-foreground"
                            }`}
                          >
                            Curated and updated by internal VezaOne catalog specialists.
                          </span>
                        </div>
                      </label>
                    </RadioGroup>
                  </CardContent>
                </Card>

                <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
                  <CardContent className="flex items-center justify-between gap-4">
                    <div className="flex flex-col gap-0.5">
                      <Label
                        htmlFor="det-featured-homepage"
                        className="text-sm font-medium cursor-pointer"
                      >
                        Featured on homepage
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        Highlight this product in the Featured Products section.
                      </span>
                    </div>
                    <Switch
                      id="det-featured-homepage"
                      checked={Boolean(draft.featured)}
                      onCheckedChange={(checked) =>
                        setDraft((prev) => ({ ...prev, featured: checked }))
                      }
                    />
                  </CardContent>
                </Card>

                <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
                  <CardHeader>
                    <CardTitle className="font-heading text-base font-semibold">
                      Key features
                    </CardTitle>
                    <CardDescription>
                      Bullet highlights shown in the hero and Product Overview section.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex flex-col divide-y divide-border">
                      {draft.keyFeatures.map((feat, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 py-2"
                        >
                          <span className="text-sm">{feat}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setPendingRemoval({
                                title: "Remove key feature?",
                                description: (
                                  <>
                                    Remove{" "}
                                    <span className="font-semibold text-[#081b49]">
                                      {feat}
                                    </span>{" "}
                                    from this product&apos;s key features list?
                                  </>
                                ),
                                confirmLabel: "Remove feature",
                                onConfirm: () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    keyFeatures: prev.keyFeatures.filter(
                                      (_, i) => i !== idx
                                    ),
                                  })),
                              })
                            }
                            aria-label="Remove feature"
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <Input
                        value={newFeature}
                        onChange={(e) => setNewFeature(e.target.value)}
                        placeholder="Add key feature bullet..."
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (!newFeature.trim()) return
                          setDraft((prev) => ({
                            ...prev,
                            keyFeatures: [
                              ...prev.keyFeatures,
                              newFeature.trim(),
                            ],
                          }))
                          setNewFeature("")
                        }}
                        className="h-10 px-4 whitespace-nowrap shrink-0"
                      >
                        Add
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Key Specifications Summary — SINGLE SOURCE OF TRUTH (references only, no duplicate inputs!) */}
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="font-heading text-base font-semibold">
                    Key Specifications Summary
                  </CardTitle>
                  <CardDescription>
                    Curated highlights referencing Product Identity and structured Specifications. Edit values once in the Specifications tab — updates propagate here automatically.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Select
                    value={addSummaryKey}
                    onValueChange={setAddSummaryKey}
                  >
                    <SelectTrigger className="h-8 w-56 text-xs">
                      <SelectValue placeholder="Choose field to feature..." />
                    </SelectTrigger>
                    <SelectContent>
                      {summaryPickerOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!addSummaryKey}
                    onClick={handleAddSummaryRef}
                    className="whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="size-3.5" />
                    Pin
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {draft.summaryRefs.length === 0 ? (
                  <p className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
                    No summary highlights pinned yet. Select any identity field or specification attribute above.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {draft.summaryRefs.map((ref, idx) => {
                      const resolved = resolveSummaryItem(ref)
                      return (
                        <div
                          key={ref.id}
                          className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/20 px-3 py-2.5"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="text-[11px] font-medium text-muted-foreground">
                              {resolved.label}{" "}
                              <span className="opacity-70">
                                · {resolved.sourceLabel}
                              </span>
                            </span>
                            <span className="text-sm font-medium text-foreground truncate tabular-nums">
                              {resolved.value}
                            </span>
                          </div>
                          <ActionOverflowMenu
                            className="shrink-0"
                            buttonSize="size-7"
                            triggerAriaLabel={`Actions for ${resolved.label}`}
                            actions={[
                              {
                                key: "move-up",
                                label: "Move up",
                                icon: <ArrowUpIcon className="size-3.5" />,
                                disabled: idx === 0,
                                onSelect: () => handleMoveSummaryRef(idx, -1),
                              },
                              {
                                key: "move-down",
                                label: "Move down",
                                icon: <ArrowDownIcon className="size-3.5" />,
                                disabled: idx === draft.summaryRefs.length - 1,
                                onSelect: () => handleMoveSummaryRef(idx, 1),
                              },
                              {
                                key: "unpin",
                                label: "Unpin highlight",
                                icon: <XIcon className="size-3.5" />,
                                destructive: true,
                                onSelect: () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    summaryRefs: prev.summaryRefs.filter(
                                      (r) => r.id !== ref.id
                                    ),
                                  })),
                              },
                            ]}
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: SPECIFICATIONS (Dynamic Template-Driven) */}
          <TabsContent value="specs" className="mt-2 flex flex-col gap-6">
            <TabDescription className="-mb-2">
              {ENABLE_API_FEATURE
                ? "Single source of truth for technical values used across Key Specifications Summary, Product Comparison, search filters, and API responses."
                : "Single source of truth for technical values used across Key Specifications Summary, Product Comparison, and search filters."}
            </TabDescription>

            {/* Resolved Template Header Banner */}
            <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-sm font-semibold text-foreground">
                      {activeTemplate
                        ? `Template: ${activeTemplate.name}`
                        : "No specification template assigned"}
                    </span>
                    {activeTemplate && (
                      <StatusIndicator status={activeTemplate.status} />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {activeTemplate
                      ? `Resolved from ${draft.category} › ${draft.subcategory}${
                          resolvedTemplateInfo.source === "productType"
                            ? ` › ${draft.productType}`
                            : ""
                        }. ${activeTemplate.attributes.length} attributes (${
                          activeTemplate.attributes.filter((a) => a.required)
                            .length
                        } required).`
                      : `No template is currently assigned to ${draft.subcategory || draft.category}. Assign a template in Taxonomy → Specifications to enable structured specs.`}
                  </p>
                </div>
                {activeTemplate && onOpenTemplate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenTemplate(activeTemplate.id)}
                    className="whitespace-nowrap shrink-0"
                  >
                    <ExternalLinkIcon className="size-3.5" />
                    Edit template
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Missing required banner */}
            {missingRequired.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
                <AlertCircleIcon className="size-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <span className="font-semibold">
                    {missingRequired.length} required specification
                    {missingRequired.length === 1 ? "" : "s"} missing:
                  </span>{" "}
                  {missingRequired.map((m) => m.name).join(", ")}. You can save this product as a Draft, but all required fields must be filled before publishing as Active or Approved.
                </div>
              </div>
            )}

            {/* Dynamic Template Form */}
            {activeTemplate ? (
              <DynamicSpecForm
                template={activeTemplate}
                attributes={attributes}
                values={draft.specValues}
                onChange={handleSpecValueChange}
                showMissingRequired={
                  showRequiredErrors || PUBLISH_STATUSES.has(draft.lifecycle)
                }
              />
            ) : (
              <Card>
                <CardContent className="py-10 text-center text-xs text-muted-foreground">
                  Specification configuration pending for{" "}
                  <span className="font-medium text-foreground">
                    {draft.subcategory || draft.category}
                  </span>
                  . You can still record product-specific notes under Additional Specifications below.
                </CardContent>
              </Card>
            )}

            {/* Preserved values from previous classification (zero silent deletion!) */}
            {preservedAttributes.length > 0 && (
              <Card className="border-amber-200 bg-amber-50/40">
                <CardHeader>
                  <CardTitle className="font-heading text-sm font-semibold text-amber-900 flex items-center gap-2">
                    <AlertTriangleIcon className="size-4 text-amber-600" />
                    Preserved values outside current template
                  </CardTitle>
                  <CardDescription className="text-amber-800/80">
                    These values were preserved when classification changed so no product data is lost. Remove individually only if no longer needed.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {preservedAttributes.map(({ attrId, def, value }) => (
                    <div
                      key={attrId}
                      className="flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-foreground truncate">
                          {def?.name ?? attrId}
                        </span>
                        <span className="text-muted-foreground truncate tabular-nums">
                          {formatSpecValue(def, value)}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() => {
                          setDraft((prev) => {
                            const nextValues = { ...prev.specValues }
                            delete nextValues[attrId]
                            return { ...prev, specValues: nextValues }
                          })
                        }}
                        aria-label={`Discard preserved ${def?.name ?? attrId}`}
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Standards & Compliance (separated from technical template fields — NEVER auto-verified!) */}
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-semibold">
                  Standards &amp; Compliance
                </CardTitle>
                <CardDescription>
                  Compliance certifications are verified per product against official documentation — template suggestions are never treated as verified.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {suggestedCodesNotAdded.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-[#c9daee] bg-[#f4f8fe] px-3 py-2.5 text-xs">
                    <span className="text-[#294c70] font-medium">
                      Suggested by template (not yet verified):
                    </span>
                    {suggestedCodesNotAdded.map((code) => {
                      const matchedFamily =
                        CERTIFICATION_STANDARDS.find((s) =>
                          code.toUpperCase().includes(s)
                        ) ?? "ISO"
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() =>
                            handleAddComplianceRecord(matchedFamily, code)
                          }
                          className="inline-flex items-center gap-1 rounded border border-[#c9daee] bg-white px-2 py-0.5 text-[11px] font-medium text-[#0754ca] hover:bg-[#e5f2fd] cursor-pointer"
                        >
                          <PlusIcon className="size-3" />
                          {code}
                        </button>
                      )
                    })}
                  </div>
                )}

                {draft.complianceStandards.length > 0 && (
                  <div className="rounded-md border divide-y divide-border overflow-hidden">
                    {draft.complianceStandards.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex flex-col gap-3 p-3 lg:grid lg:grid-cols-12 lg:items-center bg-white"
                      >
                        <div className="lg:col-span-3 flex items-center gap-2">
                          <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold">
                            {rec.family}
                          </span>
                          <span className="text-sm font-medium text-foreground tabular-nums">
                            {rec.code}
                          </span>
                        </div>

                        <div className="lg:col-span-2">
                          <Select
                            value={rec.status}
                            onValueChange={(v) =>
                              handleUpdateCompliance(rec.id, {
                                status: v as ComplianceVerificationStatus,
                              })
                            }
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Pending">Pending</SelectItem>
                              <SelectItem value="Verified">Verified</SelectItem>
                              <SelectItem value="Expired">Expired</SelectItem>
                              <SelectItem value="Not Applicable">
                                Not Applicable
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="lg:col-span-3">
                          <Input
                            value={rec.referenceCode ?? ""}
                            onChange={(e) =>
                              handleUpdateCompliance(rec.id, {
                                referenceCode: e.target.value,
                              })
                            }
                            placeholder="Certificate / ref #"
                            className="h-8 text-xs tabular-nums"
                          />
                        </div>

                        <div className="lg:col-span-3">
                          <Select
                            value={rec.linkedDocumentId || "none"}
                            onValueChange={(v) =>
                              handleUpdateCompliance(rec.id, {
                                linkedDocumentId: v === "none" ? undefined : v,
                              })
                            }
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="Link supporting doc..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No document linked</SelectItem>
                              {draft.documents.map((doc) => (
                                <SelectItem key={doc.id} value={doc.id}>
                                  {doc.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="lg:col-span-1 flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => handleRemoveCompliance(rec.id)}
                            aria-label={`Remove standard ${rec.code}`}
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Select
                    value={newComplianceFamily}
                    onValueChange={(v) =>
                      setNewComplianceFamily(v as CertificationStandard)
                    }
                  >
                    <SelectTrigger className="h-9 w-36 shrink-0">
                      <SelectValue placeholder="Standard..." />
                    </SelectTrigger>
                    <SelectContent>
                      {CERTIFICATION_STANDARDS.map((fam) => (
                        <SelectItem key={fam} value={fam}>
                          {fam}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={newComplianceCode}
                    onChange={(e) => setNewComplianceCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleAddComplianceRecord(
                          newComplianceFamily,
                          newComplianceCode
                        )
                      }
                    }}
                    placeholder="Add standard code (e.g., ANSI Z89.1-2014)..."
                    className="h-9 flex-1 max-w-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleAddComplianceRecord(
                        newComplianceFamily,
                        newComplianceCode
                      )
                    }
                    className="h-9 whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="size-3.5" />
                    Add standard
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Additional Specifications (unstandardized notes — excluded from comparison & search filters) */}
            <Card>
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="font-heading text-base font-semibold">
                    Additional Specifications
                  </CardTitle>
                  <CardDescription>
                    Product-specific notes outside the standard template. Excluded from comparison tables and search filters by default — promote recurring entries to the Attribute Library.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddAdditionalSpec}
                  className="whitespace-nowrap shrink-0"
                >
                  <PlusIcon className="size-3.5" />
                  Add Row
                </Button>
              </CardHeader>
              <CardContent>
                {draft.additionalSpecs.length === 0 ? (
                  <p className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
                    No unstandardized additional specifications recorded.
                  </p>
                ) : (
                  <KeyValueList>
                    {draft.additionalSpecs.map((item) => (
                      <div key={item.id} className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <KeyValueRow
                            name={item.label}
                            onNameChange={(val) =>
                              handleUpdateAdditionalSpec(item.id, {
                                label: val,
                              })
                            }
                            namePlaceholder="Custom label"
                            nameAriaLabel="Additional specification label"
                            value={item.value}
                            onValueChange={(val) =>
                              handleUpdateAdditionalSpec(item.id, {
                                value: val,
                              })
                            }
                            valuePlaceholder="Value"
                            valueAriaLabel="Additional specification value"
                            onDelete={() =>
                              handleRemoveAdditionalSpec(item.id)
                            }
                            deleteAriaLabel={`Remove ${item.label || "row"}`}
                          />
                        </div>
                        {onSaveAttribute && item.label.trim() && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 text-xs whitespace-nowrap shrink-0"
                            onClick={() => setPromotingAdditional(item)}
                            title="Promote to shared Attribute Library"
                          >
                            <ArrowUpRightIcon className="size-3.5" />
                            Promote
                          </Button>
                        )}
                      </div>
                    ))}
                  </KeyValueList>
                )}
              </CardContent>
            </Card>
          </TabsContent>

        {/* TAB 3: OPTIONS & CONFIGURATOR */}
        <TabsContent value="options" className="mt-2 flex flex-col gap-6 min-w-0">
          <TabDescription className="-mb-2">
            Variant attributes, part-number rules, and interactive SKU options.
          </TabDescription>
          <ConfiguratorBuilder
            value={draft.configurator}
            baseSku={draft.sku}
            productModel={draft.model}
            onChange={(next) =>
              setDraft((prev) => ({
                ...prev,
                configurator: next,
              }))
            }
          />
        </TabsContent>

        {/* TAB 4: SPARE PARTS & COMPATIBILITY */}
        <TabsContent value="interop" className="mt-2 flex flex-col gap-6">
          <TabDescription className="-mb-2">
            Link replacement components and compatible companion products.
          </TabDescription>
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="font-heading text-base font-semibold">
                    Spare Parts & Replacement Components
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Powers the Spare Parts & Accessories sections on product-detail.html.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddSparePartOpen(true)}
                  className="whitespace-nowrap shrink-0 self-start"
                >
                  <PlusIcon className="size-4" />
                  Add part
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-32">Part #</TableHead>
                      <TableHead>Component Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Compatible With</TableHead>
                      <TableHead className="w-24 text-center">Available</TableHead>
                      <TableHead className="w-12 text-right">Remove</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {draft.spareParts.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center text-xs text-muted-foreground py-8"
                        >
                          No spare parts linked yet. Click &quot;Add part&quot; to register a component.
                        </TableCell>
                      </TableRow>
                    ) : (
                      draft.spareParts.map((part) => (
                        <TableRow key={part.id}>
                          <TableCell className="text-xs tabular-nums">
                            {part.partNumber}
                          </TableCell>
                          <TableCell className="text-sm font-medium">
                            {part.name}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {part.role}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {part.compatibility}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex justify-center">
                              <Switch
                                checked={part.available}
                                onCheckedChange={(checked) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    spareParts: prev.spareParts.map((sp) =>
                                      sp.id === part.id
                                        ? { ...sp, available: checked }
                                        : sp
                                    ),
                                  }))
                                }
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Remove ${part.name}`}
                              onClick={() =>
                                setPendingRemoval({
                                  title: "Remove spare part?",
                                  description: (
                                    <>
                                      Remove{" "}
                                      <span className="font-semibold text-[#081b49]">
                                        {part.name}
                                      </span>{" "}
                                      ({part.partNumber}) from this product&apos;s spare parts list?
                                    </>
                                  ),
                                  confirmLabel: "Remove spare part",
                                  onConfirm: () =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      spareParts: prev.spareParts.filter(
                                        (sp) => sp.id !== part.id
                                      ),
                                    })),
                                })
                              }
                            >
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <span>Compatible interoperable products</span>
                <TabCount count={draft.compatibleProducts.length} />
              </CardTitle>
              <CardDescription>
                Link cross-category PPE (eye, face, hearing protection) verified to mount or work with this product.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Select
                  value={compatProductId}
                  onValueChange={setCompatProductId}
                >
                  <SelectTrigger className="flex-1 max-w-md">
                    <SelectValue placeholder="Select catalog product to link..." />
                  </SelectTrigger>
                  <SelectContent>
                    {compatibleCandidates.map((cand) => (
                      <SelectItem key={cand.id} value={cand.id}>
                        {cand.manufacturer} {cand.name} ({cand.model})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!compatProductId}
                  onClick={handleAddCompatibleProduct}
                  className="h-10 px-3.5 whitespace-nowrap shrink-0"
                >
                  <PlusIcon className="size-4" />
                  Link compatible product
                </Button>
              </div>

              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>OEM</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="w-12 text-right">Unlink</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {draft.compatibleProducts.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="text-center text-xs text-muted-foreground py-8"
                        >
                          No compatible products linked yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      draft.compatibleProducts.map((cp) => (
                        <TableRow key={cp.id}>
                          <TableCell className="text-sm font-medium">
                            {cp.manufacturer}
                          </TableCell>
                          <TableCell className="tabular-nums text-xs text-muted-foreground">
                            {cp.model}
                          </TableCell>
                          <TableCell className="text-sm">{cp.name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {cp.category}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Unlink ${cp.manufacturer} ${cp.model}`}
                              onClick={() =>
                                setPendingRemoval({
                                  title: "Unlink compatible product?",
                                  description: `Unlink "${cp.manufacturer} ${cp.name} (${cp.model})" from ${draft.name}? The linked product itself will remain in the catalog.`,
                                  confirmLabel: "Unlink product",
                                  onConfirm: () =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      compatibleProducts:
                                        prev.compatibleProducts.filter(
                                          (item) => item.id !== cp.id
                                        ),
                                    })),
                                })
                              }
                            >
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: MEDIA, DOCS & TRAINING */}
        <TabsContent value="docs" className="mt-2 flex flex-col gap-5">
          <TabDescription>
            Product photos, downloadable files, use cases, and linked training.
          </TabDescription>
          <div className="flex justify-start min-w-0">
            <SecondarySegmentedControl<MediaSectionTab>
              ariaLabel="Media, docs & training sections"
              value={mediaSection}
              onValueChange={setMediaSection}
              options={[
                {
                  value: "photos",
                  label: "Photos",
                  count: draft.photos.length,
                },
                {
                  value: "documents",
                  label: "Documents",
                  count: draft.documents.length,
                },
                {
                  value: "applications",
                  label: "Applications",
                  count: draft.applications.length,
                },
                {
                  value: "training",
                  label: "Training",
                  count: inheritedTrainingLinks.length,
                },
              ]}
            />
          </div>

          {mediaSection === "photos" && (
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="font-heading text-base font-semibold">
                    Product photo gallery
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Product imagery and packshots rendered in the gallery and downloadable from product-detail.html.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddPhotoOpen(true)}
                  className="whitespace-nowrap shrink-0 self-start"
                >
                  <PlusIcon className="size-4" />
                  Add photo
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {draft.photos.length === 0 ? (
                <div className="rounded-md border border-dashed py-8 text-center text-xs text-muted-foreground">
                  No gallery photos added yet. Click &quot;Add photo&quot; to upload product imagery.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {draft.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="flex flex-col justify-between rounded-md border overflow-hidden"
                    >
                      <div className="relative flex h-36 items-center justify-center bg-muted/40 border-b">
                        {photo.url ? (
                          <img
                            src={photo.url}
                            alt={photo.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain p-2"
                            loading="lazy"
                          />
                        ) : (
                          <ImageIcon className="size-8 text-muted-foreground/50" />
                        )}
                      </div>
                      <div className="flex flex-col gap-2 p-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium truncate">
                              {photo.title}
                            </span>
                            {photo.isPrimary && (
                              <span className="text-[11px] font-medium text-foreground shrink-0">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                            {photo.dimensions} · {photo.format}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs leading-none"
                            disabled={photo.isPrimary}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                photos: prev.photos.map((p) => ({
                                  ...p,
                                  isPrimary: p.id === photo.id,
                                })),
                              }))
                            }
                          >
                            <StarIcon className="size-3" />
                            {photo.isPrimary ? "Primary" : "Set Primary"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setPendingRemoval({
                                title: "Remove photo?",
                                description: (
                                  <>
                                    Remove{" "}
                                    <span className="inline-block rounded bg-[var(--surface-tint)] px-1.5 py-0.5 font-semibold text-[#081b49] border border-[var(--border-subtle)]">
                                      {photo.title}
                                    </span>{" "}
                                    from the Product Photo Gallery?
                                    {photo.isPrimary
                                      ? " Another photo should be marked as primary afterward."
                                      : ""}
                                  </>
                                ),
                                confirmLabel: "Remove photo",
                                onConfirm: () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    photos: prev.photos.filter(
                                      (p) => p.id !== photo.id
                                    ),
                                  })),
                              })
                            }
                            aria-label={`Remove ${photo.title}`}
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {mediaSection === "documents" && (
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="font-heading text-base font-semibold">
                    Technical Documents & Certifications
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Files downloadable from the Documents tab on product-detail.html.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddDocOpen(true)}
                  className="whitespace-nowrap shrink-0 self-start"
                >
                  <PlusIcon className="size-4" />
                  Add document
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document Title</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Format</TableHead>
                      <TableHead className="text-right">Size</TableHead>
                      <TableHead className="text-right">Updated</TableHead>
                      <TableHead className="w-12 text-right">Remove</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {draft.documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="text-sm font-medium">
                          {doc.title}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {doc.docType}
                        </TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {doc.format}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                          {doc.size}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                          {doc.updatedAt}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            aria-label={`Remove ${doc.title}`}
                            onClick={() =>
                              setPendingRemoval({
                                title: "Remove document?",
                                description: (
                                  <>
                                    Detach{" "}
                                    <span className="font-semibold text-[#081b49]">
                                      {doc.title}
                                    </span>{" "}
                                    ({doc.format}) from this product?
                                  </>
                                ),
                                confirmLabel: "Remove document",
                                onConfirm: () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    documents: prev.documents.filter(
                                      (d) => d.id !== doc.id
                                    ),
                                  })),
                              })
                            }
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          )}

          {mediaSection === "applications" && (
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="font-heading text-base font-semibold">
                      Applications & Work Environments
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      Workplace scenarios displayed in the Applications tab.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAddApplicationOpen(true)}
                    className="whitespace-nowrap shrink-0 self-start"
                  >
                    <PlusIcon className="size-4" />
                    Add application
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {draft.applications.length === 0 ? (
                  <div className="rounded-md border border-dashed py-8 text-center text-xs text-muted-foreground">
                    No workplace applications added yet. Click &quot;Add application&quot; to list a scenario.
                  </div>
                ) : (
                  <div className="flex flex-col divide-y divide-border">
                    {draft.applications.map((app, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <span className="text-sm">{app}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-destructive"
                          aria-label={`Remove ${app}`}
                          onClick={() =>
                            setPendingRemoval({
                              title: "Remove application?",
                              description: (
                                <>
                                  Remove{" "}
                                  <span className="font-semibold text-[#081b49]">
                                    {app}
                                  </span>{" "}
                                  from Applications &amp; Work Environments?
                                </>
                              ),
                              confirmLabel: "Remove application",
                              onConfirm: () =>
                                setDraft((prev) => ({
                                  ...prev,
                                  applications: prev.applications.filter(
                                    (_, i) => i !== idx
                                  ),
                                })),
                            })
                          }
                        >
                          <Trash2Icon className="size-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {mediaSection === "training" && (
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="font-heading text-base font-semibold">
                      Linked training cards
                    </CardTitle>
                    <CardDescription className="mt-0.5 tabular-nums">
                      Automatically inherited from {draft.category} ·{" "}
                      {
                        inheritedTrainingLinks.filter(
                          (l) => l.status === "Active"
                        ).length
                      }{" "}
                      active.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAddTrainingOpen(true)}
                    className="whitespace-nowrap shrink-0 self-start"
                  >
                    <PlusIcon className="size-4" />
                    Add training link
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {inheritedTrainingLinks.length === 0 ? (
                  <div className="rounded-md border border-dashed px-3 py-5 text-center text-xs text-muted-foreground">
                    No external training cards are linked to {draft.category} yet.
                  </div>
                ) : (
                  <div className="rounded-md border divide-y divide-border">
                    {inheritedTrainingLinks.map((link) => {
                      const href = normalizeExternalUrl(link.externalUrl)
                      return (
                        <div
                          key={link.id}
                          className="flex items-start justify-between gap-3 px-3 py-2.5"
                        >
                          <div className="flex flex-col min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-medium text-foreground truncate">
                                {link.title}
                              </span>
                              {link.durationLabel && (
                                <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
                                  · {link.durationLabel}
                                </span>
                              )}
                            </div>
                            {href && (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-[var(--text-link)] hover:underline truncate mt-0.5 w-fit max-w-full"
                              >
                                <span className="truncate">
                                  {formatDisplayUrl(link.externalUrl)}
                                </span>
                                <ExternalLinkIcon className="size-3 shrink-0" />
                              </a>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 mt-0.5">
                            <StatusIndicator status={link.status} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {onManageTrainingLinks && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={onManageTrainingLinks}
                      className="group inline-flex items-center justify-center gap-1 text-xs leading-none font-semibold text-[var(--text-link)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Manage training links</span>
                      <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </form>

    <AddProductPhotoDialog
      open={addPhotoOpen}
      onOpenChange={setAddPhotoOpen}
      hasExistingPhotos={draft.photos.length > 0}
      onSubmit={handleAddPhoto}
    />

    <AddProductDocumentDialog
      open={addDocOpen}
      onOpenChange={setAddDocOpen}
      onSubmit={handleAddDocument}
    />

    <AddProductTrainingDialog
      open={addTrainingOpen}
      onOpenChange={setAddTrainingOpen}
      categoryName={draft.category}
      existingTrainingLinks={trainingLinks}
      onSubmit={handleAddTrainingLink}
    />

    <AddProductApplicationDialog
      open={addApplicationOpen}
      onOpenChange={setAddApplicationOpen}
      onSubmit={(application) => {
        setDraft((prev) => ({
          ...prev,
          applications: [...prev.applications, application],
        }))
        toast.success(`Added application "${application}"`)
      }}
    />

    <AddProductSparePartDialog
      open={addSparePartOpen}
      onOpenChange={setAddSparePartOpen}
      defaultCompatibility={draft.model}
      onSubmit={handleAddSparePart}
    />

    <ConfirmRemoveDialog
      open={pendingRemoval !== null}
      onOpenChange={(open) => {
        if (!open) setPendingRemoval(null)
      }}
      title={pendingRemoval?.title ?? "Remove item?"}
      description={pendingRemoval?.description ?? ""}
      confirmLabel={pendingRemoval?.confirmLabel ?? "Remove"}
      onConfirm={() => {
        pendingRemoval?.onConfirm()
        setPendingRemoval(null)
      }}
    />

    <Dialog
      open={pendingClassification !== null}
      onOpenChange={(open) => {
        if (!open) setPendingClassification(null)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold flex items-center gap-2">
            <AlertTriangleIcon className="size-4.5 text-[var(--status-warning-fg,#9a6700)]" />
            <span>Change product classification?</span>
          </DialogTitle>
          <DialogDescription>
            Updating this classification changes the active specification template from{" "}
            <span className="font-medium text-foreground">
              {activeTemplate?.name ?? "None (Unassigned)"}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {classificationDiff?.nextTemplate?.name ?? "None (Unassigned)"}
            </span>
            . Existing product values are never deleted.
          </DialogDescription>
        </DialogHeader>

        {classificationDiff && (
          <div className="space-y-3 py-1 text-sm">
            {classificationDiff.retained.length > 0 && (
              <div className="rounded-md border border-[var(--border-subtle)] bg-muted/30 p-3 space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Retained shared attributes ({classificationDiff.retained.length})
                </p>
                <p className="text-xs text-muted-foreground">
                  {classificationDiff.retained.map((a) => a.name).join(", ")}
                </p>
              </div>
            )}

            {classificationDiff.incompatible.length > 0 && (
              <div className="rounded-md border border-[#f2dc84] bg-[#fef9e2] p-3 space-y-1">
                <p className="text-xs font-semibold text-[#6b4e00]">
                  Preserved off-template values ({classificationDiff.incompatible.length})
                </p>
                <p className="text-xs text-[#6b4e00]">
                  {classificationDiff.incompatible.map((a) => a.name).join(", ")} — kept intact under Preserved Values so no data is lost.
                </p>
              </div>
            )}

            {classificationDiff.newlyRequired.length > 0 && (
              <div className="rounded-md border border-[#bedaf5] bg-[#eef6fe] p-3 space-y-1">
                <p className="text-xs font-semibold text-[#081b49]">
                  Newly required attributes ({classificationDiff.newlyRequired.length})
                </p>
                <p className="text-xs text-[#081b49]/80">
                  {classificationDiff.newlyRequired.map((a) => a.name).join(", ")} — required before publishing.
                </p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setPendingClassification(null)}
          >
            Cancel
          </Button>
          <Button type="button" onClick={applyPendingClassification}>
            Apply change
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AttributeDrawer
      open={promotingAdditional !== null}
      onOpenChange={(open) => {
        if (!open) setPromotingAdditional(null)
      }}
      mode="create"
      initialName={promotingAdditional?.label ?? ""}
      attributes={attributes}
      templates={templates}
      products={allProducts}
      onSave={(created) => {
        if (!promotingAdditional) return
        const raw = promotingAdditional.value.trim()
        let parsed: SpecAttributeValue = raw
        if (created.inputType === "number") {
          const n = Number(raw.replace(/[^\d.-]/g, ""))
          parsed = raw !== "" && Number.isFinite(n) ? n : ""
        } else if (created.inputType === "boolean") {
          const lower = raw.toLowerCase()
          parsed = lower === "true" || lower === "yes" || lower === "1"
        } else if (created.inputType === "multiselect") {
          parsed = raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        }
        onSaveAttribute?.(created, true)
        setDraft((prev) => ({
          ...prev,
          specValues: {
            ...prev.specValues,
            [created.id]: parsed,
          },
          additionalSpecs: prev.additionalSpecs.filter(
            (row) => row.id !== promotingAdditional.id
          ),
        }))
        setPromotingAdditional(null)
        toast.success(
          `Promoted "${created.name}" to the Attribute Library. Add it to a template to enable comparison and filtering.`
        )
      }}
    />
    </>
  )
}

/* ==================== DIALOG: ADD SPARE PART ==================== */

function AddProductSparePartDialog({
  open,
  onOpenChange,
  defaultCompatibility,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultCompatibility: string
  onSubmit: (payload: {
    partNumber: string
    name: string
    role: string
    compatibility: string
    available: boolean
  }) => void
}) {
  const [partNumber, setPartNumber] = React.useState("")
  const [name, setName] = React.useState("")
  const [role, setRole] = React.useState("")
  const [compatibility, setCompatibility] = React.useState("")
  const [available, setAvailable] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setPartNumber("")
      setName("")
      setRole("")
      setCompatibility("")
      setAvailable(false)
    }
  }, [open])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedNumber = partNumber.trim()
    const trimmedName = name.trim()
    if (!trimmedNumber || !trimmedName) {
      toast.error("Enter both a part number and component name")
      return
    }
    onSubmit({
      partNumber: trimmedNumber,
      name: trimmedName,
      role: role.trim() || "Replacement part",
      compatibility: compatibility.trim() || defaultCompatibility,
      available,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add part</DialogTitle>
          <DialogDescription>
            Register a replacement component or accessory linked to this product.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-part-number">Part number</Label>
              <Input
                id="modal-part-number"
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                placeholder="e.g., X5-SUS-6PT"
                className="tabular-nums"
                autoFocus
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-part-name">Component name</Label>
              <Input
                id="modal-part-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., 6-point suspension harness"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-part-role">Role (optional)</Label>
              <Input
                id="modal-part-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Replacement part"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-part-compat">
                Compatible with (optional)
              </Label>
              <Input
                id="modal-part-compat"
                value={compatibility}
                onChange={(e) => setCompatibility(e.target.value)}
                placeholder="e.g., X5000 series"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-slate-900">
                Available
              </span>
              <span className="text-xs text-slate-500">
                Show this part as currently available for ordering.
              </span>
            </div>
            <Switch checked={available} onCheckedChange={setAvailable} />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add part</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== DIALOG: ADD APPLICATION ==================== */

function AddProductApplicationDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (application: string) => void
}) {
  const [value, setValue] = React.useState("")

  React.useEffect(() => {
    if (open) {
      setValue("")
    }
  }, [open])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error("Enter a workplace application")
      return
    }
    onSubmit(trimmed)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add application</DialogTitle>
          <DialogDescription>
            Add a workplace scenario or environment displayed in the Applications tab.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-application-name">
              Application or work environment
            </Label>
            <Input
              id="modal-application-name"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="e.g., Confined space maintenance & tank entry"
              autoFocus
              required
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add application</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== HELPERS ==================== */

const MAX_PHOTO_FILE_BYTES = 15 * 1024 * 1024
const MIN_PHOTO_LONGEST_EDGE_PX = 800
const RECOMMENDED_PHOTO_LONGEST_EDGE_PX = 2000
const MAX_DOC_FILE_BYTES = 20 * 1024 * 1024

const PRODUCT_DOC_TYPES: ProductDocumentLink["docType"][] = [
  "Technical Datasheet",
  "User Manual",
  "Certification",
  "Product Brochure",
  "Technical Drawing",
  "Care & Maintenance Guide",
  "Declaration of Conformity",
]

function formatUploadFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024))
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`
}

function detectPhotoFormat(fileName: string): ProductPhoto["format"] {
  const ext = fileName.split(".").pop()?.toLowerCase()
  if (ext === "jpg" || ext === "jpeg") return "JPG"
  if (ext === "webp") return "WEBP"
  return "PNG"
}

function detectDocumentFormat(fileName: string): ProductDocumentLink["format"] {
  const ext = fileName.split(".").pop()?.toLowerCase()
  return ext === "doc" || ext === "docx" ? "DOCX" : "PDF"
}

function getNextTrainingLinkId(existing: TrainingLinkRecord[]): string {
  const maxNum = existing.reduce((max, item) => {
    const match = item.id.match(/(\d+)$/)
    return match ? Math.max(max, Number.parseInt(match[1], 10)) : max
  }, 0)
  return `TRN-${String(maxNum + 1).padStart(2, "0")}`
}

/* ==================== DIALOG: ADD PRODUCT PHOTO ==================== */

function AddProductPhotoDialog({
  open,
  onOpenChange,
  hasExistingPhotos,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  hasExistingPhotos: boolean
  onSubmit: (payload: {
    title: string
    dimensions: string
    format: ProductPhoto["format"]
    url: string
    isPrimary: boolean
  }) => void
}) {
  const [title, setTitle] = React.useState("")
  const [dimensions, setDimensions] = React.useState("")
  const [format, setFormat] = React.useState<ProductPhoto["format"] | "">("")
  const [assetUrl, setAssetUrl] = React.useState("")
  const [setPrimary, setSetPrimary] = React.useState(false)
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
      setTitle("")
      setDimensions("")
      setFormat("")
      setAssetUrl("")
      setSetPrimary(false)
      setSelectedFile(null)
      setUploadError(null)
      setIsDragging(false)
    }
  }, [open, hasExistingPhotos])

  function processFile(file: File | undefined) {
    if (!file) return
    setUploadError(null)

    const ext = file.name.split(".").pop()?.toLowerCase()
    const isPngOrJpg =
      file.type === "image/png" ||
      file.type === "image/jpeg" ||
      ext === "png" ||
      ext === "jpg" ||
      ext === "jpeg"
    if (!isPngOrJpg) {
      setUploadError("Unsupported file format. Please upload a PNG or JPG image.")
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
        setUploadError("Could not inspect image dimensions. Please try another file.")
      }
      probe.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error("Enter a photo title")
      return
    }
    if (uploadError) {
      toast.error(uploadError)
      return
    }
    onSubmit({
      title: trimmedTitle,
      dimensions: dimensions.trim() || "2000 × 2000 px",
      format: format || "PNG",
      url: selectedFile?.dataUrl || assetUrl.trim(),
      isPrimary: setPrimary,
    })
    onOpenChange(false)
  }

  const isBelowRecommended =
    selectedFile !== null &&
    selectedFile.longestEdge >= MIN_PHOTO_LONGEST_EDGE_PX &&
    selectedFile.longestEdge < RECOMMENDED_PHOTO_LONGEST_EDGE_PX

  const isRecommendedOrAbove =
    selectedFile !== null &&
    selectedFile.longestEdge >= RECOMMENDED_PHOTO_LONGEST_EDGE_PX

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add photo</DialogTitle>
          <DialogDescription>
            Upload product imagery or link an existing asset URL for the gallery.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-photo-title">Photo title</Label>
            <Input
              id="modal-photo-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Helmet — side profile"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Image file</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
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
                    {selectedFile.dataUrl ? (
                      <img
                        src={selectedFile.dataUrl}
                        alt={selectedFile.name}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImageIcon className="size-4 text-slate-400" />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {selectedFile.name}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {format} · {selectedFile.width} × {selectedFile.height} px · {selectedFile.size}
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
                  Original high-res photo · Recommended ≥ 2000 px · Min 800 px · PNG or JPG · Max 15 MB
                </p>
              </div>
            )}

            {uploadError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertCircleIcon className="size-4 shrink-0 mt-0.5 text-red-600" />
                <span>{uploadError}</span>
              </div>
            )}

            {isBelowRecommended && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
              >
                <AlertTriangleIcon className="size-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Below recommended 2000 px — only download sizes smaller than the original will be offered (no upscaling).
                </span>
              </div>
            )}

            {isRecommendedOrAbove && (
              <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
                <CheckCircle2Icon className="size-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>
                  Meets recommended resolution — Web (1200 px), High resolution (1700 px), and Original download sizes available.
                </span>
              </div>
            )}
          </div>

          {!selectedFile && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-photo-url">Asset URL (optional)</Label>
              <Input
                id="modal-photo-url"
                value={assetUrl}
                onChange={(e) => setAssetUrl(e.target.value)}
                placeholder="https://example.com/product-image.png"
              />
            </div>
          )}

          <label
            htmlFor="modal-photo-primary"
            className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-0.5"
          >
            <Checkbox
              id="modal-photo-primary"
              checked={setPrimary}
              onCheckedChange={(checked) => setSetPrimary(checked === true)}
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
            <Button type="submit">Add photo</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== DIALOG: ADD PRODUCT DOCUMENT ==================== */

function AddProductDocumentDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: {
    title: string
    docType: ProductDocumentLink["docType"]
    format: ProductDocumentLink["format"]
    size: string
  }) => void
}) {
  const [title, setTitle] = React.useState("")
  const [docType, setDocType] = React.useState<
    ProductDocumentLink["docType"] | ""
  >("")
  const [selectedFile, setSelectedFile] = React.useState<{
    name: string
    format: ProductDocumentLink["format"]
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
    const format = detectDocumentFormat(file.name)
    setSelectedFile({
      name: file.name,
      format,
      size: formatUploadFileSize(file.size),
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
    onSubmit({
      title: trimmedTitle,
      docType,
      format: selectedFile?.format ?? "PDF",
      size: selectedFile?.size ?? "1.0 MB",
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add document</DialogTitle>
          <DialogDescription>
            Attach a datasheet, certification, manual, or maintenance guide to this product.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-doc-title">Document title</Label>
            <Input
              id="modal-doc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., ANSI Z89.1 Certificate"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Document type</Label>
            <Select
              value={docType}
              onValueChange={(v) =>
                setDocType(v as ProductDocumentLink["docType"])
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select document type..." />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_DOC_TYPES.map((type) => (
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
                      {selectedFile.format} · {selectedFile.size}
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
              Format and file size are detected automatically from the uploaded file.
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

/* ==================== DIALOG: ADD TRAINING LINK ==================== */

function AddProductTrainingDialog({
  open,
  onOpenChange,
  categoryName,
  existingTrainingLinks,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categoryName: string
  existingTrainingLinks: TrainingLinkRecord[]
  onSubmit: (link: TrainingLinkRecord) => void
}) {
  const [title, setTitle] = React.useState("")
  const [externalUrl, setExternalUrl] = React.useState("")
  const [durationLabel, setDurationLabel] = React.useState("")
  const [summary, setSummary] = React.useState("")
  const [status, setStatus] = React.useState<TrainingLinkStatus | "">("")

  React.useEffect(() => {
    if (open) {
      setTitle("")
      setExternalUrl("")
      setDurationLabel("")
      setSummary("")
      setStatus("")
    }
  }, [open])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error("Enter a training title")
      return
    }
    const normalizedUrl = normalizeExternalUrl(externalUrl.trim())
    if (!normalizedUrl) {
      toast.error("Enter a valid external URL")
      return
    }
    if (!status) {
      toast.error("Select a status")
      return
    }
    onSubmit({
      id: getNextTrainingLinkId(existingTrainingLinks),
      title: trimmedTitle,
      summary: summary.trim(),
      externalUrl: normalizedUrl,
      durationLabel: durationLabel.trim() || undefined,
      thumbnailSource: "fallback",
      status,
      pinToHomepage: false,
      linkedCategoryNames: [categoryName],
      updatedAt: "Just now",
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add training link</DialogTitle>
          <DialogDescription>
            Register an external course or safety module linked to {categoryName}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-training-title">Training title</Label>
            <Input
              id="modal-training-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Proper Fit & Daily Inspection"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-training-url">External URL</Label>
            <div className="relative">
              <Link2Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="modal-training-url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://training.example.com/module"
                className="pl-9"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="modal-training-duration">
                Duration label (optional)
              </Label>
              <Input
                id="modal-training-duration"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="e.g., 30 min · Foundational"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as TrainingLinkStatus)}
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

          <div className="flex flex-col gap-2">
            <Label htmlFor="modal-training-summary">Summary (optional)</Label>
            <Textarea
              id="modal-training-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief overview of what workers will learn."
              rows={3}
            />
          </div>

          <p className="text-xs text-slate-500">
            This training card will be automatically linked to {categoryName}.
          </p>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add training link</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
