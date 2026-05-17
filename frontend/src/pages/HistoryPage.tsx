import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Search, Filter, Calendar as CalendarIcon, Clock, MapPin } from 'lucide-react';
import { attendanceApi } from '../services/api';
import type { Attendance } from '../types';

export default function HistoryPage() {
  const [page, setPage] = useState(1);
  const [month, setMonth] = useState(''); // YYYY-MM format

  const { data, isLoading } = useQuery({
    queryKey: ['attendance', 'history', page, month],
    queryFn: async () => {
      const res = await attendanceApi.history({ page, month: month || undefined });
      return res.data.data;
    },
  });

  const getStatusBadge = (status: string) => {
    const map: any = {
      present: <span className="badge-present">Present</span>,
      late: <span className="badge-late">Late</span>,
      suspicious: <span className="badge-suspicious">Flagged</span>,
      rejected: <span className="badge-rejected">Rejected</span>,
      auto_checkout: <span className="badge-present">Auto-Out</span>,
    };
    return map[status] || <span className="badge-absent">{status}</span>;
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Attendance History</h1>
          <p className="text-white/50 text-sm mt-1">View your past check-ins and performance</p>
        </div>
        
        <div className="flex gap-3">
          <input 
            type="month" 
            value={month}
            onChange={(e) => { setMonth(e.target.value); setPage(1); }}
            className="input-dark py-2 px-3 w-auto"
          />
          <button className="btn-ghost py-2 flex items-center gap-2">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-white/50 uppercase bg-surface-800/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Check In</th>
                <th className="px-6 py-4 font-semibold">Check Out</th>
                <th className="px-6 py-4 font-semibold">Hours</th>
                <th className="px-6 py-4 font-semibold">Location</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center"><span className="loader mx-auto" /></td></tr>
              ) : data?.attendance?.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-white/40">No records found</td></tr>
              ) : (
                data?.attendance?.map((record: Attendance) => (
                  <tr key={record.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                      <CalendarIcon size={14} className="text-white/40" />
                      {new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(record.status)}</td>
                    <td className="px-6 py-4 text-white/80 font-mono">{formatTime(record.checkInTime)}</td>
                    <td className="px-6 py-4 text-white/80 font-mono">{formatTime(record.checkOutTime)}</td>
                    <td className="px-6 py-4 font-mono font-medium text-brand-400">{record.workingHours ? `${record.workingHours}h` : '-'}</td>
                    <td className="px-6 py-4">
                      {record.distanceFromOffice !== undefined && record.distanceFromOffice !== null ? (
                        <div className="flex items-center gap-1.5 text-white/60 text-xs">
                          <MapPin size={12} className={record.distanceFromOffice <= 150 ? 'text-success-400' : 'text-danger-400'} />
                          {Math.round(record.distanceFromOffice)}m away
                        </div>
                      ) : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data?.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-sm text-white/50">
              Page <span className="font-semibold text-white">{data.page}</span> of <span className="font-semibold text-white">{data.totalPages}</span>
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg bg-surface-700 hover:bg-surface-600 disabled:opacity-50 text-sm transition-colors"
              >
                Previous
              </button>
              <button 
                onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                className="px-3 py-1.5 rounded-lg bg-surface-700 hover:bg-surface-600 disabled:opacity-50 text-sm transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
