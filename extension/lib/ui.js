// Small helpers shared by the side panel and the full page, and the view for reviewing a fit.
import { fittedResume, STATUSES } from './core.js';
import { toPdf, toDocx, fileName } from './export.js';

export function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'value') n.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected') n[k] = Boolean(v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids || []) if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  return n;
}
export function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 4600);
}
export const pad = (n) => String(n).padStart(2, '0');
export function today() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function dateText(d) { return d ? new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : ''; }
export function field(label, input, hint) { return el('label', {}, [label, hint ? el('span', { class: 'hint', text: hint }) : null, input]); }
export function download(name, bytes, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type })), download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Copying didn\'t work here. Select the text and copy it.'); }
}
export function statusSelect(app, onPick) {
  return el('select', { 'aria-label': 'Status', onchange: (ev) => onPick(ev.target.value) }, Object.entries(STATUSES).map(([k, v]) => el('option', { value: k, selected: app.status === k, text: v })));
}

/**
 * The fit for one application: what the job asks for and whether your resume shows it, each suggested
 * change to accept, edit or skip, the cover letter, and downloads. save() is called after each change.
 */
export function fitView(app, profile, settings, save) {
  const fit = app.fit;
  const have = fit.requirements.filter((r) => r.have).length;
  const wrap = el('div', { class: 'fit' });
  const reqs = el('section', { class: 'card' }, [
    el('h2', {}, ['What the job asks for', el('span', { class: 'mute small', text: ` · ${have} of ${fit.requirements.length} in your resume` })]),
    el('ul', { class: 'reqs' }, fit.requirements.map((r) => el('li', { class: r.have ? 'have' : 'missing' }, [
      el('span', { class: 'mark', 'aria-hidden': 'true', text: r.have ? '✓' : '–' }),
      el('span', {}, [el('b', { text: r.need }), el('span', { class: 'sub', text: r.have ? `From your resume: ${r.evidence}` : 'Not in your experience, so it stays out.' })]),
    ]))),
  ]);
  const accepted = () => fit.suggestions.filter((s) => s.state === 'accepted').length;
  const counter = el('span', { class: 'mute small' });
  const setCount = () => { counter.textContent = ` · ${accepted()} of ${fit.suggestions.length} accepted`; };
  setCount();
  const list = el('ol', { class: 'sugs' });
  fit.suggestions.forEach((s, i) => {
    const li = el('li', { class: `sug ${s.state}` });
    const draw = () => {
      li.className = `sug ${s.state}`;
      const box = el('textarea', { rows: '3', value: s.edited || s.to, 'aria-label': 'Your wording' });
      li.replaceChildren(
        el('p', { class: 'from' }, [el('span', { class: 'lbl', text: 'Now' }), s.from]),
        s.state === 'editing' ? box : el('p', { class: 'to' }, [el('span', { class: 'lbl', text: s.state === 'accepted' ? 'Using' : 'Suggested' }), s.edited || s.to]),
        s.why ? el('p', { class: 'why', text: s.why }) : null,
        s.check.length ? el('p', { class: 'warn', text: `This brings in ${s.check.join(', ')}, which isn't in your resume. Change it unless it's true.` }) : null,
        el('div', { class: 'acts' }, s.state === 'editing' ? [
          el('button', { class: 'btn small primary', type: 'button', text: 'Use my wording', onclick: async () => { s.edited = box.value.trim(); s.state = 'accepted'; await save(); draw(); setCount(); } }),
          el('button', { class: 'btn small', type: 'button', text: 'Cancel', onclick: () => { s.state = 'new'; draw(); } }),
        ] : [
          s.state !== 'accepted' ? el('button', { class: 'btn small primary', type: 'button', text: 'Accept', 'aria-label': `Accept change ${i + 1}`, onclick: async () => { s.state = 'accepted'; await save(); draw(); setCount(); } }) : el('button', { class: 'btn small', type: 'button', text: 'Undo', onclick: async () => { s.state = 'new'; s.edited = ''; await save(); draw(); setCount(); } }),
          el('button', { class: 'btn small', type: 'button', text: 'Edit', onclick: () => { s.state = 'editing'; draw(); } }),
          s.state !== 'skipped' ? el('button', { class: 'btn small ghost', type: 'button', text: 'Skip', onclick: async () => { s.state = 'skipped'; await save(); draw(); setCount(); } }) : null,
        ]),
      );
    };
    draw();
    list.appendChild(li);
  });
  const sugs = el('section', { class: 'card' }, [
    el('h2', {}, ['Suggested changes', counter]),
    fit.suggestions.length ? el('p', { class: 'hint', text: 'Each change rewords a line of your resume. Your original resume stays as it is.' }) : el('p', { class: 'mute', text: 'No changes suggested. Your resume already shows what this job asks for, or nothing in it matches.' }),
    fit.dropped ? el('p', { class: 'hint', text: `${fit.dropped} suggestion${fit.dropped === 1 ? ' was' : 's were'} left out because ${fit.dropped === 1 ? 'it' : 'they'} didn't match a line of your resume.` }) : null,
    list,
    el('div', { class: 'acts' }, [
      el('button', { class: 'btn primary', type: 'button', text: 'Download resume (PDF)', onclick: () => download(fileName('Resume', app, 'pdf'), toPdf(fittedResume(profile.resume, fit), { title: 'Resume', size: settings.pageSize }), 'application/pdf') }),
      el('button', { class: 'btn', type: 'button', text: 'Word', 'aria-label': 'Download resume (Word)', onclick: () => download(fileName('Resume', app, 'docx'), toDocx(fittedResume(profile.resume, fit)), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') }),
      el('button', { class: 'btn ghost', type: 'button', text: 'Copy as text', onclick: () => copy(fittedResume(profile.resume, fit), 'Copied your fitted resume.') }),
    ]),
  ]);
  const letterBox = el('textarea', { rows: '12', value: fit.letter, 'aria-label': 'Cover letter', onchange: async (ev) => { fit.letter = ev.target.value; await save(); } });
  const letter = el('section', { class: 'card' }, [
    el('h2', { text: 'Cover letter draft' }),
    el('p', { class: 'hint', text: 'A starting point from your resume and the job post. Make it yours before you send it.' }),
    fit.letterCheck.length ? el('p', { class: 'warn', text: `The draft mentions ${fit.letterCheck.join(', ')}, which isn't in your resume. Check it.` }) : null,
    letterBox,
    el('div', { class: 'acts' }, [
      el('button', { class: 'btn', type: 'button', text: 'Copy', onclick: () => copy(letterBox.value, 'Copied the cover letter.') }),
      el('button', { class: 'btn ghost', type: 'button', text: 'Word', 'aria-label': 'Download cover letter (Word)', onclick: () => download(fileName('Cover letter', app, 'docx'), toDocx(`${[profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'Cover letter'}\n\n${letterBox.value}`), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') }),
    ]),
  ]);
  wrap.append(reqs, sugs, letter);
  return wrap;
}
