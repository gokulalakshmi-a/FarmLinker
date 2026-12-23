const Crop = require('../models/Crop');
const fs = require('fs');
const path = require('path');

// @desc    Create a new crop listing
// @route   POST /api/crops
// @access  Private (FARMER only)
const createCrop = async (req, res) => {
  try {
    const {
      cropName,
      category,
      quantity,
      unit,
      expectedPrice,
      quality,
      harvestDate,
      harvestTime,
      storageAvailable,
      description,
      location,
      locationName,
      latitude,
      longitude,
    } = req.body;

    // Validation
    if (!cropName || !category || !quantity || expectedPrice === undefined || !harvestDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide crop name, category, quantity, expected price, and harvest date.',
      });
    }

    if (Number(quantity) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be greater than 0.',
      });
    }

    if (Number(expectedPrice) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Expected price must be non-negative.',
      });
    }

    // Process uploaded image(s)
    let images = [];
    if (req.file) {
      images.push(`/uploads/crops/${req.file.filename}`);
    } else if (req.files && req.files.length > 0) {
      images = req.files.map((file) => `/uploads/crops/${file.filename}`);
    }

    // Resolve location fallback from farmer profile if not supplied in form
    const finalLocation = locationName || location || req.user.locationName || '';
    const finalLat =
      latitude !== undefined && latitude !== ''
        ? Number(latitude)
        : req.user.latitude !== null
        ? req.user.latitude
        : null;
    const finalLng =
      longitude !== undefined && longitude !== ''
        ? Number(longitude)
        : req.user.longitude !== null
        ? req.user.longitude
        : null;

    const crop = await Crop.create({
      farmerId: req.user._id,
      cropName: cropName.trim(),
      category: category.trim(),
      quantity: Number(quantity),
      unit: unit || 'kg',
      expectedPrice: Number(expectedPrice),
      quality: quality || 'Standard',
      harvestDate: new Date(harvestDate),
      harvestTime: harvestTime || '',
      storageAvailable: storageAvailable === 'true' || storageAvailable === true,
      description: description || '',
      images,
      locationName: finalLocation,
      latitude: finalLat,
      longitude: finalLng,
      status: 'ACTIVE',
    });

    return res.status(201).json({
      success: true,
      message: 'Crop listed successfully.',
      crop,
    });
  } catch (error) {
    console.error('Create crop error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error creating crop listing.',
      error: error.message,
    });
  }
};

// @desc    Get all active crops for marketplace (with search & filters)
// @route   GET /api/crops
// @access  Public / Authenticated
const getAllCrops = async (req, res) => {
  try {
    const { search, category, quality, minPrice, maxPrice, status } = req.query;

    const query = {
      status: status || 'ACTIVE',
    };

    // Keyword search on cropName
    if (search && search.trim() !== '') {
      query.cropName = { $regex: search.trim(), $options: 'i' };
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Quality filter
    if (quality && quality !== 'All') {
      query.quality = quality;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.expectedPrice = {};
      if (minPrice && !isNaN(minPrice)) query.expectedPrice.$gte = Number(minPrice);
      if (maxPrice && !isNaN(maxPrice)) query.expectedPrice.$lte = Number(maxPrice);
    }

    const crops = await Crop.find(query)
      .populate('farmerId', 'name phone locationName latitude longitude')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: crops.length,
      crops,
    });
  } catch (error) {
    console.error('Get all crops error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving marketplace crops.',
      error: error.message,
    });
  }
};

// @desc    Get crops listed by the logged-in farmer
// @route   GET /api/crops/farmer/my
// @access  Private (FARMER only)
const getMyCrops = async (req, res) => {
  try {
    const crops = await Crop.find({ farmerId: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: crops.length,
      crops,
    });
  } catch (error) {
    console.error('Get my crops error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving your crops.',
      error: error.message,
    });
  }
};

// @desc    Get single crop by ID
// @route   GET /api/crops/:id
// @access  Public / Authenticated
const getCropById = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id).populate(
      'farmerId',
      'name phone email locationName latitude longitude'
    );

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop not found.',
      });
    }

    return res.status(200).json({
      success: true,
      crop,
    });
  } catch (error) {
    console.error('Get crop by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving crop details.',
      error: error.message,
    });
  }
};

// @desc    Update crop listing
// @route   PUT /api/crops/:id
// @access  Private (FARMER only - Owner verification)
const updateCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop listing not found.',
      });
    }

    // Verify farmer ownership
    if (crop.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only edit your own crops.',
      });
    }

    const {
      cropName,
      category,
      quantity,
      unit,
      expectedPrice,
      quality,
      harvestDate,
      harvestTime,
      storageAvailable,
      description,
      location,
      locationName,
      latitude,
      longitude,
      status,
    } = req.body;

    if (cropName !== undefined) crop.cropName = cropName.trim();
    if (category !== undefined) crop.category = category.trim();
    if (quantity !== undefined) crop.quantity = Number(quantity);
    if (unit !== undefined) crop.unit = unit.trim();
    if (expectedPrice !== undefined) crop.expectedPrice = Number(expectedPrice);
    if (quality !== undefined) crop.quality = quality.trim();
    if (harvestDate !== undefined) crop.harvestDate = new Date(harvestDate);
    if (harvestTime !== undefined) crop.harvestTime = harvestTime.trim();
    if (storageAvailable !== undefined)
      crop.storageAvailable = storageAvailable === 'true' || storageAvailable === true;
    if (description !== undefined) crop.description = description.trim();

    if (locationName !== undefined) crop.locationName = locationName.trim();
    else if (location !== undefined) crop.locationName = location.trim();

    if (latitude !== undefined)
      crop.latitude = latitude === '' || latitude === null ? null : Number(latitude);
    if (longitude !== undefined)
      crop.longitude = longitude === '' || longitude === null ? null : Number(longitude);

    if (status !== undefined && ['ACTIVE', 'RESERVED', 'SOLD', 'EXPIRED'].includes(status)) {
      crop.status = status;
    }

    // If new image is uploaded, prepend to images list
    if (req.file) {
      crop.images = [`/uploads/crops/${req.file.filename}`, ...crop.images];
    }

    const updatedCrop = await crop.save();

    return res.status(200).json({
      success: true,
      message: 'Crop listing updated successfully.',
      crop: updatedCrop,
    });
  } catch (error) {
    console.error('Update crop error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating crop listing.',
      error: error.message,
    });
  }
};

// @desc    Delete crop listing
// @route   DELETE /api/crops/:id
// @access  Private (FARMER only - Owner verification)
const deleteCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop listing not found.',
      });
    }

    // Verify farmer ownership
    if (crop.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only delete your own crops.',
      });
    }

    // Remove file if exists
    if (crop.images && crop.images.length > 0) {
      crop.images.forEach((imgRelPath) => {
        try {
          const fullPath = path.join(__dirname, '..', imgRelPath);
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
          }
        } catch (e) {
          console.warn('Could not remove file:', imgRelPath, e.message);
        }
      });
    }

    await Crop.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Crop listing deleted successfully.',
    });
  } catch (error) {
    console.error('Delete crop error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting crop listing.',
      error: error.message,
    });
  }
};

module.exports = {
  createCrop,
  getAllCrops,
  getMyCrops,
  getCropById,
  updateCrop,
  deleteCrop,
};
