/**
 * Admin Dashboard - Secure Backend Server
 * Pure Node.js (no external dependencies required) implementing:
 *  - Custom JWT-style authentication (HMAC-SHA256 signed tokens)
 *  - Password hashing with scrypt + per-user salt
 *  - Role-Based Access Control (admin / manager / user)
 *  - Rate limiting on login attempts
 *  - Security headers, input validation, audit logging
 *  - Static file serving for the frontend
 *
 * Run:  node server.js
 * Open: http://localhost:3000
 */

const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const PORT = process.env.PORT || 3000;
// In production this MUST come from a secure environment variable / secret manager.
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_SECONDS = 60 * 60; // 1 hour
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const PUBLIC_DIR = path.join(__dirname, 'public');

// ---------------------------------------------------------------------------
// Password hashing helpers (scrypt)
// ---------------------------------------------------------------------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const check = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(check, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Token (JWT-style) helpers
// ---------------------------------------------------------------------------
function base64url(input) {
  return Buffer.from(JSON.stringify(input))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return JSON.parse(Buffer.from(str, 'base64').toString());
}

function sign(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + TOKEN_TTL_SECONDS };
  const data = `${base64url(header)}.${base64url(fullPayload)}`;
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${data}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signature] = parts;
  const data = `${headerB64}.${payloadB64}`;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  const payload = base64urlDecode(payloadB64);
  if (payload.exp < Math.floor(Date.now() / 1000)) return null; // expired
  return payload;
}

// ---------------------------------------------------------------------------
// In-memory "database" (swap for a real DB in production)
// ---------------------------------------------------------------------------
const ROLES = ['admin', 'manager', 'user'];

const users = [
  { id: 1, username: 'admin', name: 'Alex Admin', role: 'admin', department: 'Management', passwordHash: hashPassword('Admin@123') },
  { id: 2, username: 'jsmith', name: 'Jamie Smith', role: 'manager', department: 'Sales', passwordHash: hashPassword('Manager@123') },
  { id: 3, username: 'pgomez', name: 'Priya Gomez', role: 'manager', department: 'Engineering', passwordHash: hashPassword('Manager@123') },
  { id: 4, username: 'user1', name: 'Ravi Kumar', role: 'user', department: 'Sales', passwordHash: hashPassword('User@123') },
  { id: 5, username: 'user2', name: 'Emma Chen', role: 'user', department: 'Engineering', passwordHash: hashPassword('User@123') },
];
let nextUserId = 6;

const departments = ['Sales', 'Engineering', 'Marketing', 'Support'];

function generateMonthlySeries() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const data = {};
  departments.forEach((dept, di) => {
    data[dept] = months.map((m, i) => ({
      month: m,
      revenue: Math.round(20000 + Math.sin(i / 2 + di) * 6000 + i * 900 + di * 1500),
      visits: Math.round(1000 + Math.cos(i / 3 + di) * 300 + i * 40),
      signups: Math.round(50 + Math.sin(i / 4 + di) * 15 + i * 3),
    }));
  });
  return data;
}
const monthlySeries = generateMonthlySeries();

const activityLog = [
  { id: 1, actor: 'admin', action: 'Logged in', timestamp: Date.now() - 3600_000 },
  { id: 2, actor: 'jsmith', action: 'Viewed Sales dashboard', timestamp: Date.now() - 1800_000 },
  { id: 3, actor: 'admin', action: 'Updated user pgomez role to manager', timestamp: Date.now() - 900_000 },
];
function logActivity(actor, action) {
  activityLog.unshift({ id: activityLog.length + 1, actor, action, timestamp: Date.now() });
  if (activityLog.length > 100) activityLog.pop();
}

// ---------------------------------------------------------------------------
// Rate limiting (simple in-memory, per-IP+username)
// ---------------------------------------------------------------------------
const loginAttempts = new Map(); // key -> {count, first}
function isRateLimited(key) {
  const rec = loginAttempts.get(key);
  if (!rec) return false;
  if (Date.now() - rec.first > LOGIN_WINDOW_MS) {
    loginAttempts.delete(key);
    return false;
  }
  return rec.count >= MAX_LOGIN_ATTEMPTS;
}
function recordLoginFailure(key) {
  const rec = loginAttempts.get(key);
  if (!rec || Date.now() - rec.first > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, first: Date.now() });
  } else {
    rec.count += 1;
  }
}
function clearLoginFailures(key) {
  loginAttempts.delete(key);
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
function sendJSON(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) { // 1MB cap, avoid abuse
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      data += chunk;
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = users.find((u) => u.id === payload.sub);
  if (!user) return null;
  return user;
}

// Role-based access control middleware factory
function requireRole(...allowedRoles) {
  return (req, res, user) => {
    if (!user) {
      sendJSON(res, 401, { error: 'Unauthorized: valid token required' });
      return false;
    }
    if (!allowedRoles.includes(user.role)) {
      sendJSON(res, 403, { error: 'Forbidden: insufficient role privileges' });
      return false;
    }
    return true;
  };
}

function publicUser(u) {
  return { id: u.id, username: u.username, name: u.name, role: u.role, department: u.department };
}

// ---------------------------------------------------------------------------
// Role-scoped data helpers
// ---------------------------------------------------------------------------
function scopedDepartments(user) {
  if (user.role === 'admin') return departments;
  if (user.role === 'manager') return [user.department];
  return [user.department]; // regular users only see their own dept, aggregated
}

function buildSummary(user) {
  const depts = scopedDepartments(user);
  let totalRevenue = 0, totalVisits = 0, totalSignups = 0;
  depts.forEach((d) => {
    monthlySeries[d].forEach((m) => {
      totalRevenue += m.revenue;
      totalVisits += m.visits;
      totalSignups += m.signups;
    });
  });
  const summary = {
    scope: user.role === 'admin' ? 'organization-wide' : `department: ${user.department}`,
    totalRevenue,
    totalVisits,
    totalSignups,
    activeUsers: user.role === 'user'
      ? undefined
      : users.filter((u) => depts.includes(u.department) || user.role === 'admin').length,
  };
  return summary;
}

function buildRevenueChart(user) {
  const depts = scopedDepartments(user);
  const months = monthlySeries[depts[0]].map((m) => m.month);
  const series = depts.map((d) => ({
    department: d,
    revenue: monthlySeries[d].map((m) => m.revenue),
  }));
  return { months, series };
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
const routes = [];
function route(method, pattern, handler) {
  routes.push({ method, pattern, handler });
}

// --- Auth ---
route('POST', '/api/auth/login', async (req, res, params, user) => {
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return sendJSON(res, 400, { error: 'Invalid request body' });
  }
  const { username, password } = body || {};
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return sendJSON(res, 400, { error: 'username and password are required' });
  }

  const ip = req.socket.remoteAddress || 'unknown';
  const rateKey = `${ip}:${username}`;
  if (isRateLimited(rateKey)) {
    return sendJSON(res, 429, { error: 'Too many login attempts. Try again later.' });
  }

  const found = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!found || !verifyPassword(password, found.passwordHash)) {
    recordLoginFailure(rateKey);
    return sendJSON(res, 401, { error: 'Invalid username or password' });
  }
  clearLoginFailures(rateKey);
  const token = sign({ sub: found.id, role: found.role });
  logActivity(found.username, 'Logged in');
  sendJSON(res, 200, { token, user: publicUser(found), expiresIn: TOKEN_TTL_SECONDS });
});

route('GET', '/api/auth/me', async (req, res, params, user) => {
  if (!user) return sendJSON(res, 401, { error: 'Unauthorized' });
  sendJSON(res, 200, { user: publicUser(user) });
});

// --- Dashboard (role-scoped) ---
route('GET', '/api/dashboard/summary', async (req, res, params, user) => {
  if (!requireRole('admin', 'manager', 'user')(req, res, user)) return;
  sendJSON(res, 200, buildSummary(user));
});

route('GET', '/api/dashboard/revenue', async (req, res, params, user) => {
  if (!requireRole('admin', 'manager', 'user')(req, res, user)) return;
  sendJSON(res, 200, buildRevenueChart(user));
});

route('GET', '/api/dashboard/department-breakdown', async (req, res, params, user) => {
  if (!requireRole('admin', 'manager')(req, res, user)) return;
  const depts = scopedDepartments(user);
  const breakdown = depts.map((d) => {
    const totals = monthlySeries[d].reduce(
      (acc, m) => ({ revenue: acc.revenue + m.revenue, visits: acc.visits + m.visits }),
      { revenue: 0, visits: 0 }
    );
    return { department: d, ...totals, headcount: users.filter((u) => u.department === d).length };
  });
  sendJSON(res, 200, { breakdown });
});

route('GET', '/api/activity', async (req, res, params, user) => {
  if (!requireRole('admin')(req, res, user)) return;
  sendJSON(res, 200, { activity: activityLog.slice(0, 25) });
});

// --- User management (admin only for writes; manager gets read-only team view) ---
route('GET', '/api/users', async (req, res, params, user) => {
  if (!requireRole('admin')(req, res, user)) return;
  sendJSON(res, 200, { users: users.map(publicUser) });
});

route('GET', '/api/team', async (req, res, params, user) => {
  if (!requireRole('admin', 'manager')(req, res, user)) return;
  const depts = scopedDepartments(user);
  sendJSON(res, 200, { team: users.filter((u) => depts.includes(u.department)).map(publicUser) });
});

route('POST', '/api/users', async (req, res, params, user) => {
  if (!requireRole('admin')(req, res, user)) return;
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return sendJSON(res, 400, { error: 'Invalid request body' });
  }
  const { username, name, password, role, department } = body || {};
  if (!username || !name || !password || !role || !department) {
    return sendJSON(res, 400, { error: 'username, name, password, role, department are required' });
  }
  if (!ROLES.includes(role)) return sendJSON(res, 400, { error: `role must be one of ${ROLES.join(', ')}` });
  if (!departments.includes(department)) return sendJSON(res, 400, { error: `department must be one of ${departments.join(', ')}` });
  if (users.some((u) => u.username.toLowerCase() === String(username).toLowerCase())) {
    return sendJSON(res, 409, { error: 'username already exists' });
  }
  if (String(password).length < 8) {
    return sendJSON(res, 400, { error: 'password must be at least 8 characters' });
  }
  const newUser = { id: nextUserId++, username, name, role, department, passwordHash: hashPassword(password) };
  users.push(newUser);
  logActivity(user.username, `Created user ${username} (${role})`);
  sendJSON(res, 201, { user: publicUser(newUser) });
});

route('PUT', '/api/users/:id', async (req, res, params, user) => {
  if (!requireRole('admin')(req, res, user)) return;
  const id = parseInt(params.id, 10);
  const target = users.find((u) => u.id === id);
  if (!target) return sendJSON(res, 404, { error: 'User not found' });
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return sendJSON(res, 400, { error: 'Invalid request body' });
  }
  const { name, role, department } = body || {};
  if (role && !ROLES.includes(role)) return sendJSON(res, 400, { error: `role must be one of ${ROLES.join(', ')}` });
  if (department && !departments.includes(department)) return sendJSON(res, 400, { error: `department must be one of ${departments.join(', ')}` });
  if (name) target.name = name;
  if (role) target.role = role;
  if (department) target.department = department;
  logActivity(user.username, `Updated user ${target.username}`);
  sendJSON(res, 200, { user: publicUser(target) });
});

route('DELETE', '/api/users/:id', async (req, res, params, user) => {
  if (!requireRole('admin')(req, res, user)) return;
  const id = parseInt(params.id, 10);
  if (id === user.id) return sendJSON(res, 400, { error: 'You cannot delete your own account' });
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return sendJSON(res, 404, { error: 'User not found' });
  const [removed] = users.splice(idx, 1);
  logActivity(user.username, `Deleted user ${removed.username}`);
  sendJSON(res, 200, { success: true });
});

// ---------------------------------------------------------------------------
// Static file serving
// ---------------------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(PUBLIC_DIR, path.normalize(filePath).replace(/^(\.\.[\/\\])+/, ''));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  });
}

// ---------------------------------------------------------------------------
// Route matching
// ---------------------------------------------------------------------------
function matchRoute(method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const patternParts = r.pattern.split('/').filter(Boolean);
    const pathParts = pathname.split('/').filter(Boolean);
    if (patternParts.length !== pathParts.length) continue;
    const params = {};
    let matched = true;
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (patternParts[i] !== pathParts[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { handler: r.handler, params };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // Basic CORS (same-origin app, but useful if frontend is served separately during dev)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  if (pathname.startsWith('/api/')) {
    const match = matchRoute(req.method, pathname);
    if (!match) return sendJSON(res, 404, { error: 'Route not found' });
    const user = getAuthUser(req);
    try {
      await match.handler(req, res, match.params, user);
    } catch (e) {
      console.error(e);
      sendJSON(res, 500, { error: 'Internal server error' });
    }
    return;
  }

  serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`\n  Admin Dashboard running → http://localhost:${PORT}\n`);
  console.log('  Demo accounts:');
  console.log('    admin   / Admin@123    (role: admin)');
  console.log('    jsmith  / Manager@123  (role: manager, Sales)');
  console.log('    pgomez  / Manager@123  (role: manager, Engineering)');
  console.log('    user1   / User@123     (role: user, Sales)');
  console.log('    user2   / User@123     (role: user, Engineering)\n');
});
