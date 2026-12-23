import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import type { MetricItem } from "@/src/wireframe/types"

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
          className={`relative kpi-blueprint-grid border-[#D8E6F5] transition-all duration-150 hover:shadow-[var(--shadow-card-hover)] ${
            isInteractive
              ? "cursor-pointer hover:border-[#9dc0ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/40"
              : ""
          }`}
        >
          {/* VezaOne royal-blue corner-bracket accents */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 size-2.5 border-t-[1.5px] border-l-[1.5px] border-[#1D4ED8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 size-2.5 border-t-[1.5px] border-r-[1.5px] border-[#1D4ED8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 size-2.5 border-b-[1.5px] border-l-[1.5px] border-[#1D4ED8]/80"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 size-2.5 border-b-[1.5px] border-r-[1.5px] border-[#1D4ED8]/80"
          />

          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-semibold text-[var(--text-secondary)]">
              {metric.label}
            </CardDescription>
            <CardTitle className="font-heading text-2xl font-bold tracking-tight text-[var(--blue)] tabular-nums">
              {loading ? <Skeleton className="h-8 w-20" /> : metric.value}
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
