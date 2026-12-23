import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const user = await login(email, password);
      // Redirect based on role or previous location
      const redirectPath =
        location.state?.from?.pathname ||
        (user.role === 'FARMER' ? '/farmer/dashboard' : '/buyer/dashboard');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Login failed. Please check your credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (role) => {
    if (role === 'FARMER') {
      setEmail('farmer.demo@farmlinker.com');
      setPassword('password123');
    } else {
      setEmail('buyer.demo@farmlinker.com');
      setPassword('password123');
    }
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">🌾</div>
          <h2>Welcome Back</h2>
          <p>Sign in to your FarmLinker marketplace account</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            id="login-submit-btn"
            className="btn btn-primary btn-block"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="quick-fill-section">
          <p className="quick-fill-label">Quick Testing Demo Accounts:</p>
          <div className="quick-fill-buttons">
            <button
              type="button"
              className="btn btn-tag"
              onClick={() => handleQuickFill('FARMER')}
            >
              Demo Farmer
            </button>
            <button
              type="button"
              className="btn btn-tag"
              onClick={() => handleQuickFill('BUYER')}
            >
              Demo Buyer
            </button>
          </div>
        </div>

        <div className="auth-footer">
          <p>
            Don't have an account yet?{' '}
            <Link to="/register" className="auth-link">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
