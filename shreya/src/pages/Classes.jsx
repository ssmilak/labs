import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', professor: '', schedule: '', location: '', color: '#2563eb' });

  useEffect(() => {
    api.getClasses().then(setClasses);
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    const added = await api.addClass({ ...form, semester: 'Spring 2026' });
    setClasses([...classes, added]);
    setForm({ name: '', code: '', professor: '', schedule: '', location: '', color: '#2563eb' });
    setShowForm(false);
  }

  async function handleDelete(id) {
    await api.deleteClass(id);
    setClasses(classes.filter((c) => c.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Classes</h2>
          <p className="text-gray-500 text-sm">Spring 2026 · {classes.length} classes</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm hover:bg-penn-blue/90 transition"
        >
          + Add Class
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white rounded-xl border p-5 mb-6 grid grid-cols-2 gap-4">
          {[
            { key: 'code', placeholder: 'Course Code (e.g. BIOL 1101)' },
            { key: 'name', placeholder: 'Course Name' },
            { key: 'professor', placeholder: 'Professor' },
            { key: 'schedule', placeholder: 'Schedule (e.g. MWF 10:00-10:50 AM)' },
            { key: 'location', placeholder: 'Location' },
          ].map(({ key, placeholder }) => (
            <input
              key={key}
              required
              placeholder={placeholder}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm"
            />
          ))}
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-500">Color:</label>
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer"
            />
          </div>
          <div className="col-span-2 flex gap-2">
            <button type="submit" className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm">
              Save
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-4">
        {classes.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border p-5 border-l-4" style={{ borderLeftColor: c.color }}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-gray-400 uppercase tracking-wide">{c.code}</div>
                <h3 className="font-semibold text-lg mt-0.5">{c.name}</h3>
              </div>
              <button onClick={() => handleDelete(c.id)} className="text-gray-300 hover:text-red-500 text-lg">×</button>
            </div>
            <div className="mt-3 space-y-1 text-sm text-gray-600">
              <p>👤 {c.professor}</p>
              <p>🕐 {c.schedule}</p>
              <p>📍 {c.location}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
