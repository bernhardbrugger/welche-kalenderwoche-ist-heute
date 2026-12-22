import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWeekIcs } from '../src/utils/ics.ts';

test('export valid UTF-8 lines and exclusive dates across New Year', () => {
  const start = new Date(2025, 11, 29);
  const info = { iso: '2026-W01', week: 1, weekYear: 2026, range: 'Mo, Di; Mi\nDo' };
  const name = 'Ö'.repeat(60);
  const ics = buildWeekIcs(info, start, new Date(2026, 0, 4), [{ name, date: new Date(2026, 0, 1) }]);
  for (const line of ics.trimEnd().split('\r\n')) {
    assert.ok(line.length && Buffer.byteLength(line) <= 75);
  }
  assert.ok(ics.replaceAll('\r\n ', '').includes('SUMMARY:' + name));
  assert.ok(ics.includes('DESCRIPTION:Mo\\, Di\\; Mi\\nDo'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20260105'));
});
