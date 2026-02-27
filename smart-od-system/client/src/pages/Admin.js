import React, { useState, useEffect } from 'react';
import { getAllODRequests, approveOD } from '../services/api';

export default function Admin() {
  const [adminUser, setAdminUser] = useState('admin');
  const [adminPass, setAdminPass] = useState('admin123');
  const [ods, setOds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [approvingId, setApprovingId] = useState(null);

  // Load all OD requests on mount
  useEffect(() => {
    fetchODs();
  }, []);

  const fetchODs = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await getAllODRequests();
      // Include credentials in the second request if first one failed due to auth
      if (res.error && res.error.includes('credentials')) {
        const resWithAuth = await fetch(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/all-ods?adminUser=${adminUser}&adminPass=${adminPass}`
        ).then(r => r.json());
        if (resWithAuth.ods) {
          setOds(resWithAuth.ods);
        } else {
          setMessage(`❌ ${resWithAuth.error || 'Failed to load OD requests'}`);
        }
      } else if (res.ods) {
        setOds(res.ods);
        setMessage('');
      } else {
        setMessage(`❌ ${res.error || 'Failed to load OD requests'}`);
      }
    } catch (err) {
      console.error('fetchODs error:', err);
      setMessage('❌ Failed to load OD requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (odId) => {
    setApprovingId(odId);
    try {
      const res = await approveOD({ odId, adminUser, adminPass });
      if (res.error) {
        setMessage(`❌ ${res.error}`);
      } else {
        setMessage(`✅ OD approved successfully! Token: ${res.token}`);
        // Refresh list
        await fetchODs();
      }
    } catch (err) {
      console.error('handleApprove error:', err);
      setMessage('❌ Failed to approve OD');
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="card">
      <h2>Admin Dashboard</h2>

      {/* Admin Login */}
      <div style={{ background: '#f0f8ff', padding: '16px', borderRadius: '6px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto', gap: '8px', alignItems: 'center' }}>
          <input
            placeholder="Admin Username"
            value={adminUser}
            onChange={(e) => {
              setAdminUser(e.target.value);
              setOds([]);
            }}
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
          <input
            placeholder="Admin Password"
            type="password"
            value={adminPass}
            onChange={(e) => {
              setAdminPass(e.target.value);
              setOds([]);
            }}
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
          <button
            onClick={fetchODs}
            disabled={loading}
            style={{
              padding: '8px 16px',
              backgroundColor: '#1a73e8',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div style={{
          padding: '12px',
          marginBottom: '16px',
          borderRadius: '6px',
          backgroundColor: message.includes('✅') ? '#e6fcf5' : '#ffe8e8',
          color: message.includes('✅') ? '#0f9d58' : '#d33b27',
          fontWeight: 'bold'
        }}>
          {message}
        </div>
      )}

      {/* OD Requests Table */}
      {loading ? (
        <p style={{ textAlign: 'center', color: '#666' }}>Loading OD requests...</p>
      ) : ods.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px'
          }}>
            <thead>
              <tr style={{ background: '#f7f8fb', borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Student Name</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Email</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Event College</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Created</th>
                <th style={{ padding: '12px', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {ods.map((od) => (
                <tr key={od._id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px' }}>
                    <strong>{od.student?.name || 'Unknown'}</strong>
                  </td>
                  <td style={{ padding: '12px', fontSize: '12px' }}>
                    {od.student?.email || 'N/A'}
                  </td>
                  <td style={{ padding: '12px' }}>
                    {od.eventCollege}
                    <br />
                    <span style={{ fontSize: '11px', color: '#666' }}>
                      ({od.eventCollegeCoords?.lat?.toFixed(4)}, {od.eventCollegeCoords?.lng?.toFixed(4)})
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        backgroundColor:
                          od.status === 'pending' ? '#fff0f5' :
                          od.status === 'approved' ? '#e6fcf5' :
                          '#f0f8ff',
                        color:
                          od.status === 'pending' ? '#d33b27' :
                          od.status === 'approved' ? '#0f9d58' :
                          '#1a73e8'
                      }}
                    >
                      {od.status === 'pending' && '⏳ Pending'}
                      {od.status === 'approved' && '✅ Approved'}
                      {od.status === 'reached' && '✓ Reached'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', fontSize: '12px', color: '#666' }}>
                    {new Date(od.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    {od.status === 'pending' ? (
                      <button
                        onClick={() => handleApprove(od._id)}
                        disabled={approvingId === od._id}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#0f9d58',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}
                      >
                        {approvingId === od._id ? 'Processing...' : 'Approve'}
                      </button>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#666' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p style={{ textAlign: 'center', color: '#666' }}>No OD requests found</p>
      )}

      {/* Summary */}
      {ods.length > 0 && (
        <div style={{
          marginTop: '20px',
          padding: '12px',
          background: '#f7f8fb',
          borderRadius: '6px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1a73e8' }}>
              {ods.length}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Total Requests</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ea4335' }}>
              {ods.filter(o => o.status === 'pending').length}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Pending</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#0f9d58' }}>
              {ods.filter(o => o.status === 'approved').length}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Approved</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1a73e8' }}>
              {ods.filter(o => o.status === 'reached').length}
            </div>
            <div style={{ fontSize: '12px', color: '#666' }}>Completed</div>
          </div>
        </div>
      )}
    </div>
  );
}
