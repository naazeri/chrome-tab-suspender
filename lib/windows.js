/** Tabs per window, the current window first: [{ windowId, title, tabs }]. */
export function groupByWindow(tabs, currentWindowId) {
  const ids = [...new Set(tabs.map((tab) => tab.windowId))].sort(
    (a, b) => (b === currentWindowId) - (a === currentWindowId),
  );
  return ids.map((windowId, i) => ({
    windowId,
    title: windowId === currentWindowId ? 'This window' : `Window ${i + 1}`,
    tabs: tabs.filter((tab) => tab.windowId === windowId),
  }));
}
