const express = require('express');
const router = express.Router();
const { getDeals, getDealById, updateDealStatus } = require('../controllers/dealController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', getDeals);
router.get('/:id', getDealById);
router.put('/:id/status', updateDealStatus);

module.exports = router;
