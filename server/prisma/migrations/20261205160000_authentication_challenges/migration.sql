DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type WHERE typname = 'OtpPurpose'
    ) THEN
        CREATE TYPE "OtpPurpose" AS ENUM (
            'EMAIL_VERIFICATION',
            'LOGIN_2FA',
            'PASSWORD_RESET',
            'EMAIL_CHANGE',
            'TWO_FACTOR_ENROLLMENT',
            'TWO_FACTOR_DISABLE'
        );
    ELSE
        ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'TWO_FACTOR_ENROLLMENT';
        ALTER TYPE "OtpPurpose" ADD VALUE IF NOT EXISTS 'TWO_FACTOR_DISABLE';
    END IF;
END
$$;

CREATE TYPE "AuthChallengePurpose" AS ENUM (
    'LOGIN_2FA',
    'PASSKEY_REGISTRATION',
    'PASSKEY_AUTHENTICATION'
);

CREATE TABLE "auth_challenges" (
    "id" TEXT NOT NULL,
    "purpose" "AuthChallengePurpose" NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "challenge" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_challenges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "auth_challenges_userId_purpose_expiresAt_idx"
    ON "auth_challenges"("userId", "purpose", "expiresAt");
CREATE INDEX "auth_challenges_expiresAt_idx"
    ON "auth_challenges"("expiresAt");

ALTER TABLE "auth_challenges"
    ADD CONSTRAINT "auth_challenges_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
