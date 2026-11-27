import { GamesTable, EventsTable, PlayersTable } from './index.js';
import './demo.css';

const games = [
  { date: '2026-03-14', white: 'Anders Holm', black: 'Mette Lund', result: '1-0', event: 'Forårsturnering' },
  { date: '2026-03-21', white: 'Søren Berg', black: 'Åse Jensen', result: '½-½', event: 'Forårsturnering' },
  { date: '2026-04-02', white: 'Mette Lund', black: 'Søren Berg', result: '0-1', event: 'Klubmesterskab' },
  { date: '2026-04-09', white: 'Åse Jensen', black: 'Anders Holm', result: '1-0', event: 'Klubmesterskab' },
];

const events = [
  { name: 'Forårsturnering', place: 'Odense', startDate: '2026-03-14', endDate: '2026-03-21', players: 12 },
  { name: 'Klubmesterskab', place: 'Aarhus', startDate: '2026-04-02', endDate: '2026-04-09', players: 8 },
  { name: 'Sommerlejr', place: 'Ærø', startDate: '2026-07-10', endDate: '2026-07-17', players: null },
];

const players = [
  { name: 'Anders Holm', country: 'DK', rating: 1620, games: 34 },
  { name: 'Åse Jensen', country: 'DK', rating: 1485, games: 21 },
  { name: 'Mette Lund', country: 'SE', rating: 1710, games: 47 },
  { name: 'Søren Berg', country: 'NO', rating: null, games: 3 },
];

const status = document.querySelector('#status');

function showRow(label, row) {
  status.textContent = `${label}: ${Object.values(row).join(' · ')}`;
}

new GamesTable(document.querySelector('#games-table'), {
  rows: games,
  searchable: true,
  onRowClick: (row) => showRow('Parti', row),
});

new EventsTable(document.querySelector('#events-table'), {
  rows: events,
  onRowClick: (row) => showRow('Begivenhed', row),
});

new PlayersTable(document.querySelector('#players-table'), {
  rows: players,
  onRowClick: (row) => showRow('Spiller', row),
});
