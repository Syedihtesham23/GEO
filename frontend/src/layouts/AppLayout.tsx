import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, MapPin, Clock, BarChart3, Brain,
  Settings, Shield, FileText, LogOut, Menu, X, Bell, ChevronRight
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../services/api';

const employeeNav = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/check-in',    icon: MapPin,           label: 'Check In / Out' },
  { to: '/history',     icon: Clock,            label: 'My Attendance' },
  { to: '/ai-insights', icon: Brain,            label: 'AI Insights' },
];

const adminNav = [
  { to: '/admin',              icon: LayoutDashboard, label: 'Admin Dashboard' },
  { to: '/admin/reports',      icon: BarChart3,        label: 'Reports' },
  { to: '/admin/audit-logs',   icon: FileText,         label: 'Audit Logs' },
  { to: '/admin/ai-insights',  icon: Brain,            label: 'AI Insights' },
  { to: '/admin/settings',     icon: Settings,         label: 'Office Settings' },
];

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const nav = user?.role === 'admin' || user?.role === 'superadmin' ? adminNav : employeeNav;

  const handleLogout = async () => {
    try { await authApi.logout(localStorage.getItem('refreshToken') || ''); } catch {}
    logout();
    navigate('/login');
  };

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-6 py-6 flex items-center gap-3 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center text-lg shadow-glow flex-shrink-0">🛡️</div>
        <div>
          <div className="font-black text-sm text-gradient">GeoShield AI</div>
          <div className="text-[10px] text-white/40">Attendance Platform</div>
        </div>
      </div>

      {/* User Card */}
      <div className="mx-3 mt-4 p-3 rounded-xl bg-surface-600/50 border border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-brand flex items-center justify-center font-bold text-sm flex-shrink-0">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{user?.fullName}</div>
            <div className="text-xs text-white/40 truncate">{user?.department}</div>
          </div>
          <div className={`ml-auto px-1.5 py-0.5 rounded text-[10px] font-semibold flex-shrink-0 ${
            user?.role === 'admin' ? 'bg-brand-500/20 text-brand-400' : 'bg-cyber-500/20 text-cyber-400'
          }`}>
            {user?.role?.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto no-scrollbar">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard' || to === '/admin'}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-brand-500/15 text-brand-400 shadow-sm border border-brand-500/20'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={16} className={isActive ? 'text-brand-400' : 'group-hover:text-white/80'} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={12} className="text-brand-500" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-6">
        <div className="border-t border-white/5 pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-white/40 hover:text-danger-400 hover:bg-danger-500/10 transition-all duration-200"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-surface-800/60 backdrop-blur-md border-r border-white/5 flex-shrink-0 fixed left-0 top-0 bottom-0 z-30">
        <Sidebar />
      </aside>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }} animate={{ x: 0 }} exit={{ x: -240 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed left-0 top-0 bottom-0 w-60 bg-surface-800 border-r border-white/5 z-50 lg:hidden flex flex-col"
            >
              <Sidebar />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 lg:ml-60 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-surface-900/80 backdrop-blur-md border-b border-white/5 px-4 lg:px-6 h-14 flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <button className="relative p-2 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors">
            <Bell size={18} />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-danger-400" />
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-brand flex items-center justify-center text-sm font-bold">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
