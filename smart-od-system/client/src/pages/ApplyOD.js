import React, { useState, useEffect } from 'react';
import { applyOD } from '../services/api';

export default function ApplyOD() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    classTutorEmail: '',
    hodEmail: '',
    eventCollege: ''
  });
  const [userLat, setUserLat] = useState(null);
  const [userLng, setUserLng] = useState(null);
  const [locationStatus, setLocationStatus] = useState('requesting');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Request geolocation on component mount
  useEffect(() => {
    const requestLocation = () => {
      if (!navigator.geolocation) {
        setLocationStatus('unsupported');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLat(position.coords.latitude);
          setUserLng(position.coords.longitude);
          setLocationStatus('captured');
          setMessage('');
        },
        (error) => {
          console.error('Geolocation error:', error);
          if (error.code === 1) {
            setLocationStatus('denied');
          } else if (error.code === 2) {
            setLocationStatus('unavailable');
          } else if (error.code === 3) {
            setLocationStatus('timeout');
          }
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    };

    requestLocation();
  }, []);

  const submit = async (e) => {
    e.preventDefault();

    // Validate location was captured
    if (userLat === null || userLng === null) {
      setMessage('❌ Location permission denied or unavailable. Please enable location in your browser settings.');
      return;
    }

    // Validate required fields
    if (!form.name.trim() || !form.email.trim() || !form.eventCollege.trim()) {
      setMessage('❌ Please fill in all required fields (Name, Email, Event College)');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email.trim())) {
      setMessage('❌ Please enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        classTutorEmail: form.classTutorEmail.trim(),
        hodEmail: form.hodEmail.trim(),
        eventCollege: form.eventCollege.trim(),
        eventLat: userLat,
        eventLng: userLng
      };

      const res = await applyOD(payload);
      if (res.error) {
        setMessage(`❌ ${res.error}`);
      } else {
        setMessage(`✅ OD applied successfully! OD ID: ${res.od?._id || 'Generated'}`);
        // Reset form
        setForm({
          name: '',
          email: '',
          classTutorEmail: '',
          hodEmail: '',
          eventCollege: ''
        });
      }
    } catch (err) {
      console.error('Submit error:', err);
      setMessage('❌ Unable to submit OD. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h2>Apply for OD (On Duty)</h2>

      {/* Location Status Display */}
      <div style={{
        padding: '12px',
        marginBottom: '16px',
        borderRadius: '6px',
        backgroundColor: locationStatus === 'captured' ? '#e6fcf5' : '#ffe8e8',
        borderLeft: `4px solid ${locationStatus === 'captured' ? '#0f9d58' : '#d33b27'}`
      }}>
        {locationStatus === 'captured' && (
          <div style={{ color: '#0f9d58', fontWeight: 'bold' }}>
            ✅ Location captured ({userLat?.toFixed(6)}, {userLng?.toFixed(6)})
          </div>
        )}
        {locationStatus === 'denied' && (
          <div style={{ color: '#d33b27', fontWeight: 'bold' }}>
            ❌ Location permission denied. Enable location in browser settings to proceed.
          </div>
        )}
        {locationStatus === 'unavailable' && (
          <div style={{ color: '#d33b27', fontWeight: 'bold' }}>
            ❌ Location unavailable. Check your GPS permissions.
          </div>
        )}
        {locationStatus === 'timeout' && (
          <div style={{ color: '#d33b27', fontWeight: 'bold' }}>
            ❌ Location request timed out. Please try again.
          </div>
        )}
        {locationStatus === 'unsupported' && (
          <div style={{ color: '#d33b27', fontWeight: 'bold' }}>
            ❌ Geolocation not supported by this browser.
          </div>
        )}
        {locationStatus === 'requesting' && (
          <div style={{ color: '#ea4335' }}>
            🔍 Requesting location permission...
          </div>
        )}
      </div>

      <form onSubmit={submit}>
        <div style={{ marginBottom: '12px' }}>
          <input
            placeholder="Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
          />
        </div>

        <div style={{ marginBottom: '12px' }}>
          <input
            type="email"
            placeholder="Email Address *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
          />
        </div>

        <div style={{ marginBottom: '12px' }}>
          <input
            type="email"
            placeholder="Class Tutor Email (optional)"
            value={form.classTutorEmail}
            onChange={(e) => setForm({ ...form, classTutorEmail: e.target.value })}
            style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
          />
        </div>

        <div style={{ marginBottom: '12px' }}>
          <input
            type="email"
            placeholder="HOD Email (optional)"
            value={form.hodEmail}
            onChange={(e) => setForm({ ...form, hodEmail: e.target.value })}
            style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
          />
        </div>

        <div style={{ marginBottom: '12px' }}>
          <input
            placeholder="Event College Name *"
            value={form.eventCollege}
            onChange={(e) => setForm({ ...form, eventCollege: e.target.value })}
            required
            style={{ width: '100%', padding: '8px', marginBottom: '8px' }}
          />
        </div>

        <button
          type="submit"
          disabled={submitting || userLat === null || userLng === null}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: (userLat === null || userLng === null) ? '#ccc' : '#1a73e8',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: (userLat === null || userLng === null) ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            fontSize: '16px'
          }}
        >
          {submitting ? 'Submitting...' : 'Apply for OD'}
        </button>
      </form>

      {message && (
        <div style={{
          marginTop: '16px',
          padding: '12px',
          borderRadius: '6px',
          backgroundColor: message.includes('✅') ? '#e6fcf5' : '#ffe8e8',
          color: message.includes('✅') ? '#0f9d58' : '#d33b27',
          fontWeight: 'bold'
        }}>
          {message}
        </div>
      )}
    </div>
  );
}
