import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useTranslation } from '../hooks/useTranslation';
import { authAPI } from '../utils/api';
import { Utensils, Moon, Sun, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t, lang, toggleLang } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInit = async () => {
    try {
      await authAPI.init();
      setEmail('admin@resto.com');
      setPassword('admin123');
      setError('');
    } catch (e) {
      // already initialized
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.detail || 'Login gagal. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-orange-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      {/* Theme & Lang Toggle */}
      <div className="fixed top-4 right-4 flex gap-2">
        <button
          onClick={toggleLang}
          data-testid="lang-toggle"
          className="h-9 px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
        >
          {lang === 'id' ? 'EN' : 'ID'}
        </button>
        <button
          onClick={toggleTheme}
          data-testid="theme-toggle"
          className="h-9 w-9 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary shadow-lg shadow-primary/30 mb-4">
            <Utensils className="text-white" size={28} />
          </div>
          <h1 className="font-heading text-3xl font-bold text-slate-900 dark:text-white">
            RestoPos
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
            {t('loginSubtitle')}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-slate-900/60 p-8 border border-slate-100 dark:border-slate-700">
          <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white mb-6">
            {t('loginTitle')}
          </h2>

          {error && (
            <div data-testid="login-error" className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t('email')}
              </label>
              <input
                type="email"
                data-testid="email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@resto.com"
                required
                className="w-full h-12 px-4 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {t('password')}
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  data-testid="password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full h-12 px-4 pr-12 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="login-submit-btn"
              disabled={loading}
              className="w-full h-12 bg-primary hover:bg-orange-600 text-white font-semibold rounded-xl transition-all active:scale-[0.98] shadow-md shadow-primary/30 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {loading ? t('loggingIn') : t('loginBtn')}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700">
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center mb-3">
              Demo accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Admin', email: 'admin@resto.com', pass: 'admin123' },
                { label: 'Kasir', email: 'kasir@resto.com', pass: 'kasir123' },
                { label: 'Dapur', email: 'dapur@resto.com', pass: 'dapur123' },
              ].map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => { setEmail(acc.email); setPassword(acc.pass); }}
                  data-testid={`demo-${acc.label.toLowerCase()}`}
                  className="text-xs px-2 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-orange-50 hover:text-primary dark:hover:bg-orange-900/20 dark:hover:text-primary transition-all border border-transparent hover:border-primary/20"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Init button */}
        <div className="text-center mt-4">
          <button
            onClick={handleInit}
            data-testid="init-db-btn"
            className="text-xs text-slate-400 hover:text-primary transition-colors underline"
          >
            {lang === 'id' ? 'Inisialisasi Database' : 'Initialize Database'}
          </button>
        </div>
      </div>
    </div>
  );
}
