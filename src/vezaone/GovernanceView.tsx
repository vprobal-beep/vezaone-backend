import * as React from "react"
import {
  BanIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  EyeIcon,
  HistoryIcon,
  LockIcon,
  MailIcon,
  PlusIcon,
  SaveIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserIcon,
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
import { Textarea } from "@/components/ui/textarea"
import { MetricStrip, RecordDialog, type MetricItem } from "@/src/wireframe"
import type { ManufacturerRecord } from "@/src/vezaone/manufacturers-data"
import {
  buildNewUserFields,
  INITIAL_AUDIT_EVENTS,
  INITIAL_GOVERNANCE_USERS,
  INITIAL_LEGAL_LINKS,
  INITIAL_ROLE_PERMISSIONS,
  INITIAL_SYSTEM_INDICATORS,
  INITIAL_VERIFICATION_STANDARDS,
  type AdminRoleName,
  type AuditEventRecord,
  type GovernanceUserRecord,
  type LegalDocLinkRecord,
  type PermissionLevel,
  type RoleGroup,
  type RolePermissionRecord,
  type ServiceHealthStatus,
  type SystemIndicatorRecord,
  type VerificationStandardRecord,
} from "@/src/vezaone/governance-data"
import { ActionOverflowMenu } from "@/src/vezaone/ActionOverflowMenu"
import {
  ConfirmRemoveContent,
  ConfirmRemoveDialog,
} from "@/src/vezaone/ConfirmRemoveDialog"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { StatusIndicator } from "@/src/vezaone/StatusIndicator"
import { TabDescription } from "@/src/vezaone/TabDescription"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"
import { cn } from "@/lib/utils"
import {
  DEFAULT_TABLE_USER_KEY,
  type FilterFieldConfig,
  type TableColumnDef,
  type TableGroupingOption,
  type TablePreferencesState,
} from "@/src/vezaone/configurable-table"
import {
  ConfigurableGroupHeader,
  ConfigurableGroupStrip,
  ConfigurableTableToolbar,
} from "@/src/vezaone/ConfigurableTableToolbar"
import { useConfigurableTableState } from "@/src/vezaone/useConfigurableTable"

export type GovernanceTab = "users" | "roles" | "audit" | "system"

const USERS_TABLE_ID = "governance-users"
const AUDIT_TABLE_ID = "governance-audit-log"

interface GovernanceViewProps {
  manufacturers: ManufacturerRecord[]
  initialTab?: GovernanceTab | null
  onClearInitialTab?: () => void
  currentUserKey?: string
}

const MODULE_LABELS: {
  key: keyof RolePermissionRecord["permissions"]
  label: string
}[] = [
  { key: "catalog", label: "Product Catalog" },
  { key: "taxonomy", label: "Taxonomy" },
  { key: "manufacturers", label: "OEMs" },
  { key: "documents", label: "Documents & Training" },
  ...(ENABLE_API_FEATURE
    ? [{ key: "enterprise" as const, label: "API Management" }]
    : []),
  { key: "governance", label: "Users & Roles" },
]

const PERMISSION_LEVELS: PermissionLevel[] = [
  "No access",
  "Read only",
  "Edit only",
  "Edit own profile",
  "Full access",
  "Full access (own brand)",
]

const ROLE_GROUP_META: Record<
  RoleGroup,
  { title: string; subtitle: string }
> = {
  backend: {
    title: "Backend users",
    subtitle: "Internal VezaOne staff with platform-wide access",
  },
  oem: {
    title: "OEM partner",
    subtitle: "External OEM accounts scoped strictly to their assigned brand",
  },
}

type DraftPermissions = Record<
  keyof RolePermissionRecord["permissions"],
  PermissionLevel | ""
>

const EMPTY_CUSTOM_PERMISSIONS: DraftPermissions = {
  catalog: "",
  taxonomy: "",
  manufacturers: "",
  documents: "",
  enterprise: "",
  governance: "",
}

function GovStatusBadge({ status }: { status: string }) {
  return <StatusIndicator status={status} />
}

function PermissionLevelSelect({
  value,
  onChange,
  moduleLabel,
}: {
  value: PermissionLevel | ""
  onChange: (next: PermissionLevel) => void
  moduleLabel: string
}) {
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as PermissionLevel)}
    >
      <SelectTrigger
        aria-label={`${moduleLabel} permission`}
        className="w-full sm:w-56 shrink-0"
      >
        <SelectValue placeholder="Select access level..." />
      </SelectTrigger>
      <SelectContent>
        {PERMISSION_LEVELS.map((level) => (
          <SelectItem key={level} value={level}>
            {level}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function GovernanceView({
  manufacturers,
  initialTab,
  onClearInitialTab,
  currentUserKey = DEFAULT_TABLE_USER_KEY,
}: GovernanceViewProps) {
  const [activeTab, setActiveTab] = React.useState<GovernanceTab>(
    initialTab ?? "users"
  )

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab)
      onClearInitialTab?.()
    }
  }, [initialTab, onClearInitialTab])
  const [users, setUsers] = React.useState<GovernanceUserRecord[]>(
    INITIAL_GOVERNANCE_USERS
  )
  const [roles, setRoles] = React.useState<RolePermissionRecord[]>(() =>
    ENABLE_API_FEATURE
      ? INITIAL_ROLE_PERMISSIONS
      : INITIAL_ROLE_PERMISSIONS.map((r) =>
          r.id === "ROLE-01"
            ? {
                ...r,
                description:
                  "Full administrative authority across catalog governance, OEM stewardship transfers, and system settings.",
              }
            : r
        )
  )
  const [auditEvents, setAuditEvents] = React.useState<AuditEventRecord[]>(() =>
    ENABLE_API_FEATURE
      ? INITIAL_AUDIT_EVENTS
      : INITIAL_AUDIT_EVENTS.filter((e) => e.category !== "API")
  )
  const [indicators, setIndicators] = React.useState<SystemIndicatorRecord[]>(
    () =>
      ENABLE_API_FEATURE
        ? INITIAL_SYSTEM_INDICATORS
        : INITIAL_SYSTEM_INDICATORS.filter((i) => i.id !== "SYS-02")
  )
  const [standards, setStandards] = React.useState<
    VerificationStandardRecord[]
  >(INITIAL_VERIFICATION_STANDARDS)
  const [legalLinks, setLegalLinks] = React.useState<LegalDocLinkRecord[]>(() =>
    ENABLE_API_FEATURE
      ? INITIAL_LEGAL_LINKS
      : INITIAL_LEGAL_LINKS.filter((l) => l.id !== "LNK-01")
  )

  // Drill-down IDs
  const [editingUserId, setEditingUserId] = React.useState<string | null>(null)
  const [editingRoleId, setEditingRoleId] = React.useState<string | null>(null)
  const [inspectingAuditId, setInspectingAuditId] = React.useState<
    string | null
  >(null)
  const [editingStandardId, setEditingStandardId] = React.useState<
    string | null
  >(null)

  // Create dialogs
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [createRoleOpen, setCreateRoleOpen] = React.useState(false)
  const [pendingDeleteUser, setPendingDeleteUser] =
    React.useState<GovernanceUserRecord | null>(null)

  // Dynamic role lists: internal (non-OEM) roles for the Users tab
  const roleNames = React.useMemo(() => roles.map((r) => r.role), [roles])
  const internalRoles = React.useMemo(
    () => roles.filter((r) => r.roleGroup !== "oem"),
    [roles]
  )
  const internalRoleNames = React.useMemo(
    () => internalRoles.map((r) => r.role),
    [internalRoles]
  )
  const oemRoleNames = React.useMemo(
    () =>
      new Set(roles.filter((r) => r.roleGroup === "oem").map((r) => r.role)),
    [roles]
  )
  const internalUsers = React.useMemo(
    () => users.filter((u) => !oemRoleNames.has(u.role)),
    [users, oemRoleNames]
  )
  const newUserFields = React.useMemo(
    () => buildNewUserFields(internalRoleNames, false),
    [internalRoleNames]
  )

  // Unconditional drill-down lookups (Rules of Hooks safe)
  const editingUser = React.useMemo(
    () => users.find((u) => u.id === editingUserId) ?? null,
    [users, editingUserId]
  )
  const editingRole = React.useMemo(
    () => roles.find((r) => r.id === editingRoleId) ?? null,
    [roles, editingRoleId]
  )
  const inspectingAudit = React.useMemo(
    () => auditEvents.find((a) => a.id === inspectingAuditId) ?? null,
    [auditEvents, inspectingAuditId]
  )
  const editingStandard = React.useMemo(
    () => standards.find((s) => s.id === editingStandardId) ?? null,
    [standards, editingStandardId]
  )

  // ==================== CONFIG: USERS ====================
  const userFilterFields = React.useMemo<
    FilterFieldConfig<GovernanceUserRecord>[]
  >(
    () => [
      {
        key: "role",
        label: "Role",
        type: "select",
        getValue: (u) => u.role,
        getOptions: () =>
          internalRoles.map((r) => ({ value: r.role, label: r.role })),
        allowEmptyChecks: false,
      },
      {
        key: "status",
        label: "Status",
        type: "select",
        getValue: (u) => u.status,
        getOptions: () => [
          { value: "Active", label: "Active" },
          { value: "Invited", label: "Invited" },
          { value: "Suspended", label: "Suspended" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "name",
        label: "Full name",
        type: "text",
        getValue: (u) => u.name,
      },
      {
        key: "email",
        label: "Email",
        type: "text",
        getValue: (u) => u.email,
      },
      {
        key: "scopedManufacturer",
        label: "OEM scope",
        type: "select",
        getValue: (u) => u.scopedManufacturer,
        getOptions: (rows) =>
          Array.from(
            new Set(
              rows.map((u) => u.scopedManufacturer.trim()).filter(Boolean)
            )
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((s) => ({ value: s, label: s })),
      },
      {
        key: "lastActive",
        label: "Last active",
        type: "text",
        getValue: (u) => u.lastActive,
      },
    ],
    [internalRoles]
  )

  const userColumns = React.useMemo<TableColumnDef<GovernanceUserRecord>[]>(
    () => [
      {
        key: "user",
        label: "User",
        header: "User",
        locked: true,
        gridTemplate: "minmax(230px, 2.5fr)",
        render: (user) => (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
              <UserIcon className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {user.name}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums truncate">
                {user.email}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "role",
        label: "Role",
        header: "Role",
        gridTemplate: "minmax(150px, 1.5fr)",
        render: (user) => (
          <span className="text-sm text-foreground">{user.role}</span>
        ),
      },
      {
        key: "scopedManufacturer",
        label: "OEM scope",
        header: "OEM scope",
        defaultVisible: false,
        gridTemplate: "minmax(130px, 1.2fr)",
        render: (user) => (
          <span className="text-xs text-muted-foreground truncate">
            {user.scopedManufacturer}
          </span>
        ),
      },
      {
        key: "lastActive",
        label: "Last active",
        header: "Last active",
        gridTemplate: "minmax(120px, 1.1fr)",
        render: (user) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {user.lastActive}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        header: "Status",
        gridTemplate: "minmax(100px, 0.9fr)",
        render: (user) => <GovStatusBadge status={user.status} />,
      },
    ],
    []
  )

  const userGroupingOptions = React.useMemo<
    TableGroupingOption<GovernanceUserRecord>[]
  >(
    () => [
      { key: "role", label: "Role", getGroupValue: (u) => u.role },
      { key: "status", label: "Status", getGroupValue: (u) => u.status },
      {
        key: "scopedManufacturer",
        label: "OEM scope",
        getGroupValue: (u) => u.scopedManufacturer,
      },
    ],
    []
  )

  const userDefaultPreferences = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["role", "status"],
      columnOrder: userColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        userColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [userColumns]
  )

  const userSearchPredicate = React.useCallback(
    (u: GovernanceUserRecord, q: string) =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.scopedManufacturer.toLowerCase().includes(q),
    []
  )

  const usersTable = useConfigurableTableState<GovernanceUserRecord>({
    tableId: USERS_TABLE_ID,
    currentUserKey,
    level: "simple",
    simpleFilterKeys: ["role", "status"],
    rows: internalUsers,
    fields: userFilterFields,
    columns: userColumns,
    groupingOptions: userGroupingOptions,
    defaultPreferences: userDefaultPreferences,
    searchPredicate: userSearchPredicate,
  })

  const usersGridStyle = React.useMemo(
    () => usersTable.buildGridStyle("80px"),
    [usersTable]
  )

  // ==================== CONFIG: AUDIT LOG ====================
  const auditFilterFields = React.useMemo<
    FilterFieldConfig<AuditEventRecord>[]
  >(
    () => [
      {
        key: "category",
        label: "Category",
        type: "select",
        getValue: (ev) => ev.category,
        getOptions: () => [
          { value: "Lifecycle", label: "Lifecycle" },
          { value: "Stewardship", label: "Stewardship" },
          ...(ENABLE_API_FEATURE ? [{ value: "API", label: "API" }] : []),
          { value: "Governance", label: "Governance" },
        ],
        allowEmptyChecks: false,
      },
      {
        key: "actor",
        label: "Actor",
        type: "select",
        getValue: (ev) => ev.actor,
        getOptions: (rows) =>
          Array.from(new Set(rows.map((ev) => ev.actor.trim()).filter(Boolean)))
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((a) => ({ value: a, label: a })),
      },
      {
        key: "actorRole",
        label: "Actor role",
        type: "select",
        getValue: (ev) => ev.actorRole,
        getOptions: (rows) =>
          Array.from(
            new Set(rows.map((ev) => ev.actorRole.trim()).filter(Boolean))
          )
            .sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: "base" })
            )
            .map((r) => ({ value: r, label: r })),
      },
      {
        key: "action",
        label: "Action",
        type: "text",
        getValue: (ev) => ev.action,
      },
      {
        key: "target",
        label: "Target",
        type: "text",
        getValue: (ev) => ev.target,
      },
      {
        key: "summary",
        label: "Summary",
        type: "text",
        getValue: (ev) => ev.summary,
      },
      {
        key: "id",
        label: "Event ID",
        type: "text",
        getValue: (ev) => ev.id,
      },
      {
        key: "timestamp",
        label: "Timestamp",
        type: "date",
        getValue: (ev) => ev.timestamp,
      },
    ],
    []
  )

  const auditColumns = React.useMemo<TableColumnDef<AuditEventRecord>[]>(
    () => [
      {
        key: "actionTarget",
        label: "Action & target",
        header: "Action & target",
        locked: true,
        gridTemplate: "minmax(260px, 3fr)",
        render: (ev) => (
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground mt-0.5">
              <HistoryIcon className="size-3.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground">
                {ev.action}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {ev.target}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "category",
        label: "Category",
        header: "Category",
        gridTemplate: "minmax(115px, 1fr)",
        render: (ev) => (
          <span className="inline-flex items-center rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-normal leading-none text-muted-foreground">
            {ev.category}
          </span>
        ),
      },
      {
        key: "actor",
        label: "Actor",
        header: "Actor",
        gridTemplate: "minmax(150px, 1.4fr)",
        render: (ev) => (
          <div className="flex flex-col text-xs min-w-0">
            <span className="text-sm text-foreground font-medium truncate">
              {ev.actor}
            </span>
            <span className="text-muted-foreground truncate">
              {ev.actorRole}
            </span>
          </div>
        ),
      },
      {
        key: "timestamp",
        label: "Timestamp",
        header: "Timestamp",
        gridTemplate: "minmax(120px, 1.1fr)",
        render: (ev) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {ev.timestamp}
          </span>
        ),
      },
      {
        key: "summary",
        label: "Summary",
        header: "Summary",
        defaultVisible: false,
        gridTemplate: "minmax(220px, 2fr)",
        render: (ev) => (
          <span className="text-xs text-muted-foreground line-clamp-2">
            {ev.summary}
          </span>
        ),
      },
      {
        key: "id",
        label: "Event ID",
        header: "Event ID",
        defaultVisible: false,
        gridTemplate: "minmax(95px, 0.8fr)",
        render: (ev) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {ev.id}
          </span>
        ),
      },
    ],
    []
  )

  const auditGroupingOptions = React.useMemo<
    TableGroupingOption<AuditEventRecord>[]
  >(
    () => [
      { key: "category", label: "Category", getGroupValue: (ev) => ev.category },
      { key: "actor", label: "Actor", getGroupValue: (ev) => ev.actor },
      {
        key: "actorRole",
        label: "Actor role",
        getGroupValue: (ev) => ev.actorRole,
      },
    ],
    []
  )

  const auditDefaultPreferences = React.useMemo<TablePreferencesState>(
    () => ({
      pinnedFields: ["category"],
      columnOrder: auditColumns.map((c) => c.key),
      visibleColumns: Object.fromEntries(
        auditColumns.map((c) => [c.key, c.defaultVisible !== false])
      ),
      groupBy: "none",
    }),
    [auditColumns]
  )

  const auditSearchPredicate = React.useCallback(
    (ev: AuditEventRecord, q: string) =>
      ev.action.toLowerCase().includes(q) ||
      ev.actor.toLowerCase().includes(q) ||
      ev.target.toLowerCase().includes(q) ||
      ev.summary.toLowerCase().includes(q) ||
      ev.actorRole.toLowerCase().includes(q) ||
      ev.id.toLowerCase().includes(q),
    []
  )

  const auditTable = useConfigurableTableState<AuditEventRecord>({
    tableId: AUDIT_TABLE_ID,
    currentUserKey,
    level: "advanced",
    rows: auditEvents,
    fields: auditFilterFields,
    columns: auditColumns,
    groupingOptions: auditGroupingOptions,
    defaultPreferences: auditDefaultPreferences,
    searchPredicate: auditSearchPredicate,
  })

  const auditGridStyle = React.useMemo(
    () => auditTable.buildGridStyle("120px"),
    [auditTable]
  )

  // KPI strip
  const userDelta = users.length - INITIAL_GOVERNANCE_USERS.length
  const auditDelta = auditEvents.length - INITIAL_AUDIT_EVENTS.length
  const hasDegraded = indicators.some((i) => i.status === "Degraded")
  const hasMaintenance = indicators.some((i) => i.status === "Maintenance")
  const overallSystemStatus = hasDegraded
    ? "Degraded"
    : hasMaintenance
      ? "Maintenance"
      : "Operational"
  const customRoleCount = roles.filter((r) => r.isCustom).length
  const systemRoleCount = roles.length - customRoleCount

  const metrics: MetricItem[] = [
    {
      id: "gov-users",
      label: "Admin & OEM users",
      value: 48 + userDelta,
      helper: "Superadmins, editors & OEM partners",
    },
    {
      id: "gov-roles",
      label: "Active roles",
      value: roles.length,
      helper:
        customRoleCount > 0
          ? `${systemRoleCount} system · ${customRoleCount} custom role${customRoleCount === 1 ? "" : "s"}`
          : "Role-based module access profiles",
    },
    {
      id: "gov-audit",
      label: "Audit events (24h)",
      value: 126 + auditDelta,
      helper: ENABLE_API_FEATURE
        ? "Lifecycle, stewardship & API changes"
        : "Lifecycle & stewardship changes",
    },
    {
      id: "gov-status",
      label: "System status",
      value: overallSystemStatus,
      tone: hasDegraded ? "critical" : hasMaintenance ? "warning" : "success",
      helper: `${indicators.filter((i) => i.status === "Operational").length} of ${indicators.length} services operational`,
    },
  ]

  function handleCreateCustomRole(payload: {
    role: string
    roleGroup: RoleGroup
    description: string
    brandScoped: boolean
    permissions: RolePermissionRecord["permissions"]
  }) {
    const maxNum = roles.reduce((max, r) => {
      const parsed = Number(r.id.replace("ROLE-", ""))
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max
    }, 0)
    const nextId = `ROLE-${String(maxNum + 1).padStart(2, "0")}`
    const created: RolePermissionRecord = {
      id: nextId,
      role: payload.role,
      roleGroup: payload.roleGroup,
      description:
        payload.description.trim() ||
        "Custom governance role with tailored module access permissions.",
      memberCount: 0,
      isCustom: true,
      brandScoped: payload.brandScoped,
      permissions: payload.permissions,
    }
    setRoles((prev) => [...prev, created])
    setAuditEvents((prev) => [
      {
        id: `AUD-${901 + prev.length}`,
        timestamp: "Just now",
        actor: "Elena Vance",
        actorRole: "Superadmin",
        category: "Governance",
        action: "Created custom role",
        target: `Role: ${created.role} (${created.id})`,
        summary: `Created custom role "${created.role}" (${created.brandScoped ? "brand-scoped" : "platform-wide"}).`,
        metadata: {
          group: ROLE_GROUP_META[created.roleGroup].title,
          scope: created.brandScoped ? "Brand-scoped" : "All OEMs",
          catalog: created.permissions.catalog,
          taxonomy: created.permissions.taxonomy,
          manufacturers: created.permissions.manufacturers,
          documents: created.permissions.documents,
          enterprise: created.permissions.enterprise,
          governance: created.permissions.governance,
        },
      },
      ...prev,
    ])
    setCreateRoleOpen(false)
    toast.success(`Created custom role "${created.role}"`)
  }

  function handleDeleteCustomRole(roleId: string) {
    const target = roles.find((r) => r.id === roleId)
    if (!target || !target.isCustom) return

    setRoles((prev) => prev.filter((r) => r.id !== roleId))
    setUsers((prev) =>
      prev.map((u) =>
        u.role === target.role
          ? {
              ...u,
              role: "Content Editor",
              scopedManufacturer: "All OEMs",
            }
          : u
      )
    )
    const hasDeletedRoleRule = usersTable.appliedRules.some(
      (r) =>
        r.fieldKey === "role" &&
        ((typeof r.value === "string" && r.value === target.role) ||
          (Array.isArray(r.value) && r.value.includes(target.role)))
    )
    if (hasDeletedRoleRule) {
      const cleanedRules = usersTable.appliedRules
        .map((r) => {
          if (r.fieldKey !== "role") return r
          if (typeof r.value === "string" && r.value === target.role) {
            return null
          }
          if (Array.isArray(r.value)) {
            const nextVals = r.value.filter((v) => v !== target.role)
            return nextVals.length > 0 ? { ...r, value: nextVals } : null
          }
          return r
        })
        .filter((r): r is NonNullable<typeof r> => r !== null)
      usersTable.handleApplyRules(
        cleanedRules,
        usersTable.preferences.pinnedFields
      )
    }
    setAuditEvents((prev) => [
      {
        id: `AUD-${901 + prev.length}`,
        timestamp: "Just now",
        actor: "Elena Vance",
        actorRole: "Superadmin",
        category: "Governance",
        action: "Deleted custom role",
        target: `Role: ${target.role} (${target.id})`,
        summary: `Removed custom role "${target.role}" from active governance roles.`,
        metadata: {
          roleId: target.id,
          reassignedFallback: "Content Editor",
        },
      },
      ...prev,
    ])
    setEditingRoleId(null)
    toast.success(`Deleted custom role "${target.role}"`)
  }

  // Drill-down 1: User Editor
  if (editingUser) {
    return (
      <GovernanceUserEditor
        user={editingUser}
        roles={roles}
        manufacturers={manufacturers}
        onBack={() => setEditingUserId(null)}
        onSave={(updated) => {
          const previousRole = editingUser.role
          setUsers((prev) =>
            prev.map((u) => (u.id === updated.id ? updated : u))
          )
          if (previousRole !== updated.role) {
            setRoles((prev) =>
              prev.map((r) => {
                if (r.role === previousRole) {
                  return { ...r, memberCount: Math.max(0, r.memberCount - 1) }
                }
                if (r.role === updated.role) {
                  return { ...r, memberCount: r.memberCount + 1 }
                }
                return r
              })
            )
          }
          setAuditEvents((prev) => [
            {
              id: `AUD-${901 + prev.length}`,
              timestamp: "Just now",
              actor: "Elena Vance",
              actorRole: "Superadmin",
              category: "Governance",
              action: "Updated user role & scope",
              target: `${updated.name} (${updated.email})`,
              summary: `Assigned role ${updated.role} scoped to ${updated.scopedManufacturer}.`,
              metadata: {
                role: updated.role,
                scope: updated.scopedManufacturer,
                status: updated.status,
              },
            },
            ...prev,
          ])
          setEditingUserId(null)
          toast.success(`Saved access profile for ${updated.name}`)
        }}
        onDelete={(id) => {
          const target = users.find((u) => u.id === id)
          setUsers((prev) => prev.filter((u) => u.id !== id))
          if (target) {
            setRoles((prev) =>
              prev.map((r) =>
                r.role === target.role
                  ? { ...r, memberCount: Math.max(0, r.memberCount - 1) }
                  : r
              )
            )
            toast.success(`Removed user ${target.name}`)
          }
          setEditingUserId(null)
        }}
      />
    )
  }

  // Drill-down 2: Role Permissions Editor
  if (editingRole) {
    return (
      <RolePermissionsEditor
        roleRecord={editingRole}
        existingRoleNames={roles
          .filter((r) => r.id !== editingRole.id)
          .map((r) => r.role)}
        onBack={() => setEditingRoleId(null)}
        onSave={(updated) => {
          const oldRoleName = editingRole.role
          setRoles((prev) =>
            prev.map((r) => (r.id === updated.id ? updated : r))
          )
          if (oldRoleName !== updated.role) {
            setUsers((prev) =>
              prev.map((u) =>
                u.role === oldRoleName ? { ...u, role: updated.role } : u
              )
            )
          }
          setAuditEvents((prev) => [
            {
              id: `AUD-${901 + prev.length}`,
              timestamp: "Just now",
              actor: "Elena Vance",
              actorRole: "Superadmin",
              category: "Governance",
              action: "Modified role permissions matrix",
              target: `Role: ${updated.role}`,
              summary: `Updated module permissions for ${updated.role}.`,
              metadata: {
                scope: updated.brandScoped ? "Brand-scoped" : "All OEMs",
                catalog: updated.permissions.catalog,
                manufacturers: updated.permissions.manufacturers,
                enterprise: updated.permissions.enterprise,
              },
            },
            ...prev,
          ])
          setEditingRoleId(null)
          toast.success(`Saved permissions for ${updated.role}`)
        }}
        onDelete={
          editingRole.isCustom
            ? () => handleDeleteCustomRole(editingRole.id)
            : undefined
        }
      />
    )
  }

  // Drill-down 3: Audit Event Inspector
  if (inspectingAudit) {
    return (
      <AuditEventInspector
        event={inspectingAudit}
        onBack={() => setInspectingAuditId(null)}
      />
    )
  }

  // Drill-down 4: Verification Standard Editor
  if (editingStandard) {
    return (
      <VerificationStandardEditor
        standard={editingStandard}
        onBack={() => setEditingStandardId(null)}
        onSave={(updated) => {
          setStandards((prev) =>
            prev.map((s) => (s.id === updated.id ? updated : s))
          )
          setEditingStandardId(null)
          toast.success(`Saved verification standard "${updated.code}"`)
        }}
      />
    )
  }

  function renderUserActions(user: GovernanceUserRecord) {
    return (
      <ActionOverflowMenu
        triggerAriaLabel={`Actions for ${user.name}`}
        actions={[
          {
            key: "view",
            label: "View details",
            icon: <EyeIcon className="size-3.5" />,
            onSelect: () => setEditingUserId(user.id),
          },
          user.status === "Invited"
            ? {
                key: "resend",
                label: "Resend invite",
                icon: <MailIcon className="size-3.5" />,
                onSelect: () => {
                  toast.success(`Resent portal invite to ${user.email}`)
                },
              }
            : {
                key: "toggle-status",
                label:
                  user.status === "Active"
                    ? "Suspend user"
                    : "Reactivate user",
                icon:
                  user.status === "Active" ? (
                    <BanIcon className="size-3.5" />
                  ) : (
                    <CheckCircle2Icon className="size-3.5" />
                  ),
                onSelect: () => {
                  const nextStatus =
                    user.status === "Active" ? "Suspended" : "Active"
                  setUsers((prev) =>
                    prev.map((u) =>
                      u.id === user.id ? { ...u, status: nextStatus } : u
                    )
                  )
                  setAuditEvents((prev) => [
                    {
                      id: `AUD-${901 + prev.length}`,
                      timestamp: "Just now",
                      actor: "Elena Vance",
                      actorRole: "Superadmin",
                      category: "Governance",
                      action:
                        nextStatus === "Suspended"
                          ? "Suspended portal user"
                          : "Reactivated portal user",
                      target: `${user.name} (${user.email})`,
                      summary: `Changed status of ${user.name} to ${nextStatus}.`,
                      metadata: { role: user.role, status: nextStatus },
                    },
                    ...prev,
                  ])
                  toast.success(
                    nextStatus === "Suspended"
                      ? `Suspended ${user.name}`
                      : `Reactivated ${user.name}`
                  )
                },
              },
          {
            key: "delete",
            label: "Remove user",
            icon: <Trash2Icon className="size-3.5" />,
            destructive: true,
            onSelect: () => setPendingDeleteUser(user),
          },
        ]}
      />
    )
  }

  function renderUserRow(user: GovernanceUserRecord) {
    return (
      <div
        key={user.id}
        onClick={() => setEditingUserId(user.id)}
        className="hover:bg-muted/35 transition-colors cursor-pointer"
      >
        {/* Mobile stacked card */}
        <div className="flex flex-col gap-3 p-4 lg:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
              <UserIcon className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {user.name}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums truncate">
                {user.email}
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                <span>{user.role}</span>
                <span aria-hidden="true">·</span>
                <span>{user.lastActive}</span>
                <GovStatusBadge status={user.status} />
              </div>
            </div>
          </div>
          <div
            className="flex justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            {renderUserActions(user)}
          </div>
        </div>

        {/* Desktop dynamic CSS grid row */}
        <div
          style={usersGridStyle}
          className="hidden lg:grid items-center gap-3 px-4 py-3.5"
        >
          {usersTable.visibleColumns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "min-w-0",
                col.align === "right" && "text-right",
                col.className
              )}
            >
              {col.render(user)}
            </div>
          ))}
          <div
            className="min-w-0 flex justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            {renderUserActions(user)}
          </div>
        </div>
      </div>
    )
  }

  function renderAuditRow(ev: AuditEventRecord) {
    return (
      <div
        key={ev.id}
        onClick={() => setInspectingAuditId(ev.id)}
        className="hover:bg-muted/35 transition-colors cursor-pointer"
      >
        {/* Mobile stacked card */}
        <div className="flex flex-col gap-3 p-4 lg:hidden">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground mt-0.5">
              <HistoryIcon className="size-3.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-foreground">
                {ev.action}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {ev.target}
              </span>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                <span>{ev.category}</span>
                <span aria-hidden="true">·</span>
                <span>{ev.actor}</span>
                <span aria-hidden="true">·</span>
                <span>{ev.timestamp}</span>
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto self-start whitespace-nowrap"
            onClick={(e) => {
              e.stopPropagation()
              setInspectingAuditId(ev.id)
            }}
          >
            View details
          </Button>
        </div>

        {/* Desktop dynamic CSS grid row */}
        <div
          style={auditGridStyle}
          className="hidden lg:grid items-center gap-3 px-4 py-3.5"
        >
          {auditTable.visibleColumns.map((col) => (
            <div
              key={col.key}
              className={cn(
                "min-w-0",
                col.align === "right" && "text-right",
                col.className
              )}
            >
              {col.render(ev)}
            </div>
          ))}
          <div className="min-w-0 flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="whitespace-nowrap"
              onClick={(e) => {
                e.stopPropagation()
                setInspectingAuditId(ev.id)
              }}
            >
              View details
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page Header */}
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb items={[{ label: "Users & Roles" }]} />
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
            />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              Users & Roles
            </h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Control admin and OEM partner accounts, role-based module permissions, audit logs, and platform verification standards.
          </p>
        </div>
      </div>

      {/* 2. KPI Strip */}
      <MetricStrip metrics={metrics} />

      {/* 3. Tabs + Inline Primary CTA */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as GovernanceTab)}
        className="w-full"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)]">
          <TabsList className="flex-wrap h-auto w-auto border-b-0 -mb-px">
            <TabsTrigger value="users" className="whitespace-nowrap shrink-0">
              <span>Users</span>
              <TabCount count={internalUsers.length} />
            </TabsTrigger>
            <TabsTrigger value="roles" className="whitespace-nowrap shrink-0">
              <span>Roles & Permissions</span>
              <TabCount count={roles.length} />
            </TabsTrigger>
            <TabsTrigger value="audit" className="whitespace-nowrap shrink-0">
              <span>Audit log</span>
              <TabCount count={auditEvents.length} />
            </TabsTrigger>
            <TabsTrigger value="system" className="whitespace-nowrap shrink-0">
              System & legal
            </TabsTrigger>
          </TabsList>

          {(activeTab === "users" || activeTab === "roles") && (
            <Button
              onClick={() =>
                activeTab === "roles"
                  ? setCreateRoleOpen(true)
                  : setInviteOpen(true)
              }
              className="self-start sm:self-auto mb-2 whitespace-nowrap shrink-0"
            >
              <PlusIcon className="size-4" />
              {activeTab === "roles" ? "Create role" : "Invite user"}
            </Button>
          )}
        </div>

        <TabDescription className="pt-1">
          {activeTab === "roles"
            ? "Define module-level access rules for internal staff and OEM partner roles."
            : activeTab === "audit"
              ? "Track administrative actions, approvals, and configuration changes."
              : activeTab === "system"
                ? "Update live service status, verification standards, and legal policies."
                : "Manage internal VezaOne admin accounts, assigned roles, and access status."}
        </TabDescription>

        {/* TAB 1: USERS */}
        <TabsContent value="users" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<GovernanceUserRecord>
              level={usersTable.level}
              simpleFilterKeys={usersTable.simpleFilterKeys}
              fields={userFilterFields}
              allRows={internalUsers}
              appliedRules={usersTable.appliedRules}
              onApplyRules={usersTable.handleApplyRules}
              onUpdatePinnedRule={usersTable.handleUpdatePinnedRule}
              onRemoveRule={usersTable.handleRemoveRule}
              onClearFilters={usersTable.handleClearFilters}
              search={usersTable.search}
              onSearchChange={usersTable.setSearch}
              searchPlaceholder="Search name or email..."
              shownCount={usersTable.filteredRows.length}
              totalCount={internalUsers.length}
              entitySingular="user"
              entityPlural="users"
              preferences={usersTable.preferences}
              defaultPreferences={userDefaultPreferences}
              columns={userColumns}
              groupingOptions={[]}
              onSavePreferences={usersTable.persistPreferences}
            />

            {usersTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No users match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or role filter to view all users.
                </p>
                {usersTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={usersTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={usersGridStyle}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {usersTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.align === "right" && "text-right",
                        col.headerClassName
                      )}
                    >
                      {col.header}
                    </div>
                  ))}
                  <div className="text-right">Actions</div>
                </div>

                <div className="divide-y divide-border">
                  {usersTable.filteredRows.map(renderUserRow)}
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 2: ROLE PERMISSIONS */}
        <TabsContent value="roles" className="mt-2 flex flex-col gap-6">
          {(["backend", "oem"] as RoleGroup[]).map((group, idx) => {
            const groupRoles = roles.filter((r) => r.roleGroup === group)
            const meta = ROLE_GROUP_META[group]
            return (
              <React.Fragment key={group}>
                {idx > 0 && <Separator />}
                <section className="flex flex-col gap-3">
                  <div>
                    <h2 className="font-heading text-base font-semibold text-foreground">
                      {meta.title}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {meta.subtitle}
                    </p>
                  </div>

                  {groupRoles.length === 0 ? (
                    <Card>
                      <CardContent className="py-8 text-center text-xs text-muted-foreground">
                        No roles assigned to this group yet.
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {groupRoles.map((roleRec) => (
                        <Card
                          key={roleRec.id}
                          onClick={() => setEditingRoleId(roleRec.id)}
                          className="flex flex-col pb-0 transition-colors hover:border-[#BFD6FA] cursor-pointer"
                        >
                          <CardHeader className="pb-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <CardTitle className="font-heading text-base font-semibold flex flex-wrap items-center gap-2">
                                  <ShieldCheckIcon className="size-4 text-[var(--blue)] shrink-0" />
                                  <span>{roleRec.role}</span>
                                  {roleRec.isCustom && (
                                    <span className="inline-flex items-center rounded-[var(--radius-small)] border border-[#c9daee] bg-[#e5f2fd] px-1.5 py-0.5 text-[11px] font-normal leading-none text-[#0754ca] whitespace-nowrap">
                                      Custom
                                    </span>
                                  )}
                                </CardTitle>
                                <CardDescription className="mt-0.5">
                                  {roleRec.description}
                                </CardDescription>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="whitespace-nowrap shrink-0"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEditingRoleId(roleRec.id)
                                }}
                              >
                                View details
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent className="flex-1 flex flex-col gap-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {MODULE_LABELS.map((mod) => {
                                const level = roleRec.permissions[mod.key]
                                const isFull =
                                  level === "Full access" ||
                                  level === "Full access (own brand)"
                                return (
                                  <div
                                    key={mod.key}
                                    className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs min-w-0"
                                  >
                                    <span className="text-muted-foreground truncate">
                                      {mod.label}
                                    </span>
                                    <span
                                      className={`font-medium whitespace-nowrap shrink-0 ${
                                        isFull
                                          ? "text-foreground"
                                          : level === "No access"
                                            ? "text-muted-foreground/60"
                                            : "text-muted-foreground"
                                      }`}
                                    >
                                      {level}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          </CardContent>
                          <div className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--surface-tint)]/45 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                            <span>
                              {roleRec.memberCount} assigned account
                              {roleRec.memberCount === 1 ? "" : "s"}
                            </span>
                            <span>
                              {roleRec.brandScoped
                                ? "Brand-scoped (assigned OEM)"
                                : "Platform-wide scope"}
                            </span>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </section>
              </React.Fragment>
            )
          })}
        </TabsContent>

        {/* TAB 3: AUDIT LOG */}
        <TabsContent value="audit" className="mt-2">
          <Card className="overflow-hidden py-0 gap-0">
            <ConfigurableTableToolbar<AuditEventRecord>
              level={auditTable.level}
              fields={auditFilterFields}
              allRows={auditEvents}
              appliedRules={auditTable.appliedRules}
              onApplyRules={auditTable.handleApplyRules}
              onUpdatePinnedRule={auditTable.handleUpdatePinnedRule}
              onRemoveRule={auditTable.handleRemoveRule}
              onClearFilters={auditTable.handleClearFilters}
              search={auditTable.search}
              onSearchChange={auditTable.setSearch}
              searchPlaceholder="Search actor, action, or target..."
              shownCount={auditTable.filteredRows.length}
              totalCount={auditEvents.length}
              entitySingular="event"
              entityPlural="events"
              preferences={auditTable.preferences}
              defaultPreferences={auditDefaultPreferences}
              columns={auditColumns}
              groupingOptions={auditGroupingOptions}
              onSavePreferences={auditTable.persistPreferences}
            />

            {auditTable.activeGroupingOption &&
              auditTable.groupedRows &&
              auditTable.groupedRows.length > 0 && (
                <ConfigurableGroupStrip
                  groupLabel={auditTable.activeGroupingOption.label}
                  groupCount={auditTable.groupedRows.length}
                  allCollapsed={auditTable.allGroupsCollapsed}
                  onToggleAll={auditTable.toggleAllGroupsCollapsed}
                  onClearGrouping={() =>
                    auditTable.persistPreferences({
                      ...auditTable.preferences,
                      groupBy: "none",
                    })
                  }
                />
              )}

            {auditTable.filteredRows.length === 0 ? (
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <p className="font-heading text-base font-medium">
                  No audit events match the selected filters
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-md">
                  Clear your search query or category filter to view the full audit trail.
                </p>
                {auditTable.isFiltered && (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={auditTable.handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </CardContent>
            ) : (
              <div className="overflow-x-auto">
                <div
                  style={auditGridStyle}
                  className="hidden lg:grid items-center gap-3 border-b bg-[var(--surface-tint)]/80 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {auditTable.visibleColumns.map((col) => (
                    <div
                      key={col.key}
                      className={cn(
                        "min-w-0 truncate",
                        col.align === "right" && "text-right",
                        col.headerClassName
                      )}
                    >
                      {col.header}
                    </div>
                  ))}
                  <div className="text-right">Actions</div>
                </div>

                {auditTable.groupedRows ? (
                  <div className="divide-y divide-border">
                    {auditTable.groupedRows.map((group) => {
                      const collapsed = Boolean(
                        auditTable.collapsedGroups[group.key]
                      )
                      return (
                        <div key={group.key}>
                          <ConfigurableGroupHeader
                            label={group.label}
                            count={group.rows.length}
                            collapsed={collapsed}
                            onToggle={() =>
                              auditTable.toggleGroupCollapsed(group.key)
                            }
                          />
                          {!collapsed && (
                            <div className="divide-y divide-border border-t border-border/70">
                              {group.rows.map(renderAuditRow)}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {auditTable.filteredRows.map(renderAuditRow)}
                  </div>
                )}
              </div>
            )}
          </Card>
        </TabsContent>

        {/* TAB 4: SYSTEM & LEGAL */}
        <TabsContent value="system" className="mt-2 flex flex-col gap-6">
          {/* System Status Indicators */}
          <Card className="pb-0 overflow-hidden">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                System status indicators
              </CardTitle>
              <CardDescription>
                Live service health shown on the VezaOne status page. Updating a service recalculates the header KPI.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-border border-t">
              {indicators.map((ind) => (
                <div
                  key={ind.id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {ind.service}
                      </span>
                      <StatusIndicator status={ind.status} variant="tinted" />
                    </div>
                    <span className="text-xs text-muted-foreground mt-0.5">
                      {ind.region} · 30-day uptime{" "}
                      <span className="tabular-nums">
                        {ind.uptime}
                      </span>{" "}
                      — {ind.note}
                    </span>
                  </div>
                  <Select
                    value={ind.status}
                    onValueChange={(v) => {
                      const nextStatus = v as ServiceHealthStatus
                      setIndicators((prev) =>
                        prev.map((item) =>
                          item.id === ind.id
                            ? { ...item, status: nextStatus }
                            : item
                        )
                      )
                      toast.success(
                        `Set ${ind.service} status to ${nextStatus}`
                      )
                    }}
                  >
                    <SelectTrigger
                      className={`w-full sm:w-44 shrink-0 ${
                        ind.status === "Degraded"
                          ? "border-rose-200 bg-rose-50/50 text-rose-700"
                          : ind.status === "Maintenance"
                            ? "border-amber-200 bg-amber-50/50 text-amber-800"
                            : "border-emerald-200 bg-emerald-50/40 text-emerald-700"
                      }`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Operational">
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-emerald-500 shrink-0"
                          />
                          <span>Operational</span>
                        </span>
                      </SelectItem>
                      <SelectItem value="Degraded">
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-rose-500 shrink-0"
                          />
                          <span>Degraded</span>
                        </span>
                      </SelectItem>
                      <SelectItem value="Maintenance">
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-amber-500 shrink-0"
                          />
                          <span>Maintenance</span>
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Verification Standards */}
          <Card className="pb-0 overflow-hidden">
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Verification standards
              </CardTitle>
              <CardDescription>
                Regional safety standards enforced during product curation and OEM document review.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-border border-t">
              {standards.map((std) => (
                <div
                  key={std.id}
                  onClick={() => setEditingStandardId(std.id)}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/35 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {std.code}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ({std.region})
                      </span>
                      <GovStatusBadge status={std.status} />
                    </div>
                    <span className="text-xs text-muted-foreground mt-0.5">
                      {std.description}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto whitespace-nowrap shrink-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditingStandardId(std.id)
                    }}
                  >
                    View details
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Documentation & Legal Links */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-base font-semibold">
                Documentation & legal links
              </CardTitle>
              <CardDescription>
                {ENABLE_API_FEATURE
                  ? "Public help center, API reference, and legal policy URLs linked in the VezaOne footer and OEM portal."
                  : "Public help center and legal policy URLs linked in the VezaOne footer and OEM portal."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {legalLinks.map((lnk) => (
                <div
                  key={lnk.id}
                  className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-col min-w-0 sm:w-64 shrink-0">
                    <span className="text-sm font-medium text-foreground">
                      {lnk.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {lnk.category} · Updated {lnk.updatedAt}
                    </span>
                  </div>
                  <Input
                    value={lnk.url}
                    onChange={(e) =>
                      setLegalLinks((prev) =>
                        prev.map((item) =>
                          item.id === lnk.id
                            ? { ...item, url: e.target.value }
                            : item
                        )
                      )
                    }
                    className="flex-1 tabular-nums text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="whitespace-nowrap shrink-0"
                    onClick={() => toast.success(`Saved URL for "${lnk.label}"`)}
                  >
                    <ExternalLinkIcon className="size-3.5" />
                    Save link
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Custom Role Modal */}
      <CreateCustomRoleDialog
        open={createRoleOpen}
        onOpenChange={setCreateRoleOpen}
        existingRoleNames={roleNames}
        onCreate={handleCreateCustomRole}
      />

      {/* Invite User Dialog (dynamically populated with internal backend roles) */}
      <RecordDialog<GovernanceUserRecord>
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title="Invite user"
        description="Grant role-based access to an internal VezaOne team member."
        fields={newUserFields}
        initialValues={{
          id: "",
          name: "",
          email: "",
          role: "",
          scopedManufacturer: "All OEMs",
          status: "Invited",
          lastActive: "Invite pending",
        }}
        submitLabel="Send invite"
        onSubmit={(values) => {
          const matchedRole = roles.find((r) => r.role === values.role)
          const isScoped = matchedRole?.brandScoped ?? false
          const nextId = `USR-${String(users.length + 1).padStart(3, "0")}`
          const created: GovernanceUserRecord = {
            ...values,
            id: nextId,
            scopedManufacturer: isScoped
              ? values.scopedManufacturer.trim() ||
                manufacturers[0]?.name ||
                "3M"
              : "All OEMs",
            status: "Invited",
            lastActive: "Invite pending",
          }
          setUsers((prev) => [created, ...prev])
          setRoles((prev) =>
            prev.map((r) =>
              r.role === created.role
                ? { ...r, memberCount: r.memberCount + 1 }
                : r
            )
          )
          setAuditEvents((prev) => [
            {
              id: `AUD-${901 + prev.length}`,
              timestamp: "Just now",
              actor: "Elena Vance",
              actorRole: "Superadmin",
              category: "Governance",
              action: "Invited new portal user",
              target: `${created.name} (${created.email})`,
              summary: `Sent ${created.role} invite scoped to ${created.scopedManufacturer}.`,
              metadata: {
                role: created.role,
                scope: created.scopedManufacturer,
              },
            },
            ...prev,
          ])
          toast.success(`Sent invite to ${created.email}`)
        }}
      />

      <ConfirmRemoveDialog
        open={pendingDeleteUser !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteUser(null)
        }}
        title={
          pendingDeleteUser
            ? `Remove ${pendingDeleteUser.name}?`
            : "Remove user?"
        }
        description={
          pendingDeleteUser
            ? `This will revoke portal access for ${pendingDeleteUser.name} (${pendingDeleteUser.email}).`
            : "This action cannot be undone."
        }
        confirmLabel="Remove user"
        onConfirm={() => {
          if (!pendingDeleteUser) return
          const target = pendingDeleteUser
          setUsers((prev) => prev.filter((u) => u.id !== target.id))
          setRoles((prev) =>
            prev.map((r) =>
              r.role === target.role
                ? { ...r, memberCount: Math.max(0, r.memberCount - 1) }
                : r
            )
          )
          setAuditEvents((prev) => [
            {
              id: `AUD-${901 + prev.length}`,
              timestamp: "Just now",
              actor: "Elena Vance",
              actorRole: "Superadmin",
              category: "Governance",
              action: "Removed portal user",
              target: `${target.name} (${target.email})`,
              summary: `Revoked ${target.role} access for ${target.name}.`,
              metadata: { role: target.role },
            },
            ...prev,
          ])
          toast.success(`Removed user ${target.name}`)
          setPendingDeleteUser(null)
        }}
      />
    </div>
  )
}

/* ==================== MODAL: CREATE CUSTOM ROLE ==================== */

function CreateCustomRoleDialog({
  open,
  onOpenChange,
  existingRoleNames,
  onCreate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingRoleNames: string[]
  onCreate: (payload: {
    role: string
    roleGroup: RoleGroup
    description: string
    brandScoped: boolean
    permissions: RolePermissionRecord["permissions"]
  }) => void
}) {
  const [roleName, setRoleName] = React.useState("")
  const [roleGroup, setRoleGroup] = React.useState<RoleGroup | "">("")
  const [description, setDescription] = React.useState("")
  const [brandScoped, setBrandScoped] = React.useState(false)
  const [permissions, setPermissions] = React.useState<DraftPermissions>({
    ...EMPTY_CUSTOM_PERMISSIONS,
  })

  React.useEffect(() => {
    if (open) {
      setRoleName("")
      setRoleGroup("")
      setDescription("")
      setBrandScoped(false)
      setPermissions({ ...EMPTY_CUSTOM_PERMISSIONS })
    }
  }, [open])

  function handleGroupChange(next: RoleGroup) {
    setRoleGroup(next)
    setBrandScoped(next === "oem")
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = roleName.trim()
    if (!trimmed) {
      toast.error("Enter a role name")
      return
    }
    if (!roleGroup) {
      toast.error("Select a role group")
      return
    }
    if (
      existingRoleNames.some(
        (existing) => existing.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast.error(`A role named "${trimmed}" already exists`)
      return
    }
    const missingPermission = MODULE_LABELS.some((m) => !permissions[m.key])
    if (missingPermission) {
      toast.error("Select an access level for every module")
      return
    }
    onCreate({
      role: trimmed,
      roleGroup,
      description,
      brandScoped,
      permissions: permissions as RolePermissionRecord["permissions"],
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-semibold">
              Create custom role
            </DialogTitle>
            <DialogDescription>
              Define a custom governance role and configure module-level access permissions.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="custom-role-name">Role name</Label>
                <Input
                  id="custom-role-name"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="e.g., Compliance Auditor"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label>Role group</Label>
                <Select
                  value={roleGroup}
                  onValueChange={(v) => handleGroupChange(v as RoleGroup)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role group..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="backend">Backend users</SelectItem>
                    <SelectItem value="oem">OEM partner</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="custom-role-desc">Role description</Label>
              <Textarea
                id="custom-role-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of responsibilities for this role..."
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-md border p-3.5">
              <div className="flex flex-col gap-0.5">
                <Label
                  htmlFor="custom-role-brand-scoped"
                  className="text-sm font-medium cursor-pointer"
                >
                  Restrict to assigned OEM (brand-scoped)
                </Label>
                <span className="text-xs text-muted-foreground">
                  Limit users with this role to products, claims, and documents belonging to their assigned OEM brand.
                </span>
              </div>
              <Switch
                id="custom-role-brand-scoped"
                checked={brandScoped}
                onCheckedChange={(checked) => {
                  setBrandScoped(checked)
                  setRoleGroup(checked ? "oem" : "backend")
                }}
              />
            </div>

            <Separator />

            <div className="flex flex-col gap-2.5">
              <div>
                <Label>Module permissions matrix</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Select the access level granted for each VezaOne Admin module.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {MODULE_LABELS.map((mod) => (
                  <div
                    key={mod.key}
                    className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-sm font-medium text-foreground">
                      {mod.label}
                    </span>
                    <PermissionLevelSelect
                      moduleLabel={mod.label}
                      value={permissions[mod.key]}
                      onChange={(next) =>
                        setPermissions((prev) => ({
                          ...prev,
                          [mod.key]: next,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create role</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ==================== SUB-VIEW 1: GOVERNANCE USER EDITOR ==================== */

function GovernanceUserEditor({
  user,
  roles,
  manufacturers,
  onBack,
  onSave,
  onDelete,
}: {
  user: GovernanceUserRecord
  roles: RolePermissionRecord[]
  manufacturers: ManufacturerRecord[]
  onBack: () => void
  onSave: (updated: GovernanceUserRecord) => void
  onDelete: (id: string) => void
}) {
  const [draft, setDraft] = React.useState<GovernanceUserRecord>(user)

  React.useEffect(() => {
    setDraft(user)
  }, [user])

  const selectedRoleRecord = React.useMemo(
    () => roles.find((r) => r.role === draft.role) ?? null,
    [roles, draft.role]
  )
  const isBrandScoped = selectedRoleRecord?.brandScoped ?? false

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!draft.name.trim() || !draft.email.trim()) {
      toast.error("Enter both name and email")
      return
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      email: draft.email.trim(),
      scopedManufacturer: isBrandScoped
        ? draft.scopedManufacturer === "All OEMs"
          ? manufacturers[0]?.name ?? "3M"
          : draft.scopedManufacturer || manufacturers[0]?.name || "3M"
        : "All OEMs",
    })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Users & Roles", onClick: onBack },
              { label: draft.name || "Admin account" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.role}</span>
              <span aria-hidden="true">·</span>
              <StatusIndicator status={draft.status} />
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
                <span>Remove</span>
              </Button>
            </AlertDialogTrigger>
            <ConfirmRemoveContent
              title="Remove user access?"
              description={
                <>
                  This immediately revokes portal access for{" "}
                  <span className="font-semibold text-[#081b49]">
                    {draft.name}
                  </span>{" "}
                  ({draft.email}).
                </>
              }
              confirmLabel="Remove user"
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

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            User role & scope
          </CardTitle>
          <CardDescription>
            Configure administrative privileges and OEM-level scoping for brand-scoped roles.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="usr-name">Full name</Label>
              <Input
                id="usr-name"
                value={draft.name}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="usr-email">Email address</Label>
              <Input
                id="usr-email"
                value={draft.email}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, email: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label>Role</Label>
              <Select
                value={draft.role}
                onValueChange={(v) => {
                  const nextRole = v as AdminRoleName
                  const nextRec = roles.find((r) => r.role === nextRole)
                  const nextScoped = nextRec?.brandScoped ?? false
                  setDraft((prev) => ({
                    ...prev,
                    role: nextRole,
                    scopedManufacturer: nextScoped
                      ? prev.scopedManufacturer === "All OEMs"
                        ? manufacturers[0]?.name ?? "3M"
                        : prev.scopedManufacturer
                      : "All OEMs",
                  }))
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={r.role}>
                      {r.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>OEM scope</Label>
              <Select
                value={draft.scopedManufacturer}
                disabled={!isBrandScoped}
                onValueChange={(v) =>
                  setDraft((prev) => ({ ...prev, scopedManufacturer: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All OEMs">
                    All OEMs
                  </SelectItem>
                  {manufacturers.map((m) => (
                    <SelectItem key={m.id} value={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Account status</Label>
              <Select
                value={draft.status}
                onValueChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    status: v as GovernanceUserRecord["status"],
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Invited">Invited</SelectItem>
                  <SelectItem value="Suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}

/* ==================== SUB-VIEW 2: ROLE PERMISSIONS EDITOR ==================== */

function RolePermissionsEditor({
  roleRecord,
  existingRoleNames,
  onBack,
  onSave,
  onDelete,
}: {
  roleRecord: RolePermissionRecord
  existingRoleNames: string[]
  onBack: () => void
  onSave: (updated: RolePermissionRecord) => void
  onDelete?: () => void
}) {
  const [draft, setDraft] = React.useState<RolePermissionRecord>(roleRecord)

  React.useEffect(() => {
    setDraft(roleRecord)
  }, [roleRecord])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = draft.role.trim()
    if (!trimmed) {
      toast.error("Enter a role name")
      return
    }
    if (
      existingRoleNames.some(
        (existing) => existing.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast.error(`A role named "${trimmed}" already exists`)
      return
    }
    onSave({ ...draft, role: trimmed })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Users & Roles", onClick: onBack },
              { label: `${draft.role} permissions` },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.role} permissions
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{ROLE_GROUP_META[draft.roleGroup].title}</span>
              <span aria-hidden="true">·</span>
              <span>
                {draft.memberCount} assigned account
                {draft.memberCount === 1 ? "" : "s"}
              </span>
              {draft.isCustom ? (
                <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[11px] font-normal leading-none text-muted-foreground">
                  Custom
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded border border-border bg-muted/60 px-1.5 py-0.5 font-sans text-[11px] font-normal leading-none text-muted-foreground">
                  <LockIcon className="size-2.5" />
                  System role
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {draft.isCustom && onDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive whitespace-nowrap"
                >
                  <Trash2Icon className="size-4" />
                  <span>Delete role</span>
                </Button>
              </AlertDialogTrigger>
              <ConfirmRemoveContent
                title={`Delete ${draft.role}?`}
                description={
                  <>
                    This removes the custom role{" "}
                    <span className="font-semibold text-[#081b49]">
                      {draft.role}
                    </span>{" "}
                    from VezaOne Admin. Any users currently assigned to this role will fall back to Content Editor.
                  </>
                }
                confirmLabel="Delete role"
                onConfirm={onDelete}
              />
            </AlertDialog>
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

      <div className="flex flex-col gap-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Role identity & scope
            </CardTitle>
            <CardDescription>
              {draft.isCustom
                ? "Edit the custom role name, group placement, description, and brand-scoping policy."
                : "Assign role group placement and review scoping settings for this system role."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="edit-role-name">Role name</Label>
                <Input
                  id="edit-role-name"
                  value={draft.role}
                  disabled={!draft.isCustom}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, role: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label>Role group</Label>
                <Select
                  value={draft.roleGroup}
                  onValueChange={(v) => {
                    const nextGroup = v as RoleGroup
                    setDraft((prev) => ({
                      ...prev,
                      roleGroup: nextGroup,
                      brandScoped: nextGroup === "oem",
                    }))
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="backend">Backend users</SelectItem>
                    <SelectItem value="oem">OEM partner</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-role-desc">Role description</Label>
              <Textarea
                id="edit-role-desc"
                rows={2}
                value={draft.description}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-md border p-3.5">
              <div className="flex flex-col gap-0.5">
                <Label
                  htmlFor="edit-role-brand-scoped"
                  className="text-sm font-medium cursor-pointer"
                >
                  Restrict to assigned OEM (brand-scoped)
                </Label>
                <span className="text-xs text-muted-foreground">
                  Limit users with this role to their assigned OEM brand.
                </span>
              </div>
              <Switch
                id="edit-role-brand-scoped"
                checked={draft.brandScoped}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({
                    ...prev,
                    brandScoped: checked,
                    roleGroup: checked ? "oem" : "backend",
                  }))
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base font-semibold">
              Module access matrix
            </CardTitle>
            <CardDescription>{draft.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {MODULE_LABELS.map((mod) => (
              <div
                key={mod.key}
                className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm font-medium text-foreground">
                  {mod.label}
                </span>
                <PermissionLevelSelect
                  moduleLabel={mod.label}
                  value={draft.permissions[mod.key]}
                  onChange={(next) =>
                    setDraft((prev) => ({
                      ...prev,
                      permissions: {
                        ...prev.permissions,
                        [mod.key]: next,
                      },
                    }))
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </form>
  )
}

/* ==================== SUB-VIEW 3: AUDIT EVENT INSPECTOR ==================== */

function AuditEventInspector({
  event,
  onBack,
}: {
  event: AuditEventRecord
  onBack: () => void
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <WorkspaceBreadcrumb
          items={[
            { label: "Users & Roles", onClick: onBack },
            { label: event.action },
          ]}
        />
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            {event.action}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>{event.id}</span>
            <span aria-hidden="true">·</span>
            <span>{event.category}</span>
            <span aria-hidden="true">·</span>
            <span>{event.timestamp}</span>
          </div>
        </div>
      </div>

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Event summary & metadata
          </CardTitle>
          <CardDescription>
            Immutable audit record captured by VezaOne governance logging.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Actor</p>
              <p className="font-medium mt-0.5">
                {event.actor} ({event.actorRole})
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Target resource</p>
              <p className="font-medium mt-0.5">{event.target}</p>
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-xs text-muted-foreground">Change summary</p>
            <p className="text-sm mt-1">{event.summary}</p>
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <p className="text-xs text-muted-foreground">Recorded fields</p>
            <div className="rounded-md border bg-muted/25 divide-y divide-border">
              {Object.entries(event.metadata).map(([k, v]) => (
                <div
                  key={k}
                  className="flex flex-col gap-1 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="tabular-nums text-muted-foreground">{k}</span>
                  <span className="tabular-nums text-foreground">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* ==================== SUB-VIEW 4: VERIFICATION STANDARD EDITOR ==================== */

function VerificationStandardEditor({
  standard,
  onBack,
  onSave,
}: {
  standard: VerificationStandardRecord
  onBack: () => void
  onSave: (updated: VerificationStandardRecord) => void
}) {
  const [draft, setDraft] =
    React.useState<VerificationStandardRecord>(standard)

  React.useEffect(() => {
    setDraft(standard)
  }, [standard])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    onSave({ ...draft, updatedAt: "Just now" })
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <WorkspaceBreadcrumb
            items={[
              { label: "Users & Roles", onClick: onBack },
              { label: draft.code || "Compliance standard" },
            ]}
          />
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
              {draft.code}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{draft.id}</span>
              <span aria-hidden="true">·</span>
              <span>{draft.region}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
          <CardTitle className="font-heading text-base font-semibold flex items-center gap-2">
            <CheckCircle2Icon className="size-4 text-muted-foreground" />
            Standard verification requirements
          </CardTitle>
          <CardDescription>
            Document proof and compliance rules applied when verifying PPE certificates.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="std-code">Standard code</Label>
              <Input
                id="std-code"
                value={draft.code}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, code: e.target.value }))
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="std-region">Jurisdiction / region</Label>
              <Input
                id="std-region"
                value={draft.region}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, region: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="std-desc">Verification checklist rule</Label>
            <Textarea
              id="std-desc"
              rows={3}
              value={draft.description}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-col gap-2 max-w-xs">
            <Label>Standard status</Label>
            <Select
              value={draft.status}
              onValueChange={(v) =>
                setDraft((prev) => ({
                  ...prev,
                  status: v as VerificationStandardRecord["status"],
                }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Under review">Under review</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
