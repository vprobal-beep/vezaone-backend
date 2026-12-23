import * as React from "react"
import { cn } from "cn"
import { Trash2Icon } from "lucide-react"

import { Input } from "@/components/ui/input"

/**
 * Shared visual tokens for VezaOne key–value pair fields:
 * - Height: 40px (h-10)
 * - Border radius: 6px (rounded-[6px])
 * - Border: 1px solid var(--border-field)
 * - Background: white
 * - Horizontal padding: 12px (px-3)
 * - Font size: 14px (text-sm)
 * - Attribute name weight: Semibold 600
 * - Attribute value weight: Regular 400
 */
const KEY_VALUE_FIELD_BASE =
  "h-10 w-full min-w-0 rounded-[6px] border border-[var(--border-field)] bg-white px-3 text-sm md:text-sm leading-normal text-[var(--text-primary)] shadow-none transition-colors outline-none placeholder:text-[var(--text-placeholder)] hover:border-[#b5cde8] focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--surface-tint)] disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

export const KEY_VALUE_NAME_INPUT_CLASS = cn(
  KEY_VALUE_FIELD_BASE,
  "font-semibold"
)

export const KEY_VALUE_VALUE_INPUT_CLASS = cn(
  KEY_VALUE_FIELD_BASE,
  "font-normal"
)

export const KEY_VALUE_SELECT_TRIGGER_CLASS =
  "h-10 data-[size=default]:h-10 w-full min-w-0 rounded-[6px] border border-[var(--border-field)] bg-white px-3 text-sm font-normal text-[var(--text-primary)] shadow-none hover:border-[#b5cde8] focus-visible:border-[var(--blue)] focus-visible:ring-3 focus-visible:ring-[var(--blue)]/20"

export interface KeyValueListProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function KeyValueList({
  className,
  children,
  ...props
}: KeyValueListProps) {
  return (
    <div className={cn("key-value-list", className)} {...props}>
      {children}
    </div>
  )
}

export interface KeyValueRowProps {
  /** Attribute name (left column, ~45% width, semibold 600) */
  name?: string
  onNameChange?: (value: string) => void
  namePlaceholder?: string
  nameReadOnly?: boolean
  nameDisabled?: boolean
  nameRequired?: boolean
  nameInvalid?: boolean
  nameAriaLabel?: string
  nameInputProps?: Omit<
    React.ComponentProps<typeof Input>,
    "value" | "onChange" | "placeholder" | "readOnly" | "disabled" | "required"
  >
  /** Optional custom control for the attribute name column */
  nameSlot?: React.ReactNode

  /** Attribute value (right column, ~55% width, regular 400) */
  value?: string
  onValueChange?: (value: string) => void
  valuePlaceholder?: string
  valueType?: React.HTMLInputTypeAttribute
  valueReadOnly?: boolean
  valueDisabled?: boolean
  valueRequired?: boolean
  valueInvalid?: boolean
  valueAriaLabel?: string
  valueInputProps?: Omit<
    React.ComponentProps<typeof Input>,
    | "value"
    | "onChange"
    | "placeholder"
    | "type"
    | "readOnly"
    | "disabled"
    | "required"
  >
  /** Optional custom control (dropdown Select, numerical input, selector) for the value column */
  valueSlot?: React.ReactNode

  /** Optional delete action. Omit or set deletable={false} for mandatory/non-removable rows. */
  onDelete?: () => void
  deletable?: boolean
  deleteDisabled?: boolean
  deleteAriaLabel?: string

  className?: string
}

export function KeyValueRow({
  name = "",
  onNameChange,
  namePlaceholder = "Attribute name",
  nameReadOnly = false,
  nameDisabled = false,
  nameRequired = false,
  nameInvalid = false,
  nameAriaLabel = "Attribute name",
  nameInputProps,
  nameSlot,
  value = "",
  onValueChange,
  valuePlaceholder = "Attribute value",
  valueType = "text",
  valueReadOnly = false,
  valueDisabled = false,
  valueRequired = false,
  valueInvalid = false,
  valueAriaLabel = "Attribute value",
  valueInputProps,
  valueSlot,
  onDelete,
  deletable,
  deleteDisabled = false,
  deleteAriaLabel = "Remove row",
  className,
}: KeyValueRowProps) {
  const showDelete = deletable ?? Boolean(onDelete)

  const { className: nameExtraClassName, ...restNameInputProps } =
    nameInputProps ?? {}
  const { className: valueExtraClassName, ...restValueInputProps } =
    valueInputProps ?? {}

  return (
    <div className={cn("key-value-row", className)}>
      {nameSlot !== undefined ? (
        <div className="min-w-0">{nameSlot}</div>
      ) : (
        <Input
          value={name}
          onChange={(e) => onNameChange?.(e.target.value)}
          placeholder={namePlaceholder}
          readOnly={nameReadOnly}
          disabled={nameDisabled}
          required={nameRequired}
          aria-invalid={nameInvalid || undefined}
          aria-label={nameAriaLabel}
          className={cn(
            KEY_VALUE_NAME_INPUT_CLASS,
            nameReadOnly && "cursor-default",
            nameExtraClassName
          )}
          {...restNameInputProps}
        />
      )}

      {valueSlot !== undefined ? (
        <div className="min-w-0">{valueSlot}</div>
      ) : (
        <Input
          type={valueType}
          value={value}
          onChange={(e) => onValueChange?.(e.target.value)}
          placeholder={valuePlaceholder}
          readOnly={valueReadOnly}
          disabled={valueDisabled}
          required={valueRequired}
          aria-invalid={valueInvalid || undefined}
          aria-label={valueAriaLabel}
          className={cn(
            KEY_VALUE_VALUE_INPUT_CLASS,
            valueReadOnly && "cursor-default",
            valueExtraClassName
          )}
          {...restValueInputProps}
        />
      )}

      {showDelete && onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          disabled={deleteDisabled}
          aria-label={deleteAriaLabel}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] text-[var(--text-muted)] transition-colors hover:bg-red-50 hover:text-[var(--destructive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]/30 disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
        >
          <Trash2Icon className="size-3.5" />
        </button>
      ) : (
        <span aria-hidden="true" className="block size-6 shrink-0" />
      )}
    </div>
  )
}
