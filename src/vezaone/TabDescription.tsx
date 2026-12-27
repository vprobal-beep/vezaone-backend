import * as React from "react"
import { cn } from "cn"

interface TabDescriptionProps {
  children: React.ReactNode
  className?: string
}

/**
 * Concise, single-line purpose note rendered directly beneath a primary tab bar
 * so admins immediately understand what the active tab controls.
 */
export function TabDescription({ children, className }: TabDescriptionProps) {
  return (
    <p
      data-slot="tab-description"
      className={cn(
        "text-xs leading-relaxed text-muted-foreground",
        className
      )}
    >
      {children}
    </p>
  )
}
