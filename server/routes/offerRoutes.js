const express = require('express');
const router = express.Router();
const {
  createOffer,
  getFarmerOffers,
  getBuyerOffers,
  acceptOffer,
  rejectOffer,
} = require('../controllers/offerController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

// Buyer creates offer
router.post('/', requireRole('BUYER'), createOffer);

// Buyer gets submitted offers
router.get('/buyer', requireRole('BUYER'), getBuyerOffers);

// Farmer gets received offers
router.get('/farmer', requireRole('FARMER'), getFarmerOffers);

// Farmer accepts or rejects offer
router.put('/:id/accept', requireRole('FARMER'), acceptOffer);
router.put('/:id/reject', requireRole('FARMER'), rejectOffer);

module.exports = router;
