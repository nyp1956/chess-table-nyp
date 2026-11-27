/**
 * Returnerer den tekst, der vises i cellen. Søgningen matcher mod denne tekst.
 */
export function cellText(column, row) {
  const value = column.value(row);
  const text = column.format ? column.format(value, row) : value;
  return text === null || text === undefined ? '' : String(text);
}

/**
 * Returnerer de rækker, hvor hvert ord i query findes i mindst én kolonne.
 * Store og små bogstaver ignoreres. En tom søgning giver alle rækker.
 * Den oprindelige liste ændres ikke.
 */
export function filterRows(rows, columns, query) {
  const terms = String(query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...rows];

  return rows.filter((row) => {
    const texts = columns.map((column) => cellText(column, row).toLowerCase());
    return terms.every((term) => texts.some((text) => text.includes(term)));
  });
}
