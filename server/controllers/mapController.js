const Crop = require('../models/Crop');
const User = require('../models/User');

// @desc    Get map data for farmer (farmer location, own crops, buyer locations)
// @route   GET /api/map/farmer
// @access  Private (FARMER only)
const getFarmerMapData = async (req, res) => {
  try {
    const farmer = await User.findById(req.user._id).select(
      'name phone locationName latitude longitude role'
    );

    // Get farmer's own crops with coordinates
    const myCrops = await Crop.find({
      farmerId: req.user._id,
      status: 'ACTIVE',
      latitude: { $ne: null },
      longitude: { $ne: null },
    }).select('cropName category quantity unit expectedPrice locationName latitude longitude images');

    // Get all registered buyers with valid coordinates
    const buyers = await User.find({
      role: 'BUYER',
      latitude: { $ne: null },
      longitude: { $ne: null },
    }).select(
      'name businessName businessType phone locationName latitude longitude capacity pickupAvailability preferredCrops'
    );

    return res.status(200).json({
      success: true,
      farmer,
      myCrops,
      buyers,
    });
  } catch (error) {
    console.error('Farmer map data error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error loading farmer map locations.',
      error: error.message,
    });
  }
};

// @desc    Get map data for buyer (buyer location, active crops across farmers)
// @route   GET /api/map/buyer
// @access  Private (BUYER only)
const getBuyerMapData = async (req, res) => {
  try {
    const buyer = await User.findById(req.user._id).select(
      'name businessName businessType phone locationName latitude longitude role capacity pickupAvailability'
    );

    // Get all active crops with valid coordinates
    const availableCrops = await Crop.find({
      status: 'ACTIVE',
      latitude: { $ne: null },
      longitude: { $ne: null },
    })
      .populate('farmerId', 'name phone locationName latitude longitude')
      .select('cropName category quantity unit expectedPrice quality harvestDate locationName latitude longitude images');

    return res.status(200).json({
      success: true,
      buyer,
      availableCrops,
    });
  } catch (error) {
    console.error('Buyer map data error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error loading buyer map locations.',
      error: error.message,
    });
  }
};

module.exports = {
  getFarmerMapData,
  getBuyerMapData,
};
