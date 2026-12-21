// The made-up job board on the demo's "try" page, and what the side panel can do to it.
(function () {
  'use strict';
  var post = document.getElementById('post');
  var text = 'Northgate Retail is looking for a Store Operations Lead for our Columbus store.\n\nWhat you\'ll do\n- Lead a team of 10 sales associates\n- Build weekly schedules and cover absences\n- Own inventory counts and ordering\n- Train new team members\n- Report on the store budget each month\n\nWhat we\'re looking for\n- 2+ years leading a team in retail or hospitality\n- Experience with scheduling and inventory\n- Comfortable with retail point-of-sale systems';
  text.split('\n\n').forEach(function (block) {
    var lines = block.split('\n');
    if (lines.length > 1 && lines.slice(1).every(function (l) { return l.indexOf('- ') === 0; })) {
      var h = document.createElement('h3'); h.textContent = lines[0]; post.appendChild(h);
      var ul = document.createElement('ul');
      lines.slice(1).forEach(function (l) { var li = document.createElement('li'); li.textContent = l.slice(2); ul.appendChild(li); });
      post.appendChild(ul);
    } else { var p = document.createElement('p'); p.textContent = block; post.appendChild(p); }
  });
  document.getElementById('apply').addEventListener('submit', function (ev) { ev.preventDefault(); document.getElementById('note').hidden = false; });
  window.demoPage = {
    read: function () { return { title: 'Store Operations Lead | Northgate Retail', url: location.href.split('#')[0].replace(/try\.html.*$/, 'try.html'), heading: 'Store Operations Lead', text: 'Store Operations Lead, Northgate Retail\n\n' + text, selected: false }; },
    fill: function (profile) { return window.StepladderFill.fillDocument(document, profile); },
  };
})();
