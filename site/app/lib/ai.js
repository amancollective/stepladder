// Asks Claude or OpenAI, with your own key, how to fit your resume to a job post.
// The key stays in this browser's extension storage and goes only to the service you chose.
import { FIT_SCHEMA, fitPrompt, fitMessage, readFit } from './core.js';

async function call(doFetch, url, opts, what) {
  let res;
  try { res = await doFetch(url, opts); } catch (e) { throw new Error(`Stepladder couldn't reach ${what}. Check your connection and try again.`); }
  if (!res.ok) {
    let msg = '';
    try { msg = (await res.json())?.error?.message ?? ''; } catch { /* not JSON */ }
    throw new Error(res.status === 401 ? `${what} didn't accept your key. Check it in Settings.` : msg ? `${what}: ${msg}` : `${what} answered ${res.status}.`);
  }
  return res;
}

export async function fit({ provider, key, model, fetch: doFetch = globalThis.fetch.bind(globalThis) }, resume, post) {
  if (!key) throw new Error('Add your AI key in Settings first. Stepladder uses your own Claude or OpenAI key.');
  if (!String(resume ?? '').trim()) throw new Error('Add your resume first, under Your resume.');
  if (String(post ?? '').trim().length < 80) throw new Error('That job post is too short to read. Select the job description on the page, or paste it in.');
  const system = fitPrompt();
  const text = fitMessage(resume, post);
  let raw;
  try {
    if (provider === 'openai') {
      const res = await call(doFetch, 'https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model || 'gpt-4.1', messages: [{ role: 'system', content: system }, { role: 'user', content: text }], response_format: { type: 'json_schema', json_schema: { name: 'fit', strict: true, schema: FIT_SCHEMA } } }) }, 'OpenAI');
      const d = await res.json();
      const msg = d.choices?.[0]?.message;
      if (msg?.refusal) throw new Error('The AI couldn\'t help with this one.');
      raw = JSON.parse(msg?.content ?? '{}');
    } else {
      const m = model || 'claude-opus-5-5';
      const body = { model: m, max_tokens: 8000, system, messages: [{ role: 'user', content: text }], output_config: { format: { type: 'json_schema', schema: FIT_SCHEMA } } };
      const headers = { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' };
      if (/^claude-(fable-5-[12]|opus-5-5|opus-5$|sonnet-5-5)/.test(m)) { body.fallbacks = 'default'; headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; }
      const res = await call(doFetch, 'https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) }, 'Claude');
      const d = await res.json();
      if (d.stop_reason === 'refusal') throw new Error('The AI couldn\'t help with this one.');
      if (d.stop_reason === 'max_tokens') throw new Error('The answer was cut short. Try again.');
      const block = (d.content ?? []).find((b) => b.type === 'text');
      if (!block) throw new Error('The AI gave no answer. Try again.');
      raw = JSON.parse(block.text);
    }
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error('The AI\'s answer couldn\'t be read. Try again.');
    throw e;
  }
  return readFit(raw, resume);
}
