BEGIN;

ALTER TABLE public.thuc_the_diem_den
  ADD COLUMN IF NOT EXISTS thoi_diem_tham_quan_dep_nhat_en text,
  ADD COLUMN IF NOT EXISTS mo_ta_thoi_diem_tham_quan text,
  ADD COLUMN IF NOT EXISTS mo_ta_thoi_diem_tham_quan_en text,
  ADD COLUMN IF NOT EXISTS diem_chup_anh_dep text,
  ADD COLUMN IF NOT EXISTS diem_chup_anh_dep_en text,
  ADD COLUMN IF NOT EXISTS hoat_dong_theo_mua text,
  ADD COLUMN IF NOT EXISTS hoat_dong_theo_mua_en text,
  ADD COLUMN IF NOT EXISTS luu_y_thoi_tiet text,
  ADD COLUMN IF NOT EXISTS luu_y_thoi_tiet_en text;

COMMENT ON COLUMN public.thuc_the_diem_den.mo_ta_thoi_diem_tham_quan
  IS 'Mô tả cảnh quan và trải nghiệm vào thời điểm tham quan đẹp nhất.';
COMMENT ON COLUMN public.thuc_the_diem_den.diem_chup_anh_dep
  IS 'Các vị trí chụp ảnh đẹp tại địa điểm.';
COMMENT ON COLUMN public.thuc_the_diem_den.hoat_dong_theo_mua
  IS 'Hoạt động hoặc cảnh quan nổi bật theo mùa.';
COMMENT ON COLUMN public.thuc_the_diem_den.luu_y_thoi_tiet
  IS 'Lưu ý về thời tiết và chuẩn bị khi tham quan.';

WITH gieng_coc AS (
  SELECT id
  FROM public.thuc_the_diem_den
  WHERE ten_tieng_viet = 'Khu vực Giếng Cốc'
    AND thoi_diem_tham_quan_dep_nhat = 'Buổi trưa nắng xiên qua tán lá đa'
  ORDER BY id
  LIMIT 1
)
UPDATE public.thuc_the_diem_den AS destination
SET mo_ta_thoi_diem_tham_quan = COALESCE(
      NULLIF(BTRIM(destination.mo_ta_thoi_diem_tham_quan), ''),
      'Giếng Cốc gắn với tuổi thơ của Chủ tịch Hồ Chí Minh và đời sống của người dân làng Sen xưa. Giếng đá ong hình tròn, mặt nước và cây đa cổ thụ tạo nên một điểm dừng yên tĩnh trong quần thể Kim Liên.'
    ),
    diem_chup_anh_dep = COALESCE(
      NULLIF(BTRIM(destination.diem_chup_anh_dep), ''),
      'Chụp toàn cảnh giếng và cây đa cổ thụ; lấy mặt nước cùng thành giếng đá ong làm khung hình; có thể chụp thêm bảng giới thiệu và lối đi xuống giếng.'
    ),
    hoat_dong_theo_mua = COALESCE(
      NULLIF(BTRIM(destination.hoat_dong_theo_mua), ''),
      'Tham quan giếng cổ, tìm hiểu vai trò của giếng trong sinh hoạt làng Sen xưa và câu chuyện gắn với tuổi thơ của Bác; có thể kết hợp tham quan khu Nhà Bác và các điểm trong quần thể Kim Liên.'
    ),
    luu_y_thoi_tiet = COALESCE(
      NULLIF(BTRIM(destination.luu_y_thoi_tiet), ''),
      'Đây là khu vực tham quan ngoài trời. Nếu không muốn nắng trực tiếp, nên chọn buổi sáng hoặc chiều mát; mang nước uống, đội mũ khi cần và giữ gìn không gian di tích.'
    )
FROM gieng_coc
WHERE destination.id = gieng_coc.id;

COMMIT;
