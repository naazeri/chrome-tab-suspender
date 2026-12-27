import { settings as store } from './settings.js';
import { isEligible, isIdle, isSuspended, pickSuccessor } from './rules.js';

/** Suspends one tab the user pointed at; exceptions do not apply. Returns { suspended, failed }. */
export async function suspendTab(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (isSuspended(tab)) return { suspended: 0, failed: [] };
  if (tab.active) {
    // A tab on screen cannot stay unloaded, so show another one first.
    const siblings = await chrome.tabs.query({ windowId: tab.windowId });
    const next = pickSuccessor(siblings, tabId);
    if (next) await chrome.tabs.update(next.id, { active: true });
    else await chrome.tabs.create({ windowId: tab.windowId, active: true });
  }
  return discardAll([tab]);
}

export async function suspendOthers(windowId) {
  const settings = await store.get();
  const tabs = await chrome.tabs.query(settings.scope === 'window' ? { windowId } : {});
  return discardAll(tabs.filter((tab) => isEligible(tab, settings)));
}

export async function suspendIdle(leftAt) {
  const settings = await store.get();
  if (settings.mode !== 'automatic') return { suspended: 0, failed: [] };
  const now = Date.now();
  const tabs = await chrome.tabs.query({});
  return discardAll(
    tabs.filter((tab) => isEligible(tab, settings) && isIdle(tab, settings, leftAt[tab.id], now)),
  );
}

async function discardAll(tabs) {
  const results = await Promise.all(
    tabs.map((tab) => chrome.tabs.discard(tab.id).then(Boolean, () => false)),
  );
  return {
    suspended: results.filter(Boolean).length,
    failed: tabs.filter((_, i) => !results[i]).map((tab) => tab.title || tab.url || 'Untitled'),
  };
}
