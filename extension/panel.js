// The side panel beside a job post: read the post, fit your resume to it, fill the application
// form for you to check, and keep track. It reads or fills a page only when you press a button.
import { newApplication, setStatus, STATUSES } from './lib/core.js';
import { fit as askFit } from './lib/ai.js';
import { load, save, onChange } from './lib/store.js';
import { el, toast, today, dateText, fitView, statusSelect } from './lib/ui.js';

let D = null;
const ui = { page: null, busy: '', filled: null, role: '', company: '' };
const $ = (id) => document.getElementById(id);
const DEMO = globalThis.STEPLADDER_DEMO;

/* These two run inside the web page, so they can't use anything from this file. */
function readPage() {
  const sel = String(getSelection() || '');
  const main = document.querySelector('[role="main"], main, article') || document.body;
  const text = (sel.trim().length > 200 ? sel : main.innerText).replace(/\n{3,}/g, '\n\n').trim().slice(0, 30000);
  const h1 = document.querySelector('h1');
  return { title: document.title, url: location.href.split('#')[0], heading: h1 ? h1.innerText.trim().slice(0, 120) : '', text: text, selected: sel.trim().length > 200 };
}
function fillPage(profile) { return globalThis.StepladderFill ? globalThis.StepladderFill.fillDocument(document, profile) : null; }

async function inTab(run) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try { return await run(tab.id); } catch (e) {
    throw new Error('Stepladder can\'t reach this page yet. Press the Stepladder button in your toolbar while you\'re on the page, then try again. It only reads pages you ask it to.');
  }
}
const appFor = (url) => D.applications.find((a) => a.url && url && a.url === url) ?? null;
async function store() { await save({ applications: D.applications }); }

async function read() {
  ui.busy = 'Reading the page…'; render();
  try {
    const [r] = await inTab((tabId) => chrome.scripting.executeScript({ target: { tabId }, func: readPage }));
    ui.page = r.result;
    ui.role = ui.page.heading || ui.page.title.split(/ [|–-] /)[0];
    if (ui.page.text.length < 200) toast('There isn\'t much text on this page. Select the job description, then read it again.');
  } catch (e) { toast(e.message); }
  ui.busy = ''; render();
}

async function fitIt() {
  ui.busy = 'Fitting your resume to this job…'; render();
  try {
    const f = DEMO ? await DEMO.fit(D.profile.resume, ui.page.text) : await askFit(D.settings.ai, D.profile.resume, ui.page.text);
    let app = appFor(ui.page.url);
    if (!app) { app = newApplication({ title: f.role || ui.role, company: f.company || ui.company, url: ui.page.url, post: ui.page.text }, today()); D.applications.unshift(app); }
    app.fit = f;
    if (f.role && !app.title) app.title = f.role;
    if (f.company && !app.company) app.company = f.company;
    await store();
    toast('Saved to your applications.');
  } catch (e) { toast(e.message); }
  ui.busy = ''; render();
}

async function fill() {
  ui.busy = 'Filling the form…'; render();
  try {
    const out = await inTab(async (tabId) => {
      await chrome.scripting.executeScript({ target: { tabId }, files: ['lib/fill.js'] });
      return chrome.scripting.executeScript({ target: { tabId }, func: fillPage, args: [D.profile] });
    });
    ui.filled = out[0].result || { filled: [], left: 0 };
  } catch (e) { toast(e.message); }
  ui.busy = ''; render();
}

function render() {
  const main = $('main');
  if (!D) return;
  const p = D.profile;
  const app = ui.page ? appFor(ui.page.url) : null;
  const out = [];
  if (!p.resume.trim()) out.push(el('section', { class: 'card note' }, [el('h2', { text: 'Add your resume first' }), el('p', { text: 'Stepladder fits your real experience to each job, so it needs your resume to start.' }), el('a', { class: 'btn primary', href: 'app.html#/resume', target: '_blank', text: 'Add your resume' })]));
  if (ui.busy) out.push(el('section', { class: 'card busy', role: 'status' }, [el('span', { class: 'spin', 'aria-hidden': 'true' }), el('p', { text: ui.busy })]));

  // The job post
  if (!ui.page) {
    out.push(el('section', { class: 'card' }, [
      el('h2', { text: 'A job post' }),
      el('p', { class: 'mute', text: 'On a job post, read it to see what it asks for and how your experience fits.' }),
      el('button', { class: 'btn primary wide', type: 'button', disabled: Boolean(ui.busy), text: 'Read this job post', onclick: read }),
      el('p', { class: 'hint', text: 'If the page has more than the job on it, select the job description first.' }),
    ]));
  } else if (!app?.fit) {
    const role = el('input', { value: ui.role, maxlength: '120', oninput: (ev) => { ui.role = ev.target.value; } });
    const company = el('input', { value: ui.company, maxlength: '120', placeholder: 'If the AI can\'t tell', oninput: (ev) => { ui.company = ev.target.value; } });
    out.push(el('section', { class: 'card' }, [
      el('h2', { text: 'Read' }),
      el('p', { class: 'mute', text: `${ui.page.text.length.toLocaleString()} characters${ui.page.selected ? ' you selected' : ''} from ${new URL(ui.page.url).hostname}.` }),
      el('label', {}, ['Job', role]), el('label', {}, ['Company', company]),
      el('div', { class: 'acts' }, [el('button', { class: 'btn primary', type: 'button', disabled: Boolean(ui.busy) || !p.resume.trim(), text: 'Fit my resume', onclick: fitIt }), el('button', { class: 'btn ghost', type: 'button', text: 'Read again', onclick: read })]),
      el('p', { class: 'hint', text: 'Your resume and this post go to the AI service you chose in Settings.' }),
    ]));
  }
  if (app) {
    out.push(el('section', { class: 'card track' }, [
      el('h2', { text: app.title }), app.company ? el('p', { class: 'mute', text: app.company }) : null,
      el('div', { class: 'row' }, [statusSelect(app, async (v) => { setStatus(app, v, today()); await store(); render(); }), app.followUp ? el('span', { class: 'mute small', text: `Follow up ${dateText(app.followUp)}` }) : null]),
      app.status === 'saved' ? el('button', { class: 'btn', type: 'button', text: 'I\'ve applied', onclick: async () => { setStatus(app, 'applied', today()); await store(); toast(`Marked as applied. Follow up on ${dateText(app.followUp)}.`); render(); } }) : null,
    ]));
    if (app.fit) out.push(fitView(app, p, D.settings, store));
  }

  // The form
  out.push(el('section', { class: 'card' }, [
    el('h2', { text: 'An application form' }),
    el('p', { class: 'mute', text: 'Fills your name, email, phone, city, LinkedIn and website into the empty fields on this page, and marks them in green.' }),
    el('button', { class: 'btn wide', type: 'button', disabled: Boolean(ui.busy), text: 'Fill the form on this page', onclick: fill }),
    ui.filled ? el('div', { class: 'filled' }, [
      el('p', { text: ui.filled.filled.length ? `Filled ${ui.filled.filled.length}: ${ui.filled.filled.map((f) => f.label).join(', ')}.` : 'No empty fields Stepladder knows how to fill.' }),
      ui.filled.left ? el('p', { class: 'mute', text: `${ui.filled.left} already had something in them, so they were left alone.` }) : null,
    ]) : null,
    el('p', { class: 'hint', text: 'Stepladder never presses Submit. Check every field, answer the rest, and send it yourself.' }),
  ]));
  main.replaceChildren(...out);
}

async function boot() {
  D = await load();
  onChange(async () => { D = await load(); if (!ui.busy) render(); });
  render();
}
boot();
