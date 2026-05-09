const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');
const { generateTokenPair, hashToken } = require('../utils/tokenUtils');

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  address: user.address,
  verified: user.verified,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const setAuthCookies = (res, accessToken, refreshToken) => {
  const secureCookie = process.env.NODE_ENV === 'production';

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: secureCookie,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: secureCookie,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'patient', phone = '', address = '' } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('name, email, and password are required');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    res.status(409);
    throw new Error('User already exists with this email');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash: password,
    role,
    phone,
    address,
  });

  const tokenPair = generateTokenPair({ id: user._id, role: user.role, email: user.email });
  user.refreshTokenHash = hashToken(tokenPair.refreshToken);
  await user.save();

  setAuthCookies(res, tokenPair.accessToken, tokenPair.refreshToken);

  await writeAuditLog({
    actorId: user._id,
    action: 'user.register',
    entity: 'User',
    entityId: user._id.toString(),
  });

  res.status(201).json({
    message: 'Registration successful',
    accessToken: tokenPair.accessToken,
    refreshToken: tokenPair.refreshToken,
    user: sanitizeUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('email and password are required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  const tokenPair = generateTokenPair({ id: user._id, role: user.role, email: user.email });
  user.refreshTokenHash = hashToken(tokenPair.refreshToken);
  await user.save();

  setAuthCookies(res, tokenPair.accessToken, tokenPair.refreshToken);

  await writeAuditLog({
    actorId: user._id,
    action: 'user.login',
    entity: 'User',
    entityId: user._id.toString(),
  });

  res.status(200).json({
    message: 'Login successful',
    accessToken: tokenPair.accessToken,
    refreshToken: tokenPair.refreshToken,
    user: sanitizeUser(user),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select(
    '-passwordHash -refreshTokenHash -resetTokenHash',
  );
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  res.status(200).json(user);
});

const refreshToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!incomingRefreshToken) {
    res.status(401);
    throw new Error('Refresh token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch (_error) {
    res.status(401);
    throw new Error('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.refreshTokenHash) {
    res.status(401);
    throw new Error('Refresh session is invalid');
  }

  if (user.refreshTokenHash !== hashToken(incomingRefreshToken)) {
    res.status(401);
    throw new Error('Refresh token mismatch');
  }

  const tokenPair = generateTokenPair({ id: user._id, role: user.role, email: user.email });
  user.refreshTokenHash = hashToken(tokenPair.refreshToken);
  await user.save();

  setAuthCookies(res, tokenPair.accessToken, tokenPair.refreshToken);

  res.status(200).json({
    message: 'Token refreshed',
    accessToken: tokenPair.accessToken,
    refreshToken: tokenPair.refreshToken,
    user: sanitizeUser(user),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400);
    throw new Error('Email is required');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    res.status(200).json({ message: 'If the email exists, reset instructions are generated.' });
    return;
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = hashToken(resetToken);
  user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  await writeAuditLog({
    actorId: user._id,
    action: 'user.password_forgot',
    entity: 'User',
    entityId: user._id.toString(),
  });

  res.status(200).json({
    message: 'Password reset token generated (development mode response)',
    resetToken,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;

  if (!resetToken || !newPassword) {
    res.status(400);
    throw new Error('resetToken and newPassword are required');
  }

  const user = await User.findOne({
    resetTokenHash: hashToken(resetToken),
    resetTokenExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    res.status(400);
    throw new Error('Reset token is invalid or expired');
  }

  user.passwordHash = newPassword;
  user.resetTokenHash = null;
  user.resetTokenExpiresAt = null;
  user.refreshTokenHash = null;
  await user.save();

  await writeAuditLog({
    actorId: user._id,
    action: 'user.password_reset',
    entity: 'User',
    entityId: user._id.toString(),
  });

  res.status(200).json({ message: 'Password reset successful. Please login again.' });
});

const logout = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  if (incomingRefreshToken) {
    try {
      const decoded = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
      await User.findByIdAndUpdate(decoded.id, { refreshTokenHash: null });
    } catch (_error) {
      // no-op
    }
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.status(200).json({ message: 'Logged out successfully' });
});

module.exports = {
  register,
  login,
  getMe,
  refreshToken,
  forgotPassword,
  resetPassword,
  logout,
};
