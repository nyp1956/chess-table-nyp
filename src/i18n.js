export const LOCALES = ['da', 'en'];
// Bruges når browserens sprog ikke findes i LOCALES, og som fallback for manglende oversættelser.
export const DEFAULT_LOCALE = 'en';

export const MESSAGES = {
  da: {
    'table.empty': 'Ingen data',
    'table.footer.loaded': '{loaded} hentet',
    'table.footer.total': '{loaded} af {total} hentet',
    'table.footer.matches': '{shown} af {loaded} vises',
    'table.footer.found': '{shown} fundet',
    'table.search': 'Søg i tabellen',
    'table.noMatches': 'Ingen resultater',
    'games.empty': 'Ingen partier',
    'games.date': 'Dato',
    'games.white': 'Hvid',
    'games.black': 'Sort',
    'games.result': 'Resultat',
    'games.event': 'Begivenhed',
    'events.empty': 'Ingen begivenheder',
    'events.name': 'Navn',
    'events.place': 'Sted',
    'events.start': 'Start',
    'events.end': 'Slut',
    'events.players': 'Deltagere',
    'players.empty': 'Ingen spillere',
    'players.name': 'Navn',
    'players.country': 'Land',
    'players.rating': 'Rating',
    'players.games': 'Partier',
  },
  en: {
    'table.empty': 'No data',
    'table.footer.loaded': '{loaded} loaded',
    'table.footer.total': '{loaded} of {total} loaded',
    'table.footer.matches': '{shown} of {loaded} shown',
    'table.footer.found': '{shown} found',
    'table.search': 'Search the table',
    'table.noMatches': 'No matches',
    'games.empty': 'No games',
    'games.date': 'Date',
    'games.white': 'White',
    'games.black': 'Black',
    'games.result': 'Result',
    'games.event': 'Event',
    'events.empty': 'No events',
    'events.name': 'Name',
    'events.place': 'Place',
    'events.start': 'Start',
    'events.end': 'End',
    'events.players': 'Players',
    'players.empty': 'No players',
    'players.name': 'Name',
    'players.country': 'Country',
    'players.rating': 'Rating',
    'players.games': 'Games',
  },
};

export function isLocale(value) {
  return LOCALES.includes(value);
}

// Tager sprogkoden fra browserens sprog, fx 'da-DK' -> 'da'.
export function detectLocale(language = globalThis.navigator?.language) {
  const code = String(language ?? '').slice(0, 2).toLowerCase();
  return isLocale(code) ? code : DEFAULT_LOCALE;
}

// Ukendte sprog giver en fejl, mens undefined betyder "brug browserens sprog".
export function resolveLocale(value) {
  if (value === undefined) return detectLocale();
  if (!isLocale(value)) {
    throw new RangeError(`Unknown locale "${value}". Use one of: ${LOCALES.join(', ')}`);
  }
  return value;
}

export function translate(locale, key, params = {}) {
  const messages = MESSAGES[locale] ?? MESSAGES[DEFAULT_LOCALE];
  const template = messages[key] ?? MESSAGES[DEFAULT_LOCALE][key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}
