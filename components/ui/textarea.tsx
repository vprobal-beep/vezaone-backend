import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-[var(--radius-field)] border border-[var(--border-field)] bg-[var(--surface)] px-2.5 py-2 text-base font-normal text-[var(--text-primary)] shadow-none transition-colors outline-none placeholder:text-[var(--text-placeholder)] focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/20 disabled:cursor-not-allowed disabled:bg-[var(--surface-tint)] disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
