import * as React from "react"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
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
  VEZAONE_CATEGORIES,
  VEZAONE_INDUSTRIES,
  VEZAONE_LIFECYCLE_OPTIONS,
  VEZAONE_MANUFACTURERS,
  VEZAONE_STANDARDS,
  type ProductDocumentLink,
  type ProductLifecycleStatus,
  type ProductPhoto,
  type SpecGroup,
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
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { ConfiguratorBuilder } from "@/src/vezaone/ConfiguratorBuilder"
import { KeyValueList, KeyValueRow } from "@/src/vezaone/KeyValueRow"
import { SecondarySegmentedControl } from "@/src/vezaone/SecondarySegmentedControl"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

type MediaSectionTab = "photos" | "documents" | "applications" | "training"

interface ProductDetailEditorProps {
  product: VezaOneProduct
  allProducts: VezaOneProduct[]
  trainingLinks?: TrainingLinkRecord[]
  onBack: () => void
  onSave: (updated: VezaOneProduct) => void
  onDelete: (id: string) => void
  onManageTrainingLinks?: () => void
  onAddTrainingLink?: (link: TrainingLinkRecord) => void
}

export function ProductDetailEditor({
  product,
  allProducts,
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
    setAddSparePartOpen(false)
    setAddPhotoOpen(false)
    setAddDocOpen(false)
    setAddTrainingOpen(false)
    setAddApplicationOpen(false)
    setPendingRemoval(null)
  }, [product])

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

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    onSave({
      ...draft,
      updatedAt: "Just now",
    })
  }

  function updateSpecEntry(
    groupName: SpecGroup["group"],
    entryId: string,
    field: "label" | "value",
    val: string
  ) {
    setDraft((prev) => ({
      ...prev,
      specGroups: prev.specGroups.map((g) =>
        g.group === groupName
          ? {
              ...g,
              items: g.items.map((item) =>
                item.id === entryId ? { ...item, [field]: val } : item
              ),
            }
          : g
      ),
    }))
  }

  function addSpecEntry(groupName: SpecGroup["group"]) {
    setDraft((prev) => ({
      ...prev,
      specGroups: prev.specGroups.map((g) =>
        g.group === groupName
          ? {
              ...g,
              items: [
                ...g.items,
                {
                  id: `spec-${Date.now()}`,
                  label: "New attribute",
                  value: "",
                },
              ],
            }
          : g
      ),
    }))
  }

  function removeSpecEntry(groupName: SpecGroup["group"], entryId: string) {
    setDraft((prev) => ({
      ...prev,
      specGroups: prev.specGroups.map((g) =>
        g.group === groupName
          ? { ...g, items: g.items.filter((item) => item.id !== entryId) }
          : g
      ),
    }))
  }

  function toggleStandard(std: string) {
    setDraft((prev) => {
      const exists = prev.standards.includes(std)
      return {
        ...prev,
        standards: exists
          ? prev.standards.filter((s) => s !== std)
          : [...prev.standards, std],
      }
    })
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

  return (
    <>
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      {/* Top Drill-Down Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Catalog & Specs", onClick: onBack },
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
            Overview & identity
          </TabsTrigger>
          <TabsTrigger value="specs" className="whitespace-nowrap shrink-0">
            <span>Specifications</span>
            <TabCount
              count={draft.specGroups.reduce((s, g) => s + g.items.length, 0)}
            />
          </TabsTrigger>
          <TabsTrigger value="options" className="whitespace-nowrap shrink-0">
            Options & configurator
          </TabsTrigger>
          <TabsTrigger value="interop" className="whitespace-nowrap shrink-0">
            <span>Spare parts & compatibility</span>
            <TabCount
              count={draft.spareParts.length + draft.compatibleProducts.length}
            />
          </TabsTrigger>
          <TabsTrigger value="docs" className="whitespace-nowrap shrink-0">
            <span>Media, docs & training</span>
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
        <TabsContent value="overview" className="mt-4 flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="font-heading text-base font-semibold">
                  Product Identification
                </CardTitle>
                <CardDescription>
                  Core fields displayed in the header and identification table on product-detail.html.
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label>Category</Label>
                    <Select
                      value={draft.category}
                      onValueChange={(v) =>
                        setDraft((prev) => ({ ...prev, category: v }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VEZAONE_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="det-type">Product Type</Label>
                    <Input
                      id="det-type"
                      value={draft.productType}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          productType: e.target.value,
                        }))
                      }
                      required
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
                      Highlight this product in the Featured Products section on the VezaOne homepage.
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

          {/* Key Specifications highlight grid */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="font-heading text-base font-semibold">
                  Key Specifications Summary
                </CardTitle>
                <CardDescription>
                  At-a-glance highlight attributes rendered in the Overview Key Specifications grid on product-detail.html.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    keySpecs: [
                      ...prev.keySpecs,
                      {
                        id: `ks-${Date.now()}`,
                        label: "Attribute",
                        value: "",
                      },
                    ],
                  }))
                }
                className="whitespace-nowrap shrink-0"
              >
                <PlusIcon className="size-3.5" />
                Add Highlight
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
                {draft.keySpecs.map((ks) => (
                  <KeyValueRow
                    key={ks.id}
                    name={ks.label}
                    onNameChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        keySpecs: prev.keySpecs.map((item) =>
                          item.id === ks.id ? { ...item, label: val } : item
                        ),
                      }))
                    }
                    namePlaceholder="Attribute name"
                    nameAriaLabel="Key specification label"
                    value={ks.value}
                    onValueChange={(val) =>
                      setDraft((prev) => ({
                        ...prev,
                        keySpecs: prev.keySpecs.map((item) =>
                          item.id === ks.id ? { ...item, value: val } : item
                        ),
                      }))
                    }
                    valuePlaceholder="Attribute value"
                    valueAriaLabel="Key specification value"
                    deleteAriaLabel={`Remove ${ks.label || "key specification"}`}
                    onDelete={() =>
                      setPendingRemoval({
                        title: "Remove key specification?",
                        description: (
                          <>
                            Remove{" "}
                            <span className="font-semibold text-[#081b49]">
                              {ks.label || "this highlight"}
                            </span>{" "}
                            from the Key Specifications Summary?
                          </>
                        ),
                        confirmLabel: "Remove specification",
                        onConfirm: () =>
                          setDraft((prev) => ({
                            ...prev,
                            keySpecs: prev.keySpecs.filter(
                              (item) => item.id !== ks.id
                            ),
                          })),
                      })
                    }
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: SPECIFICATIONS */}
        <TabsContent value="specs" className="mt-4 flex flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-heading text-sm font-semibold">
                  Applicable compliance standards
                </span>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Standards filters matched in catalog search and displayed on product-detail.html.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                {VEZAONE_STANDARDS.map((std) => (
                  <label
                    key={std}
                    className="flex items-center gap-1.5 text-xs tabular-nums cursor-pointer"
                  >
                    <Checkbox
                      checked={draft.standards.includes(std)}
                      onCheckedChange={() => toggleStandard(std)}
                    />
                    <span>{std}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {draft.specGroups.map((group) => (
              <Card key={group.group}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <div>
                    <CardTitle className="font-heading text-base font-semibold">
                      {group.group}
                    </CardTitle>
                    <CardDescription className="tabular-nums">
                      {group.items.length} specification attributes
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addSpecEntry(group.group)}
                    className="whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="size-3.5" />
                    Add Row
                  </Button>
                </CardHeader>
                <CardContent>
                  <KeyValueList>
                    {group.items.map((item) => (
                      <KeyValueRow
                        key={item.id}
                        name={item.label}
                        onNameChange={(val) =>
                          updateSpecEntry(group.group, item.id, "label", val)
                        }
                        namePlaceholder="Attribute name"
                        nameAriaLabel="Specification attribute"
                        value={item.value}
                        onValueChange={(val) =>
                          updateSpecEntry(group.group, item.id, "value", val)
                        }
                        valuePlaceholder="Attribute value"
                        valueAriaLabel="Specification value"
                        deleteAriaLabel={`Remove ${item.label || "specification row"}`}
                        onDelete={() =>
                          setPendingRemoval({
                            title: "Remove specification row?",
                            description: (
                              <>
                                Remove{" "}
                                <span className="font-semibold text-[#081b49]">
                                  {item.label || "this attribute"}
                                </span>{" "}
                                from {group.group}?
                              </>
                            ),
                            confirmLabel: "Remove row",
                            onConfirm: () =>
                              removeSpecEntry(group.group, item.id),
                          })
                        }
                      />
                    ))}
                  </KeyValueList>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3: OPTIONS & CONFIGURATOR */}
        <TabsContent value="options" className="mt-4 flex flex-col gap-6 min-w-0">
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
        <TabsContent value="interop" className="mt-4 flex flex-col gap-6">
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
        <TabsContent value="docs" className="mt-3 flex flex-col gap-5">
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
  const [available, setAvailable] = React.useState(true)

  React.useEffect(() => {
    if (open) {
      setPartNumber("")
      setName("")
      setRole("")
      setCompatibility(defaultCompatibility)
      setAvailable(true)
    }
  }, [open, defaultCompatibility])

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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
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
  const [dimensions, setDimensions] = React.useState("2000 × 2000 px")
  const [format, setFormat] = React.useState<ProductPhoto["format"]>("PNG")
  const [assetUrl, setAssetUrl] = React.useState("")
  const [setPrimary, setSetPrimary] = React.useState(!hasExistingPhotos)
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
      setDimensions("2000 × 2000 px")
      setFormat("PNG")
      setAssetUrl("")
      setSetPrimary(!hasExistingPhotos)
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
      format,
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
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
  const [docType, setDocType] =
    React.useState<ProductDocumentLink["docType"]>("Technical Datasheet")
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
      setDocType("Technical Datasheet")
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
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
                <SelectValue />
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
  const [status, setStatus] = React.useState<TrainingLinkStatus>("Active")

  React.useEffect(() => {
    if (open) {
      setTitle("")
      setExternalUrl("")
      setDurationLabel("")
      setSummary("")
      setStatus("Active")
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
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
                  <SelectValue />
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
