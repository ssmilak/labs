import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ENV_PATH = join(__dirname, '..', '.env');

// Load cookie from .env file
let CANVAS_SESSION = process.env.CANVAS_SESSION;
if (!CANVAS_SESSION && existsSync(ENV_PATH)) {
  const envContent = readFileSync(ENV_PATH, 'utf-8');
  const match = envContent.match(/CANVAS_SESSION=(.+)/);
  if (match) CANVAS_SESSION = match[1].trim();
}

if (!CANVAS_SESSION) {
  console.error('\nNo Canvas session cookie found.');
  console.error('Add it to .env file:\n  CANVAS_SESSION=your_cookie_value_here\n');
  process.exit(1);
}

const CANVAS_BASE = 'https://canvas.upenn.edu';
const HUB_BASE = 'http://localhost:9000';

const COLORS = [
  '#2563eb', '#059669', '#7c3aed', '#dc2626', '#ea580c',
  '#0891b2', '#4f46e5', '#be185d', '#65a30d', '#a855f7',
];

async function canvasFetch(path) {
  const url = `${CANVAS_BASE}/api/v1${path}`;
  const res = await fetch(url, {
    headers: {
      Cookie: `canvas_session=${CANVAS_SESSION}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    if (res.status === 401) {
      console.error('\nSession expired or invalid. Grab a fresh cookie from Canvas.\n');
      process.exit(1);
    }
    throw new Error(`Canvas API error: ${res.status} ${res.statusText} — ${path}`);
  }

  // Handle pagination — collect all pages
  let data = await res.json();
  let linkHeader = res.headers.get('link');

  while (linkHeader) {
    const nextMatch = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
    if (!nextMatch) break;

    const nextRes = await fetch(nextMatch[1], {
      headers: {
        Cookie: `canvas_session=${CANVAS_SESSION}`,
        Accept: 'application/json',
      },
    });
    if (!nextRes.ok) break;

    const nextData = await nextRes.json();
    data = data.concat(nextData);
    linkHeader = nextRes.headers.get('link');
  }

  return data;
}

async function hubPost(path, body) {
  const res = await fetch(`${HUB_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

function parseDayTime(course) {
  // Canvas doesn't always give schedule info via API — return what we have
  return { schedule: '', location: '' };
}

async function syncCourses() {
  console.log('Fetching courses from Canvas...');

  const courses = await canvasFetch('/courses?enrollment_state=active&include[]=total_scores&include[]=term&per_page=50');

  // Filter to real Spring 2026 courses only — skip orientation, diagnostics, tutorials
  const skipPatterns = [/^zAS-/, /^zNS-/, /compass/i, /diagnostic/i, /bridge/i, /start-?up/i, /^TAP /i];
  const activeCourses = courses.filter((c) => {
    if (c.access_restricted_by_date) return false;
    const code = c.course_code || '';
    if (skipPatterns.some((p) => p.test(code) || p.test(c.name || ''))) return false;
    // Only keep courses with BAN_ prefix (real enrolled courses)
    return code.startsWith('BAN_');
  });

  console.log(`Found ${activeCourses.length} active courses:`);

  const classMap = {};

  for (let i = 0; i < activeCourses.length; i++) {
    const course = activeCourses[i];
    const rawCode = course.course_code || course.name;
    const rawName = course.name || rawCode;

    // Clean up: "BAN_BIOL-1101-001 202610" -> "BIOL 1101"
    // and "BIOL 1101-001 202610 Introduction To Biology A" -> "Introduction To Biology A"
    const cleanCode = rawCode.replace(/^BAN_/, '').replace(/-\d{3}\s+\d+$/, '').replace(/-/, ' ');
    const cleanName = rawName.replace(/^.*?\d{6}\s+/, '');

    console.log(`  - ${cleanCode}: ${cleanName}`);

    const classData = {
      canvasId: course.id,
      name: cleanName,
      code: cleanCode,
      professor: '', // We'll try to get this
      schedule: '',
      location: '',
      color: COLORS[i % COLORS.length],
      semester: course.term?.name || 'Current',
    };

    // Try to get the professor name from the course
    try {
      const users = await canvasFetch(`/courses/${course.id}/users?enrollment_type[]=teacher&per_page=5`);
      if (users.length > 0) {
        classData.professor = users[0].name || '';
        console.log(`    Professor: ${classData.professor}`);
      }
    } catch (e) {
      // Some courses may not allow listing users
    }

    const added = await hubPost('/api/classes', classData);
    classMap[course.id] = added.id;
  }

  return classMap;
}

async function syncAssignments(classMap) {
  console.log('\nFetching assignments and exams...');

  let testCount = 0;

  for (const [canvasId, hubClassId] of Object.entries(classMap)) {
    try {
      const assignments = await canvasFetch(
        `/courses/${canvasId}/assignments?per_page=100&order_by=due_at`
      );

      for (const a of assignments) {
        if (!a.due_at) continue;

        const dueDate = new Date(a.due_at);
        const dateStr = dueDate.toISOString().split('T')[0];
        const timeStr = dueDate.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });

        // Skip past items
        if (dueDate < new Date()) continue;

        // Skip surveys/feedback
        const skipWords = ['survey', 'feedback', 'evaluation', 'syllabus'];
        if (skipWords.some((w) => nameLower.includes(w))) continue;

        // Detect if this looks like a test/exam/quiz
        const isTest =
          nameLower.includes('exam') ||
          nameLower.includes('test') ||
          nameLower.includes('midterm') ||
          nameLower.includes('final') ||
          nameLower.includes('quiz') ||
          (a.submission_types && a.submission_types.includes('online_quiz'));

        if (isTest) {
          await hubPost('/api/tests', {
            classId: hubClassId,
            name: a.name,
            date: dateStr,
            time: timeStr,
            location: '',
            topics: [],
            notes: a.description
              ? a.description.replace(/<[^>]*>/g, '').slice(0, 300)
              : '',
            canvasId: a.id,
          });
          testCount++;
          console.log(`  [TEST] ${a.name} — ${dateStr}`);
        }
      }
    } catch (e) {
      console.log(`  Skipping course ${canvasId}: ${e.message}`);
    }
  }

  console.log(`\nSynced ${testCount} tests/exams.`);
}

async function clearExistingData() {
  // Fetch and delete existing synced data to avoid duplicates
  try {
    const classes = await (await fetch(`${HUB_BASE}/api/classes`)).json();
    for (const c of classes) {
      if (c.canvasId) {
        await fetch(`${HUB_BASE}/api/classes/${c.id}`, { method: 'DELETE' });
      }
    }
    const tests = await (await fetch(`${HUB_BASE}/api/tests`)).json();
    for (const t of tests) {
      if (t.canvasId) {
        await fetch(`${HUB_BASE}/api/tests/${t.id}`, { method: 'DELETE' });
      }
    }
  } catch (e) {
    // Hub might not be running, that's ok — we'll error later
  }
}

async function main() {
  console.log('=== Shreya Hub — Canvas Sync ===\n');

  // Check hub is running
  try {
    await fetch(`${HUB_BASE}/api/classes`);
  } catch (e) {
    console.error('Shreya Hub server is not running on localhost:9000.');
    console.error('Start it with: npm run server\n');
    process.exit(1);
  }

  // Clear previously synced data
  await clearExistingData();

  // Sync
  const classMap = await syncCourses();
  await syncAssignments(classMap);

  console.log('\nDone! Open http://localhost:9000 to see your data.');
}

main().catch((err) => {
  console.error('\nSync failed:', err.message);
  process.exit(1);
});
