import { element } from './lib/dom.js';
import { TOOLS } from './tools/index.js';

const rail = document.getElementById('rail');
const main = document.getElementById('main');
const SLIDERS =
  '<path d="M4 7h8m6 0h2M4 17h2m6 0h8"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>';

function railButton(title, icon, onclick) {
  const button = element('button', { title, onclick });
  button.setAttribute('aria-label', title);
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`;
  return button;
}

const styles = new Map();
function loadStyle(id) {
  if (!styles.has(id)) {
    const link = element('link', { rel: 'stylesheet', href: `tools/${id}/panel.css` });
    styles.set(id, new Promise((resolve) => (link.onload = link.onerror = resolve)));
    document.head.append(link);
  }
  return styles.get(id);
}

let opened; // AbortController of the panel on screen
async function open(tool) {
  opened?.abort();
  const { signal } = (opened = new AbortController());
  localStorage.setItem('tool', tool.id);
  for (const { id } of TOOLS) {
    if (id === tool.id) buttons[id].setAttribute('aria-current', 'page');
    else buttons[id].removeAttribute('aria-current');
  }

  const root = element('div', { className: `panel ${tool.id}` });
  try {
    const [{ mount }] = await Promise.all([import(`./tools/${tool.id}/panel.js`), loadStyle(tool.id)]);
    if (signal.aborted) return;
    main.replaceChildren(element('h1', { textContent: tool.title }), root);
    await mount(root, signal);
  } catch (error) {
    if (signal.aborted) return;
    console.error(error);
    root.replaceChildren(element('p', { className: 'status error', textContent: `This tool did not open: ${error.message}` }));
  }
}

const buttons = Object.fromEntries(
  TOOLS.map((tool) => [tool.id, railButton(tool.title, tool.icon, () => open(tool))]),
);
const settings = railButton('Settings', SLIDERS, () => chrome.runtime.openOptionsPage());
settings.className = 'settings';
rail.append(...Object.values(buttons), settings);

await open(TOOLS.find(({ id }) => id === localStorage.getItem('tool')) ?? TOOLS[0]);
