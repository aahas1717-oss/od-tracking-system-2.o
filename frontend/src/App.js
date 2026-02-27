import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navigation from './components/Navigation';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TrackPublic from './pages/TrackPublic';
import GenerateLinkSimple from './pages/GenerateLinkSimple';
import GenerateFinal from './pages/GenerateFinal';
import ViewPublic from './pages/ViewPublic';
import ViewHistoricalDuties from './pages/ViewHistoricalDuties';
import GenerateLink from './pages/GenerateLink';
import './App.css';

/**
 * Main App Component
 * Sets up routing and providers for the entire application
 */
function App() {
  React.useEffect(() => {
    const onKeyDown = (e) => {
      // Prevent Backspace from navigating back when focus is not in an editable field
      if (e.key === 'Backspace') {
        const target = e.target;
        const tag = target && target.tagName && target.tagName.toLowerCase();
        const type = target && target.type && target.type.toLowerCase();
        const isEditable = tag === 'input' || tag === 'textarea' || target.isContentEditable;
        const inputTypes = ['text', 'email', 'password', 'search', 'tel', 'url', 'number'];
        if (!isEditable || (tag === 'input' && !inputTypes.includes(type))) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  return (
    <Router>
      <AuthProvider>
        <LocationProvider>
          <Navigation />
          <div className="App">
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/track/:token" element={<TrackPublic />} />

              {/* Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requiredRoles={['admin', 'hod']}>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute requiredRoles={['admin', 'hod', 'staff']}>
                    <ViewHistoricalDuties />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/generate"
                element={
                  <ProtectedRoute requiredRoles={['admin', 'hod', 'staff']}>
                    <GenerateLink />
                  </ProtectedRoute>
                }
              />
              <Route path="/generate-simple" element={<GenerateLinkSimple />} />
              <Route path="/generate-final" element={<GenerateFinal />} />
              <Route path="/view/:token" element={<ViewPublic />} />

              {/* Default Route */}
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/unauthorized" element={<div>Unauthorized Access</div>} />

              {/* 404 Route */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </div>
        </LocationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
