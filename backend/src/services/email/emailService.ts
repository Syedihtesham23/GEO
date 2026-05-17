import nodemailer from 'nodemailer';
import { config } from '../../config';

const generateOtpEmailHtml = (otp: string, name: string): string => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GeoShield AI - OTP Verification</title>
  <style>
    body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0a0a0f; }
    .container { max-width: 600px; margin: 40px auto; background: #12121f; border-radius: 16px; overflow: hidden; border: 1px solid rgba(99,102,241,0.3); }
    .header { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%); padding: 40px; text-align: center; }
    .logo { font-size: 28px; font-weight: 800; color: white; letter-spacing: -0.5px; }
    .logo span { opacity: 0.8; }
    .tagline { color: rgba(255,255,255,0.8); font-size: 14px; margin-top: 6px; }
    .body { padding: 40px; }
    .greeting { color: #e2e8f0; font-size: 18px; margin-bottom: 8px; }
    .subtitle { color: #94a3b8; font-size: 14px; margin-bottom: 32px; line-height: 1.6; }
    .otp-container { background: rgba(99,102,241,0.08); border: 2px solid rgba(99,102,241,0.3); border-radius: 12px; padding: 32px; text-align: center; margin: 24px 0; }
    .otp-label { color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; }
    .otp-code { font-size: 48px; font-weight: 900; letter-spacing: 8px; background: linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .otp-expiry { color: #64748b; font-size: 12px; margin-top: 12px; }
    .warning { background: rgba(245,158,11,0.08); border-left: 4px solid #f59e0b; padding: 16px; border-radius: 0 8px 8px 0; margin: 24px 0; }
    .warning-text { color: #fbbf24; font-size: 13px; line-height: 1.6; }
    .footer { border-top: 1px solid rgba(255,255,255,0.05); padding: 24px 40px; text-align: center; }
    .footer-text { color: #475569; font-size: 12px; line-height: 1.6; }
    .brand { color: #6366f1; font-weight: 600; }
    .security-badge { display: inline-flex; align-items: center; gap: 6px; background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); color: #4ade80; font-size: 12px; padding: 4px 12px; border-radius: 20px; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">🛡️ GeoShield <span>AI</span></div>
      <div class="tagline">Intelligent Geo Attendance Intelligence Platform</div>
    </div>
    <div class="body">
      <div class="greeting">Hello, ${name} 👋</div>
      <p class="subtitle">Your secure login verification code for GeoShield AI is ready. Enter this code to complete your authentication and access the attendance dashboard.</p>
      
      <div class="otp-container">
        <div class="otp-label">Your Verification Code</div>
        <div class="otp-code">${otp}</div>
        <div class="otp-expiry">⏱️ Expires in 10 minutes</div>
      </div>

      <div class="warning">
        <div class="warning-text">
          🔒 <strong>Security Notice:</strong> Never share this code with anyone. GeoShield AI will never ask for your OTP via phone or email. If you didn't request this, please ignore this email.
        </div>
      </div>

      <div style="text-align: center;">
        <div class="security-badge">✓ End-to-end encrypted • ✓ One-time use • ✓ Auto-expires</div>
      </div>
    </div>
    <div class="footer">
      <div class="footer-text">
        This email was sent by <span class="brand">GeoShield AI</span> attendance system.<br>
        © 2024 GeoShield AI. All rights reserved.
      </div>
    </div>
  </div>
</body>
</html>
`;

let transporter: nodemailer.Transporter | null = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.emailHost,
      port: config.emailPort,
      secure: config.emailPort === 465,
      auth: {
        user: config.emailUser,
        pass: config.emailPass,
      },
    });
  }
  return transporter;
};

export const sendOtpEmail = async (
  email: string,
  otp: string,
  name: string
): Promise<{ success: boolean; demoMode: boolean; otp?: string }> => {
  // Demo mode: skip real email
  if (config.demoOtpMode) {
    console.log(`📧 [DEMO MODE] OTP for ${email}: ${otp}`);
    return { success: true, demoMode: true, otp };
  }

  // Real email sending
  if (!config.emailUser || !config.emailPass) {
    console.warn('⚠️ Email credentials not configured, falling back to demo mode');
    return { success: true, demoMode: true, otp };
  }

  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: config.emailFrom,
      to: email,
      subject: `🛡️ GeoShield AI - Your Login Code: ${otp}`,
      html: generateOtpEmailHtml(otp, name),
    });
    return { success: true, demoMode: false };
  } catch (err) {
    console.error('Email send failed:', err);
    // Fallback to demo mode on send failure
    return { success: true, demoMode: true, otp };
  }
};
