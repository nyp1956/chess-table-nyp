import { sortRows } from './sortRows.js';
import { resolveLocale, translate } from './i18n.js';
import './table.css';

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
  #footer;
  #total;
  #onLoadMore;
  #loading = false;
  #exhausted = false;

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

    this.element = document.createElement('table');
    this.element.className = 'chess-table';
    if (options.caption) {
      const caption = document.createElement('caption');
      caption.className = 'chess-table__caption';
      caption.textContent = options.caption;
      this.element.append(caption);
    }
    this.element.append(this.#createHead(), this.#createBody());

    this.#scroller = document.createElement('div');
    this.#scroller.className = 'chess-table-scroll';
    this.#scroller.append(this.element);
    this.#scroller.addEventListener('scroll', () => this.#maybeLoadMore());

    this.#footer = document.createElement('div');
    this.#footer.className = 'chess-table-footer';

    this.#root = document.createElement('div');
    this.#root.className = 'chess-table-root';
    this.#root.append(this.#scroller, this.#footer);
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
    this.#renderRows();
    this.#renderFooter();
    void this.#maybeLoadMore();
  }

  #renderFooter() {
    const showFooter = this.#total !== null || this.#onLoadMore !== null;
    this.#footer.hidden = !showFooter;
    const loaded = this.#rows.length;
    this.#footer.textContent = this.#total === null
      ? translate(this.#locale, 'table.footer.loaded', { loaded })
      : translate(this.#locale, 'table.footer.total', { loaded, total: this.#total });
  }

  async #maybeLoadMore() {
    const hasMore = !this.#exhausted && (this.#total === null || this.#rows.length < this.#total);
    if (!this.#onLoadMore || this.#loading || !hasMore) return;

    // A hidden table has no height, so wait until it is shown and scrolled.
    const { scrollTop, clientHeight, scrollHeight } = this.#scroller;
    if (clientHeight === 0 || scrollHeight - scrollTop - clientHeight > 100) return;

    this.#loading = true;
    try {
      const more = await this.#onLoadMore();
      if (more?.length) {
        this.#rows.push(...more);
      } else {
        this.#exhausted = true;
      }
    } finally {
      this.#loading = false;
    }
    this.#renderBody();
  }

  #renderRows() {
    const column = this.#columns.find((item) => item.key === this.#sort.key);
    const rows = column
      ? sortRows(this.#rows, column.value, this.#sort.direction)
      : this.#rows;

    this.#tbody.replaceChildren();

    if (rows.length === 0) {
      const tr = document.createElement('tr');
      tr.className = 'chess-table__empty';
      const td = document.createElement('td');
      td.colSpan = this.#columns.length;
      td.textContent = this.#emptyText;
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
      const value = column.value(row);
      const td = document.createElement('td');
      td.textContent = column.format ? column.format(value, row) : (value ?? '');
      tr.append(td);
    }
    return tr;
  }
}
