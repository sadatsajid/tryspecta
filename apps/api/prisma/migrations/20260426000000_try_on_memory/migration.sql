-- AlterTable
ALTER TABLE "TryOnJob"
ADD COLUMN "sourceImageId" TEXT,
ALTER COLUMN "sourceObjectKey" DROP NOT NULL;

-- CreateTable
CREATE TABLE "TryOnSourceImage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "thumbnailObjectKey" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "consentVersion" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TryOnSourceImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TryOnResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sourceImageId" TEXT,
    "resultObjectKey" TEXT NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "assetVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TryOnResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TryOnSourceImage_objectKey_key" ON "TryOnSourceImage"("objectKey");

-- CreateIndex
CREATE UNIQUE INDEX "TryOnSourceImage_thumbnailObjectKey_key" ON "TryOnSourceImage"("thumbnailObjectKey");

-- CreateIndex
CREATE UNIQUE INDEX "TryOnSourceImage_userId_contentHash_key" ON "TryOnSourceImage"("userId", "contentHash");

-- CreateIndex
CREATE INDEX "TryOnSourceImage_userId_isDefault_createdAt_idx" ON "TryOnSourceImage"("userId", "isDefault", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TryOnResult_resultObjectKey_key" ON "TryOnResult"("resultObjectKey");

-- CreateIndex
CREATE UNIQUE INDEX "TryOnResult_userId_cacheKey_key" ON "TryOnResult"("userId", "cacheKey");

-- CreateIndex
CREATE INDEX "TryOnResult_userId_createdAt_idx" ON "TryOnResult"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "TryOnResult_productId_createdAt_idx" ON "TryOnResult"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "TryOnJob_sourceImageId_idx" ON "TryOnJob"("sourceImageId");

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_sourceImageId_fkey" FOREIGN KEY ("sourceImageId") REFERENCES "TryOnSourceImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnSourceImage" ADD CONSTRAINT "TryOnSourceImage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnResult" ADD CONSTRAINT "TryOnResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnResult" ADD CONSTRAINT "TryOnResult_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnResult" ADD CONSTRAINT "TryOnResult_sourceImageId_fkey" FOREIGN KEY ("sourceImageId") REFERENCES "TryOnSourceImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
