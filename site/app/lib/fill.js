/* Fills the basic fields of a job application form (name, email, phone, city, LinkedIn, website)
   for you to check. It only fills empty fields, marks each one it filled, and never presses
   Submit or anything else. The extension puts this file into the page when you ask it to fill
   a form; it's a plain script so it can run there. */
(function () {
  'use strict';
  var RULES = [
    ['email', ['email'], /e-?mail/],
    ['phone', ['tel', 'tel-national'], /phone|mobile|telephone|\btel\b/],
    ['firstName', ['given-name'], /first.?name|given.?name|forename|\bfname\b/],
    ['lastName', ['family-name'], /last.?name|family.?name|surname|\blname\b/],
    ['fullName', ['name'], /^(your )?(full )?name\b|full.?name|legal.?name/],
    ['linkedin', [], /linked.?in/],
    ['city', ['address-level2'], /\bcity\b|\btown\b|location|where.*based/],
    ['website', ['url'], /website|portfolio|personal.?site|github|\burl\b/],
  ];
  var SKIP_TYPES = ['hidden', 'password', 'file', 'submit', 'button', 'checkbox', 'radio', 'reset', 'image', 'date', 'number', 'range', 'color', 'search'];

  /** Which of your details a field asks for, from { autocomplete, name, id, placeholder, label, aria, type }. */
  function fieldFor(f) {
    f = f || {};
    var type = String(f.type || '').toLowerCase();
    if (SKIP_TYPES.indexOf(type) >= 0) return null;
    var auto = String(f.autocomplete || '').toLowerCase().split(/\s+/).pop();
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].indexOf(auto) >= 0) return RULES[i][0];
    if (type === 'email') return 'email';
    if (type === 'tel') return 'phone';
    var words = [f.label, f.name, f.id, f.placeholder, f.aria].map(function (x) { return String(x || '').toLowerCase().replace(/[_\-[\]]+/g, ' '); }).join(' | ');
    // Fields about other people or other things are left alone.
    if (/company|employer|referr|reference|emergency|manager|school|university|salary|hiring/.test(words)) return null;
    for (var j = 0; j < RULES.length; j++) if (RULES[j][2].test(words)) return RULES[j][0];
    return null;
  }
  function valueFor(key, p) {
    p = p || {};
    if (key === 'fullName') return [p.firstName, p.lastName].filter(Boolean).join(' ');
    return String(p[key] || '');
  }
  function labelOf(el) {
    var doc = el.ownerDocument;
    var t = '';
    if (el.id) { var l = doc.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]'); if (l) t = l.textContent; }
    if (!t && el.closest('label')) t = el.closest('label').textContent;
    if (!t && el.getAttribute('aria-labelledby')) t = el.getAttribute('aria-labelledby').split(/\s+/).map(function (id) { var n = doc.getElementById(id); return n ? n.textContent : ''; }).join(' ');
    return String(t).replace(/\s+/g, ' ').replace(/\*/g, '').trim().slice(0, 80);
  }
  function shown(el) {
    if (el.disabled || el.readOnly || el.closest('[hidden], [aria-hidden="true"]')) return false;
    var s = el.ownerDocument.defaultView.getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden';
  }
  function setValue(el, v) {
    var proto = el.tagName === 'TEXTAREA' ? el.ownerDocument.defaultView.HTMLTextAreaElement.prototype : el.ownerDocument.defaultView.HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, v); else el.value = v; // works with forms built in React and the like
    el.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true }));
    el.dispatchEvent(new el.ownerDocument.defaultView.Event('change', { bubbles: true }));
  }
  function banner(doc, n) {
    var old = doc.getElementById('stepladder-banner');
    if (old) old.remove();
    var host = doc.createElement('div');
    host.id = 'stepladder-banner';
    host.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2147483647;';
    var root = host.attachShadow ? host.attachShadow({ mode: 'closed' }) : host;
    var box = doc.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'font:14px/1.4 system-ui,sans-serif;background:#0F2554;color:#fff;padding:12px 14px;border-radius:10px;max-width:320px;box-shadow:0 8px 24px rgba(15,37,84,.3);';
    box.textContent = n ? 'Stepladder filled ' + n + (n === 1 ? ' field' : ' fields') + ', marked in green. Check them, then send it yourself.' : 'Stepladder found no empty fields it knows how to fill.';
    var close = doc.createElement('button');
    close.textContent = 'OK';
    close.style.cssText = 'margin-left:10px;background:#22B07D;color:#0F2554;border:0;border-radius:6px;padding:3px 10px;font-weight:600;cursor:pointer;';
    close.addEventListener('click', function () { host.remove(); });
    box.appendChild(close);
    root.appendChild(box);
    (doc.body || doc.documentElement).appendChild(host);
  }

  /** Fills the empty fields Stepladder knows on a page. Returns { filled: [{ key, label }], left: n }. */
  function fillDocument(doc, profile) {
    var filled = [], left = 0;
    var els = doc.querySelectorAll('input, textarea');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.tagName === 'TEXTAREA' || !shown(el)) continue;
      var label = labelOf(el);
      var key = fieldFor({ autocomplete: el.getAttribute('autocomplete'), name: el.name, id: el.id, placeholder: el.placeholder, label: label, aria: el.getAttribute('aria-label'), type: el.getAttribute('type') || 'text' });
      if (!key) continue;
      var v = valueFor(key, profile);
      if (!v) continue;
      if (el.value.trim()) { left++; continue; }
      setValue(el, v);
      el.style.outline = '3px solid #22B07D';
      el.style.outlineOffset = '1px';
      el.setAttribute('data-stepladder', 'filled');
      filled.push({ key: key, label: label || el.getAttribute('aria-label') || el.name || key });
    }
    banner(doc, filled.length);
    return { filled: filled, left: left };
  }

  globalThis.StepladderFill = { fieldFor: fieldFor, valueFor: valueFor, labelOf: labelOf, fillDocument: fillDocument };
})();
