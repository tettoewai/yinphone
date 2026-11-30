"use client"

import { ArrowUp } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { usePathname } from "@/i18n/navigation"

/** Distance scrolled before the shortcut appears — keeps it out of the hero. */
const SHOW_AFTER = 480

/**
 * Floating "back to top" shortcut for long pages. The listener is throttled to
 * one state update per frame so it stays quiet during fast scrolls.
 */
export default function ScrollToTop() {
  const pathname = usePathname()
  const t = useTranslations("Common")
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      setIsVisible(window.scrollY > SHOW_AFTER)
    }

    const onScroll = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [pathname])

  // Product and order screens are focused flows with their own sticky action
  // bar, so a floating shortcut would sit on top of it.
  if (pathname?.startsWith("/products")) return null

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      onClick={scrollToTop}
      aria-label={t("scrollToTop")}
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
      className={cn(
        "fixed right-4 bottom-4 z-40 size-11 rounded-full border-border bg-background/90 shadow-lg backdrop-blur-md md:right-6 md:bottom-6 dark:bg-background/90",
        "transition-[opacity,transform] duration-200 motion-reduce:transition-none",
        isVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      <ArrowUp className="size-4.5" strokeWidth={2} />
    </Button>
  )
}
