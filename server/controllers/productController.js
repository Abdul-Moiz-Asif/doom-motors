const mongoose = require('mongoose');
const Product = require('../models/Product');
const {
  cloudinary,
  uploadBufferToCloudinary,
  assertCloudinaryConfig,
} = require('../config/cloudinary');

async function uploadProductImages(files) {
  const uploaded = [];
  try {
    for (const file of files) {
      const result = await uploadBufferToCloudinary(file.buffer, 'doom-motors/products', {
        resource_type: 'image',
      });
      uploaded.push({ url: result.secure_url, publicId: result.public_id });
    }
    return uploaded;
  } catch (error) {
    await deleteProductImages(uploaded);
    throw error;
  }
}

async function deleteProductImages(images = []) {
  const publicIds = images.map((image) => image.publicId).filter(Boolean);
  if (!publicIds.length) return;
  assertCloudinaryConfig();
  const results = await Promise.allSettled(
    publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { resource_type: 'image' }))
  );
  const failures = results.filter((result) => result.status === 'rejected');
  if (failures.length) {
    throw new AggregateError(
      failures.map((result) => result.reason),
      `Could not delete ${failures.length} product image(s) from Cloudinary`
    );
  }
}

const categoryFields = [
  'title',
  'slug',
  'sku',
  'category',
  'subCategory',
  'price',
  'compareAtPrice',
  'onSale',
  'stock',
  'images',
  'description',
  'specs',
  'compatibleCars',
  'isUniversal',
  'featured',
  'rating',
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseNumber(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    const error = new Error(`${name} must be a number`);
    error.statusCode = 400;
    throw error;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    const error = new Error(`${name} must be a number`);
    error.statusCode = 400;
    throw error;
  }
  return parsed;
}

function parseBoolean(value, name) {
  if (value === undefined) return undefined;
  if (value === 'true') return true;
  if (value === 'false') return false;
  const error = new Error(`${name} must be true or false`);
  error.statusCode = 400;
  throw error;
}

async function getProducts(req, res) {
  const filter = {};
  const { search, category, subCategory, make, model } = req.query;

  if ([category, subCategory].some((value) => value !== undefined && typeof value !== 'string')) {
    return res.status(400).json({ message: 'category and subCategory must be strings' });
  }
  if (search !== undefined) {
    if (typeof search !== 'string') {
      return res.status(400).json({ message: 'search must be a string' });
    }
    const expression = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: expression }, { description: expression }, { sku: expression }];
  }
  if (category !== undefined) filter.category = category;
  if (subCategory !== undefined) filter.subCategory = subCategory;

  if ([make, model].some((value) => value !== undefined && typeof value !== 'string')) {
    return res.status(400).json({ message: 'make and model must be strings' });
  }
  const year = parseNumber(req.query.year, 'year');
  if (year !== undefined && !Number.isInteger(year)) {
    return res.status(400).json({ message: 'year must be an integer' });
  }
  if (make || model || year !== undefined) {
    const compatibleCar = {};
    if (make) compatibleCar.make = make;
    if (model) compatibleCar.model = model;
    if (year !== undefined) {
      compatibleCar.yearFrom = { $lte: year };
      compatibleCar.yearTo = { $gte: year };
    }
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ compatibleCars: { $elemMatch: compatibleCar } }, { isUniversal: true }] },
    ];
  }

  const minPrice = parseNumber(req.query.minPrice, 'minPrice');
  const maxPrice = parseNumber(req.query.maxPrice, 'maxPrice');
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const onSale = parseBoolean(req.query.onSale, 'onSale');
  const featured = parseBoolean(req.query.featured, 'featured');
  if (onSale !== undefined) filter.onSale = onSale;
  if (featured !== undefined) filter.featured = featured;

  const page = parseNumber(req.query.page, 'page') ?? 1;
  const limit = parseNumber(req.query.limit, 'limit') ?? 12;
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ message: 'page must be positive and limit must be between 1 and 100' });
  }

  const sortOptions = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 },
  };
  const sortName = req.query.sort || 'newest';
  if (!sortOptions[sortName]) {
    return res.status(400).json({ message: 'sort must be price_asc, price_desc, or newest' });
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortOptions[sortName])
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return res.json({
    products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getCarOptions(req, res) {
  const compatibleCars = await Product.aggregate([
    { $unwind: '$compatibleCars' },
    {
      $group: {
        _id: { make: '$compatibleCars.make', model: '$compatibleCars.model' },
        yearFrom: { $min: '$compatibleCars.yearFrom' },
        yearTo: { $max: '$compatibleCars.yearTo' },
      },
    },
    { $sort: { '_id.make': 1, '_id.model': 1 } },
    {
      $project: {
        _id: 0,
        make: '$_id.make',
        model: '$_id.model',
        yearFrom: 1,
        yearTo: 1,
      },
    },
  ]);
  const makes = [...new Set(compatibleCars.map((car) => car.make))].sort();
  const models = compatibleCars.map(({ make, model }) => ({ make, model }));
  const yearRanges = compatibleCars.map(({ make, model, yearFrom, yearTo }) => ({
    make,
    model,
    yearFrom,
    yearTo,
  }));
  return res.json({ makes, models, yearRanges });
}

async function getProductBySlug(req, res) {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) return res.status(404).json({ message: 'Product not found' });
  return res.json({ product });
}

async function createProduct(req, res) {
  const data = normalizeProductBody(req.body);
  const images = await uploadProductImages(req.files || []);
  if (images.length) data.images = images;
  let product;
  try {
    product = await Product.create(data);
  } catch (error) {
    await deleteProductImages(images);
    throw error;
  }
  return res.status(201).json({ product });
}

async function updateProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  const existingProduct = await Product.findById(req.params.id);
  if (!existingProduct) return res.status(404).json({ message: 'Product not found' });

  const updates = normalizeProductBody(req.body);
  const images = await uploadProductImages(req.files || []);
  if (images.length) updates.images = images;
  let product;
  try {
    product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
  } catch (error) {
    await deleteProductImages(images);
    throw error;
  }
  if (!product) {
    await deleteProductImages(images);
    return res.status(404).json({ message: 'Product not found' });
  }
  if (images.length) await deleteProductImages(existingProduct.images);
  return res.json({ product });
}

async function deleteProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  await deleteProductImages(product.images);
  return res.json({ message: 'Product deleted' });
}

function normalizeProductBody(body) {
  if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body))) {
    const error = new Error('Product data must be an object');
    error.statusCode = 400;
    throw error;
  }
  const updates = Object.fromEntries(
    Object.entries(body || {}).filter(([field]) => categoryFields.includes(field))
  );
  for (const field of ['images', 'specs', 'compatibleCars']) {
    if (typeof updates[field] === 'string') {
      try {
        updates[field] = JSON.parse(updates[field]);
      } catch {
        const error = new Error(`${field} must contain valid JSON`);
        error.statusCode = 400;
        throw error;
      }
    }
  }
  return updates;
}

module.exports = {
  getProducts,
  getCarOptions,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
};
