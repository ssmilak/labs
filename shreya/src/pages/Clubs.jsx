import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function Clubs() {
  const [clubs, setClubs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', role: '', meetingTime: '', location: '', description: '' });

  useEffect(() => {
    api.getClubs().then(setClubs);
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    const added = await api.addClub(form);
    setClubs([...clubs, added]);
    setForm({ name: '', role: '', meetingTime: '', location: '', description: '' });
    setShowForm(false);
  }

  async function handleDelete(id) {
    await api.deleteClub(id);
    setClubs(clubs.filter((c) => c.id !== id));
  }

  const roleColors = {
    Organizer: 'bg-purple-100 text-purple-700',
    Secretary: 'bg-blue-100 text-blue-700',
    President: 'bg-red-100 text-red-700',
    Member: 'bg-gray-100 text-gray-600',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Clubs</h2>
          <p className="text-gray-500 text-sm">{clubs.length} organizations</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm hover:bg-penn-blue/90 transition"
        >
          + Add Club
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white rounded-xl border p-5 mb-6 grid grid-cols-2 gap-4">
          {[
            { key: 'name', placeholder: 'Club Name' },
            { key: 'role', placeholder: 'Your Role' },
            { key: 'meetingTime', placeholder: 'Meeting Time' },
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
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="border rounded-lg px-3 py-2 text-sm col-span-2"
            rows={2}
          />
          <div className="col-span-2 flex gap-2">
            <button type="submit" className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-4">
        {clubs.map((club) => (
          <div key={club.id} className="bg-white rounded-xl border p-5">
            <div className="flex items-start justify-between">
              <h3 className="font-semibold text-lg">{club.name}</h3>
              <button onClick={() => handleDelete(club.id)} className="text-gray-300 hover:text-red-500 text-lg">×</button>
            </div>
            <span className={`inline-block text-xs px-2 py-0.5 rounded-full mt-1 ${roleColors[club.role] || roleColors.Member}`}>
              {club.role}
            </span>
            <p className="text-sm text-gray-500 mt-2">{club.description}</p>
            <div className="mt-3 text-sm text-gray-600 space-y-1">
              <p>🕐 {club.meetingTime}</p>
              <p>📍 {club.location}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
