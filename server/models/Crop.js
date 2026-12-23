const mongoose = require('mongoose');

const cropSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Crop category is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    unit: {
      type: String,
      default: 'kg',
      trim: true,
    },
    expectedPrice: {
      type: Number,
      required: [true, 'Expected price is required'],
      min: [0, 'Price must be positive'],
    },
    quality: {
      type: String,
      default: 'Standard',
      trim: true,
    },
    harvestDate: {
      type: Date,
      required: [true, 'Harvest date is required'],
    },
    harvestTime: {
      type: String,
      default: '',
      trim: true,
    },
    storageAvailable: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    locationName: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'RESERVED', 'SOLD', 'EXPIRED'],
      default: 'ACTIVE',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster marketplace searching
cropSchema.index({ cropName: 'text', description: 'text' });
cropSchema.index({ status: 1, category: 1, expectedPrice: 1 });

const Crop = mongoose.model('Crop', cropSchema);
module.exports = Crop;
