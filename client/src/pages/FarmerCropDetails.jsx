import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const FarmerCropDetails = () => {
  const { id } = useParams();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    const fetchCrop = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/crops/${id}`);
        if (res.data.success) {
          setCrop(res.data.crop);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load crop details.');
      } finally {
        setLoading(false);
      }
    };

    fetchCrop();
  }, [id]);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/crops/${id}`);
      if (res.data.success) {
        navigate('/farmer/crops');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete crop.');
      setIsDeleting(false);
    }
  };

  const getCropImg = (crop) => {
    if (crop?.images && crop.images.length > 0) {
      const path = crop.images[0];
      return path.startsWith('http') ? path : `${API_SERVER}${path}`;
    }
    return null;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading crop specifications from database...</p>
      </div>
    );
  }

  if (error || !crop) {
    return (
      <div className="container" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div className="alert alert-error">{error || 'Crop not found.'}</div>
        <Link to="/farmer/crops" className="btn btn-primary">
          ← Back to My Crops
        </Link>
      </div>
    );
  }

  const imgUrl = getCropImg(crop);

  return (
    <div className="crop-details-page">
      <div className="container">
        <div className="back-nav-bar">
          <Link to="/farmer/crops" className="back-link">
            ← Back to Inventory
          </Link>
          <div className="details-header-actions">
            <Link
              to={`/farmer/offers?cropId=${crop._id}`}
              id="view-crop-offers-btn"
              className="btn btn-primary btn-sm"
            >
              📩 Received Offers
            </Link>
            <Link to={`/farmer/crops/edit/${crop._id}`} className="btn btn-outline btn-sm">
              ✏️ Edit Listing
            </Link>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="btn btn-ghost btn-sm"
              style={{ color: '#dc2626' }}
            >
              🗑️ Delete
            </button>
          </div>
        </div>

        {showDeleteModal && (
          <div className="modal-backdrop" onClick={() => !isDeleting && setShowDeleteModal(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Delete Listing</h3>
                <button
                  className="close-btn"
                  onClick={() => !isDeleting && setShowDeleteModal(false)}
                >
                  &times;
                </button>
              </div>
              <div className="modal-body">
                <p>Are you sure you want to delete <strong>{crop.cropName}</strong>?</p>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-ghost"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  style={{ backgroundColor: '#dc2626' }}
                >
                  {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="crop-detail-card">
          <div className="detail-grid">
            {/* Image Column */}
            <div className="detail-media-column">
              {imgUrl ? (
                <img src={imgUrl} alt={crop.cropName} className="detail-main-img" />
              ) : (
                <div className="detail-img-placeholder">
                  <span className="placeholder-icon-lg">🌾</span>
                  <p>No image uploaded for this crop</p>
                </div>
              )}
              <div className="detail-status-pill">
                Status: <span className={`status-${crop.status.toLowerCase()}`}>{crop.status}</span>
              </div>
            </div>

            {/* Info Column */}
            <div className="detail-info-column">
              <div className="detail-category-badge">{crop.category}</div>
              <h1 className="detail-title">{crop.cropName}</h1>

              <div className="detail-price-box">
                <span className="price-big">₹{crop.expectedPrice}</span>
                <span className="price-unit">per {crop.unit}</span>
              </div>

              <div className="specs-table">
                <div className="spec-row">
                  <span className="spec-name">Available Quantity:</span>
                  <span className="spec-val">
                    {crop.quantity.toLocaleString()} {crop.unit}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Quality Grade:</span>
                  <span className="spec-val">{crop.quality}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Harvest Date:</span>
                  <span className="spec-val">
                    {new Date(crop.harvestDate).toLocaleDateString()}
                  </span>
                </div>
                {crop.harvestTime && (
                  <div className="spec-row">
                    <span className="spec-name">Harvest Time Window:</span>
                    <span className="spec-val">{crop.harvestTime}</span>
                  </div>
                )}
                <div className="spec-row">
                  <span className="spec-name">Storage Availability:</span>
                  <span className="spec-val">
                    {crop.storageAvailable ? '✅ Yes, On-Farm Storage Ready' : '❌ No Storage (Immediate Pickup Required)'}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Farm Gate Location:</span>
                  <span className="spec-val">{crop.locationName || 'Not specified'}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">GPS Coordinates:</span>
                  <span className="spec-val">
                    {crop.latitude && crop.longitude
                      ? `${crop.latitude.toFixed(4)}°N, ${crop.longitude.toFixed(4)}°E`
                      : 'Coordinates not calibrated'}
                  </span>
                </div>
              </div>

              {crop.description && (
                <div className="detail-desc-box">
                  <h4>Harvest Description & Notes</h4>
                  <p>{crop.description}</p>
                </div>
              )}

              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link
                  to={`/farmer/matching/${crop._id}`}
                  className="btn btn-primary btn-block"
                  style={{ textAlign: 'center', justifyContent: 'center' }}
                >
                  {t('findBestBuyer')}
                </Link>
                <Link
                  to={`/farmer/offers?cropId=${crop._id}`}
                  className="btn btn-outline btn-block"
                  style={{ textAlign: 'center', justifyContent: 'center' }}
                >
                  📩 {t('reviewOffers')} ({crop.cropName})
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerCropDetails;
