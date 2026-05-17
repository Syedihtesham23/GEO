import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Clock, MapPin, CalendarDays, ArrowRight, Activity, Zap } from 'lucide-react';
import { attendanceApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function EmployeeDashboard() {
  const { user } = useAuthStore();

  const { data: todayData, isLoading: todayLoading } = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: async () => {
      const res = await attendanceApi.today();
      return res.data.data.attendance;
    },
  });

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['attendance', 'stats'],
    queryFn: async () => {
      const res = await attendanceApi.stats();
      return res.data.data;
    },
  });

  const getStatusBadge = (status: string) => {
    const map: any = {
      present: <span className="badge-present">Valid Check-in</span>,
      late: <span className="badge-late">Late Arrival</span>,
      suspicious: <span className="badge-suspicious">Review Pending</span>,
      rejected: <span className="badge-rejected">Rejected</span>,
      auto_checkout: <span className="badge-present">Auto Checked-out</span>,
    };
    return map[status] || <span className="badge-absent">Pending</span>;
  };

  if (todayLoading || statsLoading) return <div className="p-8 text-center"><span className="loader" /></div>;

  const hasCheckedIn = !!todayData?.checkInTime;
  const hasCheckedOut = !!todayData?.checkOutTime;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Welcome, {user?.fullName}</h1>
          <p className="text-white/50 text-sm mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        
        {!hasCheckedIn || !hasCheckedOut ? (
          <Link to="/check-in" className="btn-brand flex items-center gap-2 shadow-glow w-full md:w-auto justify-center">
            <MapPin size={18} />
            {hasCheckedIn ? 'Check Out Now' : 'Check In Now'}
            <ArrowRight size={16} />
          </Link>
        ) : (
          <div className="glass-card px-4 py-2 flex items-center gap-2 text-success-400 font-medium text-sm">
            <CheckCircle size={16} /> Day Complete
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="stat-card">
          <div className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-1">Today's Status</div>
          <div className="flex items-center justify-between">
            {todayData ? getStatusBadge(todayData.status) : <span className="text-white/40 text-sm">Not checked in</span>}
            {todayData && <div className="text-sm font-mono text-white/80">{new Date(todayData.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="stat-card">
          <div className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5"><CalendarDays size={14}/> This Month</div>
          <div className="text-3xl font-black text-white">{statsData?.presentCount || 0} <span className="text-sm font-medium text-white/40">/ {statsData?.thisMonthTotal || 0} days</span></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="stat-card">
          <div className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5"><Clock size={14}/> Avg Hours</div>
          <div className="text-3xl font-black text-white">{statsData?.avgWorkingHours || '0.0'}<span className="text-sm font-medium text-white/40">h/day</span></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="stat-card relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-brand opacity-0 group-hover:opacity-10 transition-opacity duration-500" />
          <div className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5"><Activity size={14}/> Punctuality</div>
          <div className="flex items-end gap-2">
            <div className="text-3xl font-black text-success-400">
              {statsData?.thisMonthTotal > 0 ? Math.round((parseInt(statsData.presentCount) / parseInt(statsData.thisMonthTotal)) * 100) : 0}%
            </div>
            <div className="text-sm text-white/40 mb-1">{statsData?.lateCount || 0} late</div>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 glass-card p-6 h-80 flex flex-col items-center justify-center border-dashed">
           <Zap size={40} className="text-brand-500/30 mb-3" />
           <p className="text-white/40 font-medium">Monthly heatmap integration pending...</p>
        </div>
        
        <div className="glass-card p-6 flex flex-col">
          <h3 className="section-title mb-4">Quick Insights</h3>
          <div className="space-y-4 flex-1">
            <div className="p-4 rounded-xl bg-surface-800/50 border border-white/5 flex items-start gap-3">
              <div className="mt-1 w-2 h-2 rounded-full bg-brand-400 shadow-glow flex-shrink-0" />
              <p className="text-sm text-white/70">You usually check in around <strong className="text-white">{statsData?.avgCheckIn || '09:00'}</strong>.</p>
            </div>
            {parseInt(statsData?.lateCount || 0) > 2 && (
              <div className="p-4 rounded-xl bg-warning-500/10 border border-warning-500/20 flex items-start gap-3">
                <div className="mt-1 w-2 h-2 rounded-full bg-warning-400 flex-shrink-0" />
                <p className="text-sm text-warning-200">You've been late {statsData.lateCount} times this month. Try to arrive 15 minutes earlier!</p>
              </div>
            )}
          </div>
          <Link to="/ai-insights" className="mt-4 text-sm text-brand-400 hover:text-brand-300 font-medium flex items-center justify-center gap-1">
            View full AI report <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}

// Inline missing icon
const CheckCircle = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
);
