import { getSettings } from './lib/settings.js';
import { isEligible, isSuspended } from './lib/rules.js';

const $ = (id) => document.getElementById(id);
const [current] = await chrome.tabs.query({ active: true, currentWindow: true });

function favicon(url) {
  const src = new URL(chrome.runtime.getURL('/_favicon/'));
  src.searchParams.set('pageUrl', url);
  src.searchParams.set('size', '32');
  return src.href;
}

function element(tag, props) {
  return Object.assign(document.createElement(tag), props);
}

function row(tab) {
  const suspended = isSuspended(tab);
  const title = tab.title || tab.url || 'Untitled';
  const item = element('li', { className: suspended ? 'suspended' : '' });
  if (tab.id === current?.id) item.classList.add('current');

  const open = element('button', { className: 'open', title });
  open.append(
    element('img', { src: favicon(tab.url ?? ''), alt: '' }),
    element('span', { className: 'title', textContent: title }),
  );
  open.onclick = async () => {
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    window.close();
  };
  item.append(open);

  if (suspended) {
    item.append(element('span', { className: 'state', textContent: 'Suspended' }));
  } else {
    const button = element('button', { className: 'suspend', textContent: 'Suspend' });
    button.setAttribute('aria-label', `Suspend ${title}`);
    button.onclick = () => act(button, { action: 'suspend-current', tabId: tab.id });
    item.append(button);
  }
  return item;
}

async function render() {
  const [settings, tabs] = await Promise.all([getSettings(), chrome.tabs.query({})]);
  const windowIds = [...new Set(tabs.map((tab) => tab.windowId))].sort(
    (a, b) => (b === current?.windowId) - (a === current?.windowId),
  );

  const scroll = $('tabs').scrollTop;
  $('tabs').replaceChildren(
    ...windowIds.flatMap((windowId, i) => {
      const list = element('ul', {});
      list.append(...tabs.filter((tab) => tab.windowId === windowId).map(row));
      if (windowIds.length === 1) return [list];
      return [element('h2', { textContent: i === 0 ? 'This window' : `Window ${i + 1}` }), list];
    }),
  );
  $('tabs').scrollTop = scroll;

  const eligible = tabs.filter(
    (tab) =>
      isEligible(tab, settings) && (settings.scope === 'all' || tab.windowId === current?.windowId),
  ).length;
  $('others').textContent = eligible
    ? `Suspend ${eligible} other tab${eligible === 1 ? '' : 's'}`
    : 'No other tabs to suspend';
  $('others').disabled = !eligible;
  $('current').disabled = !current;
  $('summary').textContent = `${tabs.filter(isSuspended).length} of ${tabs.length} tabs suspended`;
}

async function act(button, message) {
  button.disabled = true;
  const { failed, error } = await chrome.runtime.sendMessage(message);
  const problem = error || (failed.length && `Chrome could not suspend: ${failed.join(', ')}`);
  $('status').hidden = !problem;
  $('status').className = 'error';
  $('status').textContent = problem || '';
  await render();
}

$('current').onclick = () => act($('current'), { action: 'suspend-current', tabId: current.id });
$('others').onclick = () => act($('others'), { action: 'suspend-others', windowId: current?.windowId });
$('settings').onclick = () => chrome.runtime.openOptionsPage();

let timer;
const refresh = () => {
  clearTimeout(timer);
  timer = setTimeout(render, 80);
};
for (const event of ['onUpdated', 'onRemoved', 'onReplaced', 'onCreated']) {
  chrome.tabs[event].addListener(refresh);
}
await render();
