import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import FarmerDashboard from './pages/FarmerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import FarmerProfile from './pages/FarmerProfile';
import BuyerProfile from './pages/BuyerProfile';

// Crop Listing & Marketplace Pages
import FarmerAddCrop from './pages/FarmerAddCrop';
import FarmerMyCrops from './pages/FarmerMyCrops';
import FarmerCropDetails from './pages/FarmerCropDetails';
import FarmerEditCrop from './pages/FarmerEditCrop';
import BuyerMarketplace from './pages/BuyerMarketplace';
import BuyerCropDetails from './pages/BuyerCropDetails';

// Phase 3: Offers, Deals & Notifications
import FarmerOffers from './pages/FarmerOffers';
import BuyerOffers from './pages/BuyerOffers';
import FarmerDeals from './pages/FarmerDeals';
import BuyerDeals from './pages/BuyerDeals';
import NotificationsPage from './pages/NotificationsPage';
import FarmerMatching from './pages/FarmerMatching';
import FarmerMap from './pages/FarmerMap';
import BuyerMap from './pages/BuyerMap';

function App() {
  return (
    <div className="app-layout">
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Farmer Protected Routes */}
          <Route
            path="/farmer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/crops"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerMyCrops />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/crops/add"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerAddCrop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/crops/:id"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerCropDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/crops/edit/:id"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerEditCrop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/offers"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerOffers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/matching/:cropId"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerMatching />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/map"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerMap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/deals"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerDeals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/notifications"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/profile"
            element={
              <ProtectedRoute allowedRoles={['FARMER']}>
                <FarmerProfile />
              </ProtectedRoute>
            }
          />

          {/* Buyer Protected Routes */}
          <Route
            path="/buyer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/crops"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerMarketplace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/crops/:id"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerCropDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/offers"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerOffers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/deals"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerDeals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/map"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerMap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/notifications"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer/profile"
            element={
              <ProtectedRoute allowedRoles={['BUYER']}>
                <BuyerProfile />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;
