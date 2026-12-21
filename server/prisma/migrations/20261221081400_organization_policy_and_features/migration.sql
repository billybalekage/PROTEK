DO $$ BEGIN
    CREATE TYPE "OrganizationStatus" AS ENUM (
        'PENDING', 'ACTIVE', 'SUSPENDED', 'DELETION_PENDING', 'DELETED'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "KycStatus" AS ENUM (
        'NOT_SUBMITTED', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'EXPIRED'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "KycDocumentType" AS ENUM (
        'COMMERCIAL_REGISTER', 'TAX_NUMBER', 'OWNER_ID', 'ADDRESS_PROOF'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "InvitationStatus" AS ENUM (
        'PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "ValidationStatus" AS ENUM (
        'DRAFT', 'PENDING_REVIEW', 'VALIDATED'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "SubscriptionStatus" AS ENUM (
        'TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "AppealStatus" AS ENUM ('PENDING', 'ANSWERED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "organizations"
    ADD COLUMN IF NOT EXISTS "status" "OrganizationStatus" NOT NULL DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS "kycLevel" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "suspensionReason" TEXT,
    ADD COLUMN IF NOT EXISTS "suspendedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "deletionRequestedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "deletionScheduledAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "reportHeader" JSONB,
    ADD COLUMN IF NOT EXISTS "doubleControl" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "user_organizations"
    ADD COLUMN IF NOT EXISTS "blockedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "blockedReason" TEXT,
    ADD COLUMN IF NOT EXISTS "blockedById" TEXT;

CREATE TABLE IF NOT EXISTS "invitations" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "OrgRole" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "invitedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "invitations_tokenHash_key"
    ON "invitations"("tokenHash");
CREATE INDEX IF NOT EXISTS "invitations_organizationId_email_idx"
    ON "invitations"("organizationId", "email");

ALTER TABLE "invitations"
    ADD COLUMN IF NOT EXISTS "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING';

ALTER TABLE "invitations"
    ADD CONSTRAINT "invitations_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "invitations"
    ADD CONSTRAINT "invitations_invitedById_fkey"
    FOREIGN KEY ("invitedById") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "projects"
    ADD COLUMN IF NOT EXISTS "validationStatus" "ValidationStatus" NOT NULL DEFAULT 'DRAFT',
    ADD COLUMN IF NOT EXISTS "validatedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "validatedById" TEXT;

CREATE TABLE IF NOT EXISTS "kyc_documents" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "type" "KycDocumentType" NOT NULL,
    "encryptedFile" TEXT NOT NULL,
    "status" "KycStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "rejectionReason" TEXT,
    "reviewerId" TEXT,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "kyc_documents_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "kyc_documents_organizationId_status_idx"
    ON "kyc_documents"("organizationId", "status");

CREATE TABLE IF NOT EXISTS "organization_network_profiles" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "voltageRanges" JSONB NOT NULL,
    "cutoffs" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "organization_network_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "organization_appeals" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "AppealStatus" NOT NULL DEFAULT 'PENDING',
    "response" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "organization_appeals_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "organization_appeals_organizationId_status_idx"
    ON "organization_appeals"("organizationId", "status");

CREATE INDEX IF NOT EXISTS "organization_network_profiles_organizationId_idx"
    ON "organization_network_profiles"("organizationId");

CREATE TABLE IF NOT EXISTS "organization_subscriptions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIAL',
    "seatCount" INTEGER NOT NULL DEFAULT 1,
    "trialEndsAt" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "organization_subscriptions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "organization_subscriptions_organizationId_key"
    ON "organization_subscriptions"("organizationId");

CREATE TABLE IF NOT EXISTS "invoices" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'CDF',
    "dueAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "remindedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "invoices_organizationId_dueAt_idx"
    ON "invoices"("organizationId", "dueAt");

CREATE TABLE IF NOT EXISTS "project_validation_events" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "status" "ValidationStatus" NOT NULL,
    "actorId" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "project_validation_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "project_validation_events_projectId_createdAt_idx"
    ON "project_validation_events"("projectId", "createdAt");

ALTER TABLE "kyc_documents"
    ADD CONSTRAINT "kyc_documents_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "organization_network_profiles"
    ADD CONSTRAINT "organization_network_profiles_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "organization_appeals"
    ADD CONSTRAINT "organization_appeals_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "organization_subscriptions"
    ADD CONSTRAINT "organization_subscriptions_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "invoices"
    ADD CONSTRAINT "invoices_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "project_validation_events"
    ADD CONSTRAINT "project_validation_events_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "projects"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "audit_logs"
    ADD COLUMN IF NOT EXISTS "organizationId" TEXT;

CREATE INDEX IF NOT EXISTS "audit_logs_organizationId_createdAt_idx"
    ON "audit_logs"("organizationId", "createdAt");

ALTER TABLE "audit_logs"
    ADD CONSTRAINT "audit_logs_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "organizations"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
