/**
 * Device Fingerprinting Hook
 * Collects browser/device signals for anti-spoof detection.
 * All data is sent to backend for server-side analysis.
 */
export const getDeviceFingerprint = async (): Promise<{
  fingerprint: string;
  browserInfo: Record<string, any>;
}> => {
  const nav = navigator as any;

  // Canvas fingerprint
  let canvasHash = '';
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('GeoShield🛡️', 2, 15);
    canvasHash = canvas.toDataURL().slice(-50);
  } catch {}

  // WebGL fingerprint
  let webglHash = '';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') as WebGLRenderingContext;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        webglHash = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)?.toString() || '';
      }
    }
  } catch {}

  const browserInfo = {
    userAgent:    navigator.userAgent,
    language:     navigator.language,
    languages:    navigator.languages?.join(','),
    platform:     navigator.platform,
    hardwareConcurrency: navigator.hardwareConcurrency,
    deviceMemory: (nav.deviceMemory) || null,
    pluginCount:  navigator.plugins?.length || 0,
    cookieEnabled: navigator.cookieEnabled,
    doNotTrack:   navigator.doNotTrack,
    webdriver:    nav.webdriver || false,
    touchPoints:  navigator.maxTouchPoints || 0,
    screenWidth:  screen.width,
    screenHeight: screen.height,
    colorDepth:   screen.colorDepth,
    timezone:     Intl.DateTimeFormat().resolvedOptions().timeZone,
    timezoneOffset: new Date().getTimezoneOffset(),
    chromeDevtools: !!(window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__,
    canvasHash,
    webglHash,
    connection:   (nav.connection?.effectiveType) || null,
  };

  // Simple hash of all signals
  const raw = JSON.stringify(browserInfo);
  const fingerprint = Array.from(raw)
    .reduce((acc, char) => ((acc << 5) - acc + char.charCodeAt(0)) | 0, 0)
    .toString(36)
    .replace('-', 'n');

  return { fingerprint, browserInfo };
};
