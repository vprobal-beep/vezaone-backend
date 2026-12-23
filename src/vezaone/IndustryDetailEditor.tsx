import * as React from "react"
import {
  ImageIcon,
  SaveIcon,
  Trash2Icon,
  UploadIcon,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  slugifyTaxonomyName,
  type TaxonomyCategory,
  type TaxonomyIndustry,
} from "@/src/vezaone/taxonomy-data"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

interface IndustryDetailEditorProps {
  industry: TaxonomyIndustry
  categories: TaxonomyCategory[]
  onBack: () => void
  onSave: (updated: TaxonomyIndustry) => void
  onDelete: (id: string) => void
}

export function IndustryDetailEditor({
  industry,
  categories,
  onBack,
  onSave,
  onDelete,
}: IndustryDetailEditorProps) {
  const [draft, setDraft] = React.useState<TaxonomyIndustry>(industry)
  const [removeBannerOpen, setRemoveBannerOpen] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(industry)
  }, [industry])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim()) {
      toast.error("Enter an industry name")
      return
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      slug: slugifyTaxonomyName(draft.name),
      updatedAt: "Just now",
    })
  }

  function toggleMappedCategory(categoryId: string) {
    setDraft((prev) => {
      const exists = prev.mappedCategoryIds.includes(categoryId)
      return {
        ...prev,
        mappedCategoryIds: exists
          ? prev.mappedCategoryIds.filter((id) => id !== categoryId)
          : [...prev.mappedCategoryIds, categoryId],
      }
    })
  }

  function handleBannerFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const previewUrl = URL.createObjectURL(file)
    setDraft((prev) => ({
      ...prev,
      bannerFileName: file.name,
      bannerPreviewUrl: previewUrl,
    }))
    toast.success(`Selected banner "${file.name}"`)
  }

  return (
    <>
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      {/* Top Drill-Down Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Taxonomy", onClick: onBack },
              { label: draft.name || "Untitled industry" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.name || "Untitled industry"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <StatusIndicator status={draft.status} />
              <span aria-hidden="true">·</span>
              <span>{draft.mappedCategoryIds.length} mapped categories</span>
              <span aria-hidden="true">·</span>
              <span>{draft.linkedProducts} linked products</span>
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
                  This will remove{" "}
                  <span className="font-semibold text-[#081b49]">
                    {draft.name}
                  </span>{" "}
                  and its category mappings from the storefront.
                </>
              }
              confirmLabel="Delete industry"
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

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Basic Info & Banner Upload */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Basic info
            </CardTitle>
            <CardDescription>
              Industry profile displayed in the VezaOne industry directory and hazard filter guides.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ind-name">Industry name</Label>
              <Input
                id="ind-name"
                value={draft.name}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="ind-summary">Short summary</Label>
              <Textarea
                id="ind-summary"
                rows={4}
                value={draft.summary}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, summary: e.target.value }))
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-md border p-3.5">
              <div className="flex flex-col gap-0.5">
                <Label
                  htmlFor="ind-status-switch"
                  className="text-sm font-medium cursor-pointer"
                >
                  Active status
                </Label>
                <span className="text-xs text-muted-foreground">
                  {draft.status === "Active"
                    ? "Published and selectable across catalog filters."
                    : "Saved as draft and hidden from storefront visitors."}
                </span>
              </div>
              <Switch
                id="ind-status-switch"
                checked={draft.status === "Active"}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({
                    ...prev,
                    status: checked ? "Active" : "Draft",
                  }))
                }
              />
            </div>

            <Separator />

            {/* Banner Image Upload */}
            <div className="flex flex-col gap-2.5">
              <Label>Banner image</Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleBannerFileChange}
              />

              <div className="rounded-md border border-dashed bg-muted/25 overflow-hidden">
                {draft.bannerPreviewUrl ? (
                  <div className="relative">
                    <img
                      src={draft.bannerPreviewUrl}
                      alt={`${draft.name} banner preview`}
                      className="h-40 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 border-t bg-background px-3 py-2">
                      <span className="text-xs tabular-nums text-muted-foreground truncate">
                        {draft.bannerFileName}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs leading-none whitespace-nowrap"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <UploadIcon className="size-3.5" />
                          Replace banner
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove banner"
                          onClick={() => setRemoveBannerOpen(true)}
                          className="size-8 text-slate-500 hover:text-destructive shrink-0"
                        >
                          <Trash2Icon className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                    <div className="flex size-10 items-center justify-center rounded-md border bg-background text-muted-foreground">
                      <ImageIcon className="size-5" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">
                        {draft.bannerFileName
                          ? draft.bannerFileName
                          : "Upload industry banner image"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Recommended 1600 × 600 px · JPG, PNG, or WEBP
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="whitespace-nowrap"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <UploadIcon className="size-3.5" />
                        {draft.bannerFileName
                          ? "Replace banner"
                          : "Upload banner"}
                      </Button>
                      {draft.bannerFileName && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove banner"
                          onClick={() => setRemoveBannerOpen(true)}
                          className="size-8 text-slate-500 hover:text-destructive shrink-0"
                        >
                          <Trash2Icon className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Mapped Categories Checklist */}
        <Card className="lg:col-span-6 h-fit border-[#D8E6F5] bg-[#F7FAFE]">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="font-heading text-base font-semibold">
                Mapped categories
              </CardTitle>
              <CardDescription className="tabular-nums">
                {draft.mappedCategoryIds.length} of {categories.length} PPE categories mapped to {draft.name}.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs leading-none"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    mappedCategoryIds: categories.map((c) => c.id),
                  }))
                }
              >
                Select all
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs leading-none text-muted-foreground"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, mappedCategoryIds: [] }))
                }
              >
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {categories.map((cat) => {
                const checked = draft.mappedCategoryIds.includes(cat.id)
                return (
                  <label
                    key={cat.id}
                    className={`flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                      checked
                        ? "border-foreground/30 bg-muted/50"
                        : "hover:bg-muted/30"
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleMappedCategory(cat.id)}
                      className="mt-0.5"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium leading-tight truncate">
                        {cat.name}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums mt-0.5">
                        {cat.subcategories.length} subcategories · {cat.linkedProducts} products
                      </span>
                    </div>
                  </label>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </form>

    <ConfirmRemoveDialog
      open={removeBannerOpen}
      onOpenChange={setRemoveBannerOpen}
      title="Remove banner image?"
      description={
        <>
          This will remove{" "}
          <span className="font-semibold text-[#081b49]">
            {draft.bannerFileName || "the banner image"}
          </span>{" "}
          from {draft.name}.
        </>
      }
      confirmLabel="Remove image"
      onConfirm={() => {
        setDraft((prev) => ({
          ...prev,
          bannerFileName: "",
          bannerPreviewUrl: undefined,
        }))
        setRemoveBannerOpen(false)
      }}
    />
    </>
  )
}
