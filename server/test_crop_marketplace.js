const fs = require('fs');
const path = require('path');

const API_URL = 'http://localhost:5000/api';
const BASE_URL = 'http://localhost:5000';

async function runTests() {
  console.log('=== FarmLinker Crop Listing & Marketplace Integration Tests ===');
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
    // 1. Authenticate Farmer
    console.log('\n--- 1. Authenticate Test Farmer & Buyer ---');
    const farmerLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'farmer.demo@farmlinker.com',
        password: 'password123',
      }),
    });
    const farmerAuth = await farmerLoginRes.json();
    assert(farmerAuth.success && farmerAuth.token, 'Farmer logged in successfully');
    const farmerToken = farmerAuth.token;
    const farmerId = farmerAuth.user._id;

    // Authenticate Buyer
    const buyerLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'buyer.demo@farmlinker.com',
        password: 'password123',
      }),
    });
    const buyerAuth = await buyerLoginRes.json();
    assert(buyerAuth.success && buyerAuth.token, 'Buyer logged in successfully');
    const buyerToken = buyerAuth.token;

    // 2. Prepare a test image file
    const sampleImagePath = path.join(__dirname, 'test_sample_crop.jpg');
    // Minimal valid JPEG binary buffer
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
    fs.writeFileSync(sampleImagePath, minimalJpg);

    // 3. Test 1 & 2 & 3: Farmer Adds Crop with Real Image Upload
    console.log('\n--- 2. Farmer Adds Crop (Multipart Form & Multer) ---');
    const formData = new FormData();
    formData.append('cropName', 'Organic Alphonso Mango');
    formData.append('category', 'Fruits');
    formData.append('quantity', '2500');
    formData.append('unit', 'kg');
    formData.append('expectedPrice', '120');
    formData.append('quality', 'Grade A (Premium)');
    formData.append('harvestDate', '2026-09-20');
    formData.append('harvestTime', 'Morning 07:00 AM');
    formData.append('storageAvailable', 'true');
    formData.append('description', 'Naturally ripened, export quality Ratnagiri Alphonso mangoes.');
    formData.append('location', 'Ratnagiri, Maharashtra');
    formData.append('latitude', '16.9902');
    formData.append('longitude', '73.3120');

    const imageBlob = new Blob([minimalJpg], { type: 'image/jpeg' });
    formData.append('image', imageBlob, 'test_crop.jpg');

    const addCropRes = await fetch(`${API_URL}/crops`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${farmerToken}`,
      },
      body: formData,
    });
    const addCropData = await addCropRes.json();
    assert(addCropRes.status === 201 && addCropData.success, 'Crop created in MongoDB with 201 Created');
    assert(addCropData.crop._id, 'Crop has MongoDB _id');
    assert(addCropData.crop.images.length > 0, 'Image path was saved in MongoDB');
    assert(addCropData.crop.images[0].startsWith('/uploads/crops/'), 'Image stored in /uploads/crops/');

    const createdCropId = addCropData.crop._id;
    const uploadedImagePath = addCropData.crop.images[0];

    // 4. Verify Static Image Serving
    console.log('\n--- 3. Verify Uploaded Image Static Serving ---');
    const imageServeRes = await fetch(`${BASE_URL}${uploadedImagePath}`);
    assert(imageServeRes.status === 200, `Uploaded image serves statically via HTTP 200 from ${uploadedImagePath}`);

    // 5. Test 4: Image and Crop Appear in Farmer My Crops
    console.log('\n--- 4. Verify Farmer My Crops API ---');
    const myCropsRes = await fetch(`${API_URL}/crops/farmer/my`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const myCropsData = await myCropsRes.json();
    assert(myCropsRes.status === 200 && myCropsData.success, 'GET /api/crops/farmer/my returned 200');
    const foundMyCrop = myCropsData.crops.find((c) => c._id === createdCropId);
    assert(foundMyCrop !== undefined, 'Newly added crop appears in Farmer My Crops list');
    assert(foundMyCrop.images[0] === uploadedImagePath, 'Actual uploaded image path matches');

    // 6. Test 5: Farmer Edits Crop
    console.log('\n--- 5. Farmer Edits Crop Listing ---');
    const editFormData = new FormData();
    editFormData.append('cropName', 'Premium Organic Alphonso Mango');
    editFormData.append('expectedPrice', '135');
    editFormData.append('quantity', '2200');
    editFormData.append('status', 'ACTIVE');

    const editCropRes = await fetch(`${API_URL}/crops/${createdCropId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${farmerToken}` },
      body: editFormData,
    });
    const editCropData = await editCropRes.json();
    assert(editCropRes.status === 200 && editCropData.success, 'PUT /api/crops/:id updated successfully');
    assert(editCropData.crop.cropName === 'Premium Organic Alphonso Mango', 'Updated crop name persisted');
    assert(editCropData.crop.expectedPrice === 135, 'Updated price (135) persisted in MongoDB');

    // 7. Test 7 & 8: Buyer Logs in & Sees Farmer\'s Real Crop in Marketplace
    console.log('\n--- 6. Buyer Marketplace Discovery ---');
    const marketplaceRes = await fetch(`${API_URL}/crops`);
    const marketplaceData = await marketplaceRes.json();
    assert(marketplaceRes.status === 200 && marketplaceData.success, 'GET /api/crops returns 200 OK');
    const marketCrop = marketplaceData.crops.find((c) => c._id === createdCropId);
    assert(marketCrop !== undefined, 'Buyer can see farmer\'s real MongoDB crop in marketplace');
    assert(marketCrop.farmerId.name === 'Ramesh Kumar', 'Farmer information populated in crop listing');

    // 8. Test 9: Buyer Search & Filter Queries
    console.log('\n--- 7. Search & Filter Testing ---');
    // Search by keyword
    const searchRes = await fetch(`${API_URL}/crops?search=Mango`);
    const searchData = await searchRes.json();
    assert(searchData.crops.length >= 1 && searchData.crops.some((c) => c._id === createdCropId), 'Search by keyword "Mango" finds the crop');

    // Filter by category
    const catRes = await fetch(`${API_URL}/crops?category=Fruits`);
    const catData = await catRes.json();
    assert(catData.crops.some((c) => c._id === createdCropId), 'Filter by category "Fruits" matches');

    // Filter by price
    const priceRes = await fetch(`${API_URL}/crops?minPrice=100&maxPrice=150`);
    const priceData = await priceRes.json();
    assert(priceData.crops.some((c) => c._id === createdCropId), 'Filter by price range (100 - 150) matches');

    // Negative filter (should not match)
    const noMatchRes = await fetch(`${API_URL}/crops?category=Vegetables&search=Mango`);
    const noMatchData = await noMatchRes.json();
    assert(noMatchData.crops.length === 0, 'Incompatible category filter correctly excludes crop');

    // 9. Test 10 & 11: Buyer Opens Crop Details
    console.log('\n--- 8. Buyer Crop Details ---');
    const detailsRes = await fetch(`${API_URL}/crops/${createdCropId}`);
    const detailsData = await detailsRes.json();
    assert(detailsRes.status === 200 && detailsData.success, 'GET /api/crops/:id returns 200');
    assert(detailsData.crop.cropName === 'Premium Organic Alphonso Mango', 'Crop name matches');
    assert(detailsData.crop.images[0] === uploadedImagePath, 'Actual image is returned in crop details');
    assert(detailsData.crop.farmerId.name !== undefined, 'Farmer name present in details');
    assert(detailsData.crop.latitude === 16.9902 && detailsData.crop.longitude === 73.3120, 'Coordinates present for distance calculation');

    // 10. Role Protection / Authorization Check: Buyer cannot edit crop
    console.log('\n--- 9. Security & Authorization Checks ---');
    const unauthorizedEditRes = await fetch(`${API_URL}/crops/${createdCropId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: editFormData,
    });
    assert(unauthorizedEditRes.status === 403, 'Buyer is strictly forbidden (403) from editing a crop');

    // 11. Test 6: Farmer Deletes Crop
    console.log('\n--- 10. Farmer Deletes Crop ---');
    const deleteRes = await fetch(`${API_URL}/crops/${createdCropId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    const deleteData = await deleteRes.json();
    assert(deleteRes.status === 200 && deleteData.success, 'DELETE /api/crops/:id succeeded with 200');

    // Verify it is gone from MongoDB
    const verifyDeletedRes = await fetch(`${API_URL}/crops/${createdCropId}`);
    assert(verifyDeletedRes.status === 404, 'Deleted crop returns 404 Not Found');

    // Clean up sample image
    if (fs.existsSync(sampleImagePath)) {
      fs.unlinkSync(sampleImagePath);
    }

    console.log('\n=================================================');
    console.log(`Results: ${passed} passed, ${failed} failed.`);
    if (failed === 0) {
      console.log('🎉 ALL 20 CROP LISTING & MARKETPLACE TESTS PASSED!');
    }
    console.log('=================================================\n');
  } catch (err) {
    console.error('Test execution error:', err);
  }
}

runTests();
