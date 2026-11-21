const express = require('express');
const {
  register,
  login,
  getMe,
  updateProfile,
  addGarageCar,
  deleteGarageCar,
  toggleWishlist,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/garage', protect, addGarageCar);
router.delete('/garage/:id', protect, deleteGarageCar);
router.post('/wishlist/:productId', protect, toggleWishlist);

module.exports = router;
