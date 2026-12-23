import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center text-center rounded-[var(--radius-control)] border border-transparent bg-clip-padding text-sm leading-none font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/25 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--yellow)] text-[var(--text-primary)] shadow-[0_1px_2px_rgb(8_27_73_/_10%)] hover:bg-[#efb600] active:bg-[#e0a800]",
        outline:
          "border-[var(--border-field)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)] hover:border-[#b5cde8] hover:text-[var(--text-primary)] aria-expanded:border-[var(--blue)] aria-expanded:bg-[var(--blue)] aria-expanded:text-white aria-pressed:border-[var(--blue)] aria-pressed:bg-[var(--blue)] aria-pressed:text-white aria-pressed:hover:bg-[#064ab3] aria-pressed:hover:text-white data-[state=active]:border-[var(--blue)] data-[state=active]:bg-[var(--blue)] data-[state=active]:text-white data-[active=true]:border-[var(--blue)] data-[active=true]:bg-[var(--blue)] data-[active=true]:text-white",
        secondary:
          "border-[var(--border-subtle)] bg-[var(--surface-tint)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)] aria-expanded:bg-[var(--blue)] aria-expanded:text-white aria-pressed:bg-[var(--blue)] aria-pressed:text-white aria-pressed:hover:bg-[#064ab3] aria-pressed:hover:text-white data-[state=active]:bg-[var(--blue)] data-[state=active]:text-white data-[active=true]:bg-[var(--blue)] data-[active=true]:text-white",
        ghost:
          "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] aria-expanded:bg-[var(--blue)] aria-expanded:text-white aria-pressed:bg-[var(--blue)] aria-pressed:text-white aria-pressed:hover:bg-[#064ab3] aria-pressed:hover:text-white data-[state=active]:bg-[var(--blue)] data-[state=active]:text-white data-[active=true]:bg-[var(--blue)] data-[active=true]:text-white",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/15 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        link: "text-[var(--text-link)] font-medium underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-[var(--radius-small)] px-2 text-xs leading-none in-data-[slot=button-group]:rounded-[var(--radius-control)] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7.5 gap-1.5 rounded-[var(--radius-control)] px-2.5 text-[0.8125rem] leading-none in-data-[slot=button-group]:rounded-[var(--radius-control)] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[var(--radius-small)] in-data-[slot=button-group]:rounded-[var(--radius-control)] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[var(--radius-control)] in-data-[slot=button-group]:rounded-[var(--radius-control)]",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
