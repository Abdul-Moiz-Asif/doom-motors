const express = require('express');
const { getStats, getUsers } = require('../controllers/adminController');
const { adminOnly, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);
router.get('/stats', getStats);
router.get('/users', getUsers);

module.exports = router;
