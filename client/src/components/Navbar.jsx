import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { language, setLanguage, t, availableLanguages } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch unread notifications count whenever user is logged in or path changes
  useEffect(() => {
    let isMounted = true;

    const checkNotifications = async () => {
      if (!user) {
        setUnreadCount(0);
        return;
      }
      try {
        const res = await api.get('/notifications');
        if (isMounted && res.data.success) {
          setUnreadCount(res.data.unreadCount || 0);
        }
      } catch (err) {
        // Silent fail for polling
      }
    };

    checkNotifications();
    const interval = setInterval(checkNotifications, 15000); // 15s refresh

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <header className="site-header">
      <div className="container header-container">
        <Link to="/" className="brand-logo" onClick={closeMobile}>
          <span className="logo-icon">🌾</span>
          <span className="brand-name">
            Farm<span>Linker</span>
          </span>
        </Link>

        {/* Hamburger button for mobile */}
        <button
          className="mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          <span className="bar"></span>
          <span className="bar"></span>
          <span className="bar"></span>
        </button>

        <nav className={`nav-menu ${mobileMenuOpen ? 'active' : ''}`}>
          <div className="nav-links">
            {/* If Farmer Logged In */}
            {user && user.role === 'FARMER' && (
              <>
                <Link
                  to="/farmer/dashboard"
                  className={`nav-link ${location.pathname === '/farmer/dashboard' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navDashboard')}
                </Link>
                <Link
                  to="/farmer/crops"
                  className={`nav-link ${location.pathname === '/farmer/crops' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navMyCrops')}
                </Link>
                <Link
                  to="/farmer/crops/add"
                  className={`nav-link ${location.pathname === '/farmer/crops/add' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navAddCrop')}
                </Link>
                <Link
                  to="/farmer/offers"
                  className={`nav-link ${location.pathname === '/farmer/offers' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navOffers')}
                </Link>
                <Link
                  to="/farmer/crops"
                  className={`nav-link ${location.pathname.startsWith('/farmer/matching') ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navBestBuyers')}
                </Link>
                <Link
                  to="/farmer/map"
                  className={`nav-link ${location.pathname === '/farmer/map' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navMap')}
                </Link>
                <Link
                  to="/farmer/deals"
                  className={`nav-link ${location.pathname === '/farmer/deals' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navDeals')}
                </Link>
                <Link
                  to="/farmer/notifications"
                  className={`nav-link nav-notification-link ${
                    location.pathname === '/farmer/notifications' ? 'active' : ''
                  }`}
                  onClick={closeMobile}
                >
                  {t('navNotifications')}
                  {unreadCount > 0 && <span className="nav-unread-pill">{unreadCount}</span>}
                </Link>
                <Link
                  to="/farmer/profile"
                  className={`nav-link ${location.pathname === '/farmer/profile' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navProfile')}
                </Link>
              </>
            )}

            {/* If Buyer Logged In */}
            {user && user.role === 'BUYER' && (
              <>
                <Link
                  to="/buyer/dashboard"
                  className={`nav-link ${location.pathname === '/buyer/dashboard' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navDashboard')}
                </Link>
                <Link
                  to="/buyer/crops"
                  className={`nav-link ${location.pathname.startsWith('/buyer/crops') ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navBrowseCrops')}
                </Link>
                <Link
                  to="/buyer/offers"
                  className={`nav-link ${location.pathname === '/buyer/offers' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navOffers')}
                </Link>
                <Link
                  to="/buyer/deals"
                  className={`nav-link ${location.pathname === '/buyer/deals' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navDeals')}
                </Link>
                <Link
                  to="/buyer/map"
                  className={`nav-link ${location.pathname === '/buyer/map' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navMap')}
                </Link>
                <Link
                  to="/buyer/notifications"
                  className={`nav-link nav-notification-link ${
                    location.pathname === '/buyer/notifications' ? 'active' : ''
                  }`}
                  onClick={closeMobile}
                >
                  {t('navNotifications')}
                  {unreadCount > 0 && <span className="nav-unread-pill">{unreadCount}</span>}
                </Link>
                <Link
                  to="/buyer/profile"
                  className={`nav-link ${location.pathname === '/buyer/profile' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navProfile')}
                </Link>
              </>
            )}

            {/* Guest Nav */}
            {!user && (
              <>
                <Link
                  to="/"
                  className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navHome')}
                </Link>
                <Link
                  to="/buyer/crops"
                  className={`nav-link ${location.pathname === '/buyer/crops' ? 'active' : ''}`}
                  onClick={closeMobile}
                >
                  {t('navMarketplace')}
                </Link>
              </>
            )}
          </div>

          <div className="nav-actions">
            {/* Global Language Selector */}
            <div className="language-selector-wrapper">
              <span className="lang-icon">🌐</span>
              <select
                id="language-switcher"
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="language-select-dropdown"
              >
                {availableLanguages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="user-nav-box">
                <span className={`role-badge ${user.role.toLowerCase()}-badge`}>
                  {user.role === 'FARMER' ? `🚜 ${t('roleFarmer')}` : `🏢 ${t('roleBuyer')}`}
                </span>
                <span className="user-greeting">{user.name.split(' ')[0]}</span>
                <button onClick={handleLogout} className="btn btn-outline btn-sm">
                  {t('navSignOut')}
                </button>
              </div>
            ) : (
              <div className="auth-nav-buttons">
                <Link to="/login" className="btn btn-ghost" onClick={closeMobile}>
                  {t('navLogin')}
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-sm"
                  onClick={closeMobile}
                >
                  {t('navRegister')}
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
