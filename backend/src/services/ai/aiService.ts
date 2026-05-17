import OpenAI from 'openai';
import { config } from '../../config';
import { query } from '../../config/database';

// Demo AI reports for hackathon mode
const DEMO_INSIGHTS = {
  summary: `## 📊 GeoShield AI Attendance Intelligence Report

**Analysis Period:** Last 30 days  
**Team Size:** 5 employees  
**Overall Attendance Rate:** 94.2%

### 🎯 Key Findings

**Top Performer:** Alice Johnson (Engineering) — 100% attendance, average arrival 8:47 AM, 7 consecutive on-time days.

**Punctuality Score:** 87.3% — The team demonstrates strong time discipline. Engineering department leads with 91% on-time arrivals.

**Anomalies Detected:** 3 suspicious check-ins flagged this month — 2 resolved (network anomalies), 1 pending review (GPS accuracy concern).

### 📈 Trend Analysis

Attendance consistency has **improved by 8.4%** compared to last month. Friday attendance shows a 12% dip — suggesting possible WFH preference or fatigue patterns.

### 🔮 AI Predictions

Based on historical patterns, expect attendance to **dip 5-10% next week** due to upcoming long weekend. Recommend proactive communication from HR.

### ⚠️ Action Items

1. Review Bob Smith's late arrivals (6 in last 30 days) — consider flex-hour discussion
2. Marketing department shows 3 absent days — investigate team morale
3. Auto-checkout triggered 4 times — remind employees to manually check out`,

  punctuality: `**Punctuality Analysis:**
- On-time rate: 87.3%
- Average late duration: 12 minutes
- Most punctual: Engineering team (91%)
- Improvement vs last month: +8.4%`,

  anomalies: `**Suspicious Activity Report:**
- 3 events flagged this month
- 1 high-severity: Impossible travel detected
- 2 medium: VPN/proxy during check-in
- All flagged users notified via dashboard alerts`,

  streaks: `**Attendance Streaks:**
- 🏆 Alice Johnson: 12-day perfect streak
- 🔥 David Wilson: 8-day streak
- Team average streak length: 5.2 days`,
};

const getOpenAIClient = (): OpenAI | null => {
  if (!config.openaiApiKey) return null;
  return new OpenAI({ apiKey: config.openaiApiKey });
};

interface AttendanceData {
  totalDays: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  suspiciousDays: number;
  averageCheckIn: string;
  topEmployee: string;
  department: string;
}

export const generateAIInsights = async (
  attendanceData: AttendanceData,
  period: string
): Promise<{ insights: string; isDemo: boolean }> => {
  const client = getOpenAIClient();

  if (!client) {
    // Return polished demo insights
    return { insights: DEMO_INSIGHTS.summary, isDemo: true };
  }

  try {
    const prompt = `You are an AI attendance analytics expert for GeoShield AI platform.

Analyze the following attendance data and generate a comprehensive, insightful report in markdown format:

Period: ${period}
Total Working Days: ${attendanceData.totalDays}
Present: ${attendanceData.presentDays} days
Late Arrivals: ${attendanceData.lateDays} days
Absent: ${attendanceData.absentDays} days
Suspicious Events: ${attendanceData.suspiciousDays}
Average Check-in Time: ${attendanceData.averageCheckIn}
Top Performer: ${attendanceData.topEmployee}
Department: ${attendanceData.department}

Generate:
1. Executive Summary with key metrics
2. Trend Analysis (patterns, improvements)
3. Anomaly Insights (suspicious activity context)
4. Punctuality Score breakdown
5. Specific actionable recommendations for management
6. Attendance streak highlights
7. AI Prediction for next period

Use emojis, bold text, and clear headings. Make it feel like a premium enterprise analytics report.`;

    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1500,
      temperature: 0.7,
    });

    const insights = completion.choices[0]?.message?.content || DEMO_INSIGHTS.summary;
    return { insights, isDemo: false };
  } catch (err) {
    console.error('OpenAI API error, falling back to demo:', err);
    return { insights: DEMO_INSIGHTS.summary, isDemo: true };
  }
};

export const getOrGenerateInsights = async (
  userId: string | null,
  reportType: 'individual' | 'team' | 'weekly' | 'monthly' = 'monthly'
): Promise<{ data: any; isDemo: boolean; cached: boolean }> => {
  // Check cache (24h TTL)
  const cached = await query(`
    SELECT * FROM ai_reports
    WHERE ($1::uuid IS NULL OR user_id = $1)
      AND report_type = $2
      AND expires_at > NOW()
    ORDER BY generated_at DESC
    LIMIT 1
  `, [userId, reportType]);

  if (cached.rows.length > 0) {
    return {
      data: cached.rows[0].report_data,
      isDemo: cached.rows[0].is_demo,
      cached: true,
    };
  }

  // Gather attendance data
  const statsQuery = userId
    ? `SELECT 
        COUNT(*) FILTER (WHERE date >= NOW() - INTERVAL '30 days') as total_days,
        COUNT(*) FILTER (WHERE status IN ('present', 'late', 'auto_checkout') AND date >= NOW() - INTERVAL '30 days') as present_days,
        COUNT(*) FILTER (WHERE status = 'late' AND date >= NOW() - INTERVAL '30 days') as late_days,
        COUNT(*) FILTER (WHERE status = 'absent' AND date >= NOW() - INTERVAL '30 days') as absent_days,
        COUNT(*) FILTER (WHERE is_suspicious = true AND date >= NOW() - INTERVAL '30 days') as suspicious_days,
        TO_CHAR(AVG(check_in_time::time), 'HH24:MI') as avg_check_in
       FROM attendance WHERE user_id = $1`
    : `SELECT 
        COUNT(*) as total_days,
        COUNT(*) FILTER (WHERE status IN ('present', 'late', 'auto_checkout')) as present_days,
        COUNT(*) FILTER (WHERE status = 'late') as late_days,
        COUNT(*) FILTER (WHERE status = 'absent') as absent_days,
        COUNT(*) FILTER (WHERE is_suspicious = true) as suspicious_days,
        TO_CHAR(AVG(check_in_time::time), 'HH24:MI') as avg_check_in
       FROM attendance WHERE date >= NOW() - INTERVAL '30 days'`;

  const statsRes = await query(statsQuery, userId ? [userId] : []);
  const stats = statsRes.rows[0] || {};

  const attendanceData: AttendanceData = {
    totalDays: parseInt(stats.total_days || '0'),
    presentDays: parseInt(stats.present_days || '0'),
    lateDays: parseInt(stats.late_days || '0'),
    absentDays: parseInt(stats.absent_days || '0'),
    suspiciousDays: parseInt(stats.suspicious_days || '0'),
    averageCheckIn: stats.avg_check_in || '09:00',
    topEmployee: 'Alice Johnson',
    department: 'All Departments',
  };

  const period = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const { insights, isDemo } = await generateAIInsights(attendanceData, period);

  const reportData = {
    insights,
    stats: attendanceData,
    generatedAt: new Date().toISOString(),
    period,
    punctualityScore: attendanceData.totalDays > 0
      ? Math.round(((attendanceData.presentDays - attendanceData.lateDays) / attendanceData.totalDays) * 100)
      : 0,
  };

  // Cache report
  await query(`
    INSERT INTO ai_reports (user_id, report_type, report_data, is_demo, expires_at)
    VALUES ($1, $2, $3, $4, NOW() + INTERVAL '24 hours')
  `, [userId, reportType, JSON.stringify(reportData), isDemo]);

  return { data: reportData, isDemo, cached: false };
};
