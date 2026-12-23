require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const User = require('./models/User');
const Crop = require('./models/Crop');
const Offer = require('./models/Offer');
const Deal = require('./models/Deal');
const Notification = require('./models/Notification');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/farmlinkr';

const minimalJpg = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00,
  0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06,
  0x05, 0x08, 0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0a, 0x0c, 0x14, 0x0d, 0x0c, 0x0b, 0x0b,
  0x0c, 0x19, 0x12, 0x13, 0x0f, 0x14, 0x1d, 0x1a, 0x1f, 0x1e, 0x1d, 0x1a, 0x1c, 0x1c, 0x20,
  0x24, 0x2e, 0x27, 0x20, 0x22, 0x2c, 0x23, 0x1c, 0x1c, 0x28, 0x37, 0x29, 0x2c, 0x30, 0x31,
  0x34, 0x34, 0x34, 0x1f, 0x27, 0x39, 0x3d, 0x38, 0x32, 0x3c, 0x2e, 0x33, 0x34, 0x32, 0xff,
  0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00,
  0x1f, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
  0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xbf, 0x00, 0xff, 0xd9,
]);

const seedData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clean up existing test users and crops
    await User.deleteMany({ email: { $in: ['farmer.demo@farmlinker.com', 'buyer.demo@farmlinker.com'] } });

    const farmer = await User.create({
      name: 'Ramesh Kumar',
      email: 'farmer.demo@farmlinker.com',
      password: 'password123',
      phone: '+91 98765 43210',
      role: 'FARMER',
      locationName: 'Nashik, Maharashtra',
      latitude: 19.9975,
      longitude: 73.7898,
    });

    const buyer = await User.create({
      name: 'AgroFresh Wholesalers',
      email: 'buyer.demo@farmlinker.com',
      password: 'password123',
      phone: '+91 91234 56789',
      role: 'BUYER',
      businessName: 'AgroFresh Foods Pvt Ltd',
      businessType: 'Wholesaler',
      preferredCrops: ['Tomato', 'Onion', 'Wheat', 'Soybean'],
      capacity: '50 Tons / Month',
      pickupAvailability: true,
      locationName: 'Navi Mumbai APMC Market',
      latitude: 19.076,
      longitude: 73.0084,
    });

    // Clean up crops, offers, deals and notifications for these users
    await Crop.deleteMany({ farmerId: farmer._id });
    await Offer.deleteMany({ $or: [{ farmerId: farmer._id }, { buyerId: buyer._id }] });
    await Deal.deleteMany({ $or: [{ farmerId: farmer._id }, { buyerId: buyer._id }] });
    await Notification.deleteMany({ userId: { $in: [farmer._id, buyer._id] } });

    // Ensure uploads/crops directory exists
    const uploadsCropsDir = path.join(__dirname, 'uploads', 'crops');
    if (!fs.existsSync(uploadsCropsDir)) {
      fs.mkdirSync(uploadsCropsDir, { recursive: true });
    }

    const onionImgFile = 'crop-nashik-onion.jpg';
    const wheatImgFile = 'crop-sharbati-wheat.jpg';
    fs.writeFileSync(path.join(uploadsCropsDir, onionImgFile), minimalJpg);
    fs.writeFileSync(path.join(uploadsCropsDir, wheatImgFile), minimalJpg);

    const crop1 = await Crop.create({
      farmerId: farmer._id,
      cropName: 'Nashik Red Onion',
      category: 'Vegetables',
      quantity: 8000,
      unit: 'kg',
      expectedPrice: 28,
      quality: 'Grade A (Premium)',
      harvestDate: new Date('2026-09-15'),
      harvestTime: 'Morning 08:00 AM',
      storageAvailable: true,
      description: 'High-pungency, sun-cured Nashik red onions ready for long-distance transport. Ideal for wholesale and processing.',
      images: [`/uploads/crops/${onionImgFile}`],
      locationName: 'Lasalgaon Mandi, Nashik, Maharashtra',
      latitude: 20.1472,
      longitude: 74.2259,
      status: 'ACTIVE',
    });

    const crop2 = await Crop.create({
      farmerId: farmer._id,
      cropName: 'Golden Sharbati Wheat',
      category: 'Grains & Cereals',
      quantity: 5000,
      unit: 'kg',
      expectedPrice: 38,
      quality: 'Organic Certified',
      harvestDate: new Date('2026-09-25'),
      harvestTime: 'Late Afternoon',
      storageAvailable: true,
      description: 'Heavy grain, golden luster Sharbati wheat grown under organic bio-fertilizer protocol. Moisture content < 11%.',
      images: [`/uploads/crops/${wheatImgFile}`],
      locationName: 'Niphad, Nashik, Maharashtra',
      latitude: 20.0772,
      longitude: 74.1084,
      status: 'RESERVED',
    });

    // Seed Phase 3 Demo Data:
    // 1. Pending Offer on crop1 (Nashik Red Onion)
    const pendingOffer = await Offer.create({
      cropId: crop1._id,
      farmerId: farmer._id,
      buyerId: buyer._id,
      offeredPrice: 27,
      quantity: 3000,
      pickupDate: new Date('2026-09-18'),
      pickupTime: 'Morning (08:00 AM - 12:00 PM)',
      message: 'We can dispatch our truck directly to Lasalgaon Mandi for pickup.',
      status: 'PENDING',
    });

    await Notification.create({
      userId: farmer._id,
      title: 'New offer received for your crop.',
      message: `${buyer.name} offered ₹27/kg for 3,000 kg of ${crop1.cropName}.`,
      type: 'OFFER_RECEIVED',
      read: false,
    });

    // 2. Accepted Offer and Confirmed Deal on crop2 (Golden Sharbati Wheat)
    const acceptedOffer = await Offer.create({
      cropId: crop2._id,
      farmerId: farmer._id,
      buyerId: buyer._id,
      offeredPrice: 38,
      quantity: 5000,
      pickupDate: new Date('2026-09-28'),
      pickupTime: 'Morning (08:00 AM - 12:00 PM)',
      message: 'Confirmed procurement for our wholesale processing unit.',
      status: 'ACCEPTED',
    });

    const deal = await Deal.create({
      cropId: crop2._id,
      farmerId: farmer._id,
      buyerId: buyer._id,
      offerId: acceptedOffer._id,
      quantity: 5000,
      agreedPrice: 38,
      totalValue: 5000 * 38,
      pickupDate: new Date('2026-09-28'),
      pickupTime: 'Morning (08:00 AM - 12:00 PM)',
      status: 'CONFIRMED',
    });

    await Notification.create({
      userId: buyer._id,
      title: 'Offer Accepted! Deal Confirmed',
      message: `Farmer ${farmer.name} accepted your offer for 5,000 kg of ${crop2.cropName}. Total Deal Value: ₹190,000.`,
      type: 'OFFER_ACCEPTED',
      read: false,
    });

    await Notification.create({
      userId: farmer._id,
      title: 'Deal Confirmed',
      message: `Contract established for ${crop2.cropName} with ${buyer.name}. Scheduled pickup on Sep 28, 2026.`,
      type: 'DEAL_UPDATED',
      read: true,
    });

    console.log('Seed successful:');
    console.log(`- Created Farmer: ${farmer.name} (${farmer.email})`);
    console.log(`- Created Buyer: ${buyer.name} (${buyer.email})`);
    console.log(`- Seeded Crop 1: ${crop1.cropName} (ACTIVE, 8,000 ${crop1.unit})`);
    console.log(`- Seeded Crop 2: ${crop2.cropName} (RESERVED, 5,000 ${crop2.unit})`);
    console.log(`- Seeded Offer 1: PENDING (3,000 kg @ ₹27/kg by ${buyer.name})`);
    console.log(`- Seeded Offer 2: ACCEPTED (5,000 kg @ ₹38/kg by ${buyer.name})`);
    console.log(`- Seeded Deal: Deal #${deal._id.toString().slice(-6).toUpperCase()} (CONFIRMED) Value: ₹190,000`);
    console.log(`- Seeded Notifications for Farmer & Buyer`);

    await mongoose.disconnect();
    console.log('Database disconnected.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedData();
