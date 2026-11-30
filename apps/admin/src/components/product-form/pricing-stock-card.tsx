import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"
import { Minus, Plus } from "lucide-react"

import { Field, TextField } from "@/components/field"
import { FormCard } from "@/components/product-form/form-card"
import type { AdminProductSize } from "@/lib/api"
import {
  formatPriceDigits,
  priceDigitsFrom,
  type DraftField,
  type ProductDraft,
} from "@/lib/product-form"

/** The order the chips render in, also the order saved to the product. */
const SIZE_OPTIONS: readonly AdminProductSize[] = ["S", "M", "L", "XL"]

function toggleSize(
  current: readonly AdminProductSize[],
  size: AdminProductSize
) {
  if (current.includes(size)) {
    return current.filter((option) => option !== size)
  }

  return [...current, size].sort(
    (a, b) => SIZE_OPTIONS.indexOf(a) - SIZE_OPTIONS.indexOf(b)
  )
}

/** `"03"` → `"3"`; anything that is not a digit is dropped. */
function stockDigitsFrom(input: string) {
  return input.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
}

type PricingStockCardProps = {
  draft: ProductDraft
  onChange: (patch: Partial<ProductDraft>) => void
  errorFor: (field: DraftField) => string | undefined
  onBlurField: (field: DraftField) => void
}

/** Card 2: price, stock, sizes and the Active toggle that publishes the product. */
export function PricingStockCard({
  draft,
  onChange,
  errorFor,
  onBlurField,
}: PricingStockCardProps) {
  const priceError = errorFor("price")
  const stock = draft.stock === "" ? 0 : Number(draft.stock)

  return (
    <FormCard step={2} title="ဈေးနှုန်းနှင့် စတော့ • Pricing & stock">
      <div className="grid grid-cols-2 gap-3">
        <Field
          id="product-price"
          label="ဈေးနှုန်း (Ks)"
          labelEn="required"
          hint="Numbers only • commas auto-added"
          error={priceError}
        >
          <div
            className={cn(
              "flex min-h-12 items-center rounded-md border bg-background px-3.5 transition-colors focus-within:border-primary",
              priceError ? "border-accent" : "border-border"
            )}
          >
            <input
              id="product-price"
              inputMode="numeric"
              autoComplete="off"
              value={formatPriceDigits(draft.price)}
              onChange={(event) =>
                onChange({ price: priceDigitsFrom(event.target.value) })
              }
              onBlur={() => onBlurField("price")}
              placeholder="0"
              aria-invalid={priceError ? true : undefined}
              aria-describedby={
                priceError ? "product-price-message" : undefined
              }
              className="min-w-0 flex-1 bg-transparent text-right text-sm font-bold text-foreground outline-none placeholder:text-muted-foreground"
            />
            <span className="pl-2 text-xs text-muted-foreground">Ks</span>
          </div>
        </Field>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="product-stock"
            className="font-body text-sm font-bold text-foreground"
          >
            စတော့{" "}
            <span className="text-xs font-normal text-muted-foreground">
              • Stock
            </span>
          </label>
          <div className="flex min-h-12 items-center justify-between rounded-md border border-border bg-background px-1.5 transition-colors focus-within:border-primary">
            <button
              type="button"
              aria-label="Decrease stock"
              onClick={() =>
                onChange({ stock: String(Math.max(0, stock - 1)) })
              }
              disabled={stock <= 0}
              className="flex h-10 w-11 items-center justify-center rounded-sm bg-muted text-foreground transition-colors outline-none hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
            >
              <Minus className="size-4" strokeWidth={3} />
            </button>
            <input
              id="product-stock"
              inputMode="numeric"
              autoComplete="off"
              aria-label="Stock"
              value={draft.stock}
              onChange={(event) =>
                onChange({ stock: stockDigitsFrom(event.target.value) })
              }
              placeholder="0"
              className="w-14 min-w-0 bg-transparent text-center text-base font-bold text-foreground tabular-nums outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              aria-label="Increase stock"
              onClick={() => onChange({ stock: String(stock + 1) })}
              className="flex h-10 w-11 items-center justify-center rounded-sm bg-primary text-primary-foreground transition-colors outline-none hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Plus className="size-4" strokeWidth={3} />
            </button>
          </div>
        </div>
      </div>

      <Field
        id="product-sizes"
        label="အရွယ်အစား"
        labelEn="Sizes — optional"
        hint="Leave every size off for one-size items such as longyi."
      >
        <div className="flex flex-wrap gap-1.5">
          {SIZE_OPTIONS.map((size) => {
            const on = draft.sizes.includes(size)

            return (
              <button
                key={size}
                type="button"
                aria-pressed={on}
                aria-label={`Size ${size}`}
                onClick={() =>
                  onChange({ sizes: toggleSize(draft.sizes, size) })
                }
                className={cn(
                  "min-h-11 min-w-12 rounded-md border-2 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-muted"
                )}
              >
                {size}
              </button>
            )
          })}
        </div>
      </Field>

      <div className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5">
        <div className="min-w-0">
          <div className="font-body text-sm font-bold text-foreground">
            Active • ဆိုင်တွင် ပြမည်
          </div>
          <div className="text-xs text-muted-foreground">
            Default ON • toggle hides instantly
          </div>
        </div>
        <Switch
          checked={draft.isActive}
          onCheckedChange={(checked) => onChange({ isActive: checked })}
          aria-label="Show this product in the shop"
          className="h-[30px] w-[52px] rounded-xl border-0 p-1 [--switch-thumb-size:22px] [--switch-thumb-travel:22px]"
        />
      </div>

      <div className="flex min-h-14 items-center justify-between gap-3 rounded-md border border-border bg-background px-3.5">
        <div className="min-w-0">
          <div className="font-body text-sm font-bold text-foreground">
            Featured • ပင်မစာမျက်နှာတွင် ပြမည်
          </div>
          <div className="text-xs text-muted-foreground">
            Shows in “New arrivals” on the homepage
          </div>
        </div>
        <Switch
          checked={draft.isFeatured}
          onCheckedChange={(checked) => onChange({ isFeatured: checked })}
          aria-label="Feature this product on the homepage"
          className="h-[30px] w-[52px] rounded-xl border-0 p-1 [--switch-thumb-size:22px] [--switch-thumb-travel:22px]"
        />
      </div>

      {draft.isFeatured ? (
        <TextField
          id="product-featured-rank"
          label="အစဉ်လိုက်"
          labelEn="Position (optional)"
          value={draft.featuredRank}
          onChange={(value) =>
            onChange({
              featuredRank: value.replace(/\D/g, "").replace(/^0+(?=\d)/, ""),
            })
          }
          placeholder="1"
          hint="1 shows first. Leave empty to keep the newest first."
        />
      ) : null}
    </FormCard>
  )
}
