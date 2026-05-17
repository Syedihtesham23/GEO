export interface User {
  id: string;
  employeeId: string;
  email: string;
  fullName: string;
  department: string;
  role: 'employee' | 'admin' | 'superadmin';
  avatarUrl?: string;
  isVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Attendance {
  id: string;
  userId: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  checkInLat?: number;
  checkInLng?: number;
  checkOutLat?: number;
  checkOutLng?: number;
  workingHours?: number;
  status: AttendanceStatus;
  isSuspicious: boolean;
  suspiciousReasons?: string[];
  distanceFromOffice?: number;
  ipAddress?: string;
  notes?: string;
  createdAt: string;
  // Joined fields (admin view)
  fullName?: string;
  employeeId?: string;
  department?: string;
  email?: string;
}

export type AttendanceStatus =
  | 'present'
  | 'late'
  | 'absent'
  | 'suspicious'
  | 'rejected'
  | 'auto_checkout'
  | 'pending';

export interface OfficeSettings {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  lateThresholdMinutes: number;
  workStartTime: string;
  workEndTime: string;
  timezone: string;
  wifiSsid?: string;
}

export interface SuspiciousEvent {
  id: string;
  userId: string;
  attendanceId?: string;
  eventType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: Record<string, any>;
  description?: string;
  isReviewed: boolean;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
  // Joined
  fullName?: string;
  employeeId?: string;
  department?: string;
}

export interface AuditLog {
  id: string;
  attendanceId?: string;
  userId: string;
  eventType: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  ipAddress?: string;
  deviceFingerprint?: string;
  userAgent?: string;
  browserInfo?: Record<string, any>;
  suspiciousReasons?: string[];
  distanceFromOffice?: number;
  createdAt: string;
  // Joined
  fullName?: string;
  employeeId?: string;
}

export interface AnalyticsOverview {
  totalEmployees: number;
  checkedInToday: number;
  lateToday: number;
  suspiciousTotal: number;
  presentTotal: number;
  avgWorkingHours: number;
}

export interface DepartmentStats {
  department: string;
  employeeCount: number;
  presentDays: number;
  lateDays: number;
  avgHours: number;
}

export interface DailyTrend {
  date: string;
  present: number;
  late: number;
  suspicious: number;
}

export interface CheckInPayload {
  latitude: number;
  longitude: number;
  accuracy: number;
  deviceFingerprint: string;
  browserInfo: Record<string, any>;
}

export interface GeofenceResult {
  isValid: boolean;
  distanceMeters: number;
  isWithinFence: boolean;
  message: string;
}

export interface AntiSpoofResult {
  isSuspicious: boolean;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  reasons: string[];
  score: number;
}

export interface CheckInResponse {
  success: boolean;
  message: string;
  data: {
    attendance: Attendance;
    geofence: GeofenceResult;
    antiSpoof: AntiSpoofResult;
  };
}

export interface AIReport {
  insights: string;
  stats: {
    totalDays: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    suspiciousDays: number;
    averageCheckIn: string;
  };
  generatedAt: string;
  period: string;
  punctualityScore: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface AttendanceStats {
  thisMonthTotal: string;
  presentCount: string;
  lateCount: string;
  suspiciousCount: string;
  avgWorkingHours: string;
  avgCheckIn: string;
}
