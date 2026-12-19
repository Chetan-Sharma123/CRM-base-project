const { createHttpError } = require('../utils/helpers');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getOriginFromReferer(referer) {
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/**
 * Protect cookie-authenticated state-changing requests against cross-site form/request forgery.
 */
function createCsrfGuard(allowedOrigins) {
  const allowedSet = new Set(allowedOrigins);

  return function csrfGuard(req, res, next) {
    if (SAFE_METHODS.has(req.method)) return next();

    const hasCookieAuth = Boolean(req.cookies?.auth_token);
    const hasBearerAuth = (req.headers.authorization || '').startsWith('Bearer ');
    if (!hasCookieAuth || hasBearerAuth) return next();

    const origin = req.headers.origin;
    if (origin) {
      if (!allowedSet.has(origin)) {
        return next(createHttpError(403, 'Cross-site request blocked by CSRF protection'));
      }
      return next();
    }

    const referer = req.headers.referer;
    if (referer) {
      const refererOrigin = getOriginFromReferer(referer);
      if (!refererOrigin || !allowedSet.has(refererOrigin)) {
        return next(createHttpError(403, 'Cross-site request blocked by CSRF protection'));
      }
      return next();
    }

    if (req.headers['sec-fetch-site'] === 'cross-site') {
      return next(createHttpError(403, 'Cross-site request blocked by CSRF protection'));
    }

    return next();
  };
}

module.exports = { createCsrfGuard };
