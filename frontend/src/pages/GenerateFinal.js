import React, { useState } from 'react';
import { trackingAPI } from '../services/api';

export default function GenerateFinal() {
  const [studentEmail, setStudentEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [phone, setPhone] = useState('');
  const [tutorEmail, setTutorEmail] = useState('');
  const [hodEmail, setHodEmail] = useState('');
  const [link, setLink] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!studentEmail || !studentName || !regNo || !phone || !tutorEmail || !hodEmail) return alert('Please fill all fields');
    setLoading(true);
    try {
      const payload = { studentEmail, studentName, regNo, phone, tutorEmail, hodEmail };
      const res = await trackingAPI.createTrackingLink(payload);
      setLink(res.data.trackingLink || '');
      alert('Tracking link generated and emailed (Mailtrap).');
    } catch (e) {
      console.error(e);
      alert('Failed to generate link');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 700, margin: '24px auto' }}>
      <h2>Generate Tracking Link</h2>
      <div><input placeholder="Student Email" value={studentEmail} onChange={e=>setStudentEmail(e.target.value)} /></div>
      <div><input placeholder="Student Name" value={studentName} onChange={e=>setStudentName(e.target.value)} /></div>
      <div><input placeholder="Register Number" value={regNo} onChange={e=>setRegNo(e.target.value)} /></div>
      <div><input placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} /></div>
      <div><input placeholder="Tutor Email" value={tutorEmail} onChange={e=>setTutorEmail(e.target.value)} /></div>
      <div><input placeholder="HOD Email" value={hodEmail} onChange={e=>setHodEmail(e.target.value)} /></div>
      <div style={{ marginTop: 12 }}>
        <button onClick={handleGenerate} disabled={loading}>{loading? 'Generating...' : 'Generate Tracking Link'}</button>
      </div>
      {link && <div style={{ marginTop:12 }}>Tracking Link: <a href={link} target="_blank" rel="noreferrer">{link}</a></div>}
    </div>
  )
}
