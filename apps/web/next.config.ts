import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  images: {
    // Product photos are resized by Cloudinary itself via the per-image
    // loader in `components/product-image.tsx` (a global `loader: "custom"`
    // would disable this built-in optimizer for every other image). The
    // patterns below still govern everything the optimizer handles: local
    // campaign assets and fallbacks for non-Cloudinary product URLs.
    //
    // Admins paste product image URLs straight into the dashboard, so any
    // HTTPS host is allowed instead of a fixed allowlist. Add
    // `{ protocol: "http", hostname: "**" }` if plain-HTTP sources are needed.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    // Next.js 16 requires an explicit allowlist; hero images opt into 90.
    qualities: [75, 90],
  },
}

// Wires `i18n/request.ts` into the build, which is where next-intl resolves
// the active locale and its message catalogue.
const withNextIntl = createNextIntlPlugin("./i18n/request.ts")

export default withNextIntl(nextConfig)
