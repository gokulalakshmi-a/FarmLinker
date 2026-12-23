const express = require('express');
const router = express.Router();
const {
  createCrop,
  getAllCrops,
  getMyCrops,
  getCropById,
  updateCrop,
  deleteCrop,
} = require('../controllers/cropController');
const { verifyToken, requireRole } = require('../middleware/auth');
const uploadCropImage = require('../middleware/upload');

// Farmer specific routes
router.post(
  '/',
  verifyToken,
  requireRole('FARMER'),
  uploadCropImage.single('image'),
  createCrop
);

router.get('/farmer/my', verifyToken, requireRole('FARMER'), getMyCrops);

// Marketplace route (public or authenticated)
router.get('/', getAllCrops);

// Single crop details
router.get('/:id', getCropById);

// Update and delete crop (farmer owner only)
router.put(
  '/:id',
  verifyToken,
  requireRole('FARMER'),
  uploadCropImage.single('image'),
  updateCrop
);

router.delete('/:id', verifyToken, requireRole('FARMER'), deleteCrop);

module.exports = router;
