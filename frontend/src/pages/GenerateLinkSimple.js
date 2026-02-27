import React, { useState } from 'react';
import { trackingAPI } from '../services/api';

export default function GenerateLinkSimple() {
  const [studentEmail, setStudentEmail] = useState('');
  const [tutorEmail, setTutorEmail] = useState('');
  const [hodEmail, setHodEmail] = useState('');
  const [link, setLink] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await trackingAPI.createTrackingLink(studentEmail, tutorEmail, hodEmail);
      setLink(res.data.trackingLink || '');
    } catch (e) {
      alert('Failed to create link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: '24px auto' }}>
      <h2>Generate Tracking Link (Demo)</h2>
      <div>
        <input placeholder="Student Email" value={studentEmail} onChange={(e)=>setStudentEmail(e.target.value)} />
      </div>
      <div>
        <input placeholder="Tutor Email" value={tutorEmail} onChange={(e)=>setTutorEmail(e.target.value)} />
      </div>
      <div>
        <input placeholder="HOD Email" value={hodEmail} onChange={(e)=>setHodEmail(e.target.value)} />
      </div>
      <div style={{ marginTop: 12 }}>
        <button onClick={handleGenerate} disabled={loading}>Generate Tracking Link</button>
      </div>
      {link && (
        <div style={{ marginTop: 12 }}>
          <strong>Tracking Link (also emailed):</strong>
          <div><a href={link} target="_blank" rel="noreferrer">{link}</a></div>
        </div>
      )}
    </div>
  )
}
