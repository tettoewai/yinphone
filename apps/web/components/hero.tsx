import { ArrowRight, MessageCircle } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import { cn } from "@workspace/ui/lib/utils"

import { CONTACT } from "@/components/contact-data"
import { Link } from "@/i18n/navigation"
import { headingLeading } from "@/lib/typography"

/**
 * Home hero: the campaign photograph runs full-bleed behind the copy. The model
 * stands in the right third of the frame, so the copy keeps to the left and an
 * ivory wash fades out before it reaches her — the headline still sits on a
 * measured background instead of depending on whatever the photograph happens
 * to be behind it.
 *
 * Phones are the exception: there is no room beside the model there, so the
 * photograph sits in a full-width band above the copy rather than being faded
 * out underneath it. Cropping the frame keeps her visible.
 */
export default async function Hero() {
  const t = await getTranslations("Hero")
  const locale = await getLocale()

  return (
    <section className="relative isolate flex flex-col overflow-hidden border-b border-border bg-background md:h-[calc(100svh-8rem)] md:max-h-[900px] md:min-h-[640px]">
      {/* Phones: a full-width band above the copy. Crop the frame rather than
          fade it — the wash was hiding the model there. */}
      <div className="relative h-[46svh] max-h-[620px] min-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none md:min-h-0">
        <Image
          src="/hero.webp"
          alt={t("imageAlt")}
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover object-[74%_center] xl:object-center"
        />
      </div>

      {/* md–xl: the copy sits on the lower edge, so a vertical wash keeps the
          photograph readable above it. */}
      <div
        aria-hidden
        className="absolute inset-0 hidden bg-gradient-to-b from-background/0 from-0% via-background/85 via-35% to-background to-62% md:block xl:hidden"
      />

      {/* xl+: opaque behind the copy, gone before the model — the photograph
          keeps its full depth on the right of the plate. */}
      <div
        aria-hidden
        className="absolute inset-0 hidden bg-gradient-to-r from-background/82 via-background/82 via-47% to-transparent to-56% xl:block"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-start px-4 py-14 md:flex-1 md:items-end md:px-6 md:py-16 lg:px-8 lg:py-20 xl:items-center">
        <div className="w-full max-w-xl">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-primary/50" />
            <span className="text-[11px] font-semibold tracking-[0.24em] text-primary uppercase">
              {t("badge")}
            </span>
          </div>

          <h1
            className={cn(
              "mt-6 max-w-lg font-heading text-[2.15rem] font-normal tracking-[-0.01em] text-balance text-foreground md:text-5xl lg:text-[3.5rem]",
              headingLeading(locale, "display")
            )}
          >
            {t("title")}
          </h1>

          <p className="mt-6 max-w-md text-sm leading-[1.8] text-pretty text-muted-foreground md:text-base xl:text-foreground/85">
            {t("subtitle")}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              href="/catalog"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-7 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
            >
              {t("shopNow")}
              <ArrowRight className="size-4" strokeWidth={2} />
            </Link>

            <a
              href={CONTACT.messengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border-b border-border pb-0.5 text-sm font-medium text-foreground transition-colors duration-150 hover:border-primary hover:text-primary"
            >
              <MessageCircle className="size-4" strokeWidth={2} />
              Messenger
            </a>
          </div>

          <div className="mt-12 flex items-center gap-3">
            <span className="h-px w-10 bg-brand-taupe" />
            <span className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase xl:text-foreground/80">
              {t("brandLine")}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
