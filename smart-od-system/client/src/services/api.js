// API configuration with fallback to localhost for development
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

console.log(`[API] Using API_BASE: ${API_BASE}`);

// Safe JSON parsing with error handling
async function safeJson(res) {
  try {
    const text = await res.text();
    if (!text) return { error: 'Empty response' };
    try {
      return JSON.parse(text);
    } catch (parseErr) {
      console.error('JSON parse error:', parseErr, 'Response:', text);
      return { error: 'Invalid response format', raw: text };
    }
  } catch (err) {
    console.error('Response reading error:', err);
    return { error: 'Failed to read response' };
  }
}

// Apply for OD with automatic location
export async function applyOD(payload) {
  try {
    const res = await fetch(`${API_BASE}/apply-od`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res);
    if (!res.ok) {
      return { error: data.error || 'Failed to apply OD' };
    }
    return data;
  } catch (err) {
    console.error('applyOD error:', err);
    return { error: 'Network error. Please check your connection.' };
  }
}

// Get all OD requests (admin)
export async function getAllODRequests() {
  try {
    const res = await fetch(`${API_BASE}/all-ods`);
    return safeJson(res);
  } catch (err) {
    console.error('getAllODRequests error:', err);
    return { error: 'Failed to fetch OD requests' };
  }
}

// Approve OD request
export async function approveOD(payload) {
  try {
    const res = await fetch(`${API_BASE}/approve-od`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res);
    if (!res.ok) {
      return { error: data.error || 'Failed to approve OD' };
    }
    return data;
  } catch (err) {
    console.error('approveOD error:', err);
    return { error: 'Network error' };
  }
}

// Get tracking page info
export async function getTrack(token) {
  try {
    const res = await fetch(`${API_BASE}/track/${token}`);
    const data = await safeJson(res);
    if (!res.ok) {
      return { error: data.error || 'Invalid token' };
    }
    return data;
  } catch (err) {
    console.error('getTrack error:', err);
    return { error: 'Failed to fetch track info' };
  }
}

// Update location with abort timeout
export async function updateLocation(payload) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${API_BASE}/update-location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    const data = await safeJson(res);
    if (!res.ok) {
      return { error: data.error || 'Failed to update location' };
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('updateLocation timeout');
      return { error: 'Request timeout' };
    }
    console.error('updateLocation error:', err);
    return { error: 'Network error' };
  }
}

// Get location history
export async function getLocationHistory(studentId) {
  try {
    const res = await fetch(`${API_BASE}/location-history/${studentId}`);
    const data = await safeJson(res);
    if (!res.ok) {
      return { error: data.error || 'Failed to fetch location history' };
    }
    return data;
  } catch (err) {
    console.error('getLocationHistory error:', err);
    return { error: 'Failed to fetch data' };
  }
}

// Get biometric history
export async function getBiometricHistory(studentId) {
  try {
    const res = await fetch(`${API_BASE}/biometric-history/${studentId}`);
    return safeJson(res);
  } catch (err) {
    console.error('getBiometricHistory error:', err);
    return { error: 'Failed to fetch biometric history' };
  }
}

// Get suspicious activity
export async function getSuspiciousActivity(studentId) {
  try {
    const res = await fetch(`${API_BASE}/suspicious-activity/${studentId}`);
    return safeJson(res);
  } catch (err) {
    console.error('getSuspiciousActivity error:', err);
    return { error: 'Failed to fetch suspicious activity' };
  }
}

// WebAuthn registration options
export async function getWebAuthnRegistrationOptions(studentId) {
  try {
    const res = await fetch(`${API_BASE}/webauthn/register/options`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId })
    });
    return safeJson(res);
  } catch (err) {
    console.error('getWebAuthnRegistrationOptions error:', err);
    return { error: 'Failed to get registration options' };
  }
}

// Verify WebAuthn registration
export async function verifyWebAuthnRegistration(studentId, attestation) {
  try {
    const res = await fetch(`${API_BASE}/webauthn/register/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, attestation })
    });
    return safeJson(res);
  } catch (err) {
    console.error('verifyWebAuthnRegistration error:', err);
    return { error: 'Verification failed' };
  }
}

// WebAuthn authentication options
export async function getWebAuthnAuthenticationOptions(studentId) {
  try {
    const res = await fetch(`${API_BASE}/webauthn/auth/options`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId })
    });
    return safeJson(res);
  } catch (err) {
    console.error('getWebAuthnAuthenticationOptions error:', err);
    return { error: 'Failed to get authentication options' };
  }
}

// Verify WebAuthn authentication
export async function verifyWebAuthnAuthentication(studentId, assertion) {
  try {
    const res = await fetch(`${API_BASE}/webauthn/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, assertion })
    });
    return safeJson(res);
  } catch (err) {
    console.error('verifyWebAuthnAuthentication error:', err);
    return { error: 'Authentication failed' };
  }
}
