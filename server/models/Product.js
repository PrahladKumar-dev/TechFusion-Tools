const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true, index: true },
  model: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true, index: true },
  description: { type: String, default: '', trim: true },
  specs: { type: [String], default: [] },
  image: { type: String, default: '' },
  images: { type: [String], default: [] },
  isCustom: { type: Boolean, default: false }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('Product', productSchema);
