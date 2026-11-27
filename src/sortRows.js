const collator = new Intl.Collator('da', { numeric: true, sensitivity: 'base' });

function isMissing(value) {
  return value === null || value === undefined || value === '';
}

export function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

/**
 * Returnerer en sorteret kopi af rows. Tomme værdier placeres altid sidst,
 * uanset retning. Den oprindelige liste ændres ikke.
 */
export function sortRows(rows, valueOf, direction = 'asc') {
  const factor = direction === 'desc' ? -1 : 1;
  return [...rows].sort((rowA, rowB) => {
    const a = valueOf(rowA);
    const b = valueOf(rowB);
    if (isMissing(a) || isMissing(b)) return Number(isMissing(a)) - Number(isMissing(b));
    return factor * compareValues(a, b);
  });
}
