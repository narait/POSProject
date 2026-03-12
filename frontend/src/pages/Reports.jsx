import React, { useState, useEffect } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { reportAPI } from '../utils/api';
import { formatIDR, exportToCSV } from '../utils/helpers';
import { Download, RefreshCw, BarChart3 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#F97316', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

export default function Reports() {
  const { t, lang } = useTranslation();
  const [today] = useState(new Date().toISOString().split('T')[0].replace(/-/g, ''));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await reportAPI.daily(today);
        setReport(res.data);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [today]);

  const handleExport = () => {
    if (!report?.orders) return;
    const data = report.orders.map(o => ({
      order_number: o.order_number,
      table: o.table_number,
      items: o.items?.map(i => `${i.quantity}x ${i.name}`).join('; ') || '',
      subtotal: o.subtotal,
      tax: o.tax,
      total: o.total,
      payment: o.payment_method,
    }));
    exportToCSV(data, `report-${today}`);
  };

  const itemData = report?.item_summary?.sort((a, b) => b.quantity - a.quantity).slice(0, 8) || [];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{t('reports')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {lang === 'id' ? 'Laporan Harian' : 'Daily Report'} — {new Date().toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { dateStyle: 'full' })}
          </p>
        </div>
        <button
          onClick={handleExport}
          data-testid="report-export-btn"
          className="h-10 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 flex items-center gap-2 transition-all shadow-sm"
        >
          <Download size={15} />
          {t('exportCSV')}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-60"><RefreshCw className="animate-spin text-primary" size={32} /></div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {[
              { label: lang === 'id' ? 'Total Pendapatan' : 'Total Revenue', value: formatIDR(report?.total_revenue || 0), color: 'text-primary' },
              { label: lang === 'id' ? 'Total Pesanan' : 'Total Orders', value: report?.total_orders || 0 },
              { label: lang === 'id' ? 'Rata-rata Pesanan' : 'Avg. Order', value: formatIDR(report?.avg_order || 0) },
            ].map(card => (
              <div key={card.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 shadow-sm">
                <p className="text-sm text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className={`font-heading text-2xl font-bold mt-1 ${card.color || 'text-slate-900 dark:text-white'}`}>{card.value}</p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Top Items Bar Chart */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm">
              <h3 className="font-heading font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <BarChart3 size={18} className="text-primary" />
                {lang === 'id' ? 'Penjualan per Item' : 'Sales per Item'}
              </h3>
              {itemData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={itemData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={110} />
                    <Tooltip
                      contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '12px' }}
                    />
                    <Bar dataKey="quantity" fill="#F97316" radius={[0, 6, 6, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-40 text-slate-400 text-sm">{t('noData')}</div>
              )}
            </div>

            {/* Revenue Pie */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm">
              <h3 className="font-heading font-semibold text-slate-900 dark:text-white mb-4">
                {lang === 'id' ? 'Distribusi Pendapatan' : 'Revenue Distribution'}
              </h3>
              {itemData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={itemData.slice(0, 6)} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name.substring(0, 10)}... ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {itemData.slice(0, 6).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatIDR(val)} contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-40 text-slate-400 text-sm">{t('noData')}</div>
              )}
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-heading font-semibold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Detail Pesanan Hari Ini' : "Today's Order Details"}
              </h3>
            </div>
            {report?.orders?.length === 0 ? (
              <div className="text-center py-16 text-slate-400"><p>{t('noData')}</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-700">
                      {[t('orderNumber'), lang === 'id' ? 'Meja' : 'Table', lang === 'id' ? 'Item' : 'Items', 'Subtotal', lang === 'id' ? 'Pajak' : 'Tax', 'Total', lang === 'id' ? 'Pembayaran' : 'Payment'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                    {report?.orders?.map(o => (
                      <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-slate-900 dark:text-white">{o.order_number}</td>
                        <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{o.table_number}</td>
                        <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{o.items?.length} item</td>
                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{formatIDR(o.subtotal)}</td>
                        <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">{formatIDR(o.tax)}</td>
                        <td className="px-4 py-3 text-sm font-bold text-primary">{formatIDR(o.total)}</td>
                        <td className="px-4 py-3 text-sm capitalize text-slate-600 dark:text-slate-400">{o.payment_method}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
