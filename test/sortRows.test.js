import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortRows } from '../src/sortRows.js';

const identity = (value) => value;

test('sorts Danish text with æ, ø and å after z', () => {
  const sorted = sortRows(['Åse', 'Øster', 'Bo', 'Anders'], identity);
  assert.deepEqual(sorted, ['Anders', 'Bo', 'Øster', 'Åse']);
});

test('sorts numbers numerically and in descending order', () => {
  assert.deepEqual(sortRows([10, 9, 100], identity), [9, 10, 100]);
  assert.deepEqual(sortRows([10, 9, 100], identity, 'desc'), [100, 10, 9]);
});

test('places empty values last in both directions', () => {
  assert.deepEqual(sortRows([null, 2, 1], identity), [1, 2, null]);
  assert.deepEqual(sortRows([null, 2, 1], identity, 'desc'), [2, 1, null]);
});

test('does not mutate the input array', () => {
  const input = [3, 1, 2];
  sortRows(input, identity);
  assert.deepEqual(input, [3, 1, 2]);
});
