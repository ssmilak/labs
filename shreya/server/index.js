import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, '..', 'data', 'sample.json');
const DEMO_FILE = join(__dirname, '..', 'data', 'demo.json');

function loadData() {
  return JSON.parse(readFileSync(DATA_FILE, 'utf-8'));
}

function saveData(data) {
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

const app = express();
app.use(cors());
app.use(express.json());

// Serve static build in production
const distPath = join(__dirname, '..', 'dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath));
}

// --- Classes ---
app.get('/api/classes', (req, res) => {
  res.json(loadData().classes);
});

app.post('/api/classes', (req, res) => {
  const data = loadData();
  const newClass = { id: `class-${uuidv4().slice(0, 8)}`, ...req.body };
  data.classes.push(newClass);
  saveData(data);
  res.status(201).json(newClass);
});

app.delete('/api/classes/:id', (req, res) => {
  const data = loadData();
  data.classes = data.classes.filter((c) => c.id !== req.params.id);
  saveData(data);
  res.status(204).end();
});

// --- Clubs ---
app.get('/api/clubs', (req, res) => {
  res.json(loadData().clubs);
});

app.post('/api/clubs', (req, res) => {
  const data = loadData();
  const newClub = { id: `club-${uuidv4().slice(0, 8)}`, ...req.body };
  data.clubs.push(newClub);
  saveData(data);
  res.status(201).json(newClub);
});

app.delete('/api/clubs/:id', (req, res) => {
  const data = loadData();
  data.clubs = data.clubs.filter((c) => c.id !== req.params.id);
  saveData(data);
  res.status(204).end();
});

// --- Projects ---
app.get('/api/projects', (req, res) => {
  res.json(loadData().projects);
});

app.post('/api/projects', (req, res) => {
  const data = loadData();
  const newProject = { id: `proj-${uuidv4().slice(0, 8)}`, ...req.body };
  data.projects.push(newProject);
  saveData(data);
  res.status(201).json(newProject);
});

app.put('/api/projects/:id', (req, res) => {
  const data = loadData();
  const idx = data.projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.projects[idx] = { ...data.projects[idx], ...req.body };
  saveData(data);
  res.json(data.projects[idx]);
});

app.delete('/api/projects/:id', (req, res) => {
  const data = loadData();
  data.projects = data.projects.filter((p) => p.id !== req.params.id);
  saveData(data);
  res.status(204).end();
});

// --- Tests ---
app.get('/api/tests', (req, res) => {
  res.json(loadData().tests);
});

app.post('/api/tests', (req, res) => {
  const data = loadData();
  const newTest = { id: `test-${uuidv4().slice(0, 8)}`, ...req.body };
  data.tests.push(newTest);
  saveData(data);
  res.status(201).json(newTest);
});

app.delete('/api/tests/:id', (req, res) => {
  const data = loadData();
  data.tests = data.tests.filter((t) => t.id !== req.params.id);
  saveData(data);
  res.status(204).end();
});

// --- Submissions (study guides / past exams) ---
app.get('/api/submissions', (req, res) => {
  const data = loadData();
  const { testId } = req.query;
  const subs = testId
    ? data.submissions.filter((s) => s.testId === testId)
    : data.submissions;
  res.json(subs);
});

app.post('/api/submissions', (req, res) => {
  const data = loadData();
  const newSub = {
    id: `sub-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString().split('T')[0],
    upvotes: 0,
    fileUrl: null,
    ...req.body,
  };
  data.submissions.push(newSub);
  saveData(data);
  res.status(201).json(newSub);
});

app.post('/api/submissions/:id/upvote', (req, res) => {
  const data = loadData();
  const sub = data.submissions.find((s) => s.id === req.params.id);
  if (!sub) return res.status(404).json({ error: 'Not found' });
  sub.upvotes += 1;
  saveData(data);
  res.json(sub);
});

// --- Demo Reset ---
app.post('/api/demo/reset', (req, res) => {
  const demo = JSON.parse(readFileSync(DEMO_FILE, 'utf-8'));
  saveData(demo);
  res.json({ success: true });
});

// --- Canvas Sync ---
app.post('/api/sync', async (req, res) => {
  try {
    const { execSync } = await import('child_process');
    const output = execSync('node sync/canvas-sync.js', {
      cwd: join(__dirname, '..'),
      timeout: 30000,
      encoding: 'utf-8',
    });
    res.json({ success: true, output });
  } catch (err) {
    res.status(500).json({ success: false, error: err.stderr || err.message });
  }
});

// SPA fallback
app.get('*', (req, res) => {
  if (existsSync(join(distPath, 'index.html'))) {
    res.sendFile(join(distPath, 'index.html'));
  } else {
    res.status(404).json({ error: 'Build not found. Run npm run build.' });
  }
});

const PORT = 9000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
