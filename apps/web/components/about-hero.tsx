import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import { cn } from "@workspace/ui/lib/utils"

import { headingLeading } from "@/lib/typography"

/**
 * About hero: the same editorial split as the home hero — copy on ivory, photo
 * on the right — so the two pages open in one voice. The photograph is portrait,
 * so it gets the home hero's tall image column instead of being cropped into a
 * wide band.
 */
export default async function AboutHero() {
  const t = await getTranslations("About.hero")
  const locale = await getLocale()

  return (
    <section className="border-b border-border bg-background">
      <div className="mx-auto grid w-full max-w-7xl md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col justify-center px-4 py-12 md:px-6 md:py-16 lg:px-8 lg:py-24">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-primary/50" />
            <span className="text-[11px] font-semibold tracking-[0.18em] text-primary uppercase md:tracking-[0.24em]">
              {t("tags")}
            </span>
          </div>

          <h2
            className={cn(
              "mt-6 max-w-md font-heading text-3xl font-normal tracking-[-0.01em] text-balance text-foreground md:text-4xl lg:text-[2.75rem]",
              headingLeading(locale, "display")
            )}
          >
            YinPhone Boutique Yangon
          </h2>

          <div className="mt-10 flex items-center gap-3 md:mt-12">
            <span className="h-px w-10 bg-brand-taupe" />
            <span className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
              {t("brandLine")}
            </span>
          </div>
        </div>

        <div className="relative min-h-[380px] md:min-h-[560px] lg:min-h-[660px]">
          <Image
            src="https://i.pinimg.com/1200x/32/0a/af/320aaffbbfb570058cfd6b1f5d053c47.jpg"
            alt={t("imageAlt")}
            fill
            priority
            quality={90}
            sizes="(min-width: 1280px) 56vw, (min-width: 768px) 58vw, 100vw"
            className="object-cover object-center"
          />
        </div>
      </div>
    </section>
  )
}
