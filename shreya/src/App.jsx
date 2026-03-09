import React, { useState } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import { api } from './api';
import Dashboard from './pages/Dashboard';
import Classes from './pages/Classes';
import Clubs from './pages/Clubs';
import Projects from './pages/Projects';
import Tests from './pages/Tests';
import TestDetail from './pages/TestDetail';

const navItems = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/classes', label: 'Classes', icon: '📖' },
  { to: '/clubs', label: 'Clubs', icon: '🤝' },
  { to: '/projects', label: 'Projects', icon: '🔬' },
  { to: '/tests', label: 'Tests', icon: '📝' },
];

export default function App() {
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  async function handleSync() {
    setSyncing(true);
    setSyncMsg('');
    try {
      const result = await api.syncCanvas();
      if (result.success) {
        setSyncMsg('Synced!');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        setSyncMsg('Error — check cookie');
      }
    } catch {
      setSyncMsg('Server error');
    }
    setSyncing(false);
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <nav className="w-56 bg-penn-blue text-white flex-shrink-0 flex flex-col">
        <div className="p-5 border-b border-white/10">
          <h1 className="text-xl font-bold tracking-tight">Shreya</h1>
          <p className="text-xs text-penn-lightblue mt-1">Student Hub · UPenn</p>
        </div>
        <div className="flex-1 py-4">
          {navItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-5 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white font-medium'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </div>
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="w-full bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white text-xs px-3 py-2 rounded-lg transition mb-2"
          >
            {syncing ? 'Syncing...' : '🔄 Sync Canvas'}
          </button>
          {syncMsg && <p className="text-xs text-penn-lightblue text-center">{syncMsg}</p>}
          <p className="text-xs text-white/40 mt-2">Spring 2026</p>
          <p className="text-xs text-white/40 mt-0.5">Biology · UPenn</p>
        </div>
      </nav>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/classes" element={<Classes />} />
            <Route path="/clubs" element={<Clubs />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/tests/:testId" element={<TestDetail />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
