import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Tests() {
  const [tests, setTests] = useState([]);
  const [classes, setClasses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ classId: '', name: '', date: '', time: '', location: '', topics: '', notes: '' });

  useEffect(() => {
    Promise.all([api.getTests(), api.getClasses(), api.getSubmissions()]).then(([t, c, s]) => {
      setTests(t);
      setClasses(c);
      setSubmissions(s);
    });
  }, []);

  const classMap = Object.fromEntries(classes.map((c) => [c.id, c]));
  const today = new Date().toISOString().split('T')[0];

  const upcoming = tests.filter((t) => t.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = tests.filter((t) => t.date < today).sort((a, b) => b.date.localeCompare(a.date));

  async function handleAdd(e) {
    e.preventDefault();
    const data = {
      ...form,
      topics: form.topics.split(',').map((t) => t.trim()).filter(Boolean),
    };
    const added = await api.addTest(data);
    setTests([...tests, added]);
    setForm({ classId: '', name: '', date: '', time: '', location: '', topics: '', notes: '' });
    setShowForm(false);
  }

  async function handleDelete(id) {
    await api.deleteTest(id);
    setTests(tests.filter((t) => t.id !== id));
  }

  function daysUntil(dateStr) {
    const diff = Math.ceil((new Date(dateStr) - new Date(today)) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today!';
    if (diff === 1) return 'Tomorrow';
    if (diff <= 7) return `${diff} days away`;
    return `${diff} days away`;
  }

  function TestCard({ test }) {
    const cls = classMap[test.classId];
    const subCount = submissions.filter((s) => s.testId === test.id).length;
    const isUpcoming = test.date >= today;
    const isUrgent = isUpcoming && Math.ceil((new Date(test.date) - new Date(today)) / (1000 * 60 * 60 * 24)) <= 3;

    return (
      <Link
        to={`/tests/${test.id}`}
        className={`bg-white rounded-xl border p-5 block hover:shadow-md transition ${isUrgent ? 'ring-2 ring-red-200' : ''}`}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cls?.color || '#666' }} />
              <span className="text-xs text-gray-400 font-medium">{cls?.code}</span>
              {isUrgent && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">Urgent</span>}
            </div>
            <h3 className="font-semibold mt-1">{test.name}</h3>
            <div className="text-sm text-gray-500 mt-1">
              {new Date(test.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' })}
              {test.time && ` · ${test.time}`}
            </div>
            {test.location && <div className="text-xs text-gray-400 mt-0.5">📍 {test.location}</div>}
            {test.topics?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {test.topics.map((topic) => (
                  <span key={topic} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{topic}</span>
                ))}
              </div>
            )}
          </div>
          <div className="text-right flex-shrink-0 ml-4">
            {isUpcoming && <div className="text-sm font-semibold text-penn-blue">{daysUntil(test.date)}</div>}
            {subCount > 0 && (
              <div className="text-xs text-gray-400 mt-1">{subCount} resource{subCount > 1 ? 's' : ''}</div>
            )}
          </div>
        </div>
        {test.notes && <p className="text-xs text-gray-400 mt-2 italic">{test.notes}</p>}
      </Link>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Tests & Exams</h2>
          <p className="text-gray-500 text-sm">{upcoming.length} upcoming · {past.length} past</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm hover:bg-penn-blue/90 transition">
          + Add Test
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white rounded-xl border p-5 mb-6 grid grid-cols-2 gap-4">
          <select required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">Select class</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
          <input required placeholder="Test Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Time (e.g. 10:00 AM)" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Topics (comma-separated)" value={form.topics} onChange={(e) => setForm({ ...form, topics: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="border rounded-lg px-3 py-2 text-sm col-span-2" rows={2} />
          <div className="col-span-2 flex gap-2">
            <button type="submit" className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 text-sm">Cancel</button>
          </div>
        </form>
      )}

      {upcoming.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Upcoming</h3>
          <div className="space-y-3">
            {upcoming.map((test) => <TestCard key={test.id} test={test} />)}
          </div>
        </div>
      )}

      {past.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Past</h3>
          <div className="space-y-3 opacity-60">
            {past.map((test) => <TestCard key={test.id} test={test} />)}
          </div>
        </div>
      )}
    </div>
  );
}
