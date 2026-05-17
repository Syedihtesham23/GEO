import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Filter, Search, ShieldAlert, Check, X, Eye } from 'lucide-react';
import { adminApi } from '../services/api';
import toast from '../utils/toast';
import type { SuspiciousEvent } from '../types';

export default function AuditLogsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [reviewedFilter, setReviewedFilter] = useState('unreviewed'); // 'all', 'reviewed', 'unreviewed'

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'suspicious', page, reviewedFilter],
    queryFn: async () => {
      const res = await adminApi.suspicious({
        page,
        reviewed: reviewedFilter === 'all' ? undefined : reviewedFilter === 'reviewed',
      });
      return res.data.data;
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) => adminApi.reviewSuspicious(id, notes),
    onSuccess: () => {
      toast.success('Event marked as reviewed');
      queryClient.invalidateQueries({ queryKey: ['admin', 'suspicious'] });
    },
    onError: () => toast.error('Failed to review event'),
  });

  const getSeverityColor = (severity: string) => {
    const map: any = {
      low: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
      medium: 'text-warning-400 bg-warning-500/10 border-warning-500/20',
      high: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
      critical: 'text-danger-400 bg-danger-500/10 border-danger-500/20',
    };
    return map[severity] || 'text-white/50 bg-white/5 border-white/10';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <ShieldAlert className="text-orange-400" /> Security Audit Logs
          </h1>
          <p className="text-white/50 text-sm mt-1">Review flagged anomalies and spoofing attempts</p>
        </div>
        
        <div className="flex gap-3">
          <select 
            value={reviewedFilter}
            onChange={(e) => { setReviewedFilter(e.target.value); setPage(1); }}
            className="input-dark py-2 px-3 w-auto text-sm"
          >
            <option value="unreviewed">Action Required</option>
            <option value="reviewed">Already Reviewed</option>
            <option value="all">All Events</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center"><span className="loader mx-auto" /></div>
        ) : data?.events?.length === 0 ? (
          <div className="glass-card p-12 text-center text-white/40">
            <ShieldAlert size={48} className="mx-auto mb-4 opacity-20" />
            No suspicious events found matching criteria.
          </div>
        ) : (
          data?.events?.map((event: SuspiciousEvent) => (
            <div key={event.id} className="glass-card overflow-hidden">
              <div className="p-5 flex flex-col md:flex-row md:items-center gap-4 border-b border-white/5">
                <div className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider border ${getSeverityColor(event.severity)}`}>
                  {event.severity}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-white">{event.description}</div>
                  <div className="text-xs text-white/50 mt-1 flex gap-3">
                    <span>{new Date(event.createdAt).toLocaleString()}</span>
                    <span>•</span>
                    <span>{event.fullName} ({event.employeeId})</span>
                  </div>
                </div>
                
                {!event.isReviewed ? (
                  <button 
                    onClick={() => reviewMutation.mutate({ id: event.id, notes: 'Reviewed by admin' })}
                    disabled={reviewMutation.isPending}
                    className="btn-ghost py-1.5 px-4 text-sm flex items-center gap-2"
                  >
                    <Check size={14} className="text-success-400" /> Mark Reviewed
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-success-400 bg-success-500/10 px-3 py-1.5 rounded-lg">
                    <Check size={14} /> Reviewed
                  </div>
                )}
              </div>
              
              <div className="bg-surface-800/50 p-5">
                <div className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Detection Details</div>
                <div className="font-mono text-sm text-brand-300 bg-surface-900 p-4 rounded-xl border border-white/5 whitespace-pre-wrap">
                  {JSON.stringify(event.details, null, 2)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {data?.total > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/50">Total: {data.total} events</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-ghost py-1 px-3">Prev</button>
            <button onClick={() => setPage(p => p + 1)} disabled={data.events?.length < 20} className="btn-ghost py-1 px-3">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
