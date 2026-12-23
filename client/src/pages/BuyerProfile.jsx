import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const BuyerProfile = () => {
  const { user, updateUser } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    businessName: '',
    businessType: 'Wholesaler',
    preferredCrops: '',
    capacity: '',
    pickupAvailability: false,
    location: '',
    latitude: '',
    longitude: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [geoLocating, setGeoLocating] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profile');
        if (res.data.success && res.data.user) {
          const u = res.data.user;
          setFormData({
            name: u.name || '',
            phone: u.phone || '',
            businessName: u.businessName || '',
            businessType: u.businessType || 'Wholesaler',
            preferredCrops: Array.isArray(u.preferredCrops) ? u.preferredCrops.join(', ') : '',
            capacity: u.capacity || '',
            pickupAvailability: Boolean(u.pickupAvailability),
            location: u.locationName || '',
            latitude: u.latitude !== null && u.latitude !== undefined ? u.latitude : '',
            longitude: u.longitude !== null && u.longitude !== undefined ? u.longitude : '',
          });
        }
      } catch (err) {
        if (user) {
          setFormData({
            name: user.name || '',
            phone: user.phone || '',
            businessName: user.businessName || '',
            businessType: user.businessType || 'Wholesaler',
            preferredCrops: Array.isArray(user.preferredCrops) ? user.preferredCrops.join(', ') : '',
            capacity: user.capacity || '',
            pickupAvailability: Boolean(user.pickupAvailability),
            location: user.locationName || '',
            latitude: user.latitude !== null && user.latitude !== undefined ? user.latitude : '',
            longitude: user.longitude !== null && user.longitude !== undefined ? user.longitude : '',
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setStatus({ type: 'error', message: 'Geolocation is not supported by your browser.' });
      return;
    }

    setGeoLocating(true);
    setStatus({ type: '', message: '' });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setGeoLocating(false);
        setStatus({
          type: 'success',
          message: 'GPS Coordinates fetched from device! Remember to save changes.',
        });
      },
      (error) => {
        setGeoLocating(false);
        setStatus({
          type: 'error',
          message: `Unable to retrieve location: ${error.message}. You can manually enter coordinates.`,
        });
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', message: '' });

    try {
      const res = await api.put('/profile', {
        name: formData.name,
        phone: formData.phone,
        businessName: formData.businessName,
        businessType: formData.businessType,
        preferredCrops: formData.preferredCrops,
        capacity: formData.capacity,
        pickupAvailability: formData.pickupAvailability,
        location: formData.location,
        locationName: formData.location,
        latitude: formData.latitude ? Number(formData.latitude) : null,
        longitude: formData.longitude ? Number(formData.longitude) : null,
      });

      if (res.data.success) {
        updateUser(res.data.user);
        setStatus({ type: 'success', message: 'Buyer profile updated successfully!' });
      }
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update profile. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading procurement profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar buyer-avatar">🏢</div>
            <div className="profile-title-area">
              <h2>Buyer Procurement Profile</h2>
              <p>Configure company credentials, preferred produce, and logistics capacity</p>
            </div>
            <span className="badge badge-primary">Role: BUYER</span>
          </div>

          {status.message && (
            <div className={`alert alert-${status.type === 'success' ? 'success' : 'error'}`}>
              {status.message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="profile-form">
            {/* Primary Contact Section */}
            <div className="form-section">
              <h3 className="form-section-title">Authorized Representative</h3>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="name">Representative Full Name *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    className="form-control"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Contact Phone Number *</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className="form-control"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Registered Email (Read Only)</label>
                  <input
                    id="email"
                    type="email"
                    className="form-control"
                    value={user?.email || ''}
                    disabled
                  />
                  <small className="field-hint">Email address cannot be changed.</small>
                </div>
              </div>
            </div>

            {/* Business Details Section */}
            <div className="form-section">
              <h3 className="form-section-title">Commercial & Procurement Specifications</h3>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="businessName">Business / Company Name *</label>
                  <input
                    id="businessName"
                    name="businessName"
                    type="text"
                    className="form-control"
                    value={formData.businessName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="businessType">Business Category *</label>
                  <select
                    id="businessType"
                    name="businessType"
                    className="form-control"
                    value={formData.businessType}
                    onChange={handleChange}
                  >
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Retailer">Retailer / Supermarket</option>
                    <option value="Food Processor">Food Processor</option>
                    <option value="Exporter">Exporter</option>
                    <option value="Institution">Institutional Buyer / Catering</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="capacity">Procurement Volume / Capacity</label>
                  <input
                    id="capacity"
                    name="capacity"
                    type="text"
                    className="form-control"
                    placeholder="e.g. 100 MT / Month"
                    value={formData.capacity}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="preferredCrops">Preferred Crops (Comma-separated)</label>
                  <input
                    id="preferredCrops"
                    name="preferredCrops"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Wheat, Basmati Rice, Onion, Tomato"
                    value={formData.preferredCrops}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group full-width-field checkbox-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="pickupAvailability"
                      checked={formData.pickupAvailability}
                      onChange={handleChange}
                    />
                    <span>
                      <strong>Pickup Availability:</strong> We have logistics available to pick up crops directly from farm gates.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Location Section */}
            <div className="form-section">
              <div className="section-title-with-btn">
                <h3 className="form-section-title">Operating Base & Coordinates</h3>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleGetLocation}
                  disabled={geoLocating}
                >
                  {geoLocating ? 'Detecting GPS...' : '📍 Auto-Detect GPS'}
                </button>
              </div>

              <div className="form-grid">
                <div className="form-group full-width-field">
                  <label htmlFor="location">Operating City / Central Mandi / State *</label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Sector 19, APMC Market, Vashi, Navi Mumbai"
                    value={formData.location}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="latitude">Warehouse / Office Latitude (°N)</label>
                  <input
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="any"
                    className="form-control"
                    placeholder="e.g. 19.0760"
                    value={formData.latitude}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="longitude">Warehouse / Office Longitude (°E)</label>
                  <input
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="any"
                    className="form-control"
                    placeholder="e.g. 73.0084"
                    value={formData.longitude}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="profile-actions">
              <button
                type="submit"
                id="save-buyer-profile-btn"
                className="btn btn-primary btn-lg"
                disabled={saving}
              >
                {saving ? 'Saving Changes...' : 'Save Buyer Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BuyerProfile;
