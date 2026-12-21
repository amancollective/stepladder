import test from 'node:test';
import assert from 'node:assert/strict';
import { readFit, fittedResume, findLine, newNumbers, newApplication, setStatus, dueToday, counts, readBackup, fitPrompt } from '../extension/lib/core.js';

const RESUME = 'Sam Rivera\n\nEXPERIENCE\nShift lead, Northside Café, 2021 to 2024\n• Managed a team at a busy café and handled stock.\n• Made the weekly rota for 8 staff.\n  - Served around 400 customers a day.\nSKILLS\nScheduling, Excel';

test('the AI is told to keep to the resume', () => {
  const p = fitPrompt();
  assert.match(p, /Never add a skill, tool, employer, job title, qualification, number or date that is not in the resume/);
  assert.match(p, /Copy that line exactly/);
});

test('a fit keeps only changes to real lines, clears made-up evidence, and flags new numbers', () => {
  const f = readFit({
    role: 'Operations Manager', company: 'Example Co',
    requirements: [{ need: 'Team leadership', evidence: 'managed a team at a busy cafe and handled stock' }, { need: 'SQL', evidence: 'Wrote SQL reports every week' }, { need: '', evidence: '' }],
    suggestions: [
      { from: '• Managed a team at a busy café and handled stock.', to: 'Led a team of 8 and ran the stock system for a café serving 400 customers a day.', why: 'Leadership first.' },
      { from: 'Built dashboards in SQL', to: 'Built SQL dashboards for the whole company', why: 'SQL' },
      { from: 'Made the weekly rota for 8 staff.', to: 'Built weekly rotas for 8 staff, cutting overtime by 20%.', why: 'Scheduling.' },
      { from: 'Made the weekly rota for 8 staff.', to: 'Again the same line', why: '' },
    ],
    letter: 'Dear hiring team,\n\n\n\nI led a team of 12.',
  }, RESUME);
  assert.deepEqual(f.requirements.map((r) => [r.need, r.have]), [['Team leadership', true], ['SQL', false]]);
  assert.equal(f.requirements[0].evidence, '• Managed a team at a busy café and handled stock.');
  assert.equal(f.requirements[1].evidence, '');
  assert.equal(f.suggestions.length, 2);
  assert.equal(f.dropped, 2);
  assert.deepEqual(f.suggestions[0].check, []);
  assert.deepEqual(f.suggestions[1].check, ['20%'.replace('%', '')]);
  assert.deepEqual(f.letterCheck, ['12']);
  assert.equal(f.letter, 'Dear hiring team,\n\nI led a team of 12.');
});

test('a fitted resume swaps only accepted lines, keeps bullets and leaves the original alone', () => {
  const f = readFit({ requirements: [], letter: '', suggestions: [
    { from: 'Managed a team at a busy café and handled stock.', to: 'Led a team of 8 at a busy café and ran its stock.', why: '' },
    { from: 'Served around 400 customers a day.', to: 'Served about 400 customers a day.', why: '' },
    { from: 'Made the weekly rota for 8 staff.', to: 'Planned rotas for 8 staff.', why: '' },
  ] }, RESUME);
  f.suggestions[0].state = 'accepted';
  f.suggestions[1].state = 'accepted';
  f.suggestions[1].edited = 'Served roughly 400 customers every day.';
  f.suggestions[2].state = 'skipped';
  const out = fittedResume(RESUME, f).split('\n');
  assert.equal(out[4], '• Led a team of 8 at a busy café and ran its stock.');
  assert.equal(out[5], '• Made the weekly rota for 8 staff.');
  assert.equal(out[6], '  - Served roughly 400 customers every day.');
  assert.equal(fittedResume(RESUME, null), RESUME);
});

test('lines are found loosely, and numbers compared as written', () => {
  assert.equal(findLine(RESUME, 'SHIFT LEAD - Northside Café, 2021 to 2024'), 'Shift lead, Northside Café, 2021 to 2024');
  assert.equal(findLine(RESUME, 'ab'), null);
  assert.deepEqual(newNumbers('Sales of $1,200 in 2023', 'Sales of $1200 in 2023, up 15%'), ['15']);
});

test('the tracker: applying sets a follow-up a week later, and what\'s due comes first', () => {
  const a = newApplication({ title: ' Store lead ', company: 'Northgate', url: 'javascript:alert(1)', post: 'x' }, '2026-03-01');
  assert.equal(a.title, 'Store lead');
  assert.equal(a.url, '');
  assert.equal(a.status, 'saved');
  setStatus(a, 'applied', '2026-03-02');
  assert.equal(a.applied, '2026-03-02');
  assert.equal(a.followUp, '2026-03-09');
  const b = setStatus(newApplication({ title: 'B' }, '2026-03-01'), 'applied', '2026-02-20');
  const c = setStatus(setStatus(newApplication({ title: 'C' }, '2026-03-01'), 'applied', '2026-02-01'), 'closed', '2026-02-05');
  assert.deepEqual(dueToday([a, b, c], '2026-03-09').map((x) => x.title), ['B', 'Store lead']);
  assert.equal(c.followUp, '');
  assert.deepEqual(counts([a, b, c]), { saved: 0, applied: 2, interview: 0, offer: 0, closed: 1 });
  assert.throws(() => setStatus(a, 'hired', '2026-03-03'));
});

test('a backup is checked before it replaces anything', () => {
  assert.throws(() => readBackup('{"app":"other"}'), /isn't a Stepladder backup/);
  assert.throws(() => readBackup('not json'));
  const b = readBackup(JSON.stringify({ app: 'stepladder', profile: { resume: 'x' }, applications: [{ id: 'a1', status: 'applied' }, { id: 2, status: 'applied' }, { id: 'a3', status: 'nope' }] }));
  assert.equal(b.applications.length, 1);
});
