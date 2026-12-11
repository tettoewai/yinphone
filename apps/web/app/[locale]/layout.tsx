import { Geist, Geist_Mono } from "next/font/google"
import localFont from "next/font/local"
import type { Metadata, Viewport } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations } from "next-intl/server"
import { notFound } from "next/navigation"

import "@fontsource-variable/inter"
import "@workspace/ui/globals.css"
import { ThemeProvider } from "@workspace/ui/components/theme-provider"
import { cn } from "@workspace/ui/lib/utils"
import Footer from "@/components/footer"
import JsonLd from "@/components/json-ld"
import ScrollToTop from "@/components/scroll-to-top"
import SiteHeader from "@/components/site-header"
import { routing } from "@/i18n/routing"
import { FavouritesProvider } from "@/lib/favourites"
import { SITE_NAME, SITE_URL } from "@/lib/metadata"
import { localBusinessSchema } from "@/lib/structured-data"

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" })

const myanmarBody = localFont({
  src: "../../../../packages/ui/src/fonts/font-body.ttf",
  variable: "--font-font-body",
  display: "swap",
})

const myanmarHeading = localFont({
  src: "../../../../packages/ui/src/fonts/font-heading.ttf",
  variable: "--font-font-heading",
  display: "swap",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

type LocaleLayoutProps = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: Omit<LocaleLayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) return {}

  const t = await getTranslations({ locale, namespace: "Metadata" })

  const localeTag = locale === "my" ? "my_MM" : "en_US"

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    title: {
      default: t("home.title"),
      template: `%s — Burmese Aura`,
    },
    description: t("home.description"),
    // Defaults for any page that does not set its own social metadata.
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: localeTag,
      title: t("home.title"),
      description: t("home.description"),
      images: [{ url: "/og.webp", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("home.title"),
      description: t("home.description"),
      images: ["/og.webp"],
    },
  }
}

/** Brand colours, matching `--background` in the shared stylesheet. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1614" },
  ],
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params

  // `/xx/...` is not a locale the proxy knows about.
  if (!hasLocale(routing.locales, locale)) notFound()

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        geist.variable,
        myanmarBody.variable,
        myanmarHeading.variable,
        "font-sans"
      )}
    >
      <body className="flex min-h-svh flex-col bg-background">
        <JsonLd data={localBusinessSchema()} />
        <NextIntlClientProvider>
          <ThemeProvider>
            <FavouritesProvider>
              <SiteHeader />
              {children}
              <Footer />
              <ScrollToTop />
            </FavouritesProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
