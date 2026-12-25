import { DEFAULTS, getSettings, saveSettings } from './lib/settings.js';
import { parseSites } from './lib/rules.js';

const form = document.getElementById('form');
const fields = form.elements;
const saved = document.getElementById('saved');
const sitesError = document.getElementById('sitesError');
const CHECKBOXES = ['skipAudible', 'skipPinned', 'showBadge', 'showContextMenu'];

function show(settings) {
  fields.mode.value = settings.mode;
  fields.scope.value = settings.scope;
  fields.idleMinutes.value = settings.idleMinutes;
  fields.neverSuspend.value = settings.neverSuspend.join('\n');
  for (const name of CHECKBOXES) fields[name].checked = settings[name];
  fields.idleMinutes.disabled = settings.mode !== 'automatic';
  sitesError.textContent = '';
}

let timer;
function confirmSaved() {
  saved.textContent = 'Saved';
  clearTimeout(timer);
  timer = setTimeout(() => (saved.textContent = ''), 2000);
}

form.addEventListener('change', async () => {
  fields.idleMinutes.disabled = fields.mode.value !== 'automatic';
  if (!fields.idleMinutes.disabled && !fields.idleMinutes.reportValidity()) return;

  const { sites, invalid } = parseSites(fields.neverSuspend.value);
  sitesError.textContent = invalid.length ? `Not a site address, so not saved: ${invalid.join(', ')}` : '';

  const settings = {
    mode: fields.mode.value,
    scope: fields.scope.value,
    idleMinutes: fields.idleMinutes.valueAsNumber || DEFAULTS.idleMinutes,
    neverSuspend: sites,
  };
  for (const name of CHECKBOXES) settings[name] = fields[name].checked;
  await saveSettings(settings);
  confirmSaved();
});

form.addEventListener('submit', (event) => event.preventDefault());

document.getElementById('reset').onclick = async () => {
  if (!confirm('Reset all settings to defaults? Your list of sites will be cleared.')) return;
  await saveSettings({ ...DEFAULTS });
  show(DEFAULTS);
  confirmSaved();
};

document.getElementById('shortcuts').onclick = () =>
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });

show(await getSettings());
