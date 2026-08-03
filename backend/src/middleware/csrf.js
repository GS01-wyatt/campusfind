/**
 * Double-submit-cookie CSRF protection.
 *
 * Only needed on endpoints that act purely on an httpOnly cookie (refresh token),
 * since those are the ones a malicious third-party site could trigger with a
 * simple cross-site request. Every other mutating route in this API requires an
 * `Authorization: Bearer <token>` header, which a cross-site form/script cannot
 * attach — so it is already immune to CSRF and does not need this middleware.
 *
 * Flow: on login/register/refresh we set a non-httpOnly `csrfToken` cookie.
 * The frontend reads it and echoes it back as `X-CSRF-Token`. A cross-site
 * attacker can force the browser to send the cookie, but cannot read it to
 * forge the matching header (same-origin policy), so the two values will
 * only match for genuine same-origin requests.
 */
export const csrfProtection = (req, res, next) => {
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers["x-csrf-token"];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    res.status(403);
    throw new Error("Invalid or missing CSRF token.");
  }
  next();
};
