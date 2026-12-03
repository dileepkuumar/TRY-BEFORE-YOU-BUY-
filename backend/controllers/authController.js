import crypto from 'crypto';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/error.js';
import { generateToken } from '../utils/token.js';

const sanitize = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
});

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Name, email and password are required');
  }
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    res.status(409);
    throw new Error('An account with this email already exists');
  }
  // Only allow customer / store_owner via public signup. Admins are seeded.
  const safeRole = role === 'store_owner' ? 'store_owner' : 'customer';
  const user = await User.create({ name, email, password, role: safeRole, phone });
  res.status(201).json({ user: sanitize(user), token: generateToken(user._id) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }
  res.json({ user: sanitize(user), token: generateToken(user._id) });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: sanitize(req.user) });
});

// PUT /api/auth/me
export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();
  res.json({ user: sanitize(user) });
});

// POST /api/auth/forgot-password
// In production you'd email this token. Here we return it so the demo flow works.
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() });
  if (!user) {
    // Don't reveal whether the email exists
    return res.json({ message: 'If that email exists, a reset link has been generated.' });
  }
  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetTokenExpire = Date.now() + 1000 * 60 * 30; // 30 minutes
  await user.save({ validateBeforeSave: false });
  res.json({
    message: 'Reset token generated. (Demo: returned in response instead of emailed.)',
    resetToken: rawToken,
  });
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    res.status(400);
    throw new Error('Token and new password are required');
  }
  const hashed = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetToken: hashed,
    resetTokenExpire: { $gt: Date.now() },
  }).select('+resetToken +resetTokenExpire');
  if (!user) {
    res.status(400);
    throw new Error('Invalid or expired reset token');
  }
  user.password = password;
  user.resetToken = undefined;
  user.resetTokenExpire = undefined;
  await user.save();
  res.json({ message: 'Password updated successfully. You can now log in.' });
});
