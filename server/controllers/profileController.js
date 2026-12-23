const User = require('../models/User');

// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving profile.',
      error: error.message,
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const {
      name,
      phone,
      location,
      locationName,
      latitude,
      longitude,
      businessName,
      businessType,
      preferredCrops,
      capacity,
      pickupAvailability,
    } = req.body;

    // Both roles can update name, phone, and location fields
    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (locationName !== undefined) user.locationName = locationName.trim();
    else if (location !== undefined) user.locationName = location.trim();

    if (latitude !== undefined) user.latitude = latitude === '' || latitude === null ? null : Number(latitude);
    if (longitude !== undefined) user.longitude = longitude === '' || longitude === null ? null : Number(longitude);

    // Role-specific fields for BUYER
    if (user.role === 'BUYER') {
      if (businessName !== undefined) user.businessName = businessName.trim();
      if (businessType !== undefined) user.businessType = businessType.trim();
      if (capacity !== undefined) user.capacity = capacity.trim();
      if (pickupAvailability !== undefined) user.pickupAvailability = Boolean(pickupAvailability);

      if (preferredCrops !== undefined) {
        if (Array.isArray(preferredCrops)) {
          user.preferredCrops = preferredCrops.map((c) => String(c).trim()).filter(Boolean);
        } else if (typeof preferredCrops === 'string') {
          user.preferredCrops = preferredCrops
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
        }
      }
    }

    const updatedUser = await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating profile.',
      error: error.message,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
