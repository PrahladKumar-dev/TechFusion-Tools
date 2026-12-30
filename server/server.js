require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Admin = require('./models/Admin');
const Product = require('./models/Product');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const projectRoot = path.join(__dirname, '..');

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',').map(v => v.trim()) : 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many login attempts. Try again in 15 minutes.' } });
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'TechFusion Tools API' }));

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === 'MulterError') return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : err.message });
  if (err.code === 11000) return res.status(409).json({ message: 'A product with this identifier already exists.' });
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
});

async function seedAdmin() {
  const username = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  if (!username || password.length < 12) throw new Error('Set ADMIN_USERNAME and an ADMIN_PASSWORD of at least 12 characters in server/.env');
  const existing = await Admin.findOne({ username });
  if (!existing) {
    await Admin.create({ username, passwordHash: await bcrypt.hash(password, 12) });
    console.log(`Admin account created for: ${username}`);
  }
}

async function seedProducts() {
  if (await Product.estimatedDocumentCount()) return;
  const jsonPath = path.join(projectRoot, 'public', 'products.json');
  if (!fs.existsSync(jsonPath)) return;
  const source = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const products = Array.isArray(source.products) ? source.products : [];
  if (products.length) {
    await Product.insertMany(products.map(p => ({
      id: String(p.id), model: p.model, title: p.title, category: p.category,
      description: p.description || '', specs: Array.isArray(p.specs) ? p.specs : [],
      image: p.image || '', images: Array.isArray(p.images) ? p.images : [], isCustom: false
    })), { ordered: false });
    console.log(`Imported ${products.length} catalogue products into MongoDB.`);
  }
}

async function start() {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters in server/.env');
    await connectDB();
    await seedAdmin();
    await seedProducts();
    app.listen(PORT, () => console.log(`TechFusion API running at http://localhost:${PORT}`));
  } catch (error) {
    console.error(`Startup failed: ${error.message}`);
    process.exit(1);
  }
}
start();
