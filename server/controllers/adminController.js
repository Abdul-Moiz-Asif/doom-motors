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

async function getUsers(req, res) {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  return res.json({ users });
}

module.exports = { getStats, getUsers };
