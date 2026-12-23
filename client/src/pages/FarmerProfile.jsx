import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const FarmerProfile = () => {
  const { user, updateUser } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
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
            location: u.locationName || '',
            latitude: u.latitude !== null && u.latitude !== undefined ? u.latitude : '',
            longitude: u.longitude !== null && u.longitude !== undefined ? u.longitude : '',
          });
        }
      } catch (err) {
        // Fallback to auth context
        if (user) {
          setFormData({
            name: user.name || '',
            phone: user.phone || '',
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
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
        location: formData.location,
        locationName: formData.location,
        latitude: formData.latitude ? Number(formData.latitude) : null,
        longitude: formData.longitude ? Number(formData.longitude) : null,
      });

      if (res.data.success) {
        updateUser(res.data.user);
        setStatus({ type: 'success', message: 'Farmer profile updated successfully!' });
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
        <p>Loading your farm profile...</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar">🌾</div>
            <div className="profile-title-area">
              <h2>Farmer Profile Settings</h2>
              <p>Keep your farm contact and geo-location updated for buyers</p>
            </div>
            <span className="badge badge-success">Role: FARMER</span>
          </div>

          {status.message && (
            <div className={`alert alert-${status.type === 'success' ? 'success' : 'error'}`}>
              {status.message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="profile-form">
            <div className="form-section">
              <h3 className="form-section-title">Personal & Contact Information</h3>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="name">Farmer / Owner Full Name *</label>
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

            <div className="form-section">
              <div className="section-title-with-btn">
                <h3 className="form-section-title">Farm Location & Geodata</h3>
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
                  <label htmlFor="location">Farm Location Name (Village / District / State) *</label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dindori Taluk, Nashik District, Maharashtra"
                    value={formData.location}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="latitude">Farm Latitude (°N)</label>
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
                  <label htmlFor="longitude">Farm Longitude (°E)</label>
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
                Adding precise coordinates allows buyers and transporters to calculate direct pickup distances accurately in Phase 2.
              </small>
            </div>

            <div className="profile-actions">
              <button
                type="submit"
                id="save-farmer-profile-btn"
                className="btn btn-primary btn-lg"
                disabled={saving}
              >
                {saving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FarmerProfile;
