import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Circle, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Loader2, MapPin, ShieldCheck, AlertTriangle, Fingerprint, Crosshair, ArrowLeft, Navigation } from 'lucide-react';
import { attendanceApi, settingsApi, demoApi } from '../services/api';
import { useGeolocation } from '../hooks/useGeolocation';
import { getDeviceFingerprint } from '../utils/deviceFingerprint';
import toast from '../utils/toast';
import 'leaflet/dist/leaflet.css';

// Fix leaflet icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Component to recenter map
function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], 17); }, [lat, lng, map]);
  return null;
}

export default function CheckInPage() {
  const [checkingIn, setCheckingIn] = useState(false);
  const [scanStep, setScanStep] = useState<string | null>(null);
  const [scenarioMode, setScenarioMode] = useState(false);
  const queryClient = useQueryClient();
  const geo = useGeolocation();

  const { data: office, isLoading: officeLoading } = useQuery({
    queryKey: ['settings', 'office'],
    queryFn: async () => (await settingsApi.getOffice()).data.data.settings,
  });

  const { data: today, isLoading: todayLoading } = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: async () => (await attendanceApi.today()).data.data.attendance,
  });

  useEffect(() => {
    geo.getPosition().catch(() => {});
  }, []);

  const handleCheckIn = async (isDemo = false, demoScenario?: 'valid_checkin' | 'rejected_checkin' | 'suspicious_checkin') => {
    setCheckingIn(true);
    
    try {
      if (isDemo && demoScenario) {
        setScanStep('Simulating ' + demoScenario.replace('_', ' '));
        await new Promise(r => setTimeout(r, 1500));
        const res = await demoApi.scenario(demoScenario);
        toast.success(res.data.message);
        queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] });
        return;
      }

      setScanStep('Acquiring high-precision GPS...');
      const pos = await geo.getPosition();
      
      setScanStep('Analyzing device fingerprint...');
      const fingerprintData = await getDeviceFingerprint();
      
      setScanStep('Verifying server-side geofence...');
      const payload = {
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracy: pos.accuracy,
        deviceFingerprint: fingerprintData.fingerprint,
        browserInfo: fingerprintData.browserInfo,
      };

      const res = await attendanceApi.checkIn(payload);
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] });

    } catch (err: any) {
      if (err.response?.status === 403) {
        toast.error(err.response.data.message || 'Check-in rejected: Outside geofence');
      } else {
        toast.error(err.response?.data?.message || err.error || 'Check-in failed');
      }
    } finally {
      setCheckingIn(false);
      setScanStep(null);
    }
  };

  const handleCheckOut = async () => {
    setCheckingIn(true);
    try {
      setScanStep('Acquiring location for check-out...');
      const pos = await geo.getPosition();
      const res = await attendanceApi.checkOut({ latitude: pos.latitude, longitude: pos.longitude, accuracy: pos.accuracy });
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    } finally {
      setCheckingIn(false);
      setScanStep(null);
    }
  };

  if (officeLoading || todayLoading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto text-brand-500" size={32} /></div>;

  const hasCheckedIn = !!today?.checkInTime;
  const hasCheckedOut = !!today?.checkOutTime;

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-black text-white">Geofence Check-In</h1>
          <p className="text-white/50 text-sm">{hasCheckedIn && !hasCheckedOut ? "You are currently checked in" : "Position yourself within the office zone"}</p>
        </div>
        <button onClick={() => setScenarioMode(!scenarioMode)} className="btn-ghost text-xs py-1.5 px-3">
          {scenarioMode ? 'Exit Demo Scenarios' : 'Demo Mode'}
        </button>
      </div>

      <div className="flex-1 glass-card overflow-hidden flex flex-col md:flex-row relative">
        
        {/* Map Area */}
        <div className="flex-1 relative z-0 min-h-[300px]">
          {geo.error && !scenarioMode ? (
            <div className="absolute inset-0 bg-surface-800/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-6 text-center">
              <AlertTriangle size={48} className="text-warning-500 mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">Location Access Denied</h3>
              <p className="text-white/60 mb-6 max-w-md">{geo.error}</p>
              <button onClick={() => geo.getPosition()} className="btn-brand">Retry Location</button>
            </div>
          ) : (
            <MapContainer 
              center={[office?.latitude || 28.6139, office?.longitude || 77.2090]} 
              zoom={17} 
              className="h-full w-full"
              zoomControl={false}
              dragging={false}
            >
              <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
              {office && (
                <>
                  {/* Geofence Area */}
                  <Circle
                    center={[office.latitude, office.longitude]}
                    radius={office.radiusMeters}
                    pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.1, weight: 2 }}
                  />
                  {/* Office Marker */}
                  <Marker position={[office.latitude, office.longitude]} opacity={0.5} />
                </>
              )}
              {/* User Live Marker */}
              {geo.latitude && geo.longitude && !scenarioMode && (
                <>
                  <RecenterMap lat={geo.latitude} lng={geo.longitude} />
                  <Circle center={[geo.latitude, geo.longitude]} radius={geo.accuracy || 10} pathOptions={{ color: '#22c55e', stroke: false, fillOpacity: 0.15 }} />
                  <Marker position={[geo.latitude, geo.longitude]} />
                </>
              )}
            </MapContainer>
          )}

          {/* Scanning Overlay */}
          <AnimatePresence>
            {checkingIn && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-surface-900/80 backdrop-blur-sm z-[400] flex flex-col items-center justify-center border-brand-500/30 border-2">
                <div className="scan-line" />
                <div className="relative">
                  <Fingerprint size={64} className="text-brand-500 animate-pulse" />
                  <div className="absolute inset-0 border-4 border-t-brand-400 border-r-transparent border-b-brand-400 border-l-transparent rounded-full animate-spin" />
                </div>
                <p className="text-brand-400 font-mono mt-6 text-sm tracking-widest uppercase">{scanStep}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action Panel */}
        <div className="w-full md:w-80 bg-surface-800 border-l border-white/5 p-6 flex flex-col relative z-10">
          
          {scenarioMode ? (
            <div className="space-y-3 flex-1">
              <h3 className="text-sm font-bold text-brand-400 uppercase tracking-wider mb-4">🎯 Demo Scenarios</h3>
              <button disabled={checkingIn} onClick={() => handleCheckIn(true, 'valid_checkin')} className="w-full text-left p-3 rounded-xl bg-success-500/10 border border-success-500/20 hover:bg-success-500/20 transition-colors">
                <div className="font-bold text-success-400 mb-1">1. Valid Check-in</div>
                <div className="text-xs text-white/50">Simulates user perfectly inside geofence</div>
              </button>
              <button disabled={checkingIn} onClick={() => handleCheckIn(true, 'rejected_checkin')} className="w-full text-left p-3 rounded-xl bg-danger-500/10 border border-danger-500/20 hover:bg-danger-500/20 transition-colors">
                <div className="font-bold text-danger-400 mb-1">2. Outside Geofence</div>
                <div className="text-xs text-white/50">Simulates user 800m away, rejected server-side</div>
              </button>
              <button disabled={checkingIn} onClick={() => handleCheckIn(true, 'suspicious_checkin')} className="w-full text-left p-3 rounded-xl bg-warning-500/10 border border-warning-500/20 hover:bg-warning-500/20 transition-colors">
                <div className="font-bold text-warning-400 mb-1">3. Spoofing Attack</div>
                <div className="text-xs text-white/50">Simulates Mock GPS & VPN active</div>
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1">
                <div className="mb-6">
                  <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Location Status</div>
                  {geo.loading ? (
                    <div className="flex items-center gap-2 text-brand-400 text-sm"><Loader2 size={16} className="animate-spin" /> Acquiring GPS...</div>
                  ) : geo.latitude ? (
                    <div className="flex items-center gap-2 text-success-400 text-sm"><Crosshair size={16} /> GPS Locked ({Math.round(geo.accuracy || 0)}m precision)</div>
                  ) : (
                    <div className="text-white/40 text-sm">Waiting for location...</div>
                  )}
                </div>

                <div className="mb-6">
                  <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Today's Record</div>
                  {hasCheckedIn ? (
                    <div className="p-3 rounded-xl bg-surface-700 border border-white/5 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-white/60">In:</span>
                        <span className="text-white font-mono">{new Date(today.checkInTime!).toLocaleTimeString()}</span>
                      </div>
                      {hasCheckedOut && (
                        <div className="flex justify-between text-sm pt-2 border-t border-white/5">
                          <span className="text-white/60">Out:</span>
                          <span className="text-white font-mono">{new Date(today.checkOutTime!).toLocaleTimeString()}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-white/40 text-sm italic">Not checked in yet</div>
                  )}
                </div>
              </div>

              {hasCheckedOut ? (
                <div className="p-4 rounded-xl bg-success-500/10 border border-success-500/20 text-center">
                  <ShieldCheck size={32} className="text-success-400 mx-auto mb-2" />
                  <div className="font-bold text-success-400">Shift Completed</div>
                </div>
              ) : hasCheckedIn ? (
                <button 
                  onClick={() => handleCheckOut()}
                  disabled={checkingIn || !geo.latitude}
                  className="btn-brand bg-gradient-to-r from-warning-500 to-danger-500 hover:shadow-glow-red w-full py-4 text-lg"
                >
                  Confirm Check-Out
                </button>
              ) : (
                <button 
                  onClick={() => handleCheckIn()}
                  disabled={checkingIn || !geo.latitude}
                  className="btn-brand w-full py-4 text-lg flex flex-col items-center gap-1"
                >
                  <span>Verify & Check-In</span>
                  <span className="text-[10px] font-normal opacity-70">Anti-Spoof Protection Active</span>
                </button>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}
