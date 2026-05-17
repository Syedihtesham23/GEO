import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  databaseUrl: process.env.DATABASE_URL || 'postgresql://geoshield:geoshield123@localhost:5432/geoshield',
  
  // JWT
  jwtSecret: process.env.JWT_SECRET || 'geoshield-super-secret-jwt-key-2024',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'geoshield-refresh-secret-2024',
  jwtExpiresIn: '15m',
  jwtRefreshExpiresIn: '7d',
  
  // OTP
  otpExpiryMinutes: 10,
  otpMaxAttempts: 5,
  demoOtpMode: process.env.DEMO_OTP_MODE !== 'false', // Default true
  
  // Email (Nodemailer)
  emailHost: process.env.EMAIL_HOST || 'smtp.gmail.com',
  emailPort: parseInt(process.env.EMAIL_PORT || '587', 10),
  emailUser: process.env.EMAIL_USER || '',
  emailPass: process.env.EMAIL_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'GeoShield AI <noreply@geoshield.ai>',
  
  // OpenAI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  
  // Frontend URL
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  
  // Rate limiting
  rateLimitWindowMs: 15 * 60 * 1000,
  rateLimitMax: 100,
  
  // IP Info (for VPN detection)
  ipinfoToken: process.env.IPINFO_TOKEN || '',
  
  // Geofence defaults
  defaultOfficeLatitude: parseFloat(process.env.DEFAULT_OFFICE_LAT || '28.6139'),
  defaultOfficeLongitude: parseFloat(process.env.DEFAULT_OFFICE_LNG || '77.2090'),
  defaultOfficeRadiusMeters: parseInt(process.env.DEFAULT_OFFICE_RADIUS || '100', 10),
  defaultLateThresholdMinutes: parseInt(process.env.DEFAULT_LATE_THRESHOLD || '15', 10),
  
  // Auto-checkout time (24-hour format, e.g., "23:00")
  autoCheckoutTime: process.env.AUTO_CHECKOUT_TIME || '23:00',
};
