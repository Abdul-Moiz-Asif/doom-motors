const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');

function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

function userResponse(user) {
  const data = user.toObject();
  delete data.password;
  return data;
}

async function register(req, res) {
  const { name, email, password, phone } = req.body || {};
  if (![name, email, password, phone].every((value) => typeof value === 'string' && value.trim())) {
    return res.status(400).json({ message: 'Name, email, password, and phone are required' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    phone: phone.trim(),
  });

  return res.status(201).json({ user: userResponse(user), token: createToken(user.id) });
}

async function login(req, res) {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  return res.json({ user: userResponse(user), token: createToken(user.id) });
}

async function getMe(req, res) {
  await req.user.populate('wishlist');
  return res.json({ user: req.user });
}

async function updateProfile(req, res) {
  const body = req.body || {};
  const user = await User.findById(req.user.id).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });

  for (const field of ['name', 'email', 'phone']) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== 'string' || !body[field].trim()) {
        return res.status(400).json({ message: `${field} must be a non-empty string` });
      }
      user[field] = field === 'email' ? body[field].trim().toLowerCase() : body[field].trim();
    }
  }

  if (body.address !== undefined) {
    if (!body.address || typeof body.address !== 'object' || Array.isArray(body.address)) {
      return res.status(400).json({ message: 'Address must be an object' });
    }
    for (const field of ['street', 'city', 'postalCode']) {
      if (body.address[field] !== undefined) {
        user.address[field] = String(body.address[field]).trim();
      }
    }
  }

  await user.save();
  return res.json({ user: userResponse(user) });
}

async function addGarageCar(req, res) {
  const { make, model, year } = req.body || {};
  if (
    typeof make !== 'string' ||
    !make.trim() ||
    typeof model !== 'string' ||
    !model.trim() ||
    !Number.isInteger(Number(year)) ||
    Number(year) < 1886
  ) {
    return res.status(400).json({ message: 'A valid make, model, and year are required' });
  }

  const user = await User.findById(req.user.id).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });

  user.garage.push({ make: make.trim(), model: model.trim(), year: Number(year) });
  await user.save();
  return res.status(201).json({ garage: user.garage });
}

async function deleteGarageCar(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid garage car ID' });
  }

  const user = await User.findById(req.user.id).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });

  const car = user.garage.id(req.params.id);
  if (!car) return res.status(404).json({ message: 'Garage car not found' });
  car.deleteOne();
  await user.save();
  return res.json({ garage: user.garage });
}

async function toggleWishlist(req, res) {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  const [user, product] = await Promise.all([
    User.findById(req.user.id).select('-password'),
    Product.exists({ _id: productId }),
  ]);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!product) return res.status(404).json({ message: 'Product not found' });

  const existingIndex = user.wishlist.findIndex((id) => id.equals(productId));
  if (existingIndex === -1) {
    user.wishlist.push(productId);
  } else {
    user.wishlist.splice(existingIndex, 1);
  }

  await user.save();
  return res.json({
    wishlist: user.wishlist,
    added: existingIndex === -1,
  });
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  addGarageCar,
  deleteGarageCar,
  toggleWishlist,
};
