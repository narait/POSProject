import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { dashboardAPI } from '../utils/api';
import { formatIDR } from '../utils/helpers';
import {
  TrendingUp, ShoppingBag, Receipt, Clock,
  RefreshCw, Award
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{label}</p>
          <p className={`font-heading text-2xl font-bold mt-1 ${color || 'text-slate-900 dark:text-white'}`}>
            {value}
          </p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color ? 'bg-primary/10' : 'bg-slate-100 dark:bg-slate-700'}`}>
          <Icon size={20} className={color || 'text-slate-600 dark:text-slate-300'} />
        </div>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-lg">
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="font-semibold text-slate-900 dark:text-white text-sm">
          {formatIDR(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { t, lang } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dashboardAPI.stats();
      setStats(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <RefreshCw className="animate-spin text-primary mx-auto mb-3" size={32} />
          <p className="text-slate-500">{t('loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">
            {t('dashboard')}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {new Date().toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })}
          </p>
        </div>
        <button
          onClick={fetchStats}
          data-testid="refresh-stats-btn"
          className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-primary hover:border-primary/30 transition-all shadow-sm"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div data-testid="stat-revenue">
          <StatCard icon={TrendingUp} label={t('todayRevenue')} value={formatIDR(stats?.today_revenue || 0)} color="text-primary" />
        </div>
        <div data-testid="stat-orders">
          <StatCard icon={ShoppingBag} label={t('todayOrders')} value={stats?.today_orders || 0} />
        </div>
        <div data-testid="stat-avg">
          <StatCard icon={Receipt} label={t('avgOrder')} value={formatIDR(stats?.avg_order_value || 0)} />
        </div>
        <div data-testid="stat-pending">
          <StatCard icon={Clock} label={t('pendingOrders')} value={stats?.pending_orders || 0} color={stats?.pending_orders > 0 ? 'text-amber-600' : undefined} />
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Weekly Chart */}
        <div
          data-testid="weekly-chart"
          className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm"
        >
          <h3 className="font-heading font-semibold text-slate-900 dark:text-white mb-4">
            {t('weeklySales')}
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={stats?.weekly_data || []}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F97316" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false}
                tickFormatter={(v) => v >= 1000000 ? `${(v/1000000).toFixed(1)}jt` : v >= 1000 ? `${(v/1000).toFixed(0)}rb` : v}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#F97316"
                strokeWidth={2.5}
                fill="url(#colorRevenue)"
                dot={{ fill: '#F97316', strokeWidth: 2, r: 3 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top items */}
        <div
          data-testid="top-items"
          className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm"
        >
          <div className="flex items-center gap-2 mb-4">
            <Award size={18} className="text-primary" />
            <h3 className="font-heading font-semibold text-slate-900 dark:text-white">
              {t('topItems')}
            </h3>
          </div>
          {stats?.top_items?.length > 0 ? (
            <div className="space-y-3">
              {stats.top_items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    i === 0 ? 'bg-primary text-white' :
                    i === 1 ? 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200' :
                    'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                  }`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-900 dark:text-white truncate font-medium">{item.name}</div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 mt-1">
                      <div
                        className="bg-primary h-1.5 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (item.quantity / (stats.top_items[0]?.quantity || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex-shrink-0">
                    {item.quantity}x
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-4">{t('noData')}</p>
          )}
        </div>
      </div>

      {/* Orders chart */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm">
        <h3 className="font-heading font-semibold text-slate-900 dark:text-white mb-4">
          {lang === 'id' ? 'Jumlah Pesanan (7 Hari)' : 'Orders Count (7 Days)'}
        </h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={stats?.weekly_data || []}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px',
                fontSize: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
              }}
            />
            <Bar dataKey="orders" fill="#F97316" radius={[6, 6, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
