// Sicco Vae — booking & streaming site.
// Bookings + editable site content in MongoDB (db: sicco_vae) when MONGODB_URI is set.
// Admin panel at /admin, initial code 00000 (changeable in admin, stored hashed).
const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const DEFAULT_CONTENT = {
  artist: 'Sicco Vae',
  tagline: 'Booking • Streaming • Live Events • Promo',
  bio: 'Sicco Vae — Pittsburgh. Stream the music, catch her live, and book her for your next event.',
  instagram: 'https://www.instagram.com/therealsicco____',
  instagramHandle: '@therealsicco____',
  youtubeVideoId: 'kyEgIFadzq0',
  youtubeTitle: 'Back Up',
  tracks: ['Back Up', 'Da Biggest', 'SMSL', "Yes Ma'am", 'IN MY BAG'],
  streamingLinks: [
    { label: 'YouTube — Back Up', url: 'https://www.youtube.com/watch?v=kyEgIFadzq0' },
    { label: 'Instagram @therealsicco____', url: 'https://www.instagram.com/therealsicco____' }
  ],
  liveStream: { title: 'Live Stream', note: 'Sicco goes live for promo — dates drop here and on Instagram.', url: '' },
  events: [],
  downloads: [],
  promoLinks: [],
  hubUrl: 'https://dolo45-smoke-kit-store.onrender.com',
  shopUrl: 'https://dolo45-smoke-kit-store.onrender.com/#trippe-brand',
  shop: [
    { name: 'Trippe Brand "Lick Me Till Ice Cream" Hoodie', price: 98.72, sizes: 'XS-3XL', url: 'https://dolo45-smoke-kit-store.onrender.com/#trippe-brand', image: 'https://dolo45-smoke-kit-store.onrender.com/img/photo/trippe-lick-me-ice-cream.jpg' },
    { name: 'Trippe Brand "Lick Me Till Ice Cream" Bomber Jacket', price: 134.84, sizes: 'XS-3XL', url: 'https://dolo45-smoke-kit-store.onrender.com/#trippe-brand', image: 'https://dolo45-smoke-kit-store.onrender.com/img/photo/trippe-lick-me-ice-cream.jpg' },
    { name: 'Trippe Brand "Lick Me Till Ice Cream" Varsity Jacket', price: 161.42, sizes: 'XS-3XL', url: 'https://dolo45-smoke-kit-store.onrender.com/#trippe-brand', image: 'https://dolo45-smoke-kit-store.onrender.com/img/photo/trippe-lick-me-ice-cream.jpg' }
  ],
  payout: { chime: '$NHOLIFE', venmo: '@Wesley-Robinson-110', onepay: '@thetrippebrand', note: 'ORDER REQUEST — do not pay until we confirm yours can be made. Pay only after confirmation, with your order number in the payment note.' }
};

let dbPromise = null;
function getDb() {
  if (!process.env.MONGODB_URI) return Promise.resolve(null);
  if (!dbPromise) {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    dbPromise = client.connect().then(() => client.db('sicco_vae')).catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
}

// in-memory fallback so the site still works before Mongo is wired
const mem = { bookings: [], content: null, pinHash: null };

const hashPin = (pin) => crypto.createHash('sha256').update('sicco-vae:' + String(pin)).digest('hex');

async function getPinHash() {
  const db = await getDb().catch(() => null);
  if (db) {
    const doc = await db.collection('settings').findOne({ _id: 'adminPin' });
    if (doc) return doc.hash;
  }
  return mem.pinHash || hashPin(process.env.ADMIN_CODE || '00000');
}
async function checkPin(pin) {
  if (!pin) return false;
  return crypto.timingSafeEqual(Buffer.from(hashPin(pin)), Buffer.from(await getPinHash()));
}
async function getContent() {
  const db = await getDb().catch(() => null);
  if (db) {
    const doc = await db.collection('settings').findOne({ _id: 'content' });
    if (doc && doc.content) return { ...DEFAULT_CONTENT, ...doc.content };
  }
  return mem.content || DEFAULT_CONTENT;
}

app.get('/health', async (req, res) => {
  let mongo = 'not-configured';
  try { const db = await getDb(); if (db) { await db.command({ ping: 1 }); mongo = 'connected'; } }
  catch { mongo = 'error'; }
  res.json({ ok: true, app: 'sicco-vae', mongo, db: 'sicco_vae' });
});

app.get('/api/content', async (req, res) => res.json(await getContent()));

app.post('/api/bookings', async (req, res) => {
  const b = req.body || {};
  const booking = {
    name: String(b.name || '').slice(0, 120),
    email: String(b.email || '').slice(0, 160),
    phone: String(b.phone || '').slice(0, 40),
    type: String(b.type || 'Booking').slice(0, 80),
    date: String(b.date || '').slice(0, 40),
    city: String(b.city || '').slice(0, 120),
    budget: String(b.budget || '').slice(0, 60),
    message: String(b.message || '').slice(0, 2000),
    status: 'new',
    createdAt: new Date()
  };
  if (!booking.name || (!booking.email && !booking.phone)) {
    return res.status(400).json({ error: 'Name and an email or phone are required.' });
  }
  const db = await getDb().catch(() => null);
  if (db) await db.collection('bookings').insertOne(booking);
  else mem.bookings.unshift(booking);
  res.json({ ok: true, message: 'Booking request received. Sicco Vae team will reach out.' });
});

async function requireAdmin(req, res, next) {
  if (await checkPin(req.headers['x-admin-code'] || (req.body && req.body.code))) return next();
  res.status(401).json({ error: 'Wrong admin code.' });
}

app.post('/api/admin/login', requireAdmin, (req, res) => res.json({ ok: true }));

app.get('/api/admin/bookings', requireAdmin, async (req, res) => {
  const db = await getDb().catch(() => null);
  if (db) return res.json(await db.collection('bookings').find({}).sort({ createdAt: -1 }).limit(200).toArray());
  res.json(mem.bookings);
});

app.post('/api/admin/content', requireAdmin, async (req, res) => {
  const content = { ...DEFAULT_CONTENT, ...(req.body.content || {}) };
  const db = await getDb().catch(() => null);
  if (db) await db.collection('settings').updateOne({ _id: 'content' }, { $set: { content, updatedAt: new Date() } }, { upsert: true });
  else mem.content = content;
  res.json({ ok: true, content });
});

app.post('/api/admin/change-code', requireAdmin, async (req, res) => {
  const next = String(req.body.newCode || '');
  if (next.length < 4) return res.status(400).json({ error: 'New code must be at least 4 characters.' });
  const db = await getDb().catch(() => null);
  if (db) await db.collection('settings').updateOne({ _id: 'adminPin' }, { $set: { hash: hashPin(next), updatedAt: new Date() } }, { upsert: true });
  else mem.pinHash = hashPin(next);
  res.json({ ok: true });
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log('sicco-vae listening on ' + PORT));
