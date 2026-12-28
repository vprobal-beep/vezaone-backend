import * as React from "react"
import { cn } from "cn"
import { MoreHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface ActionOverflowItem {
  key: string
  label: string
  icon?: React.ReactNode
  onSelect: () => void
  disabled?: boolean
  destructive?: boolean
  title?: string
  inlineVariant?: "ghost" | "outline"
  showInlineLabel?: boolean
}

export interface ActionOverflowMenuProps {
  actions: (ActionOverflowItem | false | null | undefined)[]
  maxInline?: number
  triggerAriaLabel?: string
  triggerTitle?: string
  triggerVariant?: "ghost" | "outline"
  buttonSize?: "size-7" | "size-8"
  align?: "start" | "end"
  className?: string
  menuClassName?: string
}

export function ActionOverflowMenu({
  actions,
  maxInline = 2,
  triggerAriaLabel = "More actions",
  triggerTitle = "More actions",
  triggerVariant = "ghost",
  buttonSize = "size-8",
  align = "end",
  className,
  menuClassName,
}: ActionOverflowMenuProps) {
  const validActions = actions.filter(
    (item): item is ActionOverflowItem => Boolean(item)
  )

  if (validActions.length === 0) return null

  if (validActions.length <= maxInline) {
    return (
      <div
        className={cn("flex items-center justify-end gap-1", className)}
        onClick={(e) => e.stopPropagation()}
      >
        {validActions.map((item) => (
          <Button
            key={item.key}
            type="button"
            variant={item.inlineVariant ?? "ghost"}
            size={item.showInlineLabel ? "sm" : "icon"}
            disabled={item.disabled}
            onClick={(e) => {
              e.stopPropagation()
              item.onSelect()
            }}
            aria-label={item.label}
            title={item.title ?? item.label}
            className={cn(
              !item.showInlineLabel && buttonSize,
              item.showInlineLabel && "whitespace-nowrap",
              item.destructive
                ? "text-muted-foreground hover:text-destructive"
                : "text-muted-foreground hover:text-foreground",
              item.inlineVariant === "outline" &&
                item.destructive &&
                "text-destructive hover:text-destructive"
            )}
          >
            {item.icon}
            {item.showInlineLabel && <span>{item.label}</span>}
          </Button>
        ))}
      </div>
    )
  }

  const firstDestructiveIdx = validActions.findIndex((item) => item.destructive)

  return (
    <div
      className={cn("flex items-center justify-end", className)}
      onClick={(e) => e.stopPropagation()}
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant={triggerVariant}
            size="icon"
            className={cn(
              buttonSize,
              "text-muted-foreground hover:text-foreground shrink-0"
            )}
            aria-label={triggerAriaLabel}
            title={triggerTitle}
            onClick={(e) => e.stopPropagation()}
          >
            <MoreHorizontalIcon className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={align}
          sideOffset={4}
          className={cn("w-auto min-w-44 p-1", menuClassName)}
          onClick={(e) => e.stopPropagation()}
        >
          {validActions.map((item, idx) => (
            <React.Fragment key={item.key}>
              {item.destructive && idx === firstDestructiveIdx && idx > 0 && (
                <DropdownMenuSeparator />
              )}
              <DropdownMenuItem
                variant={item.destructive ? "destructive" : "default"}
                disabled={item.disabled}
                title={item.title}
                className="text-xs cursor-pointer gap-2"
                onSelect={() => item.onSelect()}
              >
                {item.icon}
                <span>{item.label}</span>
              </DropdownMenuItem>
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
