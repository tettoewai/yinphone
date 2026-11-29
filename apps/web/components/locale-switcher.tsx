"use client"

import { useLocale, useTranslations } from "next-intl"

import { cn } from "@workspace/ui/lib/utils"

import { usePathname, useRouter } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"

type LocaleSwitcherProps = {
  /**
   * `panel` is the full-width segmented control inside the mobile menu.
   * `inline` is the compact pill the desktop header shows instead of the
   * hamburger, so language switching survives without the menu.
   */
  variant?: "panel" | "inline"
  className?: string
}

/**
 * Switches between Myanmar and English in place. The query string is carried
 * over so a filtered catalogue view is not reset.
 */
export default function LocaleSwitcher({
  variant = "panel",
  className,
}: LocaleSwitcherProps) {
  const locale = useLocale()
  const t = useTranslations("Locale")
  const pathname = usePathname()
  const router = useRouter()

  function switchTo(next: (typeof routing.locales)[number]) {
    if (next === locale) return

    const search = window.location.search
    router.replace(`${pathname}${search}`, { locale: next })
  }

  const isInline = variant === "inline"

  const options = routing.locales.map((option) => {
    const active = option === locale

    return (
      <button
        key={option}
        type="button"
        onClick={() => switchTo(option)}
        aria-pressed={active}
        className={cn(
          "rounded-sm font-body font-semibold transition-colors",
          isInline
            ? "px-2.5 py-1.5 text-[11px] leading-none"
            : "min-h-[44px] flex-1 text-xs",
          active
            ? "bg-primary text-primary-foreground"
            : isInline
              ? "text-muted-foreground hover:text-foreground"
              : "text-foreground"
        )}
      >
        {t(option)}
      </button>
    )
  })

  if (isInline) {
    return (
      <div
        role="group"
        aria-label={t("label")}
        className={cn(
          "flex items-center gap-0.5 rounded-md border border-border bg-secondary p-0.5",
          className
        )}
      >
        {options}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 px-4 pt-3 pb-1">
      <span className="shrink-0 text-xs font-semibold text-muted-foreground">
        {t("label")}
      </span>
      <div
        role="group"
        aria-label={t("label")}
        className="flex flex-1 gap-1 rounded-md border border-border bg-secondary p-1"
      >
        {options}
      </div>
    </div>
  )
}
