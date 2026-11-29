import { ArrowRight } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import { cn } from "@workspace/ui/lib/utils"

import { Link } from "@/i18n/navigation"
import { headingLeading } from "@/lib/typography"

type BrandStoryProps = {
  image: string
  alt: string
}

/**
 * Editorial break between the grids: a wide story photo with the shop's story
 * set beneath it. The campaign photo is a fixed asset shot at 2:1, so the frame
 * holds that ratio rather than cropping it into a portrait column.
 */
export default async function BrandStory({ image, alt }: BrandStoryProps) {
  const locale = await getLocale()
  const t = await getTranslations("Home")

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 md:px-6 md:py-20 lg:px-8 lg:py-24">
      <div className="relative aspect-[2/1] overflow-hidden rounded-lg bg-secondary">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="(min-width: 1280px) 1216px, 100vw"
          className="object-cover"
        />
      </div>

      <div className="mt-10 grid gap-x-14 gap-y-6 md:mt-14 md:grid-cols-2">
        <div>
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-primary/50" />
            <span className="text-[11px] font-semibold tracking-[0.24em] text-primary uppercase">
              {t("story.eyebrow")}
            </span>
          </div>

          <h2
            className={cn(
              "mt-5 max-w-md font-heading text-2xl text-balance text-foreground md:text-3xl lg:text-4xl",
              headingLeading(locale, "section")
            )}
          >
            {t("story.title")}
          </h2>
        </div>

        <div>
          <p className="max-w-lg text-sm leading-[1.8] text-muted-foreground md:text-base">
            {t("story.body")}
          </p>
          <p className="mt-4 max-w-lg text-sm leading-[1.8] text-muted-foreground md:text-base">
            {t("story.body2")}
          </p>

          <Link
            href="/about"
            className="mt-8 inline-flex items-center gap-2 border-b border-border pb-0.5 text-sm font-medium text-foreground transition-colors duration-150 hover:border-primary hover:text-primary"
          >
            {t("story.cta")}
            <ArrowRight className="size-4" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </section>
  )
}
