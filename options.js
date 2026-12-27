import { element } from './lib/dom.js';
import { general } from './lib/settings.js';
import { TOOLS } from './tools/index.js';

const $ = (id) => document.getElementById(id);

let timer;
function confirmSaved() {
  $('saved').textContent = 'Saved';
  clearTimeout(timer);
  timer = setTimeout(() => ($('saved').textContent = ''), 2000);
}

// Each tool with settings draws its own part and returns { reset }.
const parts = [];
for (const tool of TOOLS.filter(({ hasOptions }) => hasOptions)) {
  const root = element('form', {});
  root.addEventListener('submit', (event) => event.preventDefault());
  $('tools').append(element('h2', { textContent: tool.title }), root);
  const { mount } = await import(`./tools/${tool.id}/options.js`);
  parts.push(await mount(root, confirmSaved));
}

const menu = $('showContextMenu');
menu.checked = (await general.get()).showContextMenu;
menu.onchange = async () => {
  await general.save({ showContextMenu: menu.checked });
  confirmSaved();
};

$('reset').onclick = async () => {
  if (!confirm('Reset the settings of all tools to defaults? Your list of sites will be cleared.')) return;
  await general.save({ ...general.defaults });
  menu.checked = general.defaults.showContextMenu;
  for (const part of parts) await part.reset();
  confirmSaved();
};

$('shortcuts').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });

// Chrome may skip the suggested shortcuts, so show the ones that really work.
async function showShortcuts() {
  const commands = (await chrome.commands.getAll()).filter(({ name }) => name !== '_execute_action');
  $('keys').replaceChildren(
    ...commands.flatMap(({ description, shortcut }) => [
      element('dt', { textContent: description }),
      element('dd', { textContent: shortcut || 'Not set' }),
    ]),
  );
  $('keysHelp').hidden = commands.every(({ shortcut }) => shortcut);
}

// Coming back from Chrome's shortcuts page.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) showShortcuts();
});
await showShortcuts();
