import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByWindow } from '../lib/windows.js';

test('tabs are grouped by window, the current one first', () => {
  const tabs = [{ id: 1, windowId: 10 }, { id: 2, windowId: 20 }, { id: 3, windowId: 20 }, { id: 4, windowId: 30 }];
  assert.deepEqual(
    groupByWindow(tabs, 20).map(({ title, tabs }) => [title, tabs.map((tab) => tab.id)]),
    [['This window', [2, 3]], ['Window 2', [1]], ['Window 3', [4]]],
  );
});
