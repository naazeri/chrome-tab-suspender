import { element, favicon, onTabsChanged } from '../../lib/dom.js';
import { groupByWindow } from '../../lib/windows.js';
import { fileName, filterTabs, rangeIds, tabTitle, tabUrl, toCsv } from './export.js';

const HTML = `
  <div class="search"><input id="search" type="search" placeholder="Search title or address" aria-label="Search tabs"></div>
  <label class="row all"><input id="all" type="checkbox"><span>Select all</span></label>
  <div class="list"><div id="tabs"></div><p id="empty" class="empty" hidden>No tabs match your search.</p></div>
  <footer>
    <p id="status" class="status" role="status" hidden></p>
    <span id="count"></span>
    <span class="buttons"><button id="copy">Copy URLs</button><button id="csv" class="primary">Export CSV</button></span>
  </footer>`;

export async function mount(root, signal) {
  root.innerHTML = HTML;
  const $ = (id) => root.querySelector(`#${id}`);

  let tabs = []; // in the order of the list
  let visible = []; // ids of the tabs that match the search
  let lastClicked;
  const selected = new Set();
  const rows = new Map(); // kept between updates, so a loading tab does not disturb a click or the focus
  const groups = new Map(); // the same, per window id

  function createRow(id) {
    const row = {
      box: element('input', { type: 'checkbox' }),
      icon: element('img', { alt: '' }),
      title: element('span', { className: 'ellipsis', dir: 'auto' }),
      url: element('span', { className: 'ellipsis url' }),
    };
    row.label = element('label', { className: 'row' }, row.box, row.icon, element('span', { className: 'text' }, row.title, row.url));
    row.item = element('li', {}, row.label);
    row.box.onclick = (event) => {
      select(event.shiftKey ? rangeIds(visible, lastClicked, id) : [id], row.box.checked);
      lastClicked = id;
    };
    return row;
  }

  function createGroup(windowId) {
    const group = {
      box: element('input', { type: 'checkbox' }),
      title: element('span', {}),
      list: element('ul', {}),
    };
    group.heading = element('h2', {}, element('label', { className: 'row' }, group.box, group.title));
    group.section = element('section', {}, group.heading, group.list);
    group.box.onclick = () => toggle(visibleIn(windowId));
    return group;
  }

  const visibleIn = (windowId) => {
    const shown = new Set(visible);
    return tabs.filter((tab) => tab.windowId === windowId && shown.has(tab.id)).map((tab) => tab.id);
  };

  /** Ticks all of them, or clears them when all are ticked already. */
  const toggle = (ids) => select(ids, !ids.every((id) => selected.has(id)));

  /** Shows on a "select all" box whether all, some or none of the tabs are ticked. Returns how many. */
  function showState(box, ids) {
    const on = ids.filter((id) => selected.has(id)).length;
    box.checked = on > 0 && on === ids.length;
    box.indeterminate = on > 0 && on < ids.length;
    return on;
  }

  function select(ids, on) {
    for (const id of ids) on ? selected.add(id) : selected.delete(id);
    $('status').hidden = true;
    render();
  }

  function render() {
    visible = filterTabs(tabs, $('search').value).map((tab) => tab.id);
    const shown = new Set(visible);
    for (const [id, { item, box }] of rows) {
      item.hidden = !shown.has(id);
      box.checked = selected.has(id);
    }
    for (const [windowId, { section, heading, box }] of groups) {
      const ids = visibleIn(windowId);
      section.hidden = !ids.length;
      heading.hidden = groups.size === 1;
      showState(box, ids);
    }
    const on = showState($('all'), visible);
    $('all').disabled = !visible.length;
    $('empty').hidden = visible.length > 0;

    const hidden = selected.size - on;
    $('count').textContent = `${selected.size} of ${tabs.length} selected${hidden ? ` (${hidden} not shown)` : ''}`;
    $('copy').disabled = $('csv').disabled = !selected.size;
  }

  async function refresh() {
    const [all, current] = await Promise.all([chrome.tabs.query({}), chrome.windows.getCurrent()]);
    const windows = groupByWindow(all, current.id);
    tabs = windows.flatMap((group) => group.tabs);
    const ids = new Set(tabs.map((tab) => tab.id));
    for (const id of selected) if (!ids.has(id)) selected.delete(id);
    for (const id of rows.keys()) if (!ids.has(id)) rows.delete(id);

    for (const tab of tabs) {
      if (!rows.has(tab.id)) rows.set(tab.id, createRow(tab.id));
      const row = rows.get(tab.id);
      const src = favicon(tabUrl(tab));
      if (row.icon.src !== src) row.icon.src = src;
      row.title.textContent = tabTitle(tab);
      row.url.textContent = tabUrl(tab);
      row.label.title = `${tabTitle(tab)}\n${tabUrl(tab)}`;
    }
    const windowIds = new Set(windows.map((group) => group.windowId));
    for (const id of groups.keys()) if (!windowIds.has(id)) groups.delete(id);
    for (const { windowId, title, tabs } of windows) {
      if (!groups.has(windowId)) groups.set(windowId, createGroup(windowId));
      const group = groups.get(windowId);
      group.title.textContent = title;
      setChildren(group.list, tabs.map((tab) => rows.get(tab.id).item));
    }
    setChildren($('tabs'), windows.map(({ windowId }) => groups.get(windowId).section));
    render();
  }

  function report(text, failed = false) {
    $('status').textContent = text;
    $('status').classList.toggle('error', failed);
    $('status').hidden = false;
  }

  const chosen = () => tabs.filter((tab) => selected.has(tab.id));
  const plural = (count) => `${count} tab${count === 1 ? '' : 's'}`;

  $('search').oninput = render;
  $('all').onclick = () => toggle(visible);

  $('copy').onclick = async () => {
    const list = chosen();
    try {
      await navigator.clipboard.writeText(list.map(tabUrl).join('\n'));
      report(`Copied the addresses of ${plural(list.length)}.`);
    } catch (error) {
      report(`Could not copy: ${error.message}`, true);
    }
  };

  $('csv').onclick = async () => {
    const list = chosen();
    $('csv').disabled = true;
    try {
      const name = await saveFile(toCsv(list), fileName(new Date()));
      report(`Saved ${plural(list.length)} to ${name} in your downloads folder.`);
    } catch (error) {
      report(`Could not save the file: ${error.message}`, true);
    } finally {
      render();
    }
  };

  // Chrome swaps the id of a tab in some cases, such as when it is suspended.
  const replaced = (added, removed) => {
    if (selected.delete(removed)) selected.add(added);
    if (lastClicked === removed) lastClicked = added;
  };
  chrome.tabs.onReplaced.addListener(replaced);
  signal.addEventListener('abort', () => chrome.tabs.onReplaced.removeListener(replaced));

  onTabsChanged(refresh, signal);
  await refresh();
  $('search').focus();
}

/** Replaces the children only when they really differ. */
function setChildren(parent, children) {
  if (children.length !== parent.children.length || children.some((child, i) => child !== parent.children[i])) {
    parent.replaceChildren(...children);
  }
}

/** Saves to Chrome's downloads folder and returns the name the file really got. */
async function saveFile(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  try {
    const id = await chrome.downloads.download({ url, filename, conflictAction: 'uniquify', saveAs: false });
    for (;;) {
      const [item] = await chrome.downloads.search({ id });
      if (!item) throw new Error('the download disappeared');
      if (item.state === 'interrupted') throw new Error(item.error);
      if (item.state === 'complete') return item.filename.split(/[\\/]/).pop();
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
