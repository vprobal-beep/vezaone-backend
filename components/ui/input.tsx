import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-[var(--radius-field)] border border-[var(--border-field)] bg-[var(--surface)] px-3 py-1.5 text-base font-normal leading-normal text-[var(--text-primary)] shadow-none transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--surface-tint)] disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
