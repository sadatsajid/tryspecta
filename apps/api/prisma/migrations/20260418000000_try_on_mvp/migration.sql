-- CreateEnum
CREATE TYPE "AssetQaStatus" AS ENUM ('draft', 'approved', 'disabled');

-- CreateEnum
CREATE TYPE "TryOnStatus" AS ENUM ('pending', 'processing', 'done', 'failed', 'rejected');

-- AlterTable
ALTER TABLE "User"
ADD COLUMN "tryOnCreditsRemaining" INTEGER NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "ProductAsset" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "overlayUrl" TEXT NOT NULL,
    "qaStatus" "AssetQaStatus" NOT NULL DEFAULT 'draft',
    "notes" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TryOnJob" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "status" "TryOnStatus" NOT NULL DEFAULT 'pending',
    "failureReason" TEXT,
    "sourceObjectKey" TEXT NOT NULL,
    "resultObjectKey" TEXT,
    "providerName" TEXT NOT NULL,
    "providerJobId" TEXT,
    "providerLatencyMs" INTEGER,
    "consentVersion" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TryOnJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedTryOn" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "resultObjectKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedTryOn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductAsset_productId_key" ON "ProductAsset"("productId");

-- CreateIndex
CREATE INDEX "TryOnJob_userId_createdAt_idx" ON "TryOnJob"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "TryOnJob_status_startedAt_idx" ON "TryOnJob"("status", "startedAt");

-- CreateIndex
CREATE INDEX "SavedTryOn_userId_createdAt_idx" ON "SavedTryOn"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "one_active_try_on_per_user"
  ON "TryOnJob"("userId")
  WHERE "status" IN ('pending', 'processing');

-- AddForeignKey
ALTER TABLE "ProductAsset" ADD CONSTRAINT "ProductAsset_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnJob" ADD CONSTRAINT "TryOnJob_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedTryOn" ADD CONSTRAINT "SavedTryOn_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedTryOn" ADD CONSTRAINT "SavedTryOn_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
