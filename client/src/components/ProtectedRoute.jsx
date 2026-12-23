import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your farm dashboard...</p>
      </div>
    );
  }

  if (!user) {
    // Redirect to login preserving requested location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role restrictions
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Prevent cross-role access (e.g., farmer trying to access buyer routes or vice versa)
    if (user.role === 'FARMER') {
      return <Navigate to="/farmer/dashboard" replace />;
    } else if (user.role === 'BUYER') {
      return <Navigate to="/buyer/dashboard" replace />;
    } else {
      return <Navigate to="/" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
