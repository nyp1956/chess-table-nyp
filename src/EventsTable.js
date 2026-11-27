import BaseTable from './BaseTable.js';
import { resolveLocale, translate } from './i18n.js';

function eventColumns(locale) {
  return [
    { key: 'name', label: translate(locale, 'events.name') },
    { key: 'place', label: translate(locale, 'events.place') },
    { key: 'startDate', label: translate(locale, 'events.start') },
    { key: 'endDate', label: translate(locale, 'events.end') },
    { key: 'players', label: translate(locale, 'events.players') },
  ];
}

export default class EventsTable extends BaseTable {
  constructor(container, options = {}) {
    const locale = resolveLocale(options.locale);
    super(container, {
      emptyText: translate(locale, 'events.empty'),
      ...options,
      locale,
      columns: eventColumns(locale),
    });
  }
}
