import * as React from "react"
import {
  ChevronsUpDownIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type {
  NavItemConfig,
  WireframeTheme,
  WorkspaceOption,
} from "@/src/wireframe/types"

export interface CommandActionItem {
  id: string
  label: string
  group?: string
  icon?: React.ComponentType<{ className?: string }>
  onSelect: () => void
}

interface WireframeShellProps {
  brandTitle: string
  brandSubtitle?: string
  workspaces?: WorkspaceOption[]
  activeWorkspaceId?: string
  onSelectWorkspace?: (id: string) => void
  navItems: NavItemConfig[]
  activeNavId: string
  onSelectNav: (id: string) => void
  user?: {
    name: string
    email: string
    initials: string
  } | null
  userMenuActions?: {
    label: string
    onClick: () => void
  }[]
  theme: WireframeTheme
  onToggleTheme: () => void
  primaryAction?: {
    label: string
    onClick: () => void
  }
  commandActions?: CommandActionItem[]
  showCommandButton?: boolean
  showThemeToggle?: boolean
  headerCenter?: React.ReactNode
  headerExtras?: React.ReactNode
  children: React.ReactNode
}

export function WireframeShell({
  brandTitle,
  brandSubtitle = "Wireframe Kit",
  workspaces = [],
  activeWorkspaceId,
  onSelectWorkspace,
  navItems,
  activeNavId,
  onSelectNav,
  user = null,
  userMenuActions = [],
  theme,
  onToggleTheme,
  primaryAction,
  commandActions = [],
  showCommandButton = true,
  showThemeToggle = true,
  headerCenter,
  headerExtras,
  children,
}: WireframeShellProps) {
  const [commandOpen, setCommandOpen] = React.useState(false)

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const hasSwitcher = workspaces.length > 1 && Boolean(onSelectWorkspace)
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0]
  const activeNav = navItems.find((item) => item.id === activeNavId)

  const groupedNav = React.useMemo(() => {
    const groups = new Map<string, NavItemConfig[]>()
    for (const item of navItems) {
      const groupName = item.group ?? "Navigation"
      const list = groups.get(groupName) ?? []
      list.push(item)
      groups.set(groupName, list)
    }
    return Array.from(groups.entries())
  }, [navItems])

  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader className="h-14 justify-center border-b border-[#0647ad] bg-[var(--blue)] px-3 py-0 text-white">
            <SidebarMenu>
              <SidebarMenuItem>
                {hasSwitcher ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <SidebarMenuButton
                        size="lg"
                        className="h-10 text-white hover:bg-white/15 hover:text-white"
                      >
                        <div className="flex aspect-square size-8 items-center justify-center rounded-[var(--radius-control)] bg-white/15 ring-1 ring-white/25 text-white font-bold text-sm">
                          V
                        </div>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                          <span className="truncate font-heading font-semibold text-white">
                            {activeWorkspace?.name ?? brandTitle}
                          </span>
                          <span className="truncate text-xs text-white/75">
                            {activeWorkspace?.subtitle ?? brandSubtitle}
                          </span>
                        </div>
                        <ChevronsUpDownIcon className="ml-auto size-4 text-white/80" />
                      </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="start" sideOffset={4}>
                      <DropdownMenuLabel className="text-xs text-[var(--text-muted)]">
                        Workspaces
                      </DropdownMenuLabel>
                      {workspaces.map((ws) => (
                        <DropdownMenuItem
                          key={ws.id}
                          onClick={() => onSelectWorkspace?.(ws.id)}
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{ws.name}</span>
                            <span className="text-xs text-[var(--text-muted)]">
                              {ws.subtitle}
                            </span>
                          </div>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <SidebarMenuButton
                    size="lg"
                    onClick={() => {
                      if (navItems[0]) onSelectNav(navItems[0].id)
                    }}
                    className="h-10 rounded-[var(--radius-control)] px-2 text-white hover:bg-white/15 hover:text-white active:bg-white/20"
                  >
                    {/* Compact mark when sidebar is collapsed to icon mode */}
                    <div className="hidden group-data-[collapsible=icon]:flex relative aspect-square size-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-white/15 ring-1 ring-white/25 text-white font-heading font-bold text-sm">
                      V
                      <span className="absolute right-1 bottom-1 size-1.5 rounded-full bg-[var(--yellow)]" />
                    </div>
                    {/* Full VezaOne wordmark (white Veza + yellow One) + subtle Admin pill when expanded */}
                    <div className="flex flex-1 items-center justify-between gap-2 min-w-0 group-data-[collapsible=icon]:hidden">
                      <span className="inline-flex items-baseline font-heading text-[1.2rem] font-bold tracking-tight leading-none select-none">
                        <span className="text-white">Veza</span>
                        <span className="text-[var(--yellow)]">One</span>
                      </span>
                      <span className="inline-flex shrink-0 items-center rounded-[var(--radius-small)] border border-white/25 bg-white/15 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-white">
                        Admin
                      </span>
                    </div>
                  </SidebarMenuButton>
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent className="bg-[var(--sidebar)]">
            {groupedNav.map(([groupName, items]) => (
              <SidebarGroup key={groupName}>
                <SidebarGroupLabel className="text-[11px] font-semibold tracking-wide text-[var(--text-muted)]">
                  {groupName}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-1">
                    {items.map((item) => (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          isActive={activeNavId === item.id}
                          tooltip={item.label}
                          onClick={() => onSelectNav(item.id)}
                          className="rounded-[var(--radius-control)] font-medium text-[var(--text-secondary)] [&_svg]:text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] hover:[&_svg]:text-[var(--blue)] data-[active=true]:bg-[var(--blue)] data-[active=true]:text-white data-[active=true]:font-semibold data-[active=true]:shadow-[0_2px_6px_rgb(7_84_202_/_22%)] data-[active=true]:[&_svg]:text-white data-[active=true]:hover:bg-[#064ab3] data-[active=true]:hover:text-white data-[active=true]:hover:[&_svg]:text-white transition-colors"
                        >
                          <item.icon />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>

          {user && (
            <SidebarFooter className="border-t border-[var(--border-subtle)] bg-[var(--sidebar)]">
              <SidebarMenu>
                <SidebarMenuItem>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <SidebarMenuButton size="lg">
                        <Avatar className="size-8 rounded-[var(--radius-control)]">
                          <AvatarFallback className="rounded-[var(--radius-control)] bg-[var(--surface-hover)] text-xs font-semibold text-[var(--blue)]">
                            {user.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {user.name}
                          </span>
                          <span className="truncate text-xs text-[var(--text-muted)]">
                            {user.email}
                          </span>
                        </div>
                        <ChevronsUpDownIcon className="ml-auto size-4" />
                      </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end" sideOffset={4}>
                      {userMenuActions.length > 0 && (
                        <>
                          <DropdownMenuLabel className="text-xs text-[var(--text-muted)]">
                            Session
                          </DropdownMenuLabel>
                          {userMenuActions.map((act) => (
                            <DropdownMenuItem key={act.label} onClick={act.onClick}>
                              {act.label}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuSeparator />
                        </>
                      )}
                      <DropdownMenuLabel className="text-xs text-[var(--text-muted)]">
                        Appearance
                      </DropdownMenuLabel>
                      <DropdownMenuItem onClick={onToggleTheme}>
                        Switch to {theme === "light" ? "dark" : "light"} theme
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setCommandOpen(true)}>
                        Open command palette
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarFooter>
          )}
          <SidebarRail />
        </Sidebar>

        <SidebarInset className="min-w-0 bg-[var(--background)]">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#0647ad] bg-[var(--blue)] px-4 text-white shadow-[0_2px_8px_rgb(7_84_202_/_16%)] sm:px-6">
            <div className="flex items-center gap-2 shrink-0">
              <SidebarTrigger className="-ml-1 shrink-0 text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/40" />
              {/* Mobile brand wordmark when sidebar drawer is hidden */}
              <Separator
                orientation="vertical"
                className="h-4 bg-white/25 md:hidden"
              />
              <button
                type="button"
                onClick={() => {
                  if (navItems[0]) onSelectNav(navItems[0].id)
                }}
                className="inline-flex md:hidden items-center gap-1.5 mr-1 shrink-0 cursor-pointer"
              >
                <span className="font-heading text-base font-bold tracking-tight leading-none">
                  <span className="text-white">Veza</span>
                  <span className="text-[var(--yellow)]">One</span>
                </span>
              </button>
            </div>

            {headerCenter}

            <div className="flex items-center gap-2 shrink-0">
              {headerExtras}

              {showCommandButton && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCommandOpen(true)}
                  className="hidden md:inline-flex items-center gap-2 border border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white whitespace-nowrap shrink-0"
                >
                  <SearchIcon className="size-3.5" />
                  <span>Jump to</span>
                  <kbd className="pointer-events-none ml-1 inline-flex h-5 items-center rounded-[var(--radius-small)] border border-white/25 bg-white/15 px-1.5 tabular-nums text-[10px] font-medium text-white/90">
                    ⌘K
                  </kbd>
                </Button>
              )}

              {showThemeToggle && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0 text-white hover:bg-white/15 hover:text-white"
                      onClick={onToggleTheme}
                      aria-label="Toggle color theme"
                    >
                      {theme === "light" ? (
                        <MoonIcon className="size-4" />
                      ) : (
                        <SunIcon className="size-4" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Switch to {theme === "light" ? "dark" : "light"} theme
                  </TooltipContent>
                </Tooltip>
              )}

              {primaryAction && (
                <Button
                  size="sm"
                  onClick={primaryAction.onClick}
                  className="whitespace-nowrap shrink-0"
                >
                  <PlusIcon className="size-4" />
                  <span>{primaryAction.label}</span>
                </Button>
              )}
            </div>
          </header>

          <main className="flex-1 w-full p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </SidebarInset>

        <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
          <Command>
            <CommandInput placeholder="Search screens or actions..." />
            <CommandList>
              <CommandEmpty>No matching screen or action.</CommandEmpty>
              <CommandGroup heading="Screens">
                {navItems.map((item) => (
                  <CommandItem
                    key={item.id}
                    onSelect={() => {
                      onSelectNav(item.id)
                      setCommandOpen(false)
                    }}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
              {commandActions.length > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup heading="Actions">
                    {commandActions.map((act) => (
                      <CommandItem
                        key={act.id}
                        onSelect={() => {
                          act.onSelect()
                          setCommandOpen(false)
                        }}
                      >
                        {act.icon && <act.icon />}
                        <span>{act.label}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </CommandDialog>

        <Toaster theme={theme} />
      </SidebarProvider>
    </TooltipProvider>
  )
}
