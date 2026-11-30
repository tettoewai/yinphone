/**
 * Types and the pure helpers behind the product editor (`/products/new` and
 * `/products/:id/edit`).
 *
 * Nothing here imports React. The draft is kept as strings (not parsed numbers)
 * because the price field has to preserve exactly what the user typed while it
 * groups digits, and because the same shape is what the create and update
 * bodies are built from.
 */

import type {
  AdminProductDetail,
  AdminProductSize,
  CreateProductBody,
} from "@/lib/api"

/** The description counter in the design ("86 / 500"). */
export const DESCRIPTION_LIMIT = 500

/** The design's Photos (4/6) cap, and the editor's own limit on images. */
export const MAX_PHOTOS = 6

/**
 * A photo in the editor. `url` is either an http(s) address that is saved with
 * the product or a `blob:` object URL for a file picked in this tab; `null`
 * renders the garment glyph.
 */
export type ProductPhoto = {
  id: string
  url: string | null
  /** Saved alongside the image; `null` when the shop did not describe it. */
  altText?: string | null
}

export type ProductDraft = {
  nameMy: string
  nameEn: string
  /**
   * The storefront URL segment, and empty means "derive it from the English
   * name". Only the create form offers this: once a product exists the URL is
   * what shared links and saved favourites point at, so edit mode locks it.
   */
  slug: string
  /** Category **id**, or `""` before one is chosen. */
  category: string
  /** Digits only; `formatPriceDigits` adds the grouping. */
  price: string
  /** Digits only; kept as text so the field can be cleared while it is typed. */
  stock: string
  /** Empty means one size fits all, e.g. longyi. */
  sizes: AdminProductSize[]
  descriptionMy: string
  descriptionEn: string
  isActive: boolean
  /** Shown in the homepage "New arrivals" grid. */
  isFeatured: boolean
  /** Digits only; 1 shows first, empty means "unranked". */
  featuredRank: string
  photos: readonly ProductPhoto[]
}

/** The fields the save button refuses to submit while empty. */
export type DraftField = "nameMy" | "nameEn" | "category" | "price"

const REQUIRED_FIELDS: readonly DraftField[] = [
  "nameMy",
  "nameEn",
  "category",
  "price",
]

const REQUIRED_ERRORS: Record<DraftField, string> = {
  nameMy: "မြန်မာအမည် ဖြည့်ပါ • Myanmar name is required",
  nameEn: "အင်္ဂလိပ်အမည် ဖြည့်ပါ • English name is required",
  category: "အမျိုးအစား ရွေးပါ • Category is required",
  price: "ဈေးနှုန်း ဖြည့်ပါ • Price is required",
}

/** The message under a field, or `undefined` while it is valid. */
export function fieldError(draft: ProductDraft, field: DraftField) {
  switch (field) {
    case "nameMy":
      return draft.nameMy.trim() ? undefined : REQUIRED_ERRORS.nameMy
    case "nameEn":
      return draft.nameEn.trim() ? undefined : REQUIRED_ERRORS.nameEn
    case "category":
      return draft.category ? undefined : REQUIRED_ERRORS.category
    case "price":
      if (draft.price === "") return REQUIRED_ERRORS.price
      return Number(draft.price) > 0
        ? undefined
        : "ဈေးနှုန်းသည် 0 ထက် ကြီးရမည် • Price must be more than 0"
  }
}

/** Required fields still empty, in the order the form renders them. */
export function missingFields(draft: ProductDraft): DraftField[] {
  return REQUIRED_FIELDS.filter(
    (field) => fieldError(draft, field) !== undefined
  )
}

/**
 * The API's own derivation (`apps/api/src/admin/slug.ts`): Latin letters and
 * digits survive, everything else collapses to a hyphen. NFKD lets "Café"
 * become "cafe", and the 100-character cap matches the server.
 */
export function slugifyProduct(text: string) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "")
}

/**
 * What the field accepts while it is typed: lowercase letters, digits and
 * hyphens. A trailing hyphen is kept so "silk-blend" can be typed a piece at a
 * time; `normalizeSlug` trims it before the value reaches the API.
 */
export function sanitizeSlugInput(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 100)
}

/** The slug exactly as it will be stored: no surrounding whitespace or hyphens. */
export function normalizeSlug(value: string) {
  return value.trim().replace(/^-+|-+$/g, "")
}

/**
 * The URL the product would get if it were saved now: the typed slug, else the
 * one the API derives from the English name (then the Myanmar name), else the
 * server's `product` fallback. Used as the field's placeholder so the admin can
 * see the URL before a single keystroke.
 */
export function effectiveSlug(draft: ProductDraft) {
  return (
    normalizeSlug(draft.slug) ||
    slugifyProduct(draft.nameEn) ||
    slugifyProduct(draft.nameMy) ||
    "product"
  )
}

/**
 * Whether the user has typed anything yet. The unsaved-changes strip and the
 * Discard action are both keyed off this rather than off a comparison with the
 * seed, so discarding really does leave a blank editor.
 */
export function isDraftBlank(draft: ProductDraft) {
  return (
    draft.nameMy.trim() === "" &&
    draft.nameEn.trim() === "" &&
    draft.slug.trim() === "" &&
    draft.category === "" &&
    draft.price === "" &&
    draft.stock === "" &&
    draft.sizes.length === 0 &&
    draft.descriptionMy === "" &&
    draft.descriptionEn === "" &&
    draft.photos.length === 0
  )
}

/**
 * A photo the API can store. Picked files exist only as `blob:` object URLs
 * until there is an upload endpoint, so they never reach the payload.
 */
export function isSavedPhoto(
  photo: ProductPhoto
): photo is ProductPhoto & { url: string } {
  return photo.url !== null && !photo.url.startsWith("blob:")
}

/** How many picked files will be left out of the save. */
export function localOnlyPhotoCount(photos: readonly ProductPhoto[]) {
  return photos.filter((photo) => !isSavedPhoto(photo)).length
}

/** A full http(s) address, the only thing the image schema accepts. */
export function isHttpUrl(value: string) {
  return /^https?:\/\/\S+$/i.test(value.trim())
}

const grouped = new Intl.NumberFormat("en-US")

/** `"45000"` → `"45,000"`; anything that is not a digit is dropped. */
export function formatPriceDigits(digits: string) {
  if (digits === "") return ""
  return grouped.format(Number(digits))
}

/** `"45,000 Ks"` → `"45000"`, with leading zeros removed as they are typed. */
export function priceDigitsFrom(input: string) {
  return input.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
}

/** A blank draft, used by the add form and by the banner's "Discard" action. */
export function createBlankDraft(): ProductDraft {
  return {
    nameMy: "",
    nameEn: "",
    slug: "",
    category: "",
    price: "",
    stock: "",
    sizes: [],
    descriptionMy: "",
    descriptionEn: "",
    isActive: true,
    isFeatured: false,
    featuredRank: "",
    photos: [],
  }
}

/** The editor's draft for an existing product (`GET /api/admin/products/:id`). */
export function draftFromProduct(product: AdminProductDetail): ProductDraft {
  return {
    nameMy: product.nameMy,
    nameEn: product.nameEn,
    slug: product.slug,
    category: product.category.id,
    price: String(product.priceMmk),
    stock: String(product.stock),
    sizes: [...product.sizes],
    descriptionMy: product.descriptionMy ?? "",
    descriptionEn: product.descriptionEn ?? "",
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    featuredRank: product.featuredRank > 0 ? String(product.featuredRank) : "",
    photos: [...product.images]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((image) => ({
        id: `image-${image.id}`,
        url: image.url,
        altText: image.altText,
      })),
  }
}

/**
 * The create body, also used for `PATCH` — sending every field is the same as
 * sending only the changed ones, and it keeps the mapping in one place. Images
 * are a full replacement: the draft's grid is exactly what the product keeps.
 *
 * `slug` is only sent when the product is being created: the editor locks it
 * afterwards, and an update that omitted it leaves the stored URL untouched.
 * An empty slug is left out too, so the API derives one from the names.
 */
export function draftToBody(
  draft: ProductDraft,
  options: { includeSlug?: boolean } = {}
): CreateProductBody {
  const slug = options.includeSlug ? normalizeSlug(draft.slug) : ""

  return {
    nameMy: draft.nameMy.trim(),
    nameEn: draft.nameEn.trim(),
    ...(slug ? { slug } : {}),
    descriptionMy: draft.descriptionMy.trim(),
    descriptionEn: draft.descriptionEn.trim(),
    priceMmk: Number(draft.price),
    stock: draft.stock === "" ? 0 : Number(draft.stock),
    sizes: [...draft.sizes],
    categoryId: draft.category,
    isActive: draft.isActive,
    isFeatured: draft.isFeatured,
    featuredRank: draft.featuredRank === "" ? 0 : Number(draft.featuredRank),
    images: draft.photos.filter(isSavedPhoto).map((photo, sortOrder) => ({
      url: photo.url,
      altText: photo.altText ?? undefined,
      sortOrder,
    })),
  }
}
