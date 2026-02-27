import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getTrack, updateLocation, getWebAuthnAuthenticationOptions, verifyWebAuthnAuthentication } from '../services/api';
import { startAuthentication } from '@simplewebauthn/browser';

// Robust Track component: requests permission explicitly, starts high-accuracy watchPosition,
// sends updates to server, handles errors, and stops tracking on unload.
export default function Track({ token }) {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const watchIdRef = useRef(null);
  const [od, setOd] = useState(null);
  const [status, setStatus] = useState('initializing');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [distance, setDistance] = useState(null);
  const [insideRadius, setInsideRadius] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [isSuspicious, setIsSuspicious] = useState(false);
  const [verifyingBiometric, setVerifyingBiometric] = useState(false);

  useEffect(() => {
    let mounted = true;

    const startWatch = async (urlToken) => {
      console.debug('Starting geolocation watch for token', urlToken);
      if (!navigator.geolocation) {
        setStatus('unsupported');
        console.error('Geolocation not supported by browser');
        return;
      }

      const options = { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 };

      const id = navigator.geolocation.watchPosition(async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const accuracy = pos.coords.accuracy;
          console.debug('Position update', { lat, lng, accuracy });

          setCoords({ lat, lng });
          setLastUpdated(new Date().toISOString());

          if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
          else markerRef.current = L.marker([lat, lng]).addTo(mapRef.current).bindPopup('You');
          mapRef.current.setView([lat, lng]);

          // send to backend
          try {
            const res = await updateLocation({ token: urlToken, lat, lng, accuracy });
            console.debug('Server update response', res);
            if (res) {
              if (res.distance != null) setDistance(res.distance);
              if (res.insideRadius != null) setInsideRadius(Boolean(res.insideRadius));
              if (res.isSuspicious != null) setIsSuspicious(Boolean(res.isSuspicious));
            }
          } catch (err) {
            console.error('Failed to send location to server', err);
            setStatus('network-error');
          }

          if (mounted) setStatus('tracking');
        } catch (err) {
          console.error('Error handling position update', err);
        }
      }, (err) => {
        console.error('watchPosition error', err);
        if (err.code === 1) setStatus('permission-denied');
        else if (err.code === 2) setStatus('position-unavailable');
        else if (err.code === 3) setStatus('timeout');
      }, options);

      watchIdRef.current = id;
    };

    const init = async () => {
      const urlToken = token || new URLSearchParams(window.location.search).get('token');
      if (!urlToken) { setStatus('no-token'); console.error('No token in query'); return; }

      try {
        const res = await getTrack(urlToken);
        if (res && res.od) {
          setOd(res.od);
        } else {
          console.error('Invalid token or track fetch failed', res);
          setStatus('invalid-token');
          return;
        }

        const lat0 = res.od.eventCollegeCoords?.lat || 0;
        const lng0 = res.od.eventCollegeCoords?.lng || 0;
        mapRef.current = L.map('map', { zoomControl: true }).setView([lat0, lng0], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(mapRef.current);
        if (lat0 && lng0) L.marker([lat0, lng0]).addTo(mapRef.current).bindPopup('Event College').openPopup();

        // Force a permission prompt and start watch
        if (!navigator.geolocation) {
          setStatus('unsupported');
          return;
        }

        navigator.geolocation.getCurrentPosition(async (pos) => {
          console.debug('Initial getCurrentPosition success', pos.coords);
          const lat = pos.coords.latitude; const lng = pos.coords.longitude;
          markerRef.current = L.marker([lat, lng]).addTo(mapRef.current).bindPopup('You').openPopup();
          mapRef.current.setView([lat, lng]);
          await startWatch(urlToken);
        }, (err) => {
          console.error('Initial getCurrentPosition error', err);
          if (err.code === 1) setStatus('permission-denied');
          else if (err.code === 2) setStatus('position-unavailable');
          else if (err.code === 3) setStatus('timeout');
        }, { enableHighAccuracy: true, timeout: 15000 });

      } catch (err) {
        console.error('Init tracking failed', err);
        setStatus('init-error');
      }
    };

    init();

    const onUnload = () => {
      console.debug('Cleaning up watch on unload');
      if (watchIdRef.current !== null && navigator.geolocation && navigator.geolocation.clearWatch) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };

    window.addEventListener('beforeunload', onUnload);

    return () => {
      mounted = false;
      window.removeEventListener('beforeunload', onUnload);
      if (watchIdRef.current !== null && navigator.geolocation && navigator.geolocation.clearWatch) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (mapRef.current) mapRef.current.remove();
    };
  }, [token]);

  // WebAuthn biometric verification handler
  const handleBiometricVerification = async () => {
    if (!od || !od.student) return;
    setVerifyingBiometric(true);
    try {
      // Get authentication options from server
      const optionsRes = await getWebAuthnAuthenticationOptions(od.student._id);
      if (!optionsRes || optionsRes.error) {
        alert('Failed to get biometric authentication options');
        setVerifyingBiometric(false);
        return;
      }

      // Prompt user for biometric verification
      const assertion = await startAuthentication(optionsRes);
      console.debug('WebAuthn assertion:', assertion);

      // Verify with server
      const verifyRes = await verifyWebAuthnAuthentication(od.student._id, assertion);
      if (verifyRes && verifyRes.verified) {
        setBiometricVerified(true);
        alert('✓ Biometric verification successful!');
      } else {
        alert('✗ Biometric verification failed');
        // Stop tracking on failed biometric verification
        if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
        setStatus('biometric-failed');
      }
    } catch (err) {
      console.error('Biometric verification error:', err);
      alert(`Biometric verification error: ${err.message || 'Unknown error'}`);
    }
    setVerifyingBiometric(false);
  };

  return (
    <div className="card">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
        <h2 style={{margin:0}}>Live Tracking</h2>
        <div>
          <span className={`status ${status === 'tracking' ? 'tracking':''}`}>{status}</span>
        </div>
      </div>

      {status === 'no-token' && <p className="center">No token provided in query</p>}
      {status === 'invalid-token' && <p className="center">Invalid token</p>}
      {status === 'unsupported' && <p className="center">Geolocation is not supported by your browser.</p>}
      {status === 'permission-denied' && <p className="center">Location permission denied. Please allow location access to start tracking.</p>}
      {status === 'position-unavailable' && <p className="center">Position unavailable. Check device GPS.</p>}
      {status === 'timeout' && <p className="center">Location request timed out. Try again.</p>}
      {status === 'network-error' && <p className="center">Network error sending location to server.</p>}
      {status === 'biometric-failed' && <p className="center" style={{color:'#d33b27',fontWeight:'bold'}}>⚠️ Biometric verification failed - tracking stopped</p>}

      <div id="map" style={{height:'300px',marginBottom:12}}></div>

      {od && (
        <div style={{marginTop:12}}>
          <div style={{marginBottom:12}}>
            <div><strong>Student:</strong> {od.student.name}</div>
            <div><strong>Event:</strong> {od.eventCollege}</div>
          </div>

          <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
            {biometricVerified ? (
              <span className="badge" style={{backgroundColor:'#0f9d58'}}>✓ Biometric Verified</span>
            ) : (
              <button onClick={handleBiometricVerification} disabled={verifyingBiometric} style={{padding:'8px 16px',borderRadius:4,border:'none',backgroundColor:'#1a73e8',color:'#fff',cursor:'pointer',fontSize:'14px'}}>
                {verifyingBiometric ? 'Verifying...' : '🔐 Verify Biometric'}
              </button>
            )}
            {isSuspicious && (
              <span className="badge" style={{backgroundColor:'#d33b27',color:'#fff'}}>⚠️ Suspicious Activity</span>
            )}
            {insideRadius ? (
              <span className="badge" style={{backgroundColor:'#0f9d58'}}>✓ Inside Campus Radius</span>
            ) : (
              <span className="badge" style={{backgroundColor:'#ea4335'}}>Outside Campus Radius</span>
            )}
          </div>

          <div style={{fontSize:'14px',color:'#666'}}>
            <div>📍 Lat: {coords.lat ? coords.lat.toFixed(6) : '—'}</div>
            <div>📍 Lng: {coords.lng ? coords.lng.toFixed(6) : '—'}</div>
            <div>📏 Distance: {distance != null ? `${distance.toFixed(2)} m` : '—'}</div>
            <div>⏱️ Updated: {lastUpdated ? new Date(lastUpdated).toLocaleString() : '—'}</div>
          </div>
        </div>
      )}
    </div>
  );
}
