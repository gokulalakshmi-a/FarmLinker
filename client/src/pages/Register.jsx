import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'BUYER' ? 'BUYER' : 'FARMER';

  const [role, setRole] = useState(initialRole);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    location: '',
    // Buyer specific
    businessName: '',
    businessType: 'Wholesaler',
    preferredCrops: '',
    capacity: '',
    pickupAvailability: false,
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const queryRole = searchParams.get('role');
    if (queryRole === 'BUYER' || queryRole === 'FARMER') {
      setRole(queryRole);
    }
  }, [searchParams]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        role,
        location: formData.location,
        locationName: formData.location,
      };

      if (role === 'BUYER') {
        payload.businessName = formData.businessName;
        payload.businessType = formData.businessType;
        payload.preferredCrops = formData.preferredCrops;
        payload.capacity = formData.capacity;
        payload.pickupAvailability = formData.pickupAvailability;
      }

      const user = await register(payload);
      if (user.role === 'FARMER') {
        navigate('/farmer/dashboard');
      } else {
        navigate('/buyer/dashboard');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Registration failed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <div className="auth-icon">🌾</div>
          <h2>Join FarmLinker</h2>
          <p>Create your direct agriculture marketplace account</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="role-selector-tabs">
          <button
            type="button"
            className={`role-tab ${role === 'FARMER' ? 'active' : ''}`}
            onClick={() => setRole('FARMER')}
          >
            <span className="role-tab-icon">🚜</span>
            <div>
              <strong>Farmer</strong>
              <small>I want to sell crops</small>
            </div>
          </button>

          <button
            type="button"
            className={`role-tab ${role === 'BUYER' ? 'active' : ''}`}
            onClick={() => setRole('BUYER')}
          >
            <span className="role-tab-icon">🏢</span>
            <div>
              <strong>Buyer</strong>
              <small>I want to buy crops in bulk</small>
            </div>
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-grid">
            {/* Common fields */}
            <div className="form-group">
              <label htmlFor="name">
                {role === 'FARMER' ? 'Full Name / Farm Owner' : 'Contact Person / Representative'} *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                className="form-control"
                placeholder={role === 'FARMER' ? 'e.g. Ramesh Patel' : 'e.g. Rahul Sharma'}
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email Address *</label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-control"
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number *</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                className="form-control"
                placeholder="e.g. +91 98765 43210"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password (min 6 characters) *</label>
              <input
                id="password"
                name="password"
                type="password"
                className="form-control"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                minLength={6}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">
                {role === 'FARMER' ? 'Farm Location (Village / District / State) *' : 'Operating City / Market / State *'}
              </label>
              <input
                id="location"
                name="location"
                type="text"
                className="form-control"
                placeholder={
                  role === 'FARMER'
                    ? 'e.g. Nashik, Maharashtra'
                    : 'e.g. APMC Market, Vashi, Navi Mumbai'
                }
                value={formData.location}
                onChange={handleChange}
                required
              />
            </div>

            {/* Buyer specific fields */}
            {role === 'BUYER' && (
              <>
                <div className="form-group">
                  <label htmlFor="businessName">Business / Company Name *</label>
                  <input
                    id="businessName"
                    name="businessName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Apex Agri Trade Pvt Ltd"
                    value={formData.businessName}
                    onChange={handleChange}
                    required={role === 'BUYER'}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="businessType">Business Type *</label>
                  <select
                    id="businessType"
                    name="businessType"
                    className="form-control"
                    value={formData.businessType}
                    onChange={handleChange}
                  >
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Retailer">Retailer / Supermarket</option>
                    <option value="Food Processor">Food Processor</option>
                    <option value="Exporter">Exporter</option>
                    <option value="Institution">Institutional Buyer / Catering</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="preferredCrops">Preferred Crops (comma separated)</label>
                  <input
                    id="preferredCrops"
                    name="preferredCrops"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Wheat, Tomato, Onion, Potato"
                    value={formData.preferredCrops}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="capacity">Procurement Capacity</label>
                  <input
                    id="capacity"
                    name="capacity"
                    type="text"
                    className="form-control"
                    placeholder="e.g. 50 MT / Month or 1000 Bags"
                    value={formData.capacity}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group full-width-field checkbox-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      name="pickupAvailability"
                      checked={formData.pickupAvailability}
                      onChange={handleChange}
                    />
                    <span>
                      <strong>Pickup Availability:</strong> We have logistics available to pick up crops directly from farm gates.
                    </span>
                  </label>
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            id="register-submit-btn"
            className="btn btn-primary btn-block btn-lg"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating Account...' : `Register as ${role === 'FARMER' ? 'Farmer' : 'Buyer'}`}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-link">
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
