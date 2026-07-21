// Authentication utilities built entirely on Node's built-in `crypto` module —
// no bcrypt/jsonwebtoken dependency required.
//
// Password hashing: scrypt (memory-hard, built into Node, well-suited to
// password storage) with a random per-user salt.
//
// Tokens: a minimal JWT-compatible implementation (HS256) — three
// base64url segments (header.payload.signature), HMAC-SHA256 signed.
// It's interoperable with anything that reads standard JWTs.

const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-this-in-production';
const TOKEN_TTL_SECONDS = Number(process.env.TOKEN_TTL_SECONDS) || 60 * 60 * 24; // 24h

// --- Password hashing --------------------------------------------------

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, hash, salt) {
  const candidateHash = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// --- Token (JWT-compatible, HS256) --------------------------------------

function base64urlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64urlDecode(input) {
  input = input.replace(/-/g, '+').replace(/_/g, '/');
  while (input.length % 4) input += '=';
  return Buffer.from(input, 'base64').toString('utf8');
}

function signToken(payload, expiresInSeconds = TOKEN_TTL_SECONDS) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSeconds };

  const headerEnc = base64urlEncode(JSON.stringify(header));
  const payloadEnc = base64urlEncode(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${headerEnc}.${payloadEnc}`)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `${headerEnc}.${payloadEnc}.${signature}`;
}

function verifyToken(token) {
  if (typeof token !== 'string' || token.split('.').length !== 3) {
    throw new Error('Malformed token');
  }
  const [headerEnc, payloadEnc, signature] = token.split('.');

  const expectedSignature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${headerEnc}.${payloadEnc}`)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid token signature');
  }

  const payload = JSON.parse(base64urlDecode(payloadEnc));
  if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
    throw new Error('Token expired');
  }
  return payload;
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
