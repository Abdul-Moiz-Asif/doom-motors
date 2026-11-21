const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');

function clientError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function createOrder(req, res) {
  const body = req.body || {};
  const customer = body.customer;
  const requestedItems = body.items;
  const paymentMethod = body.paymentMethod || 'COD';

  if (
    !customer ||
    !['name', 'email', 'phone', 'address', 'city'].every(
      (field) => typeof customer[field] === 'string' && customer[field].trim()
    )
  ) {
    return res.status(400).json({ message: 'Complete customer contact and address details are required' });
  }
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return res.status(400).json({ message: 'At least one order item is required' });
  }
  if (!['COD', 'Card_Simulated'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'Invalid payment method' });
  }

  const quantities = new Map();
  for (const item of requestedItems) {
    const id = item?.product || item?.productId;
    const quantity = Number(item?.quantity);
    if (!mongoose.isValidObjectId(id) || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Each item must have a valid product and positive integer quantity' });
    }
    const key = String(id);
    quantities.set(key, (quantities.get(key) || 0) + quantity);
  }

  const productIds = [...quantities.keys()];
  const products = await Product.find({ _id: { $in: productIds } });
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const items = [];
  let subtotal = 0;
  for (const [productId, quantity] of quantities) {
    const product = productsById.get(productId);
    if (!product) return res.status(404).json({ message: `Product ${productId} not found` });
    if (product.stock < quantity) {
      return res.status(409).json({
        message: `Insufficient stock for ${product.title}`,
        available: product.stock,
        requested: quantity,
      });
    }

    const price = product.price;
    const image = product.images[0]?.url || '';
    subtotal += price * quantity;
    items.push({ product: product._id, title: product.title, price, quantity, image });
  }

  const decremented = [];
  try {
    for (const [productId, quantity] of quantities) {
      const result = await Product.updateOne(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } }
      );
      if (result.modifiedCount !== 1) {
        const product = productsById.get(productId);
        throw clientError(`Insufficient stock for ${product.title}`, 409);
      }
      decremented.push([productId, quantity]);
    }

    const shippingFee = subtotal >= 5000 ? 0 : 250;
    const order = await Order.create({
      ...(req.user ? { user: req.user._id } : {}),
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim(),
        phone: customer.phone.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
      },
      items,
      subtotal,
      shippingFee,
      totalAmount: subtotal + shippingFee,
      paymentMethod,
    });

    // HOOK_PDF_CLOUDINARY
    // HOOK_BREVO_EMAIL

    return res.status(201).json({ order });
  } catch (error) {
    await Promise.all(
      decremented.map(([productId, quantity]) =>
        Product.updateOne({ _id: productId }, { $inc: { stock: quantity } })
      )
    );
    throw error;
  }
}

async function getMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('items.product', 'title slug images');
  return res.json({ orders });
}

async function trackOrder(req, res) {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber }).select(
    'orderNumber status items customer.city invoiceUrl createdAt'
  );
  if (!order) return res.status(404).json({ message: 'Order not found' });
  return res.json({ order });
}

async function getOrders(req, res) {
  const orders = await Order.find()
    .sort({ createdAt: -1 })
    .populate('user', 'name email')
    .populate('items.product', 'title slug');
  return res.json({ orders });
}

async function updateOrderStatus(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }
  const statuses = ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];
  if (!statuses.includes(req.body?.status)) {
    return res.status(400).json({ message: 'Invalid order status' });
  }

  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true }
  );
  if (!order) return res.status(404).json({ message: 'Order not found' });
  return res.json({ order });
}

async function resendInvoice(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (!order.invoiceUrl) {
    return res.status(409).json({ message: 'This order does not have an invoice yet' });
  }

  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    return res.status(503).json({ message: 'Invoice email service is not configured' });
  }

  const emailResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        email: senderEmail,
        name: process.env.BREVO_SENDER_NAME || 'Doom Motors',
      },
      to: [{ email: order.customer.email, name: order.customer.name }],
      subject: `Your Doom Motors invoice — ${order.orderNumber}`,
      htmlContent: `<p>Hi ${escapeHtml(order.customer.name)},</p><p>Your invoice for order <strong>${escapeHtml(order.orderNumber)}</strong> is ready.</p><p><a href="${escapeHtml(order.invoiceUrl)}">Download your invoice</a></p><p>Thank you for choosing Doom Motors.</p>`,
    }),
  });

  if (!emailResponse.ok) {
    const responseBody = await emailResponse.text();
    console.error(`Brevo invoice resend failed (${emailResponse.status}): ${responseBody}`);
    return res.status(502).json({ message: 'Invoice email could not be sent' });
  }

  order.emailSent = true;
  await order.save();
  return res.json({ message: `Invoice email sent to ${order.customer.email}` });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

module.exports = {
  createOrder,
  getMyOrders,
  trackOrder,
  getOrders,
  updateOrderStatus,
  resendInvoice,
};
