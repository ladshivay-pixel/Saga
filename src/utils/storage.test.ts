import test from 'node:test';
import assert from 'node:assert/strict';
import { safeParseJson } from './storage.ts';

test('safeParseJson returns fallback on corrupted or null/undefined strings', () => {
  const fallbackObj = { lectures: 0, selfStudy: 0, solving: 0 };
  assert.deepEqual(safeParseJson(null, fallbackObj), fallbackObj);
  assert.deepEqual(safeParseJson('', fallbackObj), fallbackObj);
  assert.deepEqual(safeParseJson('null', fallbackObj), fallbackObj);
  assert.deepEqual(safeParseJson('undefined', fallbackObj), fallbackObj);
  assert.deepEqual(safeParseJson('{broken json', fallbackObj), fallbackObj);
});

test('safeParseJson guards against type mismatches (array vs object)', () => {
  const fallbackArray = [{ id: '1' }];
  assert.deepEqual(safeParseJson('{"not":"an array"}', fallbackArray), fallbackArray);
  assert.deepEqual(safeParseJson('12345', fallbackArray), fallbackArray);

  const fallbackObj = { a: 1 };
  assert.deepEqual(safeParseJson('[1,2,3]', fallbackObj), fallbackObj);
  assert.deepEqual(safeParseJson('"string"', fallbackObj), fallbackObj);
});

test('safeParseJson parses valid matching JSON structures accurately', () => {
  const fallbackArray: number[] = [];
  assert.deepEqual(safeParseJson('[10,20,30]', fallbackArray), [10, 20, 30]);

  const fallbackObj = { lectures: 0, selfStudy: 0, solving: 0 };
  assert.deepEqual(
    safeParseJson('{"lectures":25,"selfStudy":50,"solving":15}', fallbackObj),
    { lectures: 25, selfStudy: 50, solving: 15 }
  );
});
