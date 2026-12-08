import { describe, expect, it } from 'vitest';
import { defaultFormatThietBiLabel } from './ThietBiRemoteSelect.jsx';

describe('defaultFormatThietBiLabel', () => {
  it('formats device code, name, and department when present', () => {
    const label = defaultFormatThietBiLabel({
      maDinhDanh: 'TB-001',
      tenThietBi: 'Máy siêu âm',
      tenKhoaPhong: 'Khoa Chẩn đoán hình ảnh',
    });
    expect(label).toBe('[TB-001] Máy siêu âm (Khoa Chẩn đoán hình ảnh)');
  });

  it('omits department parentheses when tenKhoaPhong is empty', () => {
    const label = defaultFormatThietBiLabel({
      maDinhDanh: 'TB-002',
      tenThietBi: 'Máy thở',
    });
    expect(label).toBe('[TB-002] Máy thở');
  });
});
