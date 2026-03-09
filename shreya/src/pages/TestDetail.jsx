import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';

export default function TestDetail() {
  const { testId } = useParams();
  const [test, setTest] = useState(null);
  const [cls, setCls] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'study-guide', title: '', submittedBy: '', description: '' });

  useEffect(() => {
    Promise.all([api.getTests(), api.getClasses(), api.getSubmissions(testId)]).then(
      ([tests, classes, subs]) => {
        const t = tests.find((x) => x.id === testId);
        setTest(t);
        if (t) setCls(classes.find((c) => c.id === t.classId));
        setSubmissions(subs);
      }
    );
  }, [testId]);

  async function handleSubmit(e) {
    e.preventDefault();
    const added = await api.addSubmission({ ...form, testId });
    setSubmissions([...submissions, added]);
    setForm({ type: 'study-guide', title: '', submittedBy: '', description: '' });
    setShowForm(false);
  }

  async function handleUpvote(subId) {
    const updated = await api.upvoteSubmission(subId);
    setSubmissions(submissions.map((s) => (s.id === subId ? updated : s)));
  }

  if (!test) {
    return <p className="text-gray-400">Loading...</p>;
  }

  const today = new Date().toISOString().split('T')[0];
  const daysLeft = Math.ceil((new Date(test.date) - new Date(today)) / (1000 * 60 * 60 * 24));
  const isPast = test.date < today;

  return (
    <div>
      <Link to="/tests" className="text-sm text-gray-400 hover:text-gray-600 mb-4 inline-block">
        ← Back to Tests
      </Link>

      <div className="bg-white rounded-xl border p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cls?.color || '#666' }} />
              <span className="text-sm text-gray-500 font-medium">{cls?.code}</span>
              {!isPast && daysLeft <= 3 && (
                <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                  {daysLeft === 0 ? 'Today!' : daysLeft === 1 ? 'Tomorrow!' : `${daysLeft} days`}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold">{test.name}</h2>
            <div className="text-gray-500 mt-1">
              {new Date(test.date + 'T00:00:00').toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
              {test.time && ` · ${test.time}`}
            </div>
            {test.location && <div className="text-sm text-gray-400 mt-0.5">📍 {test.location}</div>}
          </div>
          {!isPast && (
            <div className="text-right">
              <div className="text-3xl font-bold text-penn-blue">{daysLeft}</div>
              <div className="text-xs text-gray-400">days left</div>
            </div>
          )}
        </div>

        {test.topics?.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-gray-500 mb-2">Topics</h4>
            <div className="flex flex-wrap gap-2">
              {test.topics.map((topic) => (
                <span key={topic} className="text-sm bg-blue-50 text-blue-600 px-3 py-1 rounded-full">
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}

        {test.notes && (
          <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
            <h4 className="text-sm font-medium text-yellow-700 mb-1">Notes</h4>
            <p className="text-sm text-yellow-800">{test.notes}</p>
          </div>
        )}
      </div>

      {/* Submissions section */}
      <div className="bg-white rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Study Resources</h3>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm hover:bg-penn-blue/90 transition"
          >
            + Submit Resource
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="border rounded-lg p-4 mb-4 bg-gray-50 grid grid-cols-2 gap-3">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm"
            >
              <option value="study-guide">Study Guide</option>
              <option value="past-exam">Past Exam</option>
              <option value="notes">Notes</option>
              <option value="other">Other</option>
            </select>
            <input
              required
              placeholder="Your name"
              value={form.submittedBy}
              onChange={(e) => setForm({ ...form, submittedBy: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Resource title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm col-span-2"
            />
            <textarea
              required
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm col-span-2"
              rows={2}
            />
            <div className="col-span-2 flex gap-2">
              <button type="submit" className="bg-penn-blue text-white px-4 py-2 rounded-lg text-sm">Submit</button>
              <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 text-sm">Cancel</button>
            </div>
          </form>
        )}

        {submissions.length === 0 ? (
          <p className="text-gray-400 text-sm">No resources submitted yet. Be the first to contribute!</p>
        ) : (
          <div className="space-y-3">
            {submissions
              .sort((a, b) => b.upvotes - a.upvotes)
              .map((sub) => {
                const typeLabels = {
                  'study-guide': { label: 'Study Guide', color: 'bg-green-100 text-green-700' },
                  'past-exam': { label: 'Past Exam', color: 'bg-purple-100 text-purple-700' },
                  notes: { label: 'Notes', color: 'bg-blue-100 text-blue-700' },
                  other: { label: 'Other', color: 'bg-gray-100 text-gray-600' },
                };
                const typeInfo = typeLabels[sub.type] || typeLabels.other;
                return (
                  <div key={sub.id} className="flex items-start gap-3 p-3 rounded-lg border border-gray-100">
                    <button
                      onClick={() => handleUpvote(sub.id)}
                      className="flex flex-col items-center text-gray-400 hover:text-penn-blue transition pt-0.5"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                      <span className="text-xs font-bold">{sub.upvotes}</span>
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm">{sub.title}</h4>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}>{typeInfo.label}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{sub.description}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        by {sub.submittedBy} · {sub.date}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}
