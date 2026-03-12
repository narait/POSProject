"""Backend API tests for Restaurant POS system"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture(scope="module")
def admin_token():
    resp = requests.post(f"{BASE_URL}/api/auth/login",
        data={"username": "admin@resto.com", "password": "admin123"})
    assert resp.status_code == 200
    return resp.json()["access_token"]

@pytest.fixture(scope="module")
def cashier_token():
    resp = requests.post(f"{BASE_URL}/api/auth/login",
        data={"username": "kasir@resto.com", "password": "kasir123"})
    assert resp.status_code == 200
    return resp.json()["access_token"]

@pytest.fixture(scope="module")
def kitchen_token():
    resp = requests.post(f"{BASE_URL}/api/auth/login",
        data={"username": "dapur@resto.com", "password": "dapur123"})
    assert resp.status_code == 200
    return resp.json()["access_token"]

# Auth tests
class TestAuth:
    def test_admin_login(self):
        resp = requests.post(f"{BASE_URL}/api/auth/login",
            data={"username": "admin@resto.com", "password": "admin123"})
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert data["user"]["role"] == "admin"

    def test_cashier_login(self):
        resp = requests.post(f"{BASE_URL}/api/auth/login",
            data={"username": "kasir@resto.com", "password": "kasir123"})
        assert resp.status_code == 200
        assert resp.json()["user"]["role"] == "cashier"

    def test_kitchen_login(self):
        resp = requests.post(f"{BASE_URL}/api/auth/login",
            data={"username": "dapur@resto.com", "password": "dapur123"})
        assert resp.status_code == 200
        assert resp.json()["user"]["role"] == "kitchen"

    def test_invalid_login(self):
        resp = requests.post(f"{BASE_URL}/api/auth/login",
            data={"username": "wrong@resto.com", "password": "wrong"})
        assert resp.status_code in [401, 400]

    def test_auth_me(self, admin_token):
        resp = requests.get(f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        assert resp.json()["email"] == "admin@resto.com"

    def test_admin_token(self, admin_token):
        pass  # just ensure fixture works

# Menu tests
class TestMenu:
    def test_get_menu_items(self, admin_token):
        resp = requests.get(f"{BASE_URL}/api/menu-items",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        assert len(data) > 0

    def test_menu_item_structure(self, admin_token):
        resp = requests.get(f"{BASE_URL}/api/menu-items",
            headers={"Authorization": f"Bearer {admin_token}"})
        item = resp.json()[0]
        # Menu items use bilingual names: name_id (Indonesian) and name_en (English)
        assert "name_id" in item or "name_en" in item
        assert "price" in item
        assert "category_id" in item

    def test_get_categories(self, admin_token):
        resp = requests.get(f"{BASE_URL}/api/categories",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        assert len(resp.json()) > 0

# Dashboard tests
class TestDashboard:
    def test_dashboard_stats(self, admin_token):
        resp = requests.get(f"{BASE_URL}/api/dashboard/stats",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        data = resp.json()
        assert "today_revenue" in data or "revenue" in data or "total_orders" in data

# Orders tests
class TestOrders:
    def test_get_orders(self, admin_token):
        resp = requests.get(f"{BASE_URL}/api/orders",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_create_order(self, cashier_token, admin_token):
        # Get a menu item first
        menu_resp = requests.get(f"{BASE_URL}/api/menu-items",
            headers={"Authorization": f"Bearer {admin_token}"})
        item = menu_resp.json()[0]
        
        # OrderCreate schema: table_number, items (menu_item_id, quantity, price, name), payment_method, tax_rate
        order_data = {
            "table_number": "T1",
            "items": [{"menu_item_id": item["id"], "quantity": 1, "price": item["price"], "name": item["name_id"]}],
            "payment_method": "cash",
            "tax_rate": 0.1
        }
        resp = requests.post(f"{BASE_URL}/api/orders",
            json=order_data,
            headers={"Authorization": f"Bearer {cashier_token}"})
        assert resp.status_code in [200, 201]
        data = resp.json()
        assert "order_number" in data
        assert data["status"] == "new"
