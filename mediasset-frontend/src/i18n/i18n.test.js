import { describe, expect, it } from 'vitest';
import i18n from './index.js';
import vi from './locales/vi.json';
import en from './locales/en.json';

describe('i18n configuration and dictionaries', () => {
  it('has matching top-level and nested keys between vi and en', () => {
    expect(Object.keys(vi).sort()).toEqual(Object.keys(en).sort());
    for (const section of Object.keys(vi)) {
      expect(Object.keys(vi[section]).sort()).toEqual(Object.keys(en[section]).sort());
    }
  });

  it('switches languages dynamically between Vietnamese and English', async () => {
    await i18n.changeLanguage('vi');
    expect(i18n.t('nav.dashboard')).toBe('Bảng điều khiển');
    expect(i18n.t('header.alertsTooltip', { count: 3 })).toContain('3');

    await i18n.changeLanguage('en');
    expect(i18n.t('nav.dashboard')).toBe('Dashboard');
    expect(i18n.t('header.alertsTooltip', { count: 3 })).toContain('3');

    await i18n.changeLanguage('vi');
  });
});
