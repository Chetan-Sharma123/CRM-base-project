const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const authTable = require('../models/auth');
const { sendEmail } = require('../utils/mailer');
const {
  createHttpError,
  sanitizeUser,
  generateToken,
  hashToken,
} = require('../utils/helpers');

const COOKIE_NAME = 'auth_token';
const DEFAULT_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function parseDurationToMs(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value * 1000;
  }
  const match = String(value || '')
    .trim()
    .match(/^(\d+)\s*(s|m|h|d)$/i);
  if (!match) return DEFAULT_COOKIE_MAX_AGE_MS;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return amount * multipliers[unit];
}

function signAuthToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      tv: user.tokenVersion || 0,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: parseDurationToMs(process.env.JWT_EXPIRES_IN || '7d'),
    path: '/',
  };
}

function clearAuthCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
  });
}

function getClientUrl() {
  return (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
}

async function sendVerificationForUser(user) {
  const rawVerificationToken = generateToken();
  user.verificationToken = hashToken(rawVerificationToken);
  user.verificationTokenExpires = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);
  await user.save();

  const verifyUrl = `${getClientUrl()}/verify-account/${rawVerificationToken}`;
  const mailResult = await sendEmail({
    to: user.email,
    subject: 'Verify your account',
    text: `Click the link to verify your account (valid for 24 hours): ${verifyUrl}`,
    html: `<p>Welcome! Click <a href="${verifyUrl}">here</a> to verify your account. Valid for 24 hours.</p>`,
  });

  return { rawVerificationToken, verifyUrl, mailResult };
}

/**
 * Register a new user account with profile image upload and verification token.
 */
exports.register = async (req, res, next) => {
  try {
    const { fname, lname, email, pass, dob, gen } = req.body;
    const filename = req.file?.filename;

    if (!filename) {
      throw createHttpError(400, 'Profile image is required');
    }

    const existing = await authTable.findOne({ email });
    if (existing) {
      throw createHttpError(409, 'An account with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(pass, 10);
    const newUser = new authTable({
      firstname: fname,
      lastname: lname,
      email,
      password: hashedPassword,
      dob,
      gender: gen,
      img: filename,
    });

    const { rawVerificationToken, verifyUrl, mailResult } =
      await sendVerificationForUser(newUser);

    res.status(201).json({
      success: true,
      message: mailResult.delivered
        ? 'Account created successfully. Please check your email to verify your account.'
        : 'Account created successfully. SMTP is not configured; use the verification link from server logs or dev payload.',
      data: {
        user: sanitizeUser(newUser),
        ...(process.env.NODE_ENV !== 'production' && !mailResult.delivered
          ? { devVerificationToken: rawVerificationToken, devVerifyUrl: verifyUrl }
          : {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Resend verification email for an unverified (pending) account only.
 * Suspended and active accounts receive the same generic response and never get a token.
 */
exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await authTable.findOne({ email });

    if (!user || user.status !== 'pending') {
      return res.json({
        success: true,
        message: 'If an unverified account exists for this email, a verification link has been sent.',
      });
    }

    const { rawVerificationToken, verifyUrl, mailResult } =
      await sendVerificationForUser(user);

    res.json({
      success: true,
      message: mailResult.delivered
        ? 'Verification link has been resent to your registered email.'
        : 'Verification link regenerated (SMTP not configured; check dev payload/logs).',
      ...(process.env.NODE_ENV !== 'production' && !mailResult.delivered
        ? { data: { devVerificationToken: rawVerificationToken, devVerifyUrl: verifyUrl } }
        : {}),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Activate a pending (unverified) user account using its verification token.
 */
exports.verifyAccount = async (req, res, next) => {
  try {
    const { token } = req.params;
    const hashed = hashToken(token);

    const user = await authTable.findOne({
      verificationToken: hashed,
      verificationTokenExpires: { $gt: new Date() },
      status: 'pending',
    });
    if (!user) {
      throw createHttpError(400, 'Invalid, expired, or already used verification link');
    }

    user.status = 'active';
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Your account has been activated. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Authenticate a user with email and password and issue an httpOnly auth cookie.
 */
exports.login = async (req, res, next) => {
  try {
    const { email, pass } = req.body;
    const user = await authTable.findOne({ email }).select('+password');

    if (!user) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      throw createHttpError(401, 'Invalid email or password');
    }

    if (user.status === 'pending') {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before logging in.',
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended by an administrator.',
      });
    }

    const token = signAuthToken(user);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Log out the current user by clearing the httpOnly auth cookie.
 */
exports.logout = (req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * Return the currently authenticated user's details.
 */
exports.getMe = async (req, res) => {
  res.json({
    success: true,
    data: { user: sanitizeUser(req.user) },
  });
};

/**
 * Generate a time-limited password reset token and email it to the user.
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await authTable.findOne({ email });

    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists for this email, a password reset link has been sent.',
      });
    }

    const rawResetToken = generateToken();
    user.resetPasswordToken = hashToken(rawResetToken);
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetUrl = `${getClientUrl()}/reset-password/${rawResetToken}`;
    const mailResult = await sendEmail({
      to: email,
      subject: 'Password Reset Request',
      text: `Reset your password using this link (valid for 30 minutes): ${resetUrl}`,
      html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. Valid for 30 minutes.</p>`,
    });

    res.json({
      success: true,
      message: mailResult.delivered
        ? 'Password reset link has been sent to your registered email.'
        : 'Password reset token generated (SMTP not configured; check dev payload/logs).',
      ...(process.env.NODE_ENV !== 'production' && !mailResult.delivered
        ? { data: { devResetToken: rawResetToken, devResetUrl: resetUrl } }
        : {}),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset a user's password using a valid reset token.
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { pass } = req.body;

    const hashed = hashToken(token);
    const user = await authTable.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      throw createHttpError(400, 'Reset token is invalid or has expired');
    }

    user.password = await bcrypt.hash(pass, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password has been updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change password for the currently authenticated user and clear auth cookie.
 */
exports.changePassword = async (req, res, next) => {
  try {
    const { cpass, npass } = req.body;
    const user = await authTable.findById(req.user._id).select('+password');
    const isMatch = await bcrypt.compare(cpass, user.password);

    if (!isMatch) {
      throw createHttpError(400, 'Current password is incorrect');
    }

    if (npass === cpass) {
      throw createHttpError(400, 'New password must be different from your current password');
    }

    user.password = await bcrypt.hash(npass, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    clearAuthCookie(res);

    res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get the authenticated user's profile.
 */
exports.getProfile = async (req, res) => {
  res.json({
    success: true,
    data: { user: sanitizeUser(req.user) },
  });
};

/**
 * Update the authenticated user's profile details and optional avatar image.
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { fname, lname, gen, dob } = req.body;
    const updates = {};

    if (fname !== undefined) updates.firstname = fname;
    if (lname !== undefined) updates.lastname = lname;
    if (gen !== undefined) updates.gender = gen;
    if (dob !== undefined) updates.dob = dob;

    const previousImg = req.user.img;
    if (req.file) {
      updates.img = req.file.filename;
    }

    const updatedUser = await authTable.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    if (req.file && previousImg && previousImg !== req.file.filename) {
      const oldPath = path.join(__dirname, '..', 'public', 'uploads', path.basename(previousImg));
      fs.unlink(oldPath, () => {});
    }

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: sanitizeUser(updatedUser) },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Return dashboard user metrics for administrators.
 */
exports.adminDashboard = async (req, res, next) => {
  try {
    const [
      allRecords,
      adminUsers,
      regularUsers,
      activeAccounts,
      pendingAccounts,
      suspendedAccounts,
    ] = await Promise.all([
      authTable.countDocuments(),
      authTable.countDocuments({ role: 'admin' }),
      authTable.countDocuments({ role: 'user' }),
      authTable.countDocuments({ status: 'active' }),
      authTable.countDocuments({ status: 'pending' }),
      authTable.countDocuments({ status: 'suspended' }),
    ]);

    res.json({
      success: true,
      data: {
        allRecords,
        adminUsers,
        regularUsers,
        activeAccounts,
        pendingAccounts,
        suspendedAccounts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List all users for admin management, sorted newest first.
 */
exports.listUsers = async (req, res, next) => {
  try {
    const users = await authTable.find().sort({ createdate: -1 });
    res.json({
      success: true,
      data: { users: users.map(sanitizeUser) },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle or set a user's active/suspended status (admin only).
 */
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid user ID');
    }

    if (req.user._id.toString() === id) {
      throw createHttpError(400, 'You cannot change your own account status');
    }

    const user = await authTable.findById(id);
    if (!user) {
      throw createHttpError(404, 'User not found');
    }

    const requestedStatus = req.body?.status;
    user.status = requestedStatus || (user.status === 'active' ? 'suspended' : 'active');
    if (user.status === 'suspended') {
      user.verificationToken = undefined;
      user.verificationTokenExpires = undefined;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    } else if (user.status === 'active') {
      user.verificationToken = undefined;
      user.verificationTokenExpires = undefined;
    }
    await user.save();

    res.json({
      success: true,
      message: `User status updated to ${user.status}.`,
      data: { user: sanitizeUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a user account (admin only).
 */
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid user ID');
    }

    if (req.user._id.toString() === id) {
      throw createHttpError(400, 'You cannot delete your own account');
    }

    const deleted = await authTable.findByIdAndDelete(id);
    if (!deleted) {
      throw createHttpError(404, 'User not found');
    }

    res.json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
