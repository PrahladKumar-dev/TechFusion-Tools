
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Product = require('../models/Product');
const requireAdmin = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 4
  },
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed.'));
    }
    cb(null, true);
  }
});

// Accept either the old single "image" field or the new multiple "images" field.
const productImageUpload = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'images', maxCount: 4 }
]);

const getUploadedImages = (req) => {
  const multiple = req.files?.images || [];
  const single = req.files?.image || [];
  return [...multiple, ...single].slice(0, 4);
};

const cleanupRequestImages = (req) => {
  const files = Object.values(req.files || {}).flat();
  files.forEach(file => fs.unlink(file.path, () => {}));
};

const cleanSpecs = (value) => {
  if (Array.isArray(value)) {
    return value.map(v => String(v).trim()).filter(Boolean).slice(0, 30);
  }

  if (typeof value === 'string') {
    return value.split(/\r?\n/).map(v => v.trim()).filter(Boolean).slice(0, 30);
  }

  return [];
};

const slugify = (value) =>
  String(value || 'product')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70) || 'product';

const removeUploadedImage = (imagePath) => {
  if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;

  const full = path.join(uploadDir, path.basename(imagePath));
  fs.unlink(full, () => {});
};

const removeProductImages = (product) => {
  const paths = new Set([
    product.image,
    ...(product.images || [])
  ].filter(Boolean));

  paths.forEach(removeUploadedImage);
};

// Public catalogue API
router.get('/', async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    res.json({ products });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findOne({ id: req.params.id }).lean();

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.json({ product });
  } catch (error) {
    next(error);
  }
});

// Admin-only: Create product
router.post('/', requireAdmin, productImageUpload, async (req, res, next) => {
  try {
    const { model, title, category, description = '' } = req.body;
    const uploadedImages = getUploadedImages(req);

    if (
      !String(model || '').trim() ||
      !String(title || '').trim() ||
      !String(category || '').trim()
    ) {
      cleanupRequestImages(req);
      return res.status(400).json({
        message: 'Model, title and category are required.'
      });
    }

    if (uploadedImages.length === 0) {
      return res.status(400).json({
        message: 'Please select at least one product image.'
      });
    }

    const baseId = slugify(model);
    let id = baseId;
    let suffix = 2;

    while (await Product.exists({ id })) {
      id = `${baseId}-${suffix++}`;
    }

    const imagePaths = uploadedImages.map(
      file => `/uploads/${file.filename}`
    );

    const product = await Product.create({
      id,
      model: String(model).trim(),
      title: String(title).trim(),
      category: String(category).trim(),
      description: String(description).trim(),
      specs: cleanSpecs(req.body.specs),
      image: imagePaths[0],
      images: imagePaths,
      isCustom: true
    });

    res.status(201).json({
      message: 'Product created.',
      product
    });
  } catch (error) {
    cleanupRequestImages(req);
    next(error);
  }
});

// Admin-only: Update product
router.put('/:id', requireAdmin, productImageUpload, async (req, res, next) => {
  try {
    const product = await Product.findOne({ id: req.params.id });

    if (!product) {
      cleanupRequestImages(req);
      return res.status(404).json({
        message: 'Product not found.'
      });
    }

    const { model, title, category, description } = req.body;

    if (model !== undefined) product.model = String(model).trim();
    if (title !== undefined) product.title = String(title).trim();
    if (category !== undefined) product.category = String(category).trim();
    if (description !== undefined) product.description = String(description).trim();

    if (req.body.specs !== undefined) {
      product.specs = cleanSpecs(req.body.specs);
    }

    const uploadedImages = getUploadedImages(req);

    if (uploadedImages.length > 0) {
      const oldImagePaths = new Set([
        product.image,
        ...(product.images || [])
      ].filter(Boolean));

      const newImagePaths = uploadedImages.map(
        file => `/uploads/${file.filename}`
      );

      product.image = newImagePaths[0];
      product.images = newImagePaths;

      await product.save();

      oldImagePaths.forEach(removeUploadedImage);

      return res.json({
        message: 'Product updated.',
        product
      });
    }

    await product.save();

    res.json({
      message: 'Product updated.',
      product
    });
  } catch (error) {
    cleanupRequestImages(req);
    next(error);
  }
});

// Admin-only: Delete product
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({
      id: req.params.id
    });

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.'
      });
    }

    removeProductImages(product);

    res.json({
      message: 'Product deleted.'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
