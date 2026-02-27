import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dutyAPI, locationAPI } from '../services/api';
import '../styles/Dashboard.css';

/**
 * Dashboard Component
 * HOD and Admin dashboard for managing duties with LIVE tracking
 */
const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout, hasRole } = useAuth();
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [linkMessage, setLinkMessage] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [liveLocations, setLiveLocations] = useState({}); // Track live locations by duty ID
  const [pollingActive, setPollingActive] = useState(true);
  const [formData, setFormData] = useState({
    staffId: '',
    dutyDate: '',
    startTime: '',
    endTime: '',
    radius: 500,
  });

  // Fetch duties on component mount
  useEffect(() => {
    if (!hasRole(['admin', 'hod'])) {
      navigate('/');
    } else {
      fetchDuties();
    }
  }, [hasRole, navigate]);

  // Setup live polling for location updates
  useEffect(() => {
    if (!pollingActive || duties.length === 0) return;

    console.log('[DASHBOARD] Starting live location polling for', duties.length, 'duties');

    // Poll every 5 seconds
    const pollInterval = setInterval(() => {
      duties.forEach((duty) => {
        fetchLatestLocation(duty.id);
      });
    }, 5000);

    // Initial fetch
    duties.forEach((duty) => {
      fetchLatestLocation(duty.id);
    });

    return () => {
      clearInterval(pollInterval);
      console.log('[DASHBOARD] Stopped polling');
    };
  }, [duties, pollingActive]);

  const fetchDuties = async () => {
    try {
      setLoading(true);
      console.log('[DASHBOARD] Fetching duties...');
      const response = await dutyAPI.getAllDuties(50, 0);
      setDuties(response.data.duties);
      console.log('[DASHBOARD] Loaded', response.data.duties.length, 'duties');
    } catch (err) {
      setError('Failed to fetch duties');
      console.error('[DASHBOARD] Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLatestLocation = async (dutyId) => {
    try {
      const response = await locationAPI.getLatestLocation(dutyId);
      if (response.data && response.data.data) {
        const location = response.data.data;
        console.log(`[DASHBOARD] Latest location for duty ${dutyId}:`, location);
        setLiveLocations((prev) => ({
          ...prev,
          [dutyId]: {
            ...location,
            fetched_at: new Date().toISOString(),
          },
        }));
      }
    } catch (err) {
      // Silent fail for location fetching (duty might not have locations yet)
      console.debug(`[DASHBOARD] No location data for duty ${dutyId}`);
    }
  };

  const handleCreateDuty = async (e) => {
    e.preventDefault();
    console.log('[DASHBOARD] Creating duty with:', formData);
    try {
      // Validate business hours
      if (formData.startTime < '09:00' || formData.endTime > '18:00') {
        setError('Duty times must be between 09:00 and 18:00');
        return;
      }
      
      const response = await dutyAPI.createDuty(
        formData.staffId,
        formData.dutyDate,
        formData.startTime,
        formData.endTime,
        formData.radius
      );
      
      console.log('[DASHBOARD] Duty created:', response.data);
      alert(`✅ Duty created!\n\nTracking Link: ${response.data.trackingLink}\n\nView Link: ${response.data.viewLink}`);

      // Add new duty to list
      setDuties([response.data.duty, ...duties]);
      setShowCreateForm(false);
      setFormData({
        staffId: '',
        dutyDate: '',
        startTime: '',
        endTime: '',
        radius: 500,
      });

      const staffLink = response.data.trackingLink || '(no link)';
      const viewLink = response.data.viewLink || '(no link)';
      setError('');
      setLinkMessage(`✅ Duty created!\n📱 Staff tracking link: ${staffLink}\n👁️ View-only link: ${viewLink}`);
    } catch (err) {
      console.error('[DASHBOARD] Create duty error:', err);
      const msg = err.response?.data?.error || 'Failed to create duty';
      setError('❌ ' + msg);
      setLinkMessage('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteDuty = async (dutyId) => {
    if (window.confirm('Are you sure you want to delete this duty?')) {
      try {
        await dutyAPI.deleteDuty(dutyId);
        setDuties(duties.filter((d) => d.id !== dutyId));
        setLiveLocations((prev) => {
          const updated = { ...prev };
          delete updated[dutyId];
          return updated;
        });
        console.log('[DASHBOARD] Duty deleted:', dutyId);
      } catch (err) {
        setError('Failed to delete duty');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="loading">⏳ Loading dashboard...</div>;
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>🎯 OD Verification Dashboard</h1>
        <div className="header-actions">
          <span className="user-info">Welcome, {user?.name} ({user?.role})</span>
          <label>
            <input 
              type="checkbox" 
              checked={pollingActive} 
              onChange={(e) => setPollingActive(e.target.checked)}
            /> 
            {' '}Live Updates
          </label>
          <button className="btn btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {error && <div className="error-message">{error}</div>}
      {linkMessage && (
        <div className="link-message" style={{ whiteSpace: 'pre-line' }}>
          {linkMessage}
        </div>
      )}

      {hasRole(['hod', 'admin']) && (
        <div className="dashboard-controls">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            {showCreateForm ? '✖️ Cancel' : '➕ Create New Duty'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/history')}
          >
            📊 View Location History
          </button>
        </div>
      )}

      {showCreateForm && (
        <div className="create-duty-form">
          <h2>Create New Duty Request</h2>
          <form onSubmit={handleCreateDuty}>
            <div className="form-row">
              <div className="form-group">
                <label>Staff ID</label>
                <input
                  type="number"
                  value={formData.staffId}
                  onChange={(e) => setFormData({ ...formData, staffId: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Duty Date</label>
                <input
                  type="date"
                  value={formData.dutyDate}
                  onChange={(e) => setFormData({ ...formData, dutyDate: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Start Time</label>
                <input
                  type="time"
                  min="09:00"
                  max="18:00"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>End Time</label>
                <input
                  type="time"
                  min="09:00"
                  max="18:00"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Geofence Radius (meters)</label>
                <input
                  type="number"
                  value={formData.radius}
                  onChange={(e) => setFormData({ ...formData, radius: e.target.value })}
                  min="100"
                  max="2000"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              ✅ Create Duty
            </button>
          </form>
        </div>
      )}

      <div className="duties-list">
        <h2>📋 Duty Requests ({duties.length}) {pollingActive && '⚡ Live'}</h2>
        {duties.length === 0 ? (
          <p className="no-data">No duties found</p>
        ) : (
          <table className="duties-table">
            <thead>
              <tr>
                <th>Staff Name</th>
                <th>Duty Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Radius</th>
                <th>Live Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {duties.map((duty) => {
                const location = liveLocations[duty.id];
                return (
                  <tr key={duty.id}>
                    <td>{duty.name}</td>
                    <td>{duty.duty_date}</td>
                    <td>{duty.start_time} - {duty.end_time}</td>
                    <td>
                      <span className={`status-badge status-${duty.status.toLowerCase()}`}>
                        {duty.status}
                      </span>
                    </td>
                    <td>{duty.radius}m</td>
                    <td>
                      {location ? (
                        <div style={{ fontSize: '12px', maxWidth: '150px' }}>
                          <div>📍 {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}</div>
                          <div>⏱️ {new Date(location.fetched_at).toLocaleTimeString()}</div>
                          <a 
                            href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#2196F3', fontSize: '11px' }}
                          >
                            Maps →
                          </a>
                        </div>
                      ) : (
                        <span style={{ color: '#999', fontSize: '12px' }}>No location yet</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn-small btn-info"
                        onClick={() => navigate(`/duty/${duty.id}`)}
                      >
                        View
                      </button>
                      {duty.status === 'PENDING' && (
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeleteDuty(duty.id)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
