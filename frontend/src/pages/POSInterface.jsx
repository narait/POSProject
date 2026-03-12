import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { categoryAPI, menuAPI, orderAPI } from '../utils/api';
import { formatIDR } from '../utils/helpers';
import {
  ShoppingCart, Plus, Minus, Trash2, X, Search, CheckCircle,
  ChevronRight, StickyNote, RefreshCw
} from 'lucide-react';

const TAX_RATE = 0.1;

function CartItem({ item, onQty, onNote, onRemove, lang }) {
  const [editNote, setEditNote] = useState(false);
  const [noteVal, setNoteVal] = useState(item.notes || '');
  return (
    <div data-testid={`cart-item-${item.menu_item_id}`} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 border border-slate-100 dark:border-slate-700">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            {lang === 'id' ? item.name_id : item.name_en}
          </p>
          <p className="text-xs text-primary font-medium">{formatIDR(item.price)}</p>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => onQty(item.menu_item_id, item.quantity - 1)}
            data-testid={`qty-minus-${item.menu_item_id}`}
            className="w-7 h-7 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-primary hover:text-white hover:border-primary transition-all"
          >
            <Minus size={13} />
          </button>
          <span className="w-6 text-center text-sm font-bold text-slate-900 dark:text-white">
            {item.quantity}
          </span>
          <button
            onClick={() => onQty(item.menu_item_id, item.quantity + 1)}
            data-testid={`qty-plus-${item.menu_item_id}`}
            className="w-7 h-7 rounded-lg bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-primary hover:text-white hover:border-primary transition-all"
          >
            <Plus size={13} />
          </button>
          <button
            onClick={() => onRemove(item.menu_item_id)}
            data-testid={`remove-item-${item.menu_item_id}`}
            className="w-7 h-7 rounded-lg ml-1 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between mt-2">
        <button
          onClick={() => setEditNote(!editNote)}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-primary transition-colors"
        >
          <StickyNote size={12} />
          {item.notes ? <span className="text-slate-500 truncate max-w-[120px]">{item.notes}</span> : 'Tambah catatan'}
        </button>
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {formatIDR(item.price * item.quantity)}
        </span>
      </div>
      {editNote && (
        <div className="mt-2 flex gap-1">
          <input
            value={noteVal}
            onChange={e => setNoteVal(e.target.value)}
            placeholder="Contoh: tidak pedas"
            className="flex-1 h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-primary"
          />
          <button
            onClick={() => { onNote(item.menu_item_id, noteVal); setEditNote(false); }}
            className="h-8 px-2 rounded-lg bg-primary text-white text-xs"
          >OK</button>
        </div>
      )}
    </div>
  );
}

export default function POSInterface() {
  const { t, lang } = useTranslation();
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [isTakeaway, setIsTakeaway] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [showMobileCart, setShowMobileCart] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, menuRes] = await Promise.all([
        categoryAPI.list(),
        menuAPI.list()
      ]);
      setCategories(catRes.data);
      setMenuItems(menuRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredItems = menuItems.filter(item => {
    const matchCat = selectedCat === 'all' || item.category_id === selectedCat;
    const searchTerm = search.toLowerCase();
    const matchSearch = !search ||
      item.name_id?.toLowerCase().includes(searchTerm) ||
      item.name_en?.toLowerCase().includes(searchTerm);
    return matchCat && matchSearch;
  });

  const addToCart = (item) => {
    if (item.is_sold_out) return;
    setCart(prev => {
      const exists = prev.find(c => c.menu_item_id === item.id);
      if (exists) {
        return prev.map(c => c.menu_item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, {
        menu_item_id: item.id,
        name_id: item.name_id,
        name_en: item.name_en,
        name: lang === 'id' ? item.name_id : item.name_en,
        price: item.price,
        quantity: 1,
        notes: '',
      }];
    });
  };

  const updateQty = (id, qty) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(c => c.menu_item_id !== id));
    } else {
      setCart(prev => prev.map(c => c.menu_item_id === id ? { ...c, quantity: qty } : c));
    }
  };

  const updateNote = (id, note) => {
    setCart(prev => prev.map(c => c.menu_item_id === id ? { ...c, notes: note } : c));
  };

  const removeItem = (id) => {
    setCart(prev => prev.filter(c => c.menu_item_id !== id));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const handleOrder = async () => {
    if (cart.length === 0) return;
    setOrdering(true);
    try {
      const res = await orderAPI.create({
        table_number: isTakeaway ? 'Takeaway' : (tableNumber || 'Meja ?'),
        customer_name: customerName,
        items: cart.map(i => ({
          menu_item_id: i.menu_item_id,
          name: lang === 'id' ? i.name_id : i.name_en,
          price: i.price,
          quantity: i.quantity,
          notes: i.notes,
        })),
        payment_method: paymentMethod,
        tax_rate: TAX_RATE,
      });
      setOrderSuccess(res.data);
      setCart([]);
      setTableNumber('');
      setCustomerName('');
      setShowPayment(false);
      setShowMobileCart(false);
    } catch (e) {
      alert(e.response?.data?.detail || 'Gagal membuat pesanan');
    } finally {
      setOrdering(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="flex items-center justify-center min-h-full bg-background p-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full text-center shadow-xl border border-slate-100 dark:border-slate-700 animate-fade-in-up">
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="text-green-500" size={32} />
          </div>
          <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-white mb-1">
            {t('orderSuccess')}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-2">{orderSuccess.order_number}</p>
          <div className="bg-slate-50 dark:bg-slate-700 rounded-xl p-4 text-left mb-6">
            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300 mb-1">
              <span>{lang === 'id' ? 'Meja' : 'Table'}</span>
              <span className="font-medium">{orderSuccess.table_number}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300 mb-1">
              <span>{t('paymentMethod')}</span>
              <span className="font-medium capitalize">{orderSuccess.payment_method}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-600 mt-2">
              <span>Total</span>
              <span className="text-primary">{formatIDR(orderSuccess.total)}</span>
            </div>
          </div>
          <button
            onClick={() => setOrderSuccess(null)}
            data-testid="new-order-btn"
            className="w-full h-12 bg-primary hover:bg-orange-600 text-white font-bold rounded-xl transition-all active:scale-[0.98] shadow-md shadow-primary/30"
          >
            {t('newOrder')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex overflow-hidden bg-background">
      {/* Menu Section */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Search + header */}
        <div className="px-4 pt-4 pb-2 bg-background border-b border-slate-100 dark:border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('searchMenu')}
                data-testid="pos-search-input"
                className="w-full h-11 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>
            {/* Mobile cart button */}
            <button
              onClick={() => setShowMobileCart(true)}
              data-testid="mobile-cart-btn"
              className="lg:hidden relative h-11 w-11 rounded-xl bg-primary text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-primary/30"
            >
              <ShoppingCart size={18} />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          {/* Category tabs */}
          <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setSelectedCat('all')}
              data-testid="cat-all"
              className={`flex-shrink-0 h-9 px-4 rounded-xl text-sm font-medium transition-all ${
                selectedCat === 'all'
                  ? 'bg-primary text-white shadow-md shadow-primary/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary/30'
              }`}
            >
              {t('allCategories')}
            </button>
            {categories.filter(c => c.name_id !== 'Semua').map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(cat.id)}
                data-testid={`cat-${cat.id}`}
                className={`flex-shrink-0 h-9 px-4 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  selectedCat === cat.id
                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary/30'
                }`}
              >
                {lang === 'id' ? cat.name_id : cat.name_en}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <RefreshCw className="animate-spin text-primary" size={24} />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
              {filteredItems.map(item => {
                const inCart = cart.find(c => c.menu_item_id === item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    data-testid={`menu-item-${item.id}`}
                    disabled={item.is_sold_out}
                    className={`pos-item-card relative bg-white dark:bg-slate-800 rounded-xl overflow-hidden border shadow-sm text-left transition-all ${
                      item.is_sold_out
                        ? 'opacity-60 cursor-not-allowed border-slate-100 dark:border-slate-700'
                        : inCart
                        ? 'border-primary shadow-primary/15 shadow-md'
                        : 'border-slate-100 dark:border-slate-700 hover:border-primary/30 hover:shadow-md cursor-pointer'
                    }`}
                  >
                    {/* Image */}
                    <div className="aspect-[4/3] relative overflow-hidden bg-slate-100 dark:bg-slate-700">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name_id}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl">🍽️</div>
                      )}
                      {item.is_sold_out && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">{t('soldOut')}</span>
                        </div>
                      )}
                      {inCart && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shadow">
                          {inCart.quantity}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white leading-tight line-clamp-2">
                        {lang === 'id' ? item.name_id : item.name_en}
                      </p>
                      <p className="text-primary font-bold text-sm mt-1">{formatIDR(item.price)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart - Desktop */}
      <div className="hidden lg:flex w-80 xl:w-96 flex-col bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700">
        <CartPanel
          t={t} lang={lang}
          cart={cart} cartCount={cartCount}
          subtotal={subtotal} tax={tax} total={total}
          tableNumber={tableNumber} setTableNumber={setTableNumber}
          customerName={customerName} setCustomerName={setCustomerName}
          isTakeaway={isTakeaway} setIsTakeaway={setIsTakeaway}
          updateQty={updateQty} updateNote={updateNote} removeItem={removeItem}
          setCart={setCart}
          showPayment={showPayment} setShowPayment={setShowPayment}
          paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod}
          handleOrder={handleOrder} ordering={ordering}
        />
      </div>

      {/* Cart - Mobile Overlay */}
      {showMobileCart && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowMobileCart(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-white dark:bg-slate-800 flex flex-col animate-slide-in-right">
            <div className="flex items-center justify-between px-4 pt-4 pb-2 border-b border-slate-100 dark:border-slate-700">
              <h2 className="font-heading font-bold text-slate-900 dark:text-white">{t('cart')}</h2>
              <button onClick={() => setShowMobileCart(false)}>
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            <CartPanel
              t={t} lang={lang}
              cart={cart} cartCount={cartCount}
              subtotal={subtotal} tax={tax} total={total}
              tableNumber={tableNumber} setTableNumber={setTableNumber}
              customerName={customerName} setCustomerName={setCustomerName}
              isTakeaway={isTakeaway} setIsTakeaway={setIsTakeaway}
              updateQty={updateQty} updateNote={updateNote} removeItem={removeItem}
              setCart={setCart}
              showPayment={showPayment} setShowPayment={setShowPayment}
              paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod}
              handleOrder={handleOrder} ordering={ordering}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function CartPanel({
  t, lang, cart, cartCount, subtotal, tax, total,
  tableNumber, setTableNumber, customerName, setCustomerName,
  isTakeaway, setIsTakeaway, updateQty, updateNote, removeItem, setCart,
  showPayment, setShowPayment, paymentMethod, setPaymentMethod,
  handleOrder, ordering
}) {
  return (
    <>
      {/* Cart header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-primary" />
            <h2 className="font-heading font-bold text-slate-900 dark:text-white">{t('cart')}</h2>
            {cartCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          {cart.length > 0 && (
            <button
              onClick={() => setCart([])}
              data-testid="clear-cart-btn"
              className="text-xs text-slate-400 hover:text-red-500 transition-colors"
            >
              {t('clearCart')}
            </button>
          )}
        </div>

        {/* Table / Takeaway */}
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => setIsTakeaway(false)}
            data-testid="btn-dine-in"
            className={`flex-1 h-9 rounded-xl text-sm font-medium transition-all ${
              !isTakeaway ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {lang === 'id' ? 'Meja' : 'Dine In'}
          </button>
          <button
            onClick={() => setIsTakeaway(true)}
            data-testid="btn-takeaway"
            className={`flex-1 h-9 rounded-xl text-sm font-medium transition-all ${
              isTakeaway ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t('takeaway')}
          </button>
        </div>

        {!isTakeaway && (
          <input
            value={tableNumber}
            onChange={e => setTableNumber(e.target.value)}
            placeholder={`${t('tableNumber')} (1, 2, 3...)`}
            data-testid="table-number-input"
            className="w-full h-10 px-3 mt-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
          />
        )}
        <input
          value={customerName}
          onChange={e => setCustomerName(e.target.value)}
          placeholder={t('customerName') + ' (opsional)'}
          data-testid="customer-name-input"
          className="w-full h-10 px-3 mt-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-primary transition-all"
        />
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-300 dark:text-slate-600">
            <ShoppingCart size={40} className="mb-3" />
            <p className="text-sm">{t('emptyCart')}</p>
          </div>
        ) : (
          cart.map(item => (
            <CartItem
              key={item.menu_item_id}
              item={item}
              onQty={updateQty}
              onNote={updateNote}
              onRemove={removeItem}
              lang={lang}
            />
          ))
        )}
      </div>

      {/* Summary & Pay */}
      {cart.length > 0 && (
        <div className="p-4 border-t border-slate-100 dark:border-slate-700">
          {!showPayment ? (
            <>
              <div className="space-y-1.5 mb-3">
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>{t('subtotal')}</span>
                  <span>{formatIDR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                  <span>{t('tax')}</span>
                  <span>{formatIDR(tax)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1.5 border-t border-slate-100 dark:border-slate-600">
                  <span>{t('total')}</span>
                  <span className="text-primary text-lg">{formatIDR(total)}</span>
                </div>
              </div>
              <button
                onClick={() => setShowPayment(true)}
                data-testid="pay-now-btn"
                style={{ position: 'relative', zIndex: 10 }}
                className="w-full h-14 bg-primary hover:bg-orange-600 text-white font-bold text-lg rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-primary/30 flex items-center justify-center gap-2"
              >
                {t('payNow')}
                <ChevronRight size={20} />
              </button>
            </>
          ) : (
            <>
              <h3 className="font-heading font-semibold text-slate-900 dark:text-white mb-3">{t('paymentMethod')}</h3>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { key: 'cash', label: t('cash'), emoji: '💵' },
                  { key: 'card', label: t('card'), emoji: '💳' },
                  { key: 'ewallet', label: t('ewallet'), emoji: '📱' },
                ].map(pm => (
                  <button
                    key={pm.key}
                    onClick={() => setPaymentMethod(pm.key)}
                    data-testid={`payment-${pm.key}`}
                    className={`h-14 rounded-xl flex flex-col items-center justify-center text-xs font-medium transition-all ${
                      paymentMethod === pm.key
                        ? 'bg-primary text-white shadow-md shadow-primary/20'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                    }`}
                  >
                    <span className="text-lg mb-0.5">{pm.emoji}</span>
                    {pm.label}
                  </button>
                ))}
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-white mb-3">
                <span>Total</span>
                <span className="text-primary text-xl">{formatIDR(total)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowPayment(false)}
                  data-testid="back-to-cart-btn"
                  className="flex-1 h-12 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleOrder}
                  disabled={ordering}
                  data-testid="confirm-payment-btn"
                  style={{ position: 'relative', zIndex: 10 }}
                  className="flex-1 h-12 bg-primary hover:bg-orange-600 text-white font-bold rounded-xl transition-all active:scale-[0.98] shadow-md shadow-primary/30 disabled:opacity-60"
                >
                  {ordering ? '...' : t('confirmPayment')}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
