import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { orderAPI } from '../utils/api';
import { formatIDR, formatTime } from '../utils/helpers';
import { ChefHat, RefreshCw, Clock, CheckCircle, Utensils } from 'lucide-react';

const STATUS_COLUMNS = ['new', 'preparing', 'ready'];

function OrderCard({ order, onUpdate, t, lang }) {
  const [updating, setUpdating] = useState(false);

  const getNextStatus = (current) => {
    const map = { new: 'preparing', preparing: 'ready', ready: 'completed' };
    return map[current];
  };

  const getActionLabel = (status) => {
    if (status === 'new') return t('startPrepare');
    if (status === 'preparing') return t('markReady');
    if (status === 'ready') return t('markDone');
    return '';
  };

  const handleUpdate = async () => {
    const nextStatus = getNextStatus(order.status);
    if (!nextStatus) return;
    setUpdating(true);
    try {
      await orderAPI.updateStatus(order.id, nextStatus);
      onUpdate();
    } catch (e) {
      console.error(e);
    } finally {
      setUpdating(false);
    }
  };

  const cardColors = {
    new: 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20',
    preparing: 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20',
    ready: 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20',
  };

  return (
    <div
      data-testid={`kitchen-card-${order.id}`}
      className={`rounded-2xl border-2 p-4 shadow-sm ${cardColors[order.status] || ''}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className="font-heading font-bold text-slate-900 dark:text-white text-base">
            {order.order_number}
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {order.table_number === 'Takeaway' ? 'Takeaway' : `Meja ${order.table_number}`}
            </span>
            {order.customer_name && (
              <span className="text-xs text-slate-500 dark:text-slate-400">· {order.customer_name}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-xs">
          <Clock size={12} />
          <span>{formatTime(order.created_at)}</span>
        </div>
      </div>

      {/* Items */}
      <div className="space-y-1.5 mb-4">
        {order.items?.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
              {item.quantity}x
            </span>
            <div className="flex-1">
              <span className="text-sm font-medium text-slate-900 dark:text-white">{item.name}</span>
              {item.notes && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5 font-medium">
                  ⚠ {item.notes}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Action button */}
      {order.status !== 'completed' && (
        <button
          onClick={handleUpdate}
          disabled={updating}
          data-testid={`update-order-${order.id}`}
          className={`w-full h-11 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] disabled:opacity-60 ${
            order.status === 'new'
              ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : order.status === 'preparing'
              ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20'
              : 'bg-green-500 hover:bg-green-600 text-white shadow-md shadow-green-500/20'
          }`}
        >
          {updating ? '...' : getActionLabel(order.status)}
        </button>
      )}
    </div>
  );
}

export default function KitchenDisplay() {
  const { t, lang } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchOrders = useCallback(async () => {
    try {
      const res = await orderAPI.pending();
      setOrders(res.data);
      setLastRefresh(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const columnConfig = [
    { key: 'new', label: t('newOrder_k'), color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
    { key: 'preparing', label: t('preparing_k'), color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
    { key: 'ready', label: t('ready_k'), color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/30' },
  ];

  const getColumnOrders = (status) => orders.filter(o => o.status === status);

  return (
    <div className="p-4 lg:p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <ChefHat size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-slate-900 dark:text-white">{t('kitchenDisplay')}</h1>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {lang === 'id' ? `Diperbarui ${lastRefresh.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` :
              `Updated ${lastRefresh.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
            </p>
          </div>
        </div>
        <button
          onClick={fetchOrders}
          data-testid="kitchen-refresh-btn"
          className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-primary hover:border-primary/30 transition-all shadow-sm"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Total badge */}
      <div className="flex gap-3 mb-4">
        {columnConfig.map(col => (
          <div key={col.key} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${col.bg}`}>
            <span className={`font-bold text-base ${col.color}`}>{getColumnOrders(col.key).length}</span>
            <span className={`text-xs font-medium ${col.color}`}>{col.label}</span>
          </div>
        ))}
      </div>

      {/* Columns */}
      {loading && orders.length === 0 ? (
        <div className="flex items-center justify-center flex-1">
          <RefreshCw className="animate-spin text-primary" size={32} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1 overflow-auto">
          {columnConfig.map(col => {
            const colOrders = getColumnOrders(col.key);
            return (
              <div key={col.key} className="flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${
                    col.key === 'new' ? 'bg-blue-500' :
                    col.key === 'preparing' ? 'bg-amber-500' : 'bg-green-500'
                  }`} />
                  <h3 className={`font-heading font-semibold text-sm ${col.color}`}>{col.label}</h3>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${col.bg} ${col.color}`}>
                    {colOrders.length}
                  </span>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto no-scrollbar">
                  {colOrders.length === 0 ? (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 text-center">
                      <Utensils size={24} className="text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-sm text-slate-400 dark:text-slate-500">{t('noOrders')}</p>
                    </div>
                  ) : (
                    colOrders.map(order => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        onUpdate={fetchOrders}
                        t={t}
                        lang={lang}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
