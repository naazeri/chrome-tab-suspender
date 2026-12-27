import { element, favicon, onTabsChanged } from '../../lib/dom.js';
import { groupByWindow } from '../../lib/windows.js';
import { isEligible, isSuspended } from './rules.js';
import { settings as store } from './settings.js';

const HTML = `
  <div class="actions">
    <button id="current" class="primary">Suspend this tab</button>
    <button id="others">Suspend other tabs</button>
  </div>
  <p id="status" class="status error" role="status" hidden></p>
  <div id="tabs" class="list"></div>
  <footer><span id="summary"></span></footer>`;

export async function mount(root, signal) {
  root.innerHTML = HTML;
  const $ = (id) => root.querySelector(`#${id}`);
  const [current] = await chrome.tabs.query({ active: true, currentWindow: true });

  function row(tab) {
    const suspended = isSuspended(tab);
    const title = tab.title || tab.url || 'Untitled';
    const item = element('li', { className: suspended ? 'suspended' : '' });
    if (tab.id === current?.id) item.classList.add('current');

    const open = element(
      'button',
      { className: 'open', title },
      element('img', { src: favicon(tab.url ?? ''), alt: '' }),
      element('span', { className: 'ellipsis', textContent: title, dir: 'auto' }),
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
      const button = element('button', { className: 'one', textContent: 'Suspend' });
      button.setAttribute('aria-label', `Suspend ${title}`);
      button.onclick = () => act(button, { action: 'suspend-current', tabId: tab.id });
      item.append(button);
    }
    return item;
  }

  async function render() {
    const [settings, tabs] = await Promise.all([store.get(), chrome.tabs.query({})]);
    const groups = groupByWindow(tabs, current?.windowId);

    const scroll = $('tabs').scrollTop;
    $('tabs').replaceChildren(
      ...groups.flatMap((group) => {
        const list = element('ul', {}, ...group.tabs.map(row));
        return groups.length === 1 ? [list] : [element('h2', { textContent: group.title }), list];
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
    $('status').textContent = problem || '';
    await render();
  }

  $('current').onclick = () => act($('current'), { action: 'suspend-current', tabId: current.id });
  $('others').onclick = () => act($('others'), { action: 'suspend-others', windowId: current?.windowId });

  onTabsChanged(render, signal);
  await render();
}
