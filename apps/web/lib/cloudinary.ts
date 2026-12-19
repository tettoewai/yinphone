import type { ImageLoaderProps } from "next/image"

type CloudinaryUrlOptions = {
  /** Desired width in pixels. `c_limit` keeps smaller sources untouched. */
  width: number
  /** Explicit quality (1–100). Omit for Cloudinary's perceptual `q_auto`. */
  quality?: number
  /**
   * Add `f_auto` so Cloudinary negotiates the best format the client accepts.
   * Turn off for link-preview scrapers, which must be handed the source format.
   */
  autoFormat?: boolean
}

/**
 * Inserts resize/format/quality transforms into a Cloudinary delivery URL,
 * e.g. `…/image/upload/f_auto,c_limit,w_480,q_auto/v123/shop/photo.jpg`.
 * Cloudinary then serves a right-sized variant from its CDN instead of the
 * full original, so the Next.js server never has to fetch and re-encode it.
 *
 * Returns `null` when `src` cannot safely be transformed: non-Cloudinary
 * hosts, relative paths, `fetch`/`raw`/`video` delivery types, and signed
 * URLs (the `s--…--` signature covers the transformation string, so adding
 * transforms would invalidate it). Callers fall back to the default image
 * optimizer for those.
 */
export function cloudinaryUrl(
  src: string,
  { width, quality, autoFormat = true }: CloudinaryUrlOptions
): string | null {
  let url: URL
  try {
    url = new URL(src)
  } catch {
    return null
  }

  if (!url.hostname.endsWith(".cloudinary.com")) return null

  // ["", "<cloud_name>", "image", "upload", ...rest]
  const segments = url.pathname.split("/")
  if (segments[2] !== "image" || segments[3] !== "upload") return null

  const firstRest = segments[4]
  if (!firstRest || firstRest.startsWith("s--")) return null

  const transforms = [
    ...(autoFormat ? ["f_auto"] : []),
    "c_limit",
    `w_${width}`,
    quality ? `q_${quality}` : "q_auto",
  ]
  segments.splice(4, 0, transforms.join(","))
  url.pathname = segments.join("/")

  return url.href
}

/**
 * `next/image` loader for product photos (see `components/product-image.tsx`,
 * which passes it as the `loader` prop). Cloudinary URLs are transformed by
 * Cloudinary and served straight from its CDN — the Next.js server never
 * downloads the full original to re-encode it per width. Anything else
 * (local placeholders, signed/`fetch`-type Cloudinary URLs, non-Cloudinary
 * hosts pasted into the dashboard) delegates to the built-in optimizer,
 * which stays enabled because this is a per-image loader, not a global
 * `loader: "custom"` config (that mode disables `/_next/image` entirely).
 */
export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps) {
  return (
    cloudinaryUrl(src, { width, quality }) ??
    `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality ?? 75}`
  )
}
