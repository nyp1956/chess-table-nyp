import BaseTable from './BaseTable.js';
import { resolveLocale, translate } from './i18n.js';

function playerColumns(locale) {
  return [
    { key: 'name', label: translate(locale, 'players.name') },
    { key: 'country', label: translate(locale, 'players.country') },
    { key: 'rating', label: translate(locale, 'players.rating') },
    { key: 'games', label: translate(locale, 'players.games') },
  ];
}

export default class PlayersTable extends BaseTable {
  constructor(container, options = {}) {
    const locale = resolveLocale(options.locale);
    super(container, {
      emptyText: translate(locale, 'players.empty'),
      ...options,
      locale,
      columns: playerColumns(locale),
    });
  }
}
