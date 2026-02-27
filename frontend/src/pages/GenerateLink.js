import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dutyAPI } from '../services/api';
import '../styles/TrackDuty.css';

const GenerateLink = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    dutyDate: '',
    startTime: '',
    endTime: '',
    radius: 500,
    hodEmail: '',
    tutorEmail: '',
  });
  const [linkInfo, setLinkInfo] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const resp = await dutyAPI.createSelfDuty(
        form.dutyDate,
        form.startTime,
        form.endTime,
        form.radius,
        form.hodEmail,
        form.tutorEmail
      );
      setLinkInfo(resp.data);
    } catch (err) {
      console.error('[GenerateLink] createSelfDuty error:', err);
      const serverMsg = err.response?.data?.error || err.response?.data?.detail || err.message;
      setError(serverMsg || 'Failed to create link');
    }
  };

  return (
    <div className="generate-container">
      <h2>Generate Tracking Link</h2>
      {error && <div className="error-message">{error}</div>}
      {linkInfo ? (
        <div className="link-result">
          <p>Tracking Link:</p>
          <a href={linkInfo.trackingLink} target="_blank" rel="noreferrer">{linkInfo.trackingLink}</a>
          <p>View Link (for HOD/Tutor):</p>
          <a href={linkInfo.viewLink} target="_blank" rel="noreferrer">{linkInfo.viewLink}</a>
          <div>
            <button className="btn btn-primary" onClick={() => navigate('/history')}>Go to History</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="generate-form">
          <div className="form-group">
            <label>Duty Date</label>
            <input type="date" value={form.dutyDate} onChange={(e) => setForm({ ...form, dutyDate: e.target.value })} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Start Time</label>
              <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>End Time</label>
              <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
            </div>
          </div>

          {/* Latitude/Longitude removed: staff will provide GPS from their device when they open the tracking link */}

          <div className="form-group">
            <label>HOD Email (optional)</label>
            <input type="email" value={form.hodEmail} onChange={(e) => setForm({ ...form, hodEmail: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Tutor Email (optional)</label>
            <input type="email" value={form.tutorEmail} onChange={(e) => setForm({ ...form, tutorEmail: e.target.value })} />
          </div>

          <button className="btn btn-primary" type="submit">Generate & Send</button>
        </form>
      )}
    </div>
  );
};

export default GenerateLink;
