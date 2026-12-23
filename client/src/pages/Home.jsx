import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleStartSelling = () => {
    if (user) {
      if (user.role === 'FARMER') navigate('/farmer/dashboard');
      else navigate('/buyer/dashboard');
    } else {
      navigate('/register?role=FARMER');
    }
  };

  const handleFindCrops = () => {
    if (user) {
      if (user.role === 'BUYER') navigate('/buyer/dashboard');
      else navigate('/farmer/dashboard');
    } else {
      navigate('/register?role=BUYER');
    }
  };

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-badge">Direct Agricultural Marketplace</div>
          <h1 className="hero-title">Sell Smarter. Earn Better.</h1>
          <p className="hero-subtitle">
            Connect farmers with the right buyers at the right price.
          </p>

          <div className="hero-actions">
            <button
              id="hero-start-selling-btn"
              onClick={handleStartSelling}
              className="btn btn-primary btn-lg"
            >
              Start Selling
            </button>
            <button
              id="hero-find-crops-btn"
              onClick={handleFindCrops}
              className="btn btn-secondary btn-lg"
            >
              Find Crops
            </button>
          </div>

          <div className="hero-stats-banner">
            <div className="stat-pill">
              <span className="pill-dot"></span>
              <strong>Direct Connections</strong> No intermediaries
            </div>
            <div className="stat-pill">
              <span className="pill-dot"></span>
              <strong>Fair Pricing</strong> Real market bids
            </div>
            <div className="stat-pill">
              <span className="pill-dot"></span>
              <strong>Verified Profiles</strong> Quality assurance
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars Section */}
      <section className="pillars-section">
        <div className="container">
          <div className="section-header">
            <span className="section-subtitle">How FarmLinker Empowers Agriculture</span>
            <h2 className="section-title">Built for Farmers and Bulk Buyers Alike</h2>
          </div>

          <div className="pillars-grid">
            <div className="pillar-card">
              <div className="pillar-icon">🌱</div>
              <h3>List Your Crop</h3>
              <p>
                Showcase your harvest with transparent quantity, harvest date, and farm-gate
                pricing directly to commercial buyers looking for your exact produce.
              </p>
              <div className="pillar-highlight">Fast & Simple Listing</div>
            </div>

            <div className="pillar-card highlighted-card">
              <div className="pillar-icon">🤝</div>
              <h3>Get Matched With Buyers</h3>
              <p>
                Our targeted matching algorithm identifies verified wholesalers, food processors,
                and retail chains actively sourcing the crops you grow.
              </p>
              <div className="pillar-highlight">Real-Time Demand Matching</div>
            </div>

            <div className="pillar-card">
              <div className="pillar-icon">📈</div>
              <h3>Sell With Better Returns</h3>
              <p>
                Eliminate unnecessary middlemen commissions. Keep more of your hard-earned value
                with upfront transparent negotiations and reliable trade terms.
              </p>
              <div className="pillar-highlight">Maximized Profitability</div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Showcase Section */}
      <section className="roles-showcase-section">
        <div className="container">
          <div className="roles-grid">
            <div className="role-box farmer-box">
              <div className="role-tag">For Producers</div>
              <h3>Are You a Farmer?</h3>
              <p>
                Take control of your agricultural output. Get fair bids from verified buyers,
                manage harvest schedules, and boost your household income.
              </p>
              <ul className="role-perks">
                <li>✓ Direct access to regional & national buyers</li>
                <li>✓ Transparent demand insights before harvesting</li>
                <li>✓ Free profile & simple listing tools</li>
              </ul>
              <Link to="/register?role=FARMER" className="btn btn-primary">
                Join as a Farmer
              </Link>
            </div>

            <div className="role-box buyer-box">
              <div className="role-tag">For Commercial Buyers</div>
              <h3>Are You a Procurement Buyer?</h3>
              <p>
                Source fresh crops directly from farm gates. Save logistics overhead, guarantee
                freshness, and build long-term grower relationships.
              </p>
              <ul className="role-perks">
                <li>✓ Direct farm source traceability</li>
                <li>✓ Volume procurement & scheduled pickups</li>
                <li>✓ Competitive pricing straight from the grower</li>
              </ul>
              <Link to="/register?role=BUYER" className="btn btn-secondary">
                Join as a Buyer
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
