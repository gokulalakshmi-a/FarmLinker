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

const farmerIcon = createPinIcon('🏡', '#1b4332');
const cropIcon = createPinIcon('🌾', '#2d6a4f');
const buyerIcon = createPinIcon('🏢', '#2563eb');

const FarmerMap = () => {
  const { t } = useLanguage();
  const [mapData, setMapData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        setLoading(true);
        const res = await api.get('/map/farmer');
        if (res.data.success) {
          setMapData(res.data);
        }
      } catch (err) {
        console.error('Failed to load farmer map data:', err);
        setError(err.response?.data?.message || 'Failed to load regional map data.');
      } finally {
        setLoading(false);
      }
    };

    fetchMapData();
  }, []);

  const farmer = mapData?.farmer;
  const myCrops = mapData?.myCrops || [];
  const buyers = mapData?.buyers || [];

  // Center coordinate determination (Default to India center if none configured)
  const defaultCenter = [20.5937, 78.9629];
  const center =
    farmer && farmer.latitude && farmer.longitude
      ? [farmer.latitude, farmer.longitude]
      : myCrops.length > 0 && myCrops[0].latitude && myCrops[0].longitude
      ? [myCrops[0].latitude, myCrops[0].longitude]
      : buyers.length > 0 && buyers[0].latitude && buyers[0].longitude
      ? [buyers[0].latitude, buyers[0].longitude]
      : defaultCenter;

  const hasFarmerCoords = Boolean(farmer && farmer.latitude && farmer.longitude);

  return (
    <div className="map-page-layout">
      <div className="container">
        {/* Header */}
        <div className="page-header-row">
          <div>
            <span className="role-indicator-tag">🗺️ {t('navMap')}</span>
            <h1 className="page-main-title">{t('farmerMapTitle')}</h1>
            <p className="page-subtitle">{t('farmerMapSubtitle')}</p>
          </div>
          <div className="header-action-links">
            <Link to="/farmer/crops" className="btn btn-outline btn-sm">
              🌾 {t('navMyCrops')}
            </Link>
            <Link to="/farmer/offers" className="btn btn-primary btn-sm">
              💰 {t('navOffers')}
            </Link>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {!hasFarmerCoords && !loading && (
          <div className="alert alert-info" style={{ marginBottom: '20px' }}>
            📍 <strong>{t('coordsNotConfigured')}</strong>{' '}
            <Link to="/farmer/profile" style={{ textDecoration: 'underline', fontWeight: 600 }}>
              {t('navProfile')} →
            </Link>
          </div>
        )}

        {/* Legend */}
        <div className="map-legend-bar">
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#1b4332' }}></span>
            <span>{t('myFarmLocation')}</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#2d6a4f' }}></span>
            <span>{t('cropLocation')} ({myCrops.length})</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#2563eb' }}></span>
            <span>{t('buyerDepot')} ({buyers.length})</span>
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
              zoom={hasFarmerCoords ? 9 : 5}
              scrollWheelZoom={false}
              style={{ height: '540px', width: '100%', borderRadius: 'var(--radius-lg)' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Farmer Home Gate Marker */}
              {hasFarmerCoords && (
                <Marker position={[farmer.latitude, farmer.longitude]} icon={farmerIcon}>
                  <Popup>
                    <div className="map-popup-content">
                      <h4>🏡 {farmer.name}</h4>
                      <p className="popup-sub">{t('myFarmLocation')}</p>
                      <p>📍 {farmer.locationName || 'Farm Gate'}</p>
                      {farmer.phone && <p>📞 {farmer.phone}</p>}
                    </div>
                  </Popup>
                </Marker>
              )}

              {/* Farmer Listed Crops Markers */}
              {myCrops.map((crop) => (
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
                        📦 {crop.quantity} {crop.unit} • ₹{crop.expectedPrice}/{crop.unit}
                      </p>
                      <p>📍 {crop.locationName || 'Farm Lot'}</p>
                      <div className="popup-actions" style={{ marginTop: '8px' }}>
                        <Link
                          to={`/farmer/matching/${crop._id}`}
                          className="btn btn-primary btn-sm btn-block"
                        >
                          {t('viewMatchingBuyers')} →
                        </Link>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Buyer Markers */}
              {buyers.map((buyer) => {
                const distText = calculateDistance(
                  farmer?.latitude,
                  farmer?.longitude,
                  buyer.latitude,
                  buyer.longitude
                );

                return (
                  <Marker
                    key={buyer._id}
                    position={[buyer.latitude, buyer.longitude]}
                    icon={buyerIcon}
                  >
                    <Popup>
                      <div className="map-popup-content">
                        <span className="popup-tag buyer-tag">
                          {buyer.businessType || 'Commercial Buyer'}
                        </span>
                        <h4>{buyer.businessName || buyer.name}</h4>
                        <p>📍 {buyer.locationName || 'Depot'}</p>
                        <p>
                          🚚 {t('distance')}: <strong>{distText}</strong>
                        </p>
                        {buyer.capacity && (
                          <p>
                            📦 {t('buyerCapacity')}: {buyer.capacity}
                          </p>
                        )}
                        <p>
                          {buyer.pickupAvailability
                            ? '✅ ' + t('pickupToday')
                            : '❌ Self Delivery'}
                        </p>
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

export default FarmerMap;
