import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const BuyerOffers = () => {
  const { t } = useLanguage();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBuyerOffers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/offers/buyer');
      if (res.data.success) {
        setOffers(res.data.offers || []);
      }
    } catch (err) {
      console.error('Error fetching buyer offers:', err);
      setError(err.response?.data?.message || 'Failed to retrieve your offers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuyerOffers();
  }, []);

  const getCropImg = (crop) => {
    if (crop?.images && crop.images.length > 0) {
      const path = crop.images[0];
      return path.startsWith('http') ? path : `${API_SERVER}${path}`;
    }
    return null;
  };

  return (
    <div className="offers-page">
      <div className="container">
        {/* Page Header */}
        <div className="page-header-row">
          <div>
            <span className="role-indicator-tag buyer-tag">📝 {t('roleSourcingProposals')}</span>
            <h1 className="page-main-title">{t('submittedOffersTitle')}</h1>
            <p className="page-subtitle">
              Monitor real-time approval status for your bids submitted to agricultural producers
            </p>
          </div>
          <div className="header-action-links">
            <Link to="/buyer/crops" className="btn btn-outline btn-sm">
              🌾 {t('navBrowseCrops')}
            </Link>
            <Link to="/buyer/deals" className="btn btn-primary btn-sm">
              🤝 {t('navDeals')}
            </Link>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Loading State */}
        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Querying your offers from MongoDB...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon">📝</div>
            <h3>No offers submitted yet</h3>
            <p>
              Explore our direct marketplace and submit customized price bids on available harvests.
            </p>
            <Link to="/buyer/crops" className="btn btn-primary btn-lg">
              Explore Active Harvests
            </Link>
          </div>
        ) : (
          <div className="offers-list">
            {offers.map((offer) => {
              const crop = offer.cropId || {};
              const farmer = offer.farmerId || {};
              const imgUrl = getCropImg(crop);
              const totalVal = (offer.offeredPrice * offer.quantity).toLocaleString();

              return (
                <div key={offer._id} className="offer-card">
                  <div className="offer-card-top">
                    <div className="offer-crop-snapshot">
                      {imgUrl ? (
                        <img src={imgUrl} alt={crop.cropName} className="offer-crop-thumb" />
                      ) : (
                        <div className="offer-crop-placeholder">🥦</div>
                      )}
                      <div>
                        <h3 className="offer-crop-name">{crop.cropName || 'Crop Listing'}</h3>
                        <span className="offer-crop-meta">
                          Asking: ₹{crop.expectedPrice || '—'} / {crop.unit || 'kg'} • Farmer: {farmer.name || 'Verified Farmer'}
                        </span>
                      </div>
                    </div>

                    <span className={`offer-status-badge status-${offer.status.toLowerCase()}`}>
                      {offer.status}
                    </span>
                  </div>

                  <div className="offer-card-body">
                    <div className="offer-details-grid">
                      {/* Farmer Column */}
                      <div className="offer-col">
                        <span className="offer-col-label">Producer Details</span>
                        <h4 className="offer-buyer-name">{farmer.name || 'Farmer Producer'}</h4>
                        {farmer.phone && (
                          <div className="offer-meta-item">
                            📞 {farmer.phone}
                          </div>
                        )}
                        {farmer.locationName && (
                          <div className="offer-meta-item">
                            📍 {farmer.locationName}
                          </div>
                        )}
                      </div>

                      {/* Offer Financials Column */}
                      <div className="offer-col">
                        <span className="offer-col-label">Your Submitted Terms</span>
                        <div className="bid-price-box">
                          <span className="bid-price">₹{offer.offeredPrice}</span>
                          <span className="bid-unit">/ {crop.unit || 'kg'}</span>
                        </div>
                        <div className="offer-meta-item">
                          📦 Volume: <strong>{offer.quantity.toLocaleString()} {crop.unit || 'kg'}</strong>
                        </div>
                        <div className="offer-meta-item total-bid-item">
                          💵 Estimated Settlement: <strong>₹{totalVal}</strong>
                        </div>
                      </div>

                      {/* Pickup Timing Column */}
                      <div className="offer-col">
                        <span className="offer-col-label">Logistics Schedule</span>
                        <div className="offer-meta-item">
                          📅 Pickup Date: <strong>{new Date(offer.pickupDate).toLocaleDateString()}</strong>
                        </div>
                        {offer.pickupTime && (
                          <div className="offer-meta-item">
                            ⏰ Window: {offer.pickupTime}
                          </div>
                        )}
                        {offer.message && (
                          <div className="offer-message-quote">
                            "{offer.message}"
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {offer.status === 'ACCEPTED' && (
                    <div className="offer-accepted-banner">
                      <span>🎉 Congratulations! The farmer accepted this offer. A confirmed deal has been established.</span>
                      <Link to="/buyer/deals" className="btn btn-sm btn-primary">
                        View Deal Contract →
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BuyerOffers;
