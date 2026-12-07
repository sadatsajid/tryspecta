-- AlterTable
ALTER TABLE "TryOnJob" ADD COLUMN "attemptCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "runAfter" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "TryOnJob_status_runAfter_idx" ON "TryOnJob"("status", "runAfter");
