import { Router } from 'express';
import { getOfficeSettings, updateOfficeSettings } from '../controllers/settingsController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/office', authenticate, asyncHandler(getOfficeSettings));
router.put('/office', authenticate, requireAdmin, asyncHandler(updateOfficeSettings));

export default router;
