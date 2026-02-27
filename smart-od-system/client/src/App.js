import React, { useState } from 'react';
import ApplyOD from './pages/ApplyOD';
import Admin from './pages/Admin';
import Track from './pages/Track';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [page, setPage] = useState('apply');

  return (
    <div className="app">
      <header>
        <h1>Smart OD Verification</h1>
        <nav>
          <button onClick={() => setPage('apply')}>Apply OD</button>
          <button onClick={() => setPage('admin')}>Admin</button>
          <button onClick={() => setPage('dashboard')}>Dashboard</button>
        </nav>
      </header>
      <main>
        {page === 'apply' && <ApplyOD />}
        {page === 'admin' && <Admin />}
        {page === 'dashboard' && <Dashboard />}
        {/* Track page is opened via direct link token param in separate track.html or via component for testing */}
      </main>
    </div>
  );
}
