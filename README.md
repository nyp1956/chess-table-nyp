# chess-table-nyp

En objektorienteret tabel i JavaScript med sortering. Tabellen er et almindeligt DOM-element og kan bruges uden framework.
Der er tre færdige visninger: `GamesTable` (Partier), `EventsTable` (Begivenheder) og `PlayersTable` (Spillere).

## Getting started

```bash
npm install
npm run dev       # starter demo-siden på http://localhost:5173
npm test          # kører enhedstests for sortRows (node:test)
npm run build     # bygger til dist/
```

## Installation

Installer pakken fra et andet projekt ved at pege npm på mappen:

```bash
npm install C:\github\chess-table-nyp
```

Pakken har et `exports`-felt, så `import { GamesTable } from 'chess-table-nyp'` peger på `src/index.js`.
Tabellen importerer sin egen CSS. Brug en bundler som Vite, webpack eller esbuild, så CSS'en bliver inkluderet automatisk.

## Usage

```js
import { GamesTable } from 'chess-table-nyp';

const table = new GamesTable(document.querySelector('#games'), {
  rows: [{ date: '2026-03-14', white: 'Anders Holm', black: 'Mette Lund', result: '1-0', event: 'Forårsturnering' }],
  onRowClick: (row) => console.log(row),
});

table.setRows(nyeRækker);   // erstatter rækkerne og bevarer sorteringen
table.sortBy('date');        // skifter retning, hvis kolonnen allerede er sorteret
table.destroy();             // fjerner tabellen fra DOM
```

Når en kolonne klikkes, sorteres rækkerne efter den kolonne. Klikker man igen, skifter retningen.
Tomme værdier (`null`, `undefined` og tom tekst) placeres altid sidst.

Med `caption` kan man sætte en overskrift over tabellen: `new GamesTable(container, { caption: 'Partier 2026', rows })`.
Alle tre visninger og `BaseTable` understøtter den.

### Scroll, fast header og footer

Tabellen fylder den højde, containeren har. Giv containeren en højde, så tabellen scroller inde i den.
Headeren bliver stående øverst, og footeren bliver stående nederst.

Med `total` vises en footer med fx `20 af 200 hentet`. Antallet hentede rækker tælles ud fra `rows`:

```js
const table = new GamesTable(document.querySelector('#MyTable'), { rows: første20, total: 200 });
table.setTotal(250);        // opdaterer det samlede antal
table.appendRows(næste20);  // tilføjer rækker til tabellen
```

Med `onLoadMore` hentes flere rækker, når brugeren scroller tæt på bunden. Callbacket skal returnere et array med nye rækker, og et tomt array betyder, at der ikke er flere:

```js
new GamesTable(document.querySelector('#MyTable'), {
  rows: første20,
  total: 200,
  onLoadMore: async () => hentNæste20Rækker(),
});
```

Der hentes ikke flere rækker, mens et kald til `onLoadMore` kører, og ikke, hvis `total` allerede er nået.

### Sprog

Med `locale` vælger man sproget for kolonneoverskrifter, tomme tabeller og footeren. Understøttede værdier er `'da'` og `'en'`:

```js
new GamesTable(container, { rows, locale: 'da' });
```

Uden `locale` bruges browserens sprog, og engelsk bruges, hvis sproget ikke understøttes. En ukendt værdi giver en `RangeError`.
Valget gemmes ikke. Sæt `locale` på hver tabel, hvis den skal skifte. Teksten i `caption` og egne kolonnenavne oversættes ikke, da de kommer fra dig.


## Egen tabel

`BaseTable` kan bruges direkte med egne kolonner:

```js
import { BaseTable } from 'chess-table-nyp';

new BaseTable(container, {
  columns: [
    { key: 'name', label: 'Navn' },
    { key: 'rating', label: 'Rating', sortable: true },
    { key: 'score', label: 'Score', value: (row) => row.wins / row.games, format: (v) => v.toFixed(2) },
  ],
  rows,
  emptyText: 'Ingen rækker',
});
```

Kolonne-muligheder:

- `key` (påkrævet): feltnavn i rækken, og nøgle til sortering.
- `label` (påkrævet): tekst i kolonneoverskriften.
- `value(row)`: henter værdien til sortering. Standard er `row[key]`.
- `format(value, row)`: returnerer teksten i cellen.
- `sortable`: sæt til `false` for at slå sortering fra. Standard er `true`.
- Test
