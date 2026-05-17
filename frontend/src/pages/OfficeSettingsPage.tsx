import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapContainer, TileLayer, Circle, Marker, useMapEvents } from 'react-leaflet';
import { Save, Loader2, MapPin } from 'lucide-react';
import { settingsApi } from '../services/api';
import toast from '../utils/toast';

// Click handler to update office coordinates on map click
function MapClickHandler({ setPos }: { setPos: (p: {lat: number, lng: number}) => void }) {
  useMapEvents({
    click(e) { setPos({ lat: e.latlng.lat, lng: e.latlng.lng }); },
  });
  return null;
}

export default function OfficeSettingsPage() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: 'Main Office', latitude: 28.6139, longitude: 77.2090,
    radiusMeters: 100, lateThresholdMinutes: 15,
  });

  const { isLoading } = useQuery({
    queryKey: ['settings', 'office'],
    queryFn: async () => {
      const res = await settingsApi.getOffice();
      if (res.data.data.settings) {
        const s = res.data.data.settings;
        setFormData({
          name: s.name, latitude: parseFloat(s.latitude), longitude: parseFloat(s.longitude),
          radiusMeters: s.radius_meters, lateThresholdMinutes: s.late_threshold_minutes,
        });
      }
      return res.data.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => settingsApi.updateOffice(data),
    onSuccess: () => {
      toast.success('Office settings updated');
      queryClient.invalidateQueries({ queryKey: ['settings', 'office'] });
    },
    onError: () => toast.error('Failed to update settings'),
  });

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto text-brand-500" /></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Geofence Configuration</h1>
        <p className="text-white/50 text-sm mt-1">Define the strict perimeter for valid employee check-ins</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="glass-card p-6 space-y-5 h-fit">
          <div>
            <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Office Name</label>
            <input type="text" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} className="input-dark" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Latitude</label>
              <input type="number" step="0.000001" value={formData.latitude} onChange={e => setFormData(f => ({ ...f, latitude: parseFloat(e.target.value) }))} className="input-dark font-mono text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Longitude</label>
              <input type="number" step="0.000001" value={formData.longitude} onChange={e => setFormData(f => ({ ...f, longitude: parseFloat(e.target.value) }))} className="input-dark font-mono text-sm" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 flex justify-between">
              <span>Radius (Meters)</span>
              <span className="text-brand-400">{formData.radiusMeters}m</span>
            </label>
            <input type="range" min="10" max="1000" step="10" value={formData.radiusMeters} onChange={e => setFormData(f => ({ ...f, radiusMeters: parseInt(e.target.value) }))} className="w-full accent-brand-500" />
            <p className="text-xs text-white/40 mt-1">Strict boundary enforced by Haversine formula on backend.</p>
          </div>

          <div>
            <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Late Threshold (Mins)</label>
            <input type="number" value={formData.lateThresholdMinutes} onChange={e => setFormData(f => ({ ...f, lateThresholdMinutes: parseInt(e.target.value) }))} className="input-dark" />
          </div>

          <button 
            onClick={() => updateMutation.mutate(formData)}
            disabled={updateMutation.isPending}
            className="btn-brand w-full flex items-center justify-center gap-2 mt-4"
          >
            {updateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <><Save size={16} /> Save Configuration</>}
          </button>
        </div>

        {/* Map Preview */}
        <div className="lg:col-span-2 glass-card overflow-hidden min-h-[400px] relative">
          <div className="absolute top-4 left-4 z-[400] bg-surface-900/80 backdrop-blur-md px-3 py-2 rounded-lg border border-white/10 text-xs text-white shadow-card flex items-center gap-2">
            <MapPin size={14} className="text-brand-400" /> Click anywhere on map to move office center
          </div>
          <MapContainer center={[formData.latitude, formData.longitude]} zoom={16} className="h-full w-full">
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            <MapClickHandler setPos={({ lat, lng }) => setFormData(f => ({ ...f, latitude: lat, longitude: lng }))} />
            <Circle
              center={[formData.latitude, formData.longitude]}
              radius={formData.radiusMeters}
              pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.2, weight: 2 }}
            />
            <Marker position={[formData.latitude, formData.longitude]} />
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
