import type { MetadataRoute } from "next"

import { SITE_URL } from "@/lib/metadata"

/**
 * `/robots.txt`. Everything is crawlable; the device-local and transactional
 * screens opt out with a `noindex` tag in their own metadata instead of a
 * `Disallow`, so crawlers can still read that directive.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
