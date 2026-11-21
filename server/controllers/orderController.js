const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { cloudinary, uploadBufferToCloudinary } = require('../config/cloudinary');
const generateInvoicePdf = require('../utils/generateInvoicePdf');
const { buildOrderInvoiceHtml, sendBrevoEmail } = require('../utils/sendEmail');

async function sendOrderInvoiceEmail(order, pdfBuffer) {
  return sendBrevoEmail({
    toEmail: order.customer.email,
    toName: order.customer.name,
    subject: `Your Doom Motors invoice — ${order.orderNumber}`,
    htmlContent: buildOrderInvoiceHtml(order),
    attachment: {
      name: `Invoice-${order.orderNumber}.pdf`,
      contentBase64: pdfBuffer.toString('base64'),
    },
  });
}

function dispatchOrderWebhook(order) {
  const webhookUrl = process.env.N8N_ORDER_WEBHOOK_URL;
  if (!webhookUrl) return;

  Promise.resolve()
    .then(() => fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        orderNumber: order.orderNumber,
        customer: order.customer,
        items: order.items,
        totalAmount: order.totalAmount,
        invoiceUrl: order.invoiceUrl,
        status: order.status,
      }),
    }))
    .then(async (response) => {
      if (!response.ok) {
        const responseBody = await response.text();
        throw new Error(`n8n webhook failed (${response.status}): ${responseBody}`);
      }
    })
    .catch((error) => console.error('Order webhook dispatch failed:', error));
}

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
  let order;
  let invoice;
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
    order = await Order.create({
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

    const pdfBuffer = await generateInvoicePdf(order);
    invoice = await uploadBufferToCloudinary(pdfBuffer, 'doom-motors/invoices', {
      resource_type: 'raw',
      public_id: `invoice-${order.orderNumber}.pdf`,
      overwrite: true,
    });
    order.invoiceUrl = invoice.secure_url;
    order.invoicePublicId = invoice.public_id;
    await order.save();

    try {
      await sendOrderInvoiceEmail(order, pdfBuffer);
      order.emailSent = true;
      await order.save();
    } catch (emailError) {
      order.emailSent = false;
      console.error(`Invoice email failed for ${order.orderNumber}:`, emailError);
    }

    dispatchOrderWebhook(order);

    return res.status(201).json({ order });
  } catch (error) {
    const compensations = [
      ...decremented.map(([productId, quantity]) =>
        Product.updateOne({ _id: productId }, { $inc: { stock: quantity } })
      ),
    ];
    if (order) compensations.push(Order.deleteOne({ _id: order._id }));
    if (invoice?.public_id) {
      compensations.push(
        cloudinary.uploader.destroy(invoice.public_id, { resource_type: 'raw' })
      );
    }

    const compensationResults = await Promise.allSettled(compensations);
    for (const result of compensationResults) {
      if (result.status === 'rejected') {
        console.error('Order creation compensation failed:', result.reason);
      }
    }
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
  const pdfBuffer = await generateInvoicePdf(order);
  const invoice = await uploadBufferToCloudinary(pdfBuffer, 'doom-motors/invoices', {
    resource_type: 'raw',
    public_id: `invoice-${order.orderNumber}.pdf`,
    overwrite: true,
  });
  order.invoiceUrl = invoice.secure_url;
  order.invoicePublicId = invoice.public_id;
  order.emailSent = false;
  await order.save();

  let emailResult;
  try {
    emailResult = await sendOrderInvoiceEmail(order, pdfBuffer);
  } catch (error) {
    console.error(`Brevo invoice resend failed for ${order.orderNumber}:`, error);
    return res.status(error.statusCode || 502).json({ message: 'Invoice email could not be sent' });
  }

  order.emailSent = true;
  await order.save();
  return res.json({
    message: `Invoice email sent to ${order.customer.email}`,
    messageId: emailResult.messageId,
    order,
  });
}

async function testEmail(req, res) {
  const toEmail = req.body?.toEmail;
  if (typeof toEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
    return res.status(400).json({ message: 'A valid toEmail address is required' });
  }

  const result = await sendBrevoEmail({
    toEmail,
    subject: 'Doom Motors Brevo Test',
    htmlContent: `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f4f4;font-family:Arial,sans-serif;"><div style="max-width:560px;margin:auto;background:#fff;"><header style="padding:24px;background:#111;color:#ffb800;font-size:22px;font-weight:bold;border-bottom:5px solid #ffb800;">DOOMMOTORS.PK</header><main style="padding:24px;color:#222;"><h1 style="font-size:20px;">Doom Motors Brevo Test</h1><p>Your Brevo transactional email integration is working.</p><p style="color:#666;">Sales@doommotors.pk &nbsp;|&nbsp; 03111-222357</p></main></div></body></html>`,
  });
  return res.json({ message: 'Test email sent', messageId: result.messageId });
}

module.exports = {
  createOrder,
  getMyOrders,
  trackOrder,
  getOrders,
  updateOrderStatus,
  resendInvoice,
  testEmail,
};
