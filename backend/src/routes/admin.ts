import { Router } from 'express';
import {
  getTodayAll, getEmployees, getSuspicious, getAnalytics,
  getReports, getAuditLogs, reviewSuspicious
} from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/attendance/today', asyncHandler(getTodayAll));
router.get('/employees', asyncHandler(getEmployees));
router.get('/suspicious', asyncHandler(getSuspicious));
router.put('/suspicious/:id/review', asyncHandler(reviewSuspicious));
router.get('/analytics', asyncHandler(getAnalytics));
router.get('/reports', asyncHandler(getReports));
router.get('/audit-logs', asyncHandler(getAuditLogs));

export default router;
