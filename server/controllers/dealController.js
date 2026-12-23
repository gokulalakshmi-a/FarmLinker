const Deal = require('../models/Deal');
const Crop = require('../models/Crop');
const Notification = require('../models/Notification');

// @desc    Get all deals for the authenticated user (Farmer or Buyer)
// @route   GET /api/deals
// @access  Private
const getDeals = async (req, res) => {
  try {
    const filter =
      req.user.role === 'FARMER' ? { farmerId: req.user._id } : { buyerId: req.user._id };

    const deals = await Deal.find(filter)
      .populate('cropId', 'cropName images unit category expectedPrice locationName')
      .populate('farmerId', 'name phone email locationName')
      .populate('buyerId', 'name businessName phone email locationName')
      .populate('offerId', 'offeredPrice quantity pickupDate pickupTime message')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: deals.length,
      deals,
    });
  } catch (error) {
    console.error('Get deals error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving deals.',
      error: error.message,
    });
  }
};

// @desc    Get single deal by ID
// @route   GET /api/deals/:id
// @access  Private (Parties to the deal only)
const getDealById = async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id)
      .populate('cropId', 'cropName images unit category expectedPrice locationName latitude longitude description')
      .populate('farmerId', 'name phone email locationName')
      .populate('buyerId', 'name businessName phone email locationName')
      .populate('offerId');

    if (!deal) {
      return res.status(404).json({
        success: false,
        message: 'Deal not found.',
      });
    }

    const userIdStr = req.user._id.toString();
    if (deal.farmerId._id.toString() !== userIdStr && deal.buyerId._id.toString() !== userIdStr) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You are not a party to this deal.',
      });
    }

    return res.status(200).json({
      success: true,
      deal,
    });
  } catch (error) {
    console.error('Get deal by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving deal details.',
      error: error.message,
    });
  }
};

// @desc    Update deal status (CONFIRMED, PICKUP_PENDING, COMPLETED, CANCELLED)
// @route   PUT /api/deals/:id/status
// @access  Private (Parties to the deal only)
const updateDealStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['CONFIRMED', 'PICKUP_PENDING', 'COMPLETED', 'CANCELLED'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: [${allowedStatuses.join(', ')}]`,
      });
    }

    const deal = await Deal.findById(req.params.id);

    if (!deal) {
      return res.status(404).json({
        success: false,
        message: 'Deal not found.',
      });
    }

    const userIdStr = req.user._id.toString();
    const isFarmer = deal.farmerId.toString() === userIdStr;
    const isBuyer = deal.buyerId.toString() === userIdStr;

    if (!isFarmer && !isBuyer) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You are not authorized to modify this deal.',
      });
    }

    // Terminal state protection: terminal states cannot be changed
    if (deal.status === 'COMPLETED' || deal.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: `Cannot update deal status. Deal is already in terminal state "${deal.status}".`,
      });
    }

    if (deal.status === status) {
      return res.status(400).json({
        success: false,
        message: `Deal is already ${status}.`,
      });
    }

    // Valid state transitions:
    // CONFIRMED -> PICKUP_PENDING or CANCELLED
    // PICKUP_PENDING -> COMPLETED or CANCELLED
    const validTransitions = {
      CONFIRMED: ['PICKUP_PENDING', 'CANCELLED'],
      PICKUP_PENDING: ['COMPLETED', 'CANCELLED'],
    };

    if (!validTransitions[deal.status] || !validTransitions[deal.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${deal.status}" to "${status}".`,
      });
    }

    // Update status
    deal.status = status;
    await deal.save();

    // Side-effects on Crop status:
    // If deal is COMPLETED -> Crop status becomes SOLD
    // If deal is CANCELLED -> Crop status can revert to ACTIVE if not sold
    if (status === 'COMPLETED') {
      await Crop.findByIdAndUpdate(deal.cropId, { status: 'SOLD' });
    } else if (status === 'CANCELLED') {
      await Crop.findByIdAndUpdate(deal.cropId, { status: 'ACTIVE' });
    }

    // Determine other party to notify
    const otherPartyId = isFarmer ? deal.buyerId : deal.farmerId;
    const crop = await Crop.findById(deal.cropId);
    const cropName = crop ? crop.cropName : 'agricultural produce';

    await Notification.create({
      userId: otherPartyId,
      title: 'Deal Status Updated',
      message: `Deal for ${cropName} has been marked as "${status}" by ${req.user.name}.`,
      type: 'DEAL_UPDATED',
    });

    return res.status(200).json({
      success: true,
      message: `Deal status updated to ${status}.`,
      deal,
    });
  } catch (error) {
    console.error('Update deal status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating deal status.',
      error: error.message,
    });
  }
};

module.exports = {
  getDeals,
  getDealById,
  updateDealStatus,
};
