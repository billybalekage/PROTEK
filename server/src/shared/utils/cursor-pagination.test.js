"use strict";

const {
  parseCursorPagination,
  splitCursorPage,
} = require("./cursor-pagination");

test("defaults and caps page sizes while validating cursors", () => {
  expect(parseCursorPagination({})).toEqual({ limit: 20, cursor: undefined });
  expect(parseCursorPagination({ limit: "500" })).toEqual({
    limit: 100,
    cursor: undefined,
  });
  expect(parseCursorPagination({ limit: "-2" })).toEqual({
    limit: 1,
    cursor: undefined,
  });
  expect(() =>
    parseCursorPagination({ cursor: "not-a-uuid" }),
  ).toThrow("Le curseur de pagination est invalide.");
});

test("returns a next cursor only when an extra row proves another page exists", () => {
  const rows = [{ id: "first" }, { id: "last" }, { id: "extra" }];

  expect(splitCursorPage(rows, 2)).toEqual({
    items: [{ id: "first" }, { id: "last" }],
    nextCursor: "last",
  });
  expect(splitCursorPage(rows.slice(0, 2), 2)).toEqual({
    items: [{ id: "first" }, { id: "last" }],
    nextCursor: null,
  });
});
