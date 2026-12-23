const Crop = require('../models/Crop');
const Offer = require('../models/Offer');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Calculate Haversine distance in km
const calculateHaversine = (lat1, lon1, lat2, lon2) => {
  if (
    lat1 === null ||
    lat1 === undefined ||
    lon1 === null ||
    lon1 === undefined ||
    lat2 === null ||
    lat2 === undefined ||
    lon2 === null ||
    lon2 === undefined
  ) {
    return null;
  }
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (isNaN(nLat1) || isNaN(nLon1) || isNaN(nLat2) || isNaN(nLon2)) return null;

  const R = 6371; // Earth radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(nLat2 - nLat1);
  const dLon = toRad(nLon2 - nLon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) * Math.cos(toRad(nLat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10; // 1 decimal place
};

// Parse capacity string to numeric kilograms
const parseCapacityKg = (capacityStr) => {
  if (!capacityStr) return 10000; // Default flexible capacity
  const str = String(capacityStr).toLowerCase().replace(/,/g, '');
  const match = str.match(/(\d+(\.\d+)?)/);
  if (!match) return 10000;
  const val = parseFloat(match[1]);

  if (str.includes('ton') || str.includes('mt')) {
    return val * 1000;
  }
  if (str.includes('quintal')) {
    return val * 100;
  }
  return val; // Assume kg
};

// Local Urgency Engine
const calculateUrgency = (crop) => {
  const now = new Date();
  const harvestDate = new Date(crop.harvestDate);
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysDiff = Math.floor((now - harvestDate) / msPerDay);

  const highPerish = ['Vegetables', 'Fruits'];
  const isHighPerish = highPerish.includes(crop.category);

  let urgencyLevel = 'LOW';
  let urgencyScore = 20;

  if (daysDiff >= 0) {
    // Already harvested
    if (!crop.storageAvailable) {
      if (isHighPerish || daysDiff >= 2) {
        urgencyLevel = 'CRITICAL';
        urgencyScore = 100;
      } else {
        urgencyLevel = 'HIGH';
        urgencyScore = 85;
      }
    } else {
      if (isHighPerish && daysDiff >= 5) {
        urgencyLevel = 'HIGH';
        urgencyScore = 80;
      } else if (isHighPerish && daysDiff >= 2) {
        urgencyLevel = 'MEDIUM';
        urgencyScore = 60;
      } else {
        urgencyLevel = 'LOW';
        urgencyScore = 30;
      }
    }
  } else {
    // Harvest approaching
    const daysUntil = -daysDiff;
    if (daysUntil <= 2) {
      if (!crop.storageAvailable) {
        urgencyLevel = 'HIGH';
        urgencyScore = 80;
      } else {
        urgencyLevel = 'MEDIUM';
        urgencyScore = 55;
      }
    } else if (daysUntil <= 5) {
      if (!crop.storageAvailable) {
        urgencyLevel = 'MEDIUM';
        urgencyScore = 50;
      } else {
        urgencyLevel = 'LOW';
        urgencyScore = 25;
      }
    } else {
      urgencyLevel = 'LOW';
      urgencyScore = 20;
    }
  }

  return { urgencyLevel, urgencyScore };
};

// Local Spoilage Risk Engine
const calculateSpoilageRisk = (crop, urgencyLevel, distance) => {
  const highPerish = ['Vegetables', 'Fruits'];
  const isHighPerish = highPerish.includes(crop.category);

  let spoilageRisk = 'LOW';
  let spoilageRate = 0.02; // 2% loss
  let spoilageScore = 95;

  if (urgencyLevel === 'CRITICAL') {
    spoilageRisk = 'HIGH';
    spoilageRate = 0.15; // 15% loss
    spoilageScore = 35;
  } else if (urgencyLevel === 'HIGH') {
    if (isHighPerish || (distance && distance > 100)) {
      spoilageRisk = 'HIGH';
      spoilageRate = 0.12;
      spoilageScore = 40;
    } else {
      spoilageRisk = 'MEDIUM';
      spoilageRate = 0.06;
      spoilageScore = 70;
    }
  } else if (urgencyLevel === 'MEDIUM') {
    if (isHighPerish && !crop.storageAvailable) {
      spoilageRisk = 'MEDIUM';
      spoilageRate = 0.07;
      spoilageScore = 65;
    } else {
      spoilageRisk = 'LOW';
      spoilageRate = 0.03;
      spoilageScore = 85;
    }
  } else {
    spoilageRisk = 'LOW';
    spoilageRate = 0.02;
    spoilageScore = 95;
  }

  return { spoilageRisk, spoilageRate, spoilageScore };
};

// @desc    Get AI-Powered Explainable Buyer Recommendations for a Crop
// @route   GET /api/matching/:cropId
// @access  Private (FARMER only)
const getBestBuyers = async (req, res) => {
  try {
    const { cropId } = req.params;

    // 1. Get Crop Information from MongoDB
    const crop = await Crop.findById(cropId).populate(
      'farmerId',
      'name phone email locationName latitude longitude'
    );

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: 'Crop listing not found.',
      });
    }

    const farmer = crop.farmerId;

    // 2. Compute Crop Urgency
    const { urgencyLevel, urgencyScore } = calculateUrgency(crop);

    // Duplicate-safe Notification check for HIGH or CRITICAL crops
    if (urgencyLevel === 'HIGH' || urgencyLevel === 'CRITICAL') {
      try {
        const existingUrgentNotif = await Notification.findOne({
          userId: farmer._id,
          type: 'CROP_URGENT',
          message: { $regex: crop.cropName, $options: 'i' },
          read: false,
        });

        if (!existingUrgentNotif) {
          await Notification.create({
            userId: farmer._id,
            title: `Crop Urgency: ${urgencyLevel}`,
            message: `Your crop ${crop.cropName} is at ${urgencyLevel} urgency. Your crop may need to be sold soon.`,
            type: 'CROP_URGENT',
          });
        }
      } catch (notifErr) {
        console.warn('Urgency notification check error:', notifErr.message);
      }
    }

    // 3. Get Suitable Buyers from MongoDB
    // Primary source: Buyers who made offers on this crop
    const existingOffers = await Offer.find({ cropId })
      .populate('buyerId', 'name businessName businessType phone email locationName latitude longitude capacity pickupAvailability preferredCrops')
      .sort({ createdAt: -1 });

    // Secondary source: Registered active buyers in MongoDB (to ensure recommendations exist even with few bids)
    const allRegisteredBuyers = await User.find({ role: 'BUYER' })
      .select('name businessName businessType phone email locationName latitude longitude capacity pickupAvailability preferredCrops');

    // Build candidate list with real data
    const candidatesMap = new Map();

    // Add buyers with actual offers
    for (const offer of existingOffers) {
      if (offer.buyerId && offer.status !== 'REJECTED' && offer.status !== 'CANCELLED') {
        const buyer = offer.buyerId;
        candidatesMap.set(buyer._id.toString(), {
          buyerId: buyer._id,
          name: buyer.name,
          businessName: buyer.businessName || buyer.name,
          businessType: buyer.businessType || 'Wholesaler',
          phone: buyer.phone,
          locationName: buyer.locationName || 'Regional Hub',
          latitude: buyer.latitude,
          longitude: buyer.longitude,
          capacity: buyer.capacity || 'Adequate',
          pickupAvailability: buyer.pickupAvailability !== undefined ? buyer.pickupAvailability : true,
          offeredPrice: offer.offeredPrice,
          quantity: offer.quantity,
          pickupDate: offer.pickupDate,
          pickupTime: offer.pickupTime || 'Morning Window',
          offerId: offer._id,
          hasDirectOffer: true,
        });
      }
    }

    // If fewer than 3 candidates with bids, supplement with registered buyers who haven't placed offers yet
    if (candidatesMap.size < 3) {
      for (const buyer of allRegisteredBuyers) {
        if (!candidatesMap.has(buyer._id.toString())) {
          // Estimated prospective bid near crop benchmark
          const isPreferred =
            buyer.preferredCrops &&
            buyer.preferredCrops.some((pc) =>
              crop.cropName.toLowerCase().includes(pc.toLowerCase())
            );
          const prospectivePrice = isPreferred
            ? Math.round(crop.expectedPrice * 0.98 * 10) / 10
            : Math.round(crop.expectedPrice * 0.92 * 10) / 10;

          const defaultPickup = new Date();
          defaultPickup.setDate(defaultPickup.getDate() + 2);

          candidatesMap.set(buyer._id.toString(), {
            buyerId: buyer._id,
            name: buyer.name,
            businessName: buyer.businessName || buyer.name,
            businessType: buyer.businessType || 'Commercial Aggregator',
            phone: buyer.phone,
            locationName: buyer.locationName || 'Regional Market',
            latitude: buyer.latitude,
            longitude: buyer.longitude,
            capacity: buyer.capacity || 'Adequate',
            pickupAvailability: buyer.pickupAvailability !== undefined ? buyer.pickupAvailability : true,
            offeredPrice: prospectivePrice,
            quantity: crop.quantity,
            pickupDate: defaultPickup,
            pickupTime: 'Flexible Window',
            offerId: null,
            hasDirectOffer: false,
          });
          if (candidatesMap.size >= 5) break;
        }
      }
    }

    const candidateBuyers = Array.from(candidatesMap.values());

    if (candidateBuyers.length === 0) {
      return res.status(200).json({
        success: true,
        crop: {
          _id: crop._id,
          cropName: crop.cropName,
          category: crop.category,
          quantity: crop.quantity,
          unit: crop.unit,
          expectedPrice: crop.expectedPrice,
          harvestDate: crop.harvestDate,
          storageAvailable: crop.storageAvailable,
          urgencyLevel,
        },
        recommendations: [],
        message: 'No registered buyers found in MongoDB to evaluate.',
      });
    }

    // 4. Calculate Subscores for Each Candidate Buyer
    const prices = candidateBuyers.map((c) => c.offeredPrice);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    const scoredBuyers = candidateBuyers.map((candidate) => {
      // A. Price Score (0–100)
      let priceScore = 50;
      if (maxPrice > minPrice) {
        priceScore = Math.round(50 + ((candidate.offeredPrice - minPrice) / (maxPrice - minPrice)) * 50);
      } else {
        priceScore = Math.min(
          100,
          Math.max(20, Math.round((candidate.offeredPrice / crop.expectedPrice) * 85))
        );
      }

      // B. Distance Score (0–100)
      const distance = calculateHaversine(
        farmer.latitude,
        farmer.longitude,
        candidate.latitude,
        candidate.longitude
      );

      let distanceScore = 50; // Fallback when coordinates unavailable
      if (distance !== null) {
        if (distance <= 15) distanceScore = 100;
        else if (distance <= 30) distanceScore = 90;
        else if (distance <= 60) distanceScore = 80;
        else if (distance <= 100) distanceScore = 68;
        else if (distance <= 200) distanceScore = 52;
        else if (distance <= 400) distanceScore = 35;
        else distanceScore = Math.max(10, Math.round(100 - (distance / 500) * 85));
      }

      // C. Capacity Score (0–100)
      const parsedCapacityKg = parseCapacityKg(candidate.capacity);
      let capacityScore = 85;
      if (parsedCapacityKg >= crop.quantity) {
        capacityScore = 95;
      } else if (parsedCapacityKg >= crop.quantity * 0.7) {
        capacityScore = 75;
      } else if (parsedCapacityKg >= crop.quantity * 0.4) {
        capacityScore = 50;
      } else {
        capacityScore = 25; // Clearly insufficient capacity
      }

      // D. Pickup Score (0–100)
      let pickupScore = 50;
      if (!candidate.pickupAvailability) {
        pickupScore = 30;
      } else {
        const pDate = new Date(candidate.pickupDate);
        const daysFromNow = Math.max(0, Math.floor((pDate - new Date()) / (1000 * 60 * 60 * 24)));
        if (daysFromNow <= 1) {
          pickupScore = 100; // Immediate / Today
        } else if (daysFromNow <= 3) {
          pickupScore = 85;
        } else if (daysFromNow <= 6) {
          pickupScore = 70;
        } else {
          pickupScore = 50;
        }

        // Match with crop urgency
        if ((urgencyLevel === 'CRITICAL' || urgencyLevel === 'HIGH') && daysFromNow <= 1) {
          pickupScore = 100;
        }
      }

      // E. Spoilage Risk & Loss
      const { spoilageRisk, spoilageRate, spoilageScore } = calculateSpoilageRisk(
        crop,
        urgencyLevel,
        distance
      );

      // F. Final Score (Exact weights from specification)
      // finalScore = 0.30 * priceScore + 0.20 * distanceScore + 0.15 * capacityScore + 0.15 * pickupScore + 0.10 * urgencyScore + 0.10 * spoilageScore
      const rawFinalScore =
        0.30 * priceScore +
        0.20 * distanceScore +
        0.15 * capacityScore +
        0.15 * pickupScore +
        0.10 * urgencyScore +
        0.10 * spoilageScore;

      const finalScore = Math.min(100, Math.max(0, Math.round(rawFinalScore)));

      // G. Effective Return Calculations
      const saleValue = Math.round(candidate.offeredPrice * candidate.quantity);
      const effectiveDistance = distance !== null ? distance : 15; // Benchmark 15 km if location unavailable
      const estimatedTransportCost = Math.round(100 + effectiveDistance * 20);
      const estimatedSpoilageLoss = Math.round(saleValue * spoilageRate);
      const effectiveReturn = Math.max(
        0,
        saleValue - estimatedTransportCost - estimatedSpoilageLoss
      );

      // H. Dynamic Localized "WHY THIS BUYER?" Explanations
      const distStr = distance !== null ? `${distance} km` : 'nearby';
      const pickupTimingStr =
        candidate.pickupTime && candidate.pickupTime.toLowerCase().includes('today')
          ? 'today'
          : 'promptly';

      const explanationEn = `Recommended because this buyer offers ₹${candidate.offeredPrice}/${crop.unit}, is ${distStr} away, has ${candidate.capacity} capacity, can pick up ${pickupTimingStr}, and provides an estimated effective return of ₹${effectiveReturn.toLocaleString()} after transportation and ${spoilageRisk.toLowerCase()} spoilage considerations.`;

      const explanationTa = `பரிந்துரைக்கப்படுகிறது: ${candidate.businessName} ₹${candidate.offeredPrice}/${crop.unit} வழங்குகிறது, ${distStr} தூரத்தில் உள்ளது, ${candidate.capacity} கொள்முதல் திறன் கொண்டது, விரைவில் எடுத்துக்கொள்ளும் வசதி கொண்டது, மற்றும் போக்குவரத்து செலவு மற்றும் ${spoilageRisk} கெட்டுப்போகும் அபாயத்தைக் கருத்தில் கொண்டு ₹${effectiveReturn.toLocaleString()} மதிப்பிடப்பட்ட நிகர வருமானத்தை அளிக்கிறது.`;

      const explanationHi = `अनुशंसा की गई है क्योंकि ${candidate.businessName} ₹${candidate.offeredPrice}/${crop.unit} की पेशकश करता है, ${distStr} दूरी पर स्थित है, ${candidate.capacity} क्षमता रखता है, त्वरित पिकअप प्रदान करता है, और परिवहन तथा ${spoilageRisk} सड़न जोखिम के बाद ₹${effectiveReturn.toLocaleString()} का अनुमानित प्रभावी रिटर्न प्रदान करता है।`;

      return {
        ...candidate,
        distance,
        distanceText: distance !== null ? `${distance} km` : 'Location unavailable',
        scores: {
          priceScore,
          distanceScore,
          capacityScore,
          pickupScore,
          urgencyScore,
          spoilageScore,
          finalScore,
        },
        financials: {
          saleValue,
          estimatedTransportCost,
          estimatedSpoilageLoss,
          effectiveReturn,
        },
        spoilageRisk,
        spoilageRate,
        explanations: {
          en: explanationEn,
          ta: explanationTa,
          hi: explanationHi,
        },
      };
    });

    // 5. Filter out buyers who clearly cannot handle the crop quantity if sufficient candidates exist
    const qualifiedBuyers = scoredBuyers.filter((b) => {
      const cap = parseCapacityKg(b.capacity);
      return cap >= crop.quantity * 0.5;
    });
    const buyersToRank = qualifiedBuyers.length >= 3 ? qualifiedBuyers : scoredBuyers;

    // Rank Buyers by finalScore descending and Return TOP 3
    buyersToRank.sort((a, b) => b.scores.finalScore - a.scores.finalScore);
    const top3 = buyersToRank.slice(0, 3).map((item, idx) => ({
      rank: idx + 1,
      ...item,
    }));

    return res.status(200).json({
      success: true,
      crop: {
        _id: crop._id,
        cropName: crop.cropName,
        category: crop.category,
        quantity: crop.quantity,
        unit: crop.unit,
        expectedPrice: crop.expectedPrice,
        harvestDate: crop.harvestDate,
        storageAvailable: crop.storageAvailable,
        locationName: crop.locationName,
        urgencyLevel,
      },
      disclaimer: 'This is a prototype estimate and is not a scientifically validated prediction.',
      transportDisclaimer: 'Prototype estimate — not an actual market transportation rate (Base ₹100 + ₹20/km).',
      count: top3.length,
      recommendations: top3,
    });
  } catch (error) {
    console.error('Matching recommendation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error calculating buyer recommendations.',
      error: error.message,
    });
  }
};

module.exports = {
  getBestBuyers,
};
