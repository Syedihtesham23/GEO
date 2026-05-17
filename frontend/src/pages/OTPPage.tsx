import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, RefreshCw, CheckCircle, Eye } from 'lucide-react';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from '../utils/toast';

export default function OTPPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const { email, demoMode, demoOtp } = (location.state || {}) as any;

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [showDemoOtp, setShowDemoOtp] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => setResendTimer((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  // Redirect if no email
  useEffect(() => {
    if (!email) navigate('/login');
  }, [email, navigate]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) inputs.current[index + 1]?.focus();
    if (newOtp.every((d) => d !== '') && newOtp.join('').length === 6) {
      submitOtp(newOtp.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (paste.length === 6) {
      setOtp(paste.split(''));
      submitOtp(paste);
    }
  };

  const submitOtp = async (code: string) => {
    setLoading(true);
    try {
      const res = await authApi.verifyOtp(email, code);
      const { accessToken, refreshToken, user } = res.data.data;
      setAuth(user, accessToken, refreshToken);
      toast.success('Welcome back, ' + user.fullName + '!');
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
      setOtp(['', '', '', '', '', '']);
      inputs.current[0]?.focus();
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    try {
      await authApi.sendOtp(email);
      setResendTimer(60);
      toast.success('New OTP sent!');
    } catch { toast.error('Failed to resend OTP'); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8">
      <div className="text-center mb-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-brand flex items-center justify-center text-3xl mx-auto mb-4 shadow-glow animate-pulse-slow">
          🔐
        </div>
        <h1 className="text-2xl font-black text-white mb-2">Enter Verification Code</h1>
        <p className="text-white/50 text-sm">
          {demoMode ? 'Demo mode: OTP shown below' : `Sent to ${email}`}
        </p>
      </div>

      {/* Demo OTP Display */}
      {demoMode && demoOtp && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6 p-4 rounded-xl bg-brand-500/10 border border-brand-500/30"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-brand-400 uppercase tracking-wider mb-1">
                🎯 Demo OTP Mode
              </div>
              <div className={`font-mono text-2xl font-black tracking-widest text-white ${showDemoOtp ? '' : 'blur-sm select-none'}`}>
                {demoOtp}
              </div>
            </div>
            <button
              onClick={() => { setShowDemoOtp(true); setOtp(demoOtp.split('')); }}
              className="p-2 rounded-lg bg-brand-500/20 hover:bg-brand-500/30 text-brand-400 transition-colors"
            >
              <Eye size={16} />
            </button>
          </div>
        </motion.div>
      )}

      {/* OTP Input Grid */}
      <div className="flex gap-2.5 justify-center mb-6" onPaste={handlePaste}>
        {otp.map((digit, i) => (
          <motion.input
            key={i}
            ref={(el) => { inputs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.05 }}
            className={`w-12 h-14 text-center text-xl font-black rounded-xl border outline-none transition-all duration-200
              ${digit
                ? 'bg-brand-500/20 border-brand-500 text-white shadow-glow'
                : 'bg-surface-600/50 border-white/10 text-white focus:border-brand-500 focus:bg-surface-600/70'
              }`}
          />
        ))}
      </div>

      {/* Submit Button */}
      <button
        onClick={() => submitOtp(otp.join(''))}
        disabled={loading || otp.some((d) => !d)}
        className="btn-brand w-full flex items-center justify-center gap-2"
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <><CheckCircle size={16} /> Verify & Sign In</>
        )}
      </button>

      {/* Resend */}
      <div className="mt-4 text-center">
        {resendTimer > 0 ? (
          <p className="text-white/40 text-sm">
            Resend in <span className="text-brand-400 font-mono">{resendTimer}s</span>
          </p>
        ) : (
          <button onClick={handleResend} className="flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm font-medium mx-auto transition-colors">
            <RefreshCw size={14} /> Resend OTP
          </button>
        )}
      </div>
    </motion.div>
  );
}
