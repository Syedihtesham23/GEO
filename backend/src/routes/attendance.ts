import { Router } from 'express';
import { checkIn, checkOut, getTodayAttendance, getHistory, getStats } from '../controllers/attendanceController';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import rateLimit from 'express-rate-limit';

const router = Router();

const checkInLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many check-in attempts' },
});

router.use(authenticate);

router.post('/check-in', checkInLimiter, asyncHandler(checkIn));
router.post('/check-out', asyncHandler(checkOut));
router.get('/today', asyncHandler(getTodayAttendance));
router.get('/history', asyncHandler(getHistory));
router.get('/stats', asyncHandler(getStats));

export default router;
