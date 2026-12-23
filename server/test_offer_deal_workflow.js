const API_URL = 'http://localhost:5000/api';

async function runWorkflowTests() {
  console.log('=== FarmLinker Phase 3: Offer -> Deal -> Notification Workflow Tests ===\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, name) {
    if (condition) {
      console.log(`✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${name}`);
      failed++;
    }
  }

  try {
    // 1. Farmer Registers
    console.log('--- Step 1: Farmer Registers ---');
    const farmerEmail = `farmer_flow_${Date.now()}@testfarm.com`;
    const farmerRegRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Govind Patel',
        email: farmerEmail,
        password: 'Password@123',
        phone: '+91 98765 11111',
        role: 'FARMER',
        location: 'Anand, Gujarat',
      }),
    });
    const farmerRegData = await farmerRegRes.json();
    assert(farmerRegRes.status === 201 && farmerRegData.token, 'Farmer registered successfully with JWT');
    const farmerToken = farmerRegData.token;
    const farmerId = farmerRegData.user._id;

    // 2. Farmer Creates Crop
    console.log('\n--- Step 2: Farmer Creates Crop (Quantity: 1000 kg, Expected: ₹50/kg) ---');
    const cropRes = await fetch(`${API_URL}/crops`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({
        cropName: 'Organic Green Chilli',
        category: 'Vegetables',
        quantity: 1000,
        unit: 'kg',
        expectedPrice: 50,
        quality: 'Grade A (Premium)',
        harvestDate: '2026-09-22',
        harvestTime: 'Morning',
        storageAvailable: true,
        description: 'Spicy fresh G4 green chillies direct from farm gate.',
        location: 'Anand, Gujarat',
        latitude: 22.5645,
        longitude: 72.9289,
      }),
    });
    const cropData = await cropRes.json();
    assert(cropRes.status === 201 && cropData.crop._id, 'Farmer created active crop in MongoDB');
    const cropId = cropData.crop._id;

    // 3. Buyer Registers
    console.log('\n--- Step 3: Buyer Registers ---');
    const buyerEmail = `buyer_flow_${Date.now()}@testprocure.com`;
    const buyerRegRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddharth Varma',
        email: buyerEmail,
        password: 'Password@123',
        phone: '+91 98765 22222',
        role: 'BUYER',
        businessName: 'Varma Spice Aggregators',
        businessType: 'Wholesaler',
        preferredCrops: 'Chilli, Turmeric',
        capacity: '50 MT / Month',
        pickupAvailability: true,
        location: 'Ahmedabad APMC, Gujarat',
      }),
    });
    const buyerRegData = await buyerRegRes.json();
    assert(buyerRegRes.status === 201 && buyerRegData.token, 'Buyer registered successfully with JWT');
    const buyerToken = buyerRegData.token;
    const buyerId = buyerRegData.user._id;

    // 4. Buyer Browses and Opens Crop
    console.log('\n--- Step 4: Buyer Browses & Inspects Crop ---');
    const browseRes = await fetch(`${API_URL}/crops`);
    const browseData = await browseRes.json();
    const foundCrop = browseData.crops.find((c) => c._id === cropId);
    assert(foundCrop !== undefined, 'Buyer discovers newly listed active crop in marketplace');

    const detailRes = await fetch(`${API_URL}/crops/${cropId}`);
    const detailData = await detailRes.json();
    assert(detailRes.status === 200 && detailData.crop.status === 'ACTIVE', 'Crop detail confirms ACTIVE status');

    // 5. Test Validations: Invalid Quantity & Invalid Price
    console.log('\n--- Step 5: Validate Business Rules (Invalid Quantity & Price) ---');
    // Offer quantity exceeding available
    const excessiveQtyRes = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        cropId,
        offeredPrice: 48,
        quantity: 1500, // exceeds 1000
        pickupDate: '2026-09-24',
      }),
    });
    assert(excessiveQtyRes.status === 400, 'Reject offer with quantity exceeding available crop volume');

    // Offer price <= 0
    const invalidPriceRes = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        cropId,
        offeredPrice: 0,
        quantity: 500,
        pickupDate: '2026-09-24',
      }),
    });
    assert(invalidPriceRes.status === 400, 'Reject offer with non-positive price');

    // 6. Buyer 1 Makes Valid Offer
    console.log('\n--- Step 6: Buyer Makes Valid Offer (800 kg @ ₹48/kg) ---');
    const makeOfferRes = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        cropId,
        offeredPrice: 48,
        quantity: 800,
        pickupDate: '2026-09-24',
        pickupTime: 'Morning 09:00 AM',
        message: 'We will send our 1.5T tempo for direct farm-gate loading.',
      }),
    });
    const makeOfferData = await makeOfferRes.json();
    assert(makeOfferRes.status === 201 && makeOfferData.offer._id, 'Offer 1 saved to MongoDB with status PENDING');
    const offer1Id = makeOfferData.offer._id;

    // 7. Second Buyer Makes Offer (to test auto-rejection when offer 1 accepted)
    console.log('\n--- Step 7: Competing Buyer Makes Offer (400 kg @ ₹46/kg) ---');
    const buyer2Email = `buyer2_flow_${Date.now()}@testprocure.com`;
    const buyer2RegRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Amit Shah',
        email: buyer2Email,
        password: 'Password@123',
        phone: '+91 98765 33333',
        role: 'BUYER',
        businessName: 'Shah Foods',
      }),
    });
    const buyer2RegData = await buyer2RegRes.json();
    const buyer2Token = buyer2RegData.token;

    const makeOffer2Res = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyer2Token}`,
      },
      body: JSON.stringify({
        cropId,
        offeredPrice: 46,
        quantity: 400,
        pickupDate: '2026-09-25',
      }),
    });
    const makeOffer2Data = await makeOffer2Res.json();
    const offer2Id = makeOffer2Data.offer._id;
    assert(makeOffer2Res.status === 201, 'Competing Buyer 2 offer created');

    // 8. Farmer Receives Notification
    console.log('\n--- Step 8: Farmer Notification Check ---');
    const farmerNotifRes = await fetch(`${API_URL}/notifications`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const farmerNotifData = await farmerNotifRes.json();
    assert(farmerNotifData.notifications.length >= 1, 'Farmer received notification in MongoDB');
    assert(
      farmerNotifData.notifications[0].title === 'New offer received for your crop.',
      'Notification title is "New offer received for your crop."'
    );
    assert(farmerNotifData.unreadCount >= 1, 'Unread notification count correctly computed');

    // 9. Farmer Opens Offers
    console.log('\n--- Step 9: Farmer Opens Offers ---');
    const farmerOffersRes = await fetch(`${API_URL}/offers/farmer`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const farmerOffersData = await farmerOffersRes.json();
    assert(farmerOffersData.offers.length >= 2, 'Farmer sees both received offers in MongoDB');
    const targetOffer = farmerOffersData.offers.find((o) => o._id === offer1Id);
    assert(targetOffer && targetOffer.status === 'PENDING', 'Target offer is in PENDING state');

    // 10. Farmer Accepts Offer 1
    console.log('\n--- Step 10: Farmer Accepts Offer 1 ---');
    const acceptRes = await fetch(`${API_URL}/offers/${offer1Id}/accept`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const acceptData = await acceptRes.json();
    assert(acceptRes.status === 200 && acceptData.success, 'Farmer accepted offer successfully');
    assert(acceptData.offer.status === 'ACCEPTED', 'Offer status changed to ACCEPTED');
    assert(acceptData.deal && acceptData.deal._id, 'Deal created in MongoDB');
    assert(acceptData.deal.totalValue === 800 * 48, 'Deal totalValue equals agreedPrice * quantity (800 * 48 = 38,400)');
    assert(acceptData.deal.status === 'CONFIRMED', 'Deal status is CONFIRMED');
    const dealId = acceptData.deal._id;

    // 11. Verify Crop Status is Now RESERVED
    console.log('\n--- Step 11: Crop Status Verification ---');
    const updatedCropRes = await fetch(`${API_URL}/crops/${cropId}`);
    const updatedCropData = await updatedCropRes.json();
    assert(updatedCropData.crop.status === 'RESERVED', 'Crop status updated to RESERVED in MongoDB');

    // 12. Verify Competing Offer 2 Was Auto-Rejected
    console.log('\n--- Step 12: Auto-Rejection of Competing Offers ---');
    const buyer2OffersRes = await fetch(`${API_URL}/offers/buyer`, {
      headers: { Authorization: `Bearer ${buyer2Token}` },
    });
    const buyer2OffersData = await buyer2OffersRes.json();
    const offer2 = buyer2OffersData.offers.find((o) => o._id === offer2Id);
    assert(offer2 && offer2.status === 'REJECTED', 'Competing offer automatically rejected');

    // 13. Buyer 1 Receives Deal Notification
    console.log('\n--- Step 13: Buyer 1 Notification Check ---');
    const buyerNotifRes = await fetch(`${API_URL}/notifications`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    const buyerNotifData = await buyerNotifRes.json();
    assert(
      buyerNotifData.notifications.some((n) => n.type === 'OFFER_ACCEPTED'),
      'Buyer 1 received OFFER_ACCEPTED notification'
    );

    // 14. Buyer Sees Deal & Farmer Sees Deal
    console.log('\n--- Step 14: Deal Visibility for Both Parties ---');
    const buyerDealsRes = await fetch(`${API_URL}/deals`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    const buyerDealsData = await buyerDealsRes.json();
    assert(buyerDealsData.deals.some((d) => d._id === dealId), 'Buyer sees confirmed deal in /api/deals');

    const farmerDealsRes = await fetch(`${API_URL}/deals`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const farmerDealsData = await farmerDealsRes.json();
    assert(farmerDealsData.deals.some((d) => d._id === dealId), 'Farmer sees confirmed deal in /api/deals');

    // 15. Attempt to Make Offer on RESERVED Crop (should fail)
    console.log('\n--- Step 15: Disallow Offers on RESERVED Crop ---');
    const offerOnReservedRes = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        cropId,
        offeredPrice: 52,
        quantity: 200,
        pickupDate: '2026-09-25',
      }),
    });
    assert(offerOnReservedRes.status === 400, 'Disallow new offers on RESERVED crop');

    // 16. Deal Status Progression: PICKUP_PENDING -> COMPLETED
    console.log('\n--- Step 16: Deal Lifecycle Progression ---');
    const pickupStatusRes = await fetch(`${API_URL}/deals/${dealId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({ status: 'PICKUP_PENDING' }),
    });
    assert(pickupStatusRes.status === 200, 'Deal advanced to PICKUP_PENDING');

    const completeStatusRes = await fetch(`${API_URL}/deals/${dealId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    assert(completeStatusRes.status === 200, 'Deal marked COMPLETED');

    // Check crop status became SOLD upon completion
    const soldCropRes = await fetch(`${API_URL}/crops/${cropId}`);
    const soldCropData = await soldCropRes.json();
    assert(soldCropData.crop.status === 'SOLD', 'Crop status updated to SOLD on deal completion');

    // 17. Notification Read / Unread Endpoint
    console.log('\n--- Step 17: Notification Read/Unread Testing ---');
    const firstNotifId = farmerNotifData.notifications[0]._id;
    const readSingleRes = await fetch(`${API_URL}/notifications/${firstNotifId}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    assert(readSingleRes.status === 200, 'Mark single notification as read');

    const readAllRes = await fetch(`${API_URL}/notifications/read-all`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    assert(readAllRes.status === 200, 'Mark all notifications as read');

    const checkZeroUnread = await fetch(`${API_URL}/notifications`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const checkZeroData = await checkZeroUnread.json();
    assert(checkZeroData.unreadCount === 0, 'Unread notification count successfully cleared to 0');

    // 18. Offer Rejection Flow on a Separate Crop
    console.log('\n--- Step 18: Offer Rejection Flow on Separate Crop ---');
    const crop2Res = await fetch(`${API_URL}/crops`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({
        cropName: 'Organic Yellow Corn',
        category: 'Grains & Cereals',
        quantity: 2000,
        unit: 'kg',
        expectedPrice: 22,
        harvestDate: '2026-09-30',
        location: 'Anand, Gujarat',
      }),
    });
    const crop2Data = await crop2Res.json();
    const crop2Id = crop2Data.crop._id;

    const offerToRejectRes = await fetch(`${API_URL}/offers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        cropId: crop2Id,
        offeredPrice: 12, // lowball offer
        quantity: 500,
        pickupDate: '2026-10-02',
      }),
    });
    const offerToRejectData = await offerToRejectRes.json();
    const rejectOfferId = offerToRejectData.offer._id;

    const rejectRes = await fetch(`${API_URL}/offers/${rejectOfferId}/reject`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    assert(rejectRes.status === 200, 'Farmer rejected lowball offer');

    const checkRejectedRes = await fetch(`${API_URL}/offers/buyer`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    const checkRejectedData = await checkRejectedRes.json();
    const rejectedOffer = checkRejectedData.offers.find((o) => o._id === rejectOfferId);
    assert(rejectedOffer && rejectedOffer.status === 'REJECTED', 'Buyer sees offer marked REJECTED');

    console.log('\n================================================================');
    console.log(`Results: ${passed} passed, ${failed} failed.`);
    if (failed === 0) {
      console.log('🎉 ALL 24 PHASE 3 OFFER, DEAL & NOTIFICATION TESTS PASSED!');
    }
    console.log('================================================================\n');
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runWorkflowTests();
