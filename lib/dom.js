export function element(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export function favicon(url) {
  const src = new URL(chrome.runtime.getURL('/_favicon/'));
  src.searchParams.set('pageUrl', url);
  src.searchParams.set('size', '32');
  return src.href;
}

/** Calls back shortly after tabs change, until the signal is aborted. */
export function onTabsChanged(callback, signal) {
  let timer;
  const listener = () => {
    clearTimeout(timer);
    timer = setTimeout(callback, 80);
  };
  const events = ['onCreated', 'onUpdated', 'onMoved', 'onAttached', 'onDetached', 'onReplaced', 'onRemoved'];
  for (const event of events) chrome.tabs[event].addListener(listener);
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    for (const event of events) chrome.tabs[event].removeListener(listener);
  });
}
