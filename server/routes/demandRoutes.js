const express = require('express');
const {
  createDemandRequest,
  getDemandRequests,
  updateDemandRequest,
} = require('../controllers/demandController');
const { adminOnly, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', createDemandRequest);
router.get('/', protect, adminOnly, getDemandRequests);
router.patch('/:id', protect, adminOnly, updateDemandRequest);

module.exports = router;
