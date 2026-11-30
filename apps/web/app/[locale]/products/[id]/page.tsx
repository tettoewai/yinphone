import type { Locale } from "next-intl"
import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { toCatalogProduct } from "@/components/catalog-data"
import JsonLd from "@/components/json-ld"
import {
  toProductDetail,
  type ProductDetail,
} from "@/components/product-detail-data"
import ProductDetailView from "@/components/product-detail-view"
import { fetchProduct, fetchProducts } from "@/lib/api"
import { pageMetadata } from "@/lib/metadata"
import { breadcrumbSchema, productSchema } from "@/lib/structured-data"

// Product pages are the organic landing pages, so they are prerendered on first
// request and then served from cache, refreshing once a minute.
export const revalidate = 60

type ProductPageProps = {
  params: Promise<{ locale: string; id: string }>
}

async function loadDetail(
  slug: string,
  locale: Locale
): Promise<ProductDetail | null> {
  const product = await fetchProduct(slug)

  return product ? toProductDetail(product, locale) : null
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const [{ id }, locale] = await Promise.all([params, getLocale()])
  const detail = await loadDetail(id, locale)

  if (!detail) {
    const t = await getTranslations("Metadata.product")
    return { title: t("notFound"), robots: { index: false, follow: false } }
  }

  // Skip the 1:1 placeholder so the shared landscape card is used instead.
  const ogImage = detail.gallery.find(
    (url) => url !== "/product-placeholder.png"
  )

  return pageMetadata({
    locale,
    href: `/products/${detail.id}`,
    title: detail.title,
    description: detail.description || undefined,
    image: ogImage,
    imageAlt: detail.alt,
  })
}

export default async function ProductPage({ params }: ProductPageProps) {
  const [{ id }, locale] = await Promise.all([params, getLocale()])
  const detail = await loadDetail(id, locale)

  if (!detail) notFound()

  const [common, metaCatalog] = await Promise.all([
    getTranslations("Common"),
    getTranslations("Metadata.catalog"),
  ])

  // Same-category pieces fill the "you might like" rail; five is enough to
  // leave four after the current product is removed.
  const related = (await fetchProducts({ category: detail.category, limit: 5 }))
    .map((product) => toCatalogProduct(product, locale))
    .filter((product) => product.id !== detail.id)
    .slice(0, 4)

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 flex-1 bg-background font-body">
      <JsonLd data={productSchema(locale, detail)} />
      <JsonLd
        data={breadcrumbSchema(locale, [
          { name: common("home"), href: "/" },
          { name: metaCatalog("title"), href: "/catalog" },
          { name: detail.title, href: `/products/${detail.id}` },
        ])}
      />
      <ProductDetailView detail={detail} related={related} />
    </div>
  )
}
