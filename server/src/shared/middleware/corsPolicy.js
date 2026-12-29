"use strict";

const isLoopbackDevelopmentOrigin = (origin) => {
  try {
    const url = new globalThis.URL(origin);
    return (
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]", "::1"].includes(url.hostname)
    );
  } catch {
    return false;
  }
};

const isAllowedOrigin = (origin, { allowedOrigins, isDevelopment }) =>
  !origin ||
  allowedOrigins.includes(origin) ||
  (isDevelopment && isLoopbackDevelopmentOrigin(origin));

module.exports = { isAllowedOrigin };
