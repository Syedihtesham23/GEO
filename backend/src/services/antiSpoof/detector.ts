import axios from 'axios';
import { haversineDistance, calculateSpeed, validateCoordinates } from '../geofence/haversine';
import { query } from '../../config/database';
import { config } from '../../config';

export interface AntiSpoofResult {
  isSuspicious: boolean;
  reasons: string[];
  score: number; // 0-100, higher = more suspicious
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface CheckInPayload {
  userId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  ipAddress: string;
  userAgent: string;
  deviceFingerprint: string;
  browserInfo: Record<string, any>;
}

/**
 * Full Anti-Spoof Detection Pipeline
 * 8-point verification system
 */
export const runAntiSpoofChecks = async (payload: CheckInPayload): Promise<AntiSpoofResult> => {
  const reasons: string[] = [];
  let score = 0;

  // 1. GPS Accuracy Validation
  const accuracyResult = checkGpsAccuracy(payload.accuracy);
  if (accuracyResult) {
    reasons.push(accuracyResult);
    score += 25;
  }

  // 2. Mock GPS Detection (perfect accuracy)
  if (payload.accuracy === 0 || payload.accuracy === 1) {
    reasons.push('Mock GPS detected: perfect accuracy suggests GPS spoofing app');
    score += 40;
  }

  // 3. Coordinate Plausibility
  if (!validateCoordinates(payload.latitude, payload.longitude)) {
    reasons.push('Invalid GPS coordinates detected');
    score += 50;
  }

  // 4. Suspicious Repeated Coordinates
  const repeatedCoordsResult = await checkRepeatedCoordinates(
    payload.userId, payload.latitude, payload.longitude
  );
  if (repeatedCoordsResult) {
    reasons.push(repeatedCoordsResult);
    score += 20;
  }

  // 5. Impossible Travel Detection
  const travelResult = await checkImpossibleTravel(payload.userId, payload.latitude, payload.longitude);
  if (travelResult) {
    reasons.push(travelResult);
    score += 45;
  }

  // 6. VPN/Proxy Detection
  const vpnResult = await checkVpnProxy(payload.ipAddress);
  if (vpnResult) {
    reasons.push(vpnResult);
    score += 30;
  }

  // 7. Browser Tampering Detection
  const browserResult = checkBrowserTampering(payload.browserInfo, payload.userAgent);
  if (browserResult) {
    reasons.push(browserResult);
    score += 35;
  }

  // 8. Emulator/Bot Detection
  const emulatorResult = checkEmulatorSignals(payload.userAgent, payload.browserInfo);
  if (emulatorResult) {
    reasons.push(emulatorResult);
    score += 40;
  }

  const riskLevel =
    score >= 70 ? 'critical' :
    score >= 50 ? 'high' :
    score >= 25 ? 'medium' : 'low';

  return {
    isSuspicious: score >= 25,
    reasons,
    score: Math.min(score, 100),
    riskLevel,
  };
};

/**
 * Check 1: GPS Accuracy Validation
 */
function checkGpsAccuracy(accuracy: number): string | null {
  if (accuracy > 500) {
    return `GPS accuracy too low (${accuracy}m) — location cannot be reliably determined`;
  }
  if (accuracy > 200) {
    return `Poor GPS accuracy (${accuracy}m) — location may be inaccurate`;
  }
  return null;
}

/**
 * Check 2: Suspicious Repeated Coordinates
 */
async function checkRepeatedCoordinates(
  userId: string,
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const result = await query(`
      SELECT COUNT(*) as count
      FROM attendance_logs
      WHERE user_id = $1
        AND ABS(latitude - $2) < 0.0001
        AND ABS(longitude - $3) < 0.0001
        AND created_at > NOW() - INTERVAL '7 days'
    `, [userId, lat, lng]);

    const count = parseInt(result.rows[0]?.count || '0');
    if (count >= 5) {
      return `Suspicious: Exact same coordinates used ${count} times in last 7 days`;
    }
  } catch (_) {}
  return null;
}

/**
 * Check 3: Impossible Travel Detection (velocity anomaly)
 */
async function checkImpossibleTravel(
  userId: string,
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const result = await query(`
      SELECT latitude, longitude, created_at
      FROM attendance_logs
      WHERE user_id = $1
        AND event_type IN ('check_in', 'check_out')
        AND latitude IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 1
    `, [userId]);

    if (result.rows.length === 0) return null;

    const last = result.rows[0];
    const speedKmh = calculateSpeed(
      parseFloat(last.latitude),
      parseFloat(last.longitude),
      new Date(last.created_at),
      lat,
      lng,
      new Date()
    );

    // Max realistic travel speed: 900 km/h (commercial flight)
    if (speedKmh > 900 && speedKmh !== Infinity) {
      return `Impossible travel detected: ${Math.round(speedKmh)} km/h between check-ins`;
    }
  } catch (_) {}
  return null;
}

/**
 * Check 4: VPN/Proxy Detection via IP reputation
 */
async function checkVpnProxy(ipAddress: string): Promise<string | null> {
  // Skip for private/local IPs
  if (
    ipAddress.startsWith('192.168.') ||
    ipAddress.startsWith('10.') ||
    ipAddress.startsWith('172.') ||
    ipAddress === '127.0.0.1' ||
    ipAddress === '::1'
  ) {
    return null;
  }

  try {
    if (config.ipinfoToken) {
      const response = await axios.get(
        `https://ipinfo.io/${ipAddress}?token=${config.ipinfoToken}`,
        { timeout: 3000 }
      );
      const data = response.data;
      if (data.privacy?.vpn || data.privacy?.proxy || data.privacy?.tor) {
        return `VPN/Proxy detected (IP: ${ipAddress})`;
      }
    } else {
      // Heuristic: check for known VPN IP ranges (simplified)
      const vpnRanges = ['10.8.', '172.16.', '10.0.'];
      if (vpnRanges.some(r => ipAddress.startsWith(r))) {
        return `Possible VPN/tunnel detected (IP: ${ipAddress})`;
      }
    }
  } catch (_) {
    // Don't fail on network errors
  }
  return null;
}

/**
 * Check 5: Browser Tampering Detection
 */
function checkBrowserTampering(
  browserInfo: Record<string, any>,
  userAgent: string
): string | null {
  // Check webdriver flag (automation tools like Selenium)
  if (browserInfo?.webdriver === true) {
    return 'Browser automation detected (webdriver flag set)';
  }

  // Check for headless browser signatures
  if (userAgent.toLowerCase().includes('headless') || userAgent.toLowerCase().includes('phantomjs')) {
    return 'Headless browser detected in user agent';
  }

  // Check for no plugins (all real browsers have some plugins)
  if (browserInfo?.pluginCount === 0 && !userAgent.includes('Mobile')) {
    return 'No browser plugins detected — possible automated browser';
  }

  // Check for Chrome DevTools protocol
  if (browserInfo?.chromeDevtools === true) {
    return 'Chrome DevTools open during check-in — possible coordinate manipulation';
  }

  return null;
}

/**
 * Check 6: Emulator/Bot Detection
 */
function checkEmulatorSignals(
  userAgent: string,
  browserInfo: Record<string, any>
): string | null {
  const ua = userAgent.toLowerCase();

  const emulatorSignals = [
    'android sdk built for x86',
    'generic_x86',
    'emulator',
    'genymotion',
    'bluestacks',
    'nox',
    'memu',
    'ldplayer',
  ];

  for (const signal of emulatorSignals) {
    if (ua.includes(signal)) {
      return `Android emulator detected in user agent: ${signal}`;
    }
  }

  // Check for touch events inconsistency (desktop pretending to be mobile)
  if (browserInfo?.touchPoints === 0 && ua.includes('mobile')) {
    return 'Touch point mismatch — desktop device masquerading as mobile';
  }

  return null;
}
