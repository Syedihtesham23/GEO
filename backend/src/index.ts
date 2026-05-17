import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { config } from './config';
import { testConnection } from './config/database';
import { initSocket } from './sockets';
import { startAllJobs } from './jobs/scheduler';
import { errorHandler, notFound } from './middleware/errorHandler';

import authRoutes from './routes/auth';
import attendanceRoutes from './routes/attendance';
import adminRoutes from './routes/admin';
import settingsRoutes from './routes/settings';
import aiRoutes from './routes/ai';

const app = express();
const httpServer = http.createServer(app);

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

app.use(cors({
  origin: [config.frontendUrl, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Global Rate Limiter ──────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, slow down!' },
}));

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Logging ──────────────────────────────────────────────────────────────────
if (config.nodeEnv !== 'test') {
  app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
}

// ─── Swagger Docs ─────────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'GeoShield AI API',
      version: '1.0.0',
      description: 'Intelligent Geo Attendance Tracker — Production API',
      contact: { name: 'GeoShield Team' },
    },
    servers: [
      { url: `http://localhost:${config.port}`, description: 'Development' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { background: linear-gradient(135deg,#6366f1,#8b5cf6); }',
  customSiteTitle: 'GeoShield AI API Docs',
}));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (_, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: config.nodeEnv,
    demoOtpMode: config.demoOtpMode,
    aiEnabled: !!config.openaiApiKey,
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/ai', aiRoutes);

// ─── Demo Scenario Endpoints (Hackathon Mode) ────────────────────────────────
app.post('/api/demo/scenario', async (req, res) => {
  const { scenario } = req.body;
  const scenarios: Record<string, object> = {
    valid_checkin: {
      success: true,
      message: '✅ Valid Check-In: Employee within geofence',
      data: {
        status: 'present',
        distance: 45,
        geofence: { isWithinFence: true, distanceMeters: 45 },
        antiSpoof: { isSuspicious: false, riskLevel: 'low', reasons: [] },
      },
    },
    rejected_checkin: {
      success: false,
      message: '❌ Rejected: Outside geofence (850m from office, max 150m)',
      data: {
        status: 'rejected',
        distance: 850,
        geofence: { isWithinFence: false, distanceMeters: 850 },
        antiSpoof: { isSuspicious: false, riskLevel: 'low', reasons: [] },
      },
    },
    suspicious_checkin: {
      success: true,
      message: '⚠️ Suspicious: Check-in flagged for review',
      data: {
        status: 'suspicious',
        distance: 30,
        geofence: { isWithinFence: true, distanceMeters: 30 },
        antiSpoof: {
          isSuspicious: true,
          riskLevel: 'high',
          score: 75,
          reasons: [
            'Mock GPS detected: perfect accuracy suggests spoofing app',
            'VPN/Proxy detected (IP: 10.8.0.1)',
          ],
        },
      },
    },
  };

  const result = scenarios[scenario];
  if (!result) {
    res.status(400).json({ success: false, message: 'Unknown scenario' });
    return;
  }
  res.json(result);
});

// ─── 404 & Error Handlers ─────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Socket.IO ────────────────────────────────────────────────────────────────
initSocket(httpServer);

// ─── Start Server ─────────────────────────────────────────────────────────────
const start = async () => {
  try {
    await testConnection();
    startAllJobs();

    httpServer.listen(config.port, () => {
      console.log('\n');
      console.log('╔═══════════════════════════════════════════╗');
      console.log('║        🛡️  GeoShield AI Backend           ║');
      console.log('╠═══════════════════════════════════════════╣');
      console.log(`║  Server : http://localhost:${config.port}          ║`);
      console.log(`║  Docs   : http://localhost:${config.port}/api/docs  ║`);
      console.log(`║  Health : http://localhost:${config.port}/health    ║`);
      console.log(`║  Mode   : ${config.nodeEnv.padEnd(32)}║`);
      console.log(`║  OTP    : ${(config.demoOtpMode ? 'Demo Mode (OTP on screen)' : 'Real Email').padEnd(32)}║`);
      console.log(`║  AI     : ${(config.openaiApiKey ? 'OpenAI GPT-4o-mini' : 'Demo Fallback').padEnd(32)}║`);
      console.log('╚═══════════════════════════════════════════╝\n');
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

start();
