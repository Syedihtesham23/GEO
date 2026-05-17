import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Mail, ArrowRight, Shield } from 'lucide-react';
import { authApi } from '../services/api';
import toast from '../utils/toast';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
});

export default function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ email }: { email: string }) => {
    setLoading(true);
    try {
      const res = await authApi.sendOtp(email);
      const data = res.data;
      // Pass email + potential demo OTP to OTP page
      navigate('/otp', { state: { email, demoMode: data.demoMode, demoOtp: data.otp } });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white mb-1">Welcome back</h1>
        <p className="text-white/50 text-sm">Enter your email to receive a secure login code</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">
            Work Email
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              {...register('email')}
              type="email"
              placeholder="you@company.com"
              className="input-dark pl-10"
              autoComplete="email"
            />
          </div>
          {errors.email && <p className="text-danger-400 text-xs mt-1">{errors.email.message}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn-brand w-full flex items-center justify-center gap-2 mt-2">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <><Shield size={16} /> Send OTP<ArrowRight size={16} /></>}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex-1 h-px bg-white/5" />
        <span className="text-white/30 text-xs">or</span>
        <div className="flex-1 h-px bg-white/5" />
      </div>

      <p className="text-center text-sm text-white/50 mt-4">
        No account?{' '}
        <Link to="/register" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
          Register now
        </Link>
      </p>

      {/* Demo credentials */}
      <div className="mt-5 p-3 rounded-xl bg-surface-600/30 border border-white/5 text-xs text-white/40 space-y-1">
        <div className="font-semibold text-white/60 mb-1">🎯 Demo Accounts</div>
        <div>👑 Admin: <span className="text-brand-400 font-mono">admin@geoshield.ai</span></div>
        <div>👤 Employee: <span className="text-cyber-400 font-mono">alice@geoshield.ai</span></div>
      </div>
    </motion.div>
  );
}
