import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getOrGenerateInsights } from '../services/ai/aiService';

// GET /api/ai/insights
export const getInsights = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.role === 'employee' ? req.user!.id : null;
  const { type = 'monthly' } = req.query;

  const result = await getOrGenerateInsights(
    userId,
    type as 'individual' | 'team' | 'weekly' | 'monthly'
  );

  res.json({
    success: true,
    data: result,
  });
};

// POST /api/ai/reports/generate  (force regenerate)
export const generateReport = async (req: AuthRequest, res: Response): Promise<void> => {
  const { type = 'monthly' } = req.body;
  const userId = req.user!.role === 'employee' ? req.user!.id : null;

  // Invalidate cache
  const { query } = await import('../config/database');
  await query(
    `UPDATE ai_reports SET expires_at = NOW() - INTERVAL '1 second'
     WHERE ($1::uuid IS NULL OR user_id = $1) AND report_type = $2`,
    [userId, type]
  );

  const result = await getOrGenerateInsights(userId, type);
  res.json({ success: true, data: result });
};
