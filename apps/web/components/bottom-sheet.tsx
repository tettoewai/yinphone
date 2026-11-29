"use client"

import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"

type BottomSheetProps = {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  className?: string
}

/**
 * The menu, filters and size guide all open through this. Built on the shared
 * shadcn `Sheet`, so the overlay, focus trap, Escape key and body scroll lock
 * come from the primitive. On phones it is a bottom sheet; from `sm` up the
 * same surface centres as a dialog so it never pins to the bottom of a desktop
 * viewport. Callers only own the content.
 */
export default function BottomSheet({
  title,
  description,
  onClose,
  children,
  footer,
  className,
}: BottomSheetProps) {
  const t = useTranslations("Common")

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn(
          "max-h-[88svh] gap-0 overflow-hidden p-0 sm:max-h-[85svh]",
          className
        )}
      >
        <div
          className="flex justify-center pt-2 pb-1 sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-sm bg-muted" />
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-2">
          <div className="min-w-0">
            <SheetTitle className="font-body text-base leading-[1.7] font-bold">
              {title}
            </SheetTitle>
            {description ? (
              <SheetDescription className="-mt-1 text-xs">
                {description}
              </SheetDescription>
            ) : null}
          </div>
          <SheetClose
            aria-label={t("closeDialog", { title })}
            className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="size-5" strokeWidth={2.4} />
          </SheetClose>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

        {footer ? (
          <div className="border-t border-border p-4">{footer}</div>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
