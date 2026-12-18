import * as React from "react"
import {
  BellIcon,
  Building2Icon,
  FileTextIcon,
  FolderTreeIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LockIcon,
  LogOutIcon,
  PackageIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { CatalogSpecsView } from "@/src/vezaone/CatalogSpecsView"
import {
  INITIAL_VEZAONE_PRODUCTS,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import { DashboardView } from "@/src/vezaone/DashboardView"
import { DocumentsTrainingView } from "@/src/vezaone/DocumentsTrainingView"
import {
  EnterpriseApiView,
  type EnterpriseTab,
} from "@/src/vezaone/EnterpriseApiView"
import {
  INITIAL_BUSINESS_ACCOUNTS,
  INITIAL_BUSINESS_REGISTRATIONS,
  type BusinessAccountRecord,
  type BusinessRegistrationRecord,
} from "@/src/vezaone/enterprise-data"
import { GovernanceView } from "@/src/vezaone/GovernanceView"
import { ManufacturersClaimsView } from "@/src/vezaone/ManufacturersClaimsView"
import {
  INITIAL_BRAND_CLAIMS,
  INITIAL_MANUFACTURERS,
  type BrandClaimRecord,
  type ManufacturerRecord,
} from "@/src/vezaone/manufacturers-data"
import {
  INITIAL_TAXONOMY_INDUSTRIES,
  type TaxonomyIndustry,
} from "@/src/vezaone/taxonomy-data"
import { TaxonomyView } from "@/src/vezaone/TaxonomyView"
import {
  AuthScreen,
  WireframeShell,
  type NavItemConfig,
  type WireframeTheme,
} from "@/src/wireframe"

type BackendSectionId =
  | "dashboard"
  | "catalog"
  | "taxonomy"
  | "manufacturers"
  | "documents"
  | "enterprise"
  | "governance"

interface HeaderAlert {
  id: string
  title: string
  detail: string
  time: string
  targetSection: BackendSectionId
  unread: boolean
}

const INITIAL_ALERTS: HeaderAlert[] = [
  {
    id: "al-1",
    title: "New OEM profile claim submitted",
    detail: "Scott Safety requested ownership transfer for 148 SKUs.",
    time: "12m ago",
    targetSection: "manufacturers",
    unread: true,
  },
  {
    id: "al-2",
    title: "Certification awaiting verification",
    detail: "3M SecureFit X5000 ANSI Z89.1 Rev C uploaded.",
    time: "45m ago",
    targetSection: "documents",
    unread: true,
  },
  {
    id: "al-3",
    title: "Procurement sync retry needed",
    detail: "Apex Construction ERP delta export failed (attempt 3).",
    time: "2h ago",
    targetSection: "enterprise",
    unread: false,
  },
]

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    group: "Overview",
    icon: LayoutDashboardIcon,
  },
  {
    id: "catalog",
    label: "Catalog & Specs",
    group: "Platform Data",
    icon: PackageIcon,
  },
  {
    id: "taxonomy",
    label: "Taxonomy",
    group: "Platform Data",
    icon: FolderTreeIcon,
  },
  {
    id: "manufacturers",
    label: "Manufacturers & Claims",
    group: "Platform Data",
    icon: Building2Icon,
  },
  {
    id: "documents",
    label: "Documents & Training",
    group: "Platform Data",
    icon: FileTextIcon,
  },
  {
    id: "enterprise",
    label: "Enterprise & API",
    group: "Operations",
    icon: KeyRoundIcon,
  },
  {
    id: "governance",
    label: "Access & Governance",
    group: "Administration",
    icon: ShieldCheckIcon,
  },
]

export default function App() {
  const [theme] = React.useState<WireframeTheme>("light")
  const [activeSection, setActiveSection] =
    React.useState<BackendSectionId>("dashboard")
  const [signedOutGate, setSignedOutGate] = React.useState(false)
  const [alerts, setAlerts] = React.useState<HeaderAlert[]>(INITIAL_ALERTS)
  const [alertsOpen, setAlertsOpen] = React.useState(false)

  // Shared live state across modules
  const [products, setProducts] = React.useState<VezaOneProduct[]>(
    INITIAL_VEZAONE_PRODUCTS
  )
  const [industries, setIndustries] = React.useState<TaxonomyIndustry[]>(
    INITIAL_TAXONOMY_INDUSTRIES
  )
  const [manufacturers, setManufacturers] = React.useState<
    ManufacturerRecord[]
  >(INITIAL_MANUFACTURERS)
  const [claims, setClaims] =
    React.useState<BrandClaimRecord[]>(INITIAL_BRAND_CLAIMS)
  const [businessAccounts, setBusinessAccounts] = React.useState<
    BusinessAccountRecord[]
  >(INITIAL_BUSINESS_ACCOUNTS)
  const [businessRegistrations, setBusinessRegistrations] = React.useState<
    BusinessRegistrationRecord[]
  >(INITIAL_BUSINESS_REGISTRATIONS)

  const activeIndustryNames = React.useMemo(
    () =>
      industries.filter((i) => i.status === "Active").map((i) => i.name),
    [industries]
  )

  // Cross-module drill-down jump targets
  const [jumpProductId, setJumpProductId] = React.useState<string | null>(null)
  const [jumpClaimId, setJumpClaimId] = React.useState<string | null>(null)
  const [jumpRegistrationId, setJumpRegistrationId] = React.useState<
    string | null
  >(null)
  const [jumpEnterpriseTab, setJumpEnterpriseTab] =
    React.useState<EnterpriseTab | null>(null)

  const handleOpenProduct = React.useCallback((productId: string) => {
    setJumpProductId(productId)
    setActiveSection("catalog")
  }, [])

  const handleOpenClaim = React.useCallback((claimId: string) => {
    setJumpClaimId(claimId)
    setActiveSection("manufacturers")
  }, [])

  const handleOpenRegistration = React.useCallback((registrationId: string) => {
    setJumpRegistrationId(registrationId)
    setJumpEnterpriseTab("registrations")
    setActiveSection("enterprise")
  }, [])

  const handleNavigateRegistrations = React.useCallback(() => {
    setJumpRegistrationId(null)
    setJumpEnterpriseTab("registrations")
    setActiveSection("enterprise")
  }, [])

  const clearJumpProduct = React.useCallback(() => setJumpProductId(null), [])
  const clearJumpClaim = React.useCallback(() => setJumpClaimId(null), [])
  const clearEnterpriseJump = React.useCallback(() => {
    setJumpRegistrationId(null)
    setJumpEnterpriseTab(null)
  }, [])

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [theme])

  const unreadCount = alerts.filter((a) => a.unread).length

  if (signedOutGate) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 gap-6">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheckIcon className="size-4" />
          <span>VezaOne Superadmin Portal · Sign-In Gate</span>
        </div>
        <AuthScreen
          appName="VezaOne Superadmin Sign-In"
          onAuthenticate={({ email }) => {
            setSignedOutGate(false)
            toast.success(`Signed in as ${email}`)
          }}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSignedOutGate(false)}
        >
          Preview Logged-In State
        </Button>
      </div>
    )
  }

  return (
    <WireframeShell
      brandTitle="VezaOne Admin"
      brandSubtitle="Superadmin Backend"
      navItems={NAV_ITEMS}
      activeNavId={activeSection}
      onSelectNav={(id) => setActiveSection(id as BackendSectionId)}
      showCommandButton={false}
      showThemeToggle={false}
      headerExtras={
        <div className="flex items-center gap-3">
          {/* Alerts Popover */}
          <Popover open={alertsOpen} onOpenChange={setAlertsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 whitespace-nowrap shrink-0"
                aria-label="Open system alerts"
              >
                <BellIcon className="size-4" />
                <span className="font-mono text-xs tabular-nums">
                  {unreadCount}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <span className="font-heading text-sm font-semibold">
                  Alerts
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAlerts((prev) =>
                        prev.map((a) => ({ ...a, unread: false }))
                      )
                    }
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="flex flex-col">
                {alerts.map((alert, idx) => (
                  <React.Fragment key={alert.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setAlerts((prev) =>
                          prev.map((a) =>
                            a.id === alert.id ? { ...a, unread: false } : a
                          )
                        )
                        setActiveSection(alert.targetSection)
                        setAlertsOpen(false)
                      }}
                      className="flex flex-col gap-1 px-4 py-3 text-left hover:bg-muted/60 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-medium ${
                            alert.unread
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          {alert.title}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                          {alert.time}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {alert.detail}
                      </span>
                    </button>
                    {idx < alerts.length - 1 && <Separator />}
                  </React.Fragment>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          {/* Logged-in User Info + Sign Out Icon */}
          <div className="flex items-center gap-2.5 pl-1">
            <Avatar className="size-7">
              <AvatarFallback className="text-xs font-medium">
                SA
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:flex flex-col items-start text-left leading-none">
              <span className="text-xs font-medium text-foreground">
                Superadmin
              </span>
              <span className="text-[11px] text-muted-foreground">
                superadmin@vezaone.example
              </span>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                  onClick={() => setSignedOutGate(true)}
                  aria-label="Sign out"
                >
                  <LogOutIcon className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Sign Out</TooltipContent>
            </Tooltip>
          </div>
        </div>
      }
      theme={theme}
      onToggleTheme={() => {}}
      commandActions={[
        {
          id: "cmd-signin-gate",
          label: "Preview Superadmin Sign-In Gate",
          icon: LockIcon,
          onSelect: () => setSignedOutGate(true),
        },
      ]}
    >
      {activeSection === "dashboard" ? (
        <DashboardView
          products={products}
          setProducts={setProducts}
          manufacturers={manufacturers}
          claims={claims}
          registrations={businessRegistrations}
          onOpenProduct={handleOpenProduct}
          onOpenClaim={handleOpenClaim}
          onOpenRegistration={handleOpenRegistration}
          onNavigateCatalog={() => setActiveSection("catalog")}
          onNavigateManufacturers={() => setActiveSection("manufacturers")}
          onNavigateRegistrations={handleNavigateRegistrations}
        />
      ) : activeSection === "catalog" ? (
        <CatalogSpecsView
          products={products}
          setProducts={setProducts}
          initialEditingProductId={jumpProductId}
          onClearInitialEditingProductId={clearJumpProduct}
        />
      ) : activeSection === "taxonomy" ? (
        <TaxonomyView industries={industries} setIndustries={setIndustries} />
      ) : activeSection === "manufacturers" ? (
        <ManufacturersClaimsView
          manufacturers={manufacturers}
          setManufacturers={setManufacturers}
          claims={claims}
          setClaims={setClaims}
          products={products}
          initialClaimId={jumpClaimId}
          onClearInitialClaimId={clearJumpClaim}
          onOpenProduct={handleOpenProduct}
        />
      ) : activeSection === "documents" ? (
        <DocumentsTrainingView
          products={products}
          onOpenProduct={handleOpenProduct}
        />
      ) : activeSection === "enterprise" ? (
        <EnterpriseApiView
          accounts={businessAccounts}
          setAccounts={setBusinessAccounts}
          registrations={businessRegistrations}
          setRegistrations={setBusinessRegistrations}
          activeIndustries={activeIndustryNames}
          initialRegistrationId={jumpRegistrationId}
          initialTab={jumpEnterpriseTab}
          onClearInitialNavigation={clearEnterpriseJump}
        />
      ) : (
        <GovernanceView manufacturers={manufacturers} />
      )}
    </WireframeShell>
  )
}
