// Trippe World — smoke kit store by Dolo45 (Legendary Legacy).
// Rolling trays, grinders, tobacco bottles, ashtrays — full kit or individual.
// Products + orders in MongoDB (dolo45_smoke_kit) when MONGODB_URI is set;
// in-memory seed fallback otherwise so the storefront always loads.
// Checkout is an order request (no payment processing yet).
// Admin at /admin, PIN from env ADMIN_PIN.
const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '';

app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Catalog — real handmade product photos; prices and images editable in /admin.
const SEED = [
  { id: 'rolling-tray', name: 'Trippe World Rolling Tray', price: 25, tag: 'Tray', desc: 'Handmade resin rolling tray, poured and finished by hand — "I\'m a little high maintenance." Made to order in Pittsburgh; every piece is one of one.', image: '/img/photo/rolling-tray.jpg' },
  { id: 'grinder', name: 'Trippe World Grinder', price: 10, tag: 'Grinder', desc: 'Handmade resin grinder with real teeth and a glitter-leaf finish. Made to order in Pittsburgh; every piece is one of one.', image: '/img/photo/grinder.jpg' },
  { id: 'tobacco-bottle', name: 'Trippe World Tobacco Bottle', price: 10, tag: 'Storage', desc: 'Handmade resin hex jar to hold your tobacco and keep it fresh. Made to order in Pittsburgh; every piece is one of one.', image: '/img/photo/tobacco-bottle.jpg' },
  { id: 'ashtray', name: 'Trippe World Ashtray', price: 15, tag: 'Ashtray', desc: 'Handmade resin leaf ashtray with deep rests and a glitter finish. Made to order in Pittsburgh — colors vary, custom colors available; every piece is one of one.', image: '/img/photo/ashtray.jpg' },
  { id: 'full-kit', name: 'The Full Trippe World Kit', price: 50, tag: 'Full Kit — Best Value', desc: 'The whole handmade resin kit: rolling tray, grinder, tobacco bottle and leaf ashtray together. Made to order in Pittsburgh. Save $10 vs buying separately.', image: '/img/photo/full-kit.jpg', bundle: true },
];

// Wesley's real product photos (base64 in photos-data.js — GitHub push is text-only).
const PHOTOS = require('./photos-data');
app.get('/img/photo/:name.jpg', (req, res) => {
  const b64 = PHOTOS[req.params.name];
  if (!b64) return res.status(404).end();
  res.set('Content-Type', 'image/jpeg').set('Cache-Control', 'public, max-age=86400')
    .send(Buffer.from(b64, 'base64'));
});

// --- storage: Mongo when configured, memory otherwise ---
let db = null;
async function getDb() {
  if (db) return db;
  if (!process.env.MONGODB_URI) return null;
  const { MongoClient } = require('mongodb');
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  db = client.db('dolo45_smoke_kit');
  return db;
}

let memProducts = SEED.map((p) => ({ ...p }));
let memOrders = [];

async function getProducts() {
  const d = await getDb().catch(() => null);
  if (!d) return memProducts;
  const col = d.collection('products');
  let docs = await col.find({}).toArray();
  if (!docs.length) {
    await col.insertMany(SEED.map((p) => ({ ...p })));
    docs = SEED;
  }
  const order = Object.fromEntries(SEED.map((p, i) => [p.id, i]));
  return docs.map(({ _id, ...p }) => p).sort((a, b) => (order[a.id] ?? 99) - (order[b.id] ?? 99));
}

async function saveProduct(id, fields) {
  const d = await getDb().catch(() => null);
  if (!d) {
    const p = memProducts.find((x) => x.id === id);
    if (!p) return null;
    Object.assign(p, fields);
    return p;
  }
  await getProducts(); // ensure seeded
  await d.collection('products').updateOne({ id }, { $set: fields });
  return (await getProducts()).find((p) => p.id === id);
}

async function saveOrder(order) {
  const d = await getDb().catch(() => null);
  if (!d) { memOrders.unshift(order); return order; }
  await d.collection('orders').insertOne({ ...order });
  return order;
}

async function getOrders() {
  const d = await getDb().catch(() => null);
  if (!d) return memOrders;
  return d.collection('orders').find({}).sort({ createdAt: -1 }).limit(200).toArray()
    .then((docs) => docs.map(({ _id, ...o }) => o));
}

// --- admin auth ---
const sessions = new Set();
function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!ADMIN_PIN || !sessions.has(token)) return res.status(401).json({ error: 'unauthorized' });
  next();
}

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PIN) return res.status(503).json({ error: 'ADMIN_PIN not set on server' });
  if (String(req.body.pin || '') !== ADMIN_PIN) return res.status(401).json({ error: 'wrong PIN' });
  const token = crypto.randomBytes(24).toString('hex');
  sessions.add(token);
  res.json({ token });
});

app.get('/api/products', async (req, res) => {
  try { res.json({ products: await getProducts(), storage: process.env.MONGODB_URI ? 'mongo' : 'memory' }); }
  catch (e) { res.status(500).json({ error: 'could not load products' }); }
});

app.post('/api/orders', async (req, res) => {
  const { name, email, phone, address, notes, items } = req.body || {};
  if (!name || !email || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'name, email and at least one item are required' });
  }
  const products = await getProducts();
  const lines = [];
  let total = 0;
  for (const it of items) {
    const p = products.find((x) => x.id === it.id);
    const qty = Math.max(1, Math.min(99, parseInt(it.qty, 10) || 1));
    if (!p) return res.status(400).json({ error: `unknown product: ${it.id}` });
    lines.push({ id: p.id, name: p.name, price: p.price, qty, lineTotal: p.price * qty });
    total += p.price * qty;
  }
  const order = {
    orderId: 'LL-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    name: String(name).slice(0, 120), email: String(email).slice(0, 160),
    phone: String(phone || '').slice(0, 40), address: String(address || '').slice(0, 300),
    notes: String(notes || '').slice(0, 500),
    items: lines, total, status: 'order-request', createdAt: new Date().toISOString(),
  };
  try { await saveOrder(order); } catch (e) { return res.status(500).json({ error: 'could not save order' }); }
  res.json({ ok: true, orderId: order.orderId, total });
});

app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  res.json({ orders: await getOrders() });
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const fields = {};
  if (typeof req.body.name === 'string' && req.body.name.trim()) fields.name = req.body.name.trim().slice(0, 120);
  if (typeof req.body.desc === 'string') fields.desc = req.body.desc.slice(0, 500);
  if (typeof req.body.image === 'string' && req.body.image.trim()) fields.image = req.body.image.trim().slice(0, 500);
  const price = Number(req.body.price);
  if (Number.isFinite(price) && price >= 0) fields.price = Math.round(price * 100) / 100;
  const updated = await saveProduct(req.params.id, fields);
  if (!updated) return res.status(404).json({ error: 'product not found' });
  res.json({ product: updated });
});

app.get('/health', (req, res) => res.json({ ok: true, service: 'dolo45-smoke-kit-store' }));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

app.listen(PORT, () => console.log(`smoke-kit-store listening on ${PORT}`));
