import * as React from "react"
import {
  Building2Icon,
  CheckIcon,
  ChevronsUpDownIcon,
  DownloadIcon,
  KeyRoundIcon,
  PlusIcon,
  RefreshCwIcon,
  SaveIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { MetricStrip, RecordDialog, type MetricItem } from "@/src/wireframe"
import {
  buildNewAccountFields,
  INITIAL_API_KEYS,
  INITIAL_BULK_EXPORTS,
  INITIAL_BUSINESS_ACCOUNTS,
  NEW_EXPORT_FIELDS,
  type AccountStatus,
  type ApiKeyRecord,
  type BulkExportRecord,
  type BusinessAccountRecord,
  type PlanTier,
  type SyncHealth,
} from "@/src/vezaone/enterprise-data"
import { resolveBrandLogoUrl } from "@/src/vezaone/manufacturers-data"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import {
  FilterSelect,
  TableFilterToolbar,
} from "@/src/vezaone/TableFilterToolbar"

export type EnterpriseTab = "accounts" | "api-keys" | "exports"

interface EnterpriseApiViewProps {
  accounts: BusinessAccountRecord[]
  setAccounts: React.Dispatch<React.SetStateAction<BusinessAccountRecord[]>>
  exportsList: BulkExportRecord[]
  setExportsList: React.Dispatch<React.SetStateAction<BulkExportRecord[]>>
  activeIndustries: string[]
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
  return <StatusIndicator status={status} />
}

export function EnterpriseApiView({
  accounts,
  setAccounts,
  exportsList,
  setExportsList,
  activeIndustries,
  initialTab,
  onClearInitialNavigation,
}: EnterpriseApiViewProps) {
  const [activeTab, setActiveTab] = React.useState<EnterpriseTab>(
    initialTab ?? "accounts"
  )
  const [apiKeys, setApiKeys] = React.useState<ApiKeyRecord[]>(INITIAL_API_KEYS)

  // Drill-down IDs
  const [editingAccountId, setEditingAccountId] = React.useState<string | null>(
    null
  )
  const [editingKeyId, setEditingKeyId] = React.useState<string | null>(null)
  const [editingExportId, setEditingExportId] = React.useState<string | null>(
    null
  )

  // Sync external navigation jumps (e.g., from Dashboard)
  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab)
      setEditingAccountId(null)
      setEditingKeyId(null)
      setEditingExportId(null)
      onClearInitialNavigation?.()
    }
  }, [initialTab, onClearInitialNavigation])

  // Filters
  const [accSearch, setAccSearch] = React.useState("")
  const [accTierFilter, setAccTierFilter] = React.useState<string>("all")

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
  const metrics: MetricItem[] = [
    {
      id: "ent-accounts",
      label: "API subscribers",
      value: 84 + accDelta,
      helper: "Enterprise, business & trial orgs",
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

  // Drill-down 1: API Subscriber Editor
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
          toast.success(`Saved subscriber settings for ${updated.organization}`)
        }}
        onDelete={(id) => {
          const target = accounts.find((a) => a.id === id)
          setAccounts((prev) => prev.filter((a) => a.id !== id))
          setEditingAccountId(null)
          if (target) toast.success(`Removed API subscriber ${target.organization}`)
        }}
      />
    )
  }

  // Drill-down 2: API Key Detail Editor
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
      ? "Add API subscriber"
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
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "API Management" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              API Management
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage API subscribers, API credentials, procurement ERP syncs, and scheduled catalog exports.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as EnterpriseTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
          <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
            <TabsTrigger
              value="accounts"
              className="whitespace-nowrap shrink-0"
            >
              <span>API subscribers</span>
              <TabCount count={accounts.length} />
            </TabsTrigger>
            <TabsTrigger
              value="api-keys"
              className="whitespace-nowrap shrink-0"
            >
              <span>API keys & sync</span>
              <TabCount count={apiKeys.length} />
            </TabsTrigger>
            <TabsTrigger value="exports" className="whitespace-nowrap shrink-0">
              <span>Bulk exports</span>
              <TabCount count={exportsList.length} />
            </TabsTrigger>
          </TabsList>

          {primaryCtaLabel && (
            <Button
              onClick={handlePrimaryCta}
              className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              {primaryCtaLabel}
            </Button>
          )}
        </div>

        <TabDescription className="pt-1">
          {activeTab === "api-keys"
            ? "Issue, rotate, and revoke access keys and monitor sync health."
            : activeTab === "exports"
              ? "Schedule and download full catalog feeds in CSV or JSON format."
              : "Manage organizations connected to the VezaOne catalog API and ERP syncs."}
        </TabDescription>

        {/* TAB 1: API SUBSCRIBERS */}
        <TabsContent value="accounts" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <TableFilterToolbar
              search={accSearch}
              onSearchChange={setAccSearch}
              searchPlaceholder="Search organization, industry, or ERP..."
              shownCount={filteredAccounts.length}
              totalCount={accounts.length}
              hasActiveFilters={Boolean(accSearch.trim()) || accTierFilter !== "all"}
              onReset={() => {
                setAccSearch("")
                setAccTierFilter("all")
              }}
              filters={
                <FilterSelect
                  label="Plan tier"
                  value={accTierFilter}
                  onValueChange={setAccTierFilter}
                  options={[
                    { value: "Enterprise", label: "Enterprise" },
                    { value: "Business", label: "Business" },
                    { value: "Trial", label: "Trial" },
                  ]}
                />
              }
            />
            {filteredAccounts.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No API subscribers match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or plan tier filter to view all subscribers.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <div className="col-span-4">Organization</div>
                  <div className="col-span-2">Plan tier</div>
                  <div className="col-span-2">Active seats</div>
                  <div className="col-span-2">Status & sync</div>
                  <div className="col-span-2 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredAccounts.map((acc) => {
                const syncBadge = getDisplaySyncStatus(acc)
                const logoUrl = resolveBrandLogoUrl(acc.organization)
                return (
                  <div
                    key={acc.id}
                    onClick={() => setEditingAccountId(acc.id)}
                    className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 lg:col-span-4">
                      {logoUrl ? (
                        <div className="flex size-9 p-1.5 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                          <img
                            src={logoUrl}
                            alt={`${acc.organization} logo`}
                            className="max-h-full max-w-full w-auto h-auto object-contain"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                          <Building2Icon className="size-4" />
                        </div>
                      )}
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

                    <div className="hidden lg:flex lg:col-span-2 flex-wrap items-center gap-x-3 gap-y-1">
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
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 2: API KEYS & SYNC */}
        <TabsContent value="api-keys" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <TableFilterToolbar
              search={keySearch}
              onSearchChange={setKeySearch}
              searchPlaceholder="Search key label, account, or prefix..."
              shownCount={filteredKeys.length}
              totalCount={apiKeys.length}
              hasActiveFilters={Boolean(keySearch.trim()) || keyStatusFilter !== "all"}
              onReset={() => {
                setKeySearch("")
                setKeyStatusFilter("all")
              }}
              filters={
                <FilterSelect
                  label="Status"
                  value={keyStatusFilter}
                  onValueChange={setKeyStatusFilter}
                  options={[
                    { value: "Active", label: "Active" },
                    { value: "Revoked", label: "Revoked" },
                  ]}
                />
              }
            />
            {filteredKeys.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No API keys match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or status filter to see all issued credentials.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <div className="col-span-3">API key & account</div>
                  <div className="col-span-2">Key prefix</div>
                  <div className="col-span-2">Rate limit</div>
                  <div className="col-span-2">Sync health</div>
                  <div className="col-span-3 text-right" />
                </div>

                <div className="divide-y divide-border">
                  {filteredKeys.map((keyItem) => (
                <div
                  key={keyItem.id}
                  onClick={() => setEditingKeyId(keyItem.id)}
                  className="flex flex-col gap-3 p-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-3 hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 lg:col-span-3">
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
                        <span className="tabular-nums text-muted-foreground">
                          {keyItem.maskedKey}
                        </span>
                        <OpsStatusBadge status={keyItem.status} />
                        <OpsStatusBadge status={keyItem.syncHealth} />
                      </div>
                    </div>
                  </div>

                  <div className="hidden lg:block lg:col-span-2 tabular-nums text-xs text-muted-foreground">
                    {keyItem.maskedKey}
                  </div>

                  <div className="hidden lg:block lg:col-span-2 text-xs text-muted-foreground tabular-nums">
                    {keyItem.rateLimit}
                  </div>

                  <div className="hidden lg:flex lg:col-span-2 flex-wrap items-center gap-x-3 gap-y-1">
                    <OpsStatusBadge status={keyItem.status} />
                    <OpsStatusBadge status={keyItem.syncHealth} />
                  </div>

                  <div className="lg:col-span-3 flex items-center justify-end gap-2">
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
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 4: BULK EXPORTS */}
        <TabsContent value="exports" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <TableFilterToolbar
              search={expSearch}
              onSearchChange={setExpSearch}
              searchPlaceholder="Search export job or account..."
              shownCount={filteredExports.length}
              totalCount={exportsList.length}
              hasActiveFilters={Boolean(expSearch.trim()) || expFormatFilter !== "all"}
              onReset={() => {
                setExpSearch("")
                setExpFormatFilter("all")
              }}
              filters={
                <FilterSelect
                  label="Format"
                  value={expFormatFilter}
                  onValueChange={setExpFormatFilter}
                  options={[
                    { value: "CSV", label: "CSV" },
                    { value: "JSON", label: "JSON" },
                  ]}
                />
              }
            />
            {filteredExports.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No bulk exports match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or format filter to see all scheduled exports.
                </p>
              </CardContent>
            ) : (
              <div>
                <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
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
                        <span className="tabular-nums">{exp.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{exp.exportType}</span>
                        <OpsStatusBadge status={exp.status} />
                      </div>
                    </div>
                  </div>

                  <div className="hidden lg:flex lg:col-span-2 flex-col text-xs">
                    <span className="tabular-nums text-sm font-medium text-foreground">
                      {exp.format}
                    </span>
                    <span className="text-muted-foreground">
                      {exp.exportType}
                    </span>
                  </div>

                  <div className="hidden lg:flex lg:col-span-3 flex-col text-xs text-muted-foreground">
                    <span className="text-sm text-foreground">{exp.schedule}</span>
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
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <RecordDialog<BusinessAccountRecord>
        open={createAccountOpen}
        onOpenChange={setCreateAccountOpen}
        title="Add API subscriber"
        description="Provision a new enterprise or business API subscriber."
        fields={newAccountFields}
        initialValues={{
          id: "",
          organization: "",
          industry: "",
          contactEmail: "",
          planTier: "" as BusinessAccountRecord["planTier"],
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
        submitLabel="Add subscriber"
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
          toast.success(`Added API subscriber "${created.organization}"`)
        }}
      />

      <CreateApiKeyDialog
        open={createKeyOpen}
        onOpenChange={setCreateKeyOpen}
        accounts={accounts}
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
          accountName: "",
          format: "" as BulkExportRecord["format"],
          exportType: "" as BulkExportRecord["exportType"],
          schedule: "" as BulkExportRecord["schedule"],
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
            schedule: values.schedule || "Weekly · Mon 04:00 UTC",
            recordCount: 1240,
            status: "Scheduled",
            lastRunAt:
              values.schedule === "On-demand"
                ? "Not run yet"
                : "Scheduled for next window",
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "API Management", onClick: onBack },
              { label: draft.organization || "API subscriber" },
            ]}
          />
          <div className="flex items-center gap-3">
            {resolveBrandLogoUrl(draft.organization) && (
              <div className="flex size-11 p-1.5 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                <img
                  src={resolveBrandLogoUrl(draft.organization)}
                  alt={`${draft.organization} logo`}
                  className="max-h-full max-w-full w-auto h-auto object-contain"
                />
              </div>
            )}
            <div>
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                {draft.organization}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span>{draft.id}</span>
                <span aria-hidden="true">·</span>
                <span>{draft.planTier}</span>
                <span aria-hidden="true">·</span>
                <StatusIndicator status={draft.status} />
              </div>
            </div>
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
            <ConfirmRemoveContent
              title="Remove API subscriber?"
              description={
                <>
                  This disables API access and revokes sync jobs for{" "}
                  <span className="font-semibold text-[#081b49]">
                    {draft.organization}
                  </span>
                  .
                </>
              }
              confirmLabel="Remove subscriber"
              onConfirm={() => onDelete(draft.id)}
            />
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
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Subscriber overview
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
                <Label>Subscriber status</Label>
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
          <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Enabled features
              </CardTitle>
              <CardDescription>
                Control module entitlements for this API subscriber.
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

          <Card className="border-[#D8E6F5] bg-[#F7FAFE]">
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
                <span className="tabular-nums text-xs text-muted-foreground">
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

/* ==================== SUB-VIEW 2: API KEY DETAIL EDITOR ==================== */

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "API Management", onClick: onBack },
              { label: draft.label || "API credential" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.label}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.maskedKey}</span>
              <span aria-hidden="true">·</span>
              <StatusIndicator status={draft.status} />
            </div>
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

      <Card className="max-w-3xl">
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
              <Input value={draft.maskedKey} readOnly className="tabular-nums" />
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
              className="tabular-nums text-xs"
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
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false)

  React.useEffect(() => {
    setDraft(exportJob)
    setDeleteConfirmOpen(false)
  }, [exportJob])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    onSave(draft)
  }

  return (
    <>
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "API Management", onClick: onBack },
              { label: draft.name || "Export schedule" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.format}</span>
              <span aria-hidden="true">·</span>
              <StatusIndicator status={draft.status} />
            </div>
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
            aria-label={`Delete ${draft.name}`}
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteConfirmOpen(true)}
          >
            <Trash2Icon className="size-4" />
          </Button>
          <Button type="submit" size="sm" className="whitespace-nowrap">
            <SaveIcon className="size-4" />
            <span>Save changes</span>
          </Button>
        </div>
      </div>

      <Card className="max-w-3xl">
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

    <ConfirmRemoveDialog
      open={deleteConfirmOpen}
      onOpenChange={setDeleteConfirmOpen}
      title="Delete export job?"
      description={`This will permanently remove the scheduled ${draft.format} export "${draft.name}". Existing downloaded files will not be affected.`}
      confirmLabel="Delete export job"
      onConfirm={() => onDelete(draft.id)}
    />
    </>
  )
}

/* ==================== DIALOG: CREATE API KEY ==================== */

const API_SCOPE_HELPERS: Record<ApiKeyRecord["scope"], string> = {
  "Read-only catalog":
    "Pulls product titles, SKUs, technical specs, images, and categories.",
  "Catalog + Compliance":
    "Includes catalog data plus datasheets, safety certifications, and lifecycle statuses.",
  "Full Procurement Sync":
    "Adds automated delta feeds, webhooks, and ERP endpoints (SAP Ariba, Coupa).",
}

const API_RATE_LIMIT_OPTIONS = [
  "120 req/min",
  "300 req/min",
  "600 req/min",
  "1,200 req/min",
] as const

function CreateApiKeyDialog({
  open,
  onOpenChange,
  accounts,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: BusinessAccountRecord[]
  onSubmit: (values: {
    label: string
    accountName: string
    scope: ApiKeyRecord["scope"]
    rateLimit: string
  }) => void
}) {
  const [label, setLabel] = React.useState("")
  const [selectedAccountId, setSelectedAccountId] = React.useState<string>("")
  const [accountPickerOpen, setAccountPickerOpen] = React.useState(false)
  const [accountSearch, setAccountSearch] = React.useState("")
  const [accountError, setAccountError] = React.useState<string | null>(null)
  const [scope, setScope] = React.useState<ApiKeyRecord["scope"] | "">("")
  const [rateLimit, setRateLimit] = React.useState<string>("")
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (open) {
      setLabel("")
      setSelectedAccountId("")
      setAccountPickerOpen(false)
      setAccountSearch("")
      setAccountError(null)
      setScope("")
      setRateLimit("")
    }
  }, [open])

  React.useEffect(() => {
    if (accountPickerOpen) {
      const id = window.requestAnimationFrame(() => {
        searchInputRef.current?.focus()
      })
      return () => window.cancelAnimationFrame(id)
    }
  }, [accountPickerOpen])

  const selectedAccount = React.useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) ?? null,
    [accounts, selectedAccountId]
  )

  const filteredAccounts = React.useMemo(() => {
    const q = accountSearch.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(
      (a) =>
        a.organization.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
    )
  }, [accounts, accountSearch])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const cleanLabel = label.trim()
    if (!cleanLabel) {
      toast.error("Enter a key label")
      return
    }
    if (!selectedAccount) {
      setAccountError("Select a valid API subscriber before creating the key.")
      return
    }
    if (!scope) {
      toast.error("Select an access scope")
      return
    }
    if (!rateLimit) {
      toast.error("Select a rate limit")
      return
    }
    onSubmit({
      label: cleanLabel,
      accountName: selectedAccount.organization,
      scope,
      rateLimit,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create API key</DialogTitle>
          <DialogDescription>
            Issue a scoped API credential for enterprise search or ERP procurement sync.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          {/* Key label */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-key-label">
              Key label <span className="text-[#c62828]">*</span>
            </Label>
            <Input
              id="create-key-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., SAP Production Sync"
              className="shadow-none"
              autoFocus
              required
            />
          </div>

          {/* Searchable API subscriber combobox */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-key-account">
              API subscriber <span className="text-[#c62828]">*</span>
            </Label>
            <Popover
              open={accountPickerOpen}
              onOpenChange={(nextOpen) => {
                setAccountPickerOpen(nextOpen)
                if (!nextOpen) setAccountSearch("")
              }}
            >
              <PopoverTrigger asChild>
                <button
                  id="create-key-account"
                  type="button"
                  role="combobox"
                  aria-expanded={accountPickerOpen}
                  aria-haspopup="listbox"
                  aria-invalid={Boolean(accountError)}
                  className={`flex h-10 w-full items-center justify-between gap-2 rounded-[var(--radius-field)] border bg-[var(--surface)] px-3 text-left text-sm leading-normal shadow-none outline-none transition-colors cursor-pointer focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/20 ${
                    accountError
                      ? "border-destructive ring-2 ring-destructive/15"
                      : "border-[var(--border-field)] hover:border-[#9ebfe2]"
                  }`}
                >
                  {selectedAccount ? (
                    <span className="flex items-center gap-1.5 truncate min-w-0">
                      <span className="font-medium text-[#081b49] truncate">
                        {selectedAccount.organization}
                      </span>
                      <span className="text-slate-400 shrink-0">·</span>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        {selectedAccount.id}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[var(--text-placeholder)] truncate">
                      Search and select an API subscriber...
                    </span>
                  )}
                  <ChevronsUpDownIcon className="size-4 shrink-0 text-slate-400" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={4}
                className="w-[var(--radix-popover-trigger-width)] gap-0 overflow-hidden rounded-[var(--radius-field)] border border-[var(--border-field)] bg-white p-0 shadow-[0_8px_24px_rgb(8_27_73_/_10%)]"
              >
                <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-2.5 py-2">
                  <SearchIcon className="size-3.5 shrink-0 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={accountSearch}
                    onChange={(e) => setAccountSearch(e.target.value)}
                    placeholder="Filter by subscriber name or ID..."
                    aria-label="Filter API subscribers"
                    className="w-full min-w-0 bg-transparent text-xs text-[#081b49] placeholder:text-[var(--text-placeholder)] outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.stopPropagation()
                        setAccountPickerOpen(false)
                      }
                    }}
                  />
                  {accountSearch && (
                    <button
                      type="button"
                      onClick={() => setAccountSearch("")}
                      aria-label="Clear filter"
                      className="inline-flex size-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <XIcon className="size-3" />
                    </button>
                  )}
                </div>

                <div
                  role="listbox"
                  aria-label="API subscribers"
                  className="max-h-56 overflow-y-auto p-1"
                  onWheel={(e) => e.stopPropagation()}
                >
                  {filteredAccounts.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-slate-500">
                      No matching API subscribers found
                    </div>
                  ) : (
                    filteredAccounts.map((acc) => {
                      const isSelected = acc.id === selectedAccountId
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setSelectedAccountId(acc.id)
                            setAccountError(null)
                            setAccountPickerOpen(false)
                            setAccountSearch("")
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-small)] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[var(--surface-tint)] text-[#081b49]"
                              : "text-[#081b49] hover:bg-[var(--surface-tint)]/80"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate min-w-0">
                            <span
                              className={`truncate ${
                                isSelected ? "font-semibold" : "font-medium"
                              }`}
                            >
                              {acc.organization}
                            </span>
                            <span className="text-slate-400 shrink-0">·</span>
                            <span className="text-slate-500 tabular-nums shrink-0">
                              {acc.id}
                            </span>
                          </span>
                          <CheckIcon
                            className={`size-3.5 shrink-0 text-[#0754ca] ${
                              isSelected ? "opacity-100" : "opacity-0"
                            }`}
                          />
                        </button>
                      )
                    })
                  )}
                </div>
              </PopoverContent>
            </Popover>
            {accountError && (
              <p className="text-xs text-[#c62828] mt-0.5">{accountError}</p>
            )}
          </div>

          {/* Access scope with dynamic helper text */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-key-scope">
              Access scope <span className="text-[#c62828]">*</span>
            </Label>
            <Select
              value={scope}
              onValueChange={(v) => setScope(v as ApiKeyRecord["scope"])}
            >
              <SelectTrigger
                id="create-key-scope"
                className="w-full min-w-0 shadow-none"
              >
                <SelectValue placeholder="Select access scope..." />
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
            <p className="text-xs text-slate-500 mt-1">
              {scope
                ? API_SCOPE_HELPERS[scope]
                : "Choose which catalog and compliance endpoints this key can access."}
            </p>
          </div>

          {/* Rate limit with helper text */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-key-rate-limit">
              Rate limit <span className="text-[#c62828]">*</span>
            </Label>
            <Select value={rateLimit} onValueChange={setRateLimit}>
              <SelectTrigger
                id="create-key-rate-limit"
                className="w-full min-w-0 tabular-nums shadow-none"
              >
                <SelectValue placeholder="Select rate limit..." />
              </SelectTrigger>
              <SelectContent>
                {API_RATE_LIMIT_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt} className="tabular-nums">
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-500 mt-1">
              Maximum API requests allowed per minute before throttling (HTTP 429).
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!selectedAccount || !scope || !rateLimit}
            >
              Create key
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

