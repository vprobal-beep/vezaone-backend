import * as React from "react"
import { AlertTriangleIcon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export interface ConfirmRemoveContentProps {
  title: string
  description: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
}

/**
 * Centered stacked destructive confirmation modal content aligned with VezaOne tokens:
 * blush warning icon circle, centered navy title, muted description, full-width stacked
 * red confirm button on top and clean white Cancel button below.
 */
export function ConfirmRemoveContent({
  title,
  description,
  confirmLabel = "Remove",
  cancelLabel = "Cancel",
  onConfirm,
}: ConfirmRemoveContentProps) {
  return (
    <AlertDialogContent className="sm:max-w-[420px] gap-0 bg-white p-7 ring-0">
      <div className="my-auto flex flex-col items-center text-center">
        <div
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full bg-red-50 text-[#c62828]"
        >
          <AlertTriangleIcon className="size-6 stroke-[2]" />
        </div>

        <AlertDialogHeader className="mt-4 w-full place-items-center gap-2 text-center">
          <AlertDialogTitle className="font-heading text-lg font-semibold leading-snug tracking-tight text-[#081b49] text-center">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-relaxed text-slate-500 text-center text-balance">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-6 flex w-full flex-col gap-2.5">
          <AlertDialogAction
            variant="destructive"
            onClick={onConfirm}
            className="h-10 w-full rounded-[var(--radius-control)] bg-[#c62828] text-sm font-semibold text-white hover:bg-[#a82020] active:bg-[#8e1b1b] focus-visible:ring-[#c62828]/35 shadow-none"
          >
            {confirmLabel}
          </AlertDialogAction>
          <AlertDialogCancel
            variant="outline"
            className="h-10 w-full rounded-[var(--radius-control)] border border-[var(--border-field)] bg-white text-sm font-semibold text-[#081b49] hover:bg-[var(--surface-hover)] hover:text-[#081b49] shadow-none"
          >
            {cancelLabel}
          </AlertDialogCancel>
        </div>
      </div>
    </AlertDialogContent>
  )
}

export interface ConfirmRemoveDialogProps extends ConfirmRemoveContentProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Controlled VezaOne removal warning popup used for all inline and table remove/delete actions.
 */
export function ConfirmRemoveDialog({
  open,
  onOpenChange,
  ...contentProps
}: ConfirmRemoveDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <ConfirmRemoveContent {...contentProps} />
    </AlertDialog>
  )
}
