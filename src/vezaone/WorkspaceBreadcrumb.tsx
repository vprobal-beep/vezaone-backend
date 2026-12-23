import * as React from "react"
import { ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export interface BreadcrumbTrailItem {
  label: string
  onClick?: () => void
}

interface WorkspaceBreadcrumbContextValue {
  onNavigateDashboard: () => void
}

const WorkspaceBreadcrumbContext =
  React.createContext<WorkspaceBreadcrumbContextValue | null>(null)

export function WorkspaceBreadcrumbProvider({
  onNavigateDashboard,
  children,
}: {
  onNavigateDashboard: () => void
  children: React.ReactNode
}) {
  const value = React.useMemo(
    () => ({ onNavigateDashboard }),
    [onNavigateDashboard]
  )
  return (
    <WorkspaceBreadcrumbContext.Provider value={value}>
      {children}
    </WorkspaceBreadcrumbContext.Provider>
  )
}

export function WorkspaceBreadcrumb({
  items,
  className,
}: {
  items: BreadcrumbTrailItem[]
  className?: string
}) {
  const ctx = React.useContext(WorkspaceBreadcrumbContext)

  const fullTrail: BreadcrumbTrailItem[] = React.useMemo(() => {
    if (items.length === 0) return []
    const firstIsDashboard =
      items[0].label.toLowerCase() === "dashboard"
    if (firstIsDashboard) return items
    return [
      {
        label: "Dashboard",
        onClick: ctx?.onNavigateDashboard,
      },
      ...items,
    ]
  }, [items, ctx?.onNavigateDashboard])

  if (fullTrail.length === 0) return null

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex flex-wrap items-center gap-1.5 min-w-0 text-xs leading-snug",
        className
      )}
    >
      {fullTrail.map((item, idx) => {
        const isLast = idx === fullTrail.length - 1
        return (
          <React.Fragment key={`${idx}-${item.label}`}>
            {idx > 0 && (
              <ChevronRightIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-slate-400"
              />
            )}
            {isLast ? (
              <span
                aria-current="page"
                className="font-semibold text-slate-900 truncate max-w-[320px] sm:max-w-[460px]"
              >
                {item.label}
              </span>
            ) : item.onClick ? (
              <button
                type="button"
                onClick={item.onClick}
                className="font-medium text-slate-500 hover:text-blue-600 transition-colors whitespace-nowrap cursor-pointer"
              >
                {item.label}
              </button>
            ) : (
              <span className="font-medium text-slate-500 whitespace-nowrap">
                {item.label}
              </span>
            )}
          </React.Fragment>
        )
      })}
    </nav>
  )
}
