import test from 'node:test';
import assert from 'node:assert/strict';
import { settings } from '../tools/suspend/settings.js';
import { isEligible, isIdle, isSuspended, matchesSite, parseSites, pickSuccessor } from '../tools/suspend/rules.js';

const DEFAULTS = settings.defaults;

const tab = (props) => ({ id: 1, url: 'https://example.com/', status: 'complete', ...props });

test('suspended tabs are recognised', () => {
  assert.equal(isSuspended(tab({ discarded: true })), true);
  assert.equal(isSuspended(tab({ status: 'unloaded' })), true);
  assert.equal(isSuspended(tab()), false);
});

test('exceptions follow the settings', () => {
  assert.equal(isEligible(tab(), DEFAULTS), true);
  assert.equal(isEligible(tab({ active: true }), DEFAULTS), false);
  assert.equal(isEligible(tab({ discarded: true }), DEFAULTS), false);
  assert.equal(isEligible(tab({ audible: true }), DEFAULTS), false);
  assert.equal(isEligible(tab({ pinned: true }), DEFAULTS), false);
  assert.equal(isEligible(tab({ audible: true }), { ...DEFAULTS, skipAudible: false }), true);
  assert.equal(isEligible(tab({ pinned: true }), { ...DEFAULTS, skipPinned: false }), true);
  assert.equal(isEligible(tab(), { ...DEFAULTS, neverSuspend: ['example.com'] }), false);
});

test('site list is cleaned up', () => {
  assert.deepEqual(parseSites(' https://www.Example.com/ \n\n*.foo.org\nexample.com\nbar.com/app/\nnot a site'), {
    sites: ['example.com', 'foo.org', 'bar.com/app'],
    invalid: ['not a site'],
  });
});

test('sites match subdomains and whole path segments only', () => {
  assert.equal(matchesSite('https://www.example.com/x', ['example.com']), true);
  assert.equal(matchesSite('https://badexample.com/', ['example.com']), false);
  assert.equal(matchesSite('https://example.com.evil.net/', ['example.com']), false);
  assert.equal(matchesSite('https://bar.com/app/1', ['bar.com/app']), true);
  assert.equal(matchesSite('https://bar.com/apple', ['bar.com/app']), false);
  assert.equal(matchesSite('http://localhost:3000/', ['localhost']), true);
  assert.equal(matchesSite('', ['example.com']), false);
});

test('idle time counts from when the tab was left', () => {
  const now = 100 * 60_000;
  const opened = tab({ lastAccessed: 10 * 60_000 });
  assert.equal(isIdle(opened, DEFAULTS, undefined, now), true);
  assert.equal(isIdle(opened, DEFAULTS, 99 * 60_000, now), false);
  assert.equal(isIdle(opened, DEFAULTS, 70 * 60_000, now), true);
  assert.equal(isIdle(tab(), DEFAULTS, undefined, now), false);
});

test('successor is the most recent loaded tab', () => {
  const tabs = [
    tab({ id: 1, lastAccessed: 9 }),
    tab({ id: 2, lastAccessed: 5 }),
    tab({ id: 3, lastAccessed: 7 }),
    tab({ id: 4, lastAccessed: 8, discarded: true }),
  ];
  assert.equal(pickSuccessor(tabs, 1).id, 3);
  assert.equal(pickSuccessor([tabs[0], tabs[3]], 1), undefined);
});
