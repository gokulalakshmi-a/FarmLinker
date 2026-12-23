import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const FarmerOffers = () => {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCropId = searchParams.get('cropId');

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionNotice, setActionNotice] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  // Filter States
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCropId, setSelectedCropId] = useState(urlCropId || 'ALL');

  useEffect(() => {
    if (urlCropId) {
      setSelectedCropId(urlCropId);
    }
  }, [urlCropId]);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/offers/farmer');
      if (res.data.success) {
        setOffers(res.data.offers || []);
      }
    } catch (err) {
      console.error('Error fetching farmer offers:', err);
      setError(err.response?.data?.message || 'Failed to load offers from MongoDB.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleAccept = async (offerId, cropTitle) => {
    if (!window.confirm(`Accept this offer for ${cropTitle}? This will confirm the deal and reserve the crop.`)) {
      return;
    }

    setProcessingId(offerId);
    setError('');

    try {
      const res = await api.put(`/offers/${offerId}/accept`);
      if (res.data.success) {
        setActionNotice({
          type: 'success',
          title: 'Offer Accepted & Deal Created!',
          message: `The offer has been accepted. Deal #${res.data.deal?._id.slice(-6)} was generated, and other pending offers for this crop were automatically closed.`,
          dealId: res.data.deal?._id,
        });
        fetchOffers();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept offer.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (offerId, cropTitle) => {
    if (!window.confirm(`Are you sure you want to decline this offer for ${cropTitle}?`)) {
      return;
    }

    setProcessingId(offerId);
    setError('');

    try {
      const res = await api.put(`/offers/${offerId}/reject`);
      if (res.data.success) {
        setActionNotice({
          type: 'info',
          title: 'Offer Declined',
          message: 'The offer has been marked as rejected and the buyer has been notified.',
        });
        fetchOffers();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject offer.');
    } finally {
      setProcessingId(null);
    }
  };

  const uniqueCrops = Array.from(
    new Map(
      offers
        .filter((o) => o.cropId && o.cropId._id)
        .map((o) => [o.cropId._id, o.cropId.cropName])
    ).entries()
  );

  const pendingCount = offers.filter((o) => o.status === 'PENDING').length;
  const acceptedCount = offers.filter((o) => o.status === 'ACCEPTED').length;
  const rejectedCount = offers.filter((o) => o.status === 'REJECTED').length;

  const filteredOffers = offers.filter((offer) => {
    const matchesStatus =
      statusFilter === 'ALL' || offer.status === statusFilter;
    const matchesCrop =
      selectedCropId === 'ALL' ||
      (offer.cropId && (offer.cropId._id === selectedCropId || offer.cropId === selectedCropId));
    return matchesStatus && matchesCrop;
  });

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
            <span className="role-indicator-tag">💰 {t('roleBidsNegotiation')}</span>
            <h1 className="page-main-title">{t('incomingOffersTitle')}</h1>
            <p className="page-subtitle">
              Review price quotes, proposed volumes, and pickup dates submitted directly by commercial buyers
            </p>
          </div>
          <div className="header-action-links">
            <Link to="/farmer/deals" className="btn btn-outline btn-sm">
              🤝 {t('confirmedDealsTitle')}
            </Link>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {actionNotice && (
          <div className={`alert alert-${actionNotice.type === 'success' ? 'success' : 'info'}`}>
            <strong>{actionNotice.title}:</strong> {actionNotice.message}
            {actionNotice.dealId && (
              <div style={{ marginTop: '8px' }}>
                <Link to="/farmer/deals" className="btn btn-sm btn-primary">
                  Go to Confirmed Deals →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Filter Toolbar */}
        {!loading && offers.length > 0 && (
          <div
            className="filter-bar"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
              marginBottom: '24px',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              padding: '12px 18px',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            {/* Status Pills */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)', marginRight: '4px' }}>
                Status:
              </span>
              <button
                type="button"
                className={`btn btn-sm ${statusFilter === 'ALL' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter('ALL')}
              >
                All ({offers.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${statusFilter === 'PENDING' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter('PENDING')}
              >
                Pending ({pendingCount})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${statusFilter === 'ACCEPTED' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter('ACCEPTED')}
              >
                Accepted ({acceptedCount})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${statusFilter === 'REJECTED' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter('REJECTED')}
              >
                Rejected ({rejectedCount})
              </button>
            </div>

            {/* Crop Selector */}
            {uniqueCrops.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                  Crop:
                </span>
                <select
                  value={selectedCropId}
                  onChange={(e) => setSelectedCropId(e.target.value)}
                  className="filter-select"
                  style={{ minWidth: '180px', padding: '6px 12px', fontSize: '0.85rem' }}
                >
                  <option value="ALL">All Crops ({uniqueCrops.length})</option>
                  {uniqueCrops.map(([cId, cName]) => (
                    <option key={cId} value={cId}>
                      {cName}
                    </option>
                  ))}
                </select>
                {selectedCropId !== 'ALL' && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSelectedCropId('ALL')}
                    style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Retrieving received offers from MongoDB...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon">📩</div>
            <h3>No offers received yet</h3>
            <p>
              When commercial buyers submit bids on your active crop listings, they will appear here with full price and scheduling proposals.
            </p>
            <Link to="/farmer/crops" className="btn btn-primary">
              Inspect Your Crop Listings
            </Link>
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon">🔍</div>
            <h3>No offers match the selected filters</h3>
            <p>Try selecting a different status filter or clearing the crop filter.</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setStatusFilter('ALL');
                setSelectedCropId('ALL');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="offers-list">
            {filteredOffers.map((offer) => {
              const crop = offer.cropId || {};
              const buyer = offer.buyerId || {};
              const imgUrl = getCropImg(crop);
              const totalVal = (offer.offeredPrice * offer.quantity).toLocaleString();

              return (
                <div key={offer._id} className="offer-card">
                  <div className="offer-card-top">
                    {/* Crop snippet */}
                    <div className="offer-crop-snapshot">
                      {imgUrl ? (
                        <img src={imgUrl} alt={crop.cropName} className="offer-crop-thumb" />
                      ) : (
                        <div className="offer-crop-placeholder">🌾</div>
                      )}
                      <div>
                        <h3 className="offer-crop-name">{crop.cropName || 'Produce Listing'}</h3>
                        <span className="offer-crop-meta">
                          Asking rate: ₹{crop.expectedPrice || '—'} / {crop.unit || 'kg'} • Total Crop: {crop.quantity} {crop.unit}
                        </span>
                      </div>
                    </div>

                    <span className={`offer-status-badge status-${offer.status.toLowerCase()}`}>
                      {offer.status}
                    </span>
                  </div>

                  <div className="offer-card-body">
                    <div className="offer-details-grid">
                      {/* Buyer Column */}
                      <div className="offer-col">
                        <span className="offer-col-label">Buyer Information</span>
                        <h4 className="offer-buyer-name">{buyer.name || 'Commercial Buyer'}</h4>
                        {buyer.businessName && (
                          <div className="offer-meta-item">
                            🏢 <strong>{buyer.businessName}</strong> ({buyer.businessType || 'Wholesaler'})
                          </div>
                        )}
                        {buyer.phone && (
                          <div className="offer-meta-item">
                            📞 {buyer.phone}
                          </div>
                        )}
                        {buyer.locationName && (
                          <div className="offer-meta-item">
                            📍 {buyer.locationName}
                          </div>
                        )}
                      </div>

                      {/* Offer Financials Column */}
                      <div className="offer-col">
                        <span className="offer-col-label">Bid Specifications</span>
                        <div className="bid-price-box">
                          <span className="bid-price">₹{offer.offeredPrice}</span>
                          <span className="bid-unit">/ {crop.unit || 'kg'}</span>
                        </div>
                        <div className="offer-meta-item">
                          📦 Volume: <strong>{offer.quantity.toLocaleString()} {crop.unit || 'kg'}</strong>
                        </div>
                        <div className="offer-meta-item total-bid-item">
                          💵 Total Deal Value: <strong>₹{totalVal}</strong>
                        </div>
                      </div>

                      {/* Pickup Timing Column */}
                      <div className="offer-col">
                        <span className="offer-col-label">Pickup Schedule & Message</span>
                        <div className="offer-meta-item">
                          📅 Date: <strong>{new Date(offer.pickupDate).toLocaleDateString()}</strong>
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

                  {/* Actions Footer */}
                  {offer.status === 'PENDING' && (
                    <div className="offer-card-footer">
                      <button
                        type="button"
                        id={`reject-offer-${offer._id}`}
                        className="btn btn-ghost btn-reject"
                        onClick={() => handleReject(offer._id, crop.cropName)}
                        disabled={processingId === offer._id}
                      >
                        ✕ Reject
                      </button>
                      <button
                        type="button"
                        id={`accept-offer-${offer._id}`}
                        className="btn btn-primary btn-accept"
                        onClick={() => handleAccept(offer._id, crop.cropName)}
                        disabled={processingId === offer._id}
                      >
                        {processingId === offer._id ? 'Processing...' : '✓ Accept Offer & Lock Deal'}
                      </button>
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

export default FarmerOffers;
