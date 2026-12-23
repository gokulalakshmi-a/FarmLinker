const express = require('express');
const router = express.Router();
const { getBestBuyers } = require('../controllers/matchingController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

// Farmer retrieves explainable Top 3 buyer recommendations for a crop
router.get('/:cropId', requireRole('FARMER'), getBestBuyers);

module.exports = router;
