import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { orderAPI } from '../utils/api';
import { formatIDR, formatDateTime, getStatusColor, getStatusLabel, exportToCSV } from '../utils/helpers';
import { RefreshCw, Download, ChevronDown, X } from 'lucide-react';

const STATUSES = ['', 'new', 'preparing', 'ready', 'completed', 'cancelled'];

export default function OrdersHistory() {
  const { t, lang } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedStatus) params.status = selectedStatus;
      const res = await orderAPI.list(params);
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleExport = () => {
    const data = orders.map(o => ({
      order_number: o.order_number,
      table: o.table_number,
      customer: o.customer_name || '-',
      items: o.items?.map(i => `${i.quantity}x ${i.name}`).join('; ') || '',
      total: o.total,
      payment_method: o.payment_method,
      status: o.status,
      date: o.created_at,
    }));
    exportToCSV(data, `orders-${new Date().toISOString().split('T')[0]}`);
  };

  const updateStatus = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      await orderAPI.updateStatus(orderId, status);
      fetchOrders();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status });
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const statusOptions = {
    new: ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'],
    ready: ['completed'],
    completed: [],
    cancelled: [],
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{t('orders')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{orders.length} {lang === 'id' ? 'pesanan' : 'orders'}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchOrders}
            data-testid="refresh-orders-btn"
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-primary hover:border-primary/30 transition-all shadow-sm"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleExport}
            data-testid="export-csv-btn"
            className="h-10 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-all shadow-sm"
          >
            <Download size={15} />
            {t('exportCSV')}
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {STATUSES.map(s => (
          <button
            key={s}
            onClick={() => setSelectedStatus(s)}
            data-testid={`filter-${s || 'all'}`}
            className={`h-9 px-4 rounded-xl text-sm font-medium transition-all ${
              selectedStatus === s
                ? 'bg-primary text-white shadow-md shadow-primary/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary/30'
            }`}
          >
            {s === '' ? t('allStatus') : getStatusLabel(s, lang)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <RefreshCw className="animate-spin text-primary" size={24} />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <p>{t('noData')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('orderNumber')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('table')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('items')}</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Total</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('status')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('createdAt')}</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {orders.map(order => (
                  <tr
                    key={order.id}
                    data-testid={`order-row-${order.id}`}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">{order.order_number}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-700 dark:text-slate-300">{order.table_number}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-600 dark:text-slate-400">
                        {order.items?.length || 0} {lang === 'id' ? 'item' : 'items'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-primary text-sm">{formatIDR(order.total)}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>
                        {getStatusLabel(order.status, lang)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-500 dark:text-slate-400">{formatDateTime(order.created_at)}</span>
                    </td>
                    <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                      {statusOptions[order.status]?.length > 0 && (
                        <div className="flex items-center justify-end gap-1">
                          {statusOptions[order.status].map(nextStatus => (
                            <button
                              key={nextStatus}
                              onClick={() => updateStatus(order.id, nextStatus)}
                              disabled={updatingId === order.id}
                              data-testid={`status-${nextStatus}-${order.id}`}
                              className={`h-7 px-2 rounded-lg text-xs font-medium transition-all disabled:opacity-60 ${
                                nextStatus === 'cancelled'
                                  ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100'
                                  : 'bg-primary/10 text-primary hover:bg-primary/20'
                              }`}
                            >
                              {getStatusLabel(nextStatus, lang)}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-slate-100 dark:border-slate-700 animate-fade-in-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h2 className="font-heading font-bold text-slate-900 dark:text-white">{selectedOrder.order_number}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{selectedOrder.table_number} · {formatDateTime(selectedOrder.created_at)}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400">
                <X size={18} />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-2 mb-4">
                {selectedOrder.items?.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 dark:border-slate-700/50 last:border-0">
                    <div>
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {item.quantity}x {item.name}
                      </span>
                      {item.notes && <p className="text-xs text-amber-600 dark:text-amber-400">{item.notes}</p>}
                    </div>
                    <span className="text-sm text-slate-700 dark:text-slate-300">{formatIDR(item.subtotal)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 border-t border-slate-100 dark:border-slate-700 pt-3">
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>{t('subtotal')}</span>
                  <span>{formatIDR(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>{t('tax')}</span>
                  <span>{formatIDR(selectedOrder.tax)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1">
                  <span>Total</span>
                  <span className="text-primary">{formatIDR(selectedOrder.total)}</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">{t('paymentMethod')}</span>
                  <span className="font-medium text-slate-900 dark:text-white capitalize">{selectedOrder.payment_method}</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-slate-500 dark:text-slate-400">{t('status')}</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(selectedOrder.status)}`}>
                    {getStatusLabel(selectedOrder.status, lang)}
                  </span>
                </div>
                {selectedOrder.cashier_name && (
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-slate-500 dark:text-slate-400">{t('cashier')}</span>
                    <span className="font-medium text-slate-900 dark:text-white">{selectedOrder.cashier_name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
