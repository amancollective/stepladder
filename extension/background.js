// Stepladder's background: opens the side panel when you press the toolbar button, and keeps the
// button's badge showing how many follow-ups are due. It reads nothing from web pages.
import { dueToday } from './lib/core.js';

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

async function badge() {
  const { applications = [] } = await chrome.storage.local.get('applications');
  const n = dueToday(applications, today()).length;
  await chrome.action.setBadgeText({ text: n ? String(n) : '' });
  await chrome.action.setBadgeBackgroundColor({ color: '#2350A8' });
  await chrome.action.setTitle({ title: n ? `Stepladder: ${n} follow-up${n === 1 ? '' : 's'} due` : 'Open Stepladder beside this page' });
}

chrome.runtime.onInstalled.addListener(async (d) => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  await chrome.alarms.create('badge', { periodInMinutes: 60 });
  await badge();
  if (d.reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('app.html#/welcome') });
});
chrome.runtime.onStartup.addListener(badge);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'badge') badge(); });
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.applications) badge(); });
