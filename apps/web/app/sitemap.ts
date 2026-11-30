import type { MetadataRoute } from "next"

import { fetchProducts } from "@/lib/api"
import { SITE_URL, localizedUrl } from "@/lib/metadata"

type StaticRoute = {
  href: string
  priority: number
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>
}

/** Marketing pages that live at the same path in both locales. */
const STATIC_ROUTES: StaticRoute[] = [
  { href: "/", priority: 1, changeFrequency: "weekly" },
  { href: "/catalog", priority: 0.9, changeFrequency: "daily" },
  { href: "/about", priority: 0.6, changeFrequency: "monthly" },
  { href: "/contact", priority: 0.6, changeFrequency: "monthly" },
]

/** Every locale variant of a path, for the `xhtml:link` alternates. */
function languagesFor(href: string) {
  return {
    my: localizedUrl("my", href),
    en: localizedUrl("en", href),
    "x-default": localizedUrl("my", href),
  }
}

/**
 * `/sitemap.xml` — one entry per page with its `hreflang` alternates, plus a
 * `<lastmod>` for products taken from their creation date. Built from the live
 * catalogue on each request, so a new piece is listed as soon as it goes live.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await fetchProducts(
    { limit: 500 },
    { revalidate: false }
  ).catch(() => [])

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: localizedUrl("my", route.href),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
    alternates: { languages: languagesFor(route.href) },
  }))

  const productEntries: MetadataRoute.Sitemap = products.map((product) => {
    const href = `/products/${product.slug}`

    return {
      url: localizedUrl("my", href),
      lastModified: product.createdAt,
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: { languages: languagesFor(href) },
      images: product.images
        .map((image) => image.url)
        .filter((url) => url.startsWith("http")),
    }
  })

  return [...staticEntries, ...productEntries]
}
