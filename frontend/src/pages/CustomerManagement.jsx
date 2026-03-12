import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { customerAPI } from '../utils/api';
import { formatIDR } from '../utils/helpers';
import { Plus, Pencil, Trash2, RefreshCw, X, Users, Phone, Mail, Award } from 'lucide-react';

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

export default function CustomerManagement() {
  const { t, lang } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await customerAPI.list();
      setCustomers(res.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', phone: '', email: '' });
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone || '', email: c.email || '' });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.name) return;
    setSaving(true);
    try {
      if (editing) {
        await customerAPI.update(editing.id, form);
      } else {
        await customerAPI.create(form);
      }
      setShowModal(false);
      fetch();
    } catch (e) {
      alert(e.response?.data?.detail || 'Gagal menyimpan');
    } finally { setSaving(false); }
  };

  const del = async (id) => {
    await customerAPI.delete(id);
    setDeleteConfirm(null);
    fetch();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{t('customers')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{customers.length} {lang === 'id' ? 'pelanggan terdaftar' : 'registered customers'}</p>
        </div>
        <button
          onClick={openAdd}
          data-testid="add-customer-btn"
          className="h-10 px-4 rounded-xl bg-primary hover:bg-orange-600 text-white text-sm font-semibold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={15} />
          {t('add')}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 shadow-sm">
          <Users size={20} className="text-primary mb-2" />
          <p className="text-2xl font-heading font-bold text-slate-900 dark:text-white">{customers.length}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{lang === 'id' ? 'Total Pelanggan' : 'Total Customers'}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 shadow-sm">
          <Award size={20} className="text-amber-500 mb-2" />
          <p className="text-2xl font-heading font-bold text-slate-900 dark:text-white">
            {customers.reduce((sum, c) => sum + (c.total_orders || 0), 0)}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{lang === 'id' ? 'Total Pesanan' : 'Total Orders'}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 shadow-sm">
          <p className="text-primary text-xl font-heading font-bold mb-1 mt-1">Rp</p>
          <p className="text-2xl font-heading font-bold text-slate-900 dark:text-white">
            {formatIDR(customers.reduce((sum, c) => sum + (c.total_spent || 0), 0))}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{lang === 'id' ? 'Total Transaksi' : 'Total Spent'}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-40"><RefreshCw className="animate-spin text-primary" size={24} /></div>
        ) : customers.length === 0 ? (
          <div className="text-center py-16 text-slate-400"><p>{t('noData')}</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700">
                  {[t('name'), t('phone'), 'Email', lang === 'id' ? 'Pesanan' : 'Orders', lang === 'id' ? 'Pengeluaran' : 'Spent', t('actions')].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {customers.map(c => (
                  <tr key={c.id} data-testid={`customer-row-${c.id}`} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center flex-shrink-0">
                          {c.name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-900 dark:text-white text-sm">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="text-sm text-slate-600 dark:text-slate-400">{c.phone || '-'}</span></td>
                    <td className="px-4 py-3"><span className="text-sm text-slate-600 dark:text-slate-400">{c.email || '-'}</span></td>
                    <td className="px-4 py-3"><span className="text-sm font-semibold text-slate-900 dark:text-white">{c.total_orders || 0}</span></td>
                    <td className="px-4 py-3"><span className="text-sm font-semibold text-primary">{formatIDR(c.total_spent || 0)}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(c)} data-testid={`edit-customer-${c.id}`}
                          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-primary transition-all">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setDeleteConfirm({ id: c.id, name: c.name })} data-testid={`delete-customer-${c.id}`}
                          className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-all">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editing ? t('edit') : t('add') + ' ' + t('customers')} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('name')} *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} data-testid="customer-form-name"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="Budi Santoso" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('phone')}</label>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} data-testid="customer-form-phone"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="08xxxxxxxxxx" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
              <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} data-testid="customer-form-email"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="email@example.com" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300">{t('cancel')}</button>
              <button onClick={save} disabled={saving || !form.name} data-testid="save-customer-btn"
                className="flex-1 h-11 bg-primary hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50 shadow-md shadow-primary/20">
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
              <button onClick={() => del(deleteConfirm.id)} data-testid="confirm-delete-customer-btn"
                className="flex-1 h-11 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl">{t('delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
