/* The demo on the website: Stepladder's own pages, with a pretend browser underneath. Your data is
   kept in this tab only, and instead of an AI, the demo has answers ready for its sample job posts. */
(function () {
  'use strict';
  var KEY = 'stepladder-demo';
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function day(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var RESUME = [
    'Sam Rivera',
    'Columbus, Ohio · sam.rivera@example.com · (555) 010-4477',
    '',
    'EXPERIENCE',
    'Shift lead, Northside Café, 2021 to 2024',
    '• Managed a team at a busy café and handled stock.',
    '• Made the weekly rota for 8 staff.',
    '• Trained new starters on the till and food safety.',
    '• Counted stock every Monday and placed orders with three suppliers.',
    'Barista, Northside Café, 2019 to 2021',
    '• Served around 400 customers a day at the busiest counter in the area.',
    '• Kept the café\'s food safety records up to date.',
    '',
    'EDUCATION',
    'Certificate in Hospitality Management, Columbus State, 2020',
    '',
    'SKILLS',
    'Scheduling, stock control, Excel, food safety, training',
  ].join('\n');
  var FITS = {
    northgate: { role: 'Store Operations Lead', company: 'Northgate Retail', requirements: [
      { need: 'Leading a team', evidence: '• Managed a team at a busy café and handled stock.' },
      { need: 'Scheduling and rotas', evidence: '• Made the weekly rota for 8 staff.' },
      { need: 'Inventory and ordering', evidence: '• Counted stock every Monday and placed orders with three suppliers.' },
      { need: 'Training staff', evidence: '• Trained new starters on the till and food safety.' },
      { need: 'Budget reporting', evidence: '' },
      { need: 'Retail point-of-sale systems', evidence: '' },
    ], suggestions: [
      { from: 'Managed a team at a busy café and handled stock.', to: 'Led a team of 8 at a café serving around 400 customers a day, and ran its stock system.', why: 'Brings your team leadership forward, which the job lists first.' },
      { from: 'Made the weekly rota for 8 staff.', to: 'Built the weekly rota for a team of 8, covering every opening hour.', why: 'Matches "scheduling and rotas" in the post.' },
      { from: 'Counted stock every Monday and placed orders with three suppliers.', to: 'Ran weekly stock counts and ordering with three suppliers, keeping the café stocked.', why: 'Matches "inventory and ordering".' },
      { from: 'Trained new starters on the till and food safety.', to: 'Trained every new starter on the till and food safety, in a team that grew by 30% in a year.', why: 'Matches "training staff".' },
    ], letter: 'Dear hiring team,\n\nI\'m applying for the Store Operations Lead role at Northgate Retail. For three years I was shift lead at Northside Café, where I led a team of eight, built the weekly rota and ran the weekly stock counts and ordering with three suppliers.\n\nI also trained every new starter on the till and food safety, and kept the café\'s food safety records up to date. I\'d bring the same care for a well-run shop floor to Northgate Retail.\n\nThank you for reading. I\'d be glad to talk about the role.\n\nSam Rivera' },
    brightwell: { role: 'Operations Coordinator', company: 'Brightwell Foods', requirements: [
      { need: 'Scheduling', evidence: '• Made the weekly rota for 8 staff.' },
      { need: 'Supplier ordering', evidence: '• Counted stock every Monday and placed orders with three suppliers.' },
      { need: 'Food safety', evidence: '• Kept the café\'s food safety records up to date.' },
      { need: 'Excel', evidence: 'Scheduling, stock control, Excel, food safety, training' },
      { need: 'SQL', evidence: '' },
    ], suggestions: [
      { from: 'Counted stock every Monday and placed orders with three suppliers.', to: 'Placed weekly orders with three suppliers after counting stock every Monday.', why: 'Puts supplier ordering first, as the post does.' },
      { from: 'Kept the café\'s food safety records up to date.', to: 'Kept food safety records complete and up to date for the whole café.', why: 'Matches "food safety".' },
    ], letter: 'Dear hiring team,\n\nI\'m applying for the Operations Coordinator role at Brightwell Foods. As shift lead at Northside Café I placed weekly orders with three suppliers, built the rota for eight staff and kept our food safety records up to date.\n\nI\'d bring that organisation to your operations team.\n\nSam Rivera' },
  };
  var POSTS = {
    northgate: 'Store Operations Lead, Northgate Retail\n\nNorthgate Retail is looking for a Store Operations Lead for our Columbus store.\n\nWhat you\'ll do\n- Lead a team of 10 sales associates\n- Build weekly schedules and cover absences\n- Own inventory counts and ordering\n- Train new team members\n- Report on the store budget each month\n\nWhat we\'re looking for\n- 2+ years leading a team in retail or hospitality\n- Experience with scheduling and inventory\n- Comfortable with retail point-of-sale systems',
    brightwell: 'Operations Coordinator, Brightwell Foods\n\nBrightwell Foods makes fresh sauces for restaurants across Ohio. We need an Operations Coordinator to keep orders, suppliers and schedules running smoothly.\n\nYou will: schedule production shifts, place orders with suppliers, keep food safety paperwork current, and track stock in Excel.\n\nNice to have: SQL for our stock reports.',
  };
  function seed() {
    var apps = [
      { id: 'a1b2c3d4e5f6', title: 'Operations Coordinator', company: 'Brightwell Foods', url: '', post: POSTS.brightwell, status: 'interview', added: day(-16), applied: day(-14), followUp: day(2), notes: 'Interview with Dana on Thursday at 10.', fit: null },
      { id: 'b2c3d4e5f6a1', title: 'Front of House Manager', company: 'Lakeside Clinics café', url: '', post: '', status: 'applied', added: day(-10), applied: day(-9), followUp: day(-1), notes: '', fit: null },
      { id: 'c3d4e5f6a1b2', title: 'Logistics Assistant', company: 'Riverbend Logistics', url: '', post: '', status: 'applied', added: day(-4), applied: day(-3), followUp: day(4), notes: '', fit: null },
      { id: 'd4e5f6a1b2c3', title: 'Café Manager', company: 'Maple Street Bakery', url: '', post: '', status: 'closed', added: day(-30), applied: day(-29), followUp: '', notes: 'They went with an internal candidate.', fit: null },
    ];
    return { profile: { firstName: 'Sam', lastName: 'Rivera', email: 'sam.rivera@example.com', phone: '(555) 010-4477', city: 'Columbus', linkedin: 'https://www.linkedin.com/in/example', website: '', resume: RESUME }, applications: apps, settings: { ai: { provider: 'anthropic', key: 'demo', model: '' }, pageSize: 'letter' }, fitted: false };
  }
  function data() { try { var d = JSON.parse(sessionStorage.getItem(KEY)); if (d && d.profile) return d; } catch (e) { /* first visit */ } return seed(); }
  function put(d) { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } }
  var listeners = [];
  window.addEventListener('storage', function (ev) { if (ev.key === KEY) listeners.forEach(function (fn) { fn({}, 'local'); }); });

  window.chrome = {
    storage: {
      local: {
        get: async function (keys) { var d = data(); var out = {}; [].concat(keys).forEach(function (k) { if (d[k] !== undefined) out[k] = JSON.parse(JSON.stringify(d[k])); }); return out; },
        set: async function (part) { var d = data(); Object.keys(part).forEach(function (k) { d[k] = JSON.parse(JSON.stringify(part[k])); }); put(d); },
        clear: async function () { try { sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } var d = seed(); d.profile = { firstName: '', lastName: '', email: '', phone: '', city: '', linkedin: '', website: '', resume: '' }; d.applications = []; d.settings.ai.key = ''; put(d); },
      },
      onChanged: { addListener: function (fn) { listeners.push(fn); } },
    },
    tabs: { query: async function () { return [{ id: 1 }]; }, create: function (o) { window.open(o.url, '_blank'); } },
    runtime: { getURL: function (p) { return p; } },
    // The demo's page beside the panel stands in for a real tab.
    scripting: {
      executeScript: async function (o) {
        var page = window.parent !== window && window.parent.demoPage;
        if (!page) throw new Error('No page');
        if (o.files) return [{ result: true }];
        if (o.func && o.func.name === 'readPage') return [{ result: page.read() }];
        if (o.func && o.func.name === 'fillPage') return [{ result: page.fill(o.args[0]) }];
        throw new Error('Not in the demo');
      },
    },
  };

  window.STEPLADDER_DEMO = {
    fit: async function (resume, post) {
      var which = /Northgate Retail/.test(post) ? 'northgate' : /Brightwell Foods/.test(post) ? 'brightwell' : null;
      if (!which) throw new Error('In the demo, Stepladder only knows its two sample job posts. With your own AI key, it reads any job post.');
      await new Promise(function (r) { setTimeout(r, 700); });
      var core = await import('./lib/core.js');
      return core.readFit(JSON.parse(JSON.stringify(FITS[which])), resume);
    },
    bar: function () {
      var span = document.createElement('span');
      span.textContent = 'Demo with a made-up job seeker. Instead of an AI, it has answers ready for two sample job posts, and changes stay in this tab. ';
      var a = document.createElement('a');
      a.href = 'try.html';
      a.textContent = 'Try the side panel on a job post';
      span.appendChild(a);
      return span;
    },
    POSTS: POSTS,
  };
})();
