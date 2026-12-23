import * as React from "react"
import { cn } from "@/lib/utils"

type StatusTone = "emerald" | "amber" | "slate" | "critical"

const CRITICAL_STATUSES = new Set([
  "degraded",
  "failed",
  "rejected",
  "revoked",
  "suspended",
])

const EMERALD_STATUSES = new Set([
  "active",
  "approved",
  "healthy",
  "all healthy",
  "published",
  "completed",
  "operational",
])

const AMBER_STATUSES = new Set([
  "in review",
  "in progress",
  "pending",
  "attention needed",
  "pending review",
  "needs review",
  "changes requested",
  "trial",
  "scheduled",
  "invited",
  "maintenance",
  "under review",
])

function resolveStatusTone(status: string): StatusTone {
  const normalized = status.trim().toLowerCase()
  if (CRITICAL_STATUSES.has(normalized)) return "critical"
  if (EMERALD_STATUSES.has(normalized)) return "emerald"
  if (AMBER_STATUSES.has(normalized)) return "amber"
  return "slate"
}

const DOT_CLASS_BY_TONE: Record<StatusTone, string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  slate: "bg-slate-400",
  critical: "bg-rose-500",
}

export interface StatusIndicatorProps
  extends React.ComponentPropsWithoutRef<"span"> {
  status: string
  label?: string
}

export const StatusIndicator = React.forwardRef<
  HTMLSpanElement,
  StatusIndicatorProps
>(function StatusIndicator({ status, label, className, ...props }, ref) {
  const tone = resolveStatusTone(status)
  const displayLabel = label ?? status

  if (tone === "critical") {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] bg-rose-500/10 px-2 py-0.5 text-xs font-normal leading-none text-rose-700 whitespace-nowrap shrink-0",
          className
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0",
            DOT_CLASS_BY_TONE.critical
          )}
        />
        <span>{displayLabel}</span>
      </span>
    )
  }

  return (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-normal leading-none text-slate-700 whitespace-nowrap shrink-0",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn("w-1.5 h-1.5 rounded-full shrink-0", DOT_CLASS_BY_TONE[tone])}
      />
      <span>{displayLabel}</span>
    </span>
  )
})
