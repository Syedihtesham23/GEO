import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Search, Filter } from 'lucide-react';
import { adminApi } from '../services/api';
import type { Attendance } from '../types';

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [department, setDepartment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'reports', dateRange, department],
    queryFn: async () => {
      const res = await adminApi.reports({
        startDate: dateRange.start || undefined,
        endDate: dateRange.end || undefined,
        department: department || undefined
      });
      return res.data.data.reports;
    },
  });

  const getStatusBadge = (status: string) => {
    const map: any = {
      present: <span className="badge-present">Present</span>,
      late: <span className="badge-late">Late</span>,
      suspicious: <span className="badge-suspicious">Suspicious</span>,
      rejected: <span className="badge-rejected">Rejected</span>,
      auto_checkout: <span className="badge-present">Auto-Out</span>,
    };
    return map[status] || <span className="badge-absent">{status}</span>;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Export Reports</h1>
          <p className="text-white/50 text-sm mt-1">Generate and download attendance reports</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <input 
            type="date" 
            value={dateRange.start}
            onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            className="input-dark py-2 px-3 w-auto"
          />
          <span className="text-white/30 self-center">to</span>
          <input 
            type="date" 
            value={dateRange.end}
            onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            className="input-dark py-2 px-3 w-auto"
          />
          
          <select 
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="input-dark py-2 px-3 w-auto"
          >
            <option value="">All Departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Design">Design</option>
            <option value="Marketing">Marketing</option>
            <option value="HR">HR</option>
          </select>

          <button className="btn-brand py-2 flex items-center gap-2">
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-white/50 uppercase bg-surface-800/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-semibold">Employee</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">In / Out</th>
                <th className="px-6 py-4 font-semibold">Hours</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center"><span className="loader mx-auto" /></td></tr>
              ) : data?.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-white/40">No records found for this criteria</td></tr>
              ) : (
                data?.map((record: Attendance) => (
                  <tr key={record.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-white">{record.fullName}</div>
                      <div className="text-xs text-white/50">{record.department} • {record.employeeId}</div>
                    </td>
                    <td className="px-6 py-4 font-medium text-white/80">
                      {new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(record.status)}</td>
                    <td className="px-6 py-4 text-white/80 font-mono text-xs">
                      {record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                      <br/>
                      {record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                    </td>
                    <td className="px-6 py-4 font-mono font-medium text-brand-400">{record.workingHours ? `${record.workingHours}h` : '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
