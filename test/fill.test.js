import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'extension/lib/fill.js'), 'utf8'), { globalThis: ctx });
const { fieldFor, valueFor } = ctx.StepladderFill;

test('form fields are matched to your details by what they say about themselves', () => {
  assert.equal(fieldFor({ autocomplete: 'given-name' }), 'firstName');
  assert.equal(fieldFor({ autocomplete: 'section-1 email' }), 'email');
  assert.equal(fieldFor({ type: 'tel', name: 'x' }), 'phone');
  assert.equal(fieldFor({ name: 'last_name' }), 'lastName');
  assert.equal(fieldFor({ label: 'Full name *' }), 'fullName');
  assert.equal(fieldFor({ name: 'urls[LinkedIn]' }), 'linkedin');
  assert.equal(fieldFor({ label: 'Where are you based?' }), 'city');
  assert.equal(fieldFor({ placeholder: 'Portfolio or GitHub' }), 'website');
  // Never: passwords, files, things about other people
  assert.equal(fieldFor({ type: 'password', name: 'email' }), null);
  assert.equal(fieldFor({ type: 'file', label: 'Resume' }), null);
  assert.equal(fieldFor({ label: 'Emergency contact phone' }), null);
  assert.equal(fieldFor({ label: 'Hiring manager\'s name' }), null);
  assert.equal(fieldFor({ label: 'Current company name' }), null);
  assert.equal(fieldFor({ label: 'Salary expectations' }), null);
  assert.equal(valueFor('fullName', { firstName: 'Sam', lastName: 'Rivera' }), 'Sam Rivera');
  assert.equal(valueFor('website', {}), '');
});
