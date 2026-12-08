import { defineRouting } from "next-intl/routing"

/**
 * English is the default, so its URLs stay unprefixed (`/catalog`) while
 * Myanmar lives under `/my` (`/my/catalog`).
 *
 * `localeDetection` is off so browsers land on English regardless of their
 * `accept-language` header or a stale locale cookie. Myanmar is opt-in via the
 * locale switcher (which navigates to `/my`).
 */
export const routing = defineRouting({
  locales: ["en", "my"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
})
