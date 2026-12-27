import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import type { MetricItem, MetricTone } from "@/src/wireframe/types"

const METRIC_TONE_STYLES: Record<
  MetricTone,
  {
    surface: string
    border: string
    hoverBorder: string
    focusRing: string
    bracket: string
    value: string
    dot?: string
  }
> = {
  default: {
    surface: "kpi-blueprint-grid",
    border: "border-[#D8E6F5]",
    hoverBorder: "hover:border-[#9dc0ea]",
    focusRing: "focus-visible:ring-[var(--blue)]/40",
    bracket: "border-[#1D4ED8]/80",
    value: "text-[var(--blue)]",
  },
  success: {
    surface: "kpi-blueprint-grid-success",
    border: "border-emerald-200/90",
    hoverBorder: "hover:border-emerald-300",
    focusRing: "focus-visible:ring-emerald-500/35",
    bracket: "border-emerald-600/75",
    value: "text-emerald-700",
    dot: "bg-emerald-500",
  },
  warning: {
    surface: "kpi-blueprint-grid-warning",
    border: "border-amber-200/90",
    hoverBorder: "hover:border-amber-300",
    focusRing: "focus-visible:ring-amber-500/35",
    bracket: "border-amber-600/75",
    value: "text-amber-700",
    dot: "bg-amber-500",
  },
  critical: {
    surface: "kpi-blueprint-grid-critical",
    border: "border-rose-200/90",
    hoverBorder: "hover:border-rose-300",
    focusRing: "focus-visible:ring-rose-500/35",
    bracket: "border-rose-600/75",
    value: "text-rose-700",
    dot: "bg-rose-500",
  },
}

interface MetricStripProps {
  metrics: MetricItem[]
  loading?: boolean
}

export function MetricStrip({ metrics, loading = false }: MetricStripProps) {
  const gridCols =
    metrics.length <= 2
      ? "sm:grid-cols-2"
      : metrics.length === 3
        ? "sm:grid-cols-3"
        : "sm:grid-cols-2 xl:grid-cols-4"

  return (
    <div className={`grid grid-cols-1 gap-4 ${gridCols}`}>
      {metrics.map((metric) => {
        const isInteractive = Boolean(metric.onClick)
        const tone = metric.tone ?? "default"
        const toneStyles = METRIC_TONE_STYLES[tone]
        return (
        <Card
          key={metric.id}
          role={isInteractive ? "button" : undefined}
          tabIndex={isInteractive ? 0 : undefined}
          onClick={metric.onClick}
          onKeyDown={
            isInteractive
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    metric.onClick?.()
                  }
                }
              : undefined
          }
          className={`relative ${toneStyles.surface} ${toneStyles.border} ${toneStyles.hoverBorder} transition-all duration-150 hover:shadow-[var(--shadow-card-hover)] ${
            isInteractive
              ? `cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${toneStyles.focusRing}`
              : ""
          }`}
        >
          {/* VezaOne corner-bracket accents */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-2 left-2 size-2.5 border-t-[1.5px] border-l-[1.5px] ${toneStyles.bracket}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-2 right-2 size-2.5 border-t-[1.5px] border-r-[1.5px] ${toneStyles.bracket}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2 left-2 size-2.5 border-b-[1.5px] border-l-[1.5px] ${toneStyles.bracket}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-2 right-2 size-2.5 border-b-[1.5px] border-r-[1.5px] ${toneStyles.bracket}`}
          />

          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-semibold text-[var(--text-secondary)]">
              {metric.label}
            </CardDescription>
            <CardTitle
              className={`font-heading text-2xl font-bold tracking-tight tabular-nums ${toneStyles.value}`}
            >
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : toneStyles.dot ? (
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 rounded-full shrink-0 ${toneStyles.dot}`}
                  />
                  <span>{metric.value}</span>
                </span>
              ) : (
                metric.value
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-3 w-32" />
            ) : typeof metric.progress === "number" ? (
              <div className="flex flex-col gap-1.5">
                <Progress value={metric.progress} className="h-1.5" />
                {metric.helper && (
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">
                    {metric.helper}
                  </p>
                )}
              </div>
            ) : (
              metric.helper && (
                <p className="text-xs text-[var(--text-muted)] tabular-nums">
                  {metric.helper}
                </p>
              )
            )}
          </CardContent>
        </Card>
        )
      })}
    </div>
  )
}
