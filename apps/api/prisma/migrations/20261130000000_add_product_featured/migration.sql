-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "featuredRank" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Product_isFeatured_idx" ON "Product"("isFeatured");

-- Backfill the selection that used to be hard-coded in the storefront
-- (`apps/web` FEATURED_SLUGS), so existing databases keep their homepage grid.
-- A slug that is not present simply matches no rows.
UPDATE "Product" SET "isFeatured" = true, "featuredRank" = 1, "updatedAt" = now() WHERE "slug" = 'classic-cotton-yin-phone';
UPDATE "Product" SET "isFeatured" = true, "featuredRank" = 2, "updatedAt" = now() WHERE "slug" = 'silk-blend-longyi-gold';
UPDATE "Product" SET "isFeatured" = true, "featuredRank" = 3, "updatedAt" = now() WHERE "slug" = 'floral-midi-dress';
UPDATE "Product" SET "isFeatured" = true, "featuredRank" = 4, "updatedAt" = now() WHERE "slug" = 'linen-wrap-dress';
