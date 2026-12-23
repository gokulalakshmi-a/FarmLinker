const express = require('express');
const router = express.Router();
const { getFarmerMapData, getBuyerMapData } = require('../controllers/mapController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

router.get('/farmer', requireRole('FARMER'), getFarmerMapData);
router.get('/buyer', requireRole('BUYER'), getBuyerMapData);

module.exports = router;
