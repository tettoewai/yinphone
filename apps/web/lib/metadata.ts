import type { Locale } from "next-intl"
import type { Metadata } from "next"

import { getPathname } from "@/i18n/navigation"
import { cloudinaryUrl } from "@/lib/cloudinary"

/**
 * Canonical origin used for every absolute URL in metadata, structured data and
 * the sitemap. Trailing slashes are trimmed so joining a path never doubles up.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "")

/** Public shop name, kept in sync with `Metadata.siteName` in the messages. */
export const SITE_NAME = "Burmese Aura"

/** Open Graph wants a territory-qualified locale, not the bare i18n code. */
const OG_LOCALES: Record<Locale, string> = { my: "my_MM", en: "en_US" }

/** Absolute URL for a locale-aware path, e.g. `/my/catalog`. */
export function localizedUrl(locale: Locale, href: string) {
  return `${SITE_URL}${getPathname({ locale, href })}`
}

/**
 * Canonical and `hreflang` links for a route that exists at the same path in
 * both locales. `getPathname` honours `localePrefix: "as-needed"`, so English
 * stays unprefixed.
 */
export function alternatesFor(locale: Locale, href: string) {
  return {
    canonical: getPathname({ locale, href }),
    languages: {
      my: getPathname({ locale: "my", href }),
      en: getPathname({ locale: "en", href }),
      "x-default": getPathname({ locale: "en", href }),
    },
  }
}

type PageMetadataInput = {
  locale: Locale
  href: string
  title: string
  description?: string
  /** Render `title` verbatim instead of through the `%s — Burmese Aura` template. */
  absoluteTitle?: boolean
  /** Absolute image URL; falls back to the shared `/og.webp` card. */
  image?: string | null
  imageAlt?: string
}

/**
 * Builds the full per-page metadata block: title, description, canonical plus
 * `hreflang`, and matching Open Graph / Twitter cards. Centralising this keeps
 * every page shareable — the shop sells through Messenger and Telegram, so link
 * previews matter as much as the search snippet.
 */
export function pageMetadata({
  locale,
  href,
  title,
  description,
  absoluteTitle = false,
  image,
  imageAlt,
}: PageMetadataInput): Metadata {
  const canonical = getPathname({ locale, href })
  // Cap Cloudinary uploads at preview width instead of handing scrapers the
  // full original. `f_auto` stays off: preview bots get the source format.
  const previewImage = image
    ? (cloudinaryUrl(image, { width: 1200, autoFormat: false }) ?? image)
    : null
  const ogImage = previewImage
    ? { url: previewImage, alt: imageAlt ?? title }
    : { url: "/og.webp", width: 1200, height: 630, alt: imageAlt ?? title }

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: alternatesFor(locale, href),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: OG_LOCALES[locale],
      url: canonical,
      title,
      description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage.url],
    },
  }
}
