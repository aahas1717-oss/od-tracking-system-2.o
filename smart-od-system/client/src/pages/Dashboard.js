import React, { useState, useEffect } from 'react';
import { getLocationHistory, getBiometricHistory, getSuspiciousActivity } from '../services/api';

export default function Dashboard() {
  const [studentId, setStudentId] = useState('');
  const [history, setHistory] = useState([]);
  const [biometricHistory, setBiometricHistory] = useState([]);
  const [suspiciousActivity, setSuspiciousActivity] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ totalDistance: 0, timeInsideRadius: '0 mins', recordCount: 0, suspiciousCount: 0 });
  const [activeTab, setActiveTab] = useState('location');

  const fetchHistory = async (e) => {
    e.preventDefault();
    if (!studentId.trim()) { setError('Enter student ID'); return; }
    setLoading(true);
    setError('');
    try {
      const [locRes, bioRes, susRes] = await Promise.all([
        getLocationHistory(studentId),
        getBiometricHistory(studentId),
        getSuspiciousActivity(studentId)
      ]);

      if (locRes && locRes.logs) {
        setHistory(locRes.logs);
        computeStats(locRes.logs, susRes?.logs || []);
        console.debug('Fetched', locRes.logs.length, 'location records');
      } else {
        setError('No records found or invalid student ID');
        setHistory([]);
      }

      if (bioRes && bioRes.logs) {
        setBiometricHistory(bioRes.logs);
        console.debug('Fetched', bioRes.logs.length, 'biometric records');
      }

      if (susRes && susRes.logs) {
        setSuspiciousActivity(susRes.logs);
        console.debug('Fetched', susRes.logs.length, 'suspicious activity records');
      }
    } catch (err) {
      console.error('Failed to fetch history', err);
      setError('Error fetching history. Check console.');
    } finally {
      setLoading(false);
    }
  };

  const computeStats = (logs, susLogs) => {
    if (!logs || logs.length === 0) {
      setStats({ totalDistance: 0, timeInsideRadius: '0 mins', recordCount: 0, suspiciousCount: susLogs?.length || 0 });
      return;
    }

    let totalDist = 0;
    let insideCount = 0;
    const timeGap = 30; // approximate seconds between updates
    let insideMins = 0;

    // Approximate distance by summing differences between consecutive points
    for (let i = 1; i < logs.length; i++) {
      const prev = logs[i-1];
      const curr = logs[i];
      const dLat = curr.lat - prev.lat;
      const dLng = curr.lng - prev.lng;
      // Rough approximation (not Haversine)
      const approxDist = Math.sqrt(dLat*dLat + dLng*dLng) * 111000; // ~111km per degree
      totalDist += approxDist;
    }

    // Count inside radius records
    insideCount = logs.filter(l => l.insideRadius).length;
    insideMins = Math.round((insideCount * timeGap) / 60);

    setStats({
      totalDistance: (totalDist / 1000).toFixed(2), // km
      timeInsideRadius: insideMins > 0 ? `${insideMins} mins` : '< 1 min',
      recordCount: logs.length,
      suspiciousCount: susLogs?.length || 0
    });
  };

  return (
    <div className="card">
      <h2>Location & Biometric History Dashboard</h2>
      <form onSubmit={fetchHistory} style={{marginBottom:20}}>
        <input
          placeholder="Student ID (MongoDB ObjectId)"
          value={studentId}
          onChange={e=>setStudentId(e.target.value)}
          style={{marginBottom:8}}
        />
        <button type="submit" disabled={loading}>{loading ? 'Loading...' : 'Fetch History'}</button>
      </form>

      {error && <p style={{color:'#d33b27'}}><strong>Error:</strong> {error}</p>}

      {(history.length > 0 || biometricHistory.length > 0 || suspiciousActivity.length > 0) && (
        <div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:16,marginBottom:24}}>
            <div style={{background:'#f0f8ff',padding:12,borderRadius:6,textAlign:'center'}}>
              <div style={{fontSize:24,fontWeight:'bold',color:'#1a73e8'}}>{stats.recordCount}</div>
              <div style={{fontSize:12,color:'#666'}}>Location Records</div>
            </div>
            <div style={{background:'#f0fff4',padding:12,borderRadius:6,textAlign:'center'}}>
              <div style={{fontSize:24,fontWeight:'bold',color:'#0f9d58'}}>{stats.timeInsideRadius}</div>
              <div style={{fontSize:12,color:'#666'}}>Inside Campus Radius</div>
            </div>
            <div style={{background:'#fff5f0',padding:12,borderRadius:6,textAlign:'center'}}>
              <div style={{fontSize:24,fontWeight:'bold',color:'#d33b27'}}>{stats.totalDistance} km</div>
              <div style={{fontSize:12,color:'#666'}}>Est. Distance Travelled</div>
            </div>
            {stats.suspiciousCount > 0 && (
              <div style={{background:'#ffe8e8',padding:12,borderRadius:6,textAlign:'center'}}>
                <div style={{fontSize:24,fontWeight:'bold',color:'#d33b27'}}>⚠️ {stats.suspiciousCount}</div>
                <div style={{fontSize:12,color:'#666'}}>Suspicious Records</div>
              </div>
            )}
          </div>

          {/* Tab Navigation */}
          <div style={{display:'flex',gap:8,marginBottom:16,borderBottom:'2px solid #ddd'}}>
            <button
              onClick={()=>setActiveTab('location')}
              style={{padding:'8px 16px',border:'none',background:'none',cursor:'pointer',borderBottom:activeTab==='location'?'3px solid #1a73e8':'none',color:activeTab==='location'?'#1a73e8':'#666',fontWeight:activeTab==='location'?'bold':'normal'}}
            >
              📍 Location History ({history.length})
            </button>
            <button
              onClick={()=>setActiveTab('biometric')}
              style={{padding:'8px 16px',border:'none',background:'none',cursor:'pointer',borderBottom:activeTab==='biometric'?'3px solid #1a73e8':'none',color:activeTab==='biometric'?'#1a73e8':'#666',fontWeight:activeTab==='biometric'?'bold':'normal'}}
            >
              🔐 Biometric History ({biometricHistory.length})
            </button>
            {suspiciousActivity.length > 0 && (
              <button
                onClick={()=>setActiveTab('suspicious')}
                style={{padding:'8px 16px',border:'none',background:'none',cursor:'pointer',borderBottom:activeTab==='suspicious'?'3px solid #d33b27':'none',color:activeTab==='suspicious'?'#d33b27':'#666',fontWeight:activeTab==='suspicious'?'bold':'normal'}}
              >
                ⚠️ Suspicious Activity ({suspiciousActivity.length})
              </button>
            )}
          </div>

          {/* Location History Tab */}
          {activeTab === 'location' && (
            <div>
              <h3>Location Records</h3>
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
                  <thead>
                    <tr style={{background:'#f7f8fb',borderBottom:'2px solid #ddd'}}>
                      <th style={{padding:8,textAlign:'left'}}>Latitude</th>
                      <th style={{padding:8,textAlign:'left'}}>Longitude</th>
                      <th style={{padding:8,textAlign:'left'}}>Accuracy (m)</th>
                      <th style={{padding:8,textAlign:'left'}}>Status</th>
                      <th style={{padding:8,textAlign:'left'}}>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((log, idx) => (
                      <tr key={idx} style={{borderBottom:'1px solid #eee'}}>
                        <td style={{padding:8}}><code>{log.lat.toFixed(6)}</code></td>
                        <td style={{padding:8}}><code>{log.lng.toFixed(6)}</code></td>
                        <td style={{padding:8}}>{log.accuracy ? log.accuracy.toFixed(0) : 'N/A'}</td>
                        <td style={{padding:8}}>
                          <span style={{padding:'4px 8px',borderRadius:4,fontSize:12,background:log.insideRadius?'#e6f4ff':'#fff0f5',color:log.insideRadius?'#1a73e8':'#d33b27'}}>
                            {log.insideRadius ? '✓ Inside' : '✗ Outside'}
                          </span>
                          {log.isSuspicious && <span style={{marginLeft:4,padding:'4px 8px',borderRadius:4,fontSize:12,background:'#ffe8e8',color:'#d33b27'}}>⚠️ Suspicious</span>}
                        </td>
                        <td style={{padding:8,fontSize:12}}>{new Date(log.timestamp).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Biometric History Tab */}
          {activeTab === 'biometric' && (
            <div>
              <h3>Biometric Verification History</h3>
              {biometricHistory.length > 0 ? (
                <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
                    <thead>
                      <tr style={{background:'#f7f8fb',borderBottom:'2px solid #ddd'}}>
                        <th style={{padding:8,textAlign:'left'}}>Status</th>
                        <th style={{padding:8,textAlign:'left'}}>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {biometricHistory.map((log, idx) => (
                        <tr key={idx} style={{borderBottom:'1px solid #eee'}}>
                          <td style={{padding:8}}>
                            <span style={{padding:'4px 8px',borderRadius:4,fontSize:12,background:log.verificationStatus==='success'?'#e6fcf5':'#ffe8e8',color:log.verificationStatus==='success'?'#0f9d58':'#d33b27'}}>
                              {log.verificationStatus === 'success' ? '✓ Success' : '✗ Failed'}
                            </span>
                          </td>
                          <td style={{padding:8,fontSize:12}}>{new Date(log.timestamp).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{color:'#666',textAlign:'center'}}>No biometric verifications yet</p>
              )}
            </div>
          )}

          {/* Suspicious Activity Tab */}
          {activeTab === 'suspicious' && (
            <div>
              <h3>⚠️ Suspicious Activity Records</h3>
              {suspiciousActivity.length > 0 ? (
                <div style={{overflowX:'auto'}}>
                  <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
                    <thead>
                      <tr style={{background:'#ffe8e8',borderBottom:'2px solid #d33b27'}}>
                        <th style={{padding:8,textAlign:'left'}}>Latitude</th>
                        <th style={{padding:8,textAlign:'left'}}>Longitude</th>
                        <th style={{padding:8,textAlign:'left'}}>Speed (km/h)</th>
                        <th style={{padding:8,textAlign:'left'}}>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {suspiciousActivity.map((log, idx) => (
                        <tr key={idx} style={{borderBottom:'1px solid #eee',background:'#fff5f5'}}>
                          <td style={{padding:8}}><code>{log.lat.toFixed(6)}</code></td>
                          <td style={{padding:8}}><code>{log.lng.toFixed(6)}</code></td>
                          <td style={{padding:8,fontWeight:'bold',color:'#d33b27'}}>{log.calculatedSpeed ? log.calculatedSpeed.toFixed(2) : 'N/A'}</td>
                          <td style={{padding:8,fontSize:12}}>{new Date(log.timestamp).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{color:'#666',textAlign:'center'}}>No suspicious activity detected</p>
              )}
            </div>
          )}
        </div>
      )}

      {!loading && (history.length === 0 && biometricHistory.length === 0 && suspiciousActivity.length === 0) && studentId && <p style={{textAlign:'center',color:'#666'}}>No records found. Try a valid student ID.</p>}
    </div>
  );
}
