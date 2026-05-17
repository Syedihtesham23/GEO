import { Router } from 'express';
import { getInsights, generateReport } from '../controllers/aiController';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import rateLimit from 'express-rate-limit';

const router = Router();
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });

router.use(authenticate);
router.get('/insights', aiLimiter, asyncHandler(getInsights));
router.post('/reports/generate', aiLimiter, asyncHandler(generateReport));

export default router;
