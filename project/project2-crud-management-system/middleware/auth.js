const { verifyToken } = require('../utils/auth');
const UserModel = require('../models/userModel');

// Requires a valid Bearer token; attaches req.user
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, error: 'Missing or malformed Authorization header' });
  }

  try {
    const payload = verifyToken(token);
    const user = UserModel.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User no longer exists' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

// Requires the authenticated user to have the admin role
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access required' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
