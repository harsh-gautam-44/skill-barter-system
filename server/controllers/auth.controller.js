const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

// Helper: Generate access token
const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
};

// Helper: Generate refresh token
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );
};

// Helper: Set refresh token cookie
const setRefreshTokenCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(400);
    throw new Error('User already exists');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Generate refresh token
  const refreshToken = generateRefreshToken('temp');

  // Create user
  const user = await User.create({
    name,
    email,
    passwordHash,
    refreshToken,
  });

  // Generate tokens with actual user ID
  const accessToken = generateAccessToken(user._id, user.role);
  const newRefreshToken = generateRefreshToken(user._id);

  // Update user with actual refresh token
  user.refreshToken = newRefreshToken;
  await user.save();

  // Set refresh token cookie
  setRefreshTokenCookie(res, newRefreshToken);

  // Return user without password
  const userResponse = await User.findById(user._id).select('-passwordHash -refreshToken');

  res.status(201).json({
    success: true,
    data: {
      user: userResponse,
      accessToken,
    },
  });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user
  const user = await User.findOne({ email });
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check password
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid credentials');
  }

  // Generate new tokens (rotation)
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id);

  // Update refresh token in DB
  user.refreshToken = refreshToken;
  await user.save();

  // Set refresh token cookie
  setRefreshTokenCookie(res, refreshToken);

  // Return user without password
  const userResponse = await User.findById(user._id).select('-passwordHash -refreshToken');

  res.status(200).json({
    success: true,
    data: {
      user: userResponse,
      accessToken,
    },
  });
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Clear refresh token from DB
  await User.findByIdAndUpdate(userId, { refreshToken: null });

  // Clear refresh token cookie
  res.clearCookie('refreshToken');

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

// POST /api/auth/refresh
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.cookies;

  if (!refreshToken) {
    res.status(401);
    throw new Error('No refresh token provided');
  }

  // Verify refresh token
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    res.status(401);
    throw new Error('Invalid refresh token');
  }

  // Find user and check if refresh token matches
  const user = await User.findById(decoded.id);
  if (!user || user.refreshToken !== refreshToken) {
    res.status(401);
    throw new Error('Refresh token mismatch');
  }

  // Generate new tokens (rotation)
  const accessToken = generateAccessToken(user._id, user.role);
  const newRefreshToken = generateRefreshToken(user._id);

  // Update refresh token in DB
  user.refreshToken = newRefreshToken;
  await user.save();

  // Set new refresh token cookie
  setRefreshTokenCookie(res, newRefreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken,
    },
  });
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash -refreshToken');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.status(200).json({
    success: true,
    data: user,
  });
});
