import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';
import { validateGeofence } from '../services/geofence/haversine';
import { runAntiSpoofChecks } from '../services/antiSpoof/detector';
import { getIO } from '../sockets';

// POST /api/attendance/check-in
export const checkIn = async (req: AuthRequest, res: Response): Promise<void> => {
  const { latitude, longitude, accuracy, deviceFingerprint, browserInfo } = req.body;
  const userId = req.user!.id;
  const ipAddress =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
    req.socket.remoteAddress ||
    'unknown';

  // 1. Check already checked in today
  const today = new Date().toISOString().split('T')[0];
  const existing = await query(
    'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
    [userId, today]
  );
  if (existing.rows.length > 0 && existing.rows[0].check_in_time) {
    res.status(409).json({
      success: false,
      message: 'Already checked in today',
      data: { attendance: existing.rows[0] },
    });
    return;
  }

  // 2. Get office settings (server-side geofence)
  const officeRes = await query('SELECT * FROM office_settings WHERE is_active = true LIMIT 1');
  if (!officeRes.rows.length) {
    res.status(500).json({ success: false, message: 'Office settings not configured' });
    return;
  }
  const office = officeRes.rows[0];

  // 3. Haversine geofence validation (server-side ONLY)
  const geofenceResult = validateGeofence(
    parseFloat(latitude),
    parseFloat(longitude),
    parseFloat(office.latitude),
    parseFloat(office.longitude),
    office.radius_meters
  );

  if (!geofenceResult.isValid) {
    res.status(400).json({ success: false, message: geofenceResult.message });
    return;
  }

  // 4. Anti-spoof pipeline
  const antiSpoofResult = await runAntiSpoofChecks({
    userId,
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
    accuracy: parseFloat(accuracy),
    ipAddress,
    userAgent: req.headers['user-agent'] || '',
    deviceFingerprint: deviceFingerprint || '',
    browserInfo: browserInfo || {},
  });

  // 5. Determine status
  let status: string;
  const now = new Date();

  if (!geofenceResult.isWithinFence) {
    status = 'rejected';
  } else if (antiSpoofResult.riskLevel === 'critical') {
    status = 'suspicious';
  } else {
    // Check if late
    const [startH, startM] = office.work_start_time.split(':').map(Number);
    const workStart = new Date(now);
    workStart.setHours(startH, startM + (office.late_threshold_minutes || 15), 0, 0);
    status = now > workStart ? 'late' : 'present';
  }

  // 6. Upsert attendance record
  const attendanceRes = await query(
    `INSERT INTO attendance
       (user_id, date, check_in_time, check_in_lat, check_in_lng, status,
        is_suspicious, suspicious_reasons, distance_from_office, ip_address)
     VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id, date) DO UPDATE
       SET check_in_time = NOW(), check_in_lat = $3, check_in_lng = $4,
           status = $5, is_suspicious = $6, suspicious_reasons = $7,
           distance_from_office = $8, ip_address = $9, updated_at = NOW()
     RETURNING *`,
    [
      userId, today,
      parseFloat(latitude), parseFloat(longitude),
      status,
      antiSpoofResult.isSuspicious,
      antiSpoofResult.reasons,
      geofenceResult.distanceMeters,
      ipAddress,
    ]
  );
  const attendance = attendanceRes.rows[0];

  // 7. Write audit log
  await query(
    `INSERT INTO attendance_logs
       (attendance_id, user_id, event_type, latitude, longitude, accuracy,
        ip_address, device_fingerprint, user_agent, browser_info, suspicious_reasons, distance_from_office)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      attendance.id, userId, status === 'rejected' ? 'rejected' : 'check_in',
      parseFloat(latitude), parseFloat(longitude), parseFloat(accuracy),
      ipAddress, deviceFingerprint || null,
      req.headers['user-agent'] || '', JSON.stringify(browserInfo || {}),
      antiSpoofResult.reasons, geofenceResult.distanceMeters,
    ]
  );

  // 8. Log suspicious events
  if (antiSpoofResult.isSuspicious) {
    await query(
      `INSERT INTO suspicious_events (user_id, attendance_id, event_type, severity, description, details)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        userId, attendance.id, 'suspicious_checkin',
        antiSpoofResult.riskLevel,
        antiSpoofResult.reasons.join('; '),
        JSON.stringify({ reasons: antiSpoofResult.reasons, score: antiSpoofResult.score }),
      ]
    );
  }

  // 9. Emit WebSocket event
  try {
    const io = getIO();
    const userRes = await query(
      'SELECT full_name, employee_id, department FROM users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length > 0) {
      io.to('admin-room').emit('attendance:update', {
        type: 'check_in',
        attendance,
        user: userRes.rows[0],
        antiSpoof: antiSpoofResult,
        geofence: geofenceResult,
      });
    }
  } catch (_) {}

  res.status(status === 'rejected' ? 403 : 200).json({
    success: status !== 'rejected',
    message: status === 'rejected'
      ? `Check-in rejected: ${geofenceResult.message}`
      : `Check-in ${status === 'suspicious' ? 'flagged as suspicious' : 'successful'}`,
    data: {
      attendance,
      geofence: geofenceResult,
      antiSpoof: {
        isSuspicious: antiSpoofResult.isSuspicious,
        riskLevel: antiSpoofResult.riskLevel,
        reasons: antiSpoofResult.reasons,
      },
    },
  });
};

// POST /api/attendance/check-out
export const checkOut = async (req: AuthRequest, res: Response): Promise<void> => {
  const { latitude, longitude, accuracy } = req.body;
  const userId = req.user!.id;
  const today = new Date().toISOString().split('T')[0];

  const attendanceRes = await query(
    'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
    [userId, today]
  );

  if (!attendanceRes.rows.length || !attendanceRes.rows[0].check_in_time) {
    res.status(400).json({ success: false, message: 'No check-in found for today' });
    return;
  }

  const attendance = attendanceRes.rows[0];
  if (attendance.check_out_time) {
    res.status(409).json({ success: false, message: 'Already checked out today' });
    return;
  }

  // Calculate working hours
  const checkInTime = new Date(attendance.check_in_time);
  const now = new Date();
  const workingHours = (now.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

  const updated = await query(
    `UPDATE attendance
     SET check_out_time = NOW(), check_out_lat = $2, check_out_lng = $3,
         working_hours = $4, updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [attendance.id, parseFloat(latitude || 0), parseFloat(longitude || 0),
     Math.round(workingHours * 100) / 100]
  );

  // Audit log
  await query(
    `INSERT INTO attendance_logs
       (attendance_id, user_id, event_type, latitude, longitude, accuracy)
     VALUES ($1,$2,'check_out',$3,$4,$5)`,
    [attendance.id, userId,
     parseFloat(latitude || 0), parseFloat(longitude || 0), parseFloat(accuracy || 0)]
  );

  // Emit socket event
  try {
    const io = getIO();
    io.to('admin-room').emit('attendance:update', {
      type: 'check_out',
      attendance: updated.rows[0],
      workingHours: Math.round(workingHours * 100) / 100,
    });
  } catch (_) {}

  res.json({
    success: true,
    message: 'Checked out successfully',
    data: {
      attendance: updated.rows[0],
      workingHours: Math.round(workingHours * 100) / 100,
    },
  });
};

// GET /api/attendance/today
export const getTodayAttendance = async (req: AuthRequest, res: Response): Promise<void> => {
  const today = new Date().toISOString().split('T')[0];
  const result = await query(
    'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
    [req.user!.id, today]
  );
  res.json({ success: true, data: { attendance: result.rows[0] || null } });
};

// GET /api/attendance/history
export const getHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  const { page = '1', limit = '20', month } = req.query;
  const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

  let whereClause = 'WHERE user_id = $1';
  const params: any[] = [req.user!.id];

  if (month) {
    params.push(month);
    whereClause += ` AND TO_CHAR(date, 'YYYY-MM') = $${params.length}`;
  }

  const countRes = await query(
    `SELECT COUNT(*) FROM attendance ${whereClause}`,
    params
  );

  params.push(parseInt(limit as string), offset);
  const result = await query(
    `SELECT * FROM attendance ${whereClause}
     ORDER BY date DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({
    success: true,
    data: {
      attendance: result.rows,
      total: parseInt(countRes.rows[0].count),
      page: parseInt(page as string),
      totalPages: Math.ceil(parseInt(countRes.rows[0].count) / parseInt(limit as string)),
    },
  });
};

// GET /api/attendance/stats
export const getStats = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const result = await query(
    `SELECT
       COUNT(*) FILTER (WHERE date >= DATE_TRUNC('month', CURRENT_DATE)) as this_month_total,
       COUNT(*) FILTER (WHERE status IN ('present','late','auto_checkout') AND date >= DATE_TRUNC('month', CURRENT_DATE)) as present_count,
       COUNT(*) FILTER (WHERE status = 'late' AND date >= DATE_TRUNC('month', CURRENT_DATE)) as late_count,
       COUNT(*) FILTER (WHERE is_suspicious = true AND date >= DATE_TRUNC('month', CURRENT_DATE)) as suspicious_count,
       ROUND(AVG(working_hours) FILTER (WHERE working_hours IS NOT NULL AND date >= DATE_TRUNC('month', CURRENT_DATE))::numeric, 2) as avg_working_hours,
       TO_CHAR(AVG(check_in_time::time) FILTER (WHERE check_in_time IS NOT NULL AND date >= DATE_TRUNC('month', CURRENT_DATE)), 'HH24:MI') as avg_check_in
     FROM attendance WHERE user_id = $1`,
    [userId]
  );
  res.json({ success: true, data: result.rows[0] });
};
