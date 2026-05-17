import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Brain, RefreshCw, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { aiApi } from '../services/api';
import toast from '../utils/toast';
import type { AIReport } from '../types';

export default function AIInsightsPage() {
  const queryClient = useQueryClient();
  const [reportType, setReportType] = useState('monthly');

  const { data, isLoading } = useQuery({
    queryKey: ['ai', 'insights', reportType],
    queryFn: async () => (await aiApi.insights(reportType)).data.data,
    staleTime: 5 * 60 * 1000,
  });

  const generateMutation = useMutation({
    mutationFn: () => aiApi.generateReport(reportType),
    onSuccess: () => {
      toast.success('New AI insights generated');
      queryClient.invalidateQueries({ queryKey: ['ai', 'insights', reportType] });
    },
    onError: () => toast.error('Failed to generate insights'),
  });

  if (isLoading) return <div className="p-12 text-center"><Loader2 className="animate-spin mx-auto text-brand-500 mb-4" size={40} /><div className="text-white/60">Analyzing attendance data...</div></div>;

  const report: AIReport = data?.data;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Brain className="text-brand-400" /> AI Insights
          </h1>
          <p className="text-white/50 text-sm mt-1">Smart workforce analytics powered by OpenAI</p>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="input-dark py-2 px-3 w-auto text-sm"
          >
            <option value="weekly">Weekly Report</option>
            <option value="monthly">Monthly Report</option>
            <option value="team">Team Overview</option>
          </select>
          
          <button 
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            className="btn-ghost py-2 flex items-center gap-2"
          >
            {generateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Regenerate
          </button>
        </div>
      </div>

      {data?.isDemo && (
        <div className="p-4 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-start gap-3">
          <Sparkles className="text-brand-400 mt-0.5 flex-shrink-0" size={18} />
          <div>
            <div className="text-sm font-bold text-brand-400 mb-1">Demo Mode Active</div>
            <div className="text-xs text-white/70 leading-relaxed">
              OpenAI API key is not configured in the backend <code className="bg-black/30 px-1 py-0.5 rounded">.env</code>. 
              Showing polished pre-seeded demo insights for hackathon presentation purposes.
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-5 text-center">
          <div className="text-3xl font-black text-white mb-1">{report?.punctualityScore || 0}%</div>
          <div className="text-xs font-semibold text-white/50 uppercase tracking-wider">Punctuality Score</div>
        </div>
        <div className="glass-card p-5 text-center">
          <div className="text-3xl font-black text-white mb-1">{report?.stats?.averageCheckIn || '--:--'}</div>
          <div className="text-xs font-semibold text-white/50 uppercase tracking-wider">Avg Check-in</div>
        </div>
        <div className="glass-card p-5 text-center">
          <div className="text-3xl font-black text-danger-400 mb-1">{report?.stats?.lateDays || 0}</div>
          <div className="text-xs font-semibold text-white/50 uppercase tracking-wider">Total Late Days</div>
        </div>
        <div className="glass-card p-5 text-center">
          <div className="text-3xl font-black text-orange-400 mb-1">{report?.stats?.suspiciousDays || 0}</div>
          <div className="text-xs font-semibold text-white/50 uppercase tracking-wider">Anomalies Detected</div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8">
        <div className="flex items-center gap-2 mb-6 pb-6 border-b border-white/10">
          <Sparkles className="text-brand-400" />
          <h2 className="text-lg font-bold text-white">AI Analysis Report</h2>
          <span className="ml-auto text-xs text-white/40">Generated {new Date(report?.generatedAt || Date.now()).toLocaleString()}</span>
        </div>
        
        <div className="prose prose-invert prose-brand max-w-none ai-report-content">
          <ReactMarkdown>
            {report?.insights || '*No insights generated yet.*'}
          </ReactMarkdown>
        </div>
      </motion.div>
      
      {/* Custom styles for markdown */}
      <style>{`
        .ai-report-content h2 { color: #fff; font-size: 1.25rem; font-weight: 800; margin-top: 1.5rem; margin-bottom: 0.75rem; }
        .ai-report-content h3 { color: #e2e8f0; font-size: 1.1rem; font-weight: 700; margin-top: 1.5rem; margin-bottom: 0.75rem; }
        .ai-report-content p { color: rgba(255,255,255,0.7); line-height: 1.6; margin-bottom: 1rem; }
        .ai-report-content ul { color: rgba(255,255,255,0.7); list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1rem; }
        .ai-report-content li { margin-bottom: 0.5rem; }
        .ai-report-content strong { color: #fff; font-weight: 600; }
      `}</style>
    </div>
  );
}
