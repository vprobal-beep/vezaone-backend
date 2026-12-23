import * as React from "react"
import { cn } from "@/lib/utils"
import type { CategoryIconKey } from "@/src/vezaone/taxonomy-data"

/**
 * Official VezaOne category SVG icons sourced from
 * https://vezaone-demo.pages.dev/all-products
 */
export const CATEGORY_ICON_PATHS: Record<CategoryIconKey, string> = {
  "hard-hat": "/images/categories/head.svg",
  eye: "/images/categories/eye.svg",
  wind: "/images/categories/respiratory.svg",
  hand: "/images/categories/hand.svg",
  anchor: "/images/categories/fall.svg",
  ear: "/images/categories/hearing.svg",
  footprints: "/images/categories/foot.svg",
  shirt: "/images/categories/clothing.svg",
  flame: "/images/categories/fire.svg",
  siren: "/images/categories/emergency.svg",
  cross: "/images/categories/first-aid.svg",
  layers: "/images/categories/accessories.svg",
  wrench: "/images/categories/tools.svg",
  shield: "/images/categories/workplace.svg",
  building: "/images/categories/facility.svg",
  droplets: "/images/categories/spill-control.svg",
  activity: "/images/categories/industrial-hygiene.svg",
  package: "/images/categories/other.svg",
}

export function getCategoryIconPath(iconKey?: CategoryIconKey): string {
  if (!iconKey) return "/images/categories/other.svg"
  return CATEGORY_ICON_PATHS[iconKey] ?? "/images/categories/other.svg"
}

export function getCategoryIconPathByName(categoryName?: string): string | null {
  const name = (categoryName ?? "").trim().toLowerCase()
  if (!name) return null
  if (name.includes("head")) return "/images/categories/head.svg"
  if (name.includes("eye") || name.includes("face"))
    return "/images/categories/eye.svg"
  if (name.includes("hearing") || name.includes("ear"))
    return "/images/categories/hearing.svg"
  if (name.includes("respirat")) return "/images/categories/respiratory.svg"
  if (name.includes("hand") || name.includes("glove"))
    return "/images/categories/hand.svg"
  if (name.includes("foot") || name.includes("boot"))
    return "/images/categories/foot.svg"
  if (name.includes("fall") || name.includes("height"))
    return "/images/categories/fall.svg"
  if (name.includes("cloth") || name.includes("visibility") || name.includes("vest"))
    return "/images/categories/clothing.svg"
  if (name.includes("fire") || name.includes("flame"))
    return "/images/categories/fire.svg"
  if (name.includes("emergenc")) return "/images/categories/emergency.svg"
  if (name.includes("accessor")) return "/images/categories/accessories.svg"
  if (name.includes("tool") || name.includes("maintenance"))
    return "/images/categories/tools.svg"
  if (name.includes("workplace")) return "/images/categories/workplace.svg"
  if (name.includes("facilit")) return "/images/categories/facility.svg"
  if (name.includes("first aid") || name.includes("medical"))
    return "/images/categories/first-aid.svg"
  if (name.includes("spill") || name.includes("environment"))
    return "/images/categories/spill-control.svg"
  if (name.includes("hygiene") || name.includes("gas"))
    return "/images/categories/industrial-hygiene.svg"
  return "/images/categories/other.svg"
}

export function CategoryIcon({
  iconKey,
  categoryName,
  className,
}: {
  iconKey?: CategoryIconKey
  categoryName?: string
  className?: string
}) {
  const src = iconKey
    ? getCategoryIconPath(iconKey)
    : (getCategoryIconPathByName(categoryName) ??
      "/images/categories/other.svg")

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      className={cn("size-5 shrink-0 object-contain", className)}
    />
  )
}
