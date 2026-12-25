export const DEFAULTS = Object.freeze({
  mode: 'manual', // 'manual' | 'automatic'
  idleMinutes: 30,
  skipAudible: true,
  skipPinned: true,
  neverSuspend: [], // see parseSites() in rules.js
  scope: 'all', // 'all' windows | 'window' (the current one)
  showBadge: true,
  showContextMenu: true,
});

export async function getSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, ...settings };
}

export async function saveSettings(settings) {
  await chrome.storage.local.set({ settings });
}
