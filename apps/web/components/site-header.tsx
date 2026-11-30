"use client"

import { usePathname } from "@/i18n/navigation"

import AppHeader from "@/components/app-header"

/**
 * Global navigation for sub-pages on desktop.
 *
 * The homepage renders `AppHeader` itself (above the announcement bar), so this
 * stays out of the way there. Every other route gets the same bar from `lg` up,
 * so the catalogue, about, contact and saved pages keep the site header instead
 * of looking like a separate app. Phones are left alone: they keep the compact
 * back-arrow header those pages already render.
 */
export default function SiteHeader() {
  const pathname = usePathname()

  if (pathname === "/") return null

  return (
    <div className="hidden lg:block">
      <AppHeader />
    </div>
  )
}
