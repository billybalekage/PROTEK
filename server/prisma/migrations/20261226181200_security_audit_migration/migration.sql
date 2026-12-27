-- Audit logs must remain when the actor account is deleted.
ALTER TABLE "audit_logs"
  ALTER COLUMN "userId" DROP NOT NULL;

ALTER TABLE "audit_logs"
  DROP CONSTRAINT IF EXISTS "audit_logs_userId_fkey";

ALTER TABLE "audit_logs"
  ADD CONSTRAINT "audit_logs_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "audit_logs_userId_createdAt_idx"
  ON "audit_logs"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "audit_logs_projectId_createdAt_idx"
  ON "audit_logs"("projectId", "createdAt");

CREATE INDEX IF NOT EXISTS "component_catalogs_organizationId_idx"
  ON "component_catalogs"("organizationId");

CREATE INDEX IF NOT EXISTS "installations_projectId_idx"
  ON "installations"("projectId");

CREATE INDEX IF NOT EXISTS "projects_userId_idx"
  ON "projects"("userId");

CREATE INDEX IF NOT EXISTS "projects_organizationId_idx"
  ON "projects"("organizationId");

CREATE INDEX IF NOT EXISTS "user_organizations_organizationId_idx"
  ON "user_organizations"("organizationId");

-- Convert project types only when every existing value is valid.
CREATE TYPE "ProjectType" AS ENUM ('RESIDENTIAL', 'INDUSTRIAL', 'SOLAR');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "projects"
    WHERE "type" NOT IN ('RESIDENTIAL', 'INDUSTRIAL', 'SOLAR')
  ) THEN
    RAISE EXCEPTION 'projects.type contient une valeur incompatible';
  END IF;
END $$;

ALTER TABLE "projects"
  ALTER COLUMN "type" TYPE "ProjectType"
  USING "type"::"ProjectType";

-- Preserve existing rows while renaming the obsolete enum value.
ALTER TYPE "ProjectStatus" RENAME VALUE 'COMPLITE' TO 'COMPLETED';

-- Separate organization deletion OTPs from 2FA disable OTPs.
ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'ORG_DELETION';

ALTER TABLE "kyc_documents"
  RENAME COLUMN "encryptedFile" TO "encrypted_file";
