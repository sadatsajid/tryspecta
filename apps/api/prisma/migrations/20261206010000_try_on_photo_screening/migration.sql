-- AlterTable
ALTER TABLE "TryOnSourceImage"
ADD COLUMN "checkVersion" TEXT,
ADD COLUMN "checkedAt" TIMESTAMP(3),
ADD COLUMN "checkWarnings" TEXT[] DEFAULT ARRAY[]::TEXT[];
