import { sortRows } from './sortRows.js';
import { cellText, filterRows } from './searchRows.js';
import { resolveLocale, translate } from './i18n.js';
import pkg from '../package.json';
import './table.css';

const DEFAULT_SEARCH_DELAY_MS = 400;
const MIN_SEARCH_LENGTH = 2;

function normalizeColumn(column) {
  if (!column || typeof column.key !== 'string' || typeof column.label !== 'string') {
    throw new TypeError('Each column needs a key and a label');
  }
  return {
    key: column.key,
    label: column.label,
    value: column.value ?? ((row) => row[column.key]),
    format: column.format ?? null,
    sortable: column.sortable !== false,
  };
}

function normalizeAction(action) {
  if (!action || typeof action.label !== 'string' || typeof action.onClick !== 'function') {
    throw new TypeError('Each action needs a label and an onClick function');
  }
  return { label: action.label, onClick: action.onClick };
}

export default class BaseTable {
  #columns;
  #rows;
  #sort = { key: null, direction: 'asc' };
  #onRowClick;
  #emptyText;
  #locale;
  #headerCells = new Map();
  #tbody;
  #root;
  #scroller;
  #caption;
  #footer;
  #footerText;
  #showVersion;
  #total;
  #onLoadMore;
  #onSearch;
  #onClear;
  #searchable;
  #searchMaxWidth;
  #searchDelay;
  #actions;
  #query = '';
  // Søgningen som visningen viser lige nu. Den følger ikke #query, mens onSearch venter.
  #appliedQuery = '';
  #results = null;
  #searchToken = 0;
  #searchTimer = null;
  #loading = false;
  #exhausted = false;
  #searchExhausted = false;

  constructor(container, options = {}) {
    if (!(container instanceof HTMLElement)) {
      throw new TypeError('BaseTable needs a container element');
    }
    if (!Array.isArray(options.columns) || options.columns.length === 0) {
      throw new TypeError('BaseTable needs at least one column');
    }
    this.#columns = options.columns.map(normalizeColumn);
    this.#rows = [...(options.rows ?? [])];
    this.#onRowClick = options.onRowClick ?? null;
    this.#locale = resolveLocale(options.locale);
    this.#emptyText = options.emptyText ?? translate(this.#locale, 'table.empty');
    this.#total = options.total ?? null;
    this.#onLoadMore = options.onLoadMore ?? null;
    this.#onSearch = options.onSearch ?? null;
    this.#onClear = options.onClear ?? null;
    this.#searchable = options.searchable === true;
    this.#searchMaxWidth = options.searchMaxWidth ?? null;
    this.#searchDelay = options.searchDelay ?? DEFAULT_SEARCH_DELAY_MS;
    this.#actions = (options.actions ?? []).map(normalizeAction);
    this.#showVersion = options.showVersion === true;

    this.element = document.createElement('table');
    this.element.className = 'chess-table';
    if (options.caption) {
      // Ligger uden for scrolleren, så overskriften bliver stående øverst.
      this.#caption = document.createElement('div');
      this.#caption.className = 'chess-table__caption';
      this.#caption.textContent = options.caption;
      this.element.setAttribute('aria-label', options.caption);
    }
    this.element.append(this.#createHead(), this.#createBody());

    this.#scroller = document.createElement('div');
    this.#scroller.className = 'chess-table-scroll';
    this.#scroller.append(this.element);
    this.#scroller.addEventListener('scroll', () => this.#maybeLoadMore());

    this.#footer = document.createElement('div');
    this.#footer.className = 'chess-table-footer';
    this.#footerText = document.createElement('span');
    this.#footer.append(this.#footerText);
    if (this.#showVersion) {
      const versionText = document.createElement('span');
      versionText.className = 'chess-table-footer__version';
      versionText.textContent = `v${pkg.version}`;
      this.#footer.append(versionText);
    }

    this.#root = document.createElement('div');
    this.#root.className = 'chess-table-root';
    const toolbar = this.#searchable || this.#actions.length > 0 ? this.#createToolbar() : null;
    this.#root.append(...[this.#caption, toolbar, this.#scroller, this.#footer].filter(Boolean));
    container.append(this.#root);
    this.#renderBody();
  }

  get rows() {
    return [...this.#rows];
  }

  get sort() {
    return { ...this.#sort };
  }

  setRows(rows) {
    this.#rows = [...rows];
    this.#exhausted = false;
    this.#renderBody();
  }

  appendRows(rows) {
    this.#rows.push(...rows);
    this.#renderBody();
  }

  setTotal(total) {
    this.#total = total ?? null;
    this.#renderBody();
  }

  sortBy(key) {
    const column = this.#columns.find((item) => item.key === key);
    if (!column || !column.sortable) return;

    if (this.#sort.key === key) {
      this.#sort.direction = this.#sort.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.#sort = { key, direction: 'asc' };
    }
    this.#updateHeaders();
    this.#renderBody();
  }

  destroy() {
    clearTimeout(this.#searchTimer);
    this.#root.remove();
  }

  #createHead() {
    const thead = document.createElement('thead');
    const row = document.createElement('tr');

    for (const column of this.#columns) {
      const th = document.createElement('th');
      th.scope = 'col';
      if (column.sortable) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = column.label;
        button.addEventListener('click', () => this.sortBy(column.key));
        th.append(button);
      } else {
        th.textContent = column.label;
      }
      this.#headerCells.set(column.key, th);
      row.append(th);
    }

    thead.append(row);
    return thead;
  }

  #createBody() {
    this.#tbody = document.createElement('tbody');
    return this.#tbody;
  }

  #createToolbar() {
    const bar = document.createElement('div');
    bar.className = 'chess-table__search';

    if (this.#searchable) {
      const label = translate(this.#locale, 'table.search');
      const input = document.createElement('input');
      input.type = 'search';
      input.className = 'chess-table__search-input';
      if (this.#searchMaxWidth != null) {
        input.style.maxWidth = typeof this.#searchMaxWidth === 'number' ? `${this.#searchMaxWidth}px` : this.#searchMaxWidth;
      }
      input.placeholder = label;
      input.setAttribute('aria-label', label);
      input.addEventListener('input', () => this.#handleQuery(input.value));
      bar.append(input);
    }

    if (this.#actions.length > 0) {
      const group = document.createElement('div');
      group.className = 'chess-table__actions';
      for (const action of this.#actions) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chess-table__action';
        button.textContent = action.label;
        button.addEventListener('click', () => action.onClick(this));
        group.append(button);
      }
      bar.append(group);
    }

    return bar;
  }

  #isFiltering() {
    return this.#appliedQuery.trim() !== '';
  }

  // Uden onSearch filtreres de hentede rækker straks. Med onSearch skifter visningen først, når resultatet kommer.
  #handleQuery(value) {
    this.#query = value;
    this.#searchToken++;
    clearTimeout(this.#searchTimer);

    if (!this.#onSearch) {
      this.#appliedQuery = value;
      this.#renderBody();
      return;
    }

    const query = value.trim();
    if (query === '') {
      this.#showResults('', null);
      this.#onClear?.();
      return;
    }
    if (query.length < MIN_SEARCH_LENGTH) return;
    this.#searchTimer = setTimeout(() => this.#runSearch(), this.#searchDelay);
  }

  async #runSearch() {
    const token = this.#searchToken;
    const query = this.#query.trim();
    const found = await this.#onSearch(query);
    // Et nyere søgning eller en ændret søgning gør dette resultat forældet.
    if (token !== this.#searchToken) return;
    this.#showResults(query, [...(found ?? [])]);
  }

  #showResults(query, results) {
    this.#appliedQuery = query;
    this.#results = results;
    this.#searchExhausted = false;
    this.#renderBody();
  }

  #updateHeaders() {
    for (const [key, th] of this.#headerCells) {
      if (key === this.#sort.key) {
        th.setAttribute('aria-sort', this.#sort.direction === 'asc' ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('aria-sort');
      }
    }
  }

  #renderBody() {
    const rows = this.#visibleRows();
    this.#renderRows(rows);
    this.#renderFooter(rows.length);
    void this.#maybeLoadMore();
  }

  #visibleRows() {
    const matching = this.#results ?? filterRows(this.#rows, this.#columns, this.#appliedQuery);
    const column = this.#columns.find((item) => item.key === this.#sort.key);
    return column
      ? sortRows(matching, column.value, this.#sort.direction)
      : matching;
  }

  #renderFooter(shown) {
    const showFooter = this.#total !== null || this.#onLoadMore !== null || this.#searchable;
    this.#footer.hidden = !showFooter;
    const loaded = this.#rows.length;
    if (this.#isFiltering() && this.#results !== null) {
      this.#footerText.textContent = this.#total === null
        ? translate(this.#locale, 'table.footer.found', { shown })
        : translate(this.#locale, 'table.footer.matches', { shown, loaded: this.#total });
    } else if (this.#isFiltering()) {
      this.#footerText.textContent = translate(this.#locale, 'table.footer.matches', { shown, loaded });
    } else {
      this.#footerText.textContent = this.#total === null
        ? translate(this.#locale, 'table.footer.loaded', { loaded })
        : translate(this.#locale, 'table.footer.total', { loaded, total: this.#total });
    }
  }

  async #maybeLoadMore() {
    if (!this.#onLoadMore || this.#loading) return;

    const searching = this.#results !== null;
    const hasMore = searching
      ? !this.#searchExhausted
      : !this.#exhausted && (this.#total === null || this.#rows.length < this.#total);
    if (!hasMore) return;

    // A hidden table has no height, so wait until it is shown and scrolled.
    const { scrollTop, clientHeight, scrollHeight } = this.#scroller;
    if (clientHeight === 0 || scrollHeight - scrollTop - clientHeight > 100) return;

    // Med et søgeresultat får onLoadMore søgeteksten og antal allerede viste resultater.
    const results = this.#results;
    const query = searching ? this.#appliedQuery : '';
    const offset = searching ? results.length : this.#rows.length;

    this.#loading = true;
    try {
      const more = await this.#onLoadMore({ query, offset });
      if (!searching) {
        if (more?.length) {
          this.#rows.push(...more);
        } else {
          this.#exhausted = true;
        }
      } else if (this.#results === results) {
        // Hvis søgningen er ændret imens, hører svaret ikke til den nye visning.
        if (more?.length) {
          results.push(...more);
        } else {
          this.#searchExhausted = true;
        }
      }
    } finally {
      this.#loading = false;
    }
    this.#renderBody();
  }

  #renderRows(rows) {
    this.#tbody.replaceChildren();

    if (rows.length === 0) {
      const tr = document.createElement('tr');
      tr.className = 'chess-table__empty';
      const td = document.createElement('td');
      td.colSpan = this.#columns.length;
      td.textContent = this.#isFiltering()
        ? translate(this.#locale, 'table.noMatches')
        : this.#emptyText;
      tr.append(td);
      this.#tbody.append(tr);
      return;
    }

    for (const row of rows) {
      this.#tbody.append(this.#createRow(row));
    }
  }

  #createRow(row) {
    const tr = document.createElement('tr');

    if (this.#onRowClick) {
      tr.classList.add('is-clickable');
      tr.tabIndex = 0;
      tr.addEventListener('click', () => this.#onRowClick(row));
      tr.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          this.#onRowClick(row);
        }
      });
    }

    for (const column of this.#columns) {
      const td = document.createElement('td');
      td.textContent = cellText(column, row);
      tr.append(td);
    }
    return tr;
  }
}
