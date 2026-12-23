import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-full items-stretch justify-start gap-1 sm:gap-2 border-b border-[var(--border-subtle)] bg-transparent p-0 text-[var(--text-primary)] group-data-horizontal/tabs:min-h-12 group-data-vertical/tabs:h-fit group-data-vertical/tabs:w-fit group-data-vertical/tabs:flex-col group-data-vertical/tabs:border-b-0 group-data-vertical/tabs:border-r",
  {
    variants: {
      variant: {
        default: "",
        line: "",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "group/tab relative inline-flex min-h-12 items-center justify-center text-center gap-1.5 rounded-none border-0 bg-transparent px-4 sm:px-5 py-3.5 text-sm leading-5 font-medium tracking-normal whitespace-nowrap text-[var(--text-primary)] transition-colors cursor-pointer group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-[var(--blue)] outline-none ring-0 shadow-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "data-[state=active]:text-[var(--blue)] data-[state=active]:font-semibold data-active:text-[var(--blue)] data-active:font-semibold",
        "after:pointer-events-none after:absolute after:bg-[var(--blue)] after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2px] group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-px group-data-vertical/tabs:after:w-[2px] data-[state=active]:after:opacity-100 data-active:after:opacity-100",
        className
      )}
      {...props}
    />
  )
}

function TabCount({
  count,
  active = false,
  className,
}: {
  count: number
  active?: boolean
  className?: string
}) {
  return (
    <span
      data-slot="tab-count"
      data-active={active ? "true" : undefined}
      className={cn(
        "inline-flex min-w-[20px] items-center justify-center rounded-[5px] border border-slate-200/70 bg-slate-100/80 px-1.5 py-[2.5px] text-[11px] font-normal leading-none tracking-normal text-slate-500 tabular-nums transition-colors duration-150 shrink-0",
        "group-hover/tab:border-blue-200/70 group-hover/tab:bg-blue-50/70 group-hover/tab:text-blue-600",
        "group-data-[state=active]/tab:border-blue-200/80 group-data-[state=active]/tab:bg-blue-50 group-data-[state=active]/tab:font-medium group-data-[state=active]/tab:text-blue-700",
        "group-data-active/tab:border-blue-200/80 group-data-active/tab:bg-blue-50 group-data-active/tab:font-medium group-data-active/tab:text-blue-700",
        active &&
          "border-blue-200/80 bg-blue-50 font-medium text-blue-700",
        className
      )}
    >
      {count}
    </span>
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, TabCount, tabsListVariants }
