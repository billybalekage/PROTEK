-- AlterTable
ALTER TABLE "workspace_subscriptions" ADD COLUMN     "planSelectedAt" TIMESTAMP(3),
ADD COLUMN     "requestedPlanCode" TEXT;
