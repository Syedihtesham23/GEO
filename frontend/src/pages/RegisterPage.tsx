import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, User, Building, Briefcase, Mail, Lock, Shield, ArrowRight } from 'lucide-react';
import { authApi } from '../services/api';
import toast from '../utils/toast';

const schema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  employeeId: z.string().min(3, 'Employee ID is required'),
  department: z.string().min(2, 'Department is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export default function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      await authApi.register(data);
      toast.success('Registration successful. Please login.');
      navigate('/login');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 w-full max-w-md mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white mb-1">Create Account</h1>
        <p className="text-white/50 text-sm">Join GeoShield AI for intelligent attendance tracking</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Full Name</label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
              <input {...register('fullName')} placeholder="John Doe" className="input-dark pl-10" />
            </div>
            {errors.fullName && <p className="text-danger-400 text-[10px] mt-1">{errors.fullName.message as string}</p>}
          </div>

          <div>
            <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Employee ID</label>
            <div className="relative">
              <Briefcase size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
              <input {...register('employeeId')} placeholder="EMP-001" className="input-dark pl-10" />
            </div>
            {errors.employeeId && <p className="text-danger-400 text-[10px] mt-1">{errors.employeeId.message as string}</p>}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Department</label>
          <div className="relative">
            <Building size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input {...register('department')} placeholder="Engineering" className="input-dark pl-10" />
          </div>
          {errors.department && <p className="text-danger-400 text-[10px] mt-1">{errors.department.message as string}</p>}
        </div>

        <div>
          <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Work Email</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input {...register('email')} type="email" placeholder="you@company.com" className="input-dark pl-10" />
          </div>
          {errors.email && <p className="text-danger-400 text-[10px] mt-1">{errors.email.message as string}</p>}
        </div>

        <div>
          <label className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-1.5 block">Password</label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input {...register('password')} type="password" placeholder="••••••••" className="input-dark pl-10" />
          </div>
          {errors.password && <p className="text-danger-400 text-[10px] mt-1">{errors.password.message as string}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn-brand w-full flex items-center justify-center gap-2 mt-4">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <><Shield size={16} /> Create Account<ArrowRight size={16} /></>}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex-1 h-px bg-white/5" />
        <span className="text-white/30 text-xs">or</span>
        <div className="flex-1 h-px bg-white/5" />
      </div>

      <p className="text-center text-sm text-white/50 mt-4">
        Already have an account?{' '}
        <Link to="/login" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
