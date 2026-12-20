const jwt = require('jsonwebtoken');
const authTable = require('../models/auth');

/**
 * Extract JWT from httpOnly cookie first, falling back to Authorization Bearer header.
 */
function extractToken(req) {
  if (req.cookies?.auth_token) {
    return req.cookies.auth_token;
  }
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  return null;
}

/**
 * Verify JWT token and attach authenticated active user to req.user.
 */
async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const decoded = jwt.verify(token, secret);
    const user = await authTable.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.',
      });
    }

    const tokenVersion = decoded.tv ?? 0;
    if ((user.tokenVersion || 0) !== tokenVersion) {
      return res.status(401).json({
        success: false,
        message: 'Session has been invalidated. Please log in again.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message:
          user.status === 'pending'
            ? 'Please verify your email address before accessing this resource.'
            : 'Your account has been suspended by an administrator.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please log in again.',
      });
    }
    next(error);
  }
}

/**
 * Restrict route access to users with the 'admin' role.
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
  }
  next();
}

module.exports = { protect, requireAdmin };
