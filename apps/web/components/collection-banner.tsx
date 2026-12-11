import { ArrowRight } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import { cn } from "@workspace/ui/lib/utils"

import { Link } from "@/i18n/navigation"
import { headingLeading } from "@/lib/typography"

type CollectionBannerProps = {
  image: string
  alt: string
}

/**
 * Full-width campaign band. The image is a fixed campaign asset under `public/`,
 * so the band shows the current campaign rather than a catalogue product.
 */
export default async function CollectionBanner({
  image,
  alt,
}: CollectionBannerProps) {
  const locale = await getLocale()
  const t = await getTranslations("Home")

  return (
    <section className="relative isolate overflow-hidden">
      <Image
        src={image}
        alt={alt}
        fill
        sizes="100vw"
        className="object-cover object-right-top"
      />
      {/* Mobile: the copy spans the band, so a flat tint guarantees contrast. */}
      <div className="absolute inset-0 bg-brand-scrim/75 md:bg-transparent" />

      {/* Desktop: fades late so the copy column stays dark even when the
          container is centred on a very wide viewport. */}
      <div className="absolute inset-0 hidden bg-gradient-to-r from-brand-scrim/95 via-brand-scrim/85 via-55% to-brand-scrim/10 md:block" />

      {/* Sits above the scrims: absolutely positioned siblings paint over
          in-flow content, so the copy needs its own stacking level. */}
      <div className="relative z-10 mx-auto flex min-h-[420px] w-full max-w-7xl items-center px-4 py-16 md:min-h-[520px] md:px-6 lg:px-8">
        <div className="max-w-md">
          <div className="text-[11px] font-semibold tracking-[0.24em] text-white/80 uppercase">
            {t("featured.eyebrow")}
          </div>

          <h2
            className={cn(
              "mt-6 font-heading text-3xl text-balance text-white md:text-4xl",
              headingLeading(locale, "section")
            )}
          >
            {t("featured.title")}
          </h2>

          <p className="mt-6 text-sm leading-[1.8] text-pretty text-white/85 md:text-base">
            {t("featured.body")}
          </p>

          <Link
            href="/catalog"
            className="mt-9 inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-brand-ivory px-6 text-sm font-semibold text-brand-espresso transition-colors duration-150 hover:bg-secondary"
          >
            {t("featured.cta")}
            <ArrowRight className="size-4" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </section>
  )
}
