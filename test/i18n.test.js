import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOCALE, LOCALES, MESSAGES, detectLocale, resolveLocale, translate } from '../src/i18n.js';

test('every locale defines the same message keys', () => {
  const keys = Object.keys(MESSAGES[DEFAULT_LOCALE]).sort();
  for (const locale of LOCALES) {
    assert.deepEqual(Object.keys(MESSAGES[locale]).sort(), keys, `keys differ for ${locale}`);
  }
});

test('translate fills in placeholders and falls back to the default locale', () => {
  assert.equal(translate('da', 'table.footer.total', { loaded: 20, total: 200 }), '20 af 200 hentet');
  assert.equal(translate('en', 'table.footer.total', { loaded: 20, total: 200 }), '20 of 200 loaded');
  assert.equal(translate('fr', 'games.empty'), 'No games');
  assert.equal(translate('en', 'unknown.key'), 'unknown.key');
});

test('detectLocale follows the browser language, and resolveLocale rejects unknown locales', () => {
  assert.equal(detectLocale('da-DK'), 'da');
  assert.equal(detectLocale('fr-FR'), DEFAULT_LOCALE);
  assert.equal(resolveLocale('da'), 'da');
  assert.throws(() => resolveLocale('fr'), RangeError);
});
