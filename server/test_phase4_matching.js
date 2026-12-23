const http = require('http');

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api`;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

async function runPhase4Tests() {
  console.log('=== FarmLinker Phase 4: Matching & Map Integration Tests ===\n');

  try {
    const ts = Date.now();

    // 1. Register Farmer
    const farmerRes = await request('POST', '/auth/register', {
      name: 'Ramesh Patel',
      email: `farmer_match_${ts}@test.com`,
      password: 'password123',
      phone: '9876543210',
      role: 'FARMER',
      locationName: 'Nashik, Maharashtra',
      latitude: 19.9975,
      longitude: 73.7898,
    });
    assert(farmerRes.status === 201 && farmerRes.body.token, 'Farmer registered with coordinates');
    const farmerToken = farmerRes.body.token;

    // 2. Farmer Creates Crop
    const cropRes = await request(
      'POST',
      '/crops',
      {
        cropName: 'Nashik Red Onions',
        category: 'Vegetables',
        quantity: 2000,
        unit: 'kg',
        expectedPrice: 28,
        quality: 'Grade A Export',
        harvestDate: new Date().toISOString(),
        harvestTime: '08:00 AM - 12:00 PM',
        storageAvailable: false,
        locationName: 'Nashik Farm Gate',
        latitude: 19.9975,
        longitude: 73.7898,
      },
      farmerToken
    );
    assert(cropRes.status === 201 && cropRes.body.crop, 'Farmer created crop in MongoDB');
    const cropId = cropRes.body.crop._id;

    // 3. Register Buyer 1 (Pune - 160 km)
    const buyer1Res = await request('POST', '/auth/register', {
      name: 'Metro AgriWholesale',
      email: `buyer1_match_${ts}@test.com`,
      password: 'password123',
      phone: '9811122233',
      role: 'BUYER',
      businessName: 'Metro AgriWholesale Pvt Ltd',
      businessType: 'Wholesaler',
      capacity: '5000 kg',
      pickupAvailability: true,
      locationName: 'Pune APMC',
      latitude: 18.5204,
      longitude: 73.8567,
    });
    assert(buyer1Res.status === 201 && buyer1Res.body.token, 'Buyer 1 registered in Pune');
    const buyer1Token = buyer1Res.body.token;

    // 4. Buyer 1 makes an offer
    const offer1Res = await request(
      'POST',
      '/offers',
      {
        cropId,
        offeredPrice: 27,
        quantity: 1500,
        pickupDate: new Date(Date.now() + 86400000).toISOString(),
        pickupTime: 'Morning (08:00 AM - 12:00 PM)',
        message: 'Can pick up tomorrow from Nashik.',
      },
      buyer1Token
    );
    assert(offer1Res.status === 201, 'Buyer 1 submitted offer on crop');

    // 5. Register Buyer 2 (Mumbai - 140 km)
    const buyer2Res = await request('POST', '/auth/register', {
      name: 'Reliance Fresh Procurement',
      email: `buyer2_match_${ts}@test.com`,
      password: 'password123',
      phone: '9822233344',
      role: 'BUYER',
      businessName: 'Reliance Retail Fresh',
      businessType: 'Retail Chain',
      capacity: '8000 kg',
      pickupAvailability: true,
      locationName: 'Vashi, Navi Mumbai',
      latitude: 19.076,
      longitude: 72.998,
    });
    assert(buyer2Res.status === 201, 'Buyer 2 registered in Navi Mumbai');
    const buyer2Token = buyer2Res.body.token;

    // Buyer 2 makes competitive offer
    const offer2Res = await request(
      'POST',
      '/offers',
      {
        cropId,
        offeredPrice: 29,
        quantity: 2000,
        pickupDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        pickupTime: 'Afternoon (12:00 PM - 04:00 PM)',
        message: 'Direct dispatch to retail stores.',
      },
      buyer2Token
    );
    assert(offer2Res.status === 201, 'Buyer 2 submitted higher price offer on crop');

    // 6. Test GET /api/matching/:cropId
    console.log('\n--- 1. Testing AI-Powered Matching Engine ---');
    const matchRes = await request('GET', `/matching/${cropId}`, null, farmerToken);
    assert(matchRes.status === 200, 'GET /api/matching/:cropId returns 200 OK');
    assert(matchRes.body.success === true, 'Matching response has success: true');
    assert(matchRes.body.recommendations && matchRes.body.recommendations.length > 0, 'Returns buyer recommendations');
    assert(matchRes.body.recommendations.length <= 3, 'Returns at most TOP 3 recommendations');

    const topRec = matchRes.body.recommendations[0];
    assert(topRec.rank === 1, 'Top candidate has rank #1');
    assert(topRec.scores && typeof topRec.scores.finalScore === 'number', 'Contains scores with finalScore');
    assert(topRec.scores.finalScore >= 0 && topRec.scores.finalScore <= 100, 'Final score normalized to 0-100');
    assert(topRec.financials && typeof topRec.financials.effectiveReturn === 'number', 'Contains financials with effectiveReturn');
    assert(typeof topRec.financials.estimatedTransportCost === 'number', 'Contains estimatedTransportCost');
    assert(typeof topRec.financials.estimatedSpoilageLoss === 'number', 'Contains estimatedSpoilageLoss');

    // Validate transport cost formula
    const expectedDist = topRec.distance !== null ? topRec.distance : 15;
    const expectedTransport = Math.round(100 + expectedDist * 20);
    assert(
      topRec.financials.estimatedTransportCost === expectedTransport,
      `Estimated transport cost adheres to ₹(100 + dist * 20) (Calculated: ₹${topRec.financials.estimatedTransportCost}, Expected: ₹${expectedTransport})`
    );

    // Validate effective return formula
    const expectedReturn = Math.max(
      0,
      topRec.financials.saleValue - topRec.financials.estimatedTransportCost - topRec.financials.estimatedSpoilageLoss
    );
    assert(
      topRec.financials.effectiveReturn === expectedReturn,
      `Effective Return equals Sale Value - Transport - Spoilage (Calculated: ₹${topRec.financials.effectiveReturn}, Expected: ₹${expectedReturn})`
    );

    // Validate multilingual dynamic explanations
    assert(topRec.explanations && topRec.explanations.en, 'English dynamic explanation exists');
    assert(topRec.explanations && topRec.explanations.ta, 'Tamil dynamic explanation exists');
    assert(topRec.explanations && topRec.explanations.hi, 'Hindi dynamic explanation exists');
    assert(topRec.explanations.en.includes('Recommended because'), 'English explanation contains justification');

    // Validate Urgency Engine
    console.log('\n--- 2. Testing Urgency & Spoilage Engine ---');
    assert(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(matchRes.body.crop.urgencyLevel), 'Crop urgency is valid level');
    assert(['LOW', 'MEDIUM', 'HIGH'].includes(topRec.spoilageRisk), 'Candidate spoilage risk is valid level');
    assert(matchRes.body.disclaimer.includes('prototype estimate'), 'Prototype estimate disclaimer present');

    // 7. Test Farmer Map Data
    console.log('\n--- 3. Testing Geographic Map APIs ---');
    const farmerMapRes = await request('GET', '/map/farmer', null, farmerToken);
    assert(farmerMapRes.status === 200, 'GET /api/map/farmer returns 200 OK');
    assert(farmerMapRes.body.farmer && farmerMapRes.body.farmer.latitude === 19.9975, 'Farmer location present');
    assert(Array.isArray(farmerMapRes.body.myCrops), 'Farmer crops returned as array');
    assert(Array.isArray(farmerMapRes.body.buyers), 'Buyer locations returned as array');

    // 8. Test Buyer Map Data
    const buyerMapRes = await request('GET', '/map/buyer', null, buyer1Token);
    assert(buyerMapRes.status === 200, 'GET /api/map/buyer returns 200 OK');
    assert(buyerMapRes.body.buyer && buyerMapRes.body.buyer.latitude === 18.5204, 'Buyer location present');
    assert(Array.isArray(buyerMapRes.body.availableCrops), 'Available crops returned as array');

    console.log('\n=================================================');
    console.log(`Results: ${passed} passed, ${failed} failed.`);
    if (failed === 0) {
      console.log('🎉 ALL PHASE 4 MATCHING & MAP BACKEND TESTS PASSED!');
    } else {
      console.error('❌ SOME TESTS FAILED');
    }
    console.log('=================================================\n');
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runPhase4Tests();
