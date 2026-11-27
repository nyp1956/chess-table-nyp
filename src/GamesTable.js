import BaseTable from './BaseTable.js';
import { resolveLocale, translate } from './i18n.js';

function gameColumns(locale) {
  return [
    { key: 'date', label: translate(locale, 'games.date') },
    { key: 'white', label: translate(locale, 'games.white') },
    { key: 'black', label: translate(locale, 'games.black') },
    { key: 'result', label: translate(locale, 'games.result') },
    { key: 'event', label: translate(locale, 'games.event') },
  ];
}

export default class GamesTable extends BaseTable {
  constructor(container, options = {}) {
    const locale = resolveLocale(options.locale);
    super(container, {
      emptyText: translate(locale, 'games.empty'),
      ...options,
      locale,
      columns: gameColumns(locale),
    });
  }
}
