import { Lock } from "lucide-react"
import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import { MAX_ORDER_QTY, MIN_ORDER_QTY } from "@/components/order-data"
import OrderConfirmHeader from "@/components/order-confirm-header"
import OrderSummaryCard from "@/components/order-summary-card"
import { toProductDetail } from "@/components/product-detail-data"
import { redirect } from "@/i18n/navigation"
import { fetchProduct } from "@/lib/api"
import { pageMetadata } from "@/lib/metadata"

// Size/colour/quantity arrive as query params, so this screen renders per
// request. It reads the product live (no cache) to bound quantity by real stock.

type OrderPageProps = {
  params: Promise<{ locale: string; id: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export async function generateMetadata({
  params,
}: OrderPageProps): Promise<Metadata> {
  const [{ id }, locale] = await Promise.all([params, getLocale()])
  const product = await fetchProduct(id, { revalidate: false })

  if (!product) {
    const t = await getTranslations("Metadata.product")
    return { title: t("notFound") }
  }

  const t = await getTranslations("Metadata.order")
  const detail = toProductDetail(product, locale)

  return {
    ...pageMetadata({
      locale,
      href: `/products/${detail.id}/order`,
      title: t("title"),
      description: t("description", { name: detail.title }),
    }),
    // Per-product checkout screen; nothing here belongs in the index.
    robots: { index: false, follow: false },
  }
}

export default async function OrderPage({
  params,
  searchParams,
}: OrderPageProps) {
  const [{ id }, locale] = await Promise.all([params, getLocale()])
  const query = await searchParams
  const product = await fetchProduct(id, { revalidate: false })

  if (!product) notFound()

  const detail = toProductDetail(product, locale)

  // Sold-out pieces have no order screen.
  if (detail.soldOut) redirect({ href: `/products/${detail.id}`, locale })

  const t = await getTranslations("Common")

  const requestedSize = firstValue(query.size)
  const requestedColor = firstValue(query.color)
  const requestedQty = Number.parseInt(firstValue(query.qty) ?? "", 10)

  const size =
    detail.sizes.find((entry) => entry === requestedSize) ?? detail.defaultSize
  const color =
    detail.colors.find((entry) => entry.id === requestedColor) ??
    detail.colors.find((entry) => entry.id === detail.defaultColorId) ??
    detail.colors[0]
  const maxQty = Math.max(
    MIN_ORDER_QTY,
    Math.min(MAX_ORDER_QTY, detail.stockLeft ?? MAX_ORDER_QTY)
  )
  const qty = Number.isFinite(requestedQty)
    ? Math.min(maxQty, Math.max(MIN_ORDER_QTY, requestedQty))
    : MIN_ORDER_QTY

  return (
    <div className="mx-auto w-full max-w-md min-w-0 flex-1 bg-background font-body md:max-w-lg">
      <OrderConfirmHeader
        productSlug={detail.id}
        title={detail.title}
        price={detail.price}
      />

      <OrderSummaryCard
        productId={detail.productId}
        productSlug={detail.id}
        image={detail.gallery[0] ?? detail.image}
        alt={detail.alt}
        title={detail.title}
        shopTitle={detail.shopTitle}
        price={detail.price}
        size={size}
        colorName={color?.name}
        colorHex={color?.hex}
        initialQty={qty}
        stockLeft={detail.stockLeft}
      />

      <div className="flex items-center justify-center gap-1.5 pt-3 pb-6 text-muted-foreground">
        <Lock className="size-3" strokeWidth={4} />
        <p className="text-xs">{t("chatOnly")}</p>
      </div>
    </div>
  )
}
