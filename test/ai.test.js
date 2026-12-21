import test from 'node:test';
import assert from 'node:assert/strict';
import { fit } from '../extension/lib/ai.js';

const RESUME = 'Sam Rivera\n• Made the weekly rota for 8 staff.';
const POST = 'Store Operations Lead. Build weekly schedules for a team of 10, own inventory and ordering, and train new team members.';
const ANSWER = { role: 'Store Operations Lead', company: 'Northgate', requirements: [{ need: 'Scheduling', evidence: 'Made the weekly rota for 8 staff.' }], suggestions: [{ from: 'Made the weekly rota for 8 staff.', to: 'Built the weekly rota for a team of 8.', why: 'Scheduling.' }], letter: 'Dear hiring team,' };

function fake(reply) {
  const calls = [];
  return { calls, fetch: async (url, opts) => { calls.push({ url, opts, body: JSON.parse(opts.body) }); return reply(url, opts); } };
}
const ok = (b) => ({ ok: true, status: 200, json: async () => b });

test('with Claude: the right request, straight from the browser, and the answer checked', async () => {
  const f = fake(() => ok({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(ANSWER) }] }));
  const r = await fit({ provider: 'anthropic', key: 'sk-ant-test-0123456789abcdef', fetch: f.fetch }, RESUME, POST);
  const c = f.calls[0];
  assert.equal(c.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(c.opts.headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.equal(c.body.model, 'claude-opus-5-5');
  assert.equal(c.body.fallbacks, 'default');
  assert.equal(c.body.output_config.format.type, 'json_schema');
  assert.match(c.body.messages[0].content, /My resume:[\s\S]*The job post:/);
  assert.equal(r.suggestions.length, 1);
  assert.equal(r.requirements[0].have, true);
});

test('with OpenAI, and plain messages when something is wrong', async () => {
  const f = fake(() => ok({ choices: [{ message: { content: JSON.stringify(ANSWER) } }] }));
  const r = await fit({ provider: 'openai', key: 'sk-openai-test-0123456789abcdef', fetch: f.fetch }, RESUME, POST);
  assert.equal(f.calls[0].body.model, 'gpt-4.1');
  assert.equal(f.calls[0].body.response_format.json_schema.strict, true);
  assert.equal(r.role, 'Store Operations Lead');
  await assert.rejects(fit({ provider: 'anthropic', key: '' }, RESUME, POST), /Add your AI key in Settings/);
  await assert.rejects(fit({ provider: 'anthropic', key: 'k' }, '', POST), /Add your resume first/);
  await assert.rejects(fit({ provider: 'anthropic', key: 'k' }, RESUME, 'Too short'), /too short/);
  const bad = fake(() => ({ ok: false, status: 401, json: async () => ({ error: { message: 'invalid x-api-key' } }) }));
  await assert.rejects(fit({ provider: 'anthropic', key: 'k', fetch: bad.fetch }, RESUME, POST), /didn't accept your key/);
  const no = fake(() => ok({ stop_reason: 'refusal', content: [] }));
  await assert.rejects(fit({ provider: 'anthropic', key: 'k', fetch: no.fetch }, RESUME, POST), /couldn't help/);
});
