// Stepladder's full page: every application and its follow-ups, your resume and settings.
import { STATUSES, PROFILE_FIELDS, newApplication, setStatus, dueToday, counts, addDays, readBackup } from './lib/core.js';
import { fit as askFit } from './lib/ai.js';
import { load, save, clearAll, onChange } from './lib/store.js';
import { el, toast, today, dateText, field, download, fitView, statusSelect } from './lib/ui.js';

let D = null;
let route = { view: 'apps', arg: null };
const ui = { busy: '', post: '', url: '', title: '', company: '', showPost: false };
const $ = (id) => document.getElementById(id);
const DEMO = globalThis.STEPLADDER_DEMO;
const head = (title, acts) => el('div', { class: 'head' }, [el('h1', { text: title }), el('div', { class: 'acts' }, acts || [])]);
const appById = (id) => D.applications.find((a) => a.id === id) ?? null;
async function store() { await save({ applications: D.applications }); }

async function fitApp(app) {
  ui.busy = 'Fitting your resume to this job…'; render();
  try {
    const f = DEMO ? await DEMO.fit(D.profile.resume, app.post) : await askFit(D.settings.ai, D.profile.resume, app.post);
    app.fit = f;
    if (f.role && (app.title === 'A job' || !app.title)) app.title = f.role;
    if (f.company && !app.company) app.company = f.company;
    await store();
  } catch (e) { toast(e.message); }
  ui.busy = ''; render();
}

/* ------------------------------------------------------------ applications */
function row(a) {
  const due = a.followUp && a.followUp <= today() && a.status !== 'closed';
  return el('a', { class: 'arow', href: `#/a/${a.id}` }, [
    el('span', { class: 'what' }, [el('b', { text: a.title }), el('span', { class: 'sub', text: a.company || 'Company not set' })]),
    el('span', { class: 'meta' }, [
      a.fit ? el('span', { class: 'chip', text: `${a.fit.requirements.filter((r) => r.have).length} of ${a.fit.requirements.length} match` }) : null,
      a.followUp && a.status !== 'closed' ? el('span', { class: `num ${due ? 'due' : 'mute'}`, text: `Follow up ${dateText(a.followUp)}` }) : a.applied ? el('span', { class: 'num mute', text: `Applied ${dateText(a.applied)}` }) : el('span', { class: 'num mute', text: `Saved ${dateText(a.added)}` }),
    ]),
  ]);
}
function viewApps() {
  const apps = D.applications;
  if (!apps.length) return [head('Applications'), el('section', { class: 'card empty' }, [el('h2', { text: 'No applications yet' }), el('p', { class: 'mute', text: 'On a job post, press the Stepladder button in your toolbar and choose Read this job post. Or paste a job post here.' }), el('a', { class: 'btn primary', href: '#/new', text: 'Add a job post' })])];
  const due = dueToday(apps, today());
  const c = counts(apps);
  const out = [head('Applications', [el('a', { class: 'btn primary', href: '#/new', text: 'Add a job post' })])];
  out.push(el('div', { class: 'stats' }, Object.entries(STATUSES).map(([k, v]) => el('div', { class: 'stat' }, [el('b', { class: 'num', text: String(c[k]) }), el('span', { text: v })]))));
  if (due.length) {
    out.push(el('section', { class: 'card today' }, [el('h2', { text: `To follow up (${due.length})` }), el('ul', { class: 'due-list' }, due.map((a) => el('li', {}, [
      el('a', { href: `#/a/${a.id}` }, [el('b', { text: a.title }), a.company ? ` at ${a.company}` : '']),
      el('span', { class: 'mute small', text: a.followUp < today() ? `since ${dateText(a.followUp)}` : 'today' }),
      el('button', { class: 'btn small', type: 'button', text: 'Followed up', onclick: async () => { a.followUp = addDays(today(), 7); a.notes = `${a.notes ? a.notes + '\n' : ''}Followed up ${today()}.`; await store(); toast(`Next follow-up ${dateText(a.followUp)}.`); render(); } }),
    ])))]));
  }
  for (const [k, v] of Object.entries(STATUSES)) {
    const list = apps.filter((a) => a.status === k);
    if (list.length) out.push(el('section', { class: 'group' }, [el('h2', { text: `${v} (${list.length})` }), el('div', { class: 'alist' }, list.map(row))]));
  }
  return out;
}

function viewNew() {
  const post = el('textarea', { rows: '12', id: 'post', value: ui.post, placeholder: 'Paste the job description here', oninput: (ev) => { ui.post = ev.target.value; } });
  const title = el('input', { value: ui.title, maxlength: '120', placeholder: 'Leave it empty and the AI will find it', oninput: (ev) => { ui.title = ev.target.value; } });
  const company = el('input', { value: ui.company, maxlength: '120', oninput: (ev) => { ui.company = ev.target.value; } });
  const url = el('input', { type: 'url', value: ui.url, placeholder: 'https://', oninput: (ev) => { ui.url = ev.target.value; } });
  const add = async (fitToo) => {
    if (ui.post.trim().length < 80) { toast('Paste the job description first.'); return; }
    const a = newApplication({ title: ui.title, company: ui.company, url: ui.url, post: ui.post }, today());
    D.applications.unshift(a);
    await store();
    ui.post = ''; ui.title = ''; ui.company = ''; ui.url = '';
    location.hash = `#/a/${a.id}`;
    if (fitToo) await fitApp(a);
  };
  return [
    head('Add a job post'),
    el('p', { class: 'mute', text: 'Usually you\'ll do this from the job post itself, with the Stepladder button in your toolbar. This is for posts you have as text, like one sent by email.' }),
    el('section', { class: 'card form' }, [field('The job post', post), el('div', { class: 'three' }, [field('Job', title), field('Company', company), field('Link', url, 'Optional')]),
      el('div', { class: 'acts' }, [el('button', { class: 'btn primary', type: 'button', disabled: !D.profile.resume.trim(), text: 'Fit my resume', onclick: () => add(true) }), el('button', { class: 'btn', type: 'button', text: 'Just save it', onclick: () => add(false) })]),
      D.profile.resume.trim() ? null : el('p', { class: 'hint', text: 'Add your resume first to fit it to this job.' })]),
  ];
}

function viewApp(a) {
  if (!a) return [head('That application isn\'t here any more'), el('a', { class: 'btn', href: '#/', text: 'Back to applications' })];
  const follow = el('input', { type: 'date', value: a.followUp, onchange: async (ev) => { a.followUp = ev.target.value; await store(); toast(a.followUp ? `Follow up on ${dateText(a.followUp)}.` : 'No follow-up set.'); } });
  const notes = el('textarea', { rows: '3', value: a.notes, placeholder: 'Who you spoke to, interview times, anything to remember', onchange: async (ev) => { a.notes = ev.target.value; await store(); toast('Saved.'); } });
  const out = [
    el('p', { class: 'crumb' }, [el('a', { href: '#/', text: 'Applications' })]),
    head(a.title, [statusSelect(a, async (v) => { setStatus(a, v, today()); await store(); toast(`Marked as ${STATUSES[v].toLowerCase()}.`); render(); })]),
    el('p', { class: 'mute meta-line' }, [a.company || 'Company not set', a.url ? ' · ' : '', a.url ? el('a', { href: a.url, target: '_blank', rel: 'noopener', text: new URL(a.url).hostname }) : null, ` · Saved ${dateText(a.added)}`, a.applied ? ` · Applied ${dateText(a.applied)}` : '']),
  ];
  if (ui.busy) out.push(el('section', { class: 'card busy', role: 'status' }, [el('span', { class: 'spin', 'aria-hidden': 'true' }), el('p', { text: ui.busy })]));
  out.push(el('section', { class: 'card form two' }, [field('Follow up on', follow, a.status === 'saved' ? 'Set when you apply: a week later.' : ''), field('Notes', notes)]));
  if (a.fit) out.push(fitView(a, D.profile, D.settings, store));
  else if (a.post) out.push(el('section', { class: 'card' }, [el('h2', { text: 'Fit your resume' }), el('p', { class: 'mute', text: 'See what this job asks for, which of it your resume shows, and suggested wording, with a cover letter draft.' }), el('button', { class: 'btn primary', type: 'button', disabled: Boolean(ui.busy) || !D.profile.resume.trim(), text: 'Fit my resume', onclick: () => fitApp(a) })]));
  if (a.post) out.push(el('section', { class: 'card' }, [el('div', { class: 'head small' }, [el('h2', { text: 'The job post' }), el('button', { class: 'btn small', type: 'button', text: ui.showPost ? 'Hide' : 'Show', onclick: () => { ui.showPost = !ui.showPost; render(); } })]), ui.showPost ? el('pre', { class: 'post', text: a.post }) : null]));
  out.push(el('div', { class: 'acts end' }, [
    a.fit ? el('button', { class: 'btn ghost', type: 'button', text: 'Fit again', onclick: () => { if (confirm('Fit your resume to this job again? Your accepted changes and letter edits for it will be replaced.')) fitApp(a); } }) : null,
    el('button', { class: 'btn danger', type: 'button', text: 'Delete', onclick: async () => { if (!confirm(`Delete "${a.title}"?`)) return; D.applications = D.applications.filter((x) => x.id !== a.id); await store(); location.hash = '#/'; } }),
  ]));
  return out;
}

/* ------------------------------------------------------------ resume and settings */
function viewResume() {
  const p = D.profile;
  const inputs = {};
  const grid = el('div', { class: 'three' }, Object.entries(PROFILE_FIELDS).map(([k, v]) => { inputs[k] = el('input', { value: p[k], maxlength: '200', type: k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text', autocomplete: { firstName: 'given-name', lastName: 'family-name', email: 'email', phone: 'tel', city: 'address-level2', website: 'url' }[k] || 'off' }); return field(v, inputs[k]); }));
  const resume = el('textarea', { rows: '20', id: 'resume', value: p.resume, placeholder: 'Paste your whole resume here, as text.' });
  const file = el('input', { type: 'file', accept: '.txt,.md,text/plain', class: 'visually-hidden', id: 'resume-file', onchange: async (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) resume.value = (await f.text()).slice(0, 30000); } });
  return [
    head('Your resume'),
    el('section', { class: 'card form' }, [el('h2', { text: 'Your details' }), el('p', { class: 'hint', text: 'Used to fill application forms, when you ask. Only on this computer.' }), grid]),
    el('section', { class: 'card form' }, [el('h2', { text: 'Your resume' }),
      el('p', { class: 'hint', text: 'Open your resume, select all of it, copy and paste it here. Keep one line for each job, school and bullet point: Stepladder suggests changes line by line, and this original is never changed.' }),
      resume, el('div', { class: 'acts' }, [file, el('label', { class: 'btn ghost', for: 'resume-file', text: 'Open a text file' })])]),
    el('div', { class: 'acts' }, [el('button', { class: 'btn primary', type: 'button', text: 'Save', onclick: async () => {
      const profile = { ...p, resume: resume.value.slice(0, 30000) };
      for (const k of Object.keys(PROFILE_FIELDS)) profile[k] = inputs[k].value.trim();
      D.profile = profile;
      await save({ profile });
      toast('Saved.');
    } })]),
  ];
}

function viewSettings() {
  const s = D.settings;
  const provider = el('select', {}, [el('option', { value: 'anthropic', selected: s.ai.provider === 'anthropic', text: 'Claude (Anthropic)' }), el('option', { value: 'openai', selected: s.ai.provider === 'openai', text: 'OpenAI' })]);
  const key = el('input', { type: 'password', autocomplete: 'off', placeholder: s.ai.key ? 'A key is saved. Type a new one to replace it.' : 'Paste your API key' });
  const model = el('input', { value: s.ai.model, maxlength: '80', placeholder: 'Leave it empty for the default' });
  const size = el('select', {}, [el('option', { value: 'letter', selected: s.pageSize !== 'a4', text: 'US Letter' }), el('option', { value: 'a4', selected: s.pageSize === 'a4', text: 'A4' })]);
  const restore = el('input', { type: 'file', accept: '.json,application/json', class: 'visually-hidden', id: 'restore', onchange: async (ev) => {
    const f = ev.target.files[0]; ev.target.value = '';
    if (!f) return;
    try { const b = readBackup(await f.text()); if (!confirm(`Replace what's here with the backup's ${b.applications.length} applications and resume?`)) return; await save({ profile: b.profile, applications: b.applications }); D = await load(); toast('Backup restored.'); render(); } catch (e) { toast(e.message); }
  } });
  return [
    head('Settings'),
    el('section', { class: 'card form' }, [el('h2', { text: 'AI' }), el('p', { class: 'hint', text: 'Stepladder uses your own key. When you fit your resume, your resume and the job post go to this service, and nothing else does.' }),
      el('div', { class: 'three' }, [field('Service', provider), field('API key', key, 'Kept in this browser only'), field('Model', model, 'Optional')]),
      el('div', { class: 'acts' }, [el('button', { class: 'btn primary', type: 'button', text: 'Save', onclick: async () => {
        const k = key.value.trim();
        if (k && !/^[A-Za-z0-9_\-.]{20,300}$/.test(k)) { toast('That doesn\'t look like an API key.'); return; }
        D.settings.ai = { provider: provider.value, model: model.value.trim(), key: k || s.ai.key };
        await save({ settings: D.settings }); toast('Saved.'); render();
      } })])]),
    el('section', { class: 'card form' }, [el('h2', { text: 'Downloads' }), field('Page size for PDFs', size), el('div', { class: 'acts' }, [el('button', { class: 'btn', type: 'button', text: 'Save', onclick: async () => { D.settings.pageSize = size.value; await save({ settings: D.settings }); toast('Saved.'); } })])]),
    el('section', { class: 'card form' }, [el('h2', { text: 'Your data' }), el('p', { class: 'mute', text: 'Everything is kept in this browser, on this computer. Download a backup to move it to another computer, or to keep it safe.' }),
      el('div', { class: 'acts' }, [
        el('button', { class: 'btn', type: 'button', text: 'Download a backup', onclick: () => download(`stepladder-backup-${today()}.json`, JSON.stringify({ app: 'stepladder', saved: today(), profile: D.profile, applications: D.applications }, null, 1), 'application/json') }),
        restore, el('label', { class: 'btn', for: 'restore', text: 'Restore a backup' }),
        el('button', { class: 'btn danger', type: 'button', text: 'Delete everything', onclick: async () => { if (!confirm('Delete your resume, every application and your key from this browser?')) return; await clearAll(); D = await load(); toast('Deleted.'); render(); } }),
      ]),
      el('p', { class: 'hint', text: 'The backup has your resume and applications, but not your API key.' })]),
  ];
}

function viewWelcome() {
  return [
    head('Welcome to Stepladder'),
    el('ol', { class: 'steps' }, [
      el('li', {}, [el('b', { text: 'Add your resume. ' }), 'Paste it as text, with your contact details. ', el('a', { href: '#/resume', text: 'Your resume' })]),
      el('li', {}, [el('b', { text: 'Add your AI key. ' }), 'A key from Anthropic (Claude) or OpenAI. ', el('a', { href: '#/settings', text: 'Settings' })]),
      el('li', {}, [el('b', { text: 'Pin Stepladder to your toolbar. ' }), 'Press the puzzle-piece button next to the address bar, then the pin beside Stepladder.']),
      el('li', {}, [el('b', { text: 'On a job post, press the Stepladder button. ' }), 'The side panel opens. Choose Read this job post, then Fit my resume.']),
    ]),
    el('p', { class: 'mute', text: 'Stepladder only ever rewords your real experience, and it never applies for you.' }),
  ];
}

/* ------------------------------------------------------------ routing */
function readRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  if (parts[0] === 'a' && /^[a-f0-9]{12}$/.test(parts[1] || '')) route = { view: 'a', arg: parts[1] };
  else route = { view: ['new', 'resume', 'settings', 'welcome'].includes(parts[0]) ? parts[0] : 'apps', arg: null };
}
function render() {
  if (!D) return;
  const views = route.view === 'a' ? viewApp(appById(route.arg)) : route.view === 'new' ? viewNew() : route.view === 'resume' ? viewResume() : route.view === 'settings' ? viewSettings() : route.view === 'welcome' ? viewWelcome() : viewApps();
  $('main').replaceChildren(...views.filter(Boolean));
  const nav = route.view === 'a' || route.view === 'new' ? 'apps' : route.view;
  document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const n = dueToday(D.applications, today()).length;
  $('due-count').textContent = n; $('due-count').hidden = !n;
}
window.addEventListener('hashchange', () => { readRoute(); ui.showPost = false; render(); window.scrollTo(0, 0); $('main').focus({ preventScroll: true }); });

async function boot() {
  D = await load();
  if (DEMO) { $('demo-bar').hidden = false; $('demo-bar').replaceChildren(DEMO.bar()); }
  onChange(async () => { D = await load(); const f = document.activeElement; if (!ui.busy && !(f && f.matches('input, textarea'))) render(); });
  readRoute();
  render();
}
boot();
