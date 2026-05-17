import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, MapPin, Brain, Activity, ArrowRight, Zap, Lock } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-900 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-brand-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-cyber-500/10 rounded-full blur-[100px]" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTAgMGg0MHY0MEgweiIgZmlsbD0ibm9uZSIvPjxwYXRoIGQ9Ik0wIDEwaDQwTTEwIDB2NDAiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAyKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9zdmc+')] opacity-50" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center text-xl shadow-glow">🛡️</div>
          <span className="text-xl font-black text-gradient">GeoShield AI</span>
        </div>
        <div className="flex gap-4">
          <Link to="/login" className="btn-ghost text-sm px-5 py-2">Sign In</Link>
          <Link to="/register" className="btn-brand text-sm px-5 py-2">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-semibold mb-6">
            <Zap size={14} className="animate-pulse" /> Next-Gen Attendance Intelligence
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black text-white mb-6 leading-tight tracking-tight">
            Smart Attendance,<br/>
            <span className="text-gradient">Cryptographically Secured.</span>
          </h1>
          
          <p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto leading-relaxed">
            Enterprise-grade location verification with 8-point anti-spoof detection, powered by Haversine geofencing and AI insights.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-brand text-lg px-8 py-4 flex items-center justify-center gap-2 group">
              Start Free Trial <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/login" className="glass-card hover:bg-white/5 transition-colors text-lg px-8 py-4 flex items-center justify-center gap-2 font-semibold">
              Live Demo
            </Link>
          </div>
        </motion.div>

        {/* Features Grid */}
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }} className="grid md:grid-cols-3 gap-6 mt-32">
          <div className="glass-card-hover p-8 text-left">
            <div className="w-12 h-12 rounded-xl bg-cyber-500/20 flex items-center justify-center text-cyber-400 mb-6">
              <MapPin size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Precision Geofencing</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              Server-side Haversine formula validation ensures accurate check-ins strictly within approved office perimeters.
            </p>
          </div>
          
          <div className="glass-card-hover p-8 text-left relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Shield size={120} />
            </div>
            <div className="w-12 h-12 rounded-xl bg-brand-500/20 flex items-center justify-center text-brand-400 mb-6">
              <Lock size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">8-Point Anti-Spoof</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              Advanced ML detection prevents mock GPS, impossible travel, VPNs, and browser tampering automatically.
            </p>
          </div>
          
          <div className="glass-card-hover p-8 text-left">
            <div className="w-12 h-12 rounded-xl bg-accent-500/20 flex items-center justify-center text-accent-400 mb-6">
              <Brain size={24} />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">AI Workforce Insights</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              OpenAI-powered analytics predict trends, analyze punctuality, and summarize team performance instantly.
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
