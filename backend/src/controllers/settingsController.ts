import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../config/database';

// GET /api/settings/office
export const getOfficeSettings = async (req: Request, res: Response): Promise<void> => {
  const result = await query(
    'SELECT * FROM office_settings WHERE is_active = true LIMIT 1'
  );
  res.json({
    success: true,
    data: { settings: result.rows[0] || null },
  });
};

// PUT /api/settings/office
export const updateOfficeSettings = async (req: AuthRequest, res: Response): Promise<void> => {
  const {
    name, latitude, longitude, radiusMeters,
    lateThresholdMinutes, workStartTime, workEndTime,
    timezone, wifiSsid,
  } = req.body;

  // Check if settings exist
  const existing = await query('SELECT id FROM office_settings WHERE is_active = true LIMIT 1');

  let result;
  if (existing.rows.length > 0) {
    result = await query(
      `UPDATE office_settings SET
         name = COALESCE($1, name),
         latitude = COALESCE($2, latitude),
         longitude = COALESCE($3, longitude),
         radius_meters = COALESCE($4, radius_meters),
         late_threshold_minutes = COALESCE($5, late_threshold_minutes),
         work_start_time = COALESCE($6, work_start_time),
         work_end_time = COALESCE($7, work_end_time),
         timezone = COALESCE($8, timezone),
         wifi_ssid = COALESCE($9, wifi_ssid),
         updated_at = NOW()
       WHERE id = $10 RETURNING *`,
      [name, latitude, longitude, radiusMeters, lateThresholdMinutes,
       workStartTime, workEndTime, timezone, wifiSsid, existing.rows[0].id]
    );
  } else {
    result = await query(
      `INSERT INTO office_settings
         (name, latitude, longitude, radius_meters, late_threshold_minutes,
          work_start_time, work_end_time, timezone, wifi_ssid, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        name || 'Main Office',
        latitude, longitude,
        radiusMeters || 100,
        lateThresholdMinutes || 15,
        workStartTime || '09:00:00',
        workEndTime || '18:00:00',
        timezone || 'Asia/Kolkata',
        wifiSsid || null,
        req.user!.id,
      ]
    );
  }

  res.json({
    success: true,
    message: 'Office settings updated',
    data: { settings: result.rows[0] },
  });
};
