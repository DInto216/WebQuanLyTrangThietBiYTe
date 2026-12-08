import { describe, expect, it } from 'vitest';
import { PERMISSION_MATRIX, ROLE_DEFINITIONS, hasPermission } from './permissionRules.jsx';

describe('ROLE_DEFINITIONS', () => {
  it('defines all 4 standard MediAssetVN roles', () => {
    expect(Object.keys(ROLE_DEFINITIONS)).toEqual([
      'Admin',
      'KySuThietBi',
      'KeToanTaiSan',
      'NhanVienYTe',
    ]);
  });
});

describe('hasPermission', () => {
  it('returns false when userRole is missing', () => {
    expect(hasPermission(null, 'thietbi.view')).toBe(false);
    expect(hasPermission('', 'thietbi.view')).toBe(false);
  });

  it('grants full access to Admin', () => {
    for (const permKey of Object.keys(PERMISSION_MATRIX)) {
      expect(hasPermission('Admin', permKey)).toBe(true);
    }
  });

  it('enforces role-based restrictions for KySuThietBi, KeToanTaiSan, and NhanVienYTe', () => {
    expect(hasPermission('KySuThietBi', 'thietbi.create')).toBe(true);
    expect(hasPermission('KySuThietBi', 'thietbi.delete')).toBe(false);
    expect(hasPermission('KySuThietBi', 'nguoidung.manage')).toBe(false);

    expect(hasPermission('KeToanTaiSan', 'nhapkho.create')).toBe(true);
    expect(hasPermission('KeToanTaiSan', 'thietbi.edit')).toBe(false);

    expect(hasPermission('NhanVienYTe', 'thietbi.view')).toBe(true);
    expect(hasPermission('NhanVienYTe', 'thietbi.create')).toBe(false);
  });

  it('defaults to true for undefined permission keys when role is valid', () => {
    expect(hasPermission('NhanVienYTe', 'custom.unregistered.permission')).toBe(true);
  });
});
