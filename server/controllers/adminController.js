const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

async function getStats(req, res) {
  const [
    revenueResult,
    totalOrders,
    groupedStatuses,
    lowStockProducts,
    totalUsers,
    totalCustomers,
    recentOrders,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.countDocuments(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Product.find({ stock: { $lte: 5 } }).sort({ stock: 1, title: 1 }),
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name email'),
  ]);

  const ordersByStatus = Object.fromEntries(
    ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'].map((status) => [
      status,
      groupedStatuses.find((entry) => entry._id === status)?.count || 0,
    ])
  );

  return res.json({
    totalRevenue: revenueResult[0]?.total || 0,
    totalOrders,
    ordersByStatus,
    lowStockProducts,
    totalUsers,
    totalCustomers,
    recentOrders,
  });
}

async function getN8nAnalyticsData(req, res) {
  const internalSecret = process.env.N8N_INTERNAL_SECRET;
  if (!internalSecret || req.headers['x-n8n-secret'] !== internalSecret) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const [revenueResult, totalOrders, groupedStatuses, recentOrders, lowStockProducts] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.countDocuments(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.find()
      .select('orderNumber totalAmount paymentMethod status customer.city items createdAt')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    Product.find({ stock: { $lte: 5 } }).sort({ stock: 1, title: 1 }).lean(),
  ]);

  const ordersByStatus = Object.fromEntries(
    ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'].map((status) => [
      status,
      groupedStatuses.find((entry) => entry._id === status)?.count || 0,
    ])
  );

  return res.json({
    totalOrders,
    totalRevenue: revenueResult[0]?.total || 0,
    ordersByStatus,
    recentOrders,
    lowStockProducts,
  });
}

async function runAiAnalysis(req, res) {
  const webhookUrl = process.env.N8N_ANALYSIS_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(502).json({ message: 'AI analysis service is not configured.' });
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {}),
    });

    if (!response.ok) {
      console.error(`n8n analysis webhook returned HTTP ${response.status}`);
      return res.status(502).json({ message: 'AI analysis service is unavailable.' });
    }

    const analysis = await response.json();
    return res.status(response.status).json(analysis);
  } catch (error) {
    console.error('Failed to reach n8n analysis webhook:', error);
    return res.status(502).json({ message: 'AI analysis service is unavailable.' });
  }
}

async function getUsers(req, res) {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  return res.json({ users });
}

module.exports = { getStats, getN8nAnalyticsData, runAiAnalysis, getUsers };
