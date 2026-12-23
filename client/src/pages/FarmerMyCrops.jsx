import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const FarmerMyCrops = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [crops, setCrops] = useState([]);
  const [offersMap, setOffersMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteModalCrop, setDeleteModalCrop] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMyCrops = async () => {
    try {
      setLoading(true);
      const [cropsRes, offersRes] = await Promise.all([
        api.get('/crops/farmer/my'),
        api.get('/offers/farmer').catch(() => ({ data: { offers: [] } })),
      ]);

      if (cropsRes.data.success) {
        setCrops(cropsRes.data.crops || []);
      }

      // Map pending offers per crop
      if (offersRes.data.success && offersRes.data.offers) {
        const counts = {};
        offersRes.data.offers.forEach((o) => {
          if (o.status === 'PENDING') {
            const cId = o.cropId?._id || o.cropId;
            counts[cId] = (counts[cId] || 0) + 1;
          }
        });
        setOffersMap(counts);
      }
    } catch (err) {
      console.error('Error fetching crops:', err);
      setError(err.response?.data?.message || 'Failed to load your crops from the database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyCrops();
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deleteModalCrop) return;
    setIsDeleting(true);

    try {
      const res = await api.delete(`/crops/${deleteModalCrop._id}`);
      if (res.data.success) {
        setCrops((prev) => prev.filter((c) => c._id !== deleteModalCrop._id));
        setDeleteModalCrop(null);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete crop.');
    } finally {
      setIsDeleting(false);
    }
  };

  const getCropImg = (crop) => {
    if (crop.images && crop.images.length > 0) {
      const path = crop.images[0];
      return path.startsWith('http') ? path : `${API_SERVER}${path}`;
    }
    return null;
  };

  const calculateUrgency = (crop) => {
    const now = new Date();
    const hDate = new Date(crop.harvestDate);
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysDiff = Math.floor((now - hDate) / msPerDay);
    const isHighPerish = ['Vegetables', 'Fruits'].includes(crop.category);

    if (daysDiff >= 0) {
      if (!crop.storageAvailable) {
        return isHighPerish || daysDiff >= 2 ? 'CRITICAL' : 'HIGH';
      }
      return isHighPerish && daysDiff >= 5
        ? 'HIGH'
        : isHighPerish && daysDiff >= 2
        ? 'MEDIUM'
        : 'LOW';
    } else {
      const daysUntil = -daysDiff;
      if (daysUntil <= 2) return !crop.storageAvailable ? 'HIGH' : 'MEDIUM';
      if (daysUntil <= 5) return !crop.storageAvailable ? 'MEDIUM' : 'LOW';
      return 'LOW';
    }
  };

  const getUrgencyText = (level) => {
    switch (level) {
      case 'CRITICAL':
        return t('urgencyCritical');
      case 'HIGH':
        return t('urgencyHigh');
      case 'MEDIUM':
        return t('urgencyMedium');
      default:
        return t('urgencyLow');
    }
  };

  return (
    <div className="my-crops-page">
      <div className="container">
        {/* Header */}
        <div className="page-header-row">
          <div>
            <span className="role-indicator-tag">{t('roleFarmInventory')}</span>
            <h1 className="page-main-title">{t('navMyCrops')}</h1>
            <p className="page-subtitle">
              Manage and track all real crops saved in your persistent farm inventory
            </p>
          </div>
          <Link to="/farmer/crops/add" id="add-crop-btn" className="btn btn-primary">
            ➕ {t('navAddCrop')}
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Delete Confirmation Modal */}
        {deleteModalCrop && (
          <div className="modal-backdrop" onClick={() => !isDeleting && setDeleteModalCrop(null)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{t('actionDelete')}</h3>
                <button
                  className="close-btn"
                  onClick={() => !isDeleting && setDeleteModalCrop(null)}
                >
                  &times;
                </button>
              </div>
              <div className="modal-body">
                <p>
                  Are you sure you want to permanently delete <strong>{deleteModalCrop.cropName}</strong>?
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setDeleteModalCrop(null)}
                  disabled={isDeleting}
                >
                  {t('actionCancel')}
                </button>
                <button
                  type="button"
                  id="confirm-delete-btn"
                  className="btn btn-secondary"
                  onClick={handleDeleteConfirm}
                  disabled={isDeleting}
                  style={{ backgroundColor: '#dc2626' }}
                >
                  {isDeleting ? t('actionLoading') : t('actionDelete')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>{t('actionLoading')}</p>
          </div>
        ) : crops.length === 0 ? (
          /* Empty State */
          <div className="empty-state-box">
            <div className="empty-icon">🌾</div>
            <h3>No crops listed yet</h3>
            <p>You haven't listed any crops in your inventory yet. Add your first harvest now!</p>
            <Link to="/farmer/crops/add" className="btn btn-primary btn-lg">
              {t('navAddCrop')}
            </Link>
          </div>
        ) : (
          /* Crops Grid */
          <div className="crops-grid">
            {crops.map((crop) => {
              const imgUrl = getCropImg(crop);
              const urgency = calculateUrgency(crop);
              const pendingOffersCount = offersMap[crop._id] || 0;

              return (
                <div key={crop._id} className="crop-card">
                  <div className="crop-card-media">
                    {imgUrl ? (
                      <img src={imgUrl} alt={crop.cropName} className="crop-img" />
                    ) : (
                      <div className="crop-placeholder-box">
                        <span className="placeholder-icon">🌱</span>
                        <span>{crop.category}</span>
                      </div>
                    )}
                    <span className={`crop-status-badge status-${crop.status.toLowerCase()}`}>
                      {t(`status${crop.status.charAt(0) + crop.status.slice(1).toLowerCase()}`) || crop.status}
                    </span>
                  </div>

                  <div className="crop-card-body">
                    <div className="crop-top-indicators">
                      <div className="crop-category-tag">{crop.category}</div>
                      {/* Urgency Badge */}
                      <span className={`crop-urgency-tag urgency-badge-${urgency.toLowerCase()}`}>
                        ⏳ {t('cropUrgency')}: {getUrgencyText(urgency)}
                      </span>
                    </div>

                    <h3 className="crop-card-title">{crop.cropName}</h3>

                    {/* Pending Offers Badge */}
                    <div className="crop-card-offers-pill">
                      {pendingOffersCount > 0 ? (
                        <Link
                          to={`/farmer/offers?cropId=${crop._id}`}
                          className="offer-badge-pill active-badge"
                        >
                          📩 <strong>{pendingOffersCount}</strong> {t('offersPendingCount')} →
                        </Link>
                      ) : (
                        <span className="offer-badge-pill empty-badge">
                          📩 {t('noPendingOffers')}
                        </span>
                      )}
                    </div>

                    <div className="crop-meta-row">
                      <div className="crop-meta-item">
                        <span className="meta-lbl">{t('quantity')}</span>
                        <span className="meta-val">
                          {crop.quantity.toLocaleString()} {crop.unit}
                        </span>
                      </div>
                      <div className="crop-meta-item">
                        <span className="meta-lbl">{t('expectedPrice')}</span>
                        <span className="meta-val price-val">
                          ₹{crop.expectedPrice} / {crop.unit}
                        </span>
                      </div>
                    </div>

                    <div className="crop-details-list">
                      <div className="crop-detail-line">
                        <span className="detail-icon">🎖️</span>
                        <span>{crop.quality}</span>
                      </div>
                      <div className="crop-detail-line">
                        <span className="detail-icon">📅</span>
                        <span>
                          {t('harvestDate')}: {new Date(crop.harvestDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="crop-detail-line">
                        <span className="detail-icon">📍</span>
                        <span className="truncate-text">
                          {crop.locationName || 'Farm Gate'}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="crop-card-actions">
                      <Link
                        to={`/farmer/crops/${crop._id}`}
                        className="btn btn-outline btn-sm"
                      >
                        {t('actionView')}
                      </Link>
                      <Link
                        to={`/farmer/crops/edit/${crop._id}`}
                        className="btn btn-ghost btn-sm"
                      >
                        {t('actionEdit')}
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm btn-delete-action"
                        onClick={() => setDeleteModalCrop(crop)}
                      >
                        {t('actionDelete')}
                      </button>
                    </div>

                    {/* Phase 4 AI Recommendation Trigger */}
                    <button
                      type="button"
                      id={`find-buyer-${crop._id}`}
                      className="btn btn-primary btn-block btn-sm btn-find-buyer"
                      onClick={() => navigate(`/farmer/matching/${crop._id}`)}
                    >
                      {t('findBestBuyer')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FarmerMyCrops;
