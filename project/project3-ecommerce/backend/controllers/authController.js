const bcrypt = require('bcryptjs');
const UserModel = require('../db/userModel');
const { signAccessToken, generateRefreshToken, refreshExpiryDate } = require('../utils/tokens');

const SALT_ROUNDS = 12;

async function register(req, res) {
  const { name, email, password } = req.body;

  if (UserModel.findByEmail(email)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = UserModel.create({ name, email, passwordHash });

  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  UserModel.saveRefreshToken({ userId: user.id, token: refreshToken, expiresAt: refreshExpiryDate() });

  res.status(201).json({ user: UserModel.toPublic(user), accessToken, refreshToken });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = UserModel.findByEmail(email);
  const genericError = () => res.status(401).json({ error: 'Invalid email or password' });

  if (!user) return genericError();
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return genericError();

  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  UserModel.saveRefreshToken({ userId: user.id, token: refreshToken, expiresAt: refreshExpiryDate() });

  res.json({ user: UserModel.toPublic(user), accessToken, refreshToken });
}

async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'refreshToken is required' });

  const stored = UserModel.findRefreshToken(refreshToken);
  if (!stored || new Date(stored.expires_at) < new Date()) {
    if (stored) UserModel.deleteRefreshToken(refreshToken);
    return res.status(401).json({ error: 'Refresh token invalid or expired' });
  }

  const user = UserModel.findById(stored.user_id);
  if (!user) return res.status(401).json({ error: 'User no longer exists' });

  UserModel.deleteRefreshToken(refreshToken);
  const newRefreshToken = generateRefreshToken();
  UserModel.saveRefreshToken({ userId: user.id, token: newRefreshToken, expiresAt: refreshExpiryDate() });

  res.json({ accessToken: signAccessToken(user), refreshToken: newRefreshToken });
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
