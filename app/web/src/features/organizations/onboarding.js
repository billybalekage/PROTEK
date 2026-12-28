const skippedKey = (userId) => `protek_org_skipped_${userId}`

export const skipOrganizationOnboarding = (userId) =>
  sessionStorage.setItem(skippedKey(userId), "1")

export const needsOrganization = (user) =>
  user?.accountType === "ENTERPRISE" &&
  user.hasOrganization === false &&
  sessionStorage.getItem(skippedKey(user.id)) !== "1"
