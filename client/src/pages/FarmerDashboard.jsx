import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';

const FarmerDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [activeCropsCount, setActiveCropsCount] = useState(0);
  const [pendingOffersCount, setPendingOffersCount] = useState(0);
  const [activeDealsCount, setActiveDealsCount] = useState(0);
  const [urgentCropsCount, setUrgentCropsCount] = useState(0);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch crops
        const cropsRes = await api.get('/crops/farmer/my');
        if (cropsRes.data.success && cropsRes.data.crops) {
          const activeCrops = cropsRes.data.crops.filter((c) => c.status === 'ACTIVE');
          setActiveCropsCount(activeCrops.length);

          // Calculate urgent crops:
          // 1. Harvest date is within the next 3 days
          // 2. Harvest date has passed and storage is unavailable
          const now = new Date();
          const threeDaysFromNow = new Date();
          threeDaysFromNow.setDate(now.getDate() + 3);

          const urgent = activeCrops.filter((crop) => {
            if (!crop.harvestDate) return false;
            const hDate = new Date(crop.harvestDate);
            const isWithinNext3Days = hDate >= now && hDate <= threeDaysFromNow;
            const hasPassedWithoutStorage = hDate < now && !crop.storageAvailable;
            return isWithinNext3Days || hasPassedWithoutStorage;
          }).length;

          setUrgentCropsCount(urgent);
        }

        // Fetch offers
        const offersRes = await api.get('/offers/farmer');
        if (offersRes.data.success && offersRes.data.offers) {
          const pending = offersRes.data.offers.filter((o) => o.status === 'PENDING').length;
          setPendingOffersCount(pending);
        }

        // Fetch deals
        const dealsRes = await api.get('/deals');
        if (dealsRes.data.success && dealsRes.data.deals) {
          const activeDeals = dealsRes.data.deals.filter(
            (d) => d.status === 'CONFIRMED' || d.status === 'PICKUP_PENDING'
          ).length;
          setActiveDealsCount(activeDeals);
        }
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      }
    };

    fetchDashboardData();
  }, []);

  const handleActionClick = (actionName) => {
    if (actionName === 'Add Crop') {
      navigate('/farmer/crops/add');
      return;
    }
    if (actionName === 'My Crops') {
      navigate('/farmer/crops');
      return;
    }
    if (actionName === 'Offers') {
      navigate('/farmer/offers');
      return;
    }
    if (actionName === 'Deals') {
      navigate('/farmer/deals');
      return;
    }
    if (actionName === 'Find Best Buyer') {
      navigate('/farmer/crops');
      return;
    }
    if (actionName === 'Map') {
      navigate('/farmer/map');
      return;
    }
  };

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* Header / Welcome section */}
        <div className="dashboard-header">
          <div className="dashboard-intro">
            <div className="role-indicator-tag">{t('roleFarmerTag')}</div>
            <h1 className="dashboard-title">
              {t('welcomeBack')}, {user?.name || 'Farmer'}!
            </h1>
            <p className="dashboard-subtitle">
              Manage your harvest, review incoming buyer offers, and track your agricultural earnings.
            </p>
          </div>

          <div className="dashboard-actions-quick">
            <Link to="/farmer/crops/add" className="btn btn-primary btn-sm">
              ➕ {t('navAddCrop')}
            </Link>
            <Link to="/farmer/offers" className="btn btn-outline btn-sm">
              📩 {t('reviewOffers')} ({pendingOffersCount})
            </Link>
            <Link to="/farmer/map" className="btn btn-ghost btn-sm">
              🗺️ {t('navMap')}
            </Link>
          </div>
        </div>

        {/* Statistics Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper green-icon">🌾</div>
            <div className="stat-content">
              <div className="stat-label">{t('activeCrops')}</div>
              <div className="stat-value">{activeCropsCount}</div>
              <div className="stat-hint">Live in marketplace</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper amber-icon">📩</div>
            <div className="stat-content">
              <div className="stat-label">{t('pendingOffers')}</div>
              <div className="stat-value">{pendingOffersCount}</div>
              <div className="stat-hint">Buyer bids awaiting decision</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper blue-icon">🤝</div>
            <div className="stat-content">
              <div className="stat-label">{t('activeDeals')}</div>
              <div className="stat-value">{activeDealsCount}</div>
              <div className="stat-hint">Confirmed orders & pickups</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper red-icon">⏳</div>
            <div className="stat-content">
              <div className="stat-label">{t('urgentCrops')}</div>
              <div className="stat-value">{urgentCropsCount}</div>
              <div className="stat-hint">Approaching harvest limit</div>
            </div>
          </div>
        </div>

        {/* Action Buttons Hub */}
        <div className="action-hub-section">
          <h2 className="section-title">{t('farmerHubTitle')}</h2>
          <p className="section-desc">{t('farmerHubDesc')}</p>

          <div className="action-buttons-grid">
            <button
              id="farmer-add-crop-btn"
              className="action-tile primary-tile"
              onClick={() => handleActionClick('Add Crop')}
            >
              <span className="tile-icon">➕</span>
              <span className="tile-label">{t('navAddCrop')}</span>
              <span className="tile-desc">{t('listNewHarvest')}</span>
            </button>

            <button
              id="farmer-my-crops-btn"
              className="action-tile"
              onClick={() => handleActionClick('My Crops')}
            >
              <span className="tile-icon">🌽</span>
              <span className="tile-label">{t('navMyCrops')}</span>
              <span className="tile-desc">{t('inventoryCount')} ({activeCropsCount})</span>
            </button>

            <button
              id="farmer-offers-btn"
              className="action-tile"
              onClick={() => handleActionClick('Offers')}
            >
              <span className="tile-icon">💰</span>
              <span className="tile-label">{t('navOffers')}</span>
              <span className="tile-desc">{t('pendingBidsCount')} ({pendingOffersCount})</span>
            </button>

            <button
              id="farmer-deals-btn"
              className="action-tile"
              onClick={() => handleActionClick('Deals')}
            >
              <span className="tile-icon">📋</span>
              <span className="tile-label">{t('navDeals')}</span>
              <span className="tile-desc">{t('ordersCount')} ({activeDealsCount})</span>
            </button>

            <button
              id="farmer-find-buyer-btn"
              className="action-tile"
              onClick={() => handleActionClick('Find Best Buyer')}
            >
              <span className="tile-icon">🔍</span>
              <span className="tile-label">{t('navBestBuyers')}</span>
              <span className="tile-desc">{t('automatedMatching')}</span>
            </button>

            <button
              id="farmer-map-btn"
              className="action-tile"
              onClick={() => handleActionClick('Map')}
            >
              <span className="tile-icon">🗺️</span>
              <span className="tile-label">{t('navMap')}</span>
              <span className="tile-desc">{t('nearbyBuyersMap')}</span>
            </button>
          </div>
        </div>

        {/* Farmer Info Overview Card */}
        <div className="profile-overview-card">
          <div className="overview-header">
            <h3>Registered Farm Details</h3>
            <Link to="/farmer/profile" className="link-sm">
              {t('actionEdit')} →
            </Link>
          </div>
          <div className="overview-grid">
            <div className="overview-item">
              <span className="overview-title">Contact Phone</span>
              <span className="overview-data">{user?.phone || 'Not provided'}</span>
            </div>
            <div className="overview-item">
              <span className="overview-title">Farm Location</span>
              <span className="overview-data">{user?.locationName || 'Not specified'}</span>
            </div>
            <div className="overview-item">
              <span className="overview-title">GPS Coordinates</span>
              <span className="overview-data">
                {user?.latitude && user?.longitude
                  ? `${user.latitude.toFixed(4)}°N, ${user.longitude.toFixed(4)}°E`
                  : 'Not calibrated yet'}
              </span>
            </div>
            <div className="overview-item">
              <span className="overview-title">Account Status</span>
              <span className="badge badge-success">Verified Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
