/**
 * Settings of one section (a tool, or 'general'), stored under their own key.
 * Until version 1 everything was in one flat 'settings' object. It is still read
 * for a section that has not been saved since, so an update keeps the settings.
 */
export function defineSettings(section, defaults) {
  const key = `settings.${section}`;
  return {
    defaults: Object.freeze(defaults),
    async get() {
      const stored = await chrome.storage.local.get([key, 'settings']);
      return withDefaults(defaults, stored[key] ?? stored.settings);
    },
    async save(values) {
      await chrome.storage.local.set({ [key]: values });
    },
    onChanged(callback) {
      chrome.storage.local.onChanged.addListener((changes) => {
        if (key in changes) callback();
      });
    },
  };
}

/** Only the known settings, each with its default when it is missing. */
export function withDefaults(defaults, stored = {}) {
  return Object.fromEntries(Object.entries(defaults).map(([name, value]) => [name, stored[name] ?? value]));
}

export const general = defineSettings('general', { showContextMenu: true });
