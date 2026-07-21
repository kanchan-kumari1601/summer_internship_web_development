const jwt = require('jsonwebtoken');
const crypto = require('crypto');

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

// Refresh tokens are opaque random strings stored server-side (safer than
// trusting a second self-contained JWT that can't easily be revoked).
function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

function refreshExpiryDate() {
  const days = parseInt(process.env.JWT_REFRESH_EXPIRES_IN) || 7;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  refreshExpiryDate,
};
