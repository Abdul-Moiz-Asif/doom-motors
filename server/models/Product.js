const mongoose = require('mongoose');

const categories = [
  'SALE 🔥',
  'LED & Lighting',
  'EXTERIOR',
  'INTERIOR',
  'CAR CARE',
  'MODIFICATIONS',
  'GADGETS',
  'PAINT PROTECTION FILMS',
  'PERFORMANCE',
  'UTILITIES',
  'WHEEL',
  'PERFUME & FRAGRANCES',
  'KEYCHAINS & POUCH',
];

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, enum: categories, trim: true },
    subCategory: { type: String, trim: true },
    price: { type: Number, required: true },
    compareAtPrice: { type: Number },
    onSale: { type: Boolean, default: false },
    stock: { type: Number, default: 10 },
    images: [{ url: { type: String }, publicId: { type: String } }],
    description: { type: String, required: true },
    specs: [{ label: { type: String }, value: { type: String } }],
    compatibleCars: [
      {
        make: { type: String },
        model: { type: String },
        yearFrom: { type: Number },
        yearTo: { type: Number },
      },
    ],
    isUniversal: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    rating: { type: Number, default: 4.7 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);
