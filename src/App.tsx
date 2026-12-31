import * as React from "react"
import {
  BellIcon,
  Building2Icon,
  FileTextIcon,
  FolderTreeIcon,
  ImagesIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LockIcon,
  LogOutIcon,
  PackageIcon,
  SettingsIcon,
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
  type ProductLifecycleStatus,
  type VezaOneProduct,
} from "@/src/vezaone/catalog-data"
import { DashboardView } from "@/src/vezaone/DashboardView"
import {
  DocumentsTrainingView,
  type DocumentsTab,
} from "@/src/vezaone/DocumentsTrainingView"
import {
  INITIAL_TRAINING_LINKS,
  type TrainingLinkRecord,
} from "@/src/vezaone/documents-data"
import {
  EnterpriseApiView,
  type EnterpriseTab,
} from "@/src/vezaone/EnterpriseApiView"
import { WorkspaceBreadcrumbProvider } from "@/src/vezaone/WorkspaceBreadcrumb"
import {
  INITIAL_BULK_EXPORTS,
  INITIAL_BUSINESS_ACCOUNTS,
  INITIAL_BUSINESS_REGISTRATIONS,
  type BulkExportRecord,
  type BusinessAccountRecord,
  type BusinessRegistrationRecord,
} from "@/src/vezaone/enterprise-data"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { GlobalAdminSearch } from "@/src/vezaone/GlobalAdminSearch"
import {
  GovernanceView,
  type GovernanceTab,
} from "@/src/vezaone/GovernanceView"
import {
  ManufacturersClaimsView,
  type ManufacturersTab,
} from "@/src/vezaone/ManufacturersClaimsView"
import {
  INITIAL_MANUFACTURERS,
  INITIAL_BRAND_CLAIMS,
  type BrandClaimRecord,
  type ManufacturerRecord,
} from "@/src/vezaone/manufacturers-data"
import { MediaLibraryView } from "@/src/vezaone/MediaLibraryView"
import {
  INITIAL_SPEC_ATTRIBUTES,
  INITIAL_SPEC_TEMPLATES,
  type SpecAttributeDefinition,
  type SpecTemplate,
} from "@/src/vezaone/spec-data"
import {
  INITIAL_TAXONOMY_CATEGORIES,
  INITIAL_TAXONOMY_INDUSTRIES,
  type TaxonomyCategory,
  type TaxonomyIndustry,
} from "@/src/vezaone/taxonomy-data"
import {
  INITIAL_PLATFORM_SETTINGS,
  SettingsView,
  type PlatformSettingsState,
} from "@/src/vezaone/SettingsView"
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
  | "media"
  | "enterprise"
  | "governance"
  | "settings"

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
  ...(ENABLE_API_FEATURE
    ? [
        {
          id: "al-3",
          title: "Procurement sync retry needed",
          detail: "3M ERP delta export failed (attempt 3).",
          time: "2h ago",
          targetSection: "enterprise" as BackendSectionId,
          unread: false,
        },
      ]
    : []),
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
    label: "Product Catalog",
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
    label: "OEMs",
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
    id: "media",
    label: "Media",
    group: "Platform Data",
    icon: ImagesIcon,
  },
  ...(ENABLE_API_FEATURE
    ? [
        {
          id: "enterprise",
          label: "API Management",
          group: "Operations",
          icon: KeyRoundIcon,
        },
      ]
    : []),
  {
    id: "governance",
    label: "Users & Roles",
    group: "Administration",
    icon: ShieldCheckIcon,
  },
  {
    id: "settings",
    label: "Settings",
    group: "Administration",
    icon: SettingsIcon,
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
  const [categories, setCategories] = React.useState<TaxonomyCategory[]>(
    INITIAL_TAXONOMY_CATEGORIES
  )
  const [industries, setIndustries] = React.useState<TaxonomyIndustry[]>(
    INITIAL_TAXONOMY_INDUSTRIES
  )
  const [templates, setTemplates] = React.useState<SpecTemplate[]>(
    INITIAL_SPEC_TEMPLATES
  )
  const [attributes, setAttributes] = React.useState<SpecAttributeDefinition[]>(
    INITIAL_SPEC_ATTRIBUTES
  )
  const [trainingLinks, setTrainingLinks] = React.useState<
    TrainingLinkRecord[]
  >(INITIAL_TRAINING_LINKS)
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
  const [bulkExports, setBulkExports] =
    React.useState<BulkExportRecord[]>(INITIAL_BULK_EXPORTS)
  const [platformSettings, setPlatformSettings] =
    React.useState<PlatformSettingsState>(INITIAL_PLATFORM_SETTINGS)

  const activeIndustryNames = React.useMemo(
    () =>
      industries.filter((i) => i.status === "Active").map((i) => i.name),
    [industries]
  )

  // Cross-module drill-down jump targets
  const [jumpProductId, setJumpProductId] = React.useState<string | null>(null)
  const [jumpCatalogTemplateId, setJumpCatalogTemplateId] = React.useState<
    string | null
  >(null)
  const [jumpCatalogLifecycle, setJumpCatalogLifecycle] =
    React.useState<ProductLifecycleStatus | null>(null)
  const [jumpTaxonomyTemplateId, setJumpTaxonomyTemplateId] = React.useState<
    string | null
  >(null)
  const [jumpManufacturerId, setJumpManufacturerId] = React.useState<
    string | null
  >(null)
  const [jumpClaimId, setJumpClaimId] = React.useState<string | null>(null)
  const [jumpManufacturersTab, setJumpManufacturersTab] =
    React.useState<ManufacturersTab | null>(null)
  const [jumpDocumentsTab, setJumpDocumentsTab] =
    React.useState<DocumentsTab | null>(null)
  const [jumpRegistrationId, setJumpRegistrationId] = React.useState<
    string | null
  >(null)
  const [jumpEnterpriseTab, setJumpEnterpriseTab] =
    React.useState<EnterpriseTab | null>(null)
  const [jumpGovernanceTab, setJumpGovernanceTab] =
    React.useState<GovernanceTab | null>(null)

  const handleSaveAttribute = React.useCallback(
    (attr: SpecAttributeDefinition, isNew: boolean) => {
      setAttributes((prev) =>
        isNew
          ? [attr, ...prev]
          : prev.map((a) => (a.id === attr.id ? attr : a))
      )
    },
    []
  )

  const handleViewTemplateProducts = React.useCallback((templateId: string) => {
    setJumpCatalogLifecycle(null)
    setJumpProductId(null)
    setJumpCatalogTemplateId(templateId)
    setActiveSection("catalog")
  }, [])

  const handleOpenTemplateFromCatalog = React.useCallback(
    (templateId: string) => {
      setJumpTaxonomyTemplateId(templateId)
      setActiveSection("taxonomy")
    },
    []
  )

  const handleOpenProduct = React.useCallback((productId: string) => {
    setJumpCatalogLifecycle(null)
    setJumpCatalogTemplateId(null)
    setJumpProductId(productId)
    setActiveSection("catalog")
  }, [])

  const handleNavigateCatalogUnfiltered = React.useCallback(() => {
    setJumpCatalogLifecycle(null)
    setJumpCatalogTemplateId(null)
    setJumpProductId(null)
    setActiveSection("catalog")
  }, [])

  const handleNavigateCatalogLifecycle = React.useCallback(
    (status: ProductLifecycleStatus) => {
      setJumpCatalogTemplateId(null)
      setJumpProductId(null)
      setJumpCatalogLifecycle(status)
      setActiveSection("catalog")
    },
    []
  )

  const handleOpenManufacturer = React.useCallback((manufacturerId: string) => {
    setJumpManufacturerId(manufacturerId)
    setActiveSection("manufacturers")
  }, [])

  const handleOpenClaim = React.useCallback((claimId: string) => {
    setJumpClaimId(claimId)
    setActiveSection("manufacturers")
  }, [])

  const handleNavigateDocuments = React.useCallback(() => {
    setJumpDocumentsTab("documents")
    setActiveSection("documents")
  }, [])

  const handleNavigateTrainingLinks = React.useCallback(() => {
    setJumpDocumentsTab("training-links")
    setActiveSection("documents")
  }, [])

  const handleOpenRegistration = React.useCallback((registrationId: string) => {
    setJumpRegistrationId(registrationId)
    setJumpManufacturersTab("registrations")
    setActiveSection("manufacturers")
  }, [])

  const handleNavigateRegistrations = React.useCallback(() => {
    setJumpRegistrationId(null)
    setJumpManufacturersTab("registrations")
    setActiveSection("manufacturers")
  }, [])

  const handleNavigateEnterpriseSync = React.useCallback(() => {
    if (!ENABLE_API_FEATURE) return
    setJumpEnterpriseTab("api-keys")
    setActiveSection("enterprise")
  }, [])

  const handleNavigateEnterpriseExports = React.useCallback(() => {
    if (!ENABLE_API_FEATURE) return
    setJumpEnterpriseTab("exports")
    setActiveSection("enterprise")
  }, [])

  const handleNavigateAuditLog = React.useCallback(() => {
    setJumpGovernanceTab("audit")
    setActiveSection("governance")
  }, [])

  const clearJumpProduct = React.useCallback(() => setJumpProductId(null), [])
  const clearJumpCatalogTemplate = React.useCallback(
    () => setJumpCatalogTemplateId(null),
    []
  )
  const clearJumpCatalogLifecycle = React.useCallback(
    () => setJumpCatalogLifecycle(null),
    []
  )
  const clearJumpTaxonomyTemplate = React.useCallback(
    () => setJumpTaxonomyTemplateId(null),
    []
  )
  const clearJumpManufacturer = React.useCallback(
    () => setJumpManufacturerId(null),
    []
  )
  const clearJumpClaim = React.useCallback(() => setJumpClaimId(null), [])
  const clearJumpRegistration = React.useCallback(
    () => setJumpRegistrationId(null),
    []
  )
  const clearJumpManufacturersTab = React.useCallback(
    () => setJumpManufacturersTab(null),
    []
  )
  const clearJumpDocumentsTab = React.useCallback(
    () => setJumpDocumentsTab(null),
    []
  )
  const clearEnterpriseJump = React.useCallback(() => {
    setJumpEnterpriseTab(null)
  }, [])
  const clearGovernanceJump = React.useCallback(
    () => setJumpGovernanceTab(null),
    []
  )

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
      headerCenter={
        <GlobalAdminSearch
          products={products}
          manufacturers={manufacturers}
          claims={claims}
          registrations={businessRegistrations}
          onSelectProduct={handleOpenProduct}
          onSelectManufacturer={handleOpenManufacturer}
          onSelectClaim={handleOpenClaim}
          onSelectRegistration={handleOpenRegistration}
        />
      }
      headerExtras={
        <div className="flex items-center gap-3">
          {/* Alerts Popover */}
          <Popover open={alertsOpen} onOpenChange={setAlertsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative size-9 rounded-md text-white hover:bg-white/15 hover:text-white aria-expanded:bg-white/20 aria-expanded:text-white shrink-0"
                aria-label={
                  unreadCount > 0
                    ? `Open system alerts (${unreadCount} unread)`
                    : "Open system alerts"
                }
              >
                <span className="relative inline-flex items-center justify-center">
                  <BellIcon className="size-5 text-white" />
                  {unreadCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-[var(--yellow)] ring-2 ring-[var(--blue)]"
                    />
                  )}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5">
                  <span className="font-heading text-sm font-semibold text-[var(--text-primary)]">
                    Alerts
                  </span>
                  {unreadCount > 0 && (
                    <span className="text-xs font-normal text-[var(--text-muted)] tabular-nums">
                      ({unreadCount} unread)
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setAlerts((prev) =>
                        prev.map((a) => ({ ...a, unread: false }))
                      )
                    }
                    className="text-xs font-medium text-[var(--text-link)] hover:underline transition-colors cursor-pointer"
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
                      className="flex flex-col gap-1 px-4 py-3 text-left hover:bg-[var(--surface-hover)]/65 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold leading-snug ${
                            alert.unread
                              ? "text-[var(--text-primary)]"
                              : "text-[var(--text-muted)]"
                          }`}
                        >
                          {alert.title}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                          {alert.time}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {alert.detail}
                      </span>
                    </button>
                    {idx < alerts.length - 1 && <Separator />}
                  </React.Fragment>
                ))}
              </div>
            </PopoverContent>
          </Popover>

          <span
            aria-hidden="true"
            className="h-6 w-px bg-white/20 shrink-0"
          />

          {/* Logged-in User Info + Sign Out Icon */}
          <div className="flex items-center gap-2.5">
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="bg-[var(--yellow)] text-[var(--text-primary)] text-xs font-bold">
                SA
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:flex flex-col items-start justify-center text-left leading-none">
              <span className="text-xs font-semibold text-white">
                Superadmin
              </span>
              <span className="text-[11px] text-white/75 mt-1">
                superadmin@vezaone.example
              </span>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0 rounded-md text-white/90 hover:bg-white/15 hover:text-white sm:ml-1"
                  onClick={() => setSignedOutGate(true)}
                  aria-label="Sign out"
                >
                  <LogOutIcon className="size-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Sign out</TooltipContent>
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
      <WorkspaceBreadcrumbProvider
        onNavigateDashboard={() => setActiveSection("dashboard")}
      >
      {activeSection === "dashboard" ? (
        <DashboardView
          products={products}
          setProducts={setProducts}
          categories={categories}
          trainingLinks={trainingLinks}
          manufacturers={manufacturers}
          claims={claims}
          registrations={businessRegistrations}
          businessAccounts={businessAccounts}
          bulkExports={bulkExports}
          onOpenProduct={handleOpenProduct}
          onOpenClaim={handleOpenClaim}
          onOpenRegistration={handleOpenRegistration}
          onNavigateCatalog={handleNavigateCatalogUnfiltered}
          onNavigateCatalogLifecycle={handleNavigateCatalogLifecycle}
          onNavigateTaxonomy={() => setActiveSection("taxonomy")}
          onNavigateDocuments={handleNavigateDocuments}
          onNavigateTrainingLinks={handleNavigateTrainingLinks}
          onNavigateManufacturers={() => setActiveSection("manufacturers")}
          onNavigateRegistrations={handleNavigateRegistrations}
          onNavigateEnterpriseSync={handleNavigateEnterpriseSync}
          onNavigateEnterpriseExports={handleNavigateEnterpriseExports}
          onNavigateAuditLog={handleNavigateAuditLog}
        />
      ) : activeSection === "catalog" ? (
        <CatalogSpecsView
          products={products}
          setProducts={setProducts}
          categories={categories}
          templates={templates}
          attributes={attributes}
          onSaveAttribute={handleSaveAttribute}
          onOpenTemplate={handleOpenTemplateFromCatalog}
          trainingLinks={trainingLinks}
          setTrainingLinks={setTrainingLinks}
          initialEditingProductId={jumpProductId}
          onClearInitialEditingProductId={clearJumpProduct}
          initialTemplateFilterId={jumpCatalogTemplateId}
          onClearInitialTemplateFilterId={clearJumpCatalogTemplate}
          initialLifecycleFilter={jumpCatalogLifecycle}
          onClearInitialLifecycleFilter={clearJumpCatalogLifecycle}
          onManageTrainingLinks={handleNavigateTrainingLinks}
        />
      ) : activeSection === "taxonomy" ? (
        <TaxonomyView
          categories={categories}
          setCategories={setCategories}
          industries={industries}
          setIndustries={setIndustries}
          templates={templates}
          setTemplates={setTemplates}
          attributes={attributes}
          setAttributes={setAttributes}
          products={products}
          onViewTemplateProducts={handleViewTemplateProducts}
          initialTemplateId={jumpTaxonomyTemplateId}
          onClearInitialNavigation={clearJumpTaxonomyTemplate}
        />
      ) : activeSection === "manufacturers" ? (
        <ManufacturersClaimsView
          manufacturers={manufacturers}
          setManufacturers={setManufacturers}
          claims={claims}
          setClaims={setClaims}
          registrations={businessRegistrations}
          setRegistrations={setBusinessRegistrations}
          products={products}
          initialManufacturerId={jumpManufacturerId}
          onClearInitialManufacturerId={clearJumpManufacturer}
          initialClaimId={jumpClaimId}
          onClearInitialClaimId={clearJumpClaim}
          initialRegistrationId={jumpRegistrationId}
          onClearInitialRegistrationId={clearJumpRegistration}
          initialTab={jumpManufacturersTab}
          onClearInitialTab={clearJumpManufacturersTab}
          onOpenProduct={handleOpenProduct}
        />
      ) : activeSection === "documents" ? (
        <DocumentsTrainingView
          products={products}
          categories={categories}
          trainingLinks={trainingLinks}
          setTrainingLinks={setTrainingLinks}
          initialTab={jumpDocumentsTab}
          onClearInitialTab={clearJumpDocumentsTab}
          onOpenProduct={handleOpenProduct}
        />
      ) : activeSection === "media" ? (
        <MediaLibraryView
          products={products}
          setProducts={setProducts}
          onOpenProduct={handleOpenProduct}
        />
      ) : ENABLE_API_FEATURE && activeSection === "enterprise" ? (
        <EnterpriseApiView
          accounts={businessAccounts}
          setAccounts={setBusinessAccounts}
          exportsList={bulkExports}
          setExportsList={setBulkExports}
          activeIndustries={activeIndustryNames}
          initialTab={jumpEnterpriseTab}
          onClearInitialNavigation={clearEnterpriseJump}
        />
      ) : activeSection === "governance" ? (
        <GovernanceView
          manufacturers={manufacturers}
          initialTab={jumpGovernanceTab}
          onClearInitialTab={clearGovernanceJump}
        />
      ) : (
        <SettingsView
          settings={platformSettings}
          onSaveSettings={setPlatformSettings}
        />
      )}
      </WorkspaceBreadcrumbProvider>
    </WireframeShell>
  )
}
