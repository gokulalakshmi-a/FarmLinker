import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';

const NotificationsPage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError('Failed to retrieve notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const handleViewDetails = async (n) => {
    if (!n.read) {
      await handleMarkAsRead(n._id);
    }
    navigate(getTargetLink(n));
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'OFFER_RECEIVED':
        return '📩';
      case 'OFFER_ACCEPTED':
        return '🎉';
      case 'OFFER_REJECTED':
        return '❌';
      case 'DEAL_CREATED':
      case 'DEAL_UPDATED':
        return '🤝';
      default:
        return '🔔';
    }
  };

  const getTargetLink = (n) => {
    const isFarmer = user?.role === 'FARMER';
    if (n.type === 'OFFER_RECEIVED' || n.type === 'OFFER_REJECTED') {
      return isFarmer ? '/farmer/offers' : '/buyer/offers';
    }
    if (n.type === 'OFFER_ACCEPTED' || n.type === 'DEAL_CREATED' || n.type === 'DEAL_UPDATED') {
      return isFarmer ? '/farmer/deals' : '/buyer/deals';
    }
    return isFarmer ? '/farmer/dashboard' : '/buyer/dashboard';
  };

  return (
    <div className="notifications-page">
      <div className="container">
        <div className="page-header-row">
          <div>
            <span className={`role-indicator-tag ${user?.role === 'BUYER' ? 'buyer-tag' : ''}`}>
              🔔 {t('roleRealTimeActivity')}
            </span>
            <h1 className="page-main-title">{t('notificationsCenter')}</h1>
            <p className="page-subtitle">
              Instant alerts for bids, deal status updates, and transaction confirmations
            </p>
          </div>

          <div className="header-action-links">
            {unreadCount > 0 && (
              <button
                type="button"
                id="mark-all-read-btn"
                className="btn btn-outline btn-sm"
                onClick={handleMarkAllAsRead}
              >
                ✓ {t('markAllAsRead')} ({unreadCount})
              </button>
            )}
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>{t('actionLoading')}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="empty-state-box">
            <div className="empty-icon">🔕</div>
            <h3>{t('noNotifications')}</h3>
            <p>You will receive live updates when buyers make bids, offers are accepted, or deal terms change.</p>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`notification-item ${n.read ? 'item-read' : 'item-unread'}`}
              >
                <div className="notification-icon-box">
                  {getNotificationIcon(n.type)}
                </div>

                <div className="notification-content">
                  <div className="notification-top-row">
                    <h4 className="notification-title">{n.title}</h4>
                    <span className="notification-time">
                      {new Date(n.createdAt).toLocaleDateString()} at{' '}
                      {new Date(n.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="notification-message">{n.message}</p>

                  <div className="notification-actions-row">
                    <button
                      type="button"
                      className="link-sm"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        color: 'var(--color-primary)',
                        fontWeight: 600,
                        textDecoration: 'none',
                        fontSize: '0.88rem',
                      }}
                      onClick={() => handleViewDetails(n)}
                    >
                      {t('viewDetailsArrow')}
                    </button>

                    {!n.read && (
                      <button
                        type="button"
                        className="btn-mark-read"
                        onClick={() => handleMarkAsRead(n._id)}
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
