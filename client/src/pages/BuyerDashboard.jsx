import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';

const BuyerDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [availableCropsCount, setAvailableCropsCount] = useState(0);
  const [myOffersCount, setMyOffersCount] = useState(0);
  const [activeDealsCount, setActiveDealsCount] = useState(0);

  useEffect(() => {
    const fetchDashboardMetrics = async () => {
      try {
        // Crops count
        const cropsRes = await api.get('/crops?status=ACTIVE');
        if (cropsRes.data.success) {
          setAvailableCropsCount(cropsRes.data.count || 0);
        }

        // Buyer offers count
        const offersRes = await api.get('/offers/buyer');
        if (offersRes.data.success && offersRes.data.offers) {
          setMyOffersCount(offersRes.data.offers.length);
        }

        // Buyer deals count
        const dealsRes = await api.get('/deals');
        if (dealsRes.data.success && dealsRes.data.deals) {
          const activeDeals = dealsRes.data.deals.filter(
            (d) => d.status === 'CONFIRMED' || d.status === 'PICKUP_PENDING'
          ).length;
          setActiveDealsCount(activeDeals);
        }
      } catch (err) {
        console.error('Failed to load buyer metrics:', err);
      }
    };

    fetchDashboardMetrics();
  }, []);

  const handleActionClick = (actionName) => {
    if (actionName === 'Browse Crops') {
      navigate('/buyer/crops');
      return;
    }
    if (actionName === 'Offers') {
      navigate('/buyer/offers');
      return;
    }
    if (actionName === 'Deals') {
      navigate('/buyer/deals');
      return;
    }
    if (actionName === 'Map') {
      navigate('/buyer/map');
      return;
    }
  };

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* Header / Welcome section */}
        <div className="dashboard-header">
          <div className="dashboard-intro">
            <div className="role-indicator-tag buyer-tag">{t('roleBuyerTag')}</div>
            <h1 className="dashboard-title">
              {t('welcomeBack')}, {user?.name || 'Buyer'}!
            </h1>
            <p className="dashboard-subtitle">
              Source verified produce directly from farmers, negotiate pricing, and manage your delivery pipelines.
            </p>
          </div>

          <div className="dashboard-actions-quick">
            <Link to="/buyer/crops" className="btn btn-primary btn-sm">
              🌾 {t('navBrowseCrops')}
            </Link>
            <Link to="/buyer/offers" className="btn btn-outline btn-sm">
              📝 {t('myOffers')} ({myOffersCount})
            </Link>
            <Link to="/buyer/map" className="btn btn-ghost btn-sm">
              🗺️ {t('navMap')}
            </Link>
          </div>
        </div>

        {/* Statistics Grid */}
        <div className="stats-grid stats-grid-3">
          <div className="stat-card">
            <div className="stat-icon-wrapper green-icon">🥦</div>
            <div className="stat-content">
              <div className="stat-label">{t('availableCrops')}</div>
              <div className="stat-value">{availableCropsCount}</div>
              <div className="stat-hint">Active listings to procure</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper amber-icon">📝</div>
            <div className="stat-content">
              <div className="stat-label">{t('myOffers')}</div>
              <div className="stat-value">{myOffersCount}</div>
              <div className="stat-hint">Proposals in review</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper blue-icon">🤝</div>
            <div className="stat-content">
              <div className="stat-label">{t('activeDeals')}</div>
              <div className="stat-value">{activeDealsCount}</div>
              <div className="stat-hint">Finalized supply contracts</div>
            </div>
          </div>
        </div>

        {/* Action Buttons Hub */}
        <div className="action-hub-section">
          <h2 className="section-title">{t('buyerHubTitle')}</h2>
          <p className="section-desc">{t('buyerHubDesc')}</p>

          <div className="action-buttons-grid action-buttons-grid-4">
            <button
              id="buyer-browse-crops-btn"
              className="action-tile primary-tile"
              onClick={() => handleActionClick('Browse Crops')}
            >
              <span className="tile-icon">🌾</span>
              <span className="tile-label">{t('navBrowseCrops')}</span>
              <span className="tile-desc">{availableCropsCount} listings</span>
            </button>

            <button
              id="buyer-offers-btn"
              className="action-tile"
              onClick={() => handleActionClick('Offers')}
            >
              <span className="tile-icon">📨</span>
              <span className="tile-label">{t('navOffers')}</span>
              <span className="tile-desc">Track bids ({myOffersCount})</span>
            </button>

            <button
              id="buyer-deals-btn"
              className="action-tile"
              onClick={() => handleActionClick('Deals')}
            >
              <span className="tile-icon">📜</span>
              <span className="tile-label">{t('navDeals')}</span>
              <span className="tile-desc">Active contracts ({activeDealsCount})</span>
            </button>

            <button
              id="buyer-map-btn"
              className="action-tile"
              onClick={() => handleActionClick('Map')}
            >
              <span className="tile-icon">🗺️</span>
              <span className="tile-label">{t('navMap')}</span>
              <span className="tile-desc">Geographic crop discovery</span>
            </button>
          </div>
        </div>

        {/* Buyer Business Overview Card */}
        <div className="profile-overview-card">
          <div className="overview-header">
            <h3>Enterprise Procurement Profile</h3>
            <Link to="/buyer/profile" className="link-sm">
              {t('actionEdit')} →
            </Link>
          </div>
          <div className="overview-grid">
            <div className="overview-item">
              <span className="overview-title">Business Name</span>
              <span className="overview-data">{user?.businessName || 'Not configured'}</span>
            </div>
            <div className="overview-item">
              <span className="overview-title">Business Category</span>
              <span className="overview-data">{user?.businessType || 'General Buyer'}</span>
            </div>
            <div className="overview-item">
              <span className="overview-title">Procurement Capacity</span>
              <span className="overview-data">{user?.capacity || 'Flexible'}</span>
            </div>
            <div className="overview-item">
              <span className="overview-title">Farm Gate Pickup</span>
              <span className="overview-data">
                {user?.pickupAvailability ? '✅ Available' : '❌ Not Available'}
              </span>
            </div>
            <div className="overview-item full-width-field">
              <span className="overview-title">Preferred Commodities</span>
              <div className="crop-tags">
                {user?.preferredCrops && user.preferredCrops.length > 0 ? (
                  user.preferredCrops.map((crop, idx) => (
                    <span key={idx} className="crop-tag">
                      {crop}
                    </span>
                  ))
                ) : (
                  <span className="text-muted">No specific crop preferences selected yet</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyerDashboard;
