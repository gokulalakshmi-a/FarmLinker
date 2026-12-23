import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const FarmerMatching = () => {
  const { cropId } = useParams();
  const { language, t } = useLanguage();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.get(`/matching/${cropId}`);
        if (res.data.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load matching recommendations:', err);
        setError(err.response?.data?.message || 'Failed to generate recommendations.');
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [cropId]);

  const crop = data?.crop;
  const recommendations = data?.recommendations || [];

  const getUrgencyBadgeClass = (level) => {
    switch (level) {
      case 'CRITICAL':
        return 'urgency-badge-critical';
      case 'HIGH':
        return 'urgency-badge-high';
      case 'MEDIUM':
        return 'urgency-badge-medium';
      default:
        return 'urgency-badge-low';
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
    <div className="matching-page-layout">
      <div className="container">
        {/* Header */}
        <div className="page-header-row">
          <div>
            <span className="role-indicator-tag">🤖 {t('explainableRecommendation')}</span>
            <h1 className="page-main-title">{t('bestBuyersTitle')}</h1>
            <p className="page-subtitle">{t('bestBuyersSubtitle')}</p>
          </div>
          <div className="header-action-links">
            <Link to="/farmer/crops" className="btn btn-outline btn-sm">
              {t('backToMyCrops')}
            </Link>
            <Link to="/farmer/map" className="btn btn-outline btn-sm">
              🗺️ {t('navMap')}
            </Link>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Evaluating real buyer capacity, distance, and return models...</p>
          </div>
        ) : !crop ? (
          <div className="empty-state-box">
            <div className="empty-icon">⚠️</div>
            <h3>Crop Not Found</h3>
            <p>Could not locate the requested crop in your farm inventory.</p>
            <Link to="/farmer/crops" className="btn btn-primary">
              {t('backToMyCrops')}
            </Link>
          </div>
        ) : (
          <>
            {/* Crop Profile Snapshot Banner */}
            <div className="matching-crop-banner">
              <div className="crop-banner-info">
                <span className="banner-tag">{crop.category}</span>
                <h2>{crop.cropName}</h2>
                <div className="crop-banner-meta">
                  <span>
                    📦 {t('quantity')}: <strong>{crop.quantity} {crop.unit}</strong>
                  </span>
                  <span>
                    💰 {t('expectedPrice')}: <strong>₹{crop.expectedPrice}/{crop.unit}</strong>
                  </span>
                  <span>
                    📍 {t('farmLocation')}: <strong>{crop.locationName || 'Farm Lot'}</strong>
                  </span>
                </div>
              </div>

              <div className="crop-banner-urgency">
                <span className="urgency-label">{t('cropUrgency')}:</span>
                <span className={`urgency-pill ${getUrgencyBadgeClass(crop.urgencyLevel)}`}>
                  {getUrgencyText(crop.urgencyLevel)}
                </span>
                {crop.urgencyLevel === 'HIGH' || crop.urgencyLevel === 'CRITICAL' ? (
                  <small className="urgency-alert-note">
                    ⚠️ {crop.storageAvailable ? 'Expiring soon' : 'Immediate dispatch recommended (No storage)'}
                  </small>
                ) : null}
              </div>
            </div>

            {/* Recommendations List */}
            {recommendations.length === 0 ? (
              <div className="empty-state-box">
                <div className="empty-icon">🔍</div>
                <h3>{t('noBuyersFound')}</h3>
                <p>No registered commercial buyers match the capacity criteria for this harvest volume.</p>
                <Link to="/farmer/crops" className="btn btn-primary">
                  {t('backToMyCrops')}
                </Link>
              </div>
            ) : (
              <div className="recommendations-container">
                <div className="recommendations-header-note">
                  <h3>
                    ⭐ {t('topRecommendation')} ({recommendations.length})
                  </h3>
                  <span className="badge badge-success">
                    {t('explainableRecommendation')}
                  </span>
                </div>

                <div className="cards-stack">
                  {recommendations.map((rec) => {
                    // Localized explanation fallback
                    const explanation =
                      rec.explanations?.[language] ||
                      rec.explanations?.en ||
                      rec.explanation;

                    const isTopRank = rec.rank === 1;

                    return (
                      <div
                        key={rec.buyerId || rec.rank}
                        className={`recommendation-card ${isTopRank ? 'top-card' : ''}`}
                      >
                        <div className="rec-card-header">
                          <div className="rec-rank-box">
                            <span className="rec-rank-number">#{rec.rank}</span>
                            <div>
                              <h3 className="rec-buyer-name">
                                {rec.businessName || rec.name}
                              </h3>
                              <span className="rec-buyer-meta">
                                {rec.businessType || 'Commercial Buyer'} • 📍 {rec.locationName}
                              </span>
                            </div>
                          </div>

                          <div className="rec-score-badge">
                            <span className="score-lbl">{t('aiMatchScore')}</span>
                            <div className="score-num-box">
                              <span className="score-val">{rec.scores?.finalScore}</span>
                              <span className="score-max">/100</span>
                            </div>
                          </div>
                        </div>

                        {/* Metrics Grid */}
                        <div className="rec-metrics-grid">
                          <div className="metric-box">
                            <span className="metric-lbl">{t('offeredPrice')}</span>
                            <span className="metric-val price-highlight">
                              ₹{rec.offeredPrice}
                              <small>/{crop.unit}</small>
                            </span>
                          </div>

                          <div className="metric-box">
                            <span className="metric-lbl">{t('distance')}</span>
                            <span className="metric-val">
                              {rec.distance !== null ? `${rec.distance} km` : t('locationUnavailable')}
                            </span>
                          </div>

                          <div className="metric-box">
                            <span className="metric-lbl">{t('buyerCapacity')}</span>
                            <span className="metric-val">{rec.capacity || 'Adequate'}</span>
                          </div>

                          <div className="metric-box">
                            <span className="metric-lbl">{t('pickupAvailability')}</span>
                            <span className="metric-val">
                              {rec.pickupAvailability
                                ? '✅ ' + t('pickupToday')
                                : '⏳ ' + t('pickupPrompt')}
                            </span>
                          </div>
                        </div>

                        {/* Financial Settlement Breakdown */}
                        <div className="rec-financial-card">
                          <div className="financial-row">
                            <span className="fin-lbl">{t('saleValue')}:</span>
                            <span className="fin-val">₹{rec.financials?.saleValue?.toLocaleString()}</span>
                          </div>
                          <div className="financial-row">
                            <span className="fin-lbl">
                              - {t('estimatedTransportCost')}:
                            </span>
                            <span className="fin-val text-muted">
                              ₹{rec.financials?.estimatedTransportCost?.toLocaleString()}
                            </span>
                          </div>
                          <div className="financial-row">
                            <span className="fin-lbl">
                              - {t('estimatedSpoilageLoss')} ({rec.spoilageRisk}):
                            </span>
                            <span className="fin-val text-danger">
                              ₹{rec.financials?.estimatedSpoilageLoss?.toLocaleString()}
                            </span>
                          </div>
                          <div className="financial-row effective-return-row">
                            <span className="fin-lbl-lg">{t('effectiveReturn')}:</span>
                            <span className="fin-val-lg">
                              ₹{rec.financials?.effectiveReturn?.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* "WHY THIS BUYER?" Dynamic Callout */}
                        <div className="why-buyer-box">
                          <div className="why-header">
                            <span className="why-icon">💡</span>
                            <strong>{t('whyThisBuyer')}</strong>
                          </div>
                          <p className="why-text">{explanation}</p>
                        </div>

                        {/* Actions */}
                        <div className="rec-actions-footer">
                          {rec.hasDirectOffer ? (
                            <Link
                              to={`/farmer/offers?cropId=${crop._id}`}
                              className="btn btn-primary btn-sm"
                            >
                              ✓ View & Accept Offer →
                            </Link>
                          ) : (
                            <Link
                              to="/farmer/offers"
                              className="btn btn-outline btn-sm"
                            >
                              📩 View Received Bids
                            </Link>
                          )}
                          <Link to="/farmer/map" className="btn btn-ghost btn-sm">
                            🗺️ View on Map
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Disclaimers */}
                <div className="matching-disclaimers-box">
                  <p>
                    ℹ️ <strong>{t('estimatedSpoilageRisk')}:</strong> {t('prototypeDisclaimer')}
                  </p>
                  <p>
                    🚚 <strong>{t('estimatedTransportCost')}:</strong> {t('transportDisclaimer')}
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default FarmerMatching;
