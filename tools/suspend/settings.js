import { defineSettings } from '../../lib/settings.js';

export const settings = defineSettings('suspend', {
  mode: 'manual', // 'manual' | 'automatic'
  idleMinutes: 30,
  skipAudible: true,
  skipPinned: true,
  neverSuspend: [], // see parseSites() in rules.js
  scope: 'all', // 'all' windows | 'window' (the current one)
  showBadge: true,
});
