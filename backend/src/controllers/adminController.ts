import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';

// GET /api/admin/attendance/today
export const getTodayAll = async (req: AuthRequest, res: Response): Promise<void> => {
  const today = new Date().toISOString().split('T')[0];
  const result = await query(
    `SELECT a.*, u.full_name, u.employee_id, u.department, u.email
     FROM attendance a
     JOIN users u ON a.user_id = u.id
     WHERE a.date = $1
     ORDER BY a.check_in_time DESC NULLS LAST`,
    [today]
  );
  res.json({ success: true, data: { attendance: result.rows } });
};

// GET /api/admin/employees
export const getEmployees = async (req: AuthRequest, res: Response): Promise<void> => {
  const { department, search } = req.query;
  let where = `WHERE role != 'superadmin'`;
  const params: any[] = [];

  if (department) {
    params.push(department);
    where += ` AND department = $${params.length}`;
  }
  if (search) {
    params.push(`%${search}%`);
    where += ` AND (full_name ILIKE $${params.length} OR email ILIKE $${params.length} OR employee_id ILIKE $${params.length})`;
  }

  const result = await query(
    `SELECT id, employee_id, email, full_name, department, role, is_active, last_login_at, created_at
     FROM users ${where} ORDER BY full_name`,
    params
  );
  res.json({ success: true, data: { employees: result.rows } });
};

// GET /api/admin/suspicious
export const getSuspicious = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page = '1', limit = '20', reviewed } = req.query;
  const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
  const params: any[] = [];

  let where = 'WHERE 1=1';
  if (reviewed !== undefined) {
    params.push(reviewed === 'true');
    where += ` AND se.is_reviewed = $${params.length}`;
  }

  params.push(parseInt(limit as string), offset);

  const result = await query(
    `SELECT se.*, u.full_name, u.employee_id, u.department
     FROM suspicious_events se
     JOIN users u ON se.user_id = u.id
     ${where}
     ORDER BY se.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const countRes = await query(
    `SELECT COUNT(*) FROM suspicious_events se ${where}`,
    params.slice(0, -2)
  );

  res.json({
    success: true,
    data: {
      events: result.rows,
      total: parseInt(countRes.rows[0].count),
    },
  });
};

// GET /api/admin/analytics
export const getAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
  const { period = '30' } = req.query;
  const days = parseInt(period as string);

  const [overallStats, deptStats, dailyTrend, lateStats] = await Promise.all([
    // Overall stats
    query(`
      SELECT
        COUNT(DISTINCT u.id) as total_employees,
        COUNT(a.id) FILTER (WHERE a.date = CURRENT_DATE) as checked_in_today,
        COUNT(a.id) FILTER (WHERE a.status = 'late' AND a.date = CURRENT_DATE) as late_today,
        COUNT(a.id) FILTER (WHERE a.is_suspicious = true AND a.date >= CURRENT_DATE - $1) as suspicious_total,
        COUNT(a.id) FILTER (WHERE a.status = 'present' AND a.date >= CURRENT_DATE - $1) as present_total,
        ROUND(AVG(a.working_hours) FILTER (WHERE a.working_hours IS NOT NULL AND a.date >= CURRENT_DATE - $1)::numeric, 2) as avg_working_hours
      FROM users u
      LEFT JOIN attendance a ON u.id = a.user_id
      WHERE u.role = 'employee' AND u.is_active = true
    `, [days]),

    // Department stats
    query(`
      SELECT u.department,
        COUNT(DISTINCT u.id) as employee_count,
        COUNT(a.id) FILTER (WHERE a.status IN ('present','late','auto_checkout') AND a.date >= CURRENT_DATE - $1) as present_days,
        COUNT(a.id) FILTER (WHERE a.status = 'late' AND a.date >= CURRENT_DATE - $1) as late_days,
        ROUND(AVG(a.working_hours) FILTER (WHERE a.working_hours IS NOT NULL AND a.date >= CURRENT_DATE - $1)::numeric, 2) as avg_hours
      FROM users u
      LEFT JOIN attendance a ON u.id = a.user_id
      WHERE u.role = 'employee' AND u.is_active = true
      GROUP BY u.department ORDER BY employee_count DESC
    `, [days]),

    // Daily attendance trend
    query(`
      SELECT
        TO_CHAR(date_series.d, 'YYYY-MM-DD') as date,
        COUNT(a.id) FILTER (WHERE a.status IN ('present','late','auto_checkout')) as present,
        COUNT(a.id) FILTER (WHERE a.status = 'late') as late,
        COUNT(a.id) FILTER (WHERE a.is_suspicious = true) as suspicious
      FROM GENERATE_SERIES(CURRENT_DATE - $1, CURRENT_DATE, '1 day') AS date_series(d)
      LEFT JOIN attendance a ON a.date = date_series.d
      GROUP BY date_series.d ORDER BY date_series.d
    `, [days]),

    // Hourly check-in distribution
    query(`
      SELECT EXTRACT(HOUR FROM check_in_time AT TIME ZONE 'Asia/Kolkata') as hour,
             COUNT(*) as count
      FROM attendance
      WHERE check_in_time IS NOT NULL AND date >= CURRENT_DATE - $1
      GROUP BY hour ORDER BY hour
    `, [days]),
  ]);

  res.json({
    success: true,
    data: {
      overview: overallStats.rows[0],
      departments: deptStats.rows,
      dailyTrend: dailyTrend.rows,
      hourlyDistribution: lateStats.rows,
    },
  });
};

// GET /api/admin/reports
export const getReports = async (req: AuthRequest, res: Response): Promise<void> => {
  const { startDate, endDate, department, format } = req.query;
  const params: any[] = [startDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
                          endDate || new Date().toISOString().split('T')[0]];
  let where = 'WHERE a.date BETWEEN $1 AND $2';

  if (department) {
    params.push(department);
    where += ` AND u.department = $${params.length}`;
  }

  const result = await query(
    `SELECT a.*, u.full_name, u.employee_id, u.department, u.email
     FROM attendance a
     JOIN users u ON a.user_id = u.id
     ${where}
     ORDER BY a.date DESC, u.full_name`,
    params
  );

  res.json({ success: true, data: { reports: result.rows } });
};

// GET /api/admin/audit-logs
export const getAuditLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page = '1', limit = '50', eventType } = req.query;
  const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
  const params: any[] = [];
  let where = 'WHERE 1=1';

  if (eventType) {
    params.push(eventType);
    where += ` AND al.event_type = $${params.length}`;
  }

  params.push(parseInt(limit as string), offset);
  const result = await query(
    `SELECT al.*, u.full_name, u.employee_id
     FROM attendance_logs al
     JOIN users u ON al.user_id = u.id
     ${where}
     ORDER BY al.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({ success: true, data: { logs: result.rows } });
};

// PUT /api/admin/suspicious/:id/review
export const reviewSuspicious = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { notes } = req.body;
  await query(
    `UPDATE suspicious_events
     SET is_reviewed = true, reviewed_by = $2, reviewed_at = NOW(), review_notes = $3
     WHERE id = $1`,
    [id, req.user!.id, notes || '']
  );
  res.json({ success: true, message: 'Event reviewed' });
};
