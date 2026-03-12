from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, BeforeValidator
from typing import Optional, List, Annotated, Any
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
from bson import ObjectId
from dotenv import load_dotenv
import os
import logging
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# --- DB Setup ---
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# --- JWT / Auth ---
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRE_HOURS = int(os.environ.get('JWT_EXPIRE_HOURS', 24))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if user is None:
        raise credentials_exception
    return user

def require_roles(*roles):
    async def role_checker(current_user=Depends(get_current_user)):
        if current_user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return role_checker

# --- PyObjectId Helper ---
PyObjectId = Annotated[str, BeforeValidator(str)]

def doc_to_dict(doc) -> dict:
    if doc is None:
        return None
    d = dict(doc)
    if "_id" in d:
        d["id"] = str(d.pop("_id"))
    return d

# --- Pydantic Models ---
class UserCreate(BaseModel):
    email: str
    full_name: str
    password: str
    role: str = "cashier"

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool

class CategoryCreate(BaseModel):
    name_id: str
    name_en: str
    icon: str = "Utensils"
    order: int = 0

class CategoryUpdate(BaseModel):
    name_id: Optional[str] = None
    name_en: Optional[str] = None
    icon: Optional[str] = None
    order: Optional[int] = None

class MenuItemCreate(BaseModel):
    category_id: str
    name_id: str
    name_en: str
    price: float
    description: str = ""
    image_url: str = ""
    is_available: bool = True

class MenuItemUpdate(BaseModel):
    category_id: Optional[str] = None
    name_id: Optional[str] = None
    name_en: Optional[str] = None
    price: Optional[float] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_available: Optional[bool] = None
    is_sold_out: Optional[bool] = None

class OrderItemIn(BaseModel):
    menu_item_id: str
    name: str
    price: float
    quantity: int
    notes: str = ""

class OrderCreate(BaseModel):
    table_number: str
    customer_name: str = ""
    items: List[OrderItemIn]
    payment_method: str
    tax_rate: float = 0.1

class OrderStatusUpdate(BaseModel):
    status: str

class CustomerCreate(BaseModel):
    name: str
    phone: str = ""
    email: str = ""

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None

class InventoryCreate(BaseModel):
    name: str
    unit: str
    quantity: float
    min_quantity: float = 0

class InventoryUpdate(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None
    quantity: Optional[float] = None
    min_quantity: Optional[float] = None

# --- App ---
app = FastAPI(title="Restaurant POS API")
api_router = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ========================
# AUTH ROUTES
# ========================
auth_router = APIRouter(prefix="/auth", tags=["Auth"])

@auth_router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await db.users.find_one({"email": form_data.username})
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Email atau password salah")
    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Akun tidak aktif")
    token = create_access_token({"sub": str(user["_id"]), "role": user["role"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"],
        }
    }

@auth_router.get("/me")
async def get_me(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user["_id"]),
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "role": current_user["role"],
        "is_active": current_user.get("is_active", True),
    }

# ========================
# EMPLOYEE / USER ROUTES
# ========================
emp_router = APIRouter(prefix="/employees", tags=["Employees"])

@emp_router.get("")
async def list_employees(current_user=Depends(require_roles("admin"))):
    users = await db.users.find({}, {"hashed_password": 0}).to_list(200)
    return [doc_to_dict(u) for u in users]

@emp_router.post("")
async def create_employee(data: UserCreate, current_user=Depends(require_roles("admin"))):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")
    doc = {
        "email": data.email,
        "full_name": data.full_name,
        "hashed_password": hash_password(data.password),
        "role": data.role,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.users.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("hashed_password")
    return doc

@emp_router.put("/{emp_id}")
async def update_employee(emp_id: str, data: UserUpdate, current_user=Depends(require_roles("admin"))):
    update = {}
    if data.full_name is not None:
        update["full_name"] = data.full_name
    if data.role is not None:
        update["role"] = data.role
    if data.is_active is not None:
        update["is_active"] = data.is_active
    if data.password is not None:
        update["hashed_password"] = hash_password(data.password)
    if not update:
        raise HTTPException(status_code=400, detail="Tidak ada data yang diupdate")
    await db.users.update_one({"_id": ObjectId(emp_id)}, {"$set": update})
    updated = await db.users.find_one({"_id": ObjectId(emp_id)}, {"hashed_password": 0})
    return doc_to_dict(updated)

@emp_router.delete("/{emp_id}")
async def delete_employee(emp_id: str, current_user=Depends(require_roles("admin"))):
    if str(current_user["_id"]) == emp_id:
        raise HTTPException(status_code=400, detail="Tidak bisa menghapus akun sendiri")
    await db.users.delete_one({"_id": ObjectId(emp_id)})
    return {"message": "Karyawan dihapus"}

# ========================
# CATEGORY ROUTES
# ========================
cat_router = APIRouter(prefix="/categories", tags=["Categories"])

@cat_router.get("")
async def list_categories(current_user=Depends(get_current_user)):
    cats = await db.categories.find({}).sort("order", 1).to_list(100)
    return [doc_to_dict(c) for c in cats]

@cat_router.post("")
async def create_category(data: CategoryCreate, current_user=Depends(require_roles("admin"))):
    doc = {
        "name_id": data.name_id,
        "name_en": data.name_en,
        "icon": data.icon,
        "order": data.order,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.categories.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@cat_router.put("/{cat_id}")
async def update_category(cat_id: str, data: CategoryUpdate, current_user=Depends(require_roles("admin"))):
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    await db.categories.update_one({"_id": ObjectId(cat_id)}, {"$set": update})
    updated = await db.categories.find_one({"_id": ObjectId(cat_id)})
    return doc_to_dict(updated)

@cat_router.delete("/{cat_id}")
async def delete_category(cat_id: str, current_user=Depends(require_roles("admin"))):
    await db.categories.delete_one({"_id": ObjectId(cat_id)})
    return {"message": "Kategori dihapus"}

# ========================
# MENU ITEM ROUTES
# ========================
menu_router = APIRouter(prefix="/menu-items", tags=["Menu Items"])

@menu_router.get("")
async def list_menu_items(category_id: Optional[str] = None, current_user=Depends(get_current_user)):
    query = {}
    if category_id:
        query["category_id"] = category_id
    items = await db.menu_items.find(query).to_list(500)
    return [doc_to_dict(i) for i in items]

@menu_router.post("")
async def create_menu_item(data: MenuItemCreate, current_user=Depends(require_roles("admin"))):
    doc = {
        "category_id": data.category_id,
        "name_id": data.name_id,
        "name_en": data.name_en,
        "price": data.price,
        "description": data.description,
        "image_url": data.image_url,
        "is_available": data.is_available,
        "is_sold_out": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.menu_items.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@menu_router.put("/{item_id}")
async def update_menu_item(item_id: str, data: MenuItemUpdate, current_user=Depends(require_roles("admin"))):
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    await db.menu_items.update_one({"_id": ObjectId(item_id)}, {"$set": update})
    updated = await db.menu_items.find_one({"_id": ObjectId(item_id)})
    return doc_to_dict(updated)

@menu_router.delete("/{item_id}")
async def delete_menu_item(item_id: str, current_user=Depends(require_roles("admin"))):
    await db.menu_items.delete_one({"_id": ObjectId(item_id)})
    return {"message": "Menu dihapus"}

@menu_router.patch("/{item_id}/toggle-sold-out")
async def toggle_sold_out(item_id: str, current_user=Depends(require_roles("admin", "cashier"))):
    item = await db.menu_items.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Menu tidak ditemukan")
    new_val = not item.get("is_sold_out", False)
    await db.menu_items.update_one({"_id": ObjectId(item_id)}, {"$set": {"is_sold_out": new_val}})
    return {"is_sold_out": new_val}

# ========================
# ORDER ROUTES
# ========================
order_router = APIRouter(prefix="/orders", tags=["Orders"])

async def get_next_order_number() -> str:
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    count = await db.orders.count_documents({"order_date": today})
    return f"ORD-{today}-{str(count + 1).zfill(3)}"

@order_router.get("")
async def list_orders(
    status: Optional[str] = None,
    date: Optional[str] = None,
    limit: int = 50,
    current_user=Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if date:
        query["order_date"] = date
    orders = await db.orders.find(query).sort("created_at", -1).to_list(limit)
    return [doc_to_dict(o) for o in orders]

@order_router.get("/pending")
async def get_pending_orders(current_user=Depends(get_current_user)):
    orders = await db.orders.find({"status": {"$in": ["new", "preparing"]}}).sort("created_at", 1).to_list(100)
    return [doc_to_dict(o) for o in orders]

@order_router.get("/{order_id}")
async def get_order(order_id: str, current_user=Depends(get_current_user)):
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    if not order:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")
    return doc_to_dict(order)

@order_router.post("")
async def create_order(data: OrderCreate, current_user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    order_number = await get_next_order_number()
    
    subtotal = sum(item.price * item.quantity for item in data.items)
    tax = subtotal * data.tax_rate
    total = subtotal + tax
    
    items_list = [
        {
            "menu_item_id": item.menu_item_id,
            "name": item.name,
            "price": item.price,
            "quantity": item.quantity,
            "notes": item.notes,
            "subtotal": item.price * item.quantity,
        }
        for item in data.items
    ]
    
    doc = {
        "order_number": order_number,
        "order_date": today,
        "table_number": data.table_number,
        "customer_name": data.customer_name,
        "items": items_list,
        "subtotal": subtotal,
        "tax": tax,
        "tax_rate": data.tax_rate,
        "total": total,
        "payment_method": data.payment_method,
        "status": "new",
        "cashier_id": str(current_user["_id"]),
        "cashier_name": current_user.get("full_name", ""),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.orders.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    
    # Update customer order count if customer_name provided
    if data.customer_name:
        await db.customers.update_one(
            {"name": data.customer_name},
            {"$inc": {"total_orders": 1, "total_spent": total}},
            upsert=False
        )
    
    # Update menu item sales count
    for item in data.items:
        await db.menu_items.update_one(
            {"_id": ObjectId(item.menu_item_id)},
            {"$inc": {"sales_count": item.quantity}},
        )
    
    return doc

@order_router.patch("/{order_id}/status")
async def update_order_status(order_id: str, data: OrderStatusUpdate, current_user=Depends(get_current_user)):
    valid_statuses = ["new", "preparing", "ready", "completed", "cancelled"]
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Status tidak valid")
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": data.status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": data.status}

# ========================
# DASHBOARD ROUTES
# ========================
dash_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@dash_router.get("/stats")
async def get_dashboard_stats(current_user=Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    
    today_orders = await db.orders.find({"order_date": today, "status": {"$ne": "cancelled"}}).to_list(1000)
    
    total_revenue = sum(o.get("total", 0) for o in today_orders)
    total_orders = len(today_orders)
    avg_order = total_revenue / total_orders if total_orders > 0 else 0
    
    pending_orders = await db.orders.count_documents({"status": {"$in": ["new", "preparing"]}})
    
    # Top selling items today
    item_sales = {}
    for order in today_orders:
        for item in order.get("items", []):
            name = item.get("name", "")
            qty = item.get("quantity", 0)
            item_sales[name] = item_sales.get(name, 0) + qty
    
    top_items = sorted(item_sales.items(), key=lambda x: x[1], reverse=True)[:5]
    
    # Last 7 days revenue
    weekly_data = []
    for i in range(6, -1, -1):
        from datetime import date
        d = datetime.now(timezone.utc)
        day_offset = d - timedelta(days=i)
        day_str = day_offset.strftime("%Y%m%d")
        day_label = day_offset.strftime("%d/%m")
        day_orders = await db.orders.find({"order_date": day_str, "status": {"$ne": "cancelled"}}).to_list(1000)
        day_revenue = sum(o.get("total", 0) for o in day_orders)
        weekly_data.append({"date": day_label, "revenue": day_revenue, "orders": len(day_orders)})
    
    return {
        "today_revenue": total_revenue,
        "today_orders": total_orders,
        "avg_order_value": avg_order,
        "pending_orders": pending_orders,
        "top_items": [{"name": k, "quantity": v} for k, v in top_items],
        "weekly_data": weekly_data,
    }

# ========================
# CUSTOMER ROUTES
# ========================
cust_router = APIRouter(prefix="/customers", tags=["Customers"])

@cust_router.get("")
async def list_customers(current_user=Depends(get_current_user)):
    customers = await db.customers.find({}).sort("name", 1).to_list(500)
    return [doc_to_dict(c) for c in customers]

@cust_router.post("")
async def create_customer(data: CustomerCreate, current_user=Depends(get_current_user)):
    existing = await db.customers.find_one({"phone": data.phone}) if data.phone else None
    if existing:
        raise HTTPException(status_code=400, detail="Nomor telepon sudah terdaftar")
    doc = {
        "name": data.name,
        "phone": data.phone,
        "email": data.email,
        "total_orders": 0,
        "total_spent": 0,
        "loyalty_points": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.customers.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@cust_router.put("/{cust_id}")
async def update_customer(cust_id: str, data: CustomerUpdate, current_user=Depends(get_current_user)):
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    await db.customers.update_one({"_id": ObjectId(cust_id)}, {"$set": update})
    updated = await db.customers.find_one({"_id": ObjectId(cust_id)})
    return doc_to_dict(updated)

@cust_router.delete("/{cust_id}")
async def delete_customer(cust_id: str, current_user=Depends(require_roles("admin"))):
    await db.customers.delete_one({"_id": ObjectId(cust_id)})
    return {"message": "Pelanggan dihapus"}

# ========================
# INVENTORY ROUTES
# ========================
inv_router = APIRouter(prefix="/inventory", tags=["Inventory"])

@inv_router.get("")
async def list_inventory(current_user=Depends(get_current_user)):
    items = await db.inventory.find({}).sort("name", 1).to_list(500)
    return [doc_to_dict(i) for i in items]

@inv_router.post("")
async def create_inventory(data: InventoryCreate, current_user=Depends(require_roles("admin"))):
    doc = {
        "name": data.name,
        "unit": data.unit,
        "quantity": data.quantity,
        "min_quantity": data.min_quantity,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.inventory.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@inv_router.put("/{inv_id}")
async def update_inventory(inv_id: str, data: InventoryUpdate, current_user=Depends(require_roles("admin"))):
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.inventory.update_one({"_id": ObjectId(inv_id)}, {"$set": update})
    updated = await db.inventory.find_one({"_id": ObjectId(inv_id)})
    return doc_to_dict(updated)

@inv_router.delete("/{inv_id}")
async def delete_inventory(inv_id: str, current_user=Depends(require_roles("admin"))):
    await db.inventory.delete_one({"_id": ObjectId(inv_id)})
    return {"message": "Stok dihapus"}

# ========================
# REPORTS ROUTES
# ========================
report_router = APIRouter(prefix="/reports", tags=["Reports"])

@report_router.get("/daily")
async def daily_report(date: Optional[str] = None, current_user=Depends(get_current_user)):
    if not date:
        date = datetime.now(timezone.utc).strftime("%Y%m%d")
    orders = await db.orders.find({"order_date": date, "status": {"$ne": "cancelled"}}).to_list(1000)
    
    revenue = sum(o.get("total", 0) for o in orders)
    item_sales = {}
    category_sales = {}
    
    for order in orders:
        for item in order.get("items", []):
            name = item.get("name", "")
            qty = item.get("quantity", 0)
            sub = item.get("subtotal", 0)
            item_sales[name] = {"quantity": item_sales.get(name, {}).get("quantity", 0) + qty,
                                "revenue": item_sales.get(name, {}).get("revenue", 0) + sub}
    
    return {
        "date": date,
        "total_orders": len(orders),
        "total_revenue": revenue,
        "avg_order": revenue / len(orders) if orders else 0,
        "orders": [doc_to_dict(o) for o in orders],
        "item_summary": [{"name": k, **v} for k, v in item_sales.items()],
    }

@report_router.get("/summary")
async def report_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user=Depends(get_current_user)
):
    query = {"status": {"$ne": "cancelled"}}
    if start_date:
        query["order_date"] = {"$gte": start_date}
    if end_date:
        if "order_date" in query:
            query["order_date"]["$lte"] = end_date
        else:
            query["order_date"] = {"$lte": end_date}
    
    orders = await db.orders.find(query).to_list(5000)
    revenue = sum(o.get("total", 0) for o in orders)
    return {
        "total_orders": len(orders),
        "total_revenue": revenue,
        "avg_order": revenue / len(orders) if orders else 0,
    }

# ========================
# INIT / SEED ROUTE
# ========================
@api_router.post("/init")
async def init_database():
    admin = await db.users.find_one({"email": "admin@resto.com"})
    if admin:
        return {"message": "Database sudah diinisialisasi"}
    
    # Create admin
    await db.users.insert_one({
        "email": "admin@resto.com",
        "full_name": "Administrator",
        "hashed_password": hash_password("admin123"),
        "role": "admin",
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    
    # Create cashier
    await db.users.insert_one({
        "email": "kasir@resto.com",
        "full_name": "Kasir Utama",
        "hashed_password": hash_password("kasir123"),
        "role": "cashier",
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    
    # Create kitchen
    await db.users.insert_one({
        "email": "dapur@resto.com",
        "full_name": "Tim Dapur",
        "hashed_password": hash_password("dapur123"),
        "role": "kitchen",
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    
    # Categories
    cats = [
        {"name_id": "Semua", "name_en": "All", "icon": "LayoutGrid", "order": 0},
        {"name_id": "Makanan Utama", "name_en": "Main Course", "icon": "Utensils", "order": 1},
        {"name_id": "Pembuka", "name_en": "Appetizer", "icon": "Salad", "order": 2},
        {"name_id": "Minuman", "name_en": "Beverages", "icon": "Coffee", "order": 3},
        {"name_id": "Dessert", "name_en": "Dessert", "icon": "IceCream", "order": 4},
    ]
    cat_results = []
    for cat in cats:
        cat["is_active"] = True
        cat["created_at"] = datetime.now(timezone.utc).isoformat()
        r = await db.categories.insert_one(cat)
        cat_results.append({"name_id": cat["name_id"], "id": str(r.inserted_id)})
    
    # Find category IDs
    main_id = cat_results[1]["id"]
    app_id = cat_results[2]["id"]
    bev_id = cat_results[3]["id"]
    des_id = cat_results[4]["id"]
    
    # Menu Items
    menu_items = [
        {"category_id": main_id, "name_id": "Nasi Goreng Spesial", "name_en": "Special Fried Rice", "price": 35000, "description": "Nasi goreng dengan telur, ayam, dan sayuran", "image_url": "https://images.unsplash.com/photo-1698634920522-33aa34bce6e4?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": main_id, "name_id": "Mie Goreng Ayam", "name_en": "Chicken Fried Noodles", "price": 32000, "description": "Mie goreng dengan potongan ayam dan sayuran", "image_url": "https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": main_id, "name_id": "Ayam Bakar", "name_en": "Grilled Chicken", "price": 45000, "description": "Ayam bakar dengan bumbu kecap dan sambal", "image_url": "https://images.unsplash.com/photo-1432139509613-5c4255815697?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": main_id, "name_id": "Soto Ayam", "name_en": "Chicken Soto", "price": 28000, "description": "Soto ayam kuning dengan lontong dan pelengkap", "image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": app_id, "name_id": "Lumpia Goreng", "name_en": "Fried Spring Rolls", "price": 18000, "description": "Lumpia renyah isi sayuran dan udang", "image_url": "https://images.unsplash.com/photo-1562802378-063ec186a863?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": app_id, "name_id": "Tahu Crispy", "name_en": "Crispy Tofu", "price": 15000, "description": "Tahu goreng crispy dengan saus pedas manis", "image_url": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": bev_id, "name_id": "Es Teh Manis", "name_en": "Sweet Iced Tea", "price": 8000, "description": "Teh manis dingin segar", "image_url": "https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": bev_id, "name_id": "Jus Alpukat", "name_en": "Avocado Juice", "price": 20000, "description": "Jus alpukat segar dengan susu dan coklat", "image_url": "https://images.unsplash.com/photo-1553530979-212eca85ea27?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": bev_id, "name_id": "Kopi Hitam", "name_en": "Black Coffee", "price": 12000, "description": "Kopi hitam robusta lokal", "image_url": "https://images.unsplash.com/photo-1523217042537-24e9c5c73c28?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": des_id, "name_id": "Es Krim Vanilla", "name_en": "Vanilla Ice Cream", "price": 22000, "description": "Es krim vanilla 2 scoop dengan topping", "image_url": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
        {"category_id": des_id, "name_id": "Pisang Goreng Keju", "name_en": "Cheese Banana Fritter", "price": 18000, "description": "Pisang goreng dengan topping keju leleh", "image_url": "https://images.unsplash.com/photo-1589881133825-b9b2f074f251?w=400&q=80", "is_available": True, "is_sold_out": False, "sales_count": 0},
    ]
    
    for item in menu_items:
        item["created_at"] = datetime.now(timezone.utc).isoformat()
        await db.menu_items.insert_one(item)
    
    # Sample inventory
    inventory_items = [
        {"name": "Beras", "unit": "kg", "quantity": 50.0, "min_quantity": 10.0},
        {"name": "Minyak Goreng", "unit": "liter", "quantity": 20.0, "min_quantity": 5.0},
        {"name": "Ayam", "unit": "kg", "quantity": 15.0, "min_quantity": 5.0},
        {"name": "Terigu", "unit": "kg", "quantity": 10.0, "min_quantity": 3.0},
        {"name": "Telur", "unit": "butir", "quantity": 100.0, "min_quantity": 20.0},
    ]
    for inv in inventory_items:
        inv["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.inventory.insert_one(inv)
    
    return {
        "message": "Database berhasil diinisialisasi",
        "accounts": [
            {"email": "admin@resto.com", "password": "admin123", "role": "admin"},
            {"email": "kasir@resto.com", "password": "kasir123", "role": "cashier"},
            {"email": "dapur@resto.com", "password": "dapur123", "role": "kitchen"},
        ]
    }

# Mount all routers
api_router.include_router(auth_router)
api_router.include_router(emp_router)
api_router.include_router(cat_router)
api_router.include_router(menu_router)
api_router.include_router(order_router)
api_router.include_router(dash_router)
api_router.include_router(cust_router)
api_router.include_router(inv_router)
api_router.include_router(report_router)

app.include_router(api_router)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
