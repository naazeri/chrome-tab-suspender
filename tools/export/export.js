// Pure functions, no chrome.* calls, so they can be tested with plain Node.

export const tabUrl = (tab) => tab.url || tab.pendingUrl || '';
export const tabTitle = (tab) => tab.title || tabUrl(tab) || 'Untitled';

/** Tabs whose title or address contains the text. */
export function filterTabs(tabs, text) {
  const wanted = text.trim().toLowerCase();
  return tabs.filter((tab) => `${tabTitle(tab)}\n${tabUrl(tab)}`.toLowerCase().includes(wanted));
}

/** The ids from one to the other, in either direction; only `to` when `from` is not in the list. */
export function rangeIds(ids, from, to) {
  const a = ids.indexOf(from);
  const b = ids.indexOf(to);
  return a < 0 || b < 0 ? [to] : ids.slice(Math.min(a, b), Math.max(a, b) + 1);
}

export function toCsv(tabs) {
  const rows = [['url', 'title'], ...tabs.map((tab) => [tabUrl(tab), tabTitle(tab)])];
  // Excel only reads the file as UTF-8 when it starts with this mark.
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',') + '\r\n').join('');
}

function cell(value) {
  // A page chooses its own title, and spreadsheets run a cell that starts like this as a formula.
  const safe = /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** tabs-2026-12-27-1730.csv, in local time. */
export function fileName(date) {
  const two = (number) => String(number).padStart(2, '0');
  const day = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
  return `tabs-${day}-${two(date.getHours())}${two(date.getMinutes())}.csv`;
}
