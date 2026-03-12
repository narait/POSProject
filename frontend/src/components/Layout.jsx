import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from '../hooks/useTranslation';
import {
  LayoutDashboard, ShoppingCart, UtensilsCrossed, ChefHat,
  ClipboardList, Users, Package, UserCog, BarChart3,
  LogOut, Moon, Sun, Menu, X, Utensils, Globe
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'cashier', 'kitchen'] },
  { key: 'pos', path: '/pos', icon: ShoppingCart, roles: ['admin', 'cashier'] },
  { key: 'menu', path: '/menu', icon: UtensilsCrossed, roles: ['admin'] },
  { key: 'kitchen', path: '/kitchen', icon: ChefHat, roles: ['admin', 'kitchen', 'cashier'] },
  { key: 'orders', path: '/orders', icon: ClipboardList, roles: ['admin', 'cashier'] },
  { key: 'customers', path: '/customers', icon: Users, roles: ['admin', 'cashier'] },
  { key: 'inventory', path: '/inventory', icon: Package, roles: ['admin'] },
  { key: 'employees', path: '/employees', icon: UserCog, roles: ['admin'] },
  { key: 'reports', path: '/reports', icon: BarChart3, roles: ['admin'] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t, lang, toggleLang } = useTranslation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const accessibleItems = NAV_ITEMS.filter(item =>
    item.roles.includes(user?.role)
  );

  const getRoleBadge = (role) => {
    const map = {
      admin: 'bg-primary/10 text-primary',
      cashier: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      kitchen: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    };
    const labels = { admin: 'Admin', cashier: 'Kasir', kitchen: 'Dapur' };
    return { cls: map[role] || '', label: labels[role] || role };
  };

  const badge = getRoleBadge(user?.role);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        data-testid="sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 dark:bg-slate-950 flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-700/50">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
            <Utensils size={18} className="text-white" />
          </div>
          <div>
            <span className="font-heading font-bold text-white text-lg leading-tight">RestoPos</span>
            <div className="text-slate-400 text-xs">Restaurant POS</div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden text-slate-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto no-scrollbar">
          <div className="space-y-0.5">
            {accessibleItems.map((item) => (
              <NavLink
                key={item.key}
                to={item.path}
                data-testid={`nav-${item.key}`}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-lg shadow-primary/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <item.icon size={18} className="flex-shrink-0" />
                {t(item.key)}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* User info */}
        <div className="px-3 py-4 border-t border-slate-700/50">
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-slate-800 mb-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
              {user?.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">{user?.full_name}</div>
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              onClick={toggleLang}
              data-testid="sidebar-lang-toggle"
              className="flex-1 h-9 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 text-xs font-medium flex items-center justify-center gap-1 transition-all"
            >
              <Globe size={14} />
              {lang.toUpperCase()}
            </button>
            <button
              onClick={toggleTheme}
              data-testid="sidebar-theme-toggle"
              className="flex-1 h-9 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 flex items-center justify-center transition-all"
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              onClick={handleLogout}
              data-testid="logout-btn"
              className="flex-1 h-9 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-900/20 flex items-center justify-center transition-all"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top bar (mobile) */}
        <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex items-center px-4 lg:hidden flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            data-testid="sidebar-toggle"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2 ml-3">
            <Utensils size={18} className="text-primary" />
            <span className="font-heading font-bold text-slate-900 dark:text-white">RestoPos</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
