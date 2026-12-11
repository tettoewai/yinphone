import type { Locale } from "next-intl"

import type { ProductDetail } from "@/components/product-detail-data"
import { CONTACT, OPENING_HOURS } from "@/components/contact-data"
import { SITE_NAME, SITE_URL, localizedUrl } from "@/lib/metadata"

/** `Date.getDay()` order, so index 0 is Sunday. */
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

/** Minutes after midnight → `HH:MM`, the format schema.org expects. */
function toClock(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(
    minutes % 60
  ).padStart(2, "0")}`
}

/**
 * Store identity for every page. Declaring the shop once lets search engines
 * connect the product pages to a physical Yangon business.
 */
export function localBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    url: SITE_URL,
    image: `${SITE_URL}/og.webp`,
    telephone: CONTACT.phoneHref.replace(/^tel:/, ""),
    priceRange: "$$",
    currenciesAccepted: "MMK",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Bogyoke Market Road",
      addressLocality: "Yangon",
      addressCountry: "MM",
    },
    sameAs: [CONTACT.messengerUrl, CONTACT.telegramUrl],
    openingHoursSpecification: OPENING_HOURS.map((entry) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: DAY_NAMES[entry.day],
      opens: toClock(entry.open),
      closes: toClock(entry.close),
    })),
  }
}

/** Site-level schema with the catalogue as the search target. */
export function websiteSchema(locale: Locale) {
  const catalogUrl = localizedUrl(locale, "/catalog")

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: locale === "my" ? "my-MM" : "en-US",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${catalogUrl}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}

/** Product rich result: price, availability and photos for one piece. */
export function productSchema(locale: Locale, detail: ProductDetail) {
  const images = detail.gallery.filter((url) => url.startsWith("http"))

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: detail.title,
    description: detail.description || undefined,
    image: images.length > 0 ? images : undefined,
    sku: detail.productId,
    category: detail.categoryName,
    brand: { "@type": "Brand", name: "Burmese Aura" },
    offers: {
      "@type": "Offer",
      url: localizedUrl(locale, `/products/${detail.id}`),
      priceCurrency: "MMK",
      price: detail.price,
      availability: detail.soldOut
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  }
}

export function breadcrumbSchema(
  locale: Locale,
  crumbs: { name: string; href: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: localizedUrl(locale, crumb.href),
    })),
  }
}

/** FAQ rich result for the questions already shown on the contact page. */
export function faqSchema(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  }
}
