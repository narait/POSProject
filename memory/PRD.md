# Restaurant POS System - PRD

## Problem Statement
Build a complete web-based Restaurant POS (Point of Sale) system for small to medium restaurants. The system must be modern, responsive, and easy to use on desktop, tablet, and mobile devices.

## Architecture
- **Frontend**: React (CRA + Tailwind CSS + Shadcn UI)
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: JWT Bearer Token

## User Personas
1. **Admin** - Restaurant owner / Manager (full access)
2. **Kasir** - Cashier (POS, orders, customers)
3. **Dapur** - Kitchen staff (kitchen display, order status updates)

## Core Requirements (Static)
- Bilingual UI (Indonesian / English) with toggle
- IDR (Rupiah) currency formatting
- Default Light Mode with Dark Mode toggle
- Role-based access control (Admin / Cashier / Kitchen)
- Touch-friendly UI (min 48px touch targets)
- Responsive for desktop, tablet, mobile

## What's Been Implemented (March 2026)

### Backend API (/api prefix)
- **Auth**: POST /auth/login, GET /auth/me
- **Categories**: CRUD /categories
- **Menu Items**: CRUD /menu-items, PATCH toggle-sold-out
- **Orders**: CRUD /orders, GET /orders/pending (kitchen), PATCH status update
- **Dashboard**: GET /dashboard/stats (real-time stats + weekly chart data)
- **Employees**: CRUD /employees (admin only)
- **Customers**: CRUD /customers
- **Inventory**: CRUD /inventory
- **Reports**: GET /reports/daily, GET /reports/summary
- **Init**: POST /init (seed data)

### Frontend Pages
1. **Login Page** - Clean login with demo account shortcuts
2. **Dashboard** - Revenue stats, weekly sales chart (Area + Bar), top items
3. **POS Interface** - Touch-friendly grid + cart panel with checkout flow
4. **Menu Management** - CRUD for menu items + categories
5. **Kitchen Display** - Real-time Kanban (New → Preparing → Ready)
6. **Orders History** - Filterable orders table + detail modal + CSV export
7. **Customer Management** - Customer CRUD with spending stats
8. **Inventory Management** - Stock tracking with low-stock alerts
9. **Employee Management** - Staff CRUD with role assignment
10. **Reports** - Daily report with charts (Bar + Pie) + CSV export

### Seed Data
- 3 Users: admin@resto.com, kasir@resto.com, dapur@resto.com (passwords: admin123, kasir123, dapur123)
- 4 Categories + "Semua" (All)
- 11 Menu Items with images

## Database Collections
- `users` - employees with roles
- `categories` - menu categories
- `menu_items` - menu items with bilingual names
- `orders` - orders with items embedded
- `customers` - customer profiles
- `inventory` - stock tracking
- `status_checks` - legacy

## P0 Features (Done)
- [x] JWT Authentication with RBAC
- [x] POS Interface with cart + checkout
- [x] Menu Management (CRUD)
- [x] Kitchen Display
- [x] Dashboard with charts
- [x] Orders History + CSV export
- [x] Dark Mode toggle
- [x] Bilingual (ID/EN) toggle

## P1 Features (Backlog)
- [ ] Receipt PDF generation
- [ ] QR code ordering
- [ ] Multi-branch support
- [ ] Sales trend comparison (week over week)
- [ ] Customer loyalty points management
- [ ] Bulk menu import from CSV
- [ ] Print receipt via browser print
- [ ] Push notifications for new orders (WebSocket)

## P2 Features (Future)
- [ ] Online ordering integration
- [ ] Payment gateway (Stripe/Midtrans)
- [ ] Multi-language beyond ID/EN
- [ ] Mobile app (React Native)
