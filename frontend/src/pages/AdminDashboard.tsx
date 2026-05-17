import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, AlertTriangle, Clock, Activity, ArrowUpRight, Search } from 'lucide-react';
import io from 'socket.io-client';
import { adminApi } from '../services/api';
import toast from '../utils/toast';
import type { Attendance, AnalyticsOverview } from '../types';

export default function AdminDashboard() {
  const [liveAttendance, setLiveAttendance] = useState<Attendance[]>([]);

  // Analytics query
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: async () => (await adminApi.analytics(7)).data.data.overview as AnalyticsOverview,
  });

  // Today's attendance query
  const { data: todayData, isLoading: todayLoading } = useQuery({
    queryKey: ['admin', 'today'],
    queryFn: async () => {
      const res = await adminApi.todayAll();
      setLiveAttendance(res.data.data.attendance);
      return res.data.data.attendance;
    },
    refetchOnWindowFocus: false,
  });

  // Socket.IO for Live Updates
  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: { token: localStorage.getItem('accessToken') },
    });

    socket.on('attendance:update', (data: any) => {
      const { type, attendance, user, antiSpoof } = data;
      
      setLiveAttendance((prev) => {
        const existingIdx = prev.findIndex(a => a.userId === attendance.userId);
        const enriched = { ...attendance, fullName: user?.full_name, department: user?.department };
        
        if (existingIdx >= 0) {
          const newArr = [...prev];
          newArr[existingIdx] = enriched;
          return newArr;
        }
        return [enriched, ...prev];
      });

      if (type === 'check_in') {
        if (antiSpoof?.isSuspicious) {
          toast.warning(`Suspicious check-in by ${user?.full_name}`);
        } else {
          toast.success(`${user?.full_name} checked in`);
        }
      }
    });

    return () => { socket.disconnect(); };
  }, []);

  const StatCard = ({ title, value, subtitle, icon: Icon, colorClass }: any) => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="stat-card">
      <div className="flex justify-between items-start mb-2">
        <div className="text-white/50 text-xs font-semibold uppercase tracking-wider">{title}</div>
        <div className={`p-2 rounded-xl bg-surface-600/50 ${colorClass}`}><Icon size={18} /></div>
      </div>
      <div className="text-3xl font-black text-white">{value}</div>
      {subtitle && <div className="text-xs text-white/40 mt-1">{subtitle}</div>}
    </motion.div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-3">
            Admin Command Center
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-danger-500/10 text-danger-400 text-xs font-bold uppercase tracking-wider border border-danger-500/20">
              <span className="live-dot" /> Live
            </span>
          </h1>
          <p className="text-white/50 text-sm mt-1">Real-time attendance intelligence</p>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Employees" value={analytics?.totalEmployees || 0} icon={Users} colorClass="text-brand-400" />
        <StatCard title="Present Today" value={analytics?.checkedInToday || 0} subtitle={`${analytics?.totalEmployees ? Math.round((analytics.checkedInToday / analytics.totalEmployees) * 100) : 0}% of workforce`} icon={Activity} colorClass="text-success-400" />
        <StatCard title="Late Arrivals" value={analytics?.lateToday || 0} icon={Clock} colorClass="text-warning-400" />
        <StatCard title="Anomalies (7d)" value={analytics?.suspiciousTotal || 0} subtitle="Requires review" icon={AlertTriangle} colorClass="text-orange-400" />
      </div>

      {/* Live Feed */}
      <div className="glass-card flex flex-col h-[500px]">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="font-bold text-white">Live Attendance Feed</h3>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input type="text" placeholder="Search employees..." className="input-dark py-1.5 pl-9 text-sm" />
          </div>
        </div>
        
        <div className="flex-1 overflow-auto p-4 space-y-3">
          {todayLoading ? (
            <div className="flex justify-center py-10"><span className="loader" /></div>
          ) : liveAttendance.length === 0 ? (
            <div className="text-center py-10 text-white/40">No activity today</div>
          ) : (
            liveAttendance.map((record) => (
              <motion.div 
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                key={record.id} 
                className="p-4 rounded-xl bg-surface-800/50 border border-white/5 flex items-center gap-4 hover:bg-surface-700/50 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-brand flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {record.fullName?.charAt(0) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white flex items-center gap-2">
                    {record.fullName}
                    {record.isSuspicious && <AlertTriangle size={14} className="text-orange-400" />}
                  </div>
                  <div className="text-xs text-white/50">{record.department}</div>
                </div>
                
                <div className="text-right">
                  <div className="text-sm font-mono text-white/80">
                    {record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                    {record.checkOutTime && <span className="text-white/40"> → {new Date(record.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
                  </div>
                  <div className="mt-1">
                    {record.status === 'present' ? <span className="text-xs text-success-400 font-medium">Present</span> :
                     record.status === 'late' ? <span className="text-xs text-warning-400 font-medium">Late</span> :
                     record.status === 'suspicious' ? <span className="text-xs text-orange-400 font-medium">Suspicious</span> :
                     <span className="text-xs text-white/40 uppercase">{record.status}</span>}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
