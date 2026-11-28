# chess-table-nyp

En objektorienteret tabel i JavaScript med sortering. Tabellen er et almindeligt DOM-element og kan bruges uden framework.
Der er tre færdige visninger: `GamesTable` (Partier), `EventsTable` (Begivenheder) og `PlayersTable` (Spillere). De er primært demo-visninger af `BaseTable`, som er den generelle tabel, man bør bygge videre på.

## Getting started

```bash
npm install
npm run dev       # starter demo-siden på http://localhost:5173
npm test          # kører enhedstests (node:test)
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
Overskriften ligger uden for det scrollbare område, så den bliver stående øverst sammen med headeren. Den er en almindelig tekst, og den oversættes ikke.
Alle tre visninger og `BaseTable` understøtter den.

### Scroll, fast header og footer

Tabellen fylder den højde, containeren har. Giv containeren en højde, så tabellen scroller inde i den.
Headeren bliver stående øverst, og footeren bliver stående nederst. Overskriften (`caption`) står over headeren og bliver også stående.

Med `total` vises en footer med fx `20 af 200 hentet`. Antallet hentede rækker tælles ud fra `rows`:

```js
const table = new GamesTable(document.querySelector('#MyTable'), { rows: første20, total: 200 });
table.setTotal(250);        // opdaterer det samlede antal
table.appendRows(næste20);  // tilføjer rækker til tabellen
```

Med `showVersion: true` vises versionen fra `package.json` højre i footeren, fx `v0.1.4`. Den vises kun, når footeren vises.

Med `onLoadMore` hentes flere rækker, når brugeren scroller tæt på bunden. Callbacket får et objekt med `query` og `offset` og skal returnere et array med nye rækker. Et tomt array betyder, at der ikke er flere. Uden en aktiv søgning er `query` tom, og `offset` er antal hentede rækker:

```js
new GamesTable(document.querySelector('#MyTable'), {
  rows: første20,
  total: 200,
  onLoadMore: async ({ query, offset }) => hentNæste20Rækker(offset),
});
```

Der hentes ikke flere rækker, mens et kald til `onLoadMore` kører, og ikke, hvis `total` allerede er nået. `total` gælder de hentede rækker, ikke søgeresultater.

### Søgning

Med `searchable: true` vises et søgefelt over tabellen. Rækker vises, hvis hvert ord i søgningen findes i mindst én kolonne. Der skelnes ikke mellem store og små bogstaver, og det er den viste tekst (efter `format`), der søges i.
Footeren viser så fx `3 af 60 vises`. Uden `onSearch` gælder søgningen kun de rækker, der er hentet.

Hvis tabellen har flere rækker, end der er hentet, kan `onSearch` søge i alle rækker. Callbacket får søgeteksten (trimmet) og returnerer et array med de matchende rækker. Det kaldes, kort efter at brugeren er holdt op med at skrive, og først når søgeteksten er mindst 2 tegn. Visningen skifter først, når svaret er kommet, så den gamle visning står stadig, mens der ventes. Et nyt søgeord gør et ældre svar forældet:

```js
new GamesTable(document.querySelector('#MyTable'), {
  rows: første20,
  total: 200,
  searchable: true,
  onSearch: async (query) => søgIAlleRækker(query),
});
```

Med `onSearch` vises footeren `12 af 200 vises`, når `total` er sat, og ellers `12 fundet`. Når søgefeltet tømmes, vises de hentede rækker igen, og `onClear` kaldes (uden argumenter), så man kan nulstille `total`, fx med `table.setTotal(200)`. Mens et søgeresultat vises, hentes flere resultater på samme måde: `onLoadMore` kaldes med `query` (søgeteksten) og `offset` (antal viste resultater), og det returnerede array føjes til resultaterne. Et tomt array betyder, at søgningen er færdig. Et svar, der kommer efter at søgningen er ændret, bliver ignoreret.

Søgefeltets bredde er højst 400px som standard. Med `searchMaxWidth` kan man ændre det, fx `searchMaxWidth: 600` (pixels) eller `searchMaxWidth: '50%'`.

Med `onSearch` kaldes callbacket først, når brugeren har holdt op med at skrive i 400 ms, og søgeteksten er mindst 2 tegn. Det kan ændres med `searchDelay`, fx `searchDelay: 600`, hvis serveren er langsom eller der skal gå længere tid, før søgningen sendes. Tømmes søgefeltet, vises de hentede rækker straks.

### Knapper

Med `actions` kan man tilføje knapper i samme række som søgefeltet, til højre. Rækken vises også uden `searchable`, når der er knapper. Hver knap har en `label`, som vises som den er skrevet (den oversættes ikke), og en `onClick`. Den kaldes med tabellen, så knappen kan fx hente og vise rækker:

```js
new GamesTable(document.querySelector('#MyTable'), {
  rows,
  searchable: true,
  actions: [
    { label: 'Filtrer 2026', onClick: (table) => table.setRows(rows.filter((r) => r.date.startsWith('2026'))) },
  ],
});
```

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
