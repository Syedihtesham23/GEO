import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { query, transaction } from '../config/database';
import { generateTokens, AuthRequest } from '../middleware/auth';
import { sendOtpEmail } from '../services/email/emailService';
import { config } from '../config';

const generateOtp = (): string =>
  Math.floor(100000 + Math.random() * 900000).toString();

// POST /api/auth/register
export const register = async (req: Request, res: Response): Promise<void> => {
  const { fullName, employeeId, email, password, department, role } = req.body;

  // Check duplicates
  const existing = await query(
    'SELECT id FROM users WHERE email = $1 OR employee_id = $2',
    [email, employeeId]
  );
  if (existing.rows.length > 0) {
    res.status(409).json({ success: false, message: 'Email or Employee ID already registered' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const allowedRole = role === 'admin' ? 'admin' : 'employee';

  const result = await query(
    `INSERT INTO users (employee_id, email, password_hash, full_name, department, role, is_verified)
     VALUES ($1, $2, $3, $4, $5, $6, true)
     RETURNING id, employee_id, email, full_name, department, role, created_at`,
    [employeeId, email.toLowerCase(), passwordHash, fullName, department, allowedRole]
  );

  const user = result.rows[0];
  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { user },
  });
};

// POST /api/auth/send-otp
export const sendOtp = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  const userRes = await query(
    'SELECT id, full_name, email FROM users WHERE email = $1 AND is_active = true',
    [email.toLowerCase()]
  );

  if (!userRes.rows.length) {
    // Security: don't reveal if email exists
    res.json({ success: true, message: 'If this email exists, an OTP will be sent' });
    return;
  }

  const user = userRes.rows[0];

  // Invalidate old OTPs
  await query(
    'UPDATE otp_verifications SET is_used = true WHERE email = $1 AND is_used = false',
    [email.toLowerCase()]
  );

  // Check rate limit (max 5 OTPs per 15 minutes)
  const recentOtps = await query(
    `SELECT COUNT(*) as count FROM otp_verifications
     WHERE email = $1 AND created_at > NOW() - INTERVAL '15 minutes'`,
    [email.toLowerCase()]
  );
  if (parseInt(recentOtps.rows[0].count) >= 5) {
    res.status(429).json({ success: false, message: 'Too many OTP requests. Try again in 15 minutes.' });
    return;
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + config.otpExpiryMinutes * 60 * 1000);

  await query(
    `INSERT INTO otp_verifications (user_id, email, otp_code, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [user.id, email.toLowerCase(), otp, expiresAt]
  );

  const emailResult = await sendOtpEmail(email, otp, user.full_name);

  res.json({
    success: true,
    message: emailResult.demoMode
      ? 'Demo OTP mode active'
      : 'OTP sent to your email',
    demoMode: emailResult.demoMode,
    ...(emailResult.demoMode && { otp: emailResult.otp }),
    expiresIn: config.otpExpiryMinutes * 60,
  });
};

// POST /api/auth/verify-otp
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  const { email, otp } = req.body;

  const otpRes = await query(
    `SELECT * FROM otp_verifications
     WHERE email = $1 AND otp_code = $2 AND is_used = false
       AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [email.toLowerCase(), otp]
  );

  if (!otpRes.rows.length) {
    // Increment attempt count on the latest OTP
    await query(
      `UPDATE otp_verifications SET attempts = attempts + 1
       WHERE email = $1 AND is_used = false
       ORDER BY created_at DESC LIMIT 1`,
      [email.toLowerCase()]
    );
    res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    return;
  }

  const otpRecord = otpRes.rows[0];

  // Check attempt limit
  if (otpRecord.attempts >= config.otpMaxAttempts) {
    await query('UPDATE otp_verifications SET is_used = true WHERE id = $1', [otpRecord.id]);
    res.status(429).json({ success: false, message: 'Too many failed attempts. Request a new OTP.' });
    return;
  }

  // Mark OTP used
  await query('UPDATE otp_verifications SET is_used = true WHERE id = $1', [otpRecord.id]);

  // Get user
  const userRes = await query(
    'SELECT * FROM users WHERE id = $1 AND is_active = true',
    [otpRecord.user_id]
  );
  if (!userRes.rows.length) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  const user = userRes.rows[0];

  // Update last login
  await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

  const { accessToken, refreshToken } = generateTokens(user);

  // Store refresh token hash
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
    [user.id, tokenHash]
  );

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        employeeId: user.employee_id,
        email: user.email,
        fullName: user.full_name,
        department: user.department,
        role: user.role,
        avatarUrl: user.avatar_url,
      },
    },
  });
};

// POST /api/auth/logout
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1',
      [tokenHash]
    );
  }
  res.json({ success: true, message: 'Logged out successfully' });
};

// GET /api/auth/me
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  const userRes = await query(
    `SELECT id, employee_id, email, full_name, department, role, avatar_url, is_verified, last_login_at, created_at
     FROM users WHERE id = $1`,
    [req.user!.id]
  );
  if (!userRes.rows.length) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }
  const u = userRes.rows[0];
  res.json({
    success: true,
    data: {
      id: u.id, employeeId: u.employee_id, email: u.email,
      fullName: u.full_name, department: u.department, role: u.role,
      avatarUrl: u.avatar_url, isVerified: u.is_verified,
      lastLoginAt: u.last_login_at, createdAt: u.created_at,
    },
  });
};
