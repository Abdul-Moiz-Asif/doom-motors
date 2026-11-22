const express = require('express');
const { getStats, getN8nAnalyticsData, runAiAnalysis, getUsers } = require('../controllers/adminController');
const { adminOnly, protect } = require('../middleware/authMiddleware');

const router = express.Router();
const n8nRouter = express.Router();

n8nRouter.get('/analytics-data', getN8nAnalyticsData);

router.use(protect, adminOnly);
router.get('/stats', getStats);
router.get('/users', getUsers);
router.post('/ai-analysis', runAiAnalysis);

module.exports = { adminRoutes: router, n8nRoutes: n8nRouter };
