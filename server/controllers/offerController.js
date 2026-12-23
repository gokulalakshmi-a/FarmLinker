const Offer = require('../models/Offer');
const Crop = require('../models/Crop');
const Deal = require('../models/Deal');
const Notification = require('../models/Notification');

// @desc    Buyer creates an offer on an active crop
// @route   POST /api/offers
// @access  Private (BUYER only)
const createOffer = async (req, res) => {
  try {
    const { cropId, offeredPrice, quantity, pickupDate, pickupTime, message } = req.body;

    if (!cropId || !offeredPrice || !quantity || !pickupDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide cropId, offeredPrice, quantity, and pickupDate.',
      });
    }

    const nPrice = Number(offeredPrice);
    const nQty = Number(quantity);

    if (isNaN(nPrice) || nPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Offered price must be a positive number greater than 0.',
      });
    }

    if (isNaN(nQty) || nQty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be greater than 0.',
      });
    }

    const crop = await Crop.findById(cropId);
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop not found.',
      });
    }

    // Business rule: Offers on RESERVED, SOLD or EXPIRED crops are rejected
    if (crop.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: `Cannot make an offer on this crop because its status is ${crop.status}.`,
      });
    }

    // Business rule: Buyer cannot offer more quantity than crop available quantity
    if (nQty > crop.quantity) {
      return res.status(400).json({
        success: false,
        message: `Offered quantity (${nQty} ${crop.unit}) exceeds total available volume (${crop.quantity} ${crop.unit}).`,
      });
    }

    // Business rule: Buyer cannot make offer on own crop
    if (crop.farmerId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot submit an offer on your own crop listing.',
      });
    }

    // Create the offer
    const offer = await Offer.create({
      cropId: crop._id,
      farmerId: crop.farmerId,
      buyerId: req.user._id,
      offeredPrice: nPrice,
      quantity: nQty,
      pickupDate: new Date(pickupDate),
      pickupTime: pickupTime || '',
      message: message || '',
      status: 'PENDING',
    });

    // Create Notification for the farmer
    await Notification.create({
      userId: crop.farmerId,
      title: 'New offer received for your crop.',
      message: `${req.user.name} offered ₹${nPrice}/${crop.unit} for ${nQty} ${crop.unit} of ${crop.cropName}.`,
      type: 'OFFER_RECEIVED',
    });

    return res.status(201).json({
      success: true,
      message: 'Offer submitted successfully.',
      offer,
    });
  } catch (error) {
    console.error('Create offer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error creating offer.',
      error: error.message,
    });
  }
};

// @desc    Farmer views all offers received
// @route   GET /api/offers/farmer
// @access  Private (FARMER only)
const getFarmerOffers = async (req, res) => {
  try {
    const offers = await Offer.find({ farmerId: req.user._id })
      .populate('buyerId', 'name businessName businessType phone email locationName')
      .populate('cropId', 'cropName images unit expectedPrice quantity status locationName')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (error) {
    console.error('Get farmer offers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving received offers.',
      error: error.message,
    });
  }
};

// @desc    Buyer views all offers submitted
// @route   GET /api/offers/buyer
// @access  Private (BUYER only)
const getBuyerOffers = async (req, res) => {
  try {
    const offers = await Offer.find({ buyerId: req.user._id })
      .populate('farmerId', 'name phone email locationName')
      .populate('cropId', 'cropName images unit expectedPrice quantity status locationName')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (error) {
    console.error('Get buyer offers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving submitted offers.',
      error: error.message,
    });
  }
};

// @desc    Farmer accepts an offer
// @route   PUT /api/offers/:id/accept
// @access  Private (FARMER only)
const acceptOffer = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.',
      });
    }

    // 1. Verify farmer owns the crop/offer
    if (offer.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only accept offers made on your own crops.',
      });
    }

    // 2. Verify offer is still PENDING
    if (offer.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Cannot accept offer. It has already been ${offer.status}.`,
      });
    }

    const crop = await Crop.findById(offer.cropId);
    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Associated crop not found.',
      });
    }

    // Check crop is not already reserved or sold
    if (crop.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: `Cannot accept offer. This crop is currently ${crop.status}.`,
      });
    }

    // 3. Change offer status to ACCEPTED
    offer.status = 'ACCEPTED';
    await offer.save();

    // 4. Change crop status to RESERVED
    crop.status = 'RESERVED';
    await crop.save();

    // 5. Create a Deal
    const totalValue = Number(offer.offeredPrice) * Number(offer.quantity);
    const deal = await Deal.create({
      cropId: offer.cropId,
      farmerId: offer.farmerId,
      buyerId: offer.buyerId,
      offerId: offer._id,
      quantity: offer.quantity,
      agreedPrice: offer.offeredPrice,
      totalValue,
      pickupDate: offer.pickupDate,
      pickupTime: offer.pickupTime || '',
      status: 'CONFIRMED',
    });

    // 6. Notify buyer
    await Notification.create({
      userId: offer.buyerId,
      title: 'Offer Accepted! Deal Confirmed',
      message: `Farmer ${req.user.name} accepted your offer for ${offer.quantity} ${crop.unit} of ${crop.cropName}. Total Deal Value: ₹${totalValue}.`,
      type: 'OFFER_ACCEPTED',
    });

    // 7. Reject other PENDING offers for the same crop
    const otherOffers = await Offer.find({
      cropId: offer.cropId,
      _id: { $ne: offer._id },
      status: 'PENDING',
    });

    if (otherOffers.length > 0) {
      await Offer.updateMany(
        {
          cropId: offer.cropId,
          _id: { $ne: offer._id },
          status: 'PENDING',
        },
        { status: 'REJECTED' }
      );

      // 8. Notify those buyers
      for (const otherOffer of otherOffers) {
        await Notification.create({
          userId: otherOffer.buyerId,
          title: 'Offer Update',
          message: `The crop listing for ${crop.cropName} was accepted and reserved by another buyer. Your pending offer has been closed.`,
          type: 'OFFER_REJECTED',
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Offer accepted successfully. Deal confirmed and other pending bids closed.',
      offer,
      deal,
    });
  } catch (error) {
    console.error('Accept offer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while accepting offer.',
      error: error.message,
    });
  }
};

// @desc    Farmer rejects an offer
// @route   PUT /api/offers/:id/reject
// @access  Private (FARMER only)
const rejectOffer = async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.',
      });
    }

    // Verify farmer ownership
    if (offer.farmerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only reject offers made on your crops.',
      });
    }

    if (offer.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Cannot reject offer. It has already been ${offer.status}.`,
      });
    }

    offer.status = 'REJECTED';
    await offer.save();

    const crop = await Crop.findById(offer.cropId);
    const cropTitle = crop ? crop.cropName : 'your selected crop';

    // Notify buyer
    await Notification.create({
      userId: offer.buyerId,
      title: 'Offer Declined',
      message: `Farmer ${req.user.name} has declined your offer for ${cropTitle}.`,
      type: 'OFFER_REJECTED',
    });

    return res.status(200).json({
      success: true,
      message: 'Offer rejected successfully.',
      offer,
    });
  } catch (error) {
    console.error('Reject offer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while rejecting offer.',
      error: error.message,
    });
  }
};

module.exports = {
  createOffer,
  getFarmerOffers,
  getBuyerOffers,
  acceptOffer,
  rejectOffer,
};
