const Database = require('better-sqlite3');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const databasePath = process.env.SQLITE_PATH || path.join(__dirname, 'appcraft.sqlite');
const legacyPath = path.join(__dirname, 'data.json');
const database = new Database(databasePath);
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');

database.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'staff')),
    business_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS stores (
    business_id TEXT PRIMARY KEY,
    shop_name TEXT NOT NULL,
    owner_name TEXT NOT NULL DEFAULT '',
    website_json TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS products (
    id TEXT NOT NULL,
    business_id TEXT NOT NULL REFERENCES stores(business_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (business_id, id)
  );
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id TEXT NOT NULL REFERENCES stores(business_id) ON DELETE CASCADE,
    email TEXT NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    UNIQUE (business_id, email)
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT NOT NULL,
    business_id TEXT NOT NULL REFERENCES stores(business_id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL DEFAULT '',
    total_amount REAL NOT NULL DEFAULT 0,
    timestamp TEXT NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    status TEXT NOT NULL DEFAULT 'pending',
    completed_by TEXT,
    items_json TEXT NOT NULL,
    PRIMARY KEY (business_id, id)
  );
  CREATE TABLE IF NOT EXISTS attendance (
    business_id TEXT NOT NULL,
    staff_email TEXT NOT NULL COLLATE NOCASE,
    clocked_in_at TEXT,
    PRIMARY KEY (business_id, staff_email)
  );
`);

try {
  database.exec('ALTER TABLE orders ADD COLUMN completed_by TEXT');
} catch (error) {
  if (!String(error.message).includes('duplicate column name')) throw error;
}

const hashPassword = password => crypto.scryptSync(password, crypto.randomBytes(16), 64).toString('hex');
const verifyPassword = (password, storedHash) => {
  const [salt, key] = String(storedHash).split(':');
  if (!salt || !key) return false;
  return crypto.timingSafeEqual(
    Buffer.from(key, 'hex'),
    crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64)
  );
};
const createPasswordHash = password => {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
};

const ensureStore = (businessId, shopName = 'Daily Harvest Grocery', ownerName = '') => {
  database.prepare(`INSERT INTO stores (business_id, shop_name, owner_name) VALUES (?, ?, ?)
    ON CONFLICT(business_id) DO NOTHING`).run(businessId, shopName, ownerName);
};

const importLegacyData = () => {
  if (!fs.existsSync(legacyPath) || database.prepare('SELECT COUNT(*) AS count FROM stores').get().count > 0) return;
  let legacy;
  try { legacy = JSON.parse(fs.readFileSync(legacyPath, 'utf8')); } catch { return; }
  const insertStore = database.prepare('INSERT OR IGNORE INTO stores (business_id, shop_name, owner_name, website_json) VALUES (?, ?, ?, ?)');
  const insertProduct = database.prepare('INSERT OR IGNORE INTO products (id, business_id, name, category, price, stock) VALUES (?, ?, ?, ?, ?, ?)');
  const insertOrder = database.prepare('INSERT OR IGNORE INTO orders (id, business_id, customer_name, customer_phone, total_amount, timestamp, payment_method, status, items_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const migrate = database.transaction(() => {
    for (const [businessId, store] of Object.entries(legacy?.stores || {})) {
      insertStore.run(businessId, store.shopName || 'Daily Harvest Grocery', store.ownerName || '', store.website ? JSON.stringify(store.website) : null);
      for (const product of store.products || []) insertProduct.run(product.id, businessId, product.name || 'Unnamed product', product.category || 'Other', Number(product.price) || 0, Number(product.stock) || 0);
      for (const order of store.orders || []) insertOrder.run(order.id, businessId, order.customerName || 'Guest User', order.customerPhone || '', Number(order.totalAmount) || 0, new Date(order.timestamp || Date.now()).toISOString(), order.paymentMethod || 'cash', order.status || 'pending', JSON.stringify(order.items || []));
    }
  });
  migrate();
};

importLegacyData();

const readStore = businessId => {
  const store = database.prepare('SELECT business_id AS businessId, shop_name AS shopName, owner_name AS ownerName, website_json FROM stores WHERE business_id = ?').get(businessId);
  if (!store) return null;
  const products = database.prepare('SELECT id, name, category, price, stock FROM products WHERE business_id = ? ORDER BY rowid').all(businessId);
  const orders = database.prepare('SELECT id, customer_name AS customerName, customer_phone AS customerPhone, total_amount AS totalAmount, timestamp, payment_method AS paymentMethod, status, completed_by AS completedBy, items_json FROM orders WHERE business_id = ? ORDER BY timestamp DESC').all(businessId).map(order => ({ ...order, items: JSON.parse(order.items_json) }));
  return { businessId: store.businessId, shopName: store.shopName, ownerName: store.ownerName, website: store.website_json ? JSON.parse(store.website_json) : null, products, orders };
};

module.exports = {
  database,
  createPasswordHash,
  hashPassword,
  verifyPassword,
  ensureStore,
  readStore,
  databasePath
};
