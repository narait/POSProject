import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { inventoryAPI } from '../utils/api';
import { Plus, Pencil, Trash2, RefreshCw, X, AlertTriangle } from 'lucide-react';

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md border border-slate-100 dark:border-slate-700 animate-fade-in-up">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
          <h2 className="font-heading font-bold text-slate-900 dark:text-white text-lg">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function InventoryManagement() {
  const { t, lang } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', unit: '', quantity: '', min_quantity: '' });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await inventoryAPI.list();
      setItems(res.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const lowStock = items.filter(i => i.quantity <= i.min_quantity);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', unit: 'kg', quantity: '', min_quantity: '' });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ name: item.name, unit: item.unit, quantity: item.quantity, min_quantity: item.min_quantity });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.name || !form.quantity) return;
    setSaving(true);
    try {
      const data = { ...form, quantity: parseFloat(form.quantity), min_quantity: parseFloat(form.min_quantity) || 0 };
      if (editing) {
        await inventoryAPI.update(editing.id, data);
      } else {
        await inventoryAPI.create(data);
      }
      setShowModal(false);
      fetch();
    } catch (e) {
      alert(e.response?.data?.detail || 'Gagal menyimpan');
    } finally { setSaving(false); }
  };

  const del = async (id) => {
    await inventoryAPI.delete(id);
    setDeleteConfirm(null);
    fetch();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{t('inventory')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{items.length} {lang === 'id' ? 'item stok' : 'stock items'}</p>
        </div>
        <button
          onClick={openAdd}
          data-testid="add-inventory-btn"
          className="h-10 px-4 rounded-xl bg-primary hover:bg-orange-600 text-white text-sm font-semibold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={15} />
          {t('add')}
        </button>
      </div>

      {/* Low stock alert */}
      {lowStock.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 mb-4 flex items-center gap-3">
          <AlertTriangle size={20} className="text-amber-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">
              {lang === 'id' ? `${lowStock.length} stok hampir habis!` : `${lowStock.length} items low on stock!`}
            </p>
            <p className="text-amber-700 dark:text-amber-400 text-xs">{lowStock.map(i => i.name).join(', ')}</p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-40"><RefreshCw className="animate-spin text-primary" size={24} /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-slate-400"><p>{t('noData')}</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700">
                  {[t('name'), lang === 'id' ? 'Satuan' : 'Unit', lang === 'id' ? 'Stok' : 'Stock', lang === 'id' ? 'Min. Stok' : 'Min. Stock', t('status'), t('actions')].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {items.map(item => {
                  const isLow = item.quantity <= item.min_quantity;
                  return (
                    <tr key={item.id} data-testid={`inventory-row-${item.id}`} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-4 py-3"><span className="font-medium text-slate-900 dark:text-white text-sm">{item.name}</span></td>
                      <td className="px-4 py-3"><span className="text-sm text-slate-600 dark:text-slate-400">{item.unit}</span></td>
                      <td className="px-4 py-3"><span className={`font-bold text-sm ${isLow ? 'text-red-500' : 'text-slate-900 dark:text-white'}`}>{item.quantity}</span></td>
                      <td className="px-4 py-3"><span className="text-sm text-slate-500 dark:text-slate-400">{item.min_quantity}</span></td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isLow ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        }`}>
                          {isLow ? <AlertTriangle size={10} /> : null}
                          {isLow ? (lang === 'id' ? 'Hampir Habis' : 'Low Stock') : (lang === 'id' ? 'Tersedia' : 'In Stock')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(item)} data-testid={`edit-inventory-${item.id}`}
                            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-primary transition-all">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => setDeleteConfirm({ id: item.id, name: item.name })} data-testid={`delete-inventory-${item.id}`}
                            className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-all">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editing ? t('edit') : t('add') + ' Stok'} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('name')} *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} data-testid="inventory-form-name"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="Beras" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{lang === 'id' ? 'Satuan' : 'Unit'}</label>
                <select value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} data-testid="inventory-form-unit"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary">
                  {['kg', 'liter', 'butir', 'pcs', 'gram', 'ml', 'porsi'].map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{lang === 'id' ? 'Stok' : 'Stock'} *</label>
                <input type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} data-testid="inventory-form-qty"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                  placeholder="50" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Min. Stock</label>
                <input type="number" value={form.min_quantity} onChange={e => setForm({ ...form, min_quantity: e.target.value })} data-testid="inventory-form-min"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                  placeholder="10" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-600 dark:text-slate-300">{t('cancel')}</button>
              <button onClick={save} disabled={saving || !form.name || !form.quantity} data-testid="save-inventory-btn"
                className="flex-1 h-11 bg-primary hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50">
                {saving ? '...' : t('save')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-slate-100 dark:border-slate-700">
            <h3 className="font-heading font-bold text-slate-900 dark:text-white mb-2">{t('confirmDelete')}</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">{deleteConfirm.name}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-600 dark:text-slate-300">{t('cancel')}</button>
              <button onClick={() => del(deleteConfirm.id)} data-testid="confirm-delete-inventory-btn"
                className="flex-1 h-11 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl">{t('delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
