"use strict";

const mails = require("../mails/organization.mails");

test("renders an organization invitation in HTML and text", () => {
  const message = mails.invitation({
    organizationName: "Kivu Énergie",
    invitationId: "invitation-1",
    token: "opaque-token",
  });

  expect(message.subject).toContain("Kivu Énergie");
  expect(message.html).toContain("Kivu Énergie");
  expect(message.html).toContain("invitationId=invitation-1");
  expect(message.text).toContain("opaque-token");
});

test("escapes organization names in HTML", () => {
  const message = mails.invitation({
    organizationName: "<script>alert(1)</script>",
    invitationId: "invitation-1",
    token: "opaque-token",
  });

  expect(message.html).not.toContain("<script>");
  expect(message.html).toContain("&lt;script&gt;");
});
