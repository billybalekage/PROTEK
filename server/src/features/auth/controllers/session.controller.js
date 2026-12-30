"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const {
  parseCursorPagination,
  splitCursorPage,
} = require("../../../shared/utils/cursor-pagination");
const accountService = require("../services/account.service");
const transport = require("./transport");

const list = asyncHandler(async (req, res) => {
  const pagination = parseCursorPagination(req.query);
  const sessions = await accountService.listSessions(
    req.auth.userId,
    req.auth.sessionId,
    pagination,
  );
  const page = splitCursorPage(sessions, pagination.limit);
  if (page.nextCursor) res.set("X-Next-Cursor", page.nextCursor);
  res.json({ data: { sessions: page.items } });
});

const revoke = asyncHandler(async (req, res) => {
  const { revokedCurrent } = await accountService.revokeSession(
    {
      userId: req.auth.userId,
      sessionId: req.validated.params.sessionId,
      currentSessionId: req.auth.sessionId,
    },
    transport.requestContext(req),
  );
  if (revokedCurrent && transport.usesCookie(req)) {
    transport.clearRefreshCookie(res);
  }
  res.status(204).end();
});

const revokeOthers = asyncHandler(async (req, res) => {
  const data = await accountService.revokeOtherSessions(
    { userId: req.auth.userId, currentSessionId: req.auth.sessionId },
    transport.requestContext(req),
  );
  res.json({
    data,
    message: "Les autres sessions ont été révoquées.",
  });
});

module.exports = { list, revoke, revokeOthers };
