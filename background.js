import { getSettings } from './lib/settings.js';
import { isSuspended } from './lib/rules.js';
import { suspendIdle, suspendOthers, suspendTab } from './lib/suspend.js';

const ALARM = 'suspend-idle';

/** Runs async jobs one after another, so overlapping events cannot undo each other. */
function queue() {
  let tail = Promise.resolve();
  return (job) => (tail = tail.then(job).catch((error) => console.error(error)));
}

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
  const { mode } = await getSettings();
  if (mode !== 'automatic') await chrome.alarms.clear(ALARM);
  else if (!(await chrome.alarms.get(ALARM))) await chrome.alarms.create(ALARM, { periodInMinutes: 1 });
}

// --- Number on the icon ---

let badgeTimer;
function refreshBadge() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(async () => {
    const [{ showBadge }, tabs] = await Promise.all([getSettings(), chrome.tabs.query({})]);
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

// --- Right-click menu ---

const inMenu = queue();
function syncMenu() {
  return inMenu(async () => {
    const { showContextMenu } = await getSettings();
    await chrome.contextMenus.removeAll();
    if (!showContextMenu) return;
    const contexts = ['page', 'action'];
    chrome.contextMenus.create({ id: 'suspend-current', title: 'Suspend this tab', contexts });
    chrome.contextMenus.create({ id: 'suspend-others', title: 'Suspend other tabs', contexts });
  });
}

// --- Entry points: menu, shortcuts, popup ---

function run(action, tabId, windowId) {
  if (action === 'suspend-current') return suspendTab(tabId);
  if (action === 'suspend-others') return suspendOthers(windowId);
  throw new Error(`Unknown action: ${action}`);
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (tab) run(info.menuItemId, tab.id, tab.windowId).catch(console.error);
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (tab) run(command, tab.id, tab.windowId).catch(console.error);
});

// The popup asks the worker to do it, because switching tabs closes the popup mid-way.
chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  Promise.resolve()
    .then(() => run(message.action, message.tabId, message.windowId))
    .then(respond, (error) => respond({ suspended: 0, failed: [], error: error.message }));
  return true;
});

chrome.storage.local.onChanged.addListener(({ settings }) => {
  if (!settings) return;
  syncAlarm();
  syncMenu();
  refreshBadge();
});

chrome.runtime.onInstalled.addListener(syncMenu);
chrome.runtime.onStartup.addListener(syncMenu);

inUsage(() => updateUsage());
syncAlarm();
refreshBadge();
