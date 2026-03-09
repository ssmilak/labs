import React, { useEffect, useState } from 'react';
import { api } from '../api';

const STATUS_OPTIONS = ['planning', 'in-progress', 'completed'];

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', status: 'planning', classId: '', clubId: '', dueDate: '', tags: '' });

  useEffect(() => {
    Promise.all([api.getProjects(), api.getClasses(), api.getClubs()]).then(([p, c, cl]) => {
      setProjects(p);
      setClasses(c);
      setClubs(cl);
    });
  }, []);

  const classMap = Object.fromEntries(classes.map((c) => [c.id, c]));
  const clubMap = Object.fromEntries(clubs.map((c) => [c.id, c]));

  async function handleAdd(e) {
    e.preventDefault();
    const data = {
      ...form,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (!data.classId) delete data.classId;
    if (!data.clubId) delete data.clubId;
    const added = await api.addProject(data);
    setProjects([...projects, added]);
    setForm({ name: '', description: '', status: 'planning', classId: '', clubId: '', dueDate: '', tags: '' });
    setShowForm(false);
  }

  async function handleStatusChange(proj, newStatus) {
    const updated = await api.updateProject(proj.id, { status: newStatus });
    setProjects(projects.map((p) => (p.id === proj.id ? updated : p)));
  }

  async function handleDelete(id) {
    await api.deleteProject(id);
    setProjects(projects.filter((p) => p.id !== id));
  }

  const statusColors = {
    planning: 'bg-gray-100 text-gray-600',
    'in-progress': 'bg-yellow-100 text-yellow-700',
    completed: 'bg-green-100 text-green-700',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Projects</h2>
          <p className="text-gray-500 text-sm">{projects.length} projects</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm hover:bg-penn-blue/90 transition"
        >
          + Add Project
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white rounded-xl border p-5 mb-6 grid grid-cols-2 gap-4">
          <input required placeholder="Project Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <textarea required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 text-sm col-span-2" rows={2} />
          <select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">Link to class (optional)</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select>
          <select value={form.clubId} onChange={(e) => setForm({ ...form, clubId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">Link to club (optional)</option>
            {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input placeholder="Tags (comma-separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="border rounded-lg px-3 py-2 text-sm col-span-2" />
          <div className="col-span-2 flex gap-2">
            <button type="submit" className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {projects.map((proj) => {
          const linkedClass = classMap[proj.classId];
          const linkedClub = clubMap[proj.clubId];
          return (
            <div key={proj.id} className="bg-white rounded-xl border p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{proj.name}</h3>
                    <select
                      value={proj.status}
                      onChange={(e) => handleStatusChange(proj, e.target.value)}
                      className={`text-xs px-2 py-0.5 rounded-full border-0 cursor-pointer ${statusColors[proj.status]}`}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{proj.description}</p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                    {linkedClass && <span>📖 {linkedClass.code}</span>}
                    {linkedClub && <span>🤝 {linkedClub.name}</span>}
                    {proj.dueDate && <span>📅 Due {proj.dueDate}</span>}
                  </div>
                  {proj.tags?.length > 0 && (
                    <div className="flex gap-1.5 mt-2">
                      {proj.tags.map((tag) => (
                        <span key={tag} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={() => handleDelete(proj.id)} className="text-gray-300 hover:text-red-500 text-lg ml-4">×</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
