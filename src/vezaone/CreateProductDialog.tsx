import * as React from "react"
import { AlertCircleIcon, CheckCircle2Icon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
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
import {
  VEZAONE_MANUFACTURERS,
  type StewardshipType,
} from "@/src/vezaone/catalog-data"
import {
  resolveEffectiveTemplate,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"
import type { TaxonomyCategory } from "@/src/vezaone/taxonomy-data"

export interface CreateProductPayload {
  manufacturer: string
  name: string
  model: string
  sku: string
  categoryId: string
  category: string
  subcategoryId: string
  subcategory: string
  productTypeId?: string
  productType: string
  stewardship: StewardshipType
}

interface CreateProductDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: TaxonomyCategory[]
  templates: SpecTemplate[]
  onCreate: (payload: CreateProductPayload) => void
}

export function CreateProductDialog({
  open,
  onOpenChange,
  categories,
  templates,
  onCreate,
}: CreateProductDialogProps) {
  const [manufacturer, setManufacturer] = React.useState<string>("")
  const [name, setName] = React.useState("")
  const [model, setModel] = React.useState("")
  const [sku, setSku] = React.useState("")
  const [categoryId, setCategoryId] = React.useState("")
  const [subcategoryId, setSubcategoryId] = React.useState("")
  const [productTypeId, setProductTypeId] = React.useState<string>("")
  const [stewardship, setStewardship] = React.useState<StewardshipType | "">("")

  React.useEffect(() => {
    if (open) {
      setManufacturer("")
      setName("")
      setModel("")
      setSku("")
      setCategoryId("")
      setSubcategoryId("")
      setProductTypeId("")
      setStewardship("")
    }
  }, [open])

  const selectedCategory = React.useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  )
  const selectedSubcategory = React.useMemo(
    () =>
      selectedCategory?.subcategories.find((s) => s.id === subcategoryId) ??
      null,
    [selectedCategory, subcategoryId]
  )
  const productTypes = selectedSubcategory?.productTypes ?? []
  const selectedProductType = React.useMemo(
    () => productTypes.find((pt) => pt.id === productTypeId) ?? null,
    [productTypes, productTypeId]
  )

  const resolved = React.useMemo(
    () =>
      resolveEffectiveTemplate(templates, categories, {
        categoryId,
        subcategoryId,
        productTypeId: productTypeId || undefined,
      }),
    [templates, categories, categoryId, subcategoryId, productTypeId]
  )

  function handleCategoryChange(nextCatId: string) {
    setCategoryId(nextCatId)
    setSubcategoryId("")
    setProductTypeId("")
  }

  function handleSubcategoryChange(nextSubId: string) {
    setSubcategoryId(nextSubId)
    setProductTypeId("")
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!manufacturer) {
      toast.error("Select an OEM")
      return
    }
    if (!stewardship) {
      toast.error("Select stewardship")
      return
    }
    if (!name.trim() || !model.trim() || !sku.trim()) {
      toast.error("Enter product name, model, and SKU")
      return
    }
    if (!selectedCategory || !selectedSubcategory) {
      toast.error("Select a category and subcategory")
      return
    }
    onCreate({
      manufacturer,
      name: name.trim(),
      model: model.trim(),
      sku: sku.trim(),
      categoryId: selectedCategory.id,
      category: selectedCategory.name,
      subcategoryId: selectedSubcategory.id,
      subcategory: selectedSubcategory.name,
      productTypeId: selectedProductType?.id,
      productType: selectedProductType?.name ?? selectedSubcategory.name,
      stewardship,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>New catalog product</DialogTitle>
          <DialogDescription>
            Products are created as Drafts. Select Category, Subcategory, and Product Type to automatically load the assigned specification template.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>OEM</Label>
              <Select value={manufacturer} onValueChange={setManufacturer}>
                <SelectTrigger>
                  <SelectValue placeholder="Select OEM..." />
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

            <div className="flex flex-col gap-1.5">
              <Label>Stewardship</Label>
              <Select
                value={stewardship}
                onValueChange={(v) => setStewardship(v as StewardshipType)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select stewardship..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VezaOne Managed">VezaOne Managed</SelectItem>
                  <SelectItem value="OEM Managed">OEM Managed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-prod-name">Product Name</Label>
            <Input
              id="new-prod-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., ABC Dry Chemical Extinguisher"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-prod-model">Model</Label>
              <Input
                id="new-prod-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g., B456"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-prod-sku">Part Number / SKU</Label>
              <Input
                id="new-prod-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g., AMX-B456-09"
                className="tabular-nums"
                required
              />
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={handleCategoryChange}>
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

            <div className="flex flex-col gap-1.5">
              <Label>Subcategory</Label>
              <Select
                value={subcategoryId}
                onValueChange={handleSubcategoryChange}
                disabled={!selectedCategory}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      selectedCategory
                        ? "Select subcategory..."
                        : "Select category first..."
                    }
                  />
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

          {productTypes.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <Label>Product Type</Label>
              <Select value={productTypeId} onValueChange={setProductTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select product type (optional)..." />
                </SelectTrigger>
                <SelectContent>
                  {productTypes.map((pt) => (
                    <SelectItem key={pt.id} value={pt.id}>
                      {pt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Auto-resolved Specification Template preview (no manual selector) */}
          <div
            className={`rounded-md border px-3.5 py-3 text-xs flex items-start gap-2.5 ${
              !selectedCategory || !selectedSubcategory
                ? "border-border bg-muted/30 text-muted-foreground"
                : resolved.template
                  ? "border-[#d6e4f7] bg-[#f4f8fe] text-[#1d3b66]"
                  : "border-amber-200 bg-amber-50/75 text-amber-900"
            }`}
          >
            {!selectedCategory || !selectedSubcategory ? (
              <div className="flex flex-col gap-0.5">
                <span className="font-medium text-foreground">
                  Specification template preview
                </span>
                <span className="text-[11px]">
                  Select a Category and Subcategory to preview the automatically assigned specification template.
                </span>
              </div>
            ) : resolved.template ? (
              <>
                <CheckCircle2Icon className="size-4 shrink-0 text-[#0754ca] mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold">
                    Auto-resolved template: {resolved.template.name}
                  </span>
                  <span className="text-[11px] opacity-90 tabular-nums">
                    {resolved.template.attributes.length} structured attributes ·{" "}
                    {
                      resolved.template.attributes.filter((a) => a.required)
                        .length
                    }{" "}
                    required before publishing (assigned via{" "}
                    {resolved.source === "productType"
                      ? "product type"
                      : "subcategory"}
                    ).
                  </span>
                </div>
              </>
            ) : (
              <>
                <AlertCircleIcon className="size-4 shrink-0 text-amber-600 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold">
                    Specification configuration pending
                  </span>
                  <span className="text-[11px] opacity-90">
                    No specification template is assigned to this subcategory or product type yet. You can save as a Draft and assign a template in Taxonomy → Specifications.
                  </span>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add as Draft</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
