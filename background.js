import { queue } from './lib/queue.js';
import { general } from './lib/settings.js';
import { BACKGROUND } from './tools/background.js';

const actions = Object.assign({}, ...BACKGROUND.map((tool) => tool.actions));

async function run(action, target) {
  if (!Object.hasOwn(actions, action)) throw new Error(`Unknown action: ${action}`);
  return actions[action](target);
}

const inMenu = queue();
function syncMenu() {
  return inMenu(async () => {
    const { showContextMenu } = await general.get();
    await chrome.contextMenus.removeAll();
    if (!showContextMenu) return;
    for (const item of BACKGROUND.flatMap((tool) => tool.menu ?? [])) {
      chrome.contextMenus.create({ contexts: ['page', 'action'], ...item });
    }
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (tab) run(info.menuItemId, { tabId: tab.id, windowId: tab.windowId }).catch(console.error);
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (tab) run(command, { tabId: tab.id, windowId: tab.windowId }).catch(console.error);
});

// The popup asks the worker to act, because switching tabs closes the popup mid-way.
chrome.runtime.onMessage.addListener(({ action, ...target }, _sender, respond) => {
  run(action, target).then(respond, (error) => respond({ error: error.message }));
  return true;
});

general.onChanged(syncMenu);
chrome.runtime.onInstalled.addListener(syncMenu);
chrome.runtime.onStartup.addListener(syncMenu);
