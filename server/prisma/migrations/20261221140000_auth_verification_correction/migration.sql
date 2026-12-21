UPDATE "users"
SET
    "status" = 'PENDING_VERIFICATION',
    "emailVerifiedAt" = NULL
WHERE
    "status" = 'ACTIVE'
    AND "emailVerifiedAt" = "createdAt";
