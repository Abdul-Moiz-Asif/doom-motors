require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const cors = require('cors');
const express = require('express');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const { branchRoutes, ppfRoutes } = require('./routes/branchRoutes');
const demandRoutes = require('./routes/demandRoutes');
const { adminRoutes, n8nRoutes } = require('./routes/adminRoutes');
const { testEmail } = require('./controllers/orderController');
const { adminOnly, protect } = require('./middleware/authMiddleware');

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      const allowedOrigins = [
        'http://localhost:5173',
        ...(process.env.CLIENT_URL
          ? process.env.CLIENT_URL.split(',').map((value) => value.trim().replace(/\/+$/, '')).filter(Boolean)
          : []),
      ];
      callback(null, allowedOrigins.includes(origin.replace(/\/+$/, '')));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/ppf', ppfRoutes);
app.use('/api/demand', demandRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/n8n', n8nRoutes);
app.post('/api/test/email', protect, adminOnly, testEmail);
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Doom Motors API' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status =
    error.statusCode ||
    error.status ||
    (error.code === 11000
      ? 409
      : error.name === 'ValidationError' || error.name === 'CastError' || error.name === 'MulterError'
        ? 400
        : 500);
  if (status >= 500) console.error(error);
  return res.status(status).json({
    message:
      error.code === 11000
        ? 'A record with this value already exists'
        : status >= 500
          ? 'Internal server error'
          : error.message,
  });
});

async function startServer() {
  await connectDB();
  const PORT = process.env.PORT || 5000;
  return app.listen(PORT, '0.0.0.0', () => {
    console.info(`Doom Motors API listening on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start Doom Motors API:', error);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
