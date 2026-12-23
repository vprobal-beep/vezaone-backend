import * as React from "react"
import { cn } from "cn"

export interface SecondarySegmentedControlOption<T extends string = string> {
  value: T
  label: string
  count?: number
  disabled?: boolean
}

export interface SecondarySegmentedControlProps<T extends string = string> {
  options: SecondarySegmentedControlOption<T>[]
  value: T
  onValueChange: (value: T) => void
  ariaLabel?: string
  className?: string
}

export function SecondarySegmentedControl<T extends string = string>({
  options,
  value,
  onValueChange,
  ariaLabel,
  className,
}: SecondarySegmentedControlProps<T>) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([])

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) {
    const enabledIndices = options
      .map((opt, idx) => (opt.disabled ? -1 : idx))
      .filter((idx) => idx !== -1)

    if (enabledIndices.length === 0) return

    const pos = enabledIndices.indexOf(currentIndex)
    let nextIndex: number | null = null

    if (event.key === "ArrowRight") {
      nextIndex = enabledIndices[(pos + 1) % enabledIndices.length]
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        enabledIndices[
          (pos - 1 + enabledIndices.length) % enabledIndices.length
        ]
    } else if (event.key === "Home") {
      nextIndex = enabledIndices[0]
    } else if (event.key === "End") {
      nextIndex = enabledIndices[enabledIndices.length - 1]
    }

    if (nextIndex !== null) {
      event.preventDefault()
      const target = options[nextIndex]
      if (target) {
        onValueChange(target.value)
        tabRefs.current[nextIndex]?.focus()
      }
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-slot="secondary-segmented-control"
      className={cn(
        "inline-flex w-fit max-w-full h-10 flex-nowrap items-center justify-start gap-[2px] overflow-x-auto overflow-y-hidden rounded-[8px] border-0 bg-[#F1F5F9] p-[4px] shadow-none",
        className
      )}
    >
      {options.map((option, index) => {
        const isActive = option.value === value

        return (
          <button
            key={option.value}
            ref={(el) => {
              tabRefs.current[index] = el
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={option.disabled}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center justify-center gap-[6px] rounded-[5px] border-0 px-4 text-[13px] leading-none whitespace-nowrap cursor-pointer outline-none transition-[background-color,color,box-shadow] duration-150 ease-in-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--blue)]/40 disabled:pointer-events-none disabled:opacity-50",
              isActive
                ? "bg-white font-semibold text-[var(--blue)] shadow-[0_1px_3px_rgba(0,0,0,0.10)]"
                : "bg-transparent font-medium text-[#475569] shadow-none hover:bg-white/60 hover:text-[#1E293B]"
            )}
          >
            <span>{option.label}</span>
            {typeof option.count === "number" && (
              <span
                className={cn(
                  "text-[12px] font-medium leading-none tabular-nums",
                  isActive ? "text-[var(--blue)]" : "text-[#64748B]"
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
