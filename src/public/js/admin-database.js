const databaseList = document.querySelector('#database-table-list');
const databaseFilter = document.querySelector('#database-table-filter');
const databaseSearchForm = document.querySelector('#database-search-form');
const databaseSearchInput = document.querySelector('#database-row-search');
const databaseSearchButton = document.querySelector('#database-search-button');
const databaseRows = document.querySelector('#database-rows');
const databaseColumns = document.querySelector('#database-columns');
const databaseNotice = document.querySelector('#database-notice');
const databaseAddButton = document.querySelector('#databaseAddButton');
const databaseDialog = document.querySelector('#database-record-dialog');
const databaseForm = document.querySelector('#database-record-form');
const databaseFields = document.querySelector('#database-record-fields');
const databaseFormError = document.querySelector('#database-form-error');
const databaseSaveButton = document.querySelector('#database-save-button');

const databaseState = {
  tables: [],
  table: '',
  page: null,
  pageNumber: 1,
  search: '',
  language:
    window.siteLanguage === 'en' || window.siteLanguage === 'lo'
      ? window.siteLanguage
      : 'vi',
  editingRow: null,
  editingColumns: [],
  editingColumnsByLanguage: null,
  editingLanguage: 'en',
  columnLabelCatalogs: { vi: null, en: null, lo: null },
  uiTranslationCatalogs: { vi: null, en: null, lo: null },
  saving: false,
};

const databasePageSize = 50;
const databaseRecordLanguages = ['vi', 'en', 'lo'];
const databaseColumnLabelRequests = new Map();
const databaseUiTranslationRequests = new Map();
const databaseUiTextFallbacks = {
  'admin.database.array-placeholder': {
    vi: 'Ví dụ: ["giá trị"]',
    en: 'Example: ["value"]',
    lo: 'ຕົວຢ່າງ: ["ຄ່າ"]',
  },
  'admin.database.boolean.no': {
    vi: 'Không',
    en: 'No',
    lo: 'ບໍ່',
  },
  'admin.database.boolean.unset': {
    vi: 'Chưa thiết lập',
    en: 'Not set',
    lo: 'ບໍ່ໄດ້ກຳນົດ',
  },
  'admin.database.boolean.yes': {
    vi: 'Có',
    en: 'Yes',
    lo: 'ແມ່ນ',
  },
  'admin.database.column-labels-load-error': {
    vi: 'Không thể tải bản dịch nhãn cột:',
    en: 'Could not load translated column labels:',
    lo: 'ບໍ່ສາມາດໂຫຼດຄຳແປຊື່ຖັນໄດ້:',
  },
  'admin.database.default-value-hint': {
    vi: 'Để trống để dùng giá trị mặc định của cơ sở dữ liệu.',
    en: 'Leave blank to use the database default.',
    lo: 'ປ່ອຍຫວ່າງໄວ້ເພື່ອໃຊ້ຄ່າເລີ່ມຕົ້ນຂອງຖານຂໍ້ມູນ.',
  },
  'admin.database.json-placeholder': {
    vi: '{ "key": "value" }',
    en: '{ "key": "value" }',
    lo: '{ "key": "value" }',
  },
  'admin.database.language.en': {
    vi: 'English',
    en: 'English',
    lo: 'ພາສາອັງກິດ',
  },
  'admin.database.language.lo': {
    vi: 'Tiếng Lào',
    en: 'Lao',
    lo: 'ພາສາລາວ',
  },
  'admin.database.language.vi': {
    vi: 'Tiếng Việt',
    en: 'Vietnamese',
    lo: 'ພາສາຫວຽດ',
  },
  'admin.database.no-language-fields': {
    vi: 'Bảng này không có trường riêng cho ngôn ngữ này.',
    en: 'This table has no fields specific to this language.',
    lo: 'ຕາຕະລາງນີ້ບໍ່ມີຟິວສະເພາະສຳລັບພາສານີ້.',
  },
  'admin.database.record-language-tabs-label': {
    vi: 'Ngôn ngữ bản ghi',
    en: 'Record language',
    lo: 'ພາສາຂອງລາຍການ',
  },
  'admin.database.unknown-error': {
    vi: 'Lỗi không xác định',
    en: 'Unknown error',
    lo: 'ຂໍ້ຜິດພາດທີ່ບໍ່ຮູ້ສາເຫດ',
  },
};
const tableNames = {
  chi_tiet_cong_trinh_hien_vat: 'Chi tiết công trình hiện vật',
  danh_nhan: 'Danh nhân',
  hien_vat: 'Hiện vật',
  le_hoi: 'Lễ hội',
  lich_su_phan_khu: 'Lịch sử phân khu',
  phan_khu: 'Phân khu',
  su_kien: 'Sự kiện',
  thuc_the_diem_den: 'Điểm đến',
  tien_ich: 'Tiện ích',
  tu_lieu: 'Tư liệu',
  chi_tiet_danh_nhan: 'Chi tiết danh nhân',
  chi_tiet_tien_ich: 'Chi tiết tiện ích',
  kiem_tra_noi_dung_thuc_the: 'Kiểm tra nội dung thực thể',
  nguon_tu_lieu: 'Nguồn tư liệu',
  noi_dung_chi_tiet: 'Nội dung chi tiết',
  thong_ke_khach: 'Thống kê khách',
  thuc_the_nhan_vat: 'Thực thể nhân vật',
  thuyet_minh: 'Thuyết minh',
  vhttdl_le_hoi: 'Lễ hội',
  vhttdl_su_kien_van_hoa: 'Sự kiện văn hóa',
};
const tableWords = {
  anh: 'anh',
  bao: 'bảo',
  chi: 'chi',
  chat: 'chất',
  cong: 'công',
  data: 'dữ liệu',
  danh: 'danh',
  den: 'đến',
  dia: 'địa',
  diem: 'điểm',
  dai: 'đại',
  dong: 'động',
  du: 'du',
  dung: 'dung',
  goc: 'gốc',
  hien: 'hiện',
  hang: 'hạng',
  hinh: 'hình',
  hoi: 'hội',
  hoat: 'hoạt',
  ich: 'ích',
  kien: 'kiện',
  kich: 'kích',
  khu: 'khu',
  ky: 'kỹ',
  le: 'lễ',
  length: 'chiều dài',
  lich: 'lịch',
  loai: 'loại',
  ma: 'mã',
  nien: 'niên',
  name: 'tên',
  mo: 'mô',
  muc: 'mục',
  nhan: 'nhân',
  noi: 'nội',
  noi_dung: 'nội dung',
  nguon: 'nguồn',
  phan: 'phân',
  version: 'phiên bản',
  su: 'sự',
  tai: 'tài',
  the: 'thể',
  thuc: 'thực',
  tieng: 'tiếng',
  tien: 'tiện',
  tiet: 'tiết',
  tri: 'trí',
  ta: 'tả',
  ten: 'tên',
  tieu: 'tiêu',
  thai: 'thái',
  trang: 'trạng',
  thuat: 'thuật',
  trinh: 'trình',
  tu: 'tư',
  thuoc: 'thước',
  vat: 'vật',
  vuc: 'vực',
  viet: 'việt',
  vi: 'vị',
  weight: 'trọng lượng',
  xuat: 'xuất',
  xu: 'xứ',
};
const columnNames = {
  id: 'mã',
  name: 'tên',
  english_name: 'tên tiếng anh',
  english_category: 'danh mục (tiếng anh)',
  title: 'tiêu đề',
  description: 'mô tả',
  category: 'danh mục',
  code: 'mã',
  address: 'địa chỉ',
  phone: 'số điện thoại',
  email: 'email',
  image_url: 'đường dẫn ảnh',
  latitude: 'vĩ độ',
  longitude: 'kinh độ',
  region_id: 'mã khu vực',
  parent_id: 'mã cấp trên',
  parent_name: 'tên cấp trên',
  parent_region_id: 'mã khu vực cha',
  parent_region_name: 'tên khu vực cha',
  full_name: 'họ và tên',
  display_order: 'thứ tự hiển thị',
  sort_order: 'thứ tự hiển thị',
  is_published: 'trạng thái xuất bản',
  is_active: 'trạng thái hoạt động',
  status: 'trạng thái',
  type: 'loại',
  ma_thuc_the: 'mã thực thể',
  ma_cha: 'mã cấp trên',
  phan_loai_hang_muc: 'phân loại hạng mục',
  ten_tieng_viet: 'tên tiếng việt',
  ten_tieng_anh: 'tên tiếng anh',
  ten_hien_vat: 'tên hiện vật',
  ten_danh_nhan: 'tên danh nhân',
  ten_su_kien: 'tên sự kiện',
  loai_thuc_the: 'loại thực thể',
  loai_thuc_the_en: 'loại thực thể (tiếng anh)',
  cap_do: 'cấp độ',
  trang_thai: 'trạng thái',
  created_at: 'ngày tạo',
  updated_at: 'ngày cập nhật',
  created_by: 'người tạo',
  updated_by: 'người cập nhật',
  mo_ta: 'mô tả',
  mo_ta_chung: 'mô tả chung',
  mo_ta_chung_en: 'mô tả chung (tiếng anh)',
  content: 'nội dung',
  summary: 'tóm tắt',
  history: 'lịch sử',
  highlight: 'điểm nổi bật',
  best_time: 'thời điểm phù hợp',
  event_dates: 'thời gian diễn ra',
  file_name: 'tên tệp',
  file_size: 'dung lượng tệp',
  user_id: 'mã người dùng',
  role: 'vai trò',
  url: 'đường dẫn',
  image: 'ảnh',
  video: 'video',
  views: 'lượt xem',
  duration: 'thời lượng',
  order: 'thứ tự',
  so_kiem_ke: 'số kiểm kê',
  vi_tri_dat_de: 'vị trí đặt để',
  nien_dai: 'niên đại',
  nguon_goc_xuat_xu: 'nguồn gốc xuất xứ',
  chat_lieu: 'chất liệu',
  kich_thuoc: 'kích thước',
  ky_thuat_che_tac: 'kỹ thuật chế tác',
  amenity_lien_quan: 'tiện ích liên quan',
  anh: 'đường dẫn ảnh',
  audio: 'đường dẫn âm thanh',
  bien_chi_dan: 'biển chỉ dẫn',
  bieu_tuong_ban_do: 'biểu tượng bản đồ',
  can_bao_ve_dac_biet: 'yêu cầu bảo vệ đặc biệt',
  cap_tang: 'số tầng',
  cap_xep_hang: 'cấp xếp hạng',
  cau_chuyen_ke: 'câu chuyện kể',
  cau_chuyen_lich_su: 'câu chuyện lịch sử',
  cau_noi_danh_ngon: 'câu nói, danh ngôn',
  cau_tra_loi_mau_ai: 'câu trả lời mẫu của AI',
  chat_luong_hinh_anh: 'chất lượng hình ảnh',
  chat_luong_video: 'chất lượng video',
  cho_phep_chup_anh: 'cho phép chụp ảnh',
  cho_phep_so_hien_vat: 'cho phép chạm vào hiện vật',
  cho_phep_so_hoa: 'cho phép số hóa',
  cong_trang_noi_bat: 'công trạng nổi bật',
  cong_trinh_bieu_tuong: 'công trình biểu tượng',
  dac_diem_ky_thuat_dich_vu: 'đặc điểm kỹ thuật, dịch vụ',
  dac_diem_sinh_thai: 'đặc điểm sinh thái',
  danh_hieu: 'danh hiệu',
  danh_sach_faq: 'danh sách câu hỏi thường gặp',
  dat_yeu_cau: 'đạt yêu cầu',
  dc_creator: 'tác giả (Dublin Core)',
  dc_rights: 'quyền sử dụng (Dublin Core)',
  dc_source: 'nguồn (Dublin Core)',
  dc_subject: 'chủ đề (Dublin Core)',
  den_ngay: 'đến ngày',
  di_tich_tho_tuong: 'di tích thờ tự, tưởng niệm',
  dia_chi_cu: 'địa chỉ trước đây',
  dia_chi_hien_hanh: 'địa chỉ hiện nay',
  dia_diem: 'địa điểm',
  dia_diem_dang_huong: 'địa điểm dâng hương',
  dich_nghia: 'dịch nghĩa',
  diem_check_in: 'điểm check-in',
  dien_tich: 'diện tích',
  do_cao: 'độ cao',
  do_luu_niem: 'đồ lưu niệm',
  doi_tuong_khach_phu_hop: 'đối tượng khách phù hợp',
  don_vi_dieu_tra: 'đơn vị điều tra',
  don_vi_quan_ly: 'đơn vị quản lý',
  don_vi_van_hanh: 'đơn vị vận hành',
  dong_gop_xu_nghe: 'đóng góp cho xứ Nghệ',
  faq_du_khach: 'câu hỏi thường gặp cho du khách',
  file_audio: 'tệp âm thanh',
  file_dinh_kem: 'tệp đính kèm',
  files: 'danh sách tệp',
  ghi_chu_dac_biet: 'ghi chú đặc biệt',
  gia_tri_canh_quan: 'giá trị cảnh quan',
  gia_tri_du_lich: 'giá trị du lịch',
  gia_tri_giao_duc: 'giá trị giáo dục',
  gia_tri_kien_truc: 'giá trị kiến trúc',
  gia_tri_lich_su: 'giá trị lịch sử',
  gia_tri_nghe_thuat: 'giá trị nghệ thuật',
  gia_tri_tam_linh: 'giá trị tâm linh',
  gia_tri_van_hoa: 'giá trị văn hóa',
  gia_ve_rieng: 'giá vé riêng',
  gio_hoat_dong: 'giờ hoạt động',
  has_audio_guide: 'có thuyết minh âm thanh',
  has_panorama_360: 'có ảnh toàn cảnh 360°',
  ho_tro_nguoi_khuyet_tat: 'hỗ trợ người khuyết tật',
  id_don_vi_quan_ly: 'mã đơn vị quản lý',
  id_xa_phuong: 'mã xã, phường',
  is_chia_se: 'trạng thái chia sẻ',
  khuyen_cao: 'khuyến cáo',
  kich_ban_ke_chuyen_ai: 'kịch bản kể chuyện bằng AI',
  kinh_do: 'kinh độ',
  le_hoi_tuong_niem: 'lễ hội tưởng niệm',
  lich_su: 'lịch sử',
  loai_hien_vat: 'loại hiện vật',
  loai_hinh_tien_ich: 'loại hình tiện ích',
  loai_nguon: 'loại nguồn',
  loai_nhan_vat: 'loại nhân vật',
  loai_noi_dung: 'loại nội dung',
  logo: 'logo, ảnh đại diện',
  luu_y_an_toan: 'lưu ý an toàn',
  ma_hien_vat: 'mã hiện vật',
  ma_muc: 'mã mục nội dung',
  ma_nhan_vat: 'mã nhân vật',
  ma_qr_nfc: 'mã QR/NFC',
  ma_thuc_the_nguon: 'mã thực thể nguồn',
  mat_am_lich: 'ngày mất âm lịch',
  mat_duong_lich: 'ngày mất dương lịch',
  mien_phi: 'miễn phí',
  mo_hinh_3d: 'mô hình 3D',
  mo_hinh_quan_ly: 'mô hình quản lý',
  mo_ta_chi_tiet: 'mô tả chi tiết',
  mua_du_lich: 'mùa du lịch',
  muc_do_tin_cay: 'mức độ tin cậy',
  muc_do_uu_tien_hinh_anh: 'mức độ ưu tiên hình ảnh',
  muc_do_uu_tien_video: 'mức độ ưu tiên video',
  muc_gia_dich_vu: 'mức giá dịch vụ',
  nam_xuat_ban: 'năm xuất bản',
  ngay_cap_nhat: 'ngày cập nhật',
  ngay_cap_nhat_gan_nhat: 'ngày cập nhật gần nhất',
  ngay_khao_sat: 'ngày khảo sát',
  ngay_kiem_tra: 'ngày kiểm tra',
  ngay_tao: 'ngày tạo',
  ngay_thong_ke: 'ngày thống kê',
  ngon_ngu: 'ngôn ngữ',
  nguoi_cap_nhat: 'người cập nhật',
  nguoi_khao_sat: 'người khảo sát',
  nguoi_lien_he: 'người liên hệ',
  nguon_tham_chieu: 'nguồn tham chiếu',
  nguon_thong_tin: 'nguồn thông tin',
  nha_xuat_ban: 'nhà xuất bản',
  nhan_vat_gan_lien: 'nhân vật gắn liền',
  nhan_vat_lich_su_lien_quan: 'nhân vật lịch sử liên quan',
  noi_an_tang: 'nơi an táng',
  noi_dung: 'nội dung',
  noi_dung_chinh: 'nội dung chính',
  noi_dung_nhay_cam: 'nội dung nhạy cảm',
  noi_dung_thuyet_minh: 'nội dung thuyết minh',
  noi_dung_thuyet_minh_ai: 'nội dung thuyết minh bằng AI',
  noi_sinh: 'nơi sinh',
  obj_lien_quan: 'hiện vật liên quan',
  phan_cap: 'cấp phân loại',
  phan_nhom: 'phân nhóm',
  phien_am_han_nom: 'phiên âm Hán Nôm',
  phien_ban_du_lieu: 'phiên bản dữ liệu',
  phuong_thuc_thanh_toan: 'phương thức thanh toán',
  que_quan_goc: 'quê quán',
  quoc_tich_khach_chinh: 'quốc tịch khách chính',
  quy_dinh_bao_ve: 'quy định bảo vệ',
  quy_mo: 'quy mô',
  quy_mo_cong_suat: 'quy mô, công suất',
  ranh_gioi_geojson: 'ranh giới địa lý (GeoJSON)',
  sinh_am_lich: 'ngày sinh âm lịch',
  sinh_duong_lich: 'ngày sinh dương lịch',
  so_dien_thoai: 'số điện thoại liên hệ',
  so_dien_thoai_ho_tro: 'số điện thoại hỗ trợ',
  so_khach: 'số khách',
  so_khach_quoc_te: 'số khách quốc tế',
  so_quyet_dinh: 'số quyết định',
  so_tu: 'số từ',
  su_kien_lien_quan: 'sự kiện liên quan',
  suc_chua: 'sức chứa',
  suc_chua_cong_suat: 'sức chứa, công suất',
  tac_gia: 'tác giả',
  tac_pham_dieu_khac: 'tác phẩm điêu khắc',
  tac_pham_truoc_tac: 'tác phẩm, trước tác',
  ten_chinh_thuc: 'tên chính thức',
  ten_goi_khac: 'tên gọi khác',
  ten_khai_sinh: 'tên khai sinh',
  ten_le_hoi: 'tên lễ hội',
  ten_muc: 'tên mục nội dung',
  ten_tien_ich: 'tên tiện ích',
  ten_tu_hieu: 'tên tự, hiệu',
  ten_xa_phuong: 'tên xã, phường',
  than_phu_than_mau_dong_ho: 'thân phụ, thân mẫu, dòng họ',
  thoi_diem_tham_quan_dep_nhat: 'thời điểm tham quan đẹp nhất',
  mo_ta_thoi_diem_tham_quan: 'mô tả thời điểm tham quan',
  diem_chup_anh_dep: 'các điểm chụp ảnh đẹp',
  hoat_dong_theo_mua: 'hoạt động theo mùa',
  luu_y_thoi_tiet: 'lưu ý thời tiết',
  thoi_gian_mo_cua: 'thời gian mở cửa',
  thoi_gian_tham_quan_tb: 'thời gian tham quan trung bình',
  thoi_ky_lich_su: 'thời kỳ lịch sử',
  thong_tin_can_dinh_chinh: 'thông tin cần đính chính',
  thong_tin_de_nham_lan: 'thông tin dễ nhầm lẫn',
  thu_tu: 'thứ tự',
  thu_tu_hien_thi: 'thứ tự hiển thị',
  thu_tu_tham_quan: 'thứ tự tham quan',
  tiep_can_khuyet_tat: 'khả năng tiếp cận cho người khuyết tật',
  tieu_chuan_chat_luong: 'tiêu chuẩn chất lượng',
  tinh_trang_ban_ghi_am: 'tình trạng bản ghi âm',
  tinh_trang_bao_quan: 'tình trạng bảo quản',
  tinh_trang_hoat_dong: 'tình trạng hoạt động',
  tinh_trang_quet_3d: 'tình trạng quét 3D',
  tom_tat_tieu_su: 'tóm tắt tiểu sử',
  trang_thiet_bi: 'trang thiết bị',
  truyen_thuyet: 'truyền thuyết',
  truyen_thuyet_giai_thoai: 'truyền thuyết, giai thoại',
  tu_khoa: 'từ khóa',
  tu_khoa_nhan_dang: 'từ khóa nhận dạng',
  tu_khoa_tim_kiem: 'từ khóa tìm kiếm',
  tu_ngay: 'từ ngày',
  tu_tuong_triet_ly: 'tư tưởng, triết lý',
  tuc_tho_cung_nghi_le: 'tục thờ cúng, nghi lễ',
  url_nguon: 'đường dẫn nguồn',
  vai_tro: 'vai trò',
  version_data: 'phiên bản dữ liệu',
  vi_do: 'vĩ độ',
  vi_tri_cu_the: 'vị trí cụ thể',
  y_nghia_lich_su: 'ý nghĩa lịch sử',
  ghi_chu: 'ghi chú',
  gia_tri_noi_bat: 'giá trị nổi bật',
  lam_dieu_dan_ca: 'làn điệu dân ca',
  raw_data: 'dữ liệu gốc',
  ten_khac: 'tên gọi khác',
  tieu_de: 'tiêu đề',
};
const englishColumnNames = {
  id: 'Record ID',
  name: 'Name',
  ma_thuc_the: 'Entity code',
  ma_cha: 'Parent entity code',
  cap_do: 'Level',
  loai_thuc_the: 'Entity type',
  ten_tieng_viet: 'Vietnamese name',
  ten_tieng_anh: 'English name',
  ten_tieng_lao: 'Lao name',
  ten_chinh_thuc: 'Official name',
  ten_khai_sinh: 'Birth name',
  ten_hien_vat: 'Artifact name',
  ten_danh_nhan: 'Historical figure name',
  ten_khac: 'Other names',
  phan_nhom: 'Category',
  cap_xep_hang: 'Classification',
  mo_hinh_quan_ly: 'Management model',
  don_vi_quan_ly: 'Managing organization',
  dia_chi_hien_hanh: 'Current address',
  dia_chi_cu: 'Former address',
  cap_tang: 'Number of floors',
  gia_tri_giao_duc: 'Educational value',
  doi_tuong_khach_phu_hop: 'Suitable visitors',
  diem_check_in: 'Check-in point',
  thoi_diem_tham_quan_dep_nhat: 'Best time to visit',
  mo_ta_thoi_diem_tham_quan: 'Season description',
  diem_chup_anh_dep: 'Best photo spots',
  hoat_dong_theo_mua: 'Seasonal activities',
  luu_y_thoi_tiet: 'Weather notes',
  mo_ta_chung: 'General description',
  mo_ta: 'Description',
  lich_su: 'History',
  lich_su_hinh_thanh: 'History of establishment',
  gia_tri_noi_bat: 'Outstanding value',
  truyen_thuyet: 'Legend',
  gia_tri_kien_truc: 'Architectural value',
  gia_tri_canh_quan: 'Landscape value',
  gia_tri_du_lich: 'Tourism value',
  thoi_gian_mo_cua: 'Opening hours',
  tiep_can_khuyet_tat: 'Accessibility',
  luu_y_an_toan: 'Safety notes',
  khuyen_cao: 'Recommendations',
  noi_dung_thuyet_minh: 'Interpretation content',
  tu_khoa: 'Keywords',
  cau_chuyen_ke: 'Story',
  nguon_thong_tin: 'Information source',
  muc_do_tin_cay: 'Confidence level',
  chat_luong_hinh_anh: 'Image quality',
  chat_luong_video: 'Video quality',
  danh_sach_faq: 'Frequently asked questions',
  gia_ve_rieng: 'Admission fee',
  thoi_gian_tham_quan_tb: 'Average visit duration',
  phan_cap: 'Hierarchy',
  gia_tri_tam_linh: 'Spiritual significance',
  y_nghia_lich_su: 'Historical significance',
  dac_diem_sinh_thai: 'Ecological characteristics',
  mo_ta_chi_tiet: 'Detailed description',
  phan_loai_hang_muc: 'Category',
  vi_tri_dat_de: 'Display location',
  nien_dai: 'Period',
  nguon_goc_xuat_xu: 'Origin',
  chat_lieu: 'Material',
  kich_thuoc: 'Dimensions',
  ky_thuat_che_tac: 'Crafting technique',
  phien_am_han_nom: 'Han Nom transcription',
  dich_nghia: 'Translation',
  nhan_vat_gan_lien: 'Related historical figure',
  cau_chuyen_lich_su: 'Historical story',
  tinh_trang_bao_quan: 'Conservation status',
  quy_dinh_bao_ve: 'Protection regulations',
  gia_tri_lich_su: 'Historical value',
  gia_tri_van_hoa: 'Cultural value',
  gia_tri_nghe_thuat: 'Artistic value',
  su_kien_lien_quan: 'Related events',
  can_bao_ve_dac_biet: 'Special protection required',
  thong_tin_de_nham_lan: 'Potentially confusing information',
  ghi_chu: 'Notes',
  tieu_de: 'Title',
  noi_dung: 'Content',
  title_en: 'Title',
  description_en: 'Description',
  category_en: 'Category',
  title: 'Title',
  description: 'Description',
  category: 'Category',
  code: 'Code',
  address: 'Address',
  status: 'Status',
  created_at: 'Created at',
  updated_at: 'Updated at',
  bien_chi_dan: 'Signage',
  cau_chuyen_tom_tat: 'Story summary',
  cau_noi_danh_ngon: 'Quotes and sayings',
  cau_tra_loi_mau_ai: 'AI sample answer',
  cong_trang_noi_bat: 'Notable achievements',
  cong_trinh_bieu_tuong: 'Landmark structures',
  dac_diem_canh_quan: 'Landscape characteristics',
  dac_diem_kien_truc: 'Architectural characteristics',
  dac_diem_ky_thuat_dich_vu: 'Technical and service details',
  danh_hieu: 'Honorary title',
  dc_creator: 'Creator (Dublin Core)',
  dc_rights: 'Rights (Dublin Core)',
  dc_source: 'Source (Dublin Core)',
  dc_subject: 'Subject (Dublin Core)',
  di_tich_tho_tuong: 'Worship and memorial sites',
  dia_diem: 'Location',
  dia_diem_dang_huong: 'Worship and memorial location',
  do_luu_niem: 'Memorial keepsakes',
  don_vi_dieu_tra: 'Surveying organization',
  don_vi_tu_bo: 'Conservation organization',
  don_vi_van_hanh: 'Operating organization',
  dong_gop_xu_nghe: 'Contributions to Nghe An',
  faq_du_khach: 'Visitor questions and answers',
  ghi_chu_dac_biet: 'Special notes',
  gio_hoat_dong: 'Operating hours',
  hien_trang_bao_ton: 'Conservation status',
  ho_tro_nguoi_khuyet_tat: 'Disability support',
  loai_hien_vat: 'Artifact type',
  loai_hinh_tien_ich: 'Amenity type',
  loai_nguon: 'Source type',
  loai_nhan_vat: 'Figure type',
  loai_tai_lieu: 'Document type',
  mat_am_lich: 'Lunar-calendar date of death',
  mien_phi: 'Free of charge',
  muc_do_uu_tien_hinh_anh: 'Image priority',
  muc_do_uu_tien_video: 'Video priority',
  muc_gia_dich_vu: 'Service price range',
  mua_du_lich: 'Tourism season',
  noi_an_tang: 'Burial place',
  noi_dung_chinh: 'Main content',
  noi_dung_nhay_cam: 'Sensitive content',
  noi_dung_thuyet_minh_ai: 'AI interpretation content',
  noi_sinh: 'Place of birth',
  phien_am: 'Transcription',
  phuong_thuc_thanh_toan: 'Payment method',
  que_quan_goc: 'Place of origin',
  quoc_tich_khach_chinh: 'Main visitor nationalities',
  quy_mo_cong_suat: 'Scale and capacity',
  sinh_am_lich: 'Lunar-calendar date of birth',
  suc_chua_cong_suat: 'Capacity',
  tac_pham_dieu_khac: 'Sculptures',
  tac_pham_truoc_tac: 'Works and writings',
  ten_goi_khac: 'Alternative names',
  ten_le_hoi: 'Festival name',
  ten_muc: 'Section name',
  ten_su_kien: 'Event name',
  ten_tien_ich: 'Amenity name',
  ten_tu_hieu: 'Courtesy name and sobriquet',
  ten_xa_phuong: 'Commune or ward name',
  than_phu_than_mau_dong_ho: 'Parents and family lineage',
  thoi_ky_lich_su: 'Historical period',
  thong_tin_can_dinh_chinh: 'Information requiring correction',
  tieu_chuan_chat_luong: 'Quality standard',
  tinh_trang_ban_ghi_am: 'Audio recording status',
  tinh_trang_hoat_dong: 'Operating status',
  tinh_trang_quet_3d: '3D scanning status',
  tom_tat_tieu_su: 'Biography summary',
  trang_thiet_bi: 'Equipment',
  truyen_thuyet_giai_thoai: 'Legends and anecdotes',
  tu_khoa_nhan_dang: 'Identification keywords',
  tu_khoa_tim_kiem: 'Search keywords',
  tu_tuong_triet_ly: 'Thought and philosophy',
  tuc_tho_cung_nghi_le: 'Worship customs and rituals',
  vai_tro: 'Role',
  van_ban_goc: 'Original text',
  vi_tri_cu_the: 'Specific location',
  le_hoi_tuong_niem: 'Commemorative festival',
  lam_dieu_dan_ca: 'Folk song melodies',
  kich_ban_ke_chuyen_ai: 'AI storytelling script',
  nguon_tham_chieu: 'Reference source',
  nhan_vat_lich_su_lien_quan: 'Related historical figures',
  raw_data: 'Original source data',
  amenity_lien_quan: 'Related amenities',
  anh: 'Image URL',
  audio: 'Audio URL',
  bieu_tuong_ban_do: 'Map icon',
  cho_phep_chup_anh: 'Photography permitted',
  cho_phep_so_hien_vat: 'Touching artifacts permitted',
  cho_phep_so_hoa: 'Digitization permitted',
  dat_yeu_cau: 'Meets requirements',
  den_ngay: 'End date',
  dien_tich: 'Area',
  do_cao: 'Elevation',
  file_audio: 'Audio file',
  file_dinh_kem: 'Attachment',
  files: 'Files',
  has_audio_guide: 'Audio guide available',
  has_panorama_360: '360° panorama available',
  id_xa_phuong: 'Commune or ward ID',
  is_chia_se: 'Shared status',
  kinh_do: 'Longitude',
  loai_noi_dung: 'Content type',
  logo: 'Logo or cover image',
  ma_hien_vat: 'Artifact code',
  ma_muc: 'Section code',
  ma_nhan_vat: 'Figure code',
  ma_qr_nfc: 'QR/NFC code',
  ma_thuc_the_nguon: 'Source entity code',
  mat_duong_lich: 'Gregorian date of death',
  mo_hinh_3d: '3D model',
  nam_xuat_ban: 'Publication year',
  ngay_cap_nhat: 'Updated date',
  ngay_cap_nhat_gan_nhat: 'Last updated',
  ngay_khao_sat: 'Survey date',
  ngay_kiem_tra: 'Inspection date',
  ngay_tao: 'Created date',
  ngay_thong_ke: 'Statistics date',
  ngon_ngu: 'Language',
  nguoi_cap_nhat: 'Updated by',
  nguoi_khao_sat: 'Surveyed by',
  nguoi_lien_he: 'Contact person',
  nha_xuat_ban: 'Publisher',
  obj_lien_quan: 'Related artifacts',
  phien_ban_du_lieu: 'Data version',
  quy_mo: 'Scale',
  ranh_gioi_geojson: 'Geographic boundary (GeoJSON)',
  sinh_duong_lich: 'Gregorian date of birth',
  so_dien_thoai: 'Contact phone number',
  so_dien_thoai_ho_tro: 'Support phone number',
  so_khach: 'Visitor count',
  so_khach_quoc_te: 'International visitor count',
  so_kiem_ke: 'Inventory number',
  so_quyet_dinh: 'Decision number',
  so_tu: 'Word count',
  suc_chua: 'Capacity',
  tac_gia: 'Author',
  thu_tu: 'Order',
  thu_tu_hien_thi: 'Display order',
  thu_tu_tham_quan: 'Visit order',
  trang_thai: 'Status',
  tu_ngay: 'Start date',
  url_nguon: 'Source URL',
  user_id: 'User ID',
  version_data: 'Data version',
  vi_do: 'Latitude',
  video: 'Video URL',
};
const laoColumnNames = {
  name: 'ຊື່',
  id: 'ລະຫັດບັນທຶກ',
  ma_thuc_the: 'ລະຫັດວັດຖຸ',
  ma_cha: 'ລະຫັດວັດຖຸແມ່',
  cap_do: 'ລະດັບ',
  loai_thuc_the: 'ປະເພດວັດຖຸ',
  ten_tieng_viet: 'ຊື່ພາສາຫວຽດນາມ',
  ten_tieng_anh: 'ຊື່ພາສາອັງກິດ',
  ten_tieng_lao: 'ຊື່ພາສາລາວ',
  ten_chinh_thuc: 'ຊື່ທາງການ',
  ten_khai_sinh: 'ຊື່ເກີດ',
  ten_hien_vat: 'ຊື່ວັດຖຸຈັດສະແດງ',
  ten_danh_nhan: 'ຊື່ບຸກຄົນສຳຄັນ',
  ten_khac: 'ຊື່ອື່ນ',
  phan_nhom: 'ໝວດໝູ່',
  cap_xep_hang: 'ລະດັບການຈັດປະເພດ',
  mo_hinh_quan_ly: 'ຮູບແບບການຄຸ້ມຄອງ',
  don_vi_quan_ly: 'ອົງການຄຸ້ມຄອງ',
  dia_chi_hien_hanh: 'ທີ່ຢູ່ປັດຈຸບັນ',
  dia_chi_cu: 'ທີ່ຢູ່ເກົ່າ',
  cap_tang: 'ຈຳນວນຊັ້ນ',
  gia_tri_giao_duc: 'ຄຸນຄ່າດ້ານການສຶກສາ',
  doi_tuong_khach_phu_hop: 'ກຸ່ມນັກທ່ອງທ່ຽວທີ່ເໝາະສົມ',
  diem_check_in: 'ຈຸດເຊັກອິນ',
  thoi_diem_tham_quan_dep_nhat: 'ເວລາທີ່ເໝາະສົມໃນການຢ້ຽມຊົມ',
  mo_ta_thoi_diem_tham_quan: 'ຄຳອະທິບາຍລະດູການທ່ອງທ່ຽວ',
  diem_chup_anh_dep: 'ຈຸດຖ່າຍຮູບທີ່ສວຍງາມ',
  hoat_dong_theo_mua: 'ກິດຈະກຳຕາມລະດູການ',
  luu_y_thoi_tiet: 'ຂໍ້ຄວນລະວັງດ້ານອາກາດ',
  mo_ta_chung: 'ຄຳອະທິບາຍທົ່ວໄປ',
  mo_ta: 'ຄຳອະທິບາຍ',
  lich_su: 'ປະຫວັດ',
  lich_su_hinh_thanh: 'ປະຫວັດການກໍ່ຕັ້ງ',
  gia_tri_noi_bat: 'ຄຸນຄ່າທີ່ໂດດເດັ່ນ',
  truyen_thuyet: 'ຕຳນານ',
  gia_tri_kien_truc: 'ຄຸນຄ່າດ້ານສະຖາປັດຕະຍະກຳ',
  gia_tri_canh_quan: 'ຄຸນຄ່າດ້ານທິວທັດ',
  gia_tri_du_lich: 'ຄຸນຄ່າດ້ານການທ່ອງທ່ຽວ',
  thoi_gian_mo_cua: 'ເວລາເປີດເຮັດການ',
  tiep_can_khuyet_tat: 'ການເຂົ້າເຖິງສຳລັບຄົນພິການ',
  luu_y_an_toan: 'ຂໍ້ຄວນລະວັງດ້ານຄວາມປອດໄພ',
  khuyen_cao: 'ຄຳແນະນຳ',
  noi_dung_thuyet_minh: 'ເນື້ອໃນການບັນຍາຍ',
  tu_khoa: 'ຄຳສຳຄັນ',
  cau_chuyen_ke: 'ເລື່ອງລາວ',
  nguon_thong_tin: 'ແຫຼ່ງຂໍ້ມູນ',
  muc_do_tin_cay: 'ລະດັບຄວາມໜ້າເຊື່ອຖື',
  chat_luong_hinh_anh: 'ຄຸນນະພາບຮູບພາບ',
  chat_luong_video: 'ຄຸນນະພາບວິດີໂອ',
  danh_sach_faq: 'ຄຳຖາມທີ່ພົບເລື້ອຍ',
  gia_ve_rieng: 'ຄ່າເຂົ້າຊົມ',
  thoi_gian_tham_quan_tb: 'ໄລຍະເວລາຢ້ຽມຊົມໂດຍສະເລ່ຍ',
  phan_cap: 'ລຳດັບຊັ້ນ',
  gia_tri_tam_linh: 'ຄຸນຄ່າທາງຈິດວິນຍານ',
  y_nghia_lich_su: 'ຄວາມໝາຍທາງປະຫວັດສາດ',
  dac_diem_sinh_thai: 'ລັກສະນະທາງນິເວດ',
  mo_ta_chi_tiet: 'ຄຳອະທິບາຍລະອຽດ',
  phan_loai_hang_muc: 'ປະເພດລາຍການ',
  vi_tri_dat_de: 'ສະຖານທີ່ຈັດວາງ',
  nien_dai: 'ຍຸກສະໄໝ',
  nguon_goc_xuat_xu: 'ຕົ້ນກຳເນີດ',
  chat_lieu: 'ວັດສະດຸ',
  kich_thuoc: 'ຂະໜາດ',
  ky_thuat_che_tac: 'ເຕັກນິກການປະດິດ',
  phien_am_han_nom: 'ການຖອດສຽງຮານນົມ',
  dich_nghia: 'ຄວາມໝາຍຄຳແປ',
  nhan_vat_gan_lien: 'ບຸກຄົນສຳຄັນທີ່ກ່ຽວຂ້ອງ',
  cau_chuyen_lich_su: 'ເລື່ອງລາວປະຫວັດສາດ',
  tinh_trang_bao_quan: 'ສະພາບການອະນຸລັກ',
  quy_dinh_bao_ve: 'ລະບຽບການປົກປ້ອງ',
  gia_tri_lich_su: 'ຄຸນຄ່າທາງປະຫວັດສາດ',
  gia_tri_van_hoa: 'ຄຸນຄ່າທາງວັດທະນະທຳ',
  gia_tri_nghe_thuat: 'ຄຸນຄ່າທາງສິລະປະ',
  su_kien_lien_quan: 'ເຫດການທີ່ກ່ຽວຂ້ອງ',
  can_bao_ve_dac_biet: 'ຕ້ອງການການປົກປ້ອງພິເສດ',
  thong_tin_de_nham_lan: 'ຂໍ້ມູນທີ່ອາດສັບສົນ',
  ghi_chu: 'ໝາຍເຫດ',
  tieu_de: 'ຫົວຂໍ້',
  noi_dung: 'ເນື້ອໃນ',
  title_en: 'ຫົວຂໍ້',
  description_en: 'ຄຳອະທິບາຍ',
  category_en: 'ໝວດໝູ່',
  title: 'ຫົວຂໍ້',
  description: 'ຄຳອະທິບາຍ',
  category: 'ໝວດໝູ່',
  code: 'ລະຫັດ',
  address: 'ທີ່ຢູ່',
  status: 'ສະຖານະ',
  created_at: 'ວັນທີສ້າງ',
  updated_at: 'ວັນທີປັບປຸງ',
  bien_chi_dan: 'ປ້າຍຊີ້ບອກ',
  cau_chuyen_tom_tat: 'ສະຫຼຸບເລື່ອງລາວ',
  cau_noi_danh_ngon: 'ຄຳເວົ້າ ແລະ ຄຳຄົມ',
  cau_tra_loi_mau_ai: 'ຄຳຕອບຕົວຢ່າງຈາກ AI',
  cong_trang_noi_bat: 'ຜົນງານທີ່ໂດດເດັ່ນ',
  cong_trinh_bieu_tuong: 'ສິ່ງປຸກສ້າງສັນຍະລັກ',
  dac_diem_canh_quan: 'ລັກສະນະທິວທັດ',
  dac_diem_kien_truc: 'ລັກສະນະສະຖາປັດຕະຍະກຳ',
  dac_diem_ky_thuat_dich_vu: 'ລັກສະນະດ້ານເຕັກນິກ ແລະ ບໍລິການ',
  danh_hieu: 'ຕຳແໜ່ງກຽດຕິຍົດ',
  dc_creator: 'ຜູ້ສ້າງ (Dublin Core)',
  dc_rights: 'ສິດທິ (Dublin Core)',
  dc_source: 'ແຫຼ່ງທີ່ມາ (Dublin Core)',
  dc_subject: 'ຫົວຂໍ້ (Dublin Core)',
  di_tich_tho_tuong: 'ສະຖານທີ່ບູຊາ ແລະ ລະນຶກ',
  dia_diem: 'ສະຖານທີ່',
  dia_diem_dang_huong: 'ສະຖານທີ່ບູຊາລະນຶກ',
  do_luu_niem: 'ຂອງທີ່ລະນຶກ',
  don_vi_dieu_tra: 'ໜ່ວຍງານສຳຫຼວດ',
  don_vi_tu_bo: 'ໜ່ວຍງານບູລະນະ',
  don_vi_van_hanh: 'ໜ່ວຍງານດຳເນີນງານ',
  dong_gop_xu_nghe: 'ການປະກອບສ່ວນໃຫ້ເຫງະອານ',
  faq_du_khach: 'ຄຳຖາມສຳລັບນັກທ່ອງທ່ຽວ',
  ghi_chu_dac_biet: 'ໝາຍເຫດພິເສດ',
  gio_hoat_dong: 'ເວລາເຮັດວຽກ',
  hien_trang_bao_ton: 'ສະພາບການອະນຸລັກ',
  ho_tro_nguoi_khuyet_tat: 'ການຊ່ວຍເຫຼືອຄົນພິການ',
  loai_hien_vat: 'ປະເພດວັດຖຸຈັດສະແດງ',
  loai_hinh_tien_ich: 'ປະເພດສິ່ງອຳນວຍຄວາມສະດວກ',
  loai_nguon: 'ປະເພດແຫຼ່ງຂໍ້ມູນ',
  loai_nhan_vat: 'ປະເພດບຸກຄົນ',
  loai_tai_lieu: 'ປະເພດເອກະສານ',
  mat_am_lich: 'ວັນເສຍຊີວິດ (ປະຕິທິນຈັນທະຄະຕິ)',
  mien_phi: 'ບໍ່ເສຍຄ່າ',
  muc_do_uu_tien_hinh_anh: 'ລະດັບຄວາມສຳຄັນຂອງຮູບພາບ',
  muc_do_uu_tien_video: 'ລະດັບຄວາມສຳຄັນຂອງວິດີໂອ',
  muc_gia_dich_vu: 'ລາຄາບໍລິການ',
  mua_du_lich: 'ລະດູທ່ອງທ່ຽວ',
  noi_an_tang: 'ສະຖານທີ່ຝັງສົບ',
  noi_dung_chinh: 'ເນື້ອໃນຫຼັກ',
  noi_dung_nhay_cam: 'ເນື້ອໃນອ່ອນໄຫວ',
  noi_dung_thuyet_minh_ai: 'ເນື້ອໃນບັນຍາຍດ້ວຍ AI',
  noi_sinh: 'ບ່ອນເກີດ',
  phien_am: 'ການຖອດສຽງ',
  phuong_thuc_thanh_toan: 'ວິທີການຊຳລະເງິນ',
  que_quan_goc: 'ບ້ານເກີດ',
  quoc_tich_khach_chinh: 'ສັນຊາດຂອງນັກທ່ອງທ່ຽວຫຼັກ',
  quy_mo_cong_suat: 'ຂະໜາດ ແລະ ກຳລັງຮອງຮັບ',
  sinh_am_lich: 'ວັນເກີດ (ປະຕິທິນຈັນທະຄະຕິ)',
  suc_chua_cong_suat: 'ຄວາມຈຸ ແລະ ກຳລັງຮອງຮັບ',
  tac_pham_dieu_khac: 'ຜົນງານປະຕິມາກຳ',
  tac_pham_truoc_tac: 'ຜົນງານ ແລະ ບົດປະພັນ',
  ten_goi_khac: 'ຊື່ອື່ນ',
  ten_le_hoi: 'ຊື່ບຸນປະເພນີ',
  ten_muc: 'ຊື່ລາຍການ',
  ten_su_kien: 'ຊື່ກິດຈະກຳ',
  ten_tien_ich: 'ຊື່ສິ່ງອຳນວຍຄວາມສະດວກ',
  ten_tu_hieu: 'ຊື່ສຸພາບ ແລະ ນາມສະກຸນທາງການ',
  ten_xa_phuong: 'ຊື່ຕາແສງ ແລະ ໝູ່ບ້ານ',
  than_phu_than_mau_dong_ho: 'ບິດາ ມານດາ ແລະ ຕະກູນ',
  thoi_ky_lich_su: 'ຍຸກປະຫວັດສາດ',
  thong_tin_can_dinh_chinh: 'ຂໍ້ມູນທີ່ຕ້ອງປັບແກ້',
  tieu_chuan_chat_luong: 'ມາດຕະຖານຄຸນນະພາບ',
  tinh_trang_ban_ghi_am: 'ສະພາບການບັນທຶກສຽງ',
  tinh_trang_hoat_dong: 'ສະຖານະການໃຊ້ງານ',
  tinh_trang_quet_3d: 'ສະຖານະການສະແກນ 3D',
  tom_tat_tieu_su: 'ສະຫຼຸບປະຫວັດຊີວິດ',
  trang_thiet_bi: 'ອຸປະກອນ',
  truyen_thuyet_giai_thoai: 'ຕຳນານ ແລະ ເລື່ອງເລົ່າ',
  tu_khoa_nhan_dang: 'ຄຳສຳຄັນສຳລັບການຈຳແນກ',
  tu_khoa_tim_kiem: 'ຄຳຄົ້ນຫາ',
  tu_tuong_triet_ly: 'ແນວຄິດ ແລະ ປັດຊະຍາ',
  tuc_tho_cung_nghi_le: 'ປະເພນີການບູຊາ ແລະ ພິທີກຳ',
  vai_tro: 'ບົດບາດ',
  van_ban_goc: 'ຂໍ້ຄວາມຕົ້ນສະບັບ',
  vi_tri_cu_the: 'ສະຖານທີ່ລະອຽດ',
  le_hoi_tuong_niem: 'ບຸນປະເພນີເພື່ອລະນຶກ',
  lam_dieu_dan_ca: 'ທຳນອງເພງພື້ນເມືອງ',
  kich_ban_ke_chuyen_ai: 'ບົດສະຄຣິບເລົ່າເລື່ອງດ້ວຍ AI',
  nguon_tham_chieu: 'ແຫຼ່ງອ້າງອີງ',
  nhan_vat_lich_su_lien_quan: 'ບຸກຄົນປະຫວັດສາດທີ່ກ່ຽວຂ້ອງ',
  raw_data: 'ຂໍ້ມູນຕົ້ນສະບັບ',
  amenity_lien_quan: 'ສິ່ງອຳນວຍຄວາມສະດວກທີ່ກ່ຽວຂ້ອງ',
  anh: 'ລິ້ງຮູບພາບ',
  audio: 'ລິ້ງສຽງ',
  bieu_tuong_ban_do: 'ສັນຍະລັກແຜນທີ່',
  cho_phep_chup_anh: 'ອະນຸຍາດໃຫ້ຖ່າຍຮູບ',
  cho_phep_so_hien_vat: 'ອະນຸຍາດໃຫ້ສຳຜັດວັດຖຸ',
  cho_phep_so_hoa: 'ອະນຸຍາດໃຫ້ແປງເປັນດິຈິຕອນ',
  dat_yeu_cau: 'ຜ່ານຂໍ້ກຳນົດ',
  den_ngay: 'ວັນທີສິ້ນສຸດ',
  dien_tich: 'ເນື້ອທີ່',
  do_cao: 'ຄວາມສູງ',
  file_audio: 'ໄຟລ໌ສຽງ',
  file_dinh_kem: 'ໄຟລ໌ແນບ',
  files: 'ລາຍການໄຟລ໌',
  has_audio_guide: 'ມີຄູ່ມືສຽງ',
  has_panorama_360: 'ມີພາໂນຣາມາ 360°',
  id_xa_phuong: 'ລະຫັດຕາແສງ ຫຼື ບ້ານ',
  is_chia_se: 'ສະຖານະການແບ່ງປັນ',
  kinh_do: 'ເສັ້ນແວງ',
  loai_noi_dung: 'ປະເພດເນື້ອໃນ',
  logo: 'ໂລໂກ້ ຫຼື ຮູບໜ້າປົກ',
  ma_hien_vat: 'ລະຫັດວັດຖຸຈັດສະແດງ',
  ma_muc: 'ລະຫັດຫົວຂໍ້',
  ma_nhan_vat: 'ລະຫັດບຸກຄົນ',
  ma_qr_nfc: 'ລະຫັດ QR/NFC',
  ma_thuc_the_nguon: 'ລະຫັດວັດຖຸຕົ້ນທາງ',
  mat_duong_lich: 'ວັນເສຍຊີວິດ (ປະຕິທິນສາກົນ)',
  mo_hinh_3d: 'ແບບຈຳລອງ 3D',
  nam_xuat_ban: 'ປີຈັດພິມ',
  ngay_cap_nhat: 'ວັນທີປັບປຸງ',
  ngay_cap_nhat_gan_nhat: 'ວັນທີປັບປຸງຫຼ້າສຸດ',
  ngay_khao_sat: 'ວັນທີສຳຫຼວດ',
  ngay_kiem_tra: 'ວັນທີກວດສອບ',
  ngay_tao: 'ວັນທີສ້າງ',
  ngay_thong_ke: 'ວັນທີສະຖິຕິ',
  ngon_ngu: 'ພາສາ',
  nguoi_cap_nhat: 'ຜູ້ປັບປຸງ',
  nguoi_khao_sat: 'ຜູ້ສຳຫຼວດ',
  nguoi_lien_he: 'ຜູ້ຕິດຕໍ່',
  nha_xuat_ban: 'ສຳນັກພິມ',
  obj_lien_quan: 'ວັດຖຸທີ່ກ່ຽວຂ້ອງ',
  phien_ban_du_lieu: 'ລຸ້ນຂໍ້ມູນ',
  quy_mo: 'ຂະໜາດ',
  ranh_gioi_geojson: 'ເຂດແດນພູມສາດ (GeoJSON)',
  sinh_duong_lich: 'ວັນເກີດ (ປະຕິທິນສາກົນ)',
  so_dien_thoai: 'ເບີໂທລະສັບຕິດຕໍ່',
  so_dien_thoai_ho_tro: 'ເບີໂທລະສັບຊ່ວຍເຫຼືອ',
  so_khach: 'ຈຳນວນນັກທ່ອງທ່ຽວ',
  so_khach_quoc_te: 'ຈຳນວນນັກທ່ອງທ່ຽວຕ່າງປະເທດ',
  so_kiem_ke: 'ເລກທະບຽນສຳຫຼວດ',
  so_quyet_dinh: 'ເລກທີຄຳສັ່ງ',
  so_tu: 'ຈຳນວນຄຳ',
  suc_chua: 'ຄວາມຈຸ',
  tac_gia: 'ຜູ້ຂຽນ',
  thu_tu: 'ລຳດັບ',
  thu_tu_hien_thi: 'ລຳດັບການສະແດງ',
  thu_tu_tham_quan: 'ລຳດັບການຢ້ຽມຊົມ',
  trang_thai: 'ສະຖານະ',
  tu_ngay: 'ວັນທີເລີ່ມຕົ້ນ',
  url_nguon: 'URL ແຫຼ່ງຂໍ້ມູນ',
  user_id: 'ລະຫັດຜູ້ໃຊ້',
  version_data: 'ລຸ້ນຂໍ້ມູນ',
  vi_do: 'ເສັ້ນຂະໜານ',
  video: 'ລິ້ງວິດີໂອ',
};
const localizedTableNames = {
  en: {
    chi_tiet_cong_trinh_hien_vat: 'Artifact details',
    chi_tiet_danh_nhan: 'Historical figure details',
    chi_tiet_tien_ich: 'Amenity details',
    danh_nhan: 'Historical figures',
    hien_vat: 'Artifacts',
    kiem_tra_noi_dung_thuc_the: 'Entity content review',
    nguon_tu_lieu: 'Reference sources',
    noi_dung_chi_tiet: 'Detailed content',
    thong_ke_khach: 'Visitor statistics',
    thuc_the_diem_den: 'Destinations',
    thuc_the_nhan_vat: 'Historical figure links',
    thuyet_minh: 'Interpretation content',
    tien_ich: 'Amenities',
    vhttdl_le_hoi: 'Festivals',
    vhttdl_su_kien_van_hoa: 'Cultural events',
  },
  lo: {
    chi_tiet_cong_trinh_hien_vat: 'ລາຍລະອຽດສິ່ງປຸກສ້າງ ແລະ ວັດຖຸ',
    chi_tiet_danh_nhan: 'ລາຍລະອຽດບຸກຄົນສຳຄັນ',
    chi_tiet_tien_ich: 'ລາຍລະອຽດສິ່ງອຳນວຍຄວາມສະດວກ',
    danh_nhan: 'ບຸກຄົນສຳຄັນ',
    hien_vat: 'ວັດຖຸຈັດສະແດງ',
    kiem_tra_noi_dung_thuc_the: 'ກວດສອບເນື້ອໃນວັດຖຸ',
    nguon_tu_lieu: 'ແຫຼ່ງເອກະສານ',
    noi_dung_chi_tiet: 'ເນື້ອໃນລະອຽດ',
    thong_ke_khach: 'ສະຖິຕິນັກທ່ອງທ່ຽວ',
    thuc_the_diem_den: 'ສະຖານທີ່ທ່ອງທ່ຽວ',
    thuc_the_nhan_vat: 'ຄວາມເຊື່ອມໂຍງບຸກຄົນສຳຄັນ',
    thuyet_minh: 'ເນື້ອໃນການບັນຍາຍ',
    tien_ich: 'ສິ່ງອຳນວຍຄວາມສະດວກ',
    vhttdl_le_hoi: 'ບຸນປະເພນີ',
    vhttdl_su_kien_van_hoa: 'ກິດຈະກຳວັດທະນະທຳ',
  },
};
const localizedTableGroups = {
  vi: {
    events: 'Lễ hội & sự kiện',
    places: 'Điểm đến & khu vực',
    figures: 'Danh nhân & thực thể',
    artifacts: 'Hiện vật',
    content: 'Nội dung & tư liệu',
    other: 'Dữ liệu khác',
  },
  en: {
    events: 'Festivals & events',
    places: 'Destinations & areas',
    figures: 'Historical figures & entities',
    artifacts: 'Artifacts',
    content: 'Content & references',
    other: 'Other data',
  },
  lo: {
    events: 'ບຸນປະເພນີ ແລະ ກິດຈະກຳ',
    places: 'ສະຖານທີ່ ແລະ ເຂດພື້ນທີ່',
    figures: 'ບຸກຄົນສຳຄັນ ແລະ ວັດຖຸ',
    artifacts: 'ວັດຖຸຈັດສະແດງ',
    content: 'ເນື້ອໃນ ແລະ ເອກະສານ',
    other: 'ຂໍ້ມູນອື່ນໆ',
  },
};

function currentDatabaseLocale() {
  return databaseState.language;
}

function databaseTableLabel(name) {
  const locale = currentDatabaseLocale();
  if (locale !== 'vi' && localizedTableNames[locale]?.[name]) {
    return localizedTableNames[locale][name];
  }
  if (tableNames[name]) return tableNames[name];
  if (locale === 'en') {
    return name.split('_').map((word) =>
      word.charAt(0).toLocaleUpperCase('en') + word.slice(1),
    ).join(' ');
  }
  if (locale === 'lo') return name.replace(/_/gu, ' ');
  return name
    .split('_')
    .map((word) => tableWords[word] || word)
    .join(' ')
    .replace(/^./u, (first) => first.toLocaleUpperCase('vi'));
}

function databaseTableGroup(name) {
  let group = 'other';
  if (/le_hoi|su_kien|event/i.test(name)) group = 'events';
  if (/thuc_the_diem_den|diem_den|di_tich|phan_khu|tien_ich|khu_vuc|region/i.test(name)) {
    group = 'places';
  } else if (/danh_nhan|nhan_vat|thuc_the/i.test(name)) {
    group = 'figures';
  } else if (/hien_vat|artifact/i.test(name)) {
    group = 'artifacts';
  } else if (/media|tu_lieu|noi_dung|thuyet_minh/i.test(name)) {
    group = 'content';
  }
  return localizedTableGroups[currentDatabaseLocale()][group];
}

function setDatabaseNotice(message, isError = false) {
  databaseNotice.textContent = message;
  databaseNotice.classList.toggle('error', isError);
}

async function databaseApi(path, options = {}) {
  const headers = { 'X-Admin-Request': '1', ...options.headers };
  if (options.body) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/admin/database-editor${path}`, {
    ...options,
    headers,
  });
  if (response.status === 401) {
    location.href = '/admin/login';
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const message = Array.isArray(result.message)
      ? result.message.join(', ')
      : result.message;
    throw new Error(message || 'Không thể cập nhật dữ liệu.');
  }
  return response.status === 204 ? null : response.json();
}

async function loadDatabaseColumnLabels(language) {
  const cachedLabels = databaseState.columnLabelCatalogs[language];
  if (cachedLabels) return cachedLabels;
  const pendingRequest = databaseColumnLabelRequests.get(language);
  if (pendingRequest) return pendingRequest;

  const url = new URL(
    '/api/site-ui-translations/database-columns',
    window.location.origin,
  );
  url.searchParams.set('lang', language);
  const request = fetch(url, {
    cache: 'no-store',
    credentials: 'same-origin',
  }).then(async (response) => {
    if (!response.ok) {
      throw new Error(
        `Could not load ${language} database column labels (HTTP ${response.status}).`,
      );
    }
    const result = await response.json();
    if (
      result?.language !== language ||
      typeof result.labels !== 'object' ||
      result.labels === null ||
      Array.isArray(result.labels)
    ) {
      throw new Error('Database column labels have an invalid format.');
    }
    const labels = Object.create(null);
    for (const [columnName, label] of Object.entries(result.labels)) {
      if (typeof label !== 'string' || !label.trim()) {
        throw new Error('Database column labels have an invalid format.');
      }
      labels[columnName] = label;
    }
    if (!Object.keys(labels).length) {
      throw new Error(`No ${language} database column labels were returned.`);
    }
    databaseState.columnLabelCatalogs[language] = labels;
    return labels;
  });
  databaseColumnLabelRequests.set(language, request);
  try {
    return await request;
  } finally {
    databaseColumnLabelRequests.delete(language);
  }
}

async function loadDatabaseUiTranslations(language) {
  const cachedTranslations = databaseState.uiTranslationCatalogs[language];
  if (cachedTranslations) return cachedTranslations;
  const pendingRequest = databaseUiTranslationRequests.get(language);
  if (pendingRequest) return pendingRequest;

  const url = new URL('/api/site-ui-translations', window.location.origin);
  url.searchParams.set('lang', language);
  const request = fetch(url, {
    cache: 'no-store',
    credentials: 'same-origin',
  }).then(async (response) => {
    if (!response.ok) {
      throw new Error(
        `Could not load ${language} UI translations (HTTP ${response.status}).`,
      );
    }
    const result = await response.json();
    if (
      result?.language !== language ||
      !Array.isArray(result.translations)
    ) {
      throw new Error('UI translations have an invalid format.');
    }
    const translations = Object.create(null);
    for (const { key, value } of result.translations) {
      if (typeof key === 'string' && key.startsWith('key:')) {
        if (typeof value !== 'string' || !value.trim()) {
          throw new Error('UI translations have an invalid format.');
        }
        translations[key.slice(4)] = value;
      }
    }
    if (!Object.keys(translations).length) {
      throw new Error(`No ${language} UI translations were returned.`);
    }
    databaseState.uiTranslationCatalogs[language] = translations;
    return translations;
  });
  databaseUiTranslationRequests.set(language, request);
  try {
    return await request;
  } finally {
    databaseUiTranslationRequests.delete(language);
  }
}

function databaseUiText(key, language = currentDatabaseLocale()) {
  return (
    databaseState.uiTranslationCatalogs[language]?.[key] ||
    databaseUiTextFallbacks[key]?.[language] ||
    databaseUiTextFallbacks[key]?.vi ||
    key
  );
}

function renderDatabaseTables() {
  const locale = currentDatabaseLocale();
  const filter = databaseFilter.value.trim().toLocaleLowerCase(locale);
  const filtered = databaseState.tables.filter((table) =>
    `${databaseTableLabel(String(table))} ${String(table)}`
      .toLocaleLowerCase(locale)
      .includes(filter),
  );
  const groups = new Map();
  for (const table of filtered) {
    const group = databaseTableGroup(table);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(table);
  }

  databaseList.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'database-empty';
    empty.textContent = databaseState.tables.length
      ? locale === 'en'
        ? 'No matching tables found.'
        : locale === 'lo'
          ? 'ບໍ່ພົບຕາຕະລາງທີ່ກົງກັນ.'
          : 'Không tìm thấy bảng phù hợp.'
      : locale === 'en'
        ? 'No tables are available to manage.'
        : locale === 'lo'
          ? 'ບໍ່ມີຕາຕະລາງທີ່ສາມາດຈັດການໄດ້.'
          : 'Không có bảng nào được phép quản lý.';
    databaseList.append(empty);
    return;
  }

  for (const [group, tables] of groups) {
    const section = document.createElement('section');
    section.className = 'database-table-group';
    const heading = document.createElement('h3');
    heading.textContent = group;
    heading.dataset.siteI18n = `admin.database.group.${group}`;
    section.append(heading);
    for (const table of tables) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'database-table-button';
      button.dataset.databaseTable = table;
      button.textContent = databaseTableLabel(table);
      button.dataset.siteI18n = `admin.database.table.${table}`;
      button.title = table;
      button.classList.toggle('active', databaseState.table === table);
      section.append(button);
    }
    databaseList.append(section);
  }
}

function databaseColumnLabel(column, locale = currentDatabaseLocale()) {
  const databaseLabel = databaseState.columnLabelCatalogs[locale]?.[column];
  if (databaseLabel) return databaseLabel;
  const normalized = column.replace(/([a-z0-9])([A-Z])/gu, '$1_$2').toLocaleLowerCase(locale);
  const languageSuffix = /(?:_tieng_(?:anh|lao|viet)|_(?:en|english|lo|lao|vi|vn|vietnamese))$/u.exec(normalized)?.[0] || '';
  const base = languageSuffix
    ? normalized.slice(0, -languageSuffix.length)
    : normalized;
  const localeLabels = {
    vi: columnNames,
    en: englishColumnNames,
    lo: laoColumnNames,
  };
  const labels = localeLabels[locale] || columnNames;
  const exactLabel = labels[normalized];
  let value = exactLabel || labels[base];
  if (!value && locale === 'en') {
    value = base.split('_').map((word) =>
      word.charAt(0).toLocaleUpperCase('en') + word.slice(1),
    ).join(' ');
  }
  if (!value && locale === 'lo') {
    value = `ຂໍ້ມູນ ${base.replace(/_/gu, ' ')}`;
  }
  if (!value) {
    value = base.split('_').map((word) => tableWords[word] || word).join(' ');
  }
  const suffixLanguage = /(?:_tieng_anh|_en|_english)$/u.test(languageSuffix)
    ? 'en'
    : /(?:_tieng_lao|_lo|_lao)$/u.test(languageSuffix)
      ? 'lo'
      : /(?:_tieng_viet|_vi|_vn|_vietnamese)$/u.test(languageSuffix)
        ? 'vi'
        : '';
  const languageLabel = !exactLabel && suffixLanguage === locale
    ? locale === 'en'
      ? ' (English)'
      : locale === 'lo'
        ? ' (ພາສາລາວ)'
        : ' (tiếng Việt)'
    : '';
  return `${value.charAt(0).toLocaleUpperCase(locale)}${value.slice(1)}${languageLabel}`
    .replace(/\bqr\b/giu, 'QR')
    .replace(/\bnfc\b/giu, 'NFC')
    .replace(/\b3d\b/giu, '3D');
}

function databaseCellText(value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function databaseCell(value) {
  const cell = document.createElement('td');
  const text = databaseCellText(value);
  cell.textContent = text;
  cell.title = text;
  return cell;
}

function databaseRowKey(row) {
  if (!databaseState.page || !databaseState.page.primaryKey.length) return null;
  return Object.fromEntries(
    databaseState.page.primaryKey.map((column) => [column, row[column]]),
  );
}

function renderDatabaseRows() {
  const page = databaseState.page;
  databaseColumns.replaceChildren();
  databaseRows.replaceChildren();
  if (!page) return;

  const header = document.createElement('tr');
  for (const column of page.columns) {
    const th = document.createElement('th');
    th.textContent = databaseColumnLabel(column.columnName);
    th.dataset.siteI18n = `admin.database.column.${column.columnName}`;
    th.title = column.columnName;
    header.append(th);
  }
  if (page.primaryKey.length) {
    const actions = document.createElement('th');
    actions.className = 'database-row-actions-header';
    actions.textContent =
      databaseState.language === 'en'
        ? 'Actions'
        : databaseState.language === 'lo'
          ? 'ການດຳເນີນການ'
          : 'Thao tác';
    actions.dataset.siteI18n = 'admin.database.actions';
    header.append(actions);
  }
  databaseColumns.append(header);

  if (!page.rows.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = Math.max(page.columns.length + (page.primaryKey.length ? 1 : 0), 1);
    cell.className = 'database-empty-cell';
    cell.textContent =
      databaseState.language === 'en'
        ? 'No matching records in this table.'
        : databaseState.language === 'lo'
          ? 'ບໍ່ມີລາຍການທີ່ກົງກັນໃນຕາຕະລາງນີ້.'
          : 'Bảng chưa có bản ghi phù hợp.';
    cell.dataset.siteI18n = 'admin.database.empty-table';
    row.append(cell);
    databaseRows.append(row);
    return;
  }

  page.rows.forEach((rowData, rowIndex) => {
    const row = document.createElement('tr');
    for (const column of page.columns) {
      row.append(databaseCell(rowData[column.columnName]));
    }
    if (page.primaryKey.length) {
      const actionCell = document.createElement('td');
      actionCell.className = 'database-row-actions-cell';
      const actions = document.createElement('div');
      actions.className = 'database-row-actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'database-row-edit';
      edit.dataset.databaseAction = 'edit';
      edit.dataset.rowIndex = String(rowIndex);
      edit.textContent =
        databaseState.language === 'en'
          ? 'Update'
          : databaseState.language === 'lo'
            ? 'ອັບເດດ'
            : 'Cập nhật';
      edit.dataset.siteI18n = 'admin.database.update-row';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'database-row-delete';
      remove.dataset.databaseAction = 'delete';
      remove.dataset.rowIndex = String(rowIndex);
      remove.textContent =
        databaseState.language === 'en'
          ? 'Delete'
          : databaseState.language === 'lo'
            ? 'ລຶບ'
            : 'Xóa';
      remove.dataset.siteI18n = 'admin.database.delete';
      actions.append(edit, remove);
      actionCell.append(actions);
      row.append(actionCell);
    }
    databaseRows.append(row);
  });
}

function updateDatabaseControls() {
  const page = databaseState.page;
  const isTranslation = databaseState.language !== 'vi';
  databaseAddButton.disabled =
    !databaseState.table || databaseState.saving || isTranslation;
  databaseAddButton.title = isTranslation
    ? databaseState.language === 'en'
      ? 'Create records in the Vietnamese tab first.'
      : 'ເພີ່ມລາຍການໃໝ່ໃນແຖບພາສາຫວຽດນາມກ່ອນ.'
    : '';
  document.querySelector('#database-locale-hint').textContent =
    databaseState.language === 'en'
      ? 'English: displays English and shared fields. Create new records in the Vietnamese tab first.'
      : databaseState.language === 'lo'
        ? 'ພາສາລາວ: ສະແດງຟິວພາສາລາວ ແລະຟິວທົ່ວໄປ. ສ້າງລາຍການໃໝ່ໃນແຖບພາສາຫວຽດນາມກ່ອນ.'
        : 'Tiếng Việt: hiển thị các trường tiếng Việt và trường dùng chung.';
  databaseAddButton.textContent =
    databaseState.language === 'en'
        ? 'Add record'
        : databaseState.language === 'lo'
          ? 'ເພີ່ມລາຍການ'
          : 'Thêm bản ghi';
  databaseFilter.placeholder =
    databaseState.language === 'en'
        ? 'Table name...'
        : databaseState.language === 'lo'
          ? 'ຊື່ຕາຕະລາງ...'
          : 'Tên bảng...';
  databaseSearchInput.placeholder =
    databaseState.language === 'en'
        ? 'Search this table...'
        : databaseState.language === 'lo'
          ? 'ຄົ້ນຫາໃນຕາຕະລາງ...'
          : 'Tìm trong bảng...';
  databaseSearchButton.textContent =
    databaseState.language === 'en'
        ? 'Search'
        : databaseState.language === 'lo'
          ? 'ຄົ້ນຫາ'
          : 'Tìm';
  document.querySelector('#database-previous').textContent =
    databaseState.language === 'en'
        ? 'Previous'
        : databaseState.language === 'lo'
          ? 'ກ່ອນໜ້າ'
          : 'Trước';
  document.querySelector('#database-next').textContent =
    databaseState.language === 'en'
        ? 'Next'
        : databaseState.language === 'lo'
          ? 'ຖັດໄປ'
          : 'Sau';
  databaseSearchInput.disabled = !databaseState.table;
  databaseSearchButton.disabled = !databaseState.table;
  document.querySelector('#database-previous').disabled =
    !page || databaseState.pageNumber <= 1;
  document.querySelector('#database-next').disabled =
    !page || databaseState.pageNumber * databasePageSize >= page.total;
  document.querySelector('#database-page-label').textContent = page
    ? databaseState.language === 'en'
      ? `Page ${databaseState.pageNumber} · ${page.total.toLocaleString('en')} records`
      : databaseState.language === 'lo'
        ? `ໜ້າ ${databaseState.pageNumber} · ${page.total.toLocaleString('lo')} ລາຍການ`
        : `Trang ${databaseState.pageNumber} · ${page.total.toLocaleString('vi-VN')} bản ghi`
    : '—';
  const selectedTitle = document.createElement('span');
  selectedTitle.textContent = databaseState.table
    ? databaseTableLabel(databaseState.table)
    : databaseState.language === 'en'
      ? 'Select a table'
      : databaseState.language === 'lo'
        ? 'ເລືອກຕາຕະລາງ'
        : 'Chọn một bảng';
  selectedTitle.dataset.siteI18n = databaseState.table
    ? `admin.database.table.${databaseState.table}`
    : 'admin.database.select-table';
  document
    .querySelector('#database-selected-title')
    .replaceChildren(selectedTitle);
  document.querySelector('#database-table-count').textContent = page
    ? databaseState.language === 'en'
      ? `${page.total.toLocaleString('en')} records · ${page.columns.length} columns${page.primaryKey.length ? '' : ' · cannot edit or delete without a primary key'}`
      : databaseState.language === 'lo'
        ? `${page.total.toLocaleString('lo')} ລາຍການ · ${page.columns.length} ຖັນ${page.primaryKey.length ? '' : ' · ບໍ່ສາມາດແກ້ໄຂ ຫຼື ລຶບໄດ້ ເພາະບໍ່ມີຄີຫຼັກ'}`
        : `${page.total.toLocaleString('vi-VN')} bản ghi · ${page.columns.length} cột${page.primaryKey.length ? '' : ' · không thể sửa/xóa vì bảng chưa có khóa chính'}`
    : databaseState.language === 'en'
      ? `${databaseState.tables.length.toLocaleString('en')} tables`
      : databaseState.language === 'lo'
        ? `${databaseState.tables.length.toLocaleString('lo')} ຕາຕະລາງ`
        : `${databaseState.tables.length.toLocaleString('vi-VN')} bảng`;
}

async function loadDatabaseTable(table, pageNumber = 1, search = databaseState.search) {
  databaseState.table = table;
  databaseState.pageNumber = pageNumber;
  databaseState.search = search;
  databaseSearchInput.value = search;
  databaseState.page = null;
  renderDatabaseTables();
  renderDatabaseRows();
  updateDatabaseControls();
  setDatabaseNotice(
    databaseState.language === 'en'
      ? 'Loading records...'
      : databaseState.language === 'lo'
        ? 'ກຳລັງໂຫຼດຂໍ້ມູນ...'
        : 'Đang tải dữ liệu...',
  );

  try {
    const query = new URLSearchParams({ page: String(pageNumber), q: search });
    query.set('language', databaseState.language);
    databaseState.page = await databaseApi(
      `/tables/${encodeURIComponent(table)}?${query.toString()}`,
    );
    setDatabaseNotice('');
  } catch (error) {
    setDatabaseNotice(error.message, true);
  }
  renderDatabaseRows();
  updateDatabaseControls();
}

async function loadDatabaseTables() {
  try {
    const result = await databaseApi('/tables');
    databaseState.tables = result.tables;
    renderDatabaseTables();
    if (databaseState.tables.length) {
      const initialTable = databaseState.tables.includes('thuc_the_diem_den')
        ? 'thuc_the_diem_den'
        : databaseState.tables[0];
      await loadDatabaseTable(initialTable);
    } else {
      updateDatabaseControls();
      setDatabaseNotice('Không có bảng nào được phép quản lý.');
    }
  } catch (error) {
    updateDatabaseControls();
    setDatabaseNotice(error.message, true);
  }
}

function isOptionalWithDefault(column) {
  return column.isNullable === 'YES' ||
    Boolean(column.columnDefault) ||
    column.isIdentity === 'YES' ||
    column.isGenerated !== 'NEVER';
}

function createDatabaseField(
  column,
  value,
  isEdit,
  language = currentDatabaseLocale(),
) {
  const wrapper = document.createElement('label');
  wrapper.className = 'database-field';
  const label = document.createElement('span');
  label.className = 'database-field-label';
  label.textContent = databaseColumnLabel(column.columnName, language);
  wrapper.append(label);
  const required = !isOptionalWithDefault(column);
  let input;

  if (column.dataType === 'boolean') {
    input = document.createElement('select');
    if (column.isNullable === 'YES') {
      const emptyOption = document.createElement('option');
      emptyOption.value = '';
      emptyOption.textContent = databaseUiText(
        'admin.database.boolean.unset',
        language,
      );
      input.append(emptyOption);
    }
    for (const [optionValue, translationKey] of [
      ['true', 'admin.database.boolean.yes'],
      ['false', 'admin.database.boolean.no'],
    ]) {
      const option = document.createElement('option');
      option.value = optionValue;
      option.textContent = databaseUiText(translationKey, language);
      input.append(option);
    }
    input.value = value === null || value === undefined ? '' : String(value);
  } else if (['json', 'jsonb', 'ARRAY'].includes(column.dataType)) {
    input = document.createElement('textarea');
    input.value = value === null || value === undefined
      ? ''
      : JSON.stringify(value, null, 2);
    input.placeholder = databaseUiText(
      column.dataType === 'ARRAY'
        ? 'admin.database.array-placeholder'
        : 'admin.database.json-placeholder',
      language,
    );
  } else if (column.dataType === 'text') {
    input = document.createElement('textarea');
    input.value = value === null || value === undefined ? '' : String(value);
  } else {
    input = document.createElement('input');
    input.type = ['smallint', 'integer', 'bigint', 'numeric', 'real', 'double precision'].includes(column.dataType)
      ? 'number'
      : 'text';
    if (input.type === 'number') input.step = 'any';
    input.value = value === null || value === undefined ? '' : String(value);
  }

  input.name = column.columnName;
  input.disabled = isEdit && column.isPrimaryKey;
  input.required = required && !(isEdit && column.isPrimaryKey);
  if (
    databaseState.editingColumnsByLanguage &&
    !column.isPrimaryKey &&
    databaseRecordLanguages.filter((language) =>
      databaseState.editingColumnsByLanguage[language].some(
        (localizedColumn) => localizedColumn.columnName === column.columnName,
      ),
    ).length > 1
  ) {
    input.dataset.databaseSharedField = column.columnName;
  }
  if (column.columnDefault && !isEdit) {
    const hint = document.createElement('small');
    hint.textContent = databaseUiText(
      'admin.database.default-value-hint',
      language,
    );
    wrapper.append(input, hint);
  } else {
    wrapper.append(input);
  }
  return wrapper;
}

function createDatabaseLanguagePanel(language, columns, record, hidden = false) {
  const panel = document.createElement('section');
  panel.className = 'database-record-language-panel';
  panel.dataset.databaseRecordLanguage = language;
  if (language !== 'vi') {
    panel.dataset.databaseSecondaryLanguagePanel = language;
  }
  panel.hidden = hidden;
  const heading = document.createElement('h4');
  heading.className = 'database-record-language-heading';
  heading.textContent = databaseUiText(
    `admin.database.language.${language}`,
    language,
  );
  panel.append(heading);
  if (!columns.length) {
    const empty = document.createElement('p');
    empty.className = 'database-record-empty-language';
    empty.textContent = databaseUiText(
      'admin.database.no-language-fields',
      language,
    );
    panel.append(empty);
  }
  for (const column of columns) {
    panel.append(
      createDatabaseField(
        column,
        record?.[column.columnName],
        true,
        language,
      ),
    );
  }
  return panel;
}

function setDatabaseRecordLanguage(language) {
  if (language !== 'en' && language !== 'lo') return;
  databaseState.editingLanguage = language;
  databaseFields
    .querySelectorAll('[data-database-secondary-language-panel]')
    .forEach((panel) => {
      panel.hidden = panel.dataset.databaseSecondaryLanguagePanel !== language;
    });
  databaseFields
    .querySelectorAll('[data-database-secondary-language]')
    .forEach((tab) => {
      const selected = tab.dataset.databaseSecondaryLanguage === language;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
}

async function openDatabaseRecord(rowData = null) {
  const page = databaseState.page;
  if (!page) return;

  let record = rowData;
  let columns = page.columns;
  let columnsByLanguage = null;
  let columnLabelsError = null;
  if (rowData) {
    try {
      const key = databaseRowKey(rowData);
      if (!key) throw new Error('Bản ghi này không có khóa chính.');
      const query = new URLSearchParams({ key: JSON.stringify(key) });
      const result = await databaseApi(
        `/tables/${encodeURIComponent(databaseState.table)}/record?${query.toString()}`,
      );
      record = result.row;
      columns = result.columns;
      columnsByLanguage = result.columnsByLanguage;
      try {
        await Promise.all(
          databaseRecordLanguages.flatMap((language) => [
            loadDatabaseColumnLabels(language),
            loadDatabaseUiTranslations(language),
          ]),
        );
      } catch (error) {
        columnLabelsError = error;
      }
    } catch (error) {
      setDatabaseNotice(error.message, true);
      return;
    }
  }

  databaseState.editingRow = record;
  databaseState.editingColumns = columns;
  databaseState.editingColumnsByLanguage = columnsByLanguage;
  databaseState.editingLanguage = 'en';
  databaseDialog.classList.toggle('is-localized-edit', Boolean(rowData));
  HTMLFormElement.prototype.reset.call(databaseForm);
  databaseFields.replaceChildren();
  databaseFormError.textContent = columnLabelsError
    ? `${databaseUiText('admin.database.column-labels-load-error', databaseState.language)} ${
        columnLabelsError instanceof Error
          ? columnLabelsError.message
          : typeof columnLabelsError === 'string'
            ? columnLabelsError
            : databaseUiText('admin.database.unknown-error', databaseState.language)
      }`
    : '';
  const recordTitle = document.querySelector('#database-record-title');
  recordTitle.textContent = rowData
    ? databaseState.language === 'en'
      ? 'Update data'
      : databaseState.language === 'lo'
        ? 'ອັບເດດຂໍ້ມູນ'
        : 'Cập nhật dữ liệu'
    : 'Thêm bản ghi';
  recordTitle.dataset.siteI18n = rowData
    ? 'admin.database.update-record-title'
    : 'admin.database.add-record';
  databaseSaveButton.textContent = rowData
    ? databaseState.language === 'en'
      ? 'Save updates'
      : databaseState.language === 'lo'
        ? 'ບັນທຶກການອັບເດດ'
        : 'Lưu cập nhật'
    : 'Thêm bản ghi';
  databaseSaveButton.dataset.siteI18n = rowData
    ? 'admin.database.save-updates'
    : 'admin.database.add-record';

  if (rowData && columnsByLanguage) {
    const vietnamesePanel = createDatabaseLanguagePanel(
      'vi',
      columnsByLanguage.vi,
      record,
    );
    const secondaryColumn = document.createElement('div');
    secondaryColumn.className = 'database-record-secondary-column';
    const languageTabs = document.createElement('nav');
    languageTabs.className = 'database-locale-tabs database-record-locale-tabs';
    languageTabs.setAttribute('role', 'tablist');
    languageTabs.setAttribute(
      'aria-label',
      databaseUiText(
        'admin.database.record-language-tabs-label',
        databaseState.language,
      ),
    );
    for (const language of ['en', 'lo']) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.classList.toggle('active', language === 'en');
      tab.dataset.databaseSecondaryLanguage = language;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(language === 'en'));
      tab.textContent = databaseUiText(
        `admin.database.language.${language}`,
        language,
      );
      languageTabs.append(tab);
    }
    secondaryColumn.append(
      languageTabs,
      createDatabaseLanguagePanel('en', columnsByLanguage.en, record),
      createDatabaseLanguagePanel('lo', columnsByLanguage.lo, record, true),
    );
    databaseFields.append(vietnamesePanel, secondaryColumn);
    setDatabaseRecordLanguage('en');
  } else {
    for (const column of columns) {
      databaseFields.append(
        createDatabaseField(column, record?.[column.columnName], Boolean(record)),
      );
    }
  }
  databaseDialog.showModal();
}

function databaseFormValues() {
  const values = {};
  for (const column of databaseState.editingColumns) {
    if (databaseState.editingRow && column.isPrimaryKey) continue;
    const field = Array.from(databaseForm.elements).find(
      (element) => element.name === column.columnName,
    );
    if (!field) continue;
    const raw = field.value;
    if (!raw && !databaseState.editingRow &&
        (column.columnDefault || column.isIdentity === 'YES' || column.isGenerated !== 'NEVER')) {
      continue;
    }
    if (raw === '') {
      values[column.columnName] = column.isNullable === 'YES' ? null : '';
      continue;
    }
    if (['json', 'jsonb', 'ARRAY'].includes(column.dataType)) {
      try {
        values[column.columnName] = JSON.parse(raw);
      } catch {
        throw new Error(`Giá trị của "${databaseColumnLabel(column.columnName)}" phải là JSON hợp lệ.`);
      }
    } else if (column.dataType === 'boolean') {
      values[column.columnName] = raw === 'true';
    } else if (['smallint', 'integer'].includes(column.dataType)) {
      const number = Number(raw);
      if (!Number.isSafeInteger(number)) {
        throw new Error(`Giá trị của "${databaseColumnLabel(column.columnName)}" phải là số nguyên hợp lệ.`);
      }
      values[column.columnName] = number;
    } else if (['bigint', 'numeric', 'real', 'double precision'].includes(column.dataType)) {
      if (!Number.isFinite(Number(raw))) {
        throw new Error(`Giá trị của "${databaseColumnLabel(column.columnName)}" phải là số.`);
      }
      values[column.columnName] = raw;
    } else {
      values[column.columnName] = raw;
    }
  }
  return values;
}

async function saveDatabaseRecord(event) {
  event.preventDefault();
  if (databaseState.saving) return;
  databaseFormError.textContent = '';
  let values;
  try {
    values = databaseFormValues();
  } catch (error) {
    databaseFormError.textContent = error.message;
    return;
  }

  databaseState.saving = true;
  databaseSaveButton.disabled = true;
  try {
    const isEdit = Boolean(databaseState.editingRow);
    const path = `/tables/${encodeURIComponent(databaseState.table)}`;
    await databaseApi(path, {
      method: isEdit ? 'PATCH' : 'POST',
      body: JSON.stringify(isEdit
        ? { key: databaseRowKey(databaseState.editingRow), values }
        : { values }),
    });
    databaseDialog.close();
    await loadDatabaseTable(databaseState.table, databaseState.pageNumber);
    setDatabaseNotice(isEdit ? 'Đã cập nhật bản ghi.' : 'Đã thêm bản ghi.');
  } catch (error) {
    databaseFormError.textContent = error.message;
  } finally {
    databaseState.saving = false;
    databaseSaveButton.disabled = false;
    updateDatabaseControls();
  }
}

async function handleDatabaseRowAction(event) {
  const button = event.target.closest('[data-database-action]');
  if (!button || !databaseState.page) return;
  const row = databaseState.page.rows[Number(button.dataset.rowIndex)];
  if (!row) return;
  if (button.dataset.databaseAction === 'edit') {
    void openDatabaseRecord(row);
    return;
  }
  if (!confirm('Bạn có chắc muốn xóa bản ghi này? Thao tác này không thể hoàn tác.')) return;
  try {
    await databaseApi(`/tables/${encodeURIComponent(databaseState.table)}`, {
      method: 'DELETE',
      body: JSON.stringify({ key: databaseRowKey(row) }),
    });
    const pageNumber = databaseState.pageNumber > 1 &&
      databaseState.page.rows.length === 1
      ? databaseState.pageNumber - 1
      : databaseState.pageNumber;
    await loadDatabaseTable(databaseState.table, pageNumber);
    setDatabaseNotice('Đã xóa bản ghi.');
  } catch (error) {
    setDatabaseNotice(error.message, true);
  }
}

databaseFilter.addEventListener('input', renderDatabaseTables);
document.querySelectorAll('[data-database-locale]').forEach((button) => {
  button.addEventListener('click', () => {
    databaseState.language = button.dataset.databaseLocale;
    document.querySelectorAll('[data-database-locale]').forEach((tab) => {
      const selected = tab === button;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    if (databaseState.table) {
      void loadDatabaseTable(databaseState.table, 1, databaseState.search);
    }
  });
});
databaseList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-database-table]');
  if (button) void loadDatabaseTable(button.dataset.databaseTable, 1, '');
});
databaseSearchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void loadDatabaseTable(databaseState.table, 1, databaseSearchInput.value.trim());
});
databaseRows.addEventListener('click', handleDatabaseRowAction);
databaseAddButton.addEventListener('click', () => {
  void openDatabaseRecord();
});
function syncDatabaseSharedFields(event) {
  const source = event.target;
  const columnName = source?.dataset?.databaseSharedField;
  if (!columnName) return;
  for (const field of databaseForm.elements) {
    if (field !== source && field.name === columnName) {
      field.value = source.value;
    }
  }
}
databaseForm.addEventListener('input', syncDatabaseSharedFields);
databaseForm.addEventListener('change', syncDatabaseSharedFields);
databaseFields.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-database-secondary-language]');
  if (tab) setDatabaseRecordLanguage(tab.dataset.databaseSecondaryLanguage);
});
databaseForm.addEventListener('submit', saveDatabaseRecord);
document.querySelectorAll('[data-database-dialog-close]').forEach((button) => {
  button.addEventListener('click', () => databaseDialog.close());
});
document.querySelector('#database-previous').addEventListener('click', () => {
  if (databaseState.pageNumber > 1) {
    void loadDatabaseTable(databaseState.table, databaseState.pageNumber - 1);
  }
});
document.querySelector('#database-next').addEventListener('click', () => {
  if (databaseState.page && databaseState.pageNumber * databasePageSize < databaseState.page.total) {
    void loadDatabaseTable(databaseState.table, databaseState.pageNumber + 1);
  }
});

void loadDatabaseTables();
