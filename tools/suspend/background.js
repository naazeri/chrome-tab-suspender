import { queue } from '../../lib/queue.js';
import { isSuspended } from './rules.js';
import { settings } from './settings.js';
import { suspendIdle, suspendOthers, suspendTab } from './suspend.js';

const ALARM = 'suspend-idle';

// --- When each tab was last left (see isIdle in rules.js) ---

const inUsage = queue();

async function updateUsage(change) {
  let { usage } = await chrome.storage.session.get('usage');
  if (!usage) {
    usage = { active: {}, leftAt: {} };
    for (const tab of await chrome.tabs.query({ active: true })) usage.active[tab.windowId] = tab.id;
  }
  change?.(usage);
  await chrome.storage.session.set({ usage });
  return usage;
}

chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  const now = Date.now();
  inUsage(() =>
    updateUsage((usage) => {
      const previous = usage.active[windowId];
      if (previous !== undefined && previous !== tabId) usage.leftAt[previous] = now;
      usage.active[windowId] = tabId;
    }),
  );
});

chrome.tabs.onReplaced.addListener((addedId, removedId) => {
  inUsage(() =>
    updateUsage((usage) => {
      if (removedId in usage.leftAt) usage.leftAt[addedId] = usage.leftAt[removedId];
      delete usage.leftAt[removedId];
      for (const id in usage.active) if (usage.active[id] === removedId) usage.active[id] = addedId;
    }),
  );
  refreshBadge();
});

chrome.tabs.onRemoved.addListener((tabId) => {
  inUsage(() => updateUsage((usage) => delete usage.leftAt[tabId]));
  refreshBadge();
});

chrome.windows.onRemoved.addListener((windowId) => {
  inUsage(() => updateUsage((usage) => delete usage.active[windowId]));
});

// --- Automatic mode ---

chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name !== ALARM) return;
  const usage = await inUsage(() => updateUsage());
  await suspendIdle(usage?.leftAt ?? {});
});

async function syncAlarm() {
  const { mode } = await settings.get();
  if (mode !== 'automatic') await chrome.alarms.clear(ALARM);
  else if (!(await chrome.alarms.get(ALARM))) await chrome.alarms.create(ALARM, { periodInMinutes: 1 });
}

// --- Number on the icon ---

let badgeTimer;
function refreshBadge() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(async () => {
    const [{ showBadge }, tabs] = await Promise.all([settings.get(), chrome.tabs.query({})]);
    const count = showBadge ? tabs.filter(isSuspended).length : 0;
    await chrome.action.setBadgeBackgroundColor({ color: '#4b5a78' });
    await chrome.action.setBadgeTextColor({ color: '#ffffff' });
    await chrome.action.setBadgeText({ text: count ? String(count) : '' });
  }, 100);
}

chrome.tabs.onCreated.addListener(refreshBadge);
chrome.tabs.onUpdated.addListener((_id, change) => {
  if ('discarded' in change || 'status' in change) refreshBadge();
});

// --- What the menu, the shortcuts and the popup can ask for ---

export default {
  menu: [
    { id: 'suspend-current', title: 'Suspend this tab' },
    { id: 'suspend-others', title: 'Suspend other tabs' },
  ],
  actions: {
    'suspend-current': ({ tabId }) => suspendTab(tabId),
    'suspend-others': ({ windowId }) => suspendOthers(windowId),
  },
};

settings.onChanged(() => {
  syncAlarm();
  refreshBadge();
});

inUsage(() => updateUsage());
syncAlarm();
refreshBadge();
