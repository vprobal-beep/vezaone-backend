import * as React from "react"
import { cn } from "cn"
import { TabCount } from "@/components/ui/tabs"

export interface SegmentedControlOption<T extends string = string> {
  value: T
  label: string
  icon?: React.ComponentType<{ className?: string }>
  count?: number
  disabled?: boolean
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedControlOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /**
   * "default" — Level 2 nested control (slate track + crisp white active thumb)
   * "outer"   — Outer control when another SegmentedControl is nested inside it
   *             (slate track + soft royal-blue active pill)
   * "inner"   — Inner control nested inside an "outer" control
   *             (lighter slate track + smaller h-7 white active thumb)
   */
  variant?: "default" | "outer" | "inner"
  /** "compact" = h-8 (default), "toolbar" = h-9 (standalone card toolbars) */
  size?: "compact" | "toolbar"
  ariaLabel?: string
  className?: string
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onValueChange,
  variant = "default",
  size = "compact",
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  const trackClasses =
    variant === "inner"
      ? "bg-slate-50 border-slate-200/70 p-0.5"
      : "bg-slate-100 border-slate-200/70 p-1"

  const sizeClasses =
    variant === "inner"
      ? "h-7 px-2.5 text-xs"
      : size === "toolbar"
        ? "h-9 px-3 text-xs"
        : "h-8 px-3 text-xs"

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex max-w-full flex-wrap sm:flex-nowrap items-center gap-0.5 rounded-lg border overflow-x-auto",
        trackClasses,
        className
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value
        const Icon = option.icon

        const stateClasses = isActive
          ? variant === "outer"
            ? "bg-blue-50 text-blue-700 font-semibold border border-blue-200"
            : cn(
                "bg-white font-semibold border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.06)]",
                Icon ? "text-blue-700" : "text-slate-900"
              )
          : "text-slate-500 hover:text-slate-800 font-medium border border-transparent"

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={option.disabled}
            onClick={() => onValueChange(option.value)}
            className={cn(
              "group/tab inline-flex items-center justify-center gap-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/30 disabled:pointer-events-none disabled:opacity-50",
              sizeClasses,
              stateClasses
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  "size-3.5 shrink-0",
                  isActive ? "text-blue-700" : "text-slate-400"
                )}
              />
            )}
            <span>{option.label}</span>
            {typeof option.count === "number" && (
              <TabCount count={option.count} active={isActive} />
            )}
          </button>
        )
      })}
    </div>
  )
}
