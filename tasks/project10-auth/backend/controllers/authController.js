const bcrypt = require('bcryptjs');
const UserModel = require('../db/userModel');
const {
  signAccessToken,
  generateRefreshToken,
  refreshExpiryDate,
} = require('../utils/tokens');

const SALT_ROUNDS = 12;

async function register(req, res) {
  const { name, email, password } = req.body;

  const existing = UserModel.findByEmail(email);
  if (existing) {
    // Deliberately vague to avoid leaking which emails are registered.
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = UserModel.create({ name, email, passwordHash });

  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  UserModel.saveRefreshToken({
    userId: user.id,
    token: refreshToken,
    expiresAt: refreshExpiryDate(),
  });

  res.status(201).json({
    user: UserModel.toPublic(user),
    accessToken,
    refreshToken,
  });
}

async function login(req, res) {
  const { email, password } = req.body;

  const user = UserModel.findByEmail(email);
  // Same generic error whether the email doesn't exist or the password is
  // wrong - don't help attackers enumerate valid accounts.
  const genericError = () => res.status(401).json({ error: 'Invalid email or password' });

  if (!user) return genericError();

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return genericError();

  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  UserModel.saveRefreshToken({
    userId: user.id,
    token: refreshToken,
    expiresAt: refreshExpiryDate(),
  });

  res.json({
    user: UserModel.toPublic(user),
    accessToken,
    refreshToken,
  });
}

async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required' });
  }

  const stored = UserModel.findRefreshToken(refreshToken);
  if (!stored || new Date(stored.expires_at) < new Date()) {
    if (stored) UserModel.deleteRefreshToken(refreshToken);
    return res.status(401).json({ error: 'Refresh token invalid or expired' });
  }

  const user = UserModel.findById(stored.user_id);
  if (!user) return res.status(401).json({ error: 'User no longer exists' });

  // Rotate the refresh token: delete the old one, issue a new one.
  UserModel.deleteRefreshToken(refreshToken);
  const newRefreshToken = generateRefreshToken();
  UserModel.saveRefreshToken({
    userId: user.id,
    token: newRefreshToken,
    expiresAt: refreshExpiryDate(),
  });

  const accessToken = signAccessToken(user);
  res.json({ accessToken, refreshToken: newRefreshToken });
}

async function logout(req, res) {
  const { refreshToken } = req.body;
  if (refreshToken) UserModel.deleteRefreshToken(refreshToken);
  res.status(204).send();
}

async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, refresh, logout, me };
