import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { trackingAPI } from '../services/api';

export default function ViewPublic() {
  const { token } = useParams();
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    trackingAPI.getTrackingDetails(token).then(res => {
      setTracking(res.data.tracking);
    }).catch(() => {}).finally(()=>setLoading(false));
  }, [token]);

  if (loading) return <div>Loading...</div>;
  if (!tracking) return <div>Not found</div>;

  const mapLink = tracking.latitude && tracking.longitude ? `https://www.google.com/maps?q=${tracking.latitude},${tracking.longitude}` : null;

  return (
    <div style={{ maxWidth:700, margin: '24px auto' }}>
      <h2>Student Tracking Details</h2>
      <p><strong>Name:</strong> {tracking.student_name}</p>
      <p><strong>Reg No:</strong> {tracking.reg_no}</p>
      <p><strong>Phone:</strong> {tracking.phone}</p>
      <p><strong>Student Email:</strong> {tracking.student_email}</p>
      <p><strong>Created At:</strong> {new Date(tracking.created_at).toLocaleString()}</p>
      {mapLink ? (
        <p>Latest Location: <a href={mapLink} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
      ) : (
        <p>No location reported yet.</p>
      )}
    </div>
  )
}
