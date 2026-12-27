import * as React from "react"
import {
  AlertTriangleIcon,
  ExternalLinkIcon,
  SaveIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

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
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { TabCount } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { ENABLE_API_FEATURE } from "@/src/vezaone/feature-flags"
import { WorkspaceBreadcrumb } from "@/src/vezaone/WorkspaceBreadcrumb"

export interface PlatformSettingsState {
  alertRecipients: string[]
  dailyReviewDigest: boolean
  oemSupportEmail: string
  storefrontUrl: string
  catalogFreeze: boolean
}

export const INITIAL_PLATFORM_SETTINGS: PlatformSettingsState = {
  alertRecipients: [
    "superadmin@vezaone.example",
    "ops@vezaone.example",
  ],
  dailyReviewDigest: true,
  oemSupportEmail: "support@vezaone.example",
  storefrontUrl: "https://vezaone-demo.pages.dev",
  catalogFreeze: false,
}

interface SettingsViewProps {
  settings: PlatformSettingsState
  onSaveSettings: (next: PlatformSettingsState) => void
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

export function SettingsView({
  settings,
  onSaveSettings,
}: SettingsViewProps) {
  const [draft, setDraft] = React.useState<PlatformSettingsState>(settings)
  const [recipientInput, setRecipientInput] = React.useState("")
  const [recipientError, setRecipientError] = React.useState<string | null>(
    null
  )
  const recipientInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setDraft(settings)
  }, [settings])

  const previewHref = React.useMemo(
    () => normalizeExternalUrl(draft.storefrontUrl),
    [draft.storefrontUrl]
  )

  function addRecipientsFromRaw(raw: string): boolean {
    const tokens = raw
      .split(/[\s,;]+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)

    if (tokens.length === 0) return true

    const invalid = tokens.find((email) => !EMAIL_PATTERN.test(email))
    if (invalid) {
      setRecipientError(`Enter a valid email address ("${invalid}").`)
      return false
    }

    setDraft((prev) => {
      const existing = new Set(
        prev.alertRecipients.map((item) => item.toLowerCase())
      )
      const nextAdditions = tokens.filter((email) => !existing.has(email))
      if (nextAdditions.length === 0) return prev
      return {
        ...prev,
        alertRecipients: [...prev.alertRecipients, ...nextAdditions],
      }
    })

    setRecipientInput("")
    setRecipientError(null)
    return true
  }

  function removeRecipient(emailToRemove: string) {
    setDraft((prev) => ({
      ...prev,
      alertRecipients: prev.alertRecipients.filter(
        (email) => email !== emailToRemove
      ),
    }))
    setRecipientError(null)
  }

  function handleRecipientKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === "Tab") {
      if (recipientInput.trim()) {
        e.preventDefault()
        addRecipientsFromRaw(recipientInput)
      }
      return
    }
    if (
      e.key === "Backspace" &&
      recipientInput.length === 0 &&
      draft.alertRecipients.length > 0
    ) {
      e.preventDefault()
      setDraft((prev) => ({
        ...prev,
        alertRecipients: prev.alertRecipients.slice(0, -1),
      }))
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()

    // Commit any pending email typed into the chip input before saving
    let finalRecipients = draft.alertRecipients
    if (recipientInput.trim()) {
      const tokens = recipientInput
        .split(/[\s,;]+/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
      const invalid = tokens.find((email) => !EMAIL_PATTERN.test(email))
      if (invalid) {
        setRecipientError(`Enter a valid email address ("${invalid}").`)
        recipientInputRef.current?.focus()
        toast.error("Fix invalid alert recipient email before saving")
        return
      }
      const existing = new Set(
        finalRecipients.map((item) => item.toLowerCase())
      )
      finalRecipients = [
        ...finalRecipients,
        ...tokens.filter((email) => !existing.has(email)),
      ]
      setRecipientInput("")
      setRecipientError(null)
    }

    const supportEmail = draft.oemSupportEmail.trim()
    if (!EMAIL_PATTERN.test(supportEmail)) {
      toast.error("Enter a valid OEM support email address")
      return
    }

    const storefrontUrl = draft.storefrontUrl.trim()
    if (!normalizeExternalUrl(storefrontUrl)) {
      toast.error("Enter a valid live public storefront URL")
      return
    }

    const nextSettings: PlatformSettingsState = {
      ...draft,
      alertRecipients: finalRecipients,
      oemSupportEmail: supportEmail,
      storefrontUrl,
    }

    setDraft(nextSettings)
    onSaveSettings(nextSettings)
    toast.success("Settings saved")
  }

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-6 max-w-4xl min-w-0"
    >
      {/* 1. Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2 min-w-0">
          <WorkspaceBreadcrumb items={[{ label: "Settings" }]} />
          <div>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-1 h-6 shrink-0 rounded-full bg-[var(--accent-yellow)]"
              />
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
                Settings
              </h1>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Configure system alert routing, review digests, and storefront controls.
            </p>
          </div>
        </div>

        <Button
          type="submit"
          className="h-10 px-4 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <SaveIcon className="size-4" />
          <span>Save changes</span>
        </Button>
      </div>

      {/* 2. Card 1 — System alerts & notification routing */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            System alerts & notification routing
          </CardTitle>
          <CardDescription>
            Manage operational failure recipients, daily moderation digests, and outbound OEM support replies.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {/* Platform health alert recipients */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="settings-alert-recipients">
              <span>Platform health alert recipients</span>
              <TabCount count={draft.alertRecipients.length} />
            </Label>

            <div
              onClick={() => recipientInputRef.current?.focus()}
              className={`min-h-10 w-full rounded-[var(--radius-field)] border bg-[var(--surface)] px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 shadow-none transition-colors cursor-text focus-within:border-[var(--blue)] focus-within:ring-3 focus-within:ring-[var(--blue)]/20 ${
                recipientError
                  ? "border-destructive focus-within:border-destructive focus-within:ring-destructive/20"
                  : "border-[var(--border-field)]"
              }`}
            >
              {draft.alertRecipients.map((email) => (
                <span
                  key={email}
                  className="inline-flex max-w-full items-center gap-1 rounded-[5px] border border-[var(--border-subtle)] bg-[var(--surface-tint)] pl-2 pr-1 py-1 text-xs font-normal leading-none text-[var(--text-primary)] tabular-nums"
                >
                  <span className="truncate">{email}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeRecipient(email)
                    }}
                    aria-label={`Remove ${email}`}
                    className="inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] text-[var(--text-muted)] hover:bg-slate-200/70 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <XIcon className="size-3" />
                  </button>
                </span>
              ))}

              <input
                ref={recipientInputRef}
                id="settings-alert-recipients"
                type="text"
                inputMode="email"
                autoComplete="email"
                value={recipientInput}
                onChange={(e) => {
                  setRecipientInput(e.target.value)
                  if (recipientError) setRecipientError(null)
                }}
                onKeyDown={handleRecipientKeyDown}
                onBlur={() => {
                  if (recipientInput.trim()) {
                    addRecipientsFromRaw(recipientInput)
                  }
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text")
                  if (/[\s,;]/.test(pasted)) {
                    e.preventDefault()
                    addRecipientsFromRaw(pasted)
                  }
                }}
                placeholder={
                  draft.alertRecipients.length === 0
                    ? "Add recipient email and press Enter..."
                    : "Add email..."
                }
                aria-invalid={Boolean(recipientError)}
                className="flex-1 min-w-[160px] h-6 bg-transparent text-sm font-normal text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] outline-none tabular-nums"
              />
            </div>

            {recipientError ? (
              <p className="text-xs text-destructive">{recipientError}</p>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                {ENABLE_API_FEATURE
                  ? "Notified immediately when an ERP sync or bulk export fails."
                  : "Notified immediately when a critical catalog or review alert occurs."}
              </p>
            )}
          </div>

          <Separator />

          {/* Daily review digest */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0">
              <Label
                htmlFor="settings-daily-digest"
                className="cursor-pointer"
              >
                Daily review digest
              </Label>
              <p className="text-xs text-[var(--text-muted)]">
                Send a daily summary of pending profile claims, OEM registrations, and documents needing review.
              </p>
            </div>
            <Switch
              id="settings-daily-digest"
              checked={draft.dailyReviewDigest}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, dailyReviewDigest: checked }))
              }
              className="mt-0.5 shrink-0"
            />
          </div>

          <Separator />

          {/* OEM support email */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="settings-support-email">OEM support email</Label>
            <Input
              id="settings-support-email"
              type="email"
              value={draft.oemSupportEmail}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  oemSupportEmail: e.target.value,
                }))
              }
              placeholder="support@vezaone.example"
              className="tabular-nums"
              required
            />
            <p className="text-xs text-[var(--text-muted)]">
              Displayed on profile claim, registration, and document approval or rejection notices.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 3. Card 2 — Portal controls */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-0.5 min-w-0">
              <CardTitle className="font-heading text-base font-semibold">
                Portal controls
              </CardTitle>
              <CardDescription>
                Control public storefront preview routing and OEM partner editing access.
              </CardDescription>
            </div>

            {draft.catalogFreeze && (
              <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium leading-none text-amber-800 whitespace-nowrap shrink-0">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-amber-500 shrink-0"
                />
                <span>Catalog frozen</span>
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {/* Live public storefront URL */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="settings-storefront-url">
              Live public storefront URL
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="settings-storefront-url"
                type="url"
                value={draft.storefrontUrl}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    storefrontUrl: e.target.value,
                  }))
                }
                placeholder="https://vezaone-demo.pages.dev"
                className="flex-1 tabular-nums"
                required
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  {previewHref ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      asChild
                      className="size-10 shrink-0"
                    >
                      <a
                        href={previewHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open live public storefront"
                      >
                        <ExternalLinkIcon className="size-4" />
                      </a>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled
                      aria-label="Enter a valid URL to preview storefront"
                      className="size-10 shrink-0"
                    >
                      <ExternalLinkIcon className="size-4" />
                    </Button>
                  )}
                </TooltipTrigger>
                <TooltipContent>Open storefront preview</TooltipContent>
              </Tooltip>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Base URL used for live storefront and product preview links.
            </p>
          </div>

          <Separator />

          {/* Catalog freeze */}
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1 min-w-0">
                <Label
                  htmlFor="settings-catalog-freeze"
                  className="cursor-pointer"
                >
                  Catalog freeze
                </Label>
                <p className="text-xs text-[var(--text-muted)]">
                  {ENABLE_API_FEATURE
                    ? "Temporarily lock OEM partner edits to products, specs, and documents during taxonomy or ERP migrations."
                    : "Temporarily lock OEM partner edits to products, specs, and documents during taxonomy or catalog migrations."}
                </p>
              </div>
              <Switch
                id="settings-catalog-freeze"
                checked={draft.catalogFreeze}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, catalogFreeze: checked }))
                }
                className="mt-0.5 shrink-0"
              />
            </div>

            {draft.catalogFreeze && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-[var(--radius-field)] border border-amber-200 bg-amber-50/75 px-3.5 py-3 text-xs leading-relaxed text-amber-900"
              >
                <AlertTriangleIcon className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="font-semibold text-amber-950">
                    OEM partner edits are currently paused.
                  </span>{" "}
                  OEMs cannot modify products, specification values, or technical documents until Catalog freeze is turned off. Superadmin edits remain enabled.
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
