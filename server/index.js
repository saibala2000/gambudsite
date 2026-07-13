const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');

const { getData, save } = require('./db');
const { requireAuth } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'gambud-enterprises-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, '..', 'public')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9\-_]/gi, '_');
    cb(null, `${base}-${Date.now()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// ---------- Auth ----------
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const data = getData();
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  if (username !== data.admin.username || !bcrypt.compareSync(password, data.admin.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  req.session.isAdmin = true;
  req.session.username = username;
  res.json({ ok: true, username });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/auth/me', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({ loggedIn: true, username: req.session.username });
  }
  res.json({ loggedIn: false });
});

// ---------- Content (About/hero/contact info/logo) ----------
app.get('/api/content', (req, res) => {
  res.json(getData().content);
});

app.put('/api/content', requireAuth, (req, res) => {
  const data = getData();
  const { hero, about, contactInfo, companyName } = req.body || {};
  if (hero) data.content.hero = { ...data.content.hero, ...hero };
  if (about) data.content.about = { ...data.content.about, ...about };
  if (contactInfo) data.content.contactInfo = { ...data.content.contactInfo, ...contactInfo };
  if (companyName) data.content.companyName = companyName;
  save();
  res.json(data.content);
});

app.post('/api/content/logo', requireAuth, upload.single('logo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const data = getData();
  data.content.logo = `/uploads/${req.file.filename}`;
  save();
  res.json(data.content);
});

app.post('/api/content/hero-video', requireAuth, upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const data = getData();
  data.content.hero.video = `/uploads/${req.file.filename}`;
  save();
  res.json(data.content);
});

app.delete('/api/content/hero-video', requireAuth, (req, res) => {
  const data = getData();
  data.content.hero.video = null;
  save();
  res.json(data.content);
});

// ---------- Services ----------
app.get('/api/services', (req, res) => {
  res.json(getData().services);
});

app.post('/api/services', requireAuth, (req, res) => {
  const { title, description, icon } = req.body || {};
  if (!title || !description) {
    return res.status(400).json({ error: 'Title and description required' });
  }
  const data = getData();
  const newService = {
    id: data.nextIds.service++,
    title,
    description,
    icon: icon || '⭐'
  };
  data.services.push(newService);
  save();
  res.status(201).json(newService);
});

app.put('/api/services/:id', requireAuth, (req, res) => {
  const data = getData();
  const id = Number(req.params.id);
  const service = data.services.find(s => s.id === id);
  if (!service) return res.status(404).json({ error: 'Service not found' });
  const { title, description, icon } = req.body || {};
  if (title !== undefined) service.title = title;
  if (description !== undefined) service.description = description;
  if (icon !== undefined) service.icon = icon;
  save();
  res.json(service);
});

app.delete('/api/services/:id', requireAuth, (req, res) => {
  const data = getData();
  const id = Number(req.params.id);
  const before = data.services.length;
  data.services = data.services.filter(s => s.id !== id);
  if (data.services.length === before) return res.status(404).json({ error: 'Service not found' });
  save();
  res.json({ ok: true });
});

// ---------- Media ----------
app.get('/api/media', (req, res) => {
  res.json(getData().media);
});

app.post('/api/media', requireAuth, upload.single('file'), (req, res) => {
  const data = getData();
  const { type, title, url } = req.body || {};
  if (!type || !title) return res.status(400).json({ error: 'Type and title required' });
  if (!['image', 'video', 'link', 'youtube'].includes(type)) {
    return res.status(400).json({ error: 'Invalid media type' });
  }

  let finalUrl = url;
  if ((type === 'image' || type === 'video') && req.file) {
    finalUrl = `/uploads/${req.file.filename}`;
  }
  if (!finalUrl) return res.status(400).json({ error: 'A file or URL is required' });

  const item = {
    id: data.nextIds.media++,
    type,
    title,
    url: finalUrl,
    createdAt: new Date().toISOString()
  };
  data.media.unshift(item);
  save();
  res.status(201).json(item);
});

app.delete('/api/media/:id', requireAuth, (req, res) => {
  const data = getData();
  const id = Number(req.params.id);
  const before = data.media.length;
  data.media = data.media.filter(m => m.id !== id);
  if (data.media.length === before) return res.status(404).json({ error: 'Media not found' });
  save();
  res.json({ ok: true });
});

// ---------- Customers (contact submissions) ----------
app.post('/api/contact', (req, res) => {
  const { name, phone, address, message } = req.body || {};
  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and phone are required' });
  }
  const data = getData();
  const customer = {
    id: data.nextIds.customer++,
    name,
    phone,
    address: address || '',
    message: message || '',
    createdAt: new Date().toISOString()
  };
  data.customers.unshift(customer);
  save();
  res.status(201).json({ ok: true });
});

app.get('/api/customers', requireAuth, (req, res) => {
  res.json(getData().customers);
});

app.delete('/api/customers/:id', requireAuth, (req, res) => {
  const data = getData();
  const id = Number(req.params.id);
  const before = data.customers.length;
  data.customers = data.customers.filter(c => c.id !== id);
  if (data.customers.length === before) return res.status(404).json({ error: 'Customer not found' });
  save();
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`GAMBUD Enterprises website running at http://localhost:${PORT}`);
});
