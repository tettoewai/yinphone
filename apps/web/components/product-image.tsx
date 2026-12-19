"use client"

import Image from "next/image"
import type { ComponentProps } from "react"

import { cloudinaryLoader } from "@/lib/cloudinary"

type ProductImageProps = Omit<ComponentProps<typeof Image>, "loader">

/**
 * Product-photo `Image` with Cloudinary delivery transforms. Admins upload
 * originals to Cloudinary, so resizing/formatting there (via the `loader`
 * prop) keeps full-size bytes off the Next.js server and its optimizer cache;
 * non-Cloudinary sources fall back to the built-in optimizer. A client
 * wrapper so server components can use the loader-prop form too.
 */
export default function ProductImage(props: ProductImageProps) {
  return <Image {...props} loader={cloudinaryLoader} />
}
