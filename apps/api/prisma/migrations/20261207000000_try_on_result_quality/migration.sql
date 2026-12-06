-- AlterTable
ALTER TABLE "TryOnResult"
ADD COLUMN "qualityVerdict" TEXT,
ADD COLUMN "qualityRating" INTEGER,
ADD COLUMN "qualityIssues" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "qualityCheckVersion" TEXT;
