import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="container footer-content">
        <div className="footer-brand">
          <div className="brand-logo">
            <span className="logo-icon">🌾</span>
            <span className="brand-name">
              Farm<span>Linker</span>
            </span>
          </div>
          <p className="footer-tagline">
            Bridging the gap between farmers and buyers with transparent, direct market access.
          </p>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <h4>Platform</h4>
            <Link to="/register?role=FARMER">Sell Crops</Link>
            <Link to="/register?role=BUYER">Procure Produce</Link>
            <Link to="/login">Account Login</Link>
          </div>
          <div className="footer-col">
            <h4>Security & Trust</h4>
            <span>Direct Farmer-Buyer Link</span>
            <span>Verified Credentials</span>
            <span>Zero Middlemen Markups</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <p>© {new Date().getFullYear()} FarmLinker. All rights reserved. Connecting agriculture directly.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
