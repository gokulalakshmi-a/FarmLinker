const mongoose = require('mongoose');

const dealSchema = new mongoose.Schema(
  {
    cropId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: [true, 'Crop ID is required'],
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
    },
    offerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      required: [true, 'Offer ID is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    agreedPrice: {
      type: Number,
      required: [true, 'Agreed price is required'],
      min: [0, 'Agreed price must be non-negative'],
    },
    totalValue: {
      type: Number,
      required: [true, 'Total value is required'],
    },
    pickupDate: {
      type: Date,
      required: [true, 'Pickup date is required'],
    },
    pickupTime: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'PICKUP_PENDING', 'COMPLETED', 'CANCELLED'],
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
  }
);

dealSchema.index({ farmerId: 1, status: 1 });
dealSchema.index({ buyerId: 1, status: 1 });
dealSchema.index({ cropId: 1 });

const Deal = mongoose.model('Deal', dealSchema);
module.exports = Deal;
