import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import { calculateDistance } from '../utils/distance';

const API_SERVER = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');

const BuyerCropDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Make Offer Modal State
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerForm, setOfferForm] = useState({
    offeredPrice: '',
    quantity: '',
    pickupDate: '',
    pickupTime: 'Morning (08:00 AM - 12:00 PM)',
    message: '',
  });
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [offerError, setOfferError] = useState('');
  const [offerSuccess, setOfferSuccess] = useState('');
  const [existingPendingOffer, setExistingPendingOffer] = useState(null);

  useEffect(() => {
    const fetchCrop = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/crops/${id}`);
        if (res.data.success && res.data.crop) {
          const c = res.data.crop;
          setCrop(c);
          // Pre-populate offer form
          setOfferForm({
            offeredPrice: c.expectedPrice || '',
            quantity: c.quantity || '',
            pickupDate: c.harvestDate ? c.harvestDate.split('T')[0] : '',
            pickupTime: 'Morning (08:00 AM - 12:00 PM)',
            message: `Hi, we would like to procure ${c.quantity} ${c.unit} of your ${c.cropName} at ₹${c.expectedPrice}/${c.unit}.`,
          });

          // Check if the buyer already has a PENDING offer for this crop
          if (user && user.role === 'BUYER') {
            try {
              const offersRes = await api.get('/offers/buyer');
              if (offersRes.data.success && offersRes.data.offers) {
                const pending = offersRes.data.offers.find(
                  (o) =>
                    (o.cropId?._id === id || o.cropId === id) &&
                    o.status === 'PENDING'
                );
                setExistingPendingOffer(pending || null);
              }
            } catch (errOffers) {
              console.warn('Could not check buyer existing offers:', errOffers);
            }
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load crop details from server.');
      } finally {
        setLoading(false);
      }
    };

    fetchCrop();
  }, [id, user]);

  const handleOfferChange = (e) => {
    const { name, value } = e.target;
    setOfferForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleOpenOfferModal = () => {
    if (crop?.status !== 'ACTIVE') {
      alert(`Cannot make an offer on this crop because it is ${crop.status}.`);
      return;
    }
    setOfferError('');
    setOfferSuccess('');
    setShowOfferModal(true);
  };

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    setOfferError('');
    setOfferSuccess('');

    const nPrice = Number(offerForm.offeredPrice);
    const nQty = Number(offerForm.quantity);

    if (isNaN(nPrice) || nPrice <= 0) {
      setOfferError('Please specify an offered price greater than 0.');
      return;
    }

    if (isNaN(nQty) || nQty <= 0) {
      setOfferError('Quantity must be greater than 0.');
      return;
    }

    if (nQty > crop.quantity) {
      setOfferError(
        `Quantity cannot exceed total available crop quantity of ${crop.quantity} ${crop.unit}.`
      );
      return;
    }

    if (!offerForm.pickupDate) {
      setOfferError('Please select a preferred pickup date.');
      return;
    }

    setSubmittingOffer(true);

    try {
      const res = await api.post('/offers', {
        cropId: crop._id,
        offeredPrice: nPrice,
        quantity: nQty,
        pickupDate: offerForm.pickupDate,
        pickupTime: offerForm.pickupTime,
        message: offerForm.message,
      });

      if (res.data.success) {
        setOfferSuccess('Your offer has been submitted! The farmer has received a notification.');
        if (res.data.offer) {
          setExistingPendingOffer(res.data.offer);
        }
      }
    } catch (err) {
      setOfferError(
        err.response?.data?.message || err.message || 'Failed to submit offer. Please check your inputs.'
      );
    } finally {
      setSubmittingOffer(false);
    }
  };

  const getCropImg = (crop) => {
    if (crop?.images && crop.images.length > 0) {
      const path = crop.images[0];
      return path.startsWith('http') ? path : `${API_SERVER}${path}`;
    }
    return null;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading produce specifications from MongoDB...</p>
      </div>
    );
  }

  if (error || !crop) {
    return (
      <div className="container" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div className="alert alert-error">{error || 'Produce listing not found.'}</div>
        <Link to="/buyer/crops" className="btn btn-primary">
          ← Back to Marketplace
        </Link>
      </div>
    );
  }

  const imgUrl = getCropImg(crop);
  const distanceText = calculateDistance(
    user?.latitude,
    user?.longitude,
    crop.latitude,
    crop.longitude
  );

  const totalCalculated =
    Number(offerForm.offeredPrice || 0) * Number(offerForm.quantity || 0);

  return (
    <div className="crop-details-page">
      <div className="container">
        <div className="back-nav-bar">
          <Link to="/buyer/crops" className="back-link">
            ← Back to Marketplace Listings
          </Link>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link to="/buyer/map" className="btn btn-outline btn-sm">
              🗺️ {t('navMap')}
            </Link>
            <Link to="/buyer/offers" className="btn btn-outline btn-sm">
              📜 {t('submittedOffersTitle')}
            </Link>
          </div>
        </div>

        {/* Real Make Offer Modal */}
        {showOfferModal && (
          <div className="modal-backdrop" onClick={() => !submittingOffer && setShowOfferModal(false)}>
            <div className="modal-box modal-box-wide" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Make an Offer for {crop.cropName}</h3>
                <button
                  className="close-btn"
                  onClick={() => !submittingOffer && setShowOfferModal(false)}
                >
                  &times;
                </button>
              </div>

              {offerSuccess ? (
                <div className="modal-body">
                  <div className="alert alert-success">{offerSuccess}</div>
                  <p style={{ margin: '16px 0', color: '#576b63' }}>
                    You can track the status of this offer and negotiate deals in your Offers center.
                  </p>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowOfferModal(false)}
                    >
                      Close
                    </button>
                    <Link to="/buyer/offers" className="btn btn-primary">
                      Go to My Offers →
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitOffer}>
                  <div className="modal-body">
                    {offerError && <div className="alert alert-error">{offerError}</div>}

                    <div className="form-grid">
                      <div className="form-group">
                        <label htmlFor="offeredPrice">Offered Price per {crop.unit} (₹) *</label>
                        <input
                          id="offeredPrice"
                          name="offeredPrice"
                          type="number"
                          step="any"
                          min="0.01"
                          className="form-control"
                          placeholder="e.g. 26"
                          value={offerForm.offeredPrice}
                          onChange={handleOfferChange}
                          required
                        />
                        <small className="field-hint">
                          Farmer expected: ₹{crop.expectedPrice} / {crop.unit}
                        </small>
                      </div>

                      <div className="form-group">
                        <label htmlFor="quantity">Quantity ({crop.unit}) *</label>
                        <input
                          id="quantity"
                          name="quantity"
                          type="number"
                          step="any"
                          min="1"
                          max={crop.quantity}
                          className="form-control"
                          placeholder="e.g. 5000"
                          value={offerForm.quantity}
                          onChange={handleOfferChange}
                          required
                        />
                        <small className="field-hint">
                          Max available: {crop.quantity.toLocaleString()} {crop.unit}
                        </small>
                      </div>

                      <div className="form-group">
                        <label htmlFor="pickupDate">Preferred Pickup Date *</label>
                        <input
                          id="pickupDate"
                          name="pickupDate"
                          type="date"
                          className="form-control"
                          value={offerForm.pickupDate}
                          onChange={handleOfferChange}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="pickupTime">Preferred Pickup Window</label>
                        <select
                          id="pickupTime"
                          name="pickupTime"
                          className="form-control"
                          value={offerForm.pickupTime}
                          onChange={handleOfferChange}
                        >
                          <option value="Morning (08:00 AM - 12:00 PM)">Morning (08:00 AM - 12:00 PM)</option>
                          <option value="Afternoon (12:00 PM - 04:00 PM)">Afternoon (12:00 PM - 04:00 PM)</option>
                          <option value="Evening (04:00 PM - 08:00 PM)">Evening (04:00 PM - 08:00 PM)</option>
                          <option value="Flexible / Negotiable">Flexible / Negotiable</option>
                        </select>
                      </div>

                      <div className="form-group full-width-field">
                        <label htmlFor="message">Message / Logistics Notes to Farmer</label>
                        <textarea
                          id="message"
                          name="message"
                          rows="2"
                          className="form-control"
                          placeholder="Mention vehicle dispatch, crate requirements, or payment terms..."
                          value={offerForm.message}
                          onChange={handleOfferChange}
                        ></textarea>
                      </div>
                    </div>

                    <div className="total-offer-banner">
                      <span>Total Estimated Offer Value:</span>
                      <strong>₹{totalCalculated.toLocaleString()}</strong>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowOfferModal(false)}
                      disabled={submittingOffer}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      id="submit-offer-btn"
                      className="btn btn-primary"
                      disabled={submittingOffer}
                    >
                      {submittingOffer ? 'Sending Offer...' : 'Send Offer to Farmer'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        <div className="crop-detail-card">
          <div className="detail-grid">
            {/* Image Column */}
            <div className="detail-media-column">
              {imgUrl ? (
                <img src={imgUrl} alt={crop.cropName} className="detail-main-img" />
              ) : (
                <div className="detail-img-placeholder">
                  <span className="placeholder-icon-lg">🥦</span>
                  <p>Produce photograph verified on farm inspection</p>
                </div>
              )}

              <div className="detail-status-pill">
                Market Status:{' '}
                <span className={`status-${crop.status.toLowerCase()}`}>{crop.status}</span>
              </div>

              {/* Farmer Contact Info Card */}
              <div className="farmer-profile-snapshot">
                <h4>👨‍🌾 Farm Source & Producer</h4>
                <div className="snapshot-item">
                  <span className="snapshot-label">Farmer Name:</span>
                  <span className="snapshot-val">
                    {crop.farmerId?.name || 'Verified Regional Grower'}
                  </span>
                </div>
                <div className="snapshot-item">
                  <span className="snapshot-label">Farm Gate Location:</span>
                  <span className="snapshot-val">
                    {crop.locationName || crop.farmerId?.locationName || 'Location on record'}
                  </span>
                </div>
                <div className="snapshot-item">
                  <span className="snapshot-label">Transit Distance:</span>
                  <span
                    className={`snapshot-val ${
                      distanceText === 'Location unavailable'
                        ? 'text-muted'
                        : 'text-highlight'
                    }`}
                  >
                    📍 {distanceText}
                  </span>
                </div>
                {user && (!user.latitude || !user.longitude) && (
                  <div className="location-hint-box">
                    <small>
                      💡 Want exact km distances? Update your coordinates on your{' '}
                      <Link to="/buyer/profile">Buyer Profile</Link>.
                    </small>
                  </div>
                )}
              </div>
            </div>

            {/* Info Column */}
            <div className="detail-info-column">
              <div className="detail-category-badge">{crop.category}</div>
              <h1 className="detail-title">{crop.cropName}</h1>

              <div className="detail-price-box">
                <span className="price-big">₹{crop.expectedPrice}</span>
                <span className="price-unit">per {crop.unit}</span>
                <span className="price-tagline">Direct farm-gate benchmark rate</span>
              </div>

              <div className="specs-table">
                <div className="spec-row">
                  <span className="spec-name">Available Quantity:</span>
                  <span className="spec-val">
                    {crop.quantity.toLocaleString()} {crop.unit}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Unit of Measure:</span>
                  <span className="spec-val">{crop.unit}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Quality Grade:</span>
                  <span className="spec-val">{crop.quality}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-name">Harvest Date:</span>
                  <span className="spec-val">
                    {new Date(crop.harvestDate).toLocaleDateString()}
                  </span>
                </div>
                {crop.harvestTime && (
                  <div className="spec-row">
                    <span className="spec-name">Harvest Time Window:</span>
                    <span className="spec-val">{crop.harvestTime}</span>
                  </div>
                )}
                <div className="spec-row">
                  <span className="spec-name">On-Farm Storage:</span>
                  <span className="spec-val">
                    {crop.storageAvailable
                      ? '✅ Available (Flexible pickup window)'
                      : '❌ Not Available (Needs direct pickup upon harvest)'}
                  </span>
                </div>
              </div>

              {crop.description && (
                <div className="detail-desc-box">
                  <h4>Producer Notes & Quality Details</h4>
                  <p>{crop.description}</p>
                </div>
              )}

              {/* Action */}
              <div className="buyer-action-panel">
                {existingPendingOffer && (
                  <div className="alert alert-info" style={{ textAlign: 'left', marginBottom: '14px', borderLeft: '4px solid var(--color-primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '1.2rem' }}>📝</span>
                      <strong>Offer Already Submitted</strong>
                    </div>
                    <p style={{ margin: '4px 0 8px', fontSize: '0.9rem', color: 'var(--color-primary-dark)' }}>
                      You already have a pending offer for this crop of ₹{existingPendingOffer.offeredPrice} / {crop.unit} for {existingPendingOffer.quantity} {crop.unit}.
                    </p>
                    <Link to="/buyer/offers" className="btn btn-sm btn-outline">
                      View in My Offers →
                    </Link>
                  </div>
                )}

                {crop.status === 'ACTIVE' ? (
                  existingPendingOffer ? (
                    <button id="offer-submitted-btn" className="btn btn-outline btn-block btn-lg" disabled>
                      ✓ Offer Already Submitted (Pending Review)
                    </button>
                  ) : (
                    <button
                      id="make-offer-btn"
                      className="btn btn-primary btn-block btn-lg"
                      onClick={handleOpenOfferModal}
                    >
                      🤝 Make Offer
                    </button>
                  )
                ) : (
                  <button className="btn btn-block btn-lg" disabled>
                    Listing is {crop.status}
                  </button>
                )}
                <small className="field-hint text-center">
                  Submit transparent commercial bids directly to the grower
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyerCropDetails;
