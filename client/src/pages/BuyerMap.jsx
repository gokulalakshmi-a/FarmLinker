import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { calculateDistance } from '../utils/distance';

// Custom Pin Icons
const createPinIcon = (emoji, color) =>
  L.divIcon({
    className: 'map-custom-marker',
    html: `<div style="
      background-color: ${color};
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 10px rgba(0,0,0,0.25);
      border: 2px solid white;
    ">
      <span style="transform: rotate(45deg); font-size: 18px;">${emoji}</span>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });

const buyerIcon = createPinIcon('🏢', '#2563eb');
const cropIcon = createPinIcon('🌾', '#2d6a4f');

const BuyerMap = () => {
  const { t } = useLanguage();
  const [mapData, setMapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        setLoading(true);
        const res = await api.get('/map/buyer');
        if (res.data.success) {
          setMapData(res.data);
        }
      } catch (err) {
        console.error('Failed to load buyer map data:', err);
        setError(err.response?.data?.message || 'Failed to load sourcing map data.');
      } finally {
        setLoading(false);
      }
    };

    fetchMapData();
  }, []);

  const buyer = mapData?.buyer;
  const availableCrops = mapData?.availableCrops || [];

  const defaultCenter = [20.5937, 78.9629];
  const center =
    buyer && buyer.latitude && buyer.longitude
      ? [buyer.latitude, buyer.longitude]
      : availableCrops.length > 0 && availableCrops[0].latitude && availableCrops[0].longitude
      ? [availableCrops[0].latitude, availableCrops[0].longitude]
      : defaultCenter;

  const hasBuyerCoords = Boolean(buyer && buyer.latitude && buyer.longitude);

  return (
    <div className="map-page-layout">
      <div className="container">
        {/* Header */}
        <div className="page-header-row">
          <div>
            <span className="role-indicator-tag buyer-tag">🗺️ {t('navMap')}</span>
            <h1 className="page-main-title">{t('buyerMapTitle')}</h1>
            <p className="page-subtitle">{t('buyerMapSubtitle')}</p>
          </div>
          <div className="header-action-links">
            <Link to="/buyer/crops" className="btn btn-outline btn-sm">
              🌾 {t('navBrowseCrops')}
            </Link>
            <Link to="/buyer/offers" className="btn btn-primary btn-sm">
              📝 {t('navOffers')}
            </Link>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {!hasBuyerCoords && !loading && (
          <div className="alert alert-info" style={{ marginBottom: '20px' }}>
            📍 <strong>{t('coordsNotConfigured')}</strong>{' '}
            <Link to="/buyer/profile" style={{ textDecoration: 'underline', fontWeight: 600 }}>
              {t('navProfile')} →
            </Link>
          </div>
        )}

        {/* Legend */}
        <div className="map-legend-bar">
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#2563eb' }}></span>
            <span>{t('buyerDepot')}</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#2d6a4f' }}></span>
            <span>{t('cropLocation')} ({availableCrops.length})</span>
          </div>
        </div>

        {loading ? (
          <div className="loading-container" style={{ height: '480px' }}>
            <div className="spinner"></div>
            <p>{t('actionLoading')}</p>
          </div>
        ) : (
          <div className="map-container-box">
            <MapContainer
              center={center}
              zoom={hasBuyerCoords ? 8 : 5}
              scrollWheelZoom={false}
              style={{ height: '540px', width: '100%', borderRadius: 'var(--radius-lg)' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Buyer Depot Marker */}
              {hasBuyerCoords && (
                <Marker position={[buyer.latitude, buyer.longitude]} icon={buyerIcon}>
                  <Popup>
                    <div className="map-popup-content">
                      <h4>🏢 {buyer.businessName || buyer.name}</h4>
                      <p className="popup-sub">{t('buyerDepot')}</p>
                      <p>📍 {buyer.locationName || 'Procurement Depot'}</p>
                      {buyer.capacity && (
                        <p>
                          📦 {t('buyerCapacity')}: {buyer.capacity}
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              )}

              {/* Available Crops Across Farms */}
              {availableCrops.map((crop) => {
                const distText = calculateDistance(
                  buyer?.latitude,
                  buyer?.longitude,
                  crop.latitude,
                  crop.longitude
                );

                return (
                  <Marker
                    key={crop._id}
                    position={[crop.latitude, crop.longitude]}
                    icon={cropIcon}
                  >
                    <Popup>
                      <div className="map-popup-content">
                        <span className="popup-tag">{crop.category}</span>
                        <h4>{crop.cropName}</h4>
                        <p>
                          💰 <strong>₹{crop.expectedPrice}/{crop.unit}</strong> • {crop.quantity.toLocaleString()} {crop.unit}
                        </p>
                        <p>📍 {crop.locationName || 'Farm Lot'}</p>
                        <p>
                          👨‍🌾 {crop.farmerId?.name || 'Verified Grower'}
                        </p>
                        <p>
                          🚚 {t('distance')}: <strong>{distText}</strong>
                        </p>
                        <div className="popup-actions" style={{ marginTop: '10px' }}>
                          <Link
                            to={`/buyer/crops/${crop._id}`}
                            className="btn btn-primary btn-sm btn-block"
                          >
                            {t('makeAnOffer')} →
                          </Link>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuyerMap;
