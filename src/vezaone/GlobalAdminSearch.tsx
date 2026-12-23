import * as React from "react"
import {
  Building2Icon,
  FileCheck2Icon,
  PackageIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import type { VezaOneProduct } from "@/src/vezaone/catalog-data"
import type { BusinessRegistrationRecord } from "@/src/vezaone/enterprise-data"
import type {
  BrandClaimRecord,
  ManufacturerRecord,
} from "@/src/vezaone/manufacturers-data"

type SearchScope = "all" | "products" | "manufacturers" | "registrations"

interface GlobalAdminSearchProps {
  products: VezaOneProduct[]
  manufacturers: ManufacturerRecord[]
  claims: BrandClaimRecord[]
  registrations: BusinessRegistrationRecord[]
  onSelectProduct: (productId: string) => void
  onSelectManufacturer: (manufacturerId: string) => void
  onSelectClaim: (claimId: string) => void
  onSelectRegistration: (registrationId: string) => void
}

interface SearchResultItem {
  id: string
  type: "product" | "manufacturer" | "claim" | "registration"
  title: string
  subtitle: string
  meta: string
  onSelect: () => void
}

export function GlobalAdminSearch({
  products,
  manufacturers,
  claims,
  registrations,
  onSelectProduct,
  onSelectManufacturer,
  onSelectClaim,
  onSelectRegistration,
}: GlobalAdminSearchProps) {
  const [scope, setScope] = React.useState<SearchScope>("all")
  const [query, setQuery] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [])

  const results = React.useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []

    const items: SearchResultItem[] = []

    if (scope === "all" || scope === "products") {
      for (const p of products) {
        const hay = `${p.sku} ${p.manufacturer} ${p.name} ${p.model} ${p.category} ${p.standards.join(" ")}`.toLowerCase()
        if (hay.includes(q)) {
          items.push({
            id: `p-${p.id}`,
            type: "product",
            title: `${p.manufacturer} · ${p.name}`,
            subtitle: `${p.category} · ${p.sku}`,
            meta: p.stewardship,
            onSelect: () => onSelectProduct(p.id),
          })
        }
      }
    }

    if (scope === "all" || scope === "manufacturers") {
      for (const m of manufacturers) {
        const hay = `${m.name} ${m.headquarters} ${m.stewardship}`.toLowerCase()
        if (hay.includes(q)) {
          items.push({
            id: `m-${m.id}`,
            type: "manufacturer",
            title: m.name,
            subtitle: `${m.totalProducts} products · ${m.headquarters}`,
            meta: m.stewardship,
            onSelect: () => onSelectManufacturer(m.id),
          })
        }
      }
      for (const c of claims) {
        const hay = `${c.brandName} ${c.corporateEmail} ${c.requesterName}`.toLowerCase()
        if (hay.includes(q)) {
          items.push({
            id: `c-${c.id}`,
            type: "claim",
            title: `${c.brandName} ownership claim`,
            subtitle: `${c.corporateEmail} · ${c.affectedSkus} SKUs`,
            meta: c.status,
            onSelect: () => onSelectClaim(c.id),
          })
        }
      }
    }

    if (scope === "all" || scope === "registrations") {
      for (const r of registrations) {
        const hay = `${r.brandName} ${r.legalCompanyName} ${r.country} ${r.primaryIndustry} ${r.corporateEmail}`.toLowerCase()
        if (hay.includes(q)) {
          items.push({
            id: `r-${r.id}`,
            type: "registration",
            title: r.brandName,
            subtitle: `${r.country} · ${r.primaryIndustry}`,
            meta: r.status,
            onSelect: () => onSelectRegistration(r.id),
          })
        }
      }
    }

    return items.slice(0, 8)
  }, [
    query,
    scope,
    products,
    manufacturers,
    claims,
    registrations,
    onSelectProduct,
    onSelectManufacturer,
    onSelectClaim,
    onSelectRegistration,
  ])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (results.length > 0) {
      results[0].onSelect()
      setOpen(false)
      setQuery("")
    } else {
      setOpen(true)
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative hidden lg:flex flex-1 max-w-lg xl:max-w-xl mx-4"
    >
      <form
        onSubmit={handleSubmit}
        className="flex w-full items-center overflow-hidden rounded-[var(--radius-field)] bg-white shadow-[0_2px_8px_rgb(8_27_73_/_18%)] ring-1 ring-white/20 focus-within:ring-2 focus-within:ring-[var(--yellow)]"
      >
        <label htmlFor="vezaone-global-scope" className="sr-only">
          Search scope
        </label>
        <select
          id="vezaone-global-scope"
          value={scope}
          onChange={(e) => setScope(e.target.value as SearchScope)}
          className="h-8.5 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface-tint)]/70 pl-2.5 pr-2 text-xs font-semibold text-[var(--text-primary)] outline-none cursor-pointer hover:bg-[var(--surface-hover)]/60"
        >
          <option value="all">All</option>
          <option value="products">Products</option>
          <option value="manufacturers">OEMs</option>
          <option value="registrations">Registrations</option>
        </select>

        <div className="relative flex flex-1 items-center min-w-0">
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            placeholder="Search by product, SKU, OEM, or registration..."
            aria-label="Search admin records"
            className="h-8.5 w-full min-w-0 bg-white px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="mr-1.5 inline-flex size-5 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <XIcon className="size-3" />
            </button>
          )}
        </div>

        <button
          type="submit"
          aria-label="Search"
          className="flex h-8.5 w-9 shrink-0 items-center justify-center bg-[var(--yellow)] text-[var(--text-primary)] hover:bg-[#efb600] active:bg-[#e0a800] transition-colors cursor-pointer"
        >
          <SearchIcon className="size-4 stroke-[2.25]" />
        </button>
      </form>

      {open && query.trim().length > 0 && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 overflow-hidden rounded-[var(--radius-panel)] border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] shadow-[var(--shadow-card-hover)]">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
              No matching records found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] max-h-80 overflow-y-auto">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.onSelect()
                    setOpen(false)
                    setQuery("")
                  }}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--surface-hover)]/65 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--surface-tint)] text-[var(--blue)]">
                      {item.type === "product" ? (
                        <PackageIcon className="size-3.5" />
                      ) : item.type === "manufacturer" || item.type === "claim" ? (
                        <Building2Icon className="size-3.5" />
                      ) : (
                        <FileCheck2Icon className="size-3.5" />
                      )}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-[var(--radius-small)] border border-[var(--border-subtle)] bg-[var(--surface-tint)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                    {item.meta}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
