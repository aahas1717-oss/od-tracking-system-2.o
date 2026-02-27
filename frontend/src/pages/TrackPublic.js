import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { trackingAPI } from '../services/api';

export default function TrackPublic() {
  const { token } = useParams();
  const [status, setStatus] = useState('idle');
  const [mapLink, setMapLink] = useState('');

  useEffect(() => {
    if (!token) return;
    let watchId = null;

    if (!navigator.geolocation) {
      setStatus('geolocation-not-supported');
      return;
    }

    setStatus('watching');
    console.log('Starting geolocation.watchPosition for token', token);
    watchId = navigator.geolocation.watchPosition(async (pos) => {
      setStatus('sending');
      try {
        const res = await trackingAPI.postTrackingLocation(token, pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
        setMapLink(res.data.mapLink || '');
        setStatus('sent');
      } catch (e) {
        console.error('Error posting location:', e);
        setStatus('error');
      }
    }, (err) => {
      console.warn('Geolocation error', err);
      setStatus(err.code === 1 ? 'permission-denied' : 'geolocation-error');
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [token]);

  return (
    <div style={{ maxWidth: 700, margin: '24px auto' }}>
      <h2>Tracking Page</h2>
      <p>Token: {token}</p>
      <p>Status: {status}</p>
      {mapLink && (
        <p>Map: <a href={mapLink} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
      )}
      {status === 'permission-denied' && <p>Please allow location access to start tracking.</p>}
    </div>
  )
}
