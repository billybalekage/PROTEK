CREATE TYPE "BillingWebhookEventStatus" AS ENUM ('PROCESSING', 'PROCESSED');

CREATE TABLE "billing_webhook_events" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "status" "BillingWebhookEventStatus" NOT NULL DEFAULT 'PROCESSING',
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "billing_webhook_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "billing_webhook_events_provider_eventId_key"
ON "billing_webhook_events"("provider", "eventId");

CREATE INDEX "billing_webhook_events_provider_status_receivedAt_idx"
ON "billing_webhook_events"("provider", "status", "receivedAt");
