// Pure decisions, no chrome.* calls, so they can be tested with plain Node.

export function isSuspended(tab) {
  return Boolean(tab.discarded) || tab.status === 'unloaded';
}

/** One entry per line: "example.com" (and its subdomains) or "example.com/path". */
export function parseSites(text) {
  const sites = [];
  const invalid = [];
  for (const line of text.split('\n')) {
    const raw = line.trim();
    if (!raw) continue;
    const site = normalizeSite(raw);
    if (!site) invalid.push(raw);
    else if (!sites.includes(site)) sites.push(site);
  }
  return { sites, invalid };
}

function normalizeSite(raw) {
  if (/\s/.test(raw)) return null;
  const bare = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/^\*\./, '');
  let url;
  try {
    url = new URL(`http://${bare}`);
  } catch {
    return null;
  }
  if (!url.hostname || url.hostname.includes('*')) return null;
  const host = url.hostname.replace(/^www\./, '');
  return host + url.pathname.replace(/\/+$/, '');
}

export function matchesSite(tabUrl, sites) {
  let url;
  try {
    url = new URL(tabUrl);
  } catch {
    return false;
  }
  return sites.some((site) => {
    const slash = site.indexOf('/');
    const host = slash < 0 ? site : site.slice(0, slash);
    const path = slash < 0 ? '' : site.slice(slash);
    if (url.hostname !== host && !url.hostname.endsWith(`.${host}`)) return false;
    return !path || url.pathname === path || url.pathname.startsWith(`${path}/`);
  });
}

/** May a group or automatic action suspend this tab? Tabs on screen are always left alone. */
export function isEligible(tab, settings) {
  if (tab.active || isSuspended(tab)) return false;
  if (settings.skipAudible && tab.audible) return false;
  if (settings.skipPinned && tab.pinned) return false;
  return !matchesSite(tab.pendingUrl || tab.url || '', settings.neverSuspend);
}

/**
 * lastAccessed is when a tab was opened, not when it was left, so a tab read for an hour
 * would look an hour idle the moment you switch away. leftAt covers that.
 */
export function isIdle(tab, settings, leftAt, now) {
  const lastUsed = Math.max(tab.lastAccessed ?? 0, leftAt ?? 0);
  return lastUsed > 0 && now - lastUsed >= settings.idleMinutes * 60_000;
}

/** Tab to show in place of a visible tab being suspended: the most recent one still loaded. */
export function pickSuccessor(tabs, tabId) {
  return tabs
    .filter((tab) => tab.id !== tabId && !isSuspended(tab))
    .sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
}
