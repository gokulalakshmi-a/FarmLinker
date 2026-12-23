const API_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('--- Starting FarmLinker Phase 1 Integration Tests ---');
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
    // 1. Health check
    const healthRes = await fetch(`${API_URL}/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.status === 'ok', 'Health Check endpoint is active');

    // 2. Farmer Registration
    const farmerEmail = `farmer_${Date.now()}@testfarm.com`;
    const farmerRegRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Suresh Patel',
        email: farmerEmail,
        password: 'Password@123',
        phone: '+91 98765 00001',
        role: 'FARMER',
        location: 'Patan, Gujarat',
      }),
    });
    const farmerRegData = await farmerRegRes.json();
    assert(farmerRegRes.status === 201 && farmerRegData.token, 'Farmer registration returns 201 and JWT');
    assert(farmerRegData.user.role === 'FARMER', 'User registered with role FARMER');
    assert(farmerRegData.user.password === undefined, 'Password is NOT exposed in registration response');
    const farmerToken = farmerRegData.token;

    // 3. Buyer Registration
    const buyerEmail = `buyer_${Date.now()}@testprocure.com`;
    const buyerRegRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Kavita Reddy',
        email: buyerEmail,
        password: 'Password@123',
        phone: '+91 98765 00002',
        role: 'BUYER',
        businessName: 'Reddy Fresh Exports',
        businessType: 'Exporter',
        preferredCrops: 'Mango, Pomegranate, Onion',
        capacity: '120 MT / Month',
        pickupAvailability: true,
        location: 'Hyderabad, Telangana',
      }),
    });
    const buyerRegData = await buyerRegRes.json();
    assert(buyerRegRes.status === 201 && buyerRegData.token, 'Buyer registration returns 201 and JWT');
    assert(buyerRegData.user.role === 'BUYER', 'User registered with role BUYER');
    assert(buyerRegData.user.businessName === 'Reddy Fresh Exports', 'Buyer businessName stored correctly');
    assert(buyerRegData.user.password === undefined, 'Password is NOT exposed in buyer registration');
    const buyerToken = buyerRegData.token;

    // 4. Farmer Login
    const farmerLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: farmerEmail,
        password: 'Password@123',
      }),
    });
    const farmerLoginData = await farmerLoginRes.json();
    assert(farmerLoginRes.status === 200 && farmerLoginData.token, 'Farmer login successful with valid credentials');
    assert(farmerLoginData.user.password === undefined, 'Password is NOT exposed in login response');

    // 5. Buyer Login
    const buyerLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        password: 'Password@123',
      }),
    });
    const buyerLoginData = await buyerLoginRes.json();
    assert(buyerLoginRes.status === 200 && buyerLoginData.token, 'Buyer login successful with valid credentials');

    // 6. Bad Credentials Login Failure
    const badLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: farmerEmail,
        password: 'WrongPassword!',
      }),
    });
    assert(badLoginRes.status === 401, 'Bad credentials correctly rejected with 401');

    // 7. GET /api/auth/me (JWT Protection)
    const meRes = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const meData = await meRes.json();
    assert(meRes.status === 200 && meData.user.email === farmerEmail, 'GET /api/auth/me retrieves authenticated user');

    // 8. GET /api/auth/me without token -> 401
    const unauthRes = await fetch(`${API_URL}/auth/me`);
    assert(unauthRes.status === 401, 'Unauthenticated request correctly rejected with 401');

    // 9. Update Farmer Profile
    const updateFarmerRes = await fetch(`${API_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({
        name: 'Suresh Kumar Patel',
        phone: '+91 98765 00099',
        location: 'Mehsana, Gujarat',
        latitude: 23.588,
        longitude: 72.3693,
      }),
    });
    const updateFarmerData = await updateFarmerRes.json();
    assert(updateFarmerRes.status === 200, 'Farmer profile updated successfully');
    assert(updateFarmerData.user.phone === '+91 98765 00099', 'Updated phone persisted');
    assert(updateFarmerData.user.locationName === 'Mehsana, Gujarat', 'Updated location persisted');
    assert(updateFarmerData.user.latitude === 23.588, 'Updated latitude persisted');

    // 10. Update Buyer Profile
    const updateBuyerRes = await fetch(`${API_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        name: 'Kavita S. Reddy',
        phone: '+91 98765 00088',
        businessName: 'Reddy Global Foods & Exports',
        capacity: '300 MT / Month',
        preferredCrops: ['Mango', 'Banana', 'Chilli'],
        pickupAvailability: true,
      }),
    });
    const updateBuyerData = await updateBuyerRes.json();
    assert(updateBuyerRes.status === 200, 'Buyer profile updated successfully');
    assert(updateBuyerData.user.capacity === '300 MT / Month', 'Updated capacity persisted');
    assert(updateBuyerData.user.businessName === 'Reddy Global Foods & Exports', 'Updated business name persisted');

    // 11. GET /api/profile
    const getProfileRes = await fetch(`${API_URL}/profile`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    const getProfileData = await getProfileRes.json();
    assert(getProfileRes.status === 200 && getProfileData.user.role === 'BUYER', 'GET /api/profile returns buyer profile');

    console.log(`\n========================================`);
    console.log(`Summary: ${passed} passed, ${failed} failed.`);
    if (failed === 0) {
      console.log('🎉 ALL 17 PHASE 1 BACKEND & AUTH VERIFICATIONS PASSED!');
    }
    console.log(`========================================\n`);
  } catch (err) {
    console.error('Test execution exception:', err);
  }
}

runTests();
