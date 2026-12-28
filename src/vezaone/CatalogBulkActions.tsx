import * as React from "react"
import {
  ArchiveIcon,
  ChevronDownIcon,
  DownloadIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { TabCount } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  VEZAONE_LIFECYCLE_OPTIONS,
  type ProductLifecycleStatus,
  type StewardshipType,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"

const EXPORT_HEADERS = [
  "SKU",
  "Manufacturer",
  "Name",
  "Model",
  "Category",
  "Subcategory",
  "Product Type",
  "Stewardship",
  "Lifecycle",
  "Standards",
  "Industries",
  "Featured",
  "Country of Origin",
  "Updated",
] as const

function csvEscape(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function buildProductsCsv(products: VezaOneProduct[]): string {
  const rows = [
    EXPORT_HEADERS.join(","),
    ...products.map((p) =>
      [
        p.sku,
        p.manufacturer,
        p.name,
        p.model,
        p.category,
        p.subcategory,
        p.productType,
        p.stewardship,
        p.lifecycle,
        p.standards.join("; "),
        p.industries.join("; "),
        p.featured ? "Yes" : "No",
        p.countryOfOrigin ?? "",
        p.updatedAt,
      ]
        .map((cell) => csvEscape(String(cell ?? "")))
        .join(",")
    ),
  ]
  return rows.join("\r\n")
}

export function exportProductsToCsv(products: VezaOneProduct[]): void {
  const content = buildProductsCsv(products)
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const dateStamp = new Date().toISOString().slice(0, 10)
  const link = document.createElement("a")
  link.href = url
  link.download = `vezaone-products-${dateStamp}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

/* ==================== CSV PARSING FOR BULK IMPORT ==================== */

export interface ParsedProductImportRow {
  sku: string
  manufacturer?: string
  name: string
  model?: string
  category?: string
  subcategory?: string
  productType?: string
  stewardship?: StewardshipType
  lifecycle?: ProductLifecycleStatus
  standards?: string[]
  industries?: string[]
  featured?: boolean
  countryOfOrigin?: string
}

export interface ParsedProductCsvResult {
  rows: ParsedProductImportRow[]
  errors: string[]
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ",") {
      row.push(field.trim())
      field = ""
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      row.push(field.trim())
      if (row.some((c) => c.length > 0)) {
        rows.push(row)
      }
      row = []
      field = ""
    } else {
      field += ch
    }
  }

  row.push(field.trim())
  if (row.some((c) => c.length > 0)) {
    rows.push(row)
  }

  return rows
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "")
}

function parseListCell(value: string): string[] {
  return value
    .split(/[;|]/)
    .map((v) => v.trim())
    .filter(Boolean)
}

function parseStewardship(value: string): StewardshipType | undefined {
  const lower = value.trim().toLowerCase()
  if (lower === "oem managed" || lower === "oem") return "OEM Managed"
  if (lower === "vezaone managed" || lower === "vezaone")
    return "VezaOne Managed"
  return undefined
}

const VALID_LIFECYCLES = new Map(
  VEZAONE_LIFECYCLE_OPTIONS.flatMap((o) => [
    [o.value.toLowerCase(), o.value] as const,
    [o.label.toLowerCase(), o.value] as const,
  ])
)

function parseLifecycle(value: string): ProductLifecycleStatus | undefined {
  return VALID_LIFECYCLES.get(value.trim().toLowerCase())
}

export function parseProductsCsv(csvText: string): ParsedProductCsvResult {
  const lines = parseCsvLines(csvText)
  if (lines.length === 0) {
    return { rows: [], errors: [] }
  }

  const rawHeaders = lines[0]
  const headerIndex = new Map<string, number>()
  rawHeaders.forEach((h, idx) => {
    headerIndex.set(normalizeHeader(h), idx)
  })

  const skuIdx =
    headerIndex.get("sku") ??
    headerIndex.get("skupart") ??
    headerIndex.get("partnumber")
  const nameIdx =
    headerIndex.get("name") ?? headerIndex.get("productname")

  const errors: string[] = []
  if (skuIdx === undefined) {
    errors.push('Missing required "SKU" header column.')
  }
  if (nameIdx === undefined) {
    errors.push('Missing required "Name" header column.')
  }
  if (errors.length > 0) {
    return { rows: [], errors }
  }

  const col = (row: string[], ...keys: string[]): string | undefined => {
    for (const k of keys) {
      const idx = headerIndex.get(k)
      if (idx !== undefined && idx < row.length) {
        return row[idx]
      }
    }
    return undefined
  }

  const rows: ParsedProductImportRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    const sku = (line[skuIdx!] ?? "").trim()
    const name = (line[nameIdx!] ?? "").trim()

    if (!sku || !name) {
      errors.push(`Row ${i + 1}: both SKU and Name are required.`)
      continue
    }

    const parsed: ParsedProductImportRow = { sku, name }

    const manufacturer = col(line, "manufacturer", "oem")
    if (manufacturer) parsed.manufacturer = manufacturer

    const model = col(line, "model")
    if (model) parsed.model = model

    const category = col(line, "category")
    if (category) parsed.category = category

    const subcategory = col(line, "subcategory")
    if (subcategory) parsed.subcategory = subcategory

    const productType = col(line, "producttype")
    if (productType) parsed.productType = productType

    const stewardshipRaw = col(line, "stewardship")
    if (stewardshipRaw) {
      const st = parseStewardship(stewardshipRaw)
      if (!st) {
        errors.push(
          `Row ${i + 1}: unrecognized stewardship "${stewardshipRaw}".`
        )
        continue
      }
      parsed.stewardship = st
    }

    const lifecycleRaw = col(line, "lifecycle")
    if (lifecycleRaw) {
      const lc = parseLifecycle(lifecycleRaw)
      if (!lc) {
        errors.push(`Row ${i + 1}: unrecognized lifecycle "${lifecycleRaw}".`)
        continue
      }
      parsed.lifecycle = lc
    }

    const standardsRaw = col(line, "standards")
    if (standardsRaw !== undefined && standardsRaw.length > 0) {
      parsed.standards = parseListCell(standardsRaw)
    }

    const industriesRaw = col(line, "industries")
    if (industriesRaw !== undefined && industriesRaw.length > 0) {
      parsed.industries = parseListCell(industriesRaw)
    }

    const featuredRaw = col(line, "featured")
    if (featuredRaw !== undefined && featuredRaw.length > 0) {
      const norm = featuredRaw.toLowerCase()
      parsed.featured = norm === "yes" || norm === "true" || norm === "1"
    }

    const countryRaw = col(line, "countryoforigin", "country")
    if (countryRaw !== undefined && countryRaw.length > 0) {
      parsed.countryOfOrigin = countryRaw
    }

    rows.push(parsed)
  }

  return { rows, errors }
}

/* ==================== DROPDOWN MENU ==================== */

export interface CatalogBulkActionsDropdownProps {
  selectedCount: number
  onExport: () => void
  onImport: () => void
  onDelete: () => void
  onArchive: () => void
}

export function CatalogBulkActionsDropdown({
  selectedCount,
  onExport,
  onImport,
  onDelete,
  onArchive,
}: CatalogBulkActionsDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`Bulk actions (${selectedCount} selected)`}
          className="h-9 gap-1.5 rounded-[var(--radius-field)] border-[var(--border-field)] bg-white px-3 text-xs font-medium text-[var(--text-primary)] shadow-none hover:border-[#b5cde8] whitespace-nowrap shrink-0"
        >
          <span>Bulk actions</span>
          <TabCount count={selectedCount} active />
          <ChevronDownIcon className="size-3.5 text-slate-500" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-44 min-w-[176px]"
      >
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
          Bulk Actions
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-xs cursor-pointer" onSelect={onExport}>
          <DownloadIcon className="size-3.5 text-slate-500" />
          <span>Export</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="text-xs cursor-pointer" onSelect={onImport}>
          <UploadIcon className="size-3.5 text-slate-500" />
          <span>Import</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          className="text-xs cursor-pointer"
          onSelect={onDelete}
        >
          <Trash2Icon className="size-3.5" />
          <span>Delete</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="text-xs cursor-pointer" onSelect={onArchive}>
          <ArchiveIcon className="size-3.5 text-slate-500" />
          <span>Archive</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ==================== BULK IMPORT DIALOG ==================== */

export interface ImportProductsCsvDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedProducts: VezaOneProduct[]
  existingProducts: VezaOneProduct[]
  onImport: (rows: ParsedProductImportRow[]) => void
}

export function ImportProductsCsvDialog({
  open,
  onOpenChange,
  selectedProducts,
  existingProducts,
  onImport,
}: ImportProductsCsvDialogProps) {
  const [csvText, setCsvText] = React.useState("")
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) setCsvText("")
  }, [open])

  const parsed = React.useMemo(
    () => (csvText.trim() ? parseProductsCsv(csvText) : null),
    [csvText]
  )

  const existingSkuSet = React.useMemo(
    () => new Set(existingProducts.map((p) => p.sku.trim().toLowerCase())),
    [existingProducts]
  )

  const { updateCount, createCount } = React.useMemo(() => {
    if (!parsed) return { updateCount: 0, createCount: 0 }
    let updates = 0
    let creates = 0
    for (const row of parsed.rows) {
      if (existingSkuSet.has(row.sku.trim().toLowerCase())) {
        updates++
      } else {
        creates++
      }
    }
    return { updateCount: updates, createCount: creates }
  }, [parsed, existingSkuSet])

  const sampleCsv = React.useMemo(() => {
    if (selectedProducts.length > 0) {
      return buildProductsCsv(selectedProducts.slice(0, 3))
    }
    return [
      EXPORT_HEADERS.join(","),
      "3M-X5000-V,3M,SecureFit X5000 Safety Helmet,X5000,Head Protection,Safety Helmets,Vented Helmet,OEM Managed,Active,ANSI; EN,Construction; Manufacturing,Yes,USA,Just now",
    ].join("\r\n")
  }, [selectedProducts])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setCsvText(String(reader.result ?? ""))
    }
    reader.readAsText(file)
  }

  function handleDownloadSample() {
    const blob = new Blob([sampleCsv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "vezaone-products-sample.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!parsed || parsed.rows.length === 0) {
      toast.error("No valid product rows found to import")
      return
    }
    onImport(parsed.rows)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import products CSV</DialogTitle>
          <DialogDescription>
            Include required{" "}
            <span className="font-semibold text-[#081b49]">SKU</span> and{" "}
            <span className="font-semibold text-[#081b49]">Name</span> columns.
            Matching SKUs update existing listings; new SKUs create draft
            listings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="shadow-none"
            >
              <UploadIcon className="size-3.5" />
              Choose CSV file
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDownloadSample}
              className="text-[#0754ca] hover:bg-blue-50"
            >
              <DownloadIcon className="size-3.5" />
              Download sample CSV
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="catalog-bulk-import-csv"
              className="text-xs font-semibold text-[var(--text-primary)]"
            >
              Or paste CSV rows
            </Label>
            <Textarea
              id="catalog-bulk-import-csv"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={sampleCsv}
              rows={6}
              className="text-xs tabular-nums shadow-none"
            />
          </div>

          {parsed && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-tint)]/60 px-3 py-2.5 text-xs flex flex-col gap-1">
              <p className="font-semibold text-[#081b49] tabular-nums">
                Ready to import {parsed.rows.length}{" "}
                {parsed.rows.length === 1 ? "product" : "products"}
                {parsed.rows.length > 0 && (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    ({updateCount} {updateCount === 1 ? "update" : "updates"},{" "}
                    {createCount} new)
                  </span>
                )}
              </p>
              {parsed.errors.length > 0 && (
                <ul className="list-disc pl-4 text-[#c62828] space-y-0.5">
                  {parsed.errors.slice(0, 3).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!parsed || parsed.rows.length === 0}
            >
              Import products
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
