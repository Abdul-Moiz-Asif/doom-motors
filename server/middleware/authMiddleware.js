const jwt = require('jsonwebtoken');
const User = require('../models/User');

function getBearerToken(req) {
  const authorization = req.headers.authorization;
  if (!authorization) return null;

  const [scheme, token, ...extra] = authorization.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) return null;
  return token;
}

async function loadUserFromToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');

  const decoded = jwt.verify(token, secret);
  if (!decoded || typeof decoded !== 'object' || !decoded.id) return null;
  return User.findById(decoded.id).select('-password');
}

async function protect(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, token required' });
  }

  try {
    req.user = await loadUserFromToken(token);
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized, invalid token' });
    }
    return next(error);
  }

  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized, user not found' });
  }

  return next();
}

async function optionalAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) return next();

  try {
    req.user = (await loadUserFromToken(token)) || undefined;
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next();
    }
    return next(error);
  }

  return next();
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  return next();
}

module.exports = { protect, optionalAuth, adminOnly };
