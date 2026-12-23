import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORIES = [
  'Grains & Cereals',
  'Vegetables',
  'Fruits',
  'Pulses & Legumes',
  'Oilseeds',
  'Spices',
  'Sugarcane & Fiber',
  'Other Commercial Crops',
];

const QUALITIES = ['Grade A (Premium)', 'Grade B (Standard)', 'Organic Certified', 'Fair Average Quality (FAQ)'];
const UNITS = ['kg', 'Quintal (100 kg)', 'Ton (1000 kg)', 'Box', 'Crate'];

const FarmerAddCrop = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    cropName: '',
    category: 'Grains & Cereals',
    quantity: '',
    unit: 'kg',
    expectedPrice: '',
    quality: 'Grade A (Premium)',
    harvestDate: new Date().toISOString().split('T')[0],
    harvestTime: 'Morning',
    storageAvailable: false,
    description: '',
    location: '',
    latitude: '',
    longitude: '',
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [geoLocating, setGeoLocating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Prefill location from farmer profile if available
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        location: prev.location || user.locationName || '',
        latitude: prev.latitude || (user.latitude !== null && user.latitude !== undefined ? user.latitude : ''),
        longitude: prev.longitude || (user.longitude !== null && user.longitude !== undefined ? user.longitude : ''),
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size: 5 MB limit
    if (file.size > 5 * 1024 * 1024) {
      setError('Selected image exceeds the 5 MB limit. Please select a smaller photo.');
      setImageFile(null);
      setImagePreview(null);
      return;
    }

    // Validate type: JPG, JPEG, PNG, WEBP
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setError('Invalid image format. Only JPG, JPEG, PNG, and WEBP are supported.');
      setImageFile(null);
      setImagePreview(null);
      return;
    }

    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLocating(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setGeoLocating(false);
        setSuccess('Coordinates updated from your device GPS!');
        setTimeout(() => setSuccess(''), 4000);
      },
      (err) => {
        setGeoLocating(false);
        setError(
          `Could not obtain GPS coordinates (${err.message}). You may enter your location and coordinates manually.`
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.cropName.trim()) {
      setError('Please enter a valid crop name.');
      return;
    }
    if (!formData.quantity || Number(formData.quantity) <= 0) {
      setError('Please specify a positive quantity.');
      return;
    }
    if (formData.expectedPrice === '' || Number(formData.expectedPrice) < 0) {
      setError('Please specify an expected price.');
      return;
    }
    if (!formData.harvestDate) {
      setError('Please select a harvest date.');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = new FormData();
      data.append('cropName', formData.cropName);
      data.append('category', formData.category);
      data.append('quantity', formData.quantity);
      data.append('unit', formData.unit);
      data.append('expectedPrice', formData.expectedPrice);
      data.append('quality', formData.quality);
      data.append('harvestDate', formData.harvestDate);
      data.append('harvestTime', formData.harvestTime);
      data.append('storageAvailable', formData.storageAvailable);
      data.append('description', formData.description);
      data.append('location', formData.location);
      data.append('locationName', formData.location);
      if (formData.latitude) data.append('latitude', formData.latitude);
      if (formData.longitude) data.append('longitude', formData.longitude);

      if (imageFile) {
        data.append('image', imageFile);
      }

      const res = await api.post('/crops', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        setSuccess('Crop listed successfully! Redirecting to your crop inventory...');
        setTimeout(() => {
          navigate('/farmer/crops');
        }, 1200);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Failed to list crop. Please verify your inputs.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="add-crop-page">
      <div className="container">
        <div className="form-page-card">
          <div className="form-page-header">
            <span className="role-indicator-tag">🚜 Harvest Listing</span>
            <h1>Add New Crop Listing</h1>
            <p>Publish your harvest details directly to commercial buyers on the FarmLinker marketplace</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} className="crop-form">
            {/* Basic Information */}
            <div className="form-section">
              <h3 className="form-section-title">1. Crop Classification & Pricing</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="cropName">Crop Name *</label>
                  <input
                    id="cropName"
                    name="cropName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Sharbati Wheat, Hybrid Tomato, Alphonso Mango"
                    value={formData.cropName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="category">Category *</label>
                  <select
                    id="category"
                    name="category"
                    className="form-control"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="quantity">Available Quantity *</label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    step="any"
                    className="form-control"
                    placeholder="e.g. 5000"
                    value={formData.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="unit">Unit of Measurement *</label>
                  <select
                    id="unit"
                    name="unit"
                    className="form-control"
                    value={formData.unit}
                    onChange={handleChange}
                    required
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="expectedPrice">Expected Price per {formData.unit} (₹) *</label>
                  <input
                    id="expectedPrice"
                    name="expectedPrice"
                    type="number"
                    min="0"
                    step="any"
                    className="form-control"
                    placeholder="e.g. 35"
                    value={formData.expectedPrice}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="quality">Quality Grade / Standard *</label>
                  <select
                    id="quality"
                    name="quality"
                    className="form-control"
                    value={formData.quality}
                    onChange={handleChange}
                  >
                    {QUALITIES.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Harvest & Storage */}
            <div className="form-section">
              <h3 className="form-section-title">2. Harvest Timing & Storage Readiness</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="harvestDate">Harvest Date *</label>
                  <input
                    id="harvestDate"
                    name="harvestDate"
                    type="date"
                    className="form-control"
                    value={formData.harvestDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="harvestTime">Harvest Time / Window</label>
                  <input
                    id="harvestTime"
                    name="harvestTime"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Early Morning, 08:00 AM, Immediate"
                    value={formData.harvestTime}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group full-width-field checkbox-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="storageAvailable"
                      checked={formData.storageAvailable}
                      onChange={handleChange}
                    />
                    <span>
                      <strong>On-Farm Cold/Dry Storage Available:</strong> Produce can be temporarily stored safely before buyer pickup.
                    </span>
                  </label>
                </div>

                <div className="form-group full-width-field">
                  <label htmlFor="description">Harvest Notes / Crop Description</label>
                  <textarea
                    id="description"
                    name="description"
                    rows="3"
                    className="form-control"
                    placeholder="Provide details on soil, pesticide-free practices, moisture levels, packaging, or inspection terms..."
                    value={formData.description}
                    onChange={handleChange}
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Real Crop Image Upload */}
            <div className="form-section">
              <h3 className="form-section-title">3. Crop Photo (Real Upload)</h3>
              <div className="image-upload-wrapper">
                <div className="upload-input-box">
                  <input
                    id="crop-image-input"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handleImageChange}
                    className="file-input-hidden"
                  />
                  <label htmlFor="crop-image-input" className="file-dropzone">
                    <div className="dropzone-icon">📷</div>
                    <div className="dropzone-text">
                      <strong>Click to upload crop photograph</strong>
                      <span>JPG, JPEG, PNG, or WEBP (Max 5 MB)</span>
                    </div>
                  </label>
                </div>

                {imagePreview && (
                  <div className="image-preview-box">
                    <img src={imagePreview} alt="Crop Preview" className="preview-img" />
                    <button
                      type="button"
                      className="btn-remove-img"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                    >
                      Remove Photo
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Location & GPS */}
            <div className="form-section">
              <div className="section-title-with-btn">
                <h3 className="form-section-title">4. Farm Gate Location & Coordinates</h3>
                <button
                  type="button"
                  id="use-my-location-btn"
                  className="btn btn-outline btn-sm"
                  onClick={handleUseMyLocation}
                  disabled={geoLocating}
                >
                  {geoLocating ? 'Acquiring GPS...' : '📍 Use My Location'}
                </button>
              </div>

              <div className="form-grid">
                <div className="form-group full-width-field">
                  <label htmlFor="location">Farm / Village Location Name *</label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Village Pimplad, Taluk Dindori, Nashik, Maharashtra"
                    value={formData.location}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="latitude">Latitude (°N)</label>
                  <input
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="any"
                    className="form-control"
                    placeholder="e.g. 19.9975"
                    value={formData.latitude}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="longitude">Longitude (°E)</label>
                  <input
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="any"
                    className="form-control"
                    placeholder="e.g. 73.7898"
                    value={formData.longitude}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <small className="field-hint">
                Buyers calculate real pickup logistics distances using these exact coordinates.
              </small>
            </div>

            <div className="form-actions-bar">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate('/farmer/crops')}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                id="submit-crop-btn"
                className="btn btn-primary btn-lg"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Publishing Listing...' : 'Publish Crop to Marketplace'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FarmerAddCrop;
