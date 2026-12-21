// Where Stepladder keeps your details: the browser's extension storage, on this computer only.
// Nothing is synced to an account. In the demo on the website, it's kept in the page instead.
const area = () => globalThis.chrome?.storage?.local;

export const EMPTY = { profile: { firstName: '', lastName: '', email: '', phone: '', city: '', linkedin: '', website: '', resume: '' }, applications: [], settings: { ai: { provider: 'anthropic', key: '', model: '' }, pageSize: 'letter' } };

export async function load() {
  const d = await area().get(['profile', 'applications', 'settings']);
  return {
    profile: { ...EMPTY.profile, ...d.profile },
    applications: Array.isArray(d.applications) ? d.applications : [],
    settings: { ...EMPTY.settings, ...d.settings, ai: { ...EMPTY.settings.ai, ...d.settings?.ai } },
  };
}
export async function save(part) { await area().set(part); }
export async function clearAll() { await area().clear(); }
/** Calls fn whenever another Stepladder page changes the data. */
export function onChange(fn) { globalThis.chrome?.storage?.onChanged?.addListener((changes, name) => { if (name === 'local') fn(changes); }); }
