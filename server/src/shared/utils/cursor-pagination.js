"use strict";

const { BadRequestError } = require("../errors/http.errors");

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const parseCursorPagination = (query = {}) => {
  const requestedLimit = Number(query.limit);
  const normalizedLimit =
    Number.isFinite(requestedLimit) && requestedLimit !== 0
      ? Math.floor(requestedLimit)
      : DEFAULT_PAGE_SIZE;
  const limit = Math.min(
    Math.max(normalizedLimit, 1),
    MAX_PAGE_SIZE,
  );
  const cursor = query.cursor;
  if (
    cursor !== undefined &&
    (typeof cursor !== "string" || !UUID_PATTERN.test(cursor))
  ) {
    throw new BadRequestError("Le curseur de pagination est invalide.");
  }
  return { limit, cursor };
};

const splitCursorPage = (rows, limit) => {
  const items = rows.slice(0, limit);
  return {
    items,
    nextCursor:
      rows.length > limit ? items[items.length - 1]?.id ?? null : null,
  };
};

module.exports = {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  parseCursorPagination,
  splitCursorPage,
};
