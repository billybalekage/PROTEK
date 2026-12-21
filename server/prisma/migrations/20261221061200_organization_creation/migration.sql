DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type WHERE typname = 'OrgRole'
    ) THEN
        CREATE TYPE "OrgRole" AS ENUM (
            'OWNER',
            'ORG_ADMIN',
            'ING_ELECTRICIAN',
            'TECHNICIAN',
            'READER'
        );
    ELSE
        ALTER TYPE "OrgRole" ADD VALUE IF NOT EXISTS 'OWNER';
        ALTER TYPE "OrgRole" ADD VALUE IF NOT EXISTS 'ORG_ADMIN';
        ALTER TYPE "OrgRole" ADD VALUE IF NOT EXISTS 'ING_ELECTRICIAN';
        ALTER TYPE "OrgRole" ADD VALUE IF NOT EXISTS 'TECHNICIAN';
        ALTER TYPE "OrgRole" ADD VALUE IF NOT EXISTS 'READER';
    END IF;
END
$$;

ALTER TABLE "user_organizations"
    ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "user_organizations"
    ALTER COLUMN "role" TYPE "OrgRole"
    USING (
        CASE "role"::text
            WHEN 'OWNER' THEN 'OWNER'::"OrgRole"
            WHEN 'ADMIN' THEN 'ORG_ADMIN'::"OrgRole"
            WHEN 'ENGINEER' THEN 'ING_ELECTRICIAN'::"OrgRole"
            WHEN 'TECHNICIAN' THEN 'TECHNICIAN'::"OrgRole"
            ELSE 'READER'::"OrgRole"
        END
    );

ALTER TABLE "user_organizations"
    ALTER COLUMN "role" SET DEFAULT 'TECHNICIAN'::"OrgRole";

DROP TYPE IF EXISTS "UserRole";

CREATE TYPE "OrganizationSector" AS ENUM (
    'ELECTRICAL_INSTALLATION',
    'ENGINEERING_OFFICE',
    'OTHER'
);

CREATE TYPE "OrganizationTeamSize" AS ENUM (
    'ONE_TO_TWO',
    'THREE_TO_FIVE',
    'SIX_TO_TWENTY',
    'MORE_THAN_TWENTY'
);

ALTER TABLE "organizations"
    ADD COLUMN IF NOT EXISTS "country" TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS "city" TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS "sector" "OrganizationSector" NOT NULL DEFAULT 'OTHER',
    ADD COLUMN IF NOT EXISTS "teamSize" "OrganizationTeamSize" NOT NULL DEFAULT 'MORE_THAN_TWENTY',
    ADD COLUMN IF NOT EXISTS "rccm" TEXT,
    ADD COLUMN IF NOT EXISTS "address" TEXT,
    ADD COLUMN IF NOT EXISTS "phone" TEXT,
    ADD COLUMN IF NOT EXISTS "professionalEmail" TEXT;

ALTER TABLE "organizations"
    ALTER COLUMN "country" DROP DEFAULT,
    ALTER COLUMN "city" DROP DEFAULT,
    ALTER COLUMN "sector" DROP DEFAULT,
    ALTER COLUMN "teamSize" DROP DEFAULT;
