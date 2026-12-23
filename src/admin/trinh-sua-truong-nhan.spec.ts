import { getEditorFieldLabel } from './trinh-sua-truong-nhan.js';

describe('getEditorFieldLabel', () => {
  it('uses accurate Vietnamese labels for database fields', () => {
    expect(getEditorFieldLabel('loai_thuc_the')).toBe('Loại thực thể');
    expect(getEditorFieldLabel('ten_muc')).toBe('Tên mục nội dung');
    expect(getEditorFieldLabel('dc_rights')).toBe(
      'Quyền sử dụng (Dublin Core)',
    );
  });

  it('localizes content section keys used as editor record titles', () => {
    expect(getEditorFieldLabel('mo_ta_chung')).toBe('Mô tả chung');
    expect(getEditorFieldLabel('noi_dung_tong_hop')).toBe('Nội dung tổng hợp');
    expect(getEditorFieldLabel('lich_su_hinh_thanh')).toBe(
      'Lịch sử hình thành',
    );
    expect(getEditorFieldLabel('dac_diem_kien_truc')).toBe(
      'Đặc điểm kiến trúc',
    );
    expect(getEditorFieldLabel('dac_diem_canh_quan')).toBe(
      'Đặc điểm cảnh quan',
    );
  });

  it('marks English columns with their Vietnamese base label', () => {
    expect(getEditorFieldLabel('ten_hien_vat_en')).toBe(
      'Tên hiện vật (tiếng Anh)',
    );
    expect(getEditorFieldLabel('mo_ta_en')).toBe('Mô tả (tiếng Anh)');
  });

  it('does not expose unknown database names as raw labels', () => {
    expect(getEditorFieldLabel('unmapped_technical_column')).toBe(
      'Trường dữ liệu chưa có nhãn tiếng Việt',
    );
  });
});
