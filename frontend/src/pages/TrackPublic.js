import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { trackingAPI } from '../services/api';

export default function TrackPublic() {
  const { token } = useParams();
  const [status, setStatus] = useState('idle');
  const [mapLink, setMapLink] = useState('');
  const [error, setError] = useState('');
  const [sessionData, setSessionData] = useState(null);
  const [locationCount, setLocationCount] = useState(0);
  const [lastLocation, setLastLocation] = useState(null);

  useEffect(() => {
    if (!token) {
      setError('No tracking token provided');
      return;
    }

    // Step 1: Validate session and check if active
    const validateSession = async () => {
      try {
        console.log('[TRACK] Validating session with token:', token.substring(0, 8) + '...');
        setStatus('validating');
        
        const response = await trackingAPI.getTrackingDetails(token);
        const tracking = response.data.tracking;
        
        setSessionData(tracking);
        console.log('[TRACK] Session validated:', tracking.student_name);
        
        // Check if session is still active (is_active = true)
        if (!tracking.is_active) {
          setError('This tracking session is no longer active');
          setStatus('inactive');
          return;
        }
        
        // Session is valid, request location permission
        requestLocationPermission();
      } catch (err) {
        const msg = err.response?.data?.error || 'Failed to validate session';
        console.error('[TRACK] Session validation error:', err);
        setError(msg);
        setStatus('error');
      }
    };

    // Step 2: Request browser location permission
    const requestLocationPermission = () => {
      if (!navigator.geolocation) {
        setError('Geolocation is not supported by your browser');
        setStatus('geolocation-not-supported');
        return;
      }

      console.log('[TRACK] Requesting location permission...');
      setStatus('requesting-permission');
      
      // Request permission by querying once
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          console.log('[TRACK] Location permission granted');
          startTracking(pos);
        },
        (err) => {
          console.warn('[TRACK] Location permission denied:', err);
          if (err.code === 1) {
            setError('Location permission required. Please enable location access in your browser settings.');
            setStatus('permission-denied');
          } else if (err.code === 2) {
            setError('Unable to retrieve your location. Please check your device settings.');
            setStatus('geolocation-error');
          } else {
            setError('Location access timeout. Please try again.');
            setStatus('timeout');
          }
        },
        { 
          enableHighAccuracy: true, 
          maximumAge: 0, 
          timeout: 10000 
        }
      );
    };

    // Step 3: Start continuous location tracking
    const startTracking = (initialPos) => {
      let watchId = null;
      
      setStatus('tracking');
      console.log('[TRACK] Starting continuous location tracking...');

      // Send initial location
      sendLocationUpdate(initialPos.coords);

      // Setup watch position to get updates every 5 seconds
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          console.log('[TRACK] Position update:', pos.coords.latitude, pos.coords.longitude);
          sendLocationUpdate(pos.coords);
        },
        (err) => {
          console.error('[TRACK] Tracking error:', err);
          if (err.code === 1) {
            setStatus('permission-lost');
            setError('Location permission was withdrawn. Tracking stopped.');
          } else {
            setStatus('tracking-error');
            setError('Error during tracking: ' + err.message);
          }
        },
        { 
          enableHighAccuracy: true, 
          maximumAge: 0, 
          timeout: 10000 
        }
      );

      // Cleanup function
      return () => {
        if (watchId !== null) {
          console.log('[TRACK] Clearing watch position');
          navigator.geolocation.clearWatch(watchId);
        }
      };
    };

    // Step 4: Send location to backend every time position updates
    const sendLocationUpdate = async (coords) => {
      try {
        const { latitude, longitude, accuracy } = coords;
        console.log(`[TRACK] Sending location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}, accuracy: ${accuracy.toFixed(1)}m`);
        
        setStatus('sending');
        const res = await trackingAPI.postTrackingLocation(token, latitude, longitude, accuracy);
        
        if (res.data.success) {
          setMapLink(res.data.mapLink || '');
          setLastLocation({ latitude, longitude, accuracy, timestamp: new Date().toISOString() });
          setLocationCount(prev => prev + 1);
          setStatus('tracking');
          console.log('[TRACK] Location sent successfully');
        }
      } catch (err) {
        console.error('[TRACK] Error sending location:', err);
        setStatus('error');
        setError('Failed to send location to server');
      }
    };

    // Initialize session validation
    validateSession();

    // Cleanup
    return () => {
      console.log('[TRACK] Component cleanup');
    };
  }, [token]);

  return (
    <div style={{ maxWidth: 800, margin: '24px auto', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>📍 Student Tracking</h1>
      
      {sessionData && (
        <div style={{ padding: '15px', background: '#f0f8ff', borderRadius: '8px', marginBottom: '20px' }}>
          <h3>Student Information</h3>
          <p><strong>Name:</strong> {sessionData.student_name}</p>
          <p><strong>Registration No:</strong> {sessionData.reg_no}</p>
          <p><strong>Email:</strong> {sessionData.student_email}</p>
          <p><strong>Phone:</strong> {sessionData.phone}</p>
        </div>
      )}

      <div style={{ padding: '15px', background: '#f5f5f5', borderRadius: '8px', marginBottom: '20px' }}>
        <h3>Tracking Status</h3>
        <p>
          <strong>Status:</strong> <span style={{ 
            color: status === 'tracking' ? 'green' : status === 'error' ? 'red' : 'orange'
          }}>
            {status === 'idle' && '⏳ Initializing...'}
            {status === 'validating' && '🔍 Validating session...'}
            {status === 'requesting-permission' && '📍 Requesting location permission...'}
            {status === 'tracking' && '✅ Tracking active'}
            {status === 'sending' && '📤 Sending location...'}
            {status === 'permission-denied' && '❌ Permission denied'}
            {status === 'error' && '❌ Error'}
            {status === 'inactive' && '⏹️ Session inactive'}
            {status === 'geolocation-not-supported' && '⚠️ Geolocation not supported'}
            {status === 'permission-lost' && '⚠️ Permission lost'}
            {status === 'tracking-error' && '⚠️ Tracking error'}
          </span>
        </p>
        
        {locationCount > 0 && (
          <p><strong>Locations sent:</strong> {locationCount}</p>
        )}
        
        {lastLocation && (
          <div style={{ marginTop: '10px', padding: '10px', background: '#fff', borderRadius: '4px' }}>
            <p><strong>Latest Location:</strong></p>
            <p>Latitude: {lastLocation.latitude.toFixed(6)}</p>
            <p>Longitude: {lastLocation.longitude.toFixed(6)}</p>
            <p>Accuracy: ±{lastLocation.accuracy.toFixed(1)}m</p>
            <p>Time: {new Date(lastLocation.timestamp).toLocaleTimeString()}</p>
          </div>
        )}
      </div>

      {mapLink && (
        <div style={{ padding: '15px', background: '#e8f5e9', borderRadius: '8px', marginBottom: '20px' }}>
          <p><strong>View Location:</strong></p>
          <a href={mapLink} target="_blank" rel="noreferrer" style={{ color: '#2196F3', textDecoration: 'none' }}>
            🗺️ Open in Google Maps
          </a>
        </div>
      )}

      {error && (
        <div style={{ padding: '15px', background: '#ffebee', borderRadius: '8px', marginBottom: '20px', color: '#c62828' }}>
          <strong>⚠️ Alert:</strong> {error}
        </div>
      )}

      <div style={{ padding: '15px', background: '#fff3e0', borderRadius: '8px', fontSize: '14px' }}>
        <p><strong>Note:</strong> Keep this page open while tracking. Your location will be sent every 5 seconds.</p>
        <p>If you don't see "Tracking active" status, please check your browser's location permission settings.</p>
      </div>
    </div>
  );
}
