import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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
const STATUSES = ['ACTIVE', 'RESERVED', 'SOLD', 'EXPIRED'];

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const FarmerEditCrop = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    cropName: '',
    category: 'Grains & Cereals',
    quantity: '',
    unit: 'kg',
    expectedPrice: '',
    quality: 'Grade A (Premium)',
    harvestDate: '',
    harvestTime: '',
    storageAvailable: false,
    description: '',
    location: '',
    latitude: '',
    longitude: '',
    status: 'ACTIVE',
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newImageFile, setNewImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [geoLocating, setGeoLocating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchCrop = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/crops/${id}`);
        if (res.data.success && res.data.crop) {
          const c = res.data.crop;
          setFormData({
            cropName: c.cropName || '',
            category: c.category || 'Grains & Cereals',
            quantity: c.quantity || '',
            unit: c.unit || 'kg',
            expectedPrice: c.expectedPrice || '',
            quality: c.quality || 'Grade A (Premium)',
            harvestDate: c.harvestDate ? c.harvestDate.split('T')[0] : '',
            harvestTime: c.harvestTime || '',
            storageAvailable: Boolean(c.storageAvailable),
            description: c.description || '',
            location: c.locationName || '',
            latitude: c.latitude !== null && c.latitude !== undefined ? c.latitude : '',
            longitude: c.longitude !== null && c.longitude !== undefined ? c.longitude : '',
            status: c.status || 'ACTIVE',
          });
          setExistingImages(c.images || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load crop for editing.');
      } finally {
        setLoading(false);
      }
    };

    fetchCrop();
  }, [id]);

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

    if (file.size > 5 * 1024 * 1024) {
      setError('Image exceeds 5 MB limit.');
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setError('Invalid image format. Only JPG, JPEG, PNG, and WEBP are allowed.');
      return;
    }

    setError('');
    setNewImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported.');
      return;
    }
    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setGeoLocating(false);
        setSuccess('Coordinates updated from device GPS!');
        setTimeout(() => setSuccess(''), 3000);
      },
      (err) => {
        setGeoLocating(false);
        setError(`Failed to retrieve coordinates: ${err.message}`);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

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
      data.append('status', formData.status);
      if (formData.latitude !== '') data.append('latitude', formData.latitude);
      if (formData.longitude !== '') data.append('longitude', formData.longitude);

      if (newImageFile) {
        data.append('image', newImageFile);
      }

      const res = await api.put(`/crops/${id}`, data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        setSuccess('Crop listing updated successfully! Redirecting...');
        setTimeout(() => {
          navigate('/farmer/crops');
        }, 1200);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update crop.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading crop listing for edit...</p>
      </div>
    );
  }

  return (
    <div className="add-crop-page">
      <div className="container">
        <div className="form-page-card">
          <div className="form-page-header">
            <Link to={`/farmer/crops/${id}`} className="back-link">
              ← Cancel & View Details
            </Link>
            <h1>Edit Crop Listing</h1>
            <p>Update pricing, harvest date, availability, or status</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} className="crop-form">
            <div className="form-section">
              <h3 className="form-section-title">Status & Classification</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="status">Listing Status *</label>
                  <select
                    id="status"
                    name="status"
                    className="form-control"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="cropName">Crop Name *</label>
                  <input
                    id="cropName"
                    name="cropName"
                    type="text"
                    className="form-control"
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
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="quantity">Quantity *</label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    className="form-control"
                    value={formData.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="unit">Unit *</label>
                  <select
                    id="unit"
                    name="unit"
                    className="form-control"
                    value={formData.unit}
                    onChange={handleChange}
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="expectedPrice">Price per {formData.unit} (₹) *</label>
                  <input
                    id="expectedPrice"
                    name="expectedPrice"
                    type="number"
                    min="0"
                    className="form-control"
                    value={formData.expectedPrice}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="quality">Quality Standard *</label>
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

            <div className="form-section">
              <h3 className="form-section-title">Timing & Storage</h3>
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
                  <label htmlFor="harvestTime">Harvest Time</label>
                  <input
                    id="harvestTime"
                    name="harvestTime"
                    type="text"
                    className="form-control"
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
                      <strong>On-Farm Cold/Dry Storage Available</strong>
                    </span>
                  </label>
                </div>

                <div className="form-group full-width-field">
                  <label htmlFor="description">Crop Description</label>
                  <textarea
                    id="description"
                    name="description"
                    rows="3"
                    className="form-control"
                    value={formData.description}
                    onChange={handleChange}
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Photo update */}
            <div className="form-section">
              <h3 className="form-section-title">Update Crop Photo</h3>
              <div className="image-upload-wrapper">
                <div className="upload-input-box">
                  <input
                    id="crop-image-edit"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handleImageChange}
                    className="file-input-hidden"
                  />
                  <label htmlFor="crop-image-edit" className="file-dropzone">
                    <div className="dropzone-icon">📷</div>
                    <div className="dropzone-text">
                      <strong>Upload new photo to update</strong>
                      <span>Leave empty to keep existing photo</span>
                    </div>
                  </label>
                </div>

                {(imagePreview || existingImages.length > 0) && (
                  <div className="image-preview-box">
                    <img
                      src={
                        imagePreview
                          ? imagePreview
                          : existingImages[0].startsWith('http')
                          ? existingImages[0]
                          : `${API_SERVER}${existingImages[0]}`
                      }
                      alt="Crop"
                      className="preview-img"
                    />
                    {imagePreview && (
                      <span className="field-hint">Showing newly selected replacement photo</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Location */}
            <div className="form-section">
              <div className="section-title-with-btn">
                <h3 className="form-section-title">Location & Coordinates</h3>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleUseMyLocation}
                  disabled={geoLocating}
                >
                  {geoLocating ? 'Detecting...' : '📍 Use My Location'}
                </button>
              </div>

              <div className="form-grid">
                <div className="form-group full-width-field">
                  <label htmlFor="location">Location Name *</label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    className="form-control"
                    value={formData.location}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="latitude">Latitude</label>
                  <input
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="any"
                    className="form-control"
                    value={formData.latitude}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="longitude">Longitude</label>
                  <input
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="any"
                    className="form-control"
                    value={formData.longitude}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="form-actions-bar">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate('/farmer/crops')}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                id="update-crop-submit-btn"
                className="btn btn-primary btn-lg"
                disabled={saving}
              >
                {saving ? 'Saving Changes...' : 'Update Crop Listing'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FarmerEditCrop;
