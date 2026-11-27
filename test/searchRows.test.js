import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterRows } from '../src/searchRows.js';

const rows = [
  { white: 'Anders Holm', black: 'Mette Lund', result: '1-0' },
  { white: 'Søren Berg', black: 'Anders Ø', result: '0-1' },
];
const columns = [
  { key: 'white', value: (row) => row.white },
  { key: 'black', value: (row) => row.black },
  { key: 'result', value: (row) => row.result, format: (value) => (value === '1-0' ? 'Hvid vandt' : value) },
];

test('matches case-insensitively in any column and requires every word to match', () => {
  assert.deepEqual(filterRows(rows, columns, 'ANDERS'), rows);
  assert.deepEqual(filterRows(rows, columns, 'anders lund'), [rows[0]]);
  assert.deepEqual(filterRows(rows, columns, 'ø'), [rows[1]]);
});

test('an empty or blank query returns all rows', () => {
  assert.deepEqual(filterRows(rows, columns, ''), rows);
  assert.deepEqual(filterRows(rows, columns, '   '), rows);
});

test('matches the formatted text shown in the cell, not the raw value', () => {
  assert.deepEqual(filterRows(rows, columns, 'hvid vandt'), [rows[0]]);
  assert.deepEqual(filterRows(rows, columns, '1-0'), []);
});
