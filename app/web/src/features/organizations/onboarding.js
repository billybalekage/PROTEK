const skippedKey = (userId) => `protek_org_skipped_${userId}`

export const skipOrganizationOnboarding = (userId) =>
  sessionStorage.setItem(skippedKey(userId), "1")

export const needsOrganization = (user, workspaces = []) =>
  user?.accountType === "ENTERPRISE" &&
  !workspaces.some((workspace) => workspace.type === "ORGANIZATION") &&
  sessionStorage.getItem(skippedKey(user.id)) !== "1"
