import test from 'node:test';
import assert from 'node:assert/strict';
import { defineSettings } from '../lib/settings.js';

function fakeStorage(data) {
  globalThis.chrome = {
    storage: { local: { get: async () => ({ ...data }), set: async (values) => void Object.assign(data, values) } },
  };
}

test('settings from version 1 are kept, split by section', async () => {
  fakeStorage({ settings: { mode: 'automatic', showContextMenu: false } });
  const tool = defineSettings('suspend', { mode: 'manual', idleMinutes: 30 });
  const general = defineSettings('general', { showContextMenu: true });
  assert.deepEqual(await tool.get(), { mode: 'automatic', idleMinutes: 30 });
  assert.deepEqual(await general.get(), { showContextMenu: false });
});

test('saved settings win over version 1', async () => {
  fakeStorage({ settings: { mode: 'automatic' } });
  const tool = defineSettings('suspend', { mode: 'manual' });
  await tool.save({ mode: 'manual' });
  assert.deepEqual(await tool.get(), { mode: 'manual' });
});
