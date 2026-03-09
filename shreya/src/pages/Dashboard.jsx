import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Dashboard() {
  const [classes, setClasses] = useState([]);
  const [tests, setTests] = useState([]);
  const [projects, setProjects] = useState([]);
  const [clubs, setClubs] = useState([]);

  useEffect(() => {
    Promise.all([api.getClasses(), api.getTests(), api.getProjects(), api.getClubs()]).then(
      ([c, t, p, cl]) => {
        setClasses(c);
        setTests(t);
        setProjects(p);
        setClubs(cl);
      }
    );
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const upcomingTests = tests
    .filter((t) => t.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const activeProjects = projects.filter((p) => p.status !== 'completed');
  const classMap = Object.fromEntries(classes.map((c) => [c.id, c]));

  function daysUntil(dateStr) {
    const diff = Math.ceil((new Date(dateStr) - new Date(today)) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    return `${diff} days`;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-2xl font-bold">Welcome back, Shreya</h2>
        <button
          onClick={async () => {
            if (!confirm('Reset all data to demo mode? This will overwrite your current data.')) return;
            await api.resetDemo();
            window.location.reload();
          }}
          className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          Load Demo Data
        </button>
      </div>
      <p className="text-gray-500 mb-6">Here's what's coming up.</p>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Classes', value: classes.length, color: 'bg-blue-50 text-blue-700' },
          { label: 'Clubs', value: clubs.length, color: 'bg-green-50 text-green-700' },
          { label: 'Active Projects', value: activeProjects.length, color: 'bg-purple-50 text-purple-700' },
          { label: 'Upcoming Tests', value: upcomingTests.length, color: 'bg-red-50 text-red-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className={`rounded-xl p-4 ${color}`}>
            <div className="text-3xl font-bold">{value}</div>
            <div className="text-sm mt-1 opacity-80">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Upcoming Tests */}
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Upcoming Tests</h3>
            <Link to="/tests" className="text-sm text-blue-600 hover:underline">
              View all →
            </Link>
          </div>
          {upcomingTests.length === 0 ? (
            <p className="text-gray-400 text-sm">No upcoming tests</p>
          ) : (
            <div className="space-y-3">
              {upcomingTests.map((test) => {
                const cls = classMap[test.classId];
                return (
                  <Link
                    key={test.id}
                    to={`/tests/${test.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div
                      className="w-1 h-10 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cls?.color || '#666' }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{test.name}</div>
                      <div className="text-xs text-gray-500">{cls?.code || 'Unknown'}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-sm font-medium">{daysUntil(test.date)}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(test.date + 'T00:00:00').toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Projects */}
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Active Projects</h3>
            <Link to="/projects" className="text-sm text-blue-600 hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {activeProjects.map((proj) => (
              <div key={proj.id} className="p-3 rounded-lg border border-gray-100">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{proj.name}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      proj.status === 'in-progress'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {proj.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 line-clamp-2">{proj.description}</p>
                {proj.dueDate && (
                  <p className="text-xs text-gray-400 mt-1.5">Due {proj.dueDate}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Today's Schedule */}
      <div className="mt-6 bg-white rounded-xl border p-5">
        <h3 className="font-semibold text-lg mb-4">Today's Classes</h3>
        <div className="grid grid-cols-3 gap-3">
          {classes
            .filter((c) => {
              const day = new Date().getDay();
              const schedule = c.schedule.toLowerCase();
              if (day === 1 || day === 3 || day === 5) return schedule.includes('mwf');
              if (day === 2 || day === 4) return schedule.includes('tth');
              return false;
            })
            .map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-lg border-l-4"
                style={{ borderColor: c.color }}
              >
                <div className="font-medium text-sm">{c.code}</div>
                <div className="text-xs text-gray-500">{c.name}</div>
                <div className="text-xs text-gray-400 mt-1">{c.schedule.split(' ').slice(1).join(' ')}</div>
                <div className="text-xs text-gray-400">{c.location}</div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
