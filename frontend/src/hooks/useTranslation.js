import { useState, useCallback } from 'react';

const translations = {
  id: {
    // Nav
    dashboard: 'Dashboard',
    pos: 'POS Kasir',
    menu: 'Manajemen Menu',
    kitchen: 'Dapur',
    orders: 'Riwayat Pesanan',
    customers: 'Pelanggan',
    inventory: 'Stok',
    employees: 'Karyawan',
    reports: 'Laporan',
    settings: 'Pengaturan',
    logout: 'Keluar',

    // Auth
    login: 'Masuk',
    loginTitle: 'Selamat Datang',
    loginSubtitle: 'Masuk ke sistem POS Restoran',
    email: 'Email',
    password: 'Password',
    loginBtn: 'Masuk',
    loggingIn: 'Memuat...',

    // Dashboard
    todayRevenue: 'Pendapatan Hari Ini',
    todayOrders: 'Pesanan Hari Ini',
    avgOrder: 'Rata-rata Pesanan',
    pendingOrders: 'Pesanan Aktif',
    topItems: 'Menu Terlaris',
    weeklySales: 'Penjualan 7 Hari',
    revenue: 'Pendapatan',

    // POS
    searchMenu: 'Cari menu...',
    allCategories: 'Semua',
    addToCart: 'Tambah',
    cart: 'Keranjang',
    emptyCart: 'Keranjang kosong',
    tableNumber: 'Nomor Meja',
    takeaway: 'Bawa Pulang',
    customerName: 'Nama Pelanggan',
    notes: 'Catatan',
    subtotal: 'Subtotal',
    tax: 'Pajak (10%)',
    total: 'Total',
    payNow: 'Bayar Sekarang',
    payment: 'Pembayaran',
    paymentMethod: 'Metode Pembayaran',
    cash: 'Tunai',
    card: 'Kartu',
    ewallet: 'E-Wallet',
    confirmPayment: 'Konfirmasi Pembayaran',
    orderSuccess: 'Pesanan Berhasil!',
    soldOut: 'Habis',
    qty: 'Jml',
    remove: 'Hapus',
    clearCart: 'Kosongkan',
    newOrder: 'Pesanan Baru',

    // Menu Management
    addMenu: 'Tambah Menu',
    editMenu: 'Edit Menu',
    deleteMenu: 'Hapus Menu',
    menuName: 'Nama Menu (ID)',
    menuNameEn: 'Nama Menu (EN)',
    category: 'Kategori',
    price: 'Harga',
    description: 'Deskripsi',
    imageUrl: 'URL Gambar',
    available: 'Tersedia',
    addCategory: 'Tambah Kategori',
    categoryName: 'Nama Kategori (ID)',
    categoryNameEn: 'Nama Kategori (EN)',
    save: 'Simpan',
    cancel: 'Batal',
    delete: 'Hapus',
    confirmDelete: 'Yakin ingin menghapus?',
    markSoldOut: 'Tandai Habis',
    markAvailable: 'Tandai Tersedia',

    // Orders
    orderNumber: 'No. Pesanan',
    table: 'Meja',
    status: 'Status',
    statusNew: 'Baru',
    statusPreparing: 'Diproses',
    statusReady: 'Siap',
    statusCompleted: 'Selesai',
    statusCancelled: 'Dibatalkan',
    createdAt: 'Waktu',
    cashier: 'Kasir',
    items: 'Item',
    filter: 'Filter',
    allStatus: 'Semua Status',
    today: 'Hari Ini',
    exportCSV: 'Ekspor CSV',

    // Kitchen
    kitchenDisplay: 'Kitchen Display',
    newOrder_k: 'Pesanan Baru',
    preparing_k: 'Sedang Diproses',
    ready_k: 'Siap Disajikan',
    startPrepare: 'Mulai Proses',
    markReady: 'Tandai Siap',
    markDone: 'Selesai',
    noOrders: 'Tidak ada pesanan',
    orderTime: 'Waktu',

    // General
    loading: 'Memuat...',
    error: 'Terjadi kesalahan',
    success: 'Berhasil',
    name: 'Nama',
    phone: 'Telepon',
    edit: 'Edit',
    add: 'Tambah',
    search: 'Cari',
    close: 'Tutup',
    confirm: 'Konfirmasi',
    noData: 'Tidak ada data',
    actions: 'Aksi',
    role: 'Role',
    admin: 'Admin',
    cashier_r: 'Kasir',
    kitchen_r: 'Dapur',
    active: 'Aktif',
    inactive: 'Tidak Aktif',
  },
  en: {
    // Nav
    dashboard: 'Dashboard',
    pos: 'POS Cashier',
    menu: 'Menu Management',
    kitchen: 'Kitchen',
    orders: 'Order History',
    customers: 'Customers',
    inventory: 'Inventory',
    employees: 'Employees',
    reports: 'Reports',
    settings: 'Settings',
    logout: 'Logout',

    // Auth
    login: 'Login',
    loginTitle: 'Welcome Back',
    loginSubtitle: 'Sign in to Restaurant POS',
    email: 'Email',
    password: 'Password',
    loginBtn: 'Sign In',
    loggingIn: 'Loading...',

    // Dashboard
    todayRevenue: "Today's Revenue",
    todayOrders: "Today's Orders",
    avgOrder: 'Avg. Order Value',
    pendingOrders: 'Active Orders',
    topItems: 'Top Selling Items',
    weeklySales: '7-Day Sales',
    revenue: 'Revenue',

    // POS
    searchMenu: 'Search menu...',
    allCategories: 'All',
    addToCart: 'Add',
    cart: 'Cart',
    emptyCart: 'Cart is empty',
    tableNumber: 'Table Number',
    takeaway: 'Takeaway',
    customerName: 'Customer Name',
    notes: 'Notes',
    subtotal: 'Subtotal',
    tax: 'Tax (10%)',
    total: 'Total',
    payNow: 'Pay Now',
    payment: 'Payment',
    paymentMethod: 'Payment Method',
    cash: 'Cash',
    card: 'Card',
    ewallet: 'E-Wallet',
    confirmPayment: 'Confirm Payment',
    orderSuccess: 'Order Successful!',
    soldOut: 'Sold Out',
    qty: 'Qty',
    remove: 'Remove',
    clearCart: 'Clear Cart',
    newOrder: 'New Order',

    // Menu Management
    addMenu: 'Add Item',
    editMenu: 'Edit Item',
    deleteMenu: 'Delete Item',
    menuName: 'Item Name (ID)',
    menuNameEn: 'Item Name (EN)',
    category: 'Category',
    price: 'Price',
    description: 'Description',
    imageUrl: 'Image URL',
    available: 'Available',
    addCategory: 'Add Category',
    categoryName: 'Category Name (ID)',
    categoryNameEn: 'Category Name (EN)',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    confirmDelete: 'Confirm delete?',
    markSoldOut: 'Mark Sold Out',
    markAvailable: 'Mark Available',

    // Orders
    orderNumber: 'Order No.',
    table: 'Table',
    status: 'Status',
    statusNew: 'New',
    statusPreparing: 'Preparing',
    statusReady: 'Ready',
    statusCompleted: 'Completed',
    statusCancelled: 'Cancelled',
    createdAt: 'Time',
    cashier: 'Cashier',
    items: 'Items',
    filter: 'Filter',
    allStatus: 'All Status',
    today: 'Today',
    exportCSV: 'Export CSV',

    // Kitchen
    kitchenDisplay: 'Kitchen Display',
    newOrder_k: 'New Orders',
    preparing_k: 'Preparing',
    ready_k: 'Ready to Serve',
    startPrepare: 'Start Preparing',
    markReady: 'Mark Ready',
    markDone: 'Done',
    noOrders: 'No orders',
    orderTime: 'Time',

    // General
    loading: 'Loading...',
    error: 'An error occurred',
    success: 'Success',
    name: 'Name',
    phone: 'Phone',
    edit: 'Edit',
    add: 'Add',
    search: 'Search',
    close: 'Close',
    confirm: 'Confirm',
    noData: 'No data',
    actions: 'Actions',
    role: 'Role',
    admin: 'Admin',
    cashier_r: 'Cashier',
    kitchen_r: 'Kitchen',
    active: 'Active',
    inactive: 'Inactive',
  }
};

let globalLang = 'id';
const listeners = new Set();

export function useTranslation() {
  const [lang, setLangState] = useState(
    () => localStorage.getItem('pos_lang') || 'id'
  );

  const setLang = (newLang) => {
    globalLang = newLang;
    localStorage.setItem('pos_lang', newLang);
    listeners.forEach(fn => fn(newLang));
  };

  const t = useCallback((key) => {
    return translations[lang]?.[key] || translations['id']?.[key] || key;
  }, [lang]);

  const toggleLang = () => setLang(lang === 'id' ? 'en' : 'id');

  return { t, lang, setLang, toggleLang };
}

export default translations;
