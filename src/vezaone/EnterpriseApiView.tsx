import * as React from "react"
import {
  ArrowLeftIcon,
  Building2Icon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  DownloadIcon,
  GlobeIcon,
  KeyRoundIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  RefreshCwIcon,
  SaveIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UserIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { MetricStrip, RecordDialog, type MetricItem } from "@/src/wireframe"
import {
  buildNewAccountFields,
  INITIAL_API_KEYS,
  INITIAL_BULK_EXPORTS,
  INITIAL_BUSINESS_ACCOUNTS,
  NEW_API_KEY_FIELDS,
  NEW_EXPORT_FIELDS,
  type AccountStatus,
  type ApiKeyRecord,
  type BulkExportRecord,
  type BusinessAccountRecord,
  type BusinessRegistrationRecord,
  type BusinessRegistrationStatus,
  type PlanTier,
  type SyncHealth,
} from "@/src/vezaone/enterprise-data"

export type EnterpriseTab = "accounts" | "registrations" | "api-keys" | "exports"

interface EnterpriseApiViewProps {
  accounts: BusinessAccountRecord[]
  setAccounts: React.Dispatch<React.SetStateAction<BusinessAccountRecord[]>>
  registrations: BusinessRegistrationRecord[]
  setRegistrations: React.Dispatch<
    React.SetStateAction<BusinessRegistrationRecord[]>
  >
  activeIndustries: string[]
  initialRegistrationId?: string | null
  initialTab?: EnterpriseTab | null
  onClearInitialNavigation?: () => void
}

function getDisplaySyncStatus(account: BusinessAccountRecord): SyncHealth {
  if (
    !account.erpConnector ||
    account.erpConnector.toLowerCase() === "none configured"
  ) {
    return "Not configured"
  }
  return account.procurementSyncStatus
}

function OpsStatusBadge({ status }: { status: string }) {
  if (
    status === "Active" ||
    status === "Healthy" ||
    status === "Completed" ||
    status === "Approved"
  ) {
    return (
      <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium leading-none text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400 whitespace-nowrap">
        {status}
      </span>
    )
  }
  if (
    status === "Degraded" ||
    status === "Trial" ||
    status === "Scheduled" ||
    status === "Pending review" ||
    status === "Changes requested"
  ) {
    return (
      <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium leading-none text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-400 whitespace-nowrap">
        {status}
      </span>
    )
  }
  if (
    status === "Failed" ||
    status === "Revoked" ||
    status === "Suspended" ||
    status === "Rejected"
  ) {
    return (
      <span className="inline-flex items-center rounded border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium leading-none text-destructive whitespace-nowrap">
        {status}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground whitespace-nowrap">
      {status}
    </span>
  )
}

export function EnterpriseApiView({
  accounts,
  setAccounts,
  registrations,
  setRegistrations,
  activeIndustries,
  initialRegistrationId,
  initialTab,
  onClearInitialNavigation,
}: EnterpriseApiViewProps) {
  const [activeTab, setActiveTab] = React.useState<EnterpriseTab>(
    initialRegistrationId ? "registrations" : (initialTab ?? "accounts")
  )
  const [apiKeys, setApiKeys] = React.useState<ApiKeyRecord[]>(INITIAL_API_KEYS)
  const [exportsList, setExportsList] =
    React.useState<BulkExportRecord[]>(INITIAL_BULK_EXPORTS)

  // Drill-down IDs
  const [editingAccountId, setEditingAccountId] = React.useState<string | null>(
    null
  )
  const [reviewingRegId, setReviewingRegId] = React.useState<string | null>(
    initialRegistrationId ?? null
  )
  const [editingKeyId, setEditingKeyId] = React.useState<string | null>(null)
  const [editingExportId, setEditingExportId] = React.useState<string | null>(
    null
  )

  // Sync external navigation jumps (e.g., from Dashboard)
  React.useEffect(() => {
    if (initialRegistrationId) {
      setActiveTab("registrations")
      setReviewingRegId(initialRegistrationId)
      setEditingAccountId(null)
      setEditingKeyId(null)
      setEditingExportId(null)
      onClearInitialNavigation?.()
    } else if (initialTab) {
      setActiveTab(initialTab)
      setReviewingRegId(null)
      setEditingAccountId(null)
      setEditingKeyId(null)
      setEditingExportId(null)
      onClearInitialNavigation?.()
    }
  }, [initialRegistrationId, initialTab, onClearInitialNavigation])

  // Filters
  const [accSearch, setAccSearch] = React.useState("")
  const [accTierFilter, setAccTierFilter] = React.useState<string>("all")

  const [regSearch, setRegSearch] = React.useState("")
  const [regStatusFilter, setRegStatusFilter] = React.useState<string>("all")

  const [keySearch, setKeySearch] = React.useState("")
  const [keyStatusFilter, setKeyStatusFilter] = React.useState<string>("all")

  const [expSearch, setExpSearch] = React.useState("")
  const [expFormatFilter, setExpFormatFilter] = React.useState<string>("all")

  // Create dialogs
  const [createAccountOpen, setCreateAccountOpen] = React.useState(false)
  const [createKeyOpen, setCreateKeyOpen] = React.useState(false)
  const [createExportOpen, setCreateExportOpen] = React.useState(false)

  // Dynamic account creation fields using active industries from Taxonomy
  const newAccountFields = React.useMemo(
    () => buildNewAccountFields(activeIndustries),
    [activeIndustries]
  )

  // Unconditional drill-down lookups (Rules of Hooks safe)
  const editingAccount = React.useMemo(
    () => accounts.find((a) => a.id === editingAccountId) ?? null,
    [accounts, editingAccountId]
  )
  const reviewingRegistration = React.useMemo(
    () => registrations.find((r) => r.id === reviewingRegId) ?? null,
    [registrations, reviewingRegId]
  )
  const editingKey = React.useMemo(
    () => apiKeys.find((k) => k.id === editingKeyId) ?? null,
    [apiKeys, editingKeyId]
  )
  const editingExport = React.useMemo(
    () => exportsList.find((ex) => ex.id === editingExportId) ?? null,
    [exportsList, editingExportId]
  )

  // Filtered lists
  const filteredAccounts = React.useMemo(() => {
    const q = accSearch.trim().toLowerCase()
    return accounts.filter((a) => {
      if (accTierFilter !== "all" && a.planTier !== accTierFilter) return false
      if (!q) return true
      return (
        a.organization.toLowerCase().includes(q) ||
        a.industry.toLowerCase().includes(q) ||
        a.erpConnector.toLowerCase().includes(q)
      )
    })
  }, [accounts, accSearch, accTierFilter])

  const filteredRegistrations = React.useMemo(() => {
    const q = regSearch.trim().toLowerCase()
    return registrations.filter((r) => {
      if (regStatusFilter !== "all" && r.status !== regStatusFilter)
        return false
      if (!q) return true
      return (
        r.brandName.toLowerCase().includes(q) ||
        r.legalCompanyName.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q) ||
        r.primaryIndustry.toLowerCase().includes(q) ||
        r.corporateEmail.toLowerCase().includes(q)
      )
    })
  }, [registrations, regSearch, regStatusFilter])

  const filteredKeys = React.useMemo(() => {
    const q = keySearch.trim().toLowerCase()
    return apiKeys.filter((k) => {
      if (keyStatusFilter !== "all" && k.status !== keyStatusFilter)
        return false
      if (!q) return true
      return (
        k.label.toLowerCase().includes(q) ||
        k.accountName.toLowerCase().includes(q) ||
        k.maskedKey.toLowerCase().includes(q)
      )
    })
  }, [apiKeys, keySearch, keyStatusFilter])

  const filteredExports = React.useMemo(() => {
    const q = expSearch.trim().toLowerCase()
    return exportsList.filter((ex) => {
      if (expFormatFilter !== "all" && ex.format !== expFormatFilter)
        return false
      if (!q) return true
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.accountName.toLowerCase().includes(q) ||
        ex.exportType.toLowerCase().includes(q)
      )
    })
  }, [exportsList, expSearch, expFormatFilter])

  // KPI metrics anchored to spec totals
  const accDelta = accounts.length - INITIAL_BUSINESS_ACCOUNTS.length
  const initialActiveKeys = INITIAL_API_KEYS.filter(
    (k) => k.status === "Active"
  ).length
  const currentActiveKeys = apiKeys.filter((k) => k.status === "Active").length
  const initialSyncs = INITIAL_BUSINESS_ACCOUNTS.filter((a) => {
    const syncStatus = getDisplaySyncStatus(a)
    return syncStatus !== "Paused" && syncStatus !== "Not configured"
  }).length
  const currentSyncs = accounts.filter((a) => {
    const syncStatus = getDisplaySyncStatus(a)
    return syncStatus !== "Paused" && syncStatus !== "Not configured"
  }).length
  const initialScheduled = INITIAL_BULK_EXPORTS.filter(
    (e) => e.schedule !== "On-demand"
  ).length
  const currentScheduled = exportsList.filter(
    (e) => e.schedule !== "On-demand"
  ).length
  const pendingRegistrationsCount = registrations.filter(
    (r) => r.status === "Pending review"
  ).length

  const metrics: MetricItem[] = [
    {
      id: "ent-accounts",
      label: "Business accounts",
      value: 84 + accDelta,
      helper:
        pendingRegistrationsCount > 0
          ? `${pendingRegistrationsCount} pending registration${pendingRegistrationsCount === 1 ? "" : "s"}`
          : "Enterprise, business & trial orgs",
    },
    {
      id: "ent-keys",
      label: "Active API keys",
      value: Math.max(0, 36 + (currentActiveKeys - initialActiveKeys)),
      helper: "Scoped credentials in production",
    },
    {
      id: "ent-syncs",
      label: "Procurement syncs",
      value: Math.max(0, 19 + (currentSyncs - initialSyncs)),
      helper: "Active ERP & webhook bridges",
    },
    {
      id: "ent-exports",
      label: "Scheduled exports",
      value: Math.max(0, 12 + (currentScheduled - initialScheduled)),
      helper: "Automated CSV & JSON deliveries",
    },
  ]

  function handleApproveRegistration(reg: BusinessRegistrationRecord) {
    setRegistrations((prev) =>
      prev.map((item) =>
        item.id === reg.id
          ? {
              ...item,
              status: "Approved" as BusinessRegistrationStatus,
              reviewNote: undefined,
            }
          : item
      )
    )

    const exists = accounts.some(
      (a) => a.organization.toLowerCase() === reg.brandName.toLowerCase()
    )
    if (!exists) {
      const nextId = `ACC-${101 + accounts.length}`
      const newAccount: BusinessAccountRecord = {
        id: nextId,
        organization: reg.brandName,
        industry: reg.primaryIndustry,
        contactEmail: reg.corporateEmail,
        planTier: "Business",
        activeSeats: 1,
        seatLimit: 50,
        status: "Active",
        erpConnector: "None configured",
        procurementSyncStatus: "Not configured",
        lastSyncAt: "Not configured",
        features: {
          enterpriseSearch: true,
          complianceReports: true,
          apiAccess: false,
          customCatalogViews: false,
        },
      }
      setAccounts((prev) => [newAccount, ...prev])
    }

    setReviewingRegId(null)
    toast.success(
      `Approved ${reg.brandName} and published profile to business accounts`
    )
  }

  function handleRejectOrRequestChanges(
    reg: BusinessRegistrationRecord,
    decision: "Changes requested" | "Rejected",
    note: string
  ) {
    setRegistrations((prev) =>
      prev.map((item) =>
        item.id === reg.id
          ? {
              ...item,
              status: decision,
              reviewNote:
                note.trim() ||
                (decision === "Changes requested"
                  ? "Please verify company registration details and re-submit."
                  : "Application did not meet VezaOne verification requirements."),
            }
          : item
      )
    )
    setReviewingRegId(null)
    toast.success(
      decision === "Changes requested"
        ? `Requested changes from ${reg.brandName}`
        : `Rejected registration for ${reg.brandName}`
    )
  }

  // Drill-down 1: Business Account Editor
  if (editingAccount) {
    return (
      <BusinessAccountEditor
        account={editingAccount}
        activeIndustries={activeIndustries}
        onBack={() => setEditingAccountId(null)}
        onSave={(updated) => {
          setAccounts((prev) =>
            prev.map((a) => (a.id === updated.id ? updated : a))
          )
          setEditingAccountId(null)
          toast.success(`Saved account settings for ${updated.organization}`)
        }}
        onDelete={(id) => {
          const target = accounts.find((a) => a.id === id)
          setAccounts((prev) => prev.filter((a) => a.id !== id))
          setEditingAccountId(null)
          if (target) toast.success(`Removed account ${target.organization}`)
        }}
      />
    )
  }

  // Drill-down 2: Registration Review Screen
  if (reviewingRegistration) {
    return (
      <RegistrationReviewDetail
        registration={reviewingRegistration}
        onBack={() => setReviewingRegId(null)}
        onApprove={() => handleApproveRegistration(reviewingRegistration)}
        onRejectOrRequest={(decision, note) =>
          handleRejectOrRequestChanges(reviewingRegistration, decision, note)
        }
      />
    )
  }

  // Drill-down 3: API Key Detail Editor
  if (editingKey) {
    return (
      <ApiKeyDetailEditor
        apiKey={editingKey}
        onBack={() => setEditingKeyId(null)}
        onSave={(updated) => {
          setApiKeys((prev) =>
            prev.map((k) => (k.id === updated.id ? updated : k))
          )
          setEditingKeyId(null)
          toast.success(`Saved API key "${updated.label}"`)
        }}
      />
    )
  }

  // Drill-down 4: Bulk Export Detail Editor
  if (editingExport) {
    return (
      <BulkExportDetailEditor
        exportJob={editingExport}
        onBack={() => setEditingExportId(null)}
        onSave={(updated) => {
          setExportsList((prev) =>
            prev.map((ex) => (ex.id === updated.id ? updated : ex))
          )
          setEditingExportId(null)
          toast.success(`Updated export job "${updated.name}"`)
        }}
        onDelete={(id) => {
          const target = exportsList.find((ex) => ex.id === id)
          setExportsList((prev) => prev.filter((ex) => ex.id !== id))
          setEditingExportId(null)
          if (target) toast.success(`Deleted export job "${target.name}"`)
        }}
      />
    )
  }

  const primaryCtaLabel =
    activeTab === "accounts"
      ? "Add business account"
      : activeTab === "api-keys"
        ? "Create API key"
        : activeTab === "exports"
          ? "Schedule export"
          : null

  function handlePrimaryCta() {
    if (activeTab === "accounts") setCreateAccountOpen(true)
    else if (activeTab === "api-keys") setCreateKeyOpen(true)
    else if (activeTab === "exports") setCreateExportOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
          Enterprise & API
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage enterprise business accounts, incoming business registrations, API credentials, procurement ERP syncs, and scheduled catalog exports.
        </p>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as EnterpriseTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger
              value="accounts"
              className="whitespace-nowrap shrink-0"
            >
              Business accounts ({accounts.length})
            </TabsTrigger>
            <TabsTrigger
              value="registrations"
              className="whitespace-nowrap shrink-0"
            >
              Business registrations ({pendingRegistrationsCount})
            </TabsTrigger>
            <TabsTrigger
              value="api-keys"
              className="whitespace-nowrap shrink-0"
            >
              API keys & sync ({apiKeys.length})
            </TabsTrigger>
            <TabsTrigger value="exports" className="whitespace-nowrap shrink-0">
              Bulk exports ({exportsList.length})
            </TabsTrigger>
          </TabsList>

          {primaryCtaLabel && (
            <Button
              onClick={handlePrimaryCta}
              className="self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              {primaryCtaLabel}
            </Button>
          )}
        </div>

        {/* TAB 1: BUSINESS ACCOUNTS */}
        <TabsContent value="accounts" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={accSearch}
                onChange={(e) => setAccSearch(e.target.value)}
                placeholder="Search organization, industry, or ERP..."
                className="pl-9"
              />
            </div>

            <Select value={accTierFilter} onValueChange={setAccTierFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Plan tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tiers</SelectItem>
                <SelectItem value="Enterprise">Enterprise</SelectItem>
                <SelectItem value="Business">Business</SelectItem>
                <SelectItem value="Trial">Trial</SelectItem>
              </SelectContent>
            </Select>

            {(accSearch || accTierFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAccSearch("")
                  setAccTierFilter("all")
                }}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
              <div className="col-span-4">Organization</div>
              <div className="col-span-2">Plan tier</div>
              <div className="col-span-2">Active seats</div>
              <div className="col-span-2">Status & sync</div>
              <div className="col-span-2 text-right" />
            </div>

            <div className="divide-y divide-border">
              {filteredAccounts.map((acc) => {
                const syncBadge = getDisplaySyncStatus(acc)
                return (
                  <div
                    key={acc.id}
                    onClick={() => setEditingAccountId(acc.id)}
                    className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 lg:col-span-4">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                        <Building2Icon className="size-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-medium text-foreground truncate">
                          {acc.organization}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          {acc.industry} · {acc.erpConnector}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground lg:hidden">
                          <span>{acc.planTier}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {acc.activeSeats}/{acc.seatLimit} seats
                          </span>
                          <OpsStatusBadge status={acc.status} />
                          <OpsStatusBadge status={syncBadge} />
                        </div>
                      </div>
                    </div>

                    <div className="hidden lg:block lg:col-span-2 text-sm text-foreground">
                      {acc.planTier}
                    </div>

                    <div className="hidden lg:block lg:col-span-2 text-sm text-muted-foreground tabular-nums">
                      {acc.activeSeats} / {acc.seatLimit}
                    </div>

                    <div className="hidden lg:flex lg:col-span-2 flex-wrap items-center gap-1.5">
                      <OpsStatusBadge status={acc.status} />
                      <OpsStatusBadge status={syncBadge} />
                    </div>

                    <div className="lg:col-span-2 flex justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto whitespace-nowrap"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingAccountId(acc.id)
                        }}
                      >
                        View details
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </TabsContent>

        {/* TAB 2: BUSINESS REGISTRATIONS */}
        <TabsContent value="registrations" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={regSearch}
                onChange={(e) => setRegSearch(e.target.value)}
                placeholder="Search company, country, industry, or email..."
                className="pl-9"
              />
            </div>

            <Select value={regStatusFilter} onValueChange={setRegStatusFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Pending review">Pending review</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="Changes requested">
                  Changes requested
                </SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            {(regSearch || regStatusFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRegSearch("")
                  setRegStatusFilter("all")
                }}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            {filteredRegistrations.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No business registrations match the selected filters
                </p>
                <p className="text-sm text-muted-foreground mt-1 max-w-md">
                  Incoming applications from the public Register your business form will appear here for approval.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <div className="col-span-3">Company / Brand</div>
                  <div className="col-span-2">Country & industry</div>
                  <div className="col-span-3">Representative email</div>
                  <div className="col-span-1">Submitted</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      onClick={() => setReviewingRegId(reg.id)}
                      className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 lg:col-span-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/50 font-mono text-xs font-semibold text-foreground">
                          {reg.monogram}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-foreground truncate">
                            {reg.brandName}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {reg.legalCompanyName}
                          </span>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground lg:hidden">
                            <span>{reg.country}</span>
                            <span aria-hidden="true">·</span>
                            <span>{reg.primaryIndustry}</span>
                            <OpsStatusBadge status={reg.status} />
                          </div>
                          <span className="text-xs font-mono text-muted-foreground truncate mt-0.5 lg:hidden">
                            {reg.corporateEmail} · {reg.submittedAt}
                          </span>
                        </div>
                      </div>

                      <div className="hidden lg:flex lg:col-span-2 flex-col min-w-0 text-xs">
                        <span className="text-sm text-foreground truncate">
                          {reg.country}
                        </span>
                        <span className="text-muted-foreground truncate">
                          {reg.primaryIndustry}
                        </span>
                      </div>

                      <div className="hidden lg:flex lg:col-span-3 flex-col min-w-0">
                        <span className="font-mono text-xs text-foreground truncate">
                          {reg.corporateEmail}
                        </span>
                        <span className="text-xs text-muted-foreground truncate">
                          {reg.contactName} · {reg.jobTitle}
                        </span>
                      </div>

                      <div className="hidden lg:block lg:col-span-1 text-xs text-muted-foreground tabular-nums">
                        {reg.submittedAt}
                      </div>

                      <div className="hidden lg:block lg:col-span-1">
                        <OpsStatusBadge status={reg.status} />
                      </div>

                      <div className="lg:col-span-2 flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full sm:w-auto whitespace-nowrap"
                          onClick={(e) => {
                            e.stopPropagation()
                            setReviewingRegId(reg.id)
                          }}
                        >
                          View details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 3: API KEYS & SYNC */}
        <TabsContent value="api-keys" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={keySearch}
                onChange={(e) => setKeySearch(e.target.value)}
                placeholder="Search key label, account, or prefix..."
                className="pl-9"
              />
            </div>

            <Select value={keyStatusFilter} onValueChange={setKeyStatusFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Revoked">Revoked</SelectItem>
              </SelectContent>
            </Select>

            {(keySearch || keyStatusFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setKeySearch("")
                  setKeyStatusFilter("all")
                }}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
              <div className="col-span-4">API key & account</div>
              <div className="col-span-2">Key prefix</div>
              <div className="col-span-2">Rate limit</div>
              <div className="col-span-2">Sync health</div>
              <div className="col-span-2 text-right" />
            </div>

            <div className="divide-y divide-border">
              {filteredKeys.map((keyItem) => (
                <div
                  key={keyItem.id}
                  onClick={() => setEditingKeyId(keyItem.id)}
                  className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 lg:col-span-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                      <KeyRoundIcon className="size-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {keyItem.label}
                      </span>
                      <span className="text-xs text-muted-foreground truncate">
                        {keyItem.accountName} · {keyItem.scope}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs lg:hidden">
                        <span className="font-mono text-muted-foreground">
                          {keyItem.maskedKey}
                        </span>
                        <OpsStatusBadge status={keyItem.status} />
                        <OpsStatusBadge status={keyItem.syncHealth} />
                      </div>
                    </div>
                  </div>

                  <div className="hidden lg:block lg:col-span-2 font-mono text-xs text-muted-foreground">
                    {keyItem.maskedKey}
                  </div>

                  <div className="hidden lg:block lg:col-span-2 text-xs text-muted-foreground tabular-nums">
                    {keyItem.rateLimit}
                  </div>

                  <div className="hidden lg:flex lg:col-span-2 items-center gap-1.5">
                    <OpsStatusBadge status={keyItem.status} />
                    <OpsStatusBadge status={keyItem.syncHealth} />
                  </div>

                  <div className="lg:col-span-2 flex items-center justify-end gap-2">
                    {keyItem.status === "Active" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive whitespace-nowrap"
                        onClick={(e) => {
                          e.stopPropagation()
                          setApiKeys((prev) =>
                            prev.map((k) =>
                              k.id === keyItem.id
                                ? { ...k, status: "Revoked", syncHealth: "Paused" }
                                : k
                            )
                          )
                          toast.success(`Revoked API key "${keyItem.label}"`)
                        }}
                      >
                        Revoke
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingKeyId(keyItem.id)
                      }}
                    >
                      View details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* TAB 4: BULK EXPORTS */}
        <TabsContent value="exports" className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Search export job or account..."
                className="pl-9"
              />
            </div>

            <Select value={expFormatFilter} onValueChange={setExpFormatFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SlidersHorizontalIcon className="size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All formats</SelectItem>
                <SelectItem value="CSV">CSV</SelectItem>
                <SelectItem value="JSON">JSON</SelectItem>
              </SelectContent>
            </Select>

            {(expSearch || expFormatFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExpSearch("")
                  setExpFormatFilter("all")
                }}
              >
                <XIcon className="size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <Card className="shadow-none overflow-hidden">
            <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
              <div className="col-span-4">Export job</div>
              <div className="col-span-2">Format & type</div>
              <div className="col-span-3">Schedule & last run</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-2 text-right" />
            </div>

            <div className="divide-y divide-border">
              {filteredExports.map((exp) => (
                <div
                  key={exp.id}
                  onClick={() => setEditingExportId(exp.id)}
                  className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 lg:col-span-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                      <DownloadIcon className="size-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {exp.name}
                      </span>
                      <span className="text-xs text-muted-foreground truncate">
                        {exp.accountName} ·{" "}
                        <span className="tabular-nums">
                          {exp.recordCount.toLocaleString()} records
                        </span>
                      </span>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground lg:hidden">
                        <span className="font-mono">{exp.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{exp.exportType}</span>
                        <OpsStatusBadge status={exp.status} />
                      </div>
                    </div>
                  </div>

                  <div className="hidden lg:flex lg:col-span-2 flex-col text-xs">
                    <span className="font-mono font-medium text-foreground">
                      {exp.format}
                    </span>
                    <span className="text-muted-foreground">
                      {exp.exportType}
                    </span>
                  </div>

                  <div className="hidden lg:flex lg:col-span-3 flex-col text-xs text-muted-foreground">
                    <span className="text-foreground">{exp.schedule}</span>
                    <span>{exp.lastRunAt}</span>
                  </div>

                  <div className="hidden lg:block lg:col-span-1">
                    <OpsStatusBadge status={exp.status} />
                  </div>

                  <div className="lg:col-span-2 flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingExportId(exp.id)
                      }}
                    >
                      View details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <RecordDialog<BusinessAccountRecord>
        open={createAccountOpen}
        onOpenChange={setCreateAccountOpen}
        title="Add business account"
        description="Provision a new enterprise or business customer account."
        fields={newAccountFields}
        initialValues={{
          id: "",
          organization: "",
          industry: activeIndustries[0] ?? "Manufacturing",
          contactEmail: "",
          planTier: "Enterprise",
          activeSeats: 1,
          seatLimit: 100,
          status: "Active",
          erpConnector: "None configured",
          procurementSyncStatus: "Not configured",
          lastSyncAt: "Not configured",
          features: {
            enterpriseSearch: true,
            complianceReports: true,
            apiAccess: true,
            customCatalogViews: false,
          },
        }}
        submitLabel="Add account"
        onSubmit={(values) => {
          const nextId = `ACC-${101 + accounts.length}`
          const created: BusinessAccountRecord = {
            ...values,
            id: nextId,
            industry: values.industry || activeIndustries[0] || "Manufacturing",
            activeSeats: 1,
            seatLimit: values.planTier === "Enterprise" ? 150 : 50,
            status: values.planTier === "Trial" ? "Trial" : "Active",
            erpConnector: "None configured",
            procurementSyncStatus: "Not configured",
            lastSyncAt: "Not configured",
            features: {
              enterpriseSearch: true,
              complianceReports: true,
              apiAccess: values.planTier === "Enterprise",
              customCatalogViews: false,
            },
          }
          setAccounts((prev) => [created, ...prev])
          setActiveTab("accounts")
          setEditingAccountId(nextId)
          toast.success(`Added business account "${created.organization}"`)
        }}
      />

      <RecordDialog<ApiKeyRecord>
        open={createKeyOpen}
        onOpenChange={setCreateKeyOpen}
        title="Create API key"
        description="Issue a scoped API credential for enterprise search or ERP procurement sync."
        fields={NEW_API_KEY_FIELDS}
        initialValues={{
          id: "",
          label: "",
          accountName: accounts[0]?.organization ?? "",
          maskedKey: "",
          rateLimit: "600 req/min",
          scope: "Catalog + Compliance",
          webhookUrl: "",
          syncHealth: "Healthy",
          status: "Active",
          lastUsedAt: "Just created",
          createdAt: "Today",
        }}
        submitLabel="Create key"
        onSubmit={(values) => {
          const suffix = Math.random().toString(16).slice(2, 6)
          const nextId = `KEY-${301 + apiKeys.length}`
          const created: ApiKeyRecord = {
            ...values,
            id: nextId,
            maskedKey: `vz_live_••••••••${suffix}`,
            webhookUrl: "https://api.customer.example/webhooks/vezaone",
            syncHealth: "Healthy",
            status: "Active",
            lastUsedAt: "Never",
            createdAt: "Today",
          }
          setApiKeys((prev) => [created, ...prev])
          setEditingKeyId(nextId)
          toast.success(`Created API key "${created.label}"`)
        }}
      />

      <RecordDialog<BulkExportRecord>
        open={createExportOpen}
        onOpenChange={setCreateExportOpen}
        title="Schedule bulk export"
        description="Configure an automated or on-demand CSV/JSON catalog or compliance export."
        fields={NEW_EXPORT_FIELDS}
        initialValues={{
          id: "",
          name: "",
          accountName: accounts[0]?.organization ?? "",
          format: "CSV",
          exportType: "Catalog Snapshot",
          schedule: "Weekly · Mon 04:00 UTC",
          recordCount: 0,
          status: "Scheduled",
          lastRunAt: "Pending first run",
        }}
        submitLabel="Create export"
        onSubmit={(values) => {
          const nextId = `EXP-${501 + exportsList.length}`
          const created: BulkExportRecord = {
            ...values,
            id: nextId,
            schedule: "Weekly · Mon 04:00 UTC",
            recordCount: 1240,
            status: "Scheduled",
            lastRunAt: "Scheduled for next window",
          }
          setExportsList((prev) => [created, ...prev])
          setEditingExportId(nextId)
          toast.success(`Scheduled export "${created.name}"`)
        }}
      />
    </div>
  )
}

/* ==================== SUB-VIEW 1: BUSINESS ACCOUNT EDITOR ==================== */

function BusinessAccountEditor({
  account,
  activeIndustries,
  onBack,
  onSave,
  onDelete,
}: {
  account: BusinessAccountRecord
  activeIndustries: string[]
  onBack: () => void
  onSave: (updated: BusinessAccountRecord) => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = React.useState<BusinessAccountRecord>(account)

  React.useEffect(() => {
    setDraft(account)
  }, [account])

  // Ensure current industry remains selectable even if later set to Draft in Taxonomy
  const industryOptions = React.useMemo(() => {
    if (draft.industry && !activeIndustries.includes(draft.industry)) {
      return [draft.industry, ...activeIndustries]
    }
    return activeIndustries
  }, [activeIndustries, draft.industry])

  const displaySyncStatus = getDisplaySyncStatus(draft)

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.organization.trim()) {
      toast.error("Enter an organization name")
      return
    }
    onSave({ ...draft, organization: draft.organization.trim() })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to enterprise & API</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.planTier}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.status}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.organization}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive whitespace-nowrap"
              >
                <Trash2Icon className="size-4" />
                <span>Delete</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove business account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This disables enterprise access and revokes sync jobs for {draft.organization}.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(draft.id)}>
                  Remove account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="shadow-none lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Account overview
            </CardTitle>
            <CardDescription>
              Subscription tier, seat allocation, primary industry classification, and corporate contact.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="acc-org">Organization name</Label>
                <Input
                  id="acc-org"
                  value={draft.organization}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      organization: e.target.value,
                    }))
                  }
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Primary industry</Label>
                <Select
                  value={draft.industry}
                  onValueChange={(v) =>
                    setDraft((prev) => ({ ...prev, industry: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select primary industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {industryOptions.map((ind) => (
                      <SelectItem key={ind} value={ind}>
                        {ind}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="acc-email">Primary contact email</Label>
                <Input
                  id="acc-email"
                  value={draft.contactEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contactEmail: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Plan tier</Label>
                <Select
                  value={draft.planTier}
                  onValueChange={(v) =>
                    setDraft((prev) => ({ ...prev, planTier: v as PlanTier }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Enterprise">Enterprise</SelectItem>
                    <SelectItem value="Business">Business</SelectItem>
                    <SelectItem value="Trial">Trial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="acc-seats">Active seats</Label>
                <Input
                  id="acc-seats"
                  type="number"
                  value={draft.activeSeats}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      activeSeats: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="acc-limit">Seat limit</Label>
                <Input
                  id="acc-limit"
                  type="number"
                  value={draft.seatLimit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      seatLimit: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Account status</Label>
                <Select
                  value={draft.status}
                  onValueChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: v as AccountStatus,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Trial">Trial</SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Enabled features
              </CardTitle>
              <CardDescription>
                Control module entitlements for this business tenant.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {(
                [
                  {
                    key: "enterpriseSearch",
                    label: "Enterprise Search",
                    desc: "High-speed spec filtering across all 18 categories.",
                  },
                  {
                    key: "complianceReports",
                    label: "Compliance Reports",
                    desc: "Automated ANSI, EN, and NIOSH expiration tracking.",
                  },
                  {
                    key: "apiAccess",
                    label: "API Access",
                    desc: "Issue scoped REST API keys and webhook subscriptions.",
                  },
                  {
                    key: "customCatalogViews",
                    label: "Custom Catalog Views",
                    desc: "Curate company-approved PPE lists for site buyers.",
                  },
                ] as const
              ).map((feat) => (
                <div
                  key={feat.key}
                  className="flex items-start justify-between gap-3 rounded-md border p-3"
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{feat.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {feat.desc}
                    </span>
                  </div>
                  <Switch
                    checked={draft.features[feat.key]}
                    onCheckedChange={(checked) =>
                      setDraft((prev) => ({
                        ...prev,
                        features: { ...prev.features, [feat.key]: checked },
                      }))
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Procurement sync
              </CardTitle>
              <CardDescription>
                ERP connector health and manual delta trigger.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">ERP connector</span>
                <span className="font-medium">{draft.erpConnector}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Sync status</span>
                <OpsStatusBadge status={displaySyncStatus} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Last sync</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {draft.lastSyncAt}
                </span>
              </div>
              {displaySyncStatus !== "Not configured" && (
                <>
                  <Separator />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        procurementSyncStatus: "Healthy",
                        lastSyncAt: "Just now",
                      }))
                      toast.success(
                        `Triggered procurement sync for ${draft.organization}`
                      )
                    }}
                  >
                    <RefreshCwIcon className="size-3.5" />
                    Run sync now
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}

/* ==================== SUB-VIEW 2: REGISTRATION REVIEW DETAIL ==================== */

function RegistrationReviewDetail({
  registration,
  onBack,
  onApprove,
  onRejectOrRequest,
}: {
  registration: BusinessRegistrationRecord
  onBack: () => void
  onApprove: () => void
  onRejectOrRequest: (
    decision: "Changes requested" | "Rejected",
    note: string
  ) => void
}) {
  const [reviewNote, setReviewNote] = React.useState(
    registration.reviewNote ?? ""
  )

  React.useEffect(() => {
    setReviewNote(registration.reviewNote ?? "")
  }, [registration])

  const isPending = registration.status === "Pending review"

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to business registrations</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{registration.id}</span>
              <span aria-hidden="true">·</span>
              <span>Submitted {registration.submittedAt}</span>
              <OpsStatusBadge status={registration.status} />
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {registration.brandName}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive whitespace-nowrap"
              >
                <XCircleIcon className="size-4" />
                <span>Request changes / Reject</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Request changes or reject {registration.brandName}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Choose whether to ask {registration.contactName} for updated company details or decline this registration.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="flex flex-col gap-2 py-1">
                <Label htmlFor="reg-dialog-note">Reviewer note</Label>
                <Textarea
                  id="reg-dialog-note"
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Specify missing registration proof, domain verification issues, or required corrections..."
                />
              </div>
              <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-muted text-foreground hover:bg-muted/80"
                  onClick={() =>
                    onRejectOrRequest("Changes requested", reviewNote)
                  }
                >
                  Request changes
                </AlertDialogAction>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-destructive/90"
                  onClick={() => onRejectOrRequest("Rejected", reviewNote)}
                >
                  Reject application
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            type="button"
            size="sm"
            disabled={registration.status === "Approved"}
            onClick={onApprove}
            className="whitespace-nowrap"
          >
            <CheckCircle2Icon className="size-4" />
            <span>
              {registration.status === "Approved"
                ? "Profile published"
                : "Approve & publish profile"}
            </span>
          </Button>
        </div>
      </div>

      {/* Two clean cards mirroring the public Register your business form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Card 1: Company details */}
        <Card className="shadow-none lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
              <ClipboardCheckIcon className="size-4 text-muted-foreground" />
              Company details
            </CardTitle>
            <CardDescription>
              Business profile fields submitted via the public Register your business form.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {/* Logo placeholder + brand header */}
            <div className="flex items-center gap-4 rounded-md border border-dashed bg-muted/25 p-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-md border bg-background font-mono text-sm font-semibold text-foreground">
                {registration.monogram}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-foreground">
                  {registration.brandName}
                </span>
                <span className="text-xs text-muted-foreground font-mono truncate">
                  {registration.logoFileName || "No logo file uploaded"}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5">
                  Submitted brand logo asset
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Manufacturer / Brand name
                </p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.brandName}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Legal company name
                </p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.legalCompanyName}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Official website
                </p>
                <p className="text-sm font-mono text-foreground mt-0.5 flex items-center gap-1.5 break-all">
                  <GlobeIcon className="size-3.5 text-muted-foreground shrink-0" />
                  <span>{registration.website}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Country</p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.country}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Company email</p>
                <p className="text-sm font-mono text-foreground mt-0.5 break-all">
                  {registration.companyEmail}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Primary industry
                </p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.primaryIndustry}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Headquarters address
              </p>
              <p className="text-sm text-foreground mt-0.5 flex items-start gap-1.5">
                <MapPinIcon className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <span>{registration.headquartersAddress}</span>
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Company description
              </p>
              <p className="text-sm text-foreground mt-1 leading-relaxed">
                {registration.description}
              </p>
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Year established
                </p>
                <p className="text-sm font-medium font-mono tabular-nums text-foreground mt-0.5">
                  {registration.yearEstablished}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Company type</p>
                <p className="text-sm font-medium text-foreground mt-0.5">
                  {registration.companyType}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Employee count</p>
                <p className="text-sm font-medium tabular-nums text-foreground mt-0.5">
                  {registration.employeeCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Company registration number
                </p>
                <p className="text-sm font-mono text-foreground mt-0.5 break-all">
                  {registration.registrationNumber}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Representative details + review notes */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
                <UserIcon className="size-4 text-muted-foreground" />
                Representative details
              </CardTitle>
              <CardDescription>
                Primary authorized point of contact for account onboarding and verification.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <p className="text-xs text-muted-foreground">Contact name</p>
                  <p className="text-sm font-medium text-foreground mt-0.5">
                    {registration.contactName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Job title</p>
                  <p className="text-sm font-medium text-foreground mt-0.5">
                    {registration.jobTitle}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Corporate email
                  </p>
                  <p className="text-sm font-mono text-foreground mt-0.5 flex items-center gap-1.5 break-all">
                    <MailIcon className="size-3.5 text-muted-foreground shrink-0" />
                    <span>{registration.corporateEmail}</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Phone number</p>
                  <p className="text-sm font-mono text-foreground mt-0.5 flex items-center gap-1.5">
                    <PhoneIcon className="size-3.5 text-muted-foreground shrink-0" />
                    <span>{registration.phoneNumber}</span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Verification note
              </CardTitle>
              <CardDescription>
                Optional internal or applicant-facing note recorded with your decision.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  isPending
                    ? "Add verification notes or requested changes..."
                    : "No review notes recorded."
                }
              />
              {registration.reviewNote && (
                <p className="text-xs text-muted-foreground">
                  Last recorded note: {registration.reviewNote}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ==================== SUB-VIEW 3: API KEY DETAIL EDITOR ==================== */

function ApiKeyDetailEditor({
  apiKey,
  onBack,
  onSave,
}: {
  apiKey: ApiKeyRecord
  onBack: () => void
  onSave: (updated: ApiKeyRecord) => void
}) {
  const [draft, setDraft] = React.useState<ApiKeyRecord>(apiKey)

  React.useEffect(() => {
    setDraft(apiKey)
  }, [apiKey])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    onSave(draft)
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to enterprise & API</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.maskedKey}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.status}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.label}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {draft.status === "Active" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive whitespace-nowrap"
              onClick={() => {
                setDraft((prev) => ({
                  ...prev,
                  status: "Revoked",
                  syncHealth: "Paused",
                }))
                toast.success("Key marked as revoked — click Save changes")
              }}
            >
              Revoke key
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            Discard
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <Card className="shadow-none max-w-3xl">
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Credential & webhook configuration
          </CardTitle>
          <CardDescription>
            Rate limits, access scope, and ERP webhook endpoint health for {draft.accountName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="key-label">Key label</Label>
              <Input
                id="key-label"
                value={draft.label}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, label: e.target.value }))
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Masked credential</Label>
              <Input value={draft.maskedKey} readOnly className="font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label>Scope</Label>
              <Select
                value={draft.scope}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    scope: v as ApiKeyRecord["scope"],
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Read-only catalog">
                    Read-only catalog
                  </SelectItem>
                  <SelectItem value="Catalog + Compliance">
                    Catalog + Compliance
                  </SelectItem>
                  <SelectItem value="Full Procurement Sync">
                    Full Procurement Sync
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Rate limit</Label>
              <Select
                value={draft.rateLimit}
                onValueChange={(v) =>
                  setDraft((prev) => ({ ...prev, rateLimit: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="120 req/min">120 req/min</SelectItem>
                  <SelectItem value="300 req/min">300 req/min</SelectItem>
                  <SelectItem value="600 req/min">600 req/min</SelectItem>
                  <SelectItem value="1,200 req/min">1,200 req/min</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Sync health</Label>
              <Select
                value={draft.syncHealth}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    syncHealth: v as SyncHealth,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Healthy">Healthy</SelectItem>
                  <SelectItem value="Degraded">Degraded</SelectItem>
                  <SelectItem value="Paused">Paused</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="key-webhook">Webhook endpoint URL</Label>
            <Input
              id="key-webhook"
              value={draft.webhookUrl}
              className="font-mono text-xs"
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, webhookUrl: e.target.value }))
              }
            />
          </div>
        </CardContent>
      </Card>
    </form>
  )
}

/* ==================== SUB-VIEW 4: BULK EXPORT DETAIL EDITOR ==================== */

function BulkExportDetailEditor({
  exportJob,
  onBack,
  onSave,
  onDelete,
}: {
  exportJob: BulkExportRecord
  onBack: () => void
  onSave: (updated: BulkExportRecord) => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = React.useState<BulkExportRecord>(exportJob)

  React.useEffect(() => {
    setDraft(exportJob)
  }, [exportJob])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    onSave(draft)
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="w-fit -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4" />
            <span>Back to enterprise & API</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.format}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.status}</span>
            </div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight mt-1 text-balance">
              {draft.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setDraft((prev) => ({
                ...prev,
                status: "Completed",
                lastRunAt: "Just now",
              }))
              toast.success(`Executed ${draft.format} export "${draft.name}"`)
            }}
          >
            <RefreshCwIcon className="size-3.5" />
            Run export now
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => onDelete(draft.id)}
          >
            <Trash2Icon className="size-4" />
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <Card className="shadow-none max-w-3xl">
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Export job configuration
          </CardTitle>
          <CardDescription>
            Output format, cadence, and execution summary for {draft.accountName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="exp-name">Job name</Label>
            <Input
              id="exp-name"
              value={draft.name}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, name: e.target.value }))
              }
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label>Format</Label>
              <Select
                value={draft.format}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    format: v as BulkExportRecord["format"],
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CSV">CSV</SelectItem>
                  <SelectItem value="JSON">JSON</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Export type</Label>
              <Select
                value={draft.exportType}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    exportType: v as BulkExportRecord["exportType"],
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Catalog Snapshot">
                    Catalog Snapshot
                  </SelectItem>
                  <SelectItem value="Compliance Report">
                    Compliance Report
                  </SelectItem>
                  <SelectItem value="Procurement Delta">
                    Procurement Delta
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Schedule</Label>
              <Select
                value={draft.schedule}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    schedule: v as BulkExportRecord["schedule"],
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Daily · 02:00 UTC">
                    Daily · 02:00 UTC
                  </SelectItem>
                  <SelectItem value="Weekly · Mon 04:00 UTC">
                    Weekly · Mon 04:00 UTC
                  </SelectItem>
                  <SelectItem value="On-demand">On-demand</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/25 px-3 py-2.5 text-xs text-muted-foreground">
            <span>
              Last run:{" "}
              <strong className="text-foreground">{draft.lastRunAt}</strong>
            </span>
            <span className="tabular-nums">
              {draft.recordCount.toLocaleString()} records exported
            </span>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
