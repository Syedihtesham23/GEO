import bcrypt from 'bcryptjs';
import { query, testConnection } from '../config/database';

const seed = async () => {
  console.log('🌱 Seeding database...');
  await testConnection();

  // ---- Office Settings ----
  await query(`
    INSERT INTO office_settings (name, latitude, longitude, radius_meters, late_threshold_minutes, work_start_time, work_end_time, timezone, wifi_ssid)
    VALUES ('GeoShield HQ', 28.6139, 77.2090, 150, 15, '09:00:00', '18:00:00', 'Asia/Kolkata', 'GeoShield-WiFi')
    ON CONFLICT DO NOTHING;
  `);
  console.log('  ✅ Office settings seeded');

  // ---- Admin User ----
  const adminHash = await bcrypt.hash('Admin@123', 12);
  await query(`
    INSERT INTO users (employee_id, email, password_hash, full_name, department, role, is_verified)
    VALUES ('ADMIN001', 'admin@geoshield.ai', $1, 'System Admin', 'Administration', 'admin', true)
    ON CONFLICT (email) DO NOTHING;
  `, [adminHash]);

  // ---- Demo Employees ----
  const employees = [
    { id: 'EMP001', email: 'alice@geoshield.ai', name: 'Alice Johnson', dept: 'Engineering' },
    { id: 'EMP002', email: 'bob@geoshield.ai', name: 'Bob Smith', dept: 'Design' },
    { id: 'EMP003', email: 'carol@geoshield.ai', name: 'Carol Davis', dept: 'Marketing' },
    { id: 'EMP004', email: 'david@geoshield.ai', name: 'David Wilson', dept: 'Engineering' },
    { id: 'EMP005', email: 'eve@geoshield.ai', name: 'Eve Martinez', dept: 'HR' },
  ];

  const empHash = await bcrypt.hash('Employee@123', 12);
  for (const emp of employees) {
    await query(`
      INSERT INTO users (employee_id, email, password_hash, full_name, department, role, is_verified)
      VALUES ($1, $2, $3, $4, $5, 'employee', true)
      ON CONFLICT (email) DO NOTHING;
    `, [emp.id, emp.email, empHash, emp.name, emp.dept]);
  }
  console.log('  ✅ Demo users seeded (admin@geoshield.ai / Admin@123, emp: Employee@123)');

  // ---- Sample Attendance (last 30 days) ----
  const usersRes = await query(`SELECT id FROM users WHERE role = 'employee' LIMIT 5`);
  const userIds = usersRes.rows.map((r: any) => r.id);

  const statuses = ['present', 'present', 'present', 'late', 'present', 'suspicious', 'present'];
  const today = new Date();

  for (const userId of userIds) {
    for (let i = 1; i <= 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dayOfWeek = date.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue; // Skip weekends

      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const checkInHour = status === 'late' ? 9 + Math.floor(Math.random() * 2) : 8;
      const checkInMin = Math.floor(Math.random() * 60);
      const checkInTime = new Date(date);
      checkInTime.setHours(checkInHour, checkInMin, 0);

      const checkOutTime = new Date(checkInTime);
      checkOutTime.setHours(checkOutTime.getHours() + 8 + Math.floor(Math.random() * 2));

      const workingHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

      try {
        await query(`
          INSERT INTO attendance (user_id, date, check_in_time, check_out_time, check_in_lat, check_in_lng, status, working_hours, distance_from_office, ip_address)
          VALUES ($1, $2, $3, $4, 28.6139, 77.2090, $5, $6, $7, '192.168.1.1')
          ON CONFLICT (user_id, date) DO NOTHING;
        `, [
          userId,
          date.toISOString().split('T')[0],
          checkInTime.toISOString(),
          checkOutTime.toISOString(),
          status,
          Math.round(workingHours * 100) / 100,
          Math.floor(Math.random() * 80),
        ]);
      } catch (_) {}
    }
  }
  console.log('  ✅ Sample attendance seeded (30 days)');

  // ---- Sample Suspicious Events ----
  if (userIds.length > 0) {
    await query(`
      INSERT INTO suspicious_events (user_id, event_type, severity, description, details)
      VALUES 
        ($1, 'impossible_travel', 'high', 'User checked in from 2 locations 500km apart within 10 minutes', '{"distance_km": 500, "time_minutes": 10}'),
        ($1, 'vpn_detected', 'medium', 'VPN/Proxy detected during check-in', '{"ip": "10.8.0.1", "provider": "NordVPN"}'),
        ($1, 'mock_gps', 'high', 'GPS accuracy suspiciously perfect (0m accuracy)', '{"accuracy": 0, "threshold": 10}')
      ON CONFLICT DO NOTHING;
    `, [userIds[0]]);
  }
  console.log('  ✅ Sample suspicious events seeded');

  console.log('\n🎉 Database seeding complete!');
  console.log('👤 Admin: admin@geoshield.ai / Admin@123');
  console.log('👤 Employee: alice@geoshield.ai / Employee@123');
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
