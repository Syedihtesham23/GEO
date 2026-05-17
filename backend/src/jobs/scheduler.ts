import cron from 'node-cron';
import { query } from '../config/database';
import { config } from '../config';

/**
 * Auto-Checkout Job
 * Runs at configured time daily (default 23:00)
 * Marks all users who checked in but didn't check out as AUTO_CHECKOUT
 */
export const startAutoCheckoutJob = (): void => {
  const [hour, minute] = config.autoCheckoutTime.split(':');
  const cronExpression = `${minute} ${hour} * * *`; // e.g. "0 23 * * *"

  cron.schedule(cronExpression, async () => {
    console.log('⏰ Running auto-checkout job...');
    try {
      const today = new Date().toISOString().split('T')[0];

      // Find all unchecked-out attendances for today
      const result = await query(
        `UPDATE attendance
         SET check_out_time = NOW(),
             status = 'auto_checkout',
             working_hours = ROUND(
               EXTRACT(EPOCH FROM (NOW() - check_in_time)) / 3600, 2
             ),
             notes = 'Auto-checkout by system at end of day',
             updated_at = NOW()
         WHERE date = $1
           AND check_in_time IS NOT NULL
           AND check_out_time IS NULL
         RETURNING id, user_id`,
        [today]
      );

      if (result.rows.length > 0) {
        // Log auto-checkout events
        for (const row of result.rows) {
          await query(
            `INSERT INTO attendance_logs (attendance_id, user_id, event_type)
             VALUES ($1, $2, 'auto_checkout')`,
            [row.id, row.user_id]
          );
        }
        console.log(`✅ Auto-checkout: ${result.rows.length} employees`);
      } else {
        console.log('✅ Auto-checkout: no pending check-ins found');
      }
    } catch (err) {
      console.error('❌ Auto-checkout job failed:', err);
    }
  }, {
    timezone: 'Asia/Kolkata',
  });

  console.log(`⏰ Auto-checkout job scheduled at ${config.autoCheckoutTime} IST`);
};

/**
 * Cleanup expired OTPs — runs every hour
 */
export const startOtpCleanupJob = (): void => {
  cron.schedule('0 * * * *', async () => {
    try {
      const result = await query(
        `DELETE FROM otp_verifications WHERE expires_at < NOW() - INTERVAL '1 hour'`
      );
      if (result.rowCount && result.rowCount > 0) {
        console.log(`🧹 Cleaned ${result.rowCount} expired OTPs`);
      }
    } catch (err) {
      console.error('OTP cleanup failed:', err);
    }
  });
};

/**
 * Cleanup expired AI report cache — runs daily at 3am
 */
export const startAiCacheCleanupJob = (): void => {
  cron.schedule('0 3 * * *', async () => {
    try {
      await query(`DELETE FROM ai_reports WHERE expires_at < NOW()`);
      console.log('🧹 AI report cache cleaned');
    } catch (err) {
      console.error('AI cache cleanup failed:', err);
    }
  });
};

export const startAllJobs = (): void => {
  startAutoCheckoutJob();
  startOtpCleanupJob();
  startAiCacheCleanupJob();
  console.log('✅ All cron jobs started');
};
