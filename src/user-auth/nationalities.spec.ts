import {
  getNationalityOptions,
  isNationalityCode,
} from './nationalities.js';

describe('nationality options', () => {
  it('provides localized names for supported country codes', () => {
    expect(getNationalityOptions('vi')).toContainEqual({
      code: 'VN',
      name: 'Việt Nam',
    });
    expect(getNationalityOptions('en')).toContainEqual({
      code: 'VN',
      name: 'Vietnam',
    });
    expect(getNationalityOptions('lo')).toContainEqual(
      expect.objectContaining({ code: 'LA' }),
    );
  });

  it('accepts only country codes present in the picker options', () => {
    expect(isNationalityCode('VN')).toBe(true);
    expect(isNationalityCode('ZZ')).toBe(false);
    expect(isNationalityCode('vn')).toBe(false);
    expect(isNationalityCode(null)).toBe(false);
  });
});
