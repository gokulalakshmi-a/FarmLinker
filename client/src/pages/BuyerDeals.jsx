import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const DEAL_STATUS_OPTIONS = ['CONFIRMED', 'PICKUP_PENDING', 'COMPLETED', 'CANCELLED'];

const BuyerDeals = () => {
  const { t } = useLanguage();
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchDeals = async () => {
    try {
      setLoading(true);
      const res = await api.get('/deals');
      if (res.data.success) {
        setDeals(res.data.deals || []);
      }
    } catch (err) {
      console.error('Error loading deals:', err);
      setError(err.response?.data?.message || 'Failed to retrieve procurement deals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeals();
  }, []);

  const handleStatusChange = async (dealId, newStatus) => {
    setUpdatingId(dealId);
    setError('');
    setSuccess('');

    try {
      const res = await api.put(`/deals/${dealId}/status`, { status: newStatus });
      if (res.data.success) {
        setSuccess(`Deal #${dealId.slice(-6)} updated to ${newStatus}.`);
        setDeals((prev) =>
          prev.map((d) => (d._id === dealId ? { ...d, status: newStatus } : d))
        );
        setTimeout(() => setSuccess(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update deal status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const getCropImg = (crop) => {
    if (crop?.images && crop.images.length > 0) {
      const path = crop.images[0];
      return path.startsWith('http') ? path : `${API_SERVER}${path}`;
    }
    return null;
  };

  return (
    <div className="deals-page">
      <div className="container">
        {/* Header */}
        <div className="page-header-row">
          <div>
            <span className="role-indicator-tag buyer-tag">🤝 {t('roleProcurementContracts')}</span>
            <h1 className="page-main-title">{t('procurementDealsTitle')}</h1>
            <p className="page-subtitle">
              Track farm-gate contracts, arrange transport pickups, and record verified order completions
            </p>
          </div>
          <div className="header-action-links">
            <Link to="/buyer/crops" className="btn btn-outline btn-sm">
              🌾 {t('navBrowseCrops')}
            </Link>
            <Link to="/buyer/offers" className="btn btn-outline btn-sm">
              📝 {t('submittedOffersTitle')}
            </Link>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading your active deals from MongoDB...</p>
          </div>
        ) : deals.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon">📜</div>
            <h3>No procurement deals yet</h3>
            <p>
              Once a farmer accepts your price and volume offer, your verified procurement contract will appear here.
            </p>
            <Link to="/buyer/crops" className="btn btn-primary">
              Browse Active Produce
            </Link>
          </div>
        ) : (
          <div className="deals-list">
            {deals.map((deal) => {
              const crop = deal.cropId || {};
              const farmer = deal.farmerId || {};
              const imgUrl = getCropImg(crop);

              return (
                <div key={deal._id} className="deal-card">
                  <div className="deal-card-header">
                    <div className="deal-id-box">
                      <span className="deal-id-tag">Deal #{deal._id.slice(-6).toUpperCase()}</span>
                      <span className="deal-date">
                        Established: {new Date(deal.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="deal-status-wrapper">
                      <span className={`deal-status-badge status-${deal.status.toLowerCase()}`}>
                        {deal.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="deal-card-body">
                    <div className="deal-grid-cols">
                      {/* Crop Details */}
                      <div className="deal-col">
                        <div className="deal-crop-thumb-wrapper">
                          {imgUrl ? (
                            <img src={imgUrl} alt={crop.cropName} className="deal-crop-thumb" />
                          ) : (
                            <div className="deal-crop-placeholder">🥦</div>
                          )}
                          <div>
                            <span className="deal-sub-label">Procured Crop</span>
                            <h3 className="deal-title">{crop.cropName || 'Farm Produce'}</h3>
                            <span className="deal-meta">{crop.category || 'Agricultural Crop'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Farmer Details */}
                      <div className="deal-col">
                        <span className="deal-sub-label">Farm Producer</span>
                        <h4 className="deal-partner-name">{farmer.name || 'Verified Farmer'}</h4>
                        {farmer.phone && <p className="deal-meta">📞 {farmer.phone}</p>}
                        {farmer.locationName && (
                          <p className="deal-meta">🏡 {farmer.locationName}</p>
                        )}
                      </div>

                      {/* Financials & Settlement */}
                      <div className="deal-col">
                        <span className="deal-sub-label">Settlement Terms</span>
                        <div className="deal-financial-row">
                          <span className="deal-stat-label">Agreed Rate:</span>
                          <span className="deal-stat-val">₹{deal.agreedPrice} / {crop.unit || 'kg'}</span>
                        </div>
                        <div className="deal-financial-row">
                          <span className="deal-stat-label">Volume:</span>
                          <span className="deal-stat-val">{deal.quantity.toLocaleString()} {crop.unit || 'kg'}</span>
                        </div>
                        <div className="deal-financial-row total-highlight">
                          <span className="deal-stat-label">Total Amount:</span>
                          <span className="deal-total-val">₹{deal.totalValue.toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Logistics & Pickup */}
                      <div className="deal-col">
                        <span className="deal-sub-label">Scheduled Pickup</span>
                        <div className="deal-financial-row">
                          <span className="deal-stat-label">Target Date:</span>
                          <span className="deal-stat-val">{new Date(deal.pickupDate).toLocaleDateString()}</span>
                        </div>
                        {deal.pickupTime && (
                          <div className="deal-financial-row">
                            <span className="deal-stat-label">Window:</span>
                            <span className="deal-stat-val">{deal.pickupTime}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status update controller */}
                  <div className="deal-card-actions">
                    <span className="deal-action-label">
                      {deal.status === 'COMPLETED' || deal.status === 'CANCELLED'
                        ? 'Deal Finalized:'
                        : 'Update Status:'}
                    </span>
                    <div className="deal-status-btns">
                      {deal.status === 'COMPLETED' || deal.status === 'CANCELLED' ? (
                        <span className={`deal-status-badge status-${deal.status.toLowerCase()}`}>
                          {deal.status.replace('_', ' ')} (Terminal)
                        </span>
                      ) : (
                        DEAL_STATUS_OPTIONS.filter((st) => {
                          if (deal.status === 'CONFIRMED') return st === 'PICKUP_PENDING' || st === 'CANCELLED';
                          if (deal.status === 'PICKUP_PENDING') return st === 'COMPLETED' || st === 'CANCELLED';
                          return false;
                        }).map((st) => (
                          <button
                            key={st}
                            type="button"
                            className={`btn btn-sm ${
                              st === 'CANCELLED' ? 'btn-outline' : 'btn-primary'
                            }`}
                            onClick={() => handleStatusChange(deal._id, st)}
                            disabled={updatingId === deal._id}
                          >
                            {st === 'CANCELLED' ? '✕ Cancel Deal' : `✓ Mark as ${st.replace('_', ' ')}`}
                          </button>
                        ))
                      )}
                    </div>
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

export default BuyerDeals;
