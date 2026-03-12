import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { categoryAPI, menuAPI } from '../utils/api';
import { formatIDR } from '../utils/helpers';
import {
  Plus, Pencil, Trash2, RefreshCw, X, ImageIcon,
  ToggleLeft, ToggleRight, Search, AlertCircle
} from 'lucide-react';

const ICONS = ['Utensils', 'Coffee', 'IceCream', 'Salad', 'LayoutGrid', 'Soup', 'Pizza', 'Sandwich'];

function FormModal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg animate-fade-in-up border border-slate-100 dark:border-slate-700">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700">
          <h2 className="font-heading font-bold text-slate-900 dark:text-white text-lg">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function MenuManagement() {
  const { t, lang } = useTranslation();
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Form states
  const [menuForm, setMenuForm] = useState({
    name_id: '', name_en: '', category_id: '', price: '',
    description: '', image_url: '', is_available: true
  });
  const [catForm, setCatForm] = useState({ name_id: '', name_en: '', icon: 'Utensils', order: 0 });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, menuRes] = await Promise.all([categoryAPI.list(), menuAPI.list()]);
      setCategories(catRes.data.filter(c => c.name_id !== 'Semua'));
      setMenuItems(menuRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = menuItems.filter(item => {
    const matchCat = selectedCat === 'all' || item.category_id === selectedCat;
    const term = search.toLowerCase();
    const matchSearch = !search || item.name_id?.toLowerCase().includes(term) || item.name_en?.toLowerCase().includes(term);
    return matchCat && matchSearch;
  });

  const openAddMenu = () => {
    setEditingMenu(null);
    setMenuForm({ name_id: '', name_en: '', category_id: categories[0]?.id || '', price: '', description: '', image_url: '', is_available: true });
    setShowMenuModal(true);
  };

  const openEditMenu = (item) => {
    setEditingMenu(item);
    setMenuForm({
      name_id: item.name_id, name_en: item.name_en, category_id: item.category_id,
      price: item.price, description: item.description || '',
      image_url: item.image_url || '', is_available: item.is_available,
    });
    setShowMenuModal(true);
  };

  const saveMenu = async () => {
    if (!menuForm.name_id || !menuForm.price || !menuForm.category_id) return;
    setSaving(true);
    try {
      const data = { ...menuForm, price: parseFloat(menuForm.price) };
      if (editingMenu) {
        await menuAPI.update(editingMenu.id, data);
      } else {
        await menuAPI.create(data);
      }
      setShowMenuModal(false);
      fetchData();
    } catch (e) {
      alert(e.response?.data?.detail || 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const deleteMenu = async (id) => {
    await menuAPI.delete(id);
    setDeleteConfirm(null);
    fetchData();
  };

  const toggleSoldOut = async (id) => {
    await menuAPI.toggleSoldOut(id);
    fetchData();
  };

  const saveCat = async () => {
    if (!catForm.name_id) return;
    setSaving(true);
    try {
      if (editingCat) {
        await categoryAPI.update(editingCat.id, catForm);
      } else {
        await categoryAPI.create(catForm);
      }
      setShowCatModal(false);
      fetchData();
    } catch (e) {
      alert(e.response?.data?.detail || 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const deleteCat = async (id) => {
    await categoryAPI.delete(id);
    setDeleteConfirm(null);
    fetchData();
  };

  const getCategoryName = (id) => {
    const cat = categories.find(c => c.id === id);
    if (!cat) return '-';
    return lang === 'id' ? cat.name_id : cat.name_en;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{t('menu')}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {menuItems.length} {lang === 'id' ? 'item menu' : 'menu items'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setEditingCat(null); setCatForm({ name_id: '', name_en: '', icon: 'Utensils', order: 0 }); setShowCatModal(true); }}
            data-testid="add-category-btn"
            className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-all"
          >
            <Plus size={15} />
            {t('addCategory')}
          </button>
          <button
            onClick={openAddMenu}
            data-testid="add-menu-btn"
            className="h-10 px-4 rounded-xl bg-primary hover:bg-orange-600 text-white text-sm font-semibold flex items-center gap-2 transition-all shadow-md shadow-primary/20 active:scale-[0.98]"
          >
            <Plus size={15} />
            {t('addMenu')}
          </button>
        </div>
      </div>

      {/* Category Management */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 mb-4 shadow-sm">
        <h3 className="font-heading font-semibold text-slate-700 dark:text-slate-300 text-sm mb-3">
          {lang === 'id' ? 'Kategori Menu' : 'Menu Categories'}
        </h3>
        <div className="flex flex-wrap gap-2">
          {categories.map(cat => (
            <div key={cat.id} className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 rounded-xl px-3 py-1.5">
              <span className="text-sm text-slate-700 dark:text-slate-300">
                {lang === 'id' ? cat.name_id : cat.name_en}
              </span>
              <button
                onClick={() => { setEditingCat(cat); setCatForm({ name_id: cat.name_id, name_en: cat.name_en, icon: cat.icon, order: cat.order }); setShowCatModal(true); }}
                data-testid={`edit-cat-${cat.id}`}
                className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-400 hover:text-primary transition-all"
              >
                <Pencil size={12} />
              </button>
              <button
                onClick={() => setDeleteConfirm({ type: 'cat', id: cat.id, name: cat.name_id })}
                data-testid={`delete-cat-${cat.id}`}
                className="p-1 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-all"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('searchMenu')}
            data-testid="menu-search-input"
            className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setSelectedCat('all')}
            className={`flex-shrink-0 h-10 px-4 rounded-xl text-sm font-medium transition-all ${
              selectedCat === 'all' ? 'bg-primary text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
            }`}
          >
            {t('allCategories')}
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`flex-shrink-0 h-10 px-4 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                selectedCat === cat.id ? 'bg-primary text-white' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
              }`}
            >
              {lang === 'id' ? cat.name_id : cat.name_en}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <RefreshCw className="animate-spin text-primary" size={24} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <p>{t('noData')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{lang === 'id' ? 'Menu' : 'Item'}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('category')}</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('price')}</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('status')}</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-700/50">
                {filtered.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors" data-testid={`menu-row-${item.id}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700 flex-shrink-0">
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.name_id} className="w-full h-full object-cover" onError={(e) => e.target.style.display='none'} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon size={16} className="text-slate-400" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white text-sm">{item.name_id}</p>
                          <p className="text-xs text-slate-400">{item.name_en}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-600 dark:text-slate-400">{getCategoryName(item.category_id)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-primary text-sm">{formatIDR(item.price)}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          item.is_sold_out ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                          item.is_available ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                          'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                        }`}>
                          {item.is_sold_out ? t('soldOut') : item.is_available ? t('available') : t('inactive')}
                        </span>
                        <button
                          onClick={() => toggleSoldOut(item.id)}
                          data-testid={`toggle-soldout-${item.id}`}
                          className="text-xs text-slate-400 hover:text-primary transition-colors"
                        >
                          {item.is_sold_out ? t('markAvailable') : t('markSoldOut')}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditMenu(item)}
                          data-testid={`edit-menu-${item.id}`}
                          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-primary transition-all"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm({ type: 'menu', id: item.id, name: item.name_id })}
                          data-testid={`delete-menu-${item.id}`}
                          className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-all"
                        >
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

      {/* Menu Modal */}
      {showMenuModal && (
        <FormModal title={editingMenu ? t('editMenu') : t('addMenu')} onClose={() => setShowMenuModal(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('menuName')} *</label>
                <input
                  value={menuForm.name_id}
                  onChange={e => setMenuForm({ ...menuForm, name_id: e.target.value })}
                  data-testid="menu-form-name-id"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
                  placeholder="Nasi Goreng"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('menuNameEn')} *</label>
                <input
                  value={menuForm.name_en}
                  onChange={e => setMenuForm({ ...menuForm, name_en: e.target.value })}
                  data-testid="menu-form-name-en"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
                  placeholder="Fried Rice"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('category')} *</label>
                <select
                  value={menuForm.category_id}
                  onChange={e => setMenuForm({ ...menuForm, category_id: e.target.value })}
                  data-testid="menu-form-category"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name_id}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('price')} (Rp) *</label>
                <input
                  type="number"
                  value={menuForm.price}
                  onChange={e => setMenuForm({ ...menuForm, price: e.target.value })}
                  data-testid="menu-form-price"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
                  placeholder="35000"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('description')}</label>
              <textarea
                value={menuForm.description}
                onChange={e => setMenuForm({ ...menuForm, description: e.target.value })}
                data-testid="menu-form-description"
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all resize-none"
                placeholder="Deskripsi menu..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('imageUrl')}</label>
              <input
                value={menuForm.image_url}
                onChange={e => setMenuForm({ ...menuForm, image_url: e.target.value })}
                data-testid="menu-form-image"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
                placeholder="https://..."
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{t('available')}</label>
              <button
                onClick={() => setMenuForm({ ...menuForm, is_available: !menuForm.is_available })}
                data-testid="menu-form-available"
                className={`transition-colors ${menuForm.is_available ? 'text-green-500' : 'text-slate-300'}`}
              >
                {menuForm.is_available ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
              </button>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowMenuModal(false)}
                className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              >
                {t('cancel')}
              </button>
              <button
                onClick={saveMenu}
                disabled={saving || !menuForm.name_id || !menuForm.price || !menuForm.category_id}
                data-testid="save-menu-btn"
                className="flex-1 h-11 bg-primary hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50 shadow-md shadow-primary/20"
              >
                {saving ? '...' : t('save')}
              </button>
            </div>
          </div>
        </FormModal>
      )}

      {/* Category Modal */}
      {showCatModal && (
        <FormModal title={editingCat ? t('edit') + ' Kategori' : t('addCategory')} onClose={() => setShowCatModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('categoryName')} *</label>
              <input
                value={catForm.name_id}
                onChange={e => setCatForm({ ...catForm, name_id: e.target.value })}
                data-testid="cat-form-name-id"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="Makanan Utama"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{t('categoryNameEn')}</label>
              <input
                value={catForm.name_en}
                onChange={e => setCatForm({ ...catForm, name_en: e.target.value })}
                data-testid="cat-form-name-en"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary"
                placeholder="Main Course"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowCatModal(false)}
                className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              >
                {t('cancel')}
              </button>
              <button
                onClick={saveCat}
                disabled={saving || !catForm.name_id}
                data-testid="save-category-btn"
                className="flex-1 h-11 bg-primary hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50"
              >
                {saving ? '...' : t('save')}
              </button>
            </div>
          </div>
        </FormModal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertCircle className="text-red-500" size={20} />
              </div>
              <div>
                <h3 className="font-heading font-bold text-slate-900 dark:text-white">{t('confirmDelete')}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{deleteConfirm.name}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 h-11 border border-slate-200 dark:border-slate-600 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => deleteConfirm.type === 'menu' ? deleteMenu(deleteConfirm.id) : deleteCat(deleteConfirm.id)}
                data-testid="confirm-delete-btn"
                className="flex-1 h-11 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl transition-all"
              >
                {t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
