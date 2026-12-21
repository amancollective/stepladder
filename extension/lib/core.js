// Stepladder's core: fitting a resume to a job (and checking the AI kept to your real experience),
// and the application tracker. No browser calls here,
// so the same code runs in the extension, in the demo and in the tests.

export const STATUSES = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offer: 'Offer', closed: 'Closed' };
export const PROFILE_FIELDS = { firstName: 'First name', lastName: 'Last name', email: 'Email', phone: 'Phone', city: 'City', linkedin: 'LinkedIn', website: 'Website or portfolio' };

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, max);
const line = (v, max) => clean(v, max).replace(/\s+/g, ' ');
/** Text compared loosely: case, accents, spaces, bullets and dashes don't count. */
export const loose = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[•·▪●◦*–—-]/g, ' ').replace(/[^\p{L}\p{N}%$€£]+/gu, ' ').trim();
const newId = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');

export function addDays(day, n) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ fitting */

export const FIT_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['role', 'company', 'requirements', 'suggestions', 'letter'],
  properties: {
    role: { type: 'string', description: 'The job title, from the post.' },
    company: { type: 'string', description: 'The employer, from the post. Empty if not given.' },
    requirements: {
      type: 'array', description: 'The main things the job asks for, at most 10.',
      items: { type: 'object', additionalProperties: false, required: ['need', 'evidence'], properties: { need: { type: 'string', description: 'A skill or experience the job asks for, in a few words.' }, evidence: { type: 'string', description: 'The line of the resume that shows it, copied exactly. Empty if the resume doesn\'t show it.' } } },
    },
    suggestions: {
      type: 'array', description: 'Changes to lines of the resume, at most 8.',
      items: { type: 'object', additionalProperties: false, required: ['from', 'to', 'why'], properties: { from: { type: 'string', description: 'A line of the resume, copied exactly.' }, to: { type: 'string', description: 'The same experience, reworded for this job.' }, why: { type: 'string', description: 'One short sentence: which requirement this brings forward.' } } },
    },
    letter: { type: 'string', description: 'A short cover letter draft, in the first person.' },
  },
};

export function fitPrompt() {
  return [
    'You help a job seeker present their real experience for a specific job. You are given their resume and a job post.',
    'Rules you must follow:',
    '- Use only facts in the resume. Never add a skill, tool, employer, job title, qualification, number or date that is not in the resume.',
    '- A suggestion rewords one line of the resume so the experience the job asks for is easier to see. Copy that line exactly into "from".',
    '- If the job asks for something the resume does not show, leave its evidence empty. Do not suggest wording that implies it.',
    '- Keep each reworded line about as long as the original, plain and specific. No buzzwords.',
    '- The cover letter is three short paragraphs, first person, starting "Dear hiring team,". It uses only facts from the resume and the job post, and does not invent reasons, names or achievements. End it with the person\'s name from the resume if it has one.',
    '- Write in the language of the job post.',
  ].join('\n');
}

export function fitMessage(resume, post) {
  return `My resume:\n\n${clean(resume, 30000)}\n\n---\n\nThe job post:\n\n${clean(post, 30000)}`;
}

/** The lines of a resume, without empty ones. */
export const resumeLines = (resume) => String(resume ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** The resume line a quote came from, or null. Compared loosely, so bullets and spacing don't matter. */
export function findLine(resume, quote) {
  const q = loose(quote);
  if (q.length < 3) return null;
  return resumeLines(resume).find((l) => loose(l) === q) ?? resumeLines(resume).find((l) => loose(l).includes(q) && q.length >= 12) ?? null;
}

/** Numbers in a text (like 8, 400, 30%, $2m) that don't appear anywhere in the resume. */
export function newNumbers(resume, text) {
  const have = new Set((String(resume ?? '').match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]$/, '').replace(/,/g, '')));
  return [...new Set((String(text).match(/\d[\d,.]*/g) ?? []).map((n) => n.replace(/[,.]$/, '').replace(/,/g, '')))].filter((n) => !have.has(n));
}

/**
 * The AI's answer, checked against the resume: a suggestion whose line isn't in the resume is dropped,
 * evidence that isn't in the resume is cleared, and anything that brings in a number the resume
 * doesn't have is flagged for you to check.
 */
export function readFit(raw = {}, resume) {
  const requirements = (Array.isArray(raw.requirements) ? raw.requirements : []).slice(0, 12).map((r) => {
    const evidence = findLine(resume, r?.evidence);
    return { need: line(r?.need, 120), have: Boolean(evidence), evidence: evidence ?? '' };
  }).filter((r) => r.need);
  let dropped = 0;
  const seen = new Set();
  const suggestions = [];
  for (const s of (Array.isArray(raw.suggestions) ? raw.suggestions : []).slice(0, 12)) {
    const from = findLine(resume, s?.from);
    const to = line(s?.to, 500);
    if (!from || !to || seen.has(from) || loose(to) === loose(from)) { dropped++; continue; }
    seen.add(from);
    suggestions.push({ from, to, why: line(s?.why, 200), check: newNumbers(resume, to), state: 'new', edited: '' });
  }
  const letter = clean(raw.letter, 4000).replace(/\n{3,}/g, '\n\n');
  return { role: line(raw.role, 120), company: line(raw.company, 120), requirements, suggestions, letter, letterCheck: newNumbers(resume, letter), dropped };
}

/** Your resume with the suggestions you accepted put in place of their lines. Your original isn't changed. */
export function fittedResume(resume, fit) {
  const swaps = new Map();
  for (const s of fit?.suggestions ?? []) if (s.state === 'accepted') swaps.set(loose(s.from), (s.edited || s.to).trim());
  return String(resume ?? '').split(/\r?\n/).map((l) => {
    const to = swaps.get(loose(l.trim()));
    if (to === undefined) return l;
    const bullet = (l.match(/^\s*([•·▪●◦*-]\s*)/) ?? [])[1] ?? '';
    return l.match(/^\s*/)[0] + bullet + to.replace(/^[•·▪●◦*-]\s*/, '');
  }).join('\n');
}

/* ------------------------------------------------------------------ the tracker */

export function newApplication(b = {}, today) {
  return {
    id: newId(), title: line(b.title, 120) || 'A job', company: line(b.company, 120), url: /^https?:\/\//.test(String(b.url ?? '')) ? String(b.url).slice(0, 500) : '',
    post: clean(b.post, 30000), status: STATUSES[b.status] ? b.status : 'saved', added: today, applied: '', followUp: '', notes: '', fit: null,
  };
}

/** Sets an application's status. Marking it applied sets a follow-up a week later, unless you've set one. */
export function setStatus(app, status, today) {
  if (!STATUSES[status]) throw new Error('Choose a status from the list.');
  app.status = status;
  if (status === 'applied' && !app.applied) { app.applied = today; if (!app.followUp) app.followUp = addDays(today, 7); }
  if (status === 'closed' || status === 'offer') app.followUp = '';
  return app;
}

/** What needs you today: follow-ups due or past, oldest first. */
export function dueToday(apps, today) {
  return apps.filter((a) => a.followUp && a.followUp <= today && a.status !== 'closed').sort((a, b) => a.followUp.localeCompare(b.followUp));
}

export function counts(apps) {
  const c = Object.fromEntries(Object.keys(STATUSES).map((k) => [k, 0]));
  for (const a of apps) c[a.status] = (c[a.status] ?? 0) + 1;
  return c;
}

/* ------------------------------------------------------------------ backups */

export function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('That file isn\'t a Stepladder backup.'); }
  if (!d || d.app !== 'stepladder' || !Array.isArray(d.applications) || typeof d.profile !== 'object') throw new Error('That file isn\'t a Stepladder backup.');
  return { profile: d.profile, applications: d.applications.filter((a) => a && typeof a.id === 'string' && STATUSES[a.status]) };
}
