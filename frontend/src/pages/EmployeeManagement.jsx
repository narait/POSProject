import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { employeeAPI } from '../utils/api';
import { Plus, Pencil, Trash2, RefreshCw, X, Eye, EyeOff } from 'lucide-react';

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

const ROLES = ['admin', 'cashier', 'kitchen'];
const ROLE_LABELS = { admin: 'Admin', cashier: 'Kasir', kitchen: 'Dapur' };
const ROLE_COLORS = {
  admin: 'bg-primary/10 text-primary',
  cashier: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  kitchen: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

export default function EmployeeManagement() {
  const { t, lang } = useTranslation();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'cashier', is_active: true });
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await employeeAPI.list();
      setEmployees(res.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const openAdd = () => {
    setEditing(null);
    setForm({ full_name: '', email: '', password: '', role: 'cashier', is_active: true });
    setShowModal(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({ full_name: emp.full_name, email: emp.email, password: '', role: emp.role, is_active: emp.is_active });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.full_name || !form.email) return;
    if (!editing && !form.password) return;
    setSaving(true);
    try {
      const data = { ...form };
      if (!data.password) delete data.password;
      if (editing) {
        await employeeAPI.update(editing.id, data);
      } else {
        await employeeAPI.create(data);
      }
      setShowModal(false);
      fetch();
    } catch (e) {
      alert(e.response?.data?.detail || 'Gagal menyimpan');
    } finally { setSaving(false); }
  };

  const del = async (id) => {
    await employeeAPI.delete(id);
    setDeleteConfirm(null);
    fetch();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{t('employees')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{employees.length} {lang === 'id' ? 'karyawan terdaftar' : 'registered employees'}</p>
        </div>
        <button
          onClick={openAdd}
          data-testid="add-employee-btn"
          className="h-10 px-4 rounded-xl bg-primary hover:bg-orange-600 text-white text-sm font-semibold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={15} />
          {t('add')}
        </button>
      </div>

      {/* Stats by role */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {ROLES.map(role => (
          <div key={role} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 shadow-sm">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold mb-3 ${ROLE_COLORS[role]}`}>
              {ROLE_LABELS[role]}
            </span>
            <p className="text-2xl font-heading font-bold text-slate-900 dark:text-white">
              {employees.filter(e => e.role === role).length}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-40"><RefreshCw className="animate-spin text-primary" size={24} /></div>
        ) : employees.length === 0 ? (
          <div className="text-center py-16 text-slate-400"><p>{t('noData')}</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700">
                  {[t('name'), 'Email', t('role'), t('status'), t('actions')].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {employees.map(emp => (
                  <tr key={emp.id} data-testid={`employee-row-${emp.id}`} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center flex-shrink-0">
                          {emp.full_name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-900 dark:text-white text-sm">{emp.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="text-sm text-slate-500 dark:text-slate-400">{emp.email}</span></td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${ROLE_COLORS[emp.role]}`}>
                        {ROLE_LABELS[emp.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                        emp.is_active !== false ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                      }`}>
                        {emp.is_active !== false ? t('active') : t('inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(emp)} data-testid={`edit-employee-${emp.id}`}
                          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-primary transition-all">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setDeleteConfirm({ id: emp.id, name: emp.full_name })} data-testid={`delete-employee-${emp.id}`}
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
        <Modal title={editing ? t('edit') : t('add') + ' ' + t('employees')} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('name')} *</label>
              <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} data-testid="emp-form-name"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="Nama Lengkap" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email *</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} data-testid="emp-form-email"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="email@resto.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Password {editing ? '(kosongkan jika tidak diubah)' : '*'}
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  data-testid="emp-form-password"
                  className="w-full h-10 px-3 pr-10 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('role')}</label>
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} data-testid="emp-form-role"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary">
                  {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('status')}</label>
                <select value={form.is_active ? 'active' : 'inactive'} onChange={e => setForm({ ...form, is_active: e.target.value === 'active' })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary">
                  <option value="active">{t('active')}</option>
                  <option value="inactive">{t('inactive')}</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm text-slate-600 dark:text-slate-300">{t('cancel')}</button>
              <button onClick={save} disabled={saving || !form.full_name || !form.email} data-testid="save-employee-btn"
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
              <button onClick={() => del(deleteConfirm.id)} data-testid="confirm-delete-employee-btn"
                className="flex-1 h-11 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl">{t('delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
