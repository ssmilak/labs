const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  getClasses: () => request('/classes'),
  addClass: (data) => request('/classes', { method: 'POST', body: JSON.stringify(data) }),
  deleteClass: (id) => request(`/classes/${id}`, { method: 'DELETE' }),

  getClubs: () => request('/clubs'),
  addClub: (data) => request('/clubs', { method: 'POST', body: JSON.stringify(data) }),
  deleteClub: (id) => request(`/clubs/${id}`, { method: 'DELETE' }),

  getProjects: () => request('/projects'),
  addProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  getTests: () => request('/tests'),
  addTest: (data) => request('/tests', { method: 'POST', body: JSON.stringify(data) }),
  deleteTest: (id) => request(`/tests/${id}`, { method: 'DELETE' }),

  getSubmissions: (testId) => request(`/submissions${testId ? `?testId=${testId}` : ''}`),
  addSubmission: (data) => request('/submissions', { method: 'POST', body: JSON.stringify(data) }),
  upvoteSubmission: (id) => request(`/submissions/${id}/upvote`, { method: 'POST' }),

  syncCanvas: () => request('/sync', { method: 'POST' }),
  resetDemo: () => request('/demo/reset', { method: 'POST' }),
};
