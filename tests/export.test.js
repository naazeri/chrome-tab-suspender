import test from 'node:test';
import assert from 'node:assert/strict';
import { fileName, filterTabs, rangeIds, toCsv } from '../tools/export/export.js';

const csv = (title, url = 'https://a.com/') => toCsv([{ url, title }]).split('\r\n').slice(1).join('\r\n');

test('csv has a header, UTF-8 mark and one line per tab', () => {
  assert.equal(
    toCsv([{ url: 'https://a.com/', title: 'سلام دنیا' }, { pendingUrl: 'https://b.com/', url: '', title: '' }]),
    '\uFEFFurl,title\r\nhttps://a.com/,سلام دنیا\r\nhttps://b.com/,https://b.com/\r\n',
  );
});

test('csv quotes commas, quotes and line breaks', () => {
  assert.equal(csv('a, "b"\nc', 'https://a.com/?q=1,2'), '"https://a.com/?q=1,2","a, ""b""\nc"\r\n');
});

test('titles cannot run as a formula', () => {
  assert.equal(csv('=1+1'), "https://a.com/,'=1+1\r\n");
  assert.equal(csv('=HYPERLINK("x","y")'), `https://a.com/,"'=HYPERLINK(""x"",""y"")"\r\n`);
  assert.equal(csv('a=b'), 'https://a.com/,a=b\r\n');
});

test('search looks in title and address, ignoring case', () => {
  const tabs = [{ id: 1, title: 'GitHub', url: 'https://x.com/' }, { id: 2, title: 'y', url: 'https://github.com/' }, { id: 3, title: 'z', url: 'https://z.com/' }];
  assert.deepEqual(filterTabs(tabs, ' gitHUB ').map((tab) => tab.id), [1, 2]);
  assert.equal(filterTabs(tabs, '').length, 3);
});

test('range works both ways and without a start', () => {
  assert.deepEqual(rangeIds([5, 6, 7, 8], 6, 8), [6, 7, 8]);
  assert.deepEqual(rangeIds([5, 6, 7, 8], 7, 5), [5, 6, 7]);
  assert.deepEqual(rangeIds([5, 6, 7, 8], undefined, 7), [7]);
  assert.deepEqual(rangeIds([5, 6], 99, 6), [6]);
});

test('file name uses local time', () => {
  assert.equal(fileName(new Date(2026, 0, 2, 3, 4)), 'tabs-2026-01-02-0304.csv');
});
