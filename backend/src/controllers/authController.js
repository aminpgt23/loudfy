const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const { signAccess, signRefresh, verifyRefresh } = require('../config/jwt');
const { cache } = require('../config/redis');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// ─── Register ─────────────────────────────────────────────────
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw new AppError('name, email, password required', 400);
  if (password.length < 6) throw new AppError('Password must be at least 6 characters', 400);

  const existing = await User.findOne({ where: { email } });
  if (existing) throw new AppError('Email already registered', 409);

  const user = await User.create({ name, email, password_hash: password });
  const accessToken  = signAccess({ id: user.id, role: user.role });
  const refreshToken = signRefresh({ id: user.id });

  await cache.set(`refresh:${user.id}`, refreshToken, 7 * 24 * 3600);

  res.status(201).json({ success: true, data: { user: user.toSafeJSON(), accessToken, refreshToken } });
});

// ─── Login ─────────────────────────────────────────────────────
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('email and password required', 400);

  const user = await User.findOne({ where: { email, is_active: true } });
  if (!user || !user.password_hash) throw new AppError('Invalid credentials', 401);

  const valid = await user.validatePassword(password);
  if (!valid) throw new AppError('Invalid credentials', 401);

  user.last_login_at = new Date();
  await user.save();

  const accessToken  = signAccess({ id: user.id, role: user.role });
  const refreshToken = signRefresh({ id: user.id });
  await cache.set(`refresh:${user.id}`, refreshToken, 7 * 24 * 3600);

  res.json({ success: true, data: { user: user.toSafeJSON(), accessToken, refreshToken } });
});

// ─── Refresh Token ─────────────────────────────────────────────
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new AppError('Refresh token required', 400);

  const decoded = verifyRefresh(refreshToken);
  const stored  = await cache.get(`refresh:${decoded.id}`);
  if (!stored || stored !== refreshToken) throw new AppError('Invalid or expired refresh token', 401);

  const user = await User.findByPk(decoded.id);
  if (!user || !user.is_active) throw new AppError('User not found', 401);

  const newAccess  = signAccess({ id: user.id, role: user.role });
  const newRefresh = signRefresh({ id: user.id });
  await cache.set(`refresh:${user.id}`, newRefresh, 7 * 24 * 3600);

  res.json({ success: true, data: { accessToken: newAccess, refreshToken: newRefresh } });
});

// ─── Logout ────────────────────────────────────────────────────
exports.logout = asyncHandler(async (req, res) => {
  await cache.del(`refresh:${req.user.id}`);
  res.json({ success: true, message: 'Logged out' });
});

// ─── Google OAuth ──────────────────────────────────────────────
exports.googleAuth = asyncHandler(async (req, res) => {
  const { google_id, email, name, profile_img } = req.body;
  if (!google_id || !email) throw new AppError('Google ID and email required', 400);

  let user = await User.findOne({ where: { google_id } });
  if (!user) {
    user = await User.findOne({ where: { email } });
    if (user) {
      user.google_id = google_id;
      if (!user.profile_img && profile_img) user.profile_img = profile_img;
      await user.save();
    } else {
      user = await User.create({ name, email, google_id, profile_img });
    }
  }

  user.last_login_at = new Date();
  await user.save();

  const accessToken  = signAccess({ id: user.id, role: user.role });
  const refreshToken = signRefresh({ id: user.id });
  await cache.set(`refresh:${user.id}`, refreshToken, 7 * 24 * 3600);

  res.json({ success: true, data: { user: user.toSafeJSON(), accessToken, refreshToken } });
});

// ─── Set PIN ───────────────────────────────────────────────────
exports.setPin = asyncHandler(async (req, res) => {
  const { pin } = req.body;
  if (!pin || pin.length !== 6 || !/^\d+$/.test(pin)) throw new AppError('PIN must be exactly 6 digits', 400);
  const hashed = await bcrypt.hash(pin, 12);
  req.user.pin_hash = hashed;
  await req.user.save();
  res.json({ success: true, message: 'PIN set successfully' });
});
