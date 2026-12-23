import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { calculateDistance } from '../utils/distance';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const CATEGORIES = [
  'All',
  'Grains & Cereals',
  'Vegetables',
  'Fruits',
  'Pulses & Legumes',
  'Oilseeds',
  'Spices',
  'Sugarcane & Fiber',
  'Other Commercial Crops',
];

const QUALITIES = [
  'All',
  'Grade A (Premium)',
  'Grade B (Standard)',
  'Organic Certified',
  'Fair Average Quality (FAQ)',
];

const BuyerMarketplace = () => {
  const { user } = useAuth();

  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search and Filter states
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [quality, setQuality] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const fetchCrops = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (category && category !== 'All') params.append('category', category);
      if (quality && quality !== 'All') params.append('quality', quality);
      if (minPrice !== '') params.append('minPrice', minPrice);
      if (maxPrice !== '') params.append('maxPrice', maxPrice);

      const res = await api.get(`/crops?${params.toString()}`);
      if (res.data.success) {
        setCrops(res.data.crops || []);
      }
    } catch (err) {
      console.error('Failed to fetch marketplace crops:', err);
      setError(err.response?.data?.message || 'Error connecting to crop marketplace.');
    } finally {
      setLoading(false);
    }
  }, [search, category, quality, minPrice, maxPrice]);

  useEffect(() => {
    fetchCrops();
  }, [fetchCrops]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('All');
    setQuality('All');
    setMinPrice('');
    setMaxPrice('');
  };

  const getCropImg = (crop) => {
    if (crop.images && crop.images.length > 0) {
      const path = crop.images[0];
      return path.startsWith('http') ? path : `${API_SERVER}${path}`;
    }
    return null;
  };

  return (
    <div className="marketplace-page">
      <div className="container">
        {/* Marketplace Header */}
        <div className="marketplace-hero">
          <span className="role-indicator-tag buyer-tag">🏢 Commercial Marketplace</span>
          <h1 className="marketplace-title">Direct Agricultural Produce Marketplace</h1>
          <p className="marketplace-subtitle">
            Source high-grade farm harvest directly from verified regional growers with transparent farm-gate pricing.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="filters-card">
          <div className="search-bar-row">
            <div className="search-input-box">
              <span className="search-icon">🔍</span>
              <input
                id="marketplace-search-input"
                type="text"
                className="search-input"
                placeholder="Search crops by name (e.g. Wheat, Tomato, Soybean, Potato)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => setSearch('')}
                >
                  &times;
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleResetFilters}
            >
              Reset Filters
            </button>
          </div>

          <div className="filter-controls-row">
            <div className="filter-control-item">
              <label htmlFor="filter-category">Category</label>
              <select
                id="filter-category"
                className="filter-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-control-item">
              <label htmlFor="filter-quality">Quality Standard</label>
              <select
                id="filter-quality"
                className="filter-select"
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
              >
                {QUALITIES.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-control-item price-range-group">
              <label>Price Range (₹)</label>
              <div className="price-inputs">
                <input
                  id="filter-min-price"
                  type="number"
                  placeholder="Min"
                  className="price-input"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />
                <span>-</span>
                <input
                  id="filter-max-price"
                  type="number"
                  placeholder="Max"
                  className="price-input"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Results Header */}
        <div className="results-count-bar">
          <span>
            Showing <strong>{crops.length}</strong> active farm listings
          </span>
          {user?.locationName && (
            <span className="buyer-loc-tag">
              📍 Procuring from: <strong>{user.locationName}</strong>
            </span>
          )}
        </div>

        {/* Loading / Results Grid */}
        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Querying real crop listings from MongoDB...</p>
          </div>
        ) : crops.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon">🌾</div>
            <h3>No crops found matching criteria</h3>
            <p>Try modifying your search keywords or resetting price and category filters.</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetFilters}
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="crops-grid">
            {crops.map((crop) => {
              const imgUrl = getCropImg(crop);
              const distanceText = calculateDistance(
                user?.latitude,
                user?.longitude,
                crop.latitude,
                crop.longitude
              );

              return (
                <div key={crop._id} className="crop-card buyer-crop-card">
                  <div className="crop-card-media">
                    {imgUrl ? (
                      <img src={imgUrl} alt={crop.cropName} className="crop-img" />
                    ) : (
                      <div className="crop-placeholder-box">
                        <span className="placeholder-icon">🥦</span>
                        <span>{crop.category}</span>
                      </div>
                    )}
                    <span className="crop-status-badge status-active">ACTIVE</span>
                  </div>

                  <div className="crop-card-body">
                    <div className="card-top-row">
                      <span className="crop-category-tag">{crop.category}</span>
                      <span
                        className={`distance-badge ${
                          distanceText === 'Location unavailable'
                            ? 'distance-unavailable'
                            : 'distance-available'
                        }`}
                      >
                        📍 {distanceText}
                      </span>
                    </div>

                    <h3 className="crop-card-title">{crop.cropName}</h3>

                    <div className="crop-meta-row">
                      <div className="crop-meta-item">
                        <span className="meta-lbl">Available Volume</span>
                        <span className="meta-val">
                          {crop.quantity.toLocaleString()} {crop.unit}
                        </span>
                      </div>
                      <div className="crop-meta-item">
                        <span className="meta-lbl">Farm-Gate Price</span>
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
                        <span>Harvest: {new Date(crop.harvestDate).toLocaleDateString()}</span>
                      </div>
                      <div className="crop-detail-line">
                        <span className="detail-icon">🏡</span>
                        <span className="truncate-text">
                          {crop.locationName || 'Farm Location Verified'}
                        </span>
                      </div>
                    </div>

                    <div className="crop-card-actions">
                      <Link
                        to={`/buyer/crops/${crop._id}`}
                        id={`view-crop-${crop._id}`}
                        className="btn btn-primary btn-block"
                      >
                        Inspect Crop Details →
                      </Link>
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

export default BuyerMarketplace;
