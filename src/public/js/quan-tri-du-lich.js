const tourismState = {
  category: 'destinations',
  page: null,
  pageNumber: 1,
  search: '',
  parentId: null,
  parent: null,
  loading: false,
  requestId: 0,
  selectedIds: new Set(),
};

const tourismPageSize = 50;
const tourismColumns = {
  destinations: [
    { key: 'id', label: 'Mã' },
    { key: 'ten_tieng_viet', label: 'Tên điểm đến' },
    { key: 'loai_thuc_the', label: 'Loại hình' },
    { key: 'cap_xep_hang', label: 'Xếp hạng' },
    { key: 'dia_chi_hien_hanh', label: 'Địa chỉ' },
    { key: 'trang_thai', label: 'Trạng thái' },
  ],
  festivals: [
    { key: 'id', label: 'Mã' },
    { key: 'ten_le_hoi', label: 'Tên lễ hội' },
    { key: 'ten_xa_phuong', label: 'Xã, phường' },
    { key: 'dia_diem', label: 'Địa điểm' },
    { key: 'tu_ngay', label: 'Từ ngày' },
    { key: 'den_ngay', label: 'Đến ngày' },
    { key: 'trang_thai', label: 'Trạng thái' },
  ],
  'best-times': [
    { key: 'id', label: 'Mã' },
    { key: 'ten_tieng_viet', label: 'Tên điểm đến' },
    {
      key: 'thoi_diem_tham_quan_dep_nhat',
      label: 'Thời điểm tham quan đẹp nhất',
    },
    { key: 'trang_thai', label: 'Trạng thái' },
  ],
};

const tourismRows = document.querySelector('#tourism-rows');
const tourismColumnsElement = document.querySelector('#tourism-columns');
const tourismSearch = document.querySelector('#tourism-search');
const tourismNotice = document.querySelector('#tourism-notice');
const tourismExcelAddButton = document.querySelector('#tourism-excel-add');
const tourismExcelUpdateButton = document.querySelector(
  '#tourism-excel-update',
);
const tourismExportSelectedButton = document.querySelector(
  '#tourism-export-selected',
);
const tourismDialog = document.querySelector('#festival-detail-dialog');
const bestTimeDialog = document.querySelector('#best-time-dialog');
const bestTimeForm = document.querySelector('#best-time-form');
const bestTimeValue = document.querySelector('#best-time-value');
const bestTimeDescription = document.querySelector('#best-time-description');
const bestTimePhotoSpots = document.querySelector('#best-time-photo-spots');
const bestTimeSeasonalActivities = document.querySelector(
  '#best-time-seasonal-activities',
);
const bestTimeWeatherNotes = document.querySelector('#best-time-weather-notes');
const bestTimePlaceName = document.querySelector('#best-time-place-name');
const bestTimeFormError = document.querySelector('#best-time-form-error');
const bestTimeSaveButton = document.querySelector('#best-time-save-button');
const addDestinationButton = document.querySelector('#tourism-add-destination');
const addFestivalButton = document.querySelector('#tourism-add-festival');
let editingBestTime = null;
const destinationSurveyDialog = document.querySelector(
  '#destination-survey-dialog',
);
const destinationSurveyForm = document.querySelector(
  '#destination-survey-form',
);
const destinationSurveyFields = document.querySelector(
  '#destination-survey-fields',
);
const destinationSurveyLoading = document.querySelector(
  '#destination-survey-loading',
);
const destinationSurveyError = document.querySelector(
  '#destination-survey-error',
);

function localizedTourismText(vietnamese, english, lao) {
  if (window.siteLanguage === 'en') return english;
  if (window.siteLanguage === 'lo') return lao;
  return vietnamese;
}

function currentAdminUrl(path) {
  const url = new URL(path, window.location.origin);
  url.searchParams.set('lang', window.siteLanguage || 'vi');
  return url.href;
}

function redirectToAdminLogin() {
  location.href = currentAdminUrl('/admin/login');
}

const reviewStatus = document.querySelector('#review-status');
const reviewNotice = document.querySelector('#review-notice');
const reviewRequests = document.querySelector('#review-requests');
const reviewPendingBadge = document.querySelector('#admin-area-review-count');
let isRefreshingReviewBadge = false;
const reviewManagerId = new URL(window.location.href).searchParams.get(
  'managerId',
);

function renderAreaManagerProposals(proposals) {
  reviewRequests.replaceChildren();
  if (!proposals.length) {
    const empty = document.createElement('p');
    empty.className = 'manager-review-empty';
    empty.textContent = 'Không có đề xuất ở trạng thái này.';
    reviewRequests.append(empty);
    return;
  }
  const showApprovalDetails = reviewStatus.value === 'approved';
  const wrapper = document.createElement('div');
  wrapper.className = 'manager-review-table-scroll';
  const table = document.createElement('table');
  table.className = 'manager-review-table';
  const headers = [
    'Tên điểm được yêu cầu',
    'Tên người yêu cầu',
    'Gmail người yêu cầu',
    'Thời gian yêu cầu',
    'Trạng thái',
  ];
  if (showApprovalDetails) {
    headers.push('Người duyệt', 'Thời gian duyệt');
  }
  headers.push('Thao tác');
  const head = document.createElement('thead');
  const headerRow = document.createElement('tr');
  headers.forEach((label) => {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    headerRow.append(cell);
  });
  head.append(headerRow);
  const body = document.createElement('tbody');

  const formatDate = (value) =>
    value ? new Date(value).toLocaleString('vi-VN') : '—';
  const appendCell = (row, value) => {
    const cell = document.createElement('td');
    cell.textContent = value ?? '—';
    row.append(cell);
    return cell;
  };

  proposals.forEach((proposal) => {
    const row = document.createElement('tr');
    const placeName = proposal.placeName || `Địa điểm #${proposal.placeId}`;
    const detailUrl = currentAdminUrl(
      `/admin/area-manager-content-proposals/${encodeURIComponent(proposal.id)}`,
    );
    row.dataset.proposalUrl = detailUrl;
    row.tabIndex = 0;
    row.setAttribute('aria-label', `Mở đề xuất ${placeName}`);
    const placeCell = appendCell(row, '');
    const placeLink = document.createElement('a');
    placeLink.className = 'manager-review-place-link';
    placeLink.href = detailUrl;
    placeLink.textContent = placeName;
    placeCell.replaceChildren(placeLink);
    appendCell(
      row,
      proposal.managerName ||
        proposal.managerEmail?.split('@')[0] ||
        '—',
    );
    appendCell(row, proposal.managerEmail);
    appendCell(row, formatDate(proposal.submittedAt));
    const statusCell = appendCell(row, '');
    const status = document.createElement('span');
    status.className = `manager-review-status is-${proposal.status}`;
    status.textContent =
      proposal.status === 'pending'
        ? 'Chờ duyệt'
        : proposal.status === 'approved'
          ? 'Đã duyệt'
          : 'Đã từ chối';
    statusCell.append(status);

    if (showApprovalDetails) {
      appendCell(
        row,
        proposal.reviewerName || proposal.reviewedBy || '—',
      );
      appendCell(row, formatDate(proposal.reviewedAt));
    }

    const actions = appendCell(row, '');
    actions.className = 'manager-review-table-actions';
    const openLink = document.createElement('a');
    openLink.className = 'manager-review-open-link';
    openLink.href = detailUrl;
    openLink.textContent =
      proposal.status === 'pending' ? 'Mở nội dung và duyệt' : 'Xem đề xuất';
    actions.append(openLink);
    if (
      proposal.status === 'approved' &&
      Array.isArray(proposal.restoreItems) &&
      proposal.restoreItems.length > 0
    ) {
      const restoreLink = document.createElement('a');
      restoreLink.className =
        'manager-review-open-link manager-review-restore-link';
      restoreLink.href = currentAdminUrl(
        `/admin/area-manager-content-proposals/${encodeURIComponent(proposal.id)}?mode=restore`,
      );
      restoreLink.textContent = 'Khôi phục từng mục';
      actions.append(restoreLink);
    }
    body.append(row);
  });

  table.append(head, body);
  wrapper.append(table);
  reviewRequests.append(wrapper);
}

reviewRequests.addEventListener('click', (event) => {
  const target = event.target;
  if (
    !(target instanceof Element) ||
    target.closest('a, button, input, select, textarea')
  ) {
    return;
  }
  const row = target.closest('tr[data-proposal-url]');
  if (row) window.location.assign(row.dataset.proposalUrl);
});

reviewRequests.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const target = event.target;
  if (
    !(target instanceof Element) ||
    target.closest('a, button, input, select, textarea')
  ) {
    return;
  }
  const row = target.closest('tr[data-proposal-url]');
  if (!row) return;
  event.preventDefault();
  window.location.assign(row.dataset.proposalUrl);
});

function setReviewPendingBadge(count) {
  if (!reviewPendingBadge) return;
  reviewPendingBadge.classList.remove('is-error');
  reviewPendingBadge.hidden = count === 0;
  reviewPendingBadge.textContent = count > 99 ? '99+' : String(count);
  reviewPendingBadge.title = `${count} đề xuất chờ duyệt`;
  reviewPendingBadge.setAttribute(
    'aria-label',
    `${count} đề xuất chờ duyệt`,
  );
}

async function refreshReviewPendingBadge() {
  if (isRefreshingReviewBadge || !reviewPendingBadge) return;
  isRefreshingReviewBadge = true;
  try {
    const response = await fetch(
      '/api/admin/area-manager-content-proposals?status=pending',
      { headers: { 'X-Admin-Request': '1' } },
    );
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể cập nhật thông báo đề xuất.',
      );
    }
    const proposals = await response.json();
    if (!Array.isArray(proposals)) {
      throw new Error('Dữ liệu thông báo đề xuất không hợp lệ.');
    }
    setReviewPendingBadge(proposals.length);
  } catch (error) {
    reviewPendingBadge.hidden = false;
    reviewPendingBadge.classList.add('is-error');
    reviewPendingBadge.textContent = '!';
    reviewPendingBadge.title =
      error.message || 'Không thể cập nhật thông báo đề xuất.';
    reviewPendingBadge.setAttribute(
      'aria-label',
      'Không thể cập nhật thông báo đề xuất chờ duyệt',
    );
    const reviewPanel = document.querySelector('#area-manager-review-panel');
    if (reviewPanel && !reviewPanel.hidden) {
      reviewNotice.classList.add('error');
      reviewNotice.textContent = reviewPendingBadge.title;
    }
  } finally {
    isRefreshingReviewBadge = false;
  }
}

async function loadAreaManagerProposals() {
  reviewNotice.classList.remove('error');
  reviewNotice.textContent = 'Đang tải đề xuất...';
  try {
    const query = new URLSearchParams({
      status: reviewStatus.value,
    });
    if (reviewManagerId) query.set('managerId', reviewManagerId);
    const response = await fetch(
      `/api/admin/area-manager-content-proposals?${query}`,
      { headers: { 'X-Admin-Request': '1' } },
    );
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể tải đề xuất cán bộ.',
      );
    }
    const proposals = await response.json();
    if (!Array.isArray(proposals)) {
      throw new Error('Dữ liệu đề xuất không hợp lệ.');
    }
    if (reviewStatus.value === 'pending') {
      setReviewPendingBadge(proposals.length);
    }
    renderAreaManagerProposals(proposals);
    reviewNotice.textContent = reviewManagerId
      ? proposals.length
        ? `Đang hiển thị yêu cầu của ${proposals[0]?.managerName || proposals[0]?.managerEmail || 'tài khoản đã chọn'}.`
        : 'Tài khoản đã chọn không có yêu cầu ở trạng thái này.'
      : '';
  } catch (error) {
    reviewNotice.classList.add('error');
    reviewNotice.textContent = error.message || 'Không thể tải đề xuất cán bộ.';
    reviewRequests.replaceChildren();
  }
}

const destinationSurveySave = document.querySelector(
  '#destination-survey-save',
);
const destinationSurveyProgress = document.querySelector(
  '#destination-survey-progress',
);
const surveyTableConfig = {
  artifacts: {
    table: 'hien_vat',
    container: '#destination-survey-artifacts',
    titleFields: ['ten_hien_vat', 'ma_hien_vat'],
  },
  amenities: {
    table: 'tien_ich',
    container: '#destination-survey-amenities',
    titleFields: ['ten_tien_ich', 'ma_tien_ich'],
  },
  figures: {
    table: 'danh_nhan',
    container: '#destination-survey-figures',
    titleFields: ['ten_chinh_thuc', 'ma_danh_nhan'],
  },
};
const surveyLocales = {
  vi: {
    title: 'Thêm khu du lịch',
    destinationKicker: 'PHIẾU KHẢO SÁT ĐIỂM ĐẾN',
    intro:
      'Nhập thông tin bằng các tab ngôn ngữ và loại phiếu. Các nhóm trường có thể thu gọn; nội dung dài sẽ tự mở rộng.',
    festivalTitle: 'Thêm lễ hội',
    festivalKicker: 'PHIẾU KHẢO SÁT LỄ HỘI',
    festivalIntro:
      'Nhập thông tin lễ hội bằng các tab ngôn ngữ. Các nhóm trường có thể thu gọn; nội dung dài sẽ tự mở rộng.',
    festivalSave: 'Tạo lễ hội',
    festival: 'Lễ hội',
    festivalMediaIntro:
      'Chọn ảnh, video hoặc audio để tải lên và tự động gắn vào lễ hội sau khi tạo.',
    save: 'Lưu phiếu khảo sát',
    loading: 'Đang tải cấu trúc các phiếu...',
    destination: 'Khu du lịch',
    artifacts: 'Hiện vật',
    amenities: 'Tiện ích',
    figures: 'Danh nhân',
    media: 'Ảnh, video, audio',
    cancel: 'Hủy',
    addMedia: 'Thêm tệp media',
    storage: 'Nơi lưu tệp',
    drive: 'Google Drive',
    local: 'Máy chủ ứng dụng',
    info: 'Thông tin chung',
    location: 'Vị trí và quản lý',
    content: 'Nội dung trang chi tiết',
    status: 'Trạng thái và hiển thị',
    addRecord: {
      artifacts: 'Thêm phiếu hiện vật',
      amenities: 'Thêm phiếu tiện ích',
      figures: 'Thêm phiếu danh nhân',
    },
    remove: 'Xóa phiếu',
    spreadsheetDone: 'Hoàn tất nhập Excel',
    savingRelated: 'Đang lưu các phiếu liên quan cho',
  },
  en: {
    title: 'Add tourist destination',
    destinationKicker: 'DESTINATION SURVEY FORM',
    intro:
      'Enter information using the language and record tabs. Field groups can be collapsed; long text expands as you type.',
    festivalTitle: 'Add festival',
    festivalKicker: 'FESTIVAL SURVEY FORM',
    festivalIntro:
      'Enter festival information in each language tab. Field groups can be collapsed; long text expands as you type.',
    festivalSave: 'Create festival',
    festival: 'Festival',
    festivalMediaIntro:
      'Choose images, video, or audio to upload and attach to the festival after it is created.',
    save: 'Save survey',
    loading: 'Loading survey fields...',
    destination: 'Destination',
    artifacts: 'Artifacts',
    amenities: 'Amenities',
    figures: 'Historical figures',
    media: 'Images, video, audio',
    cancel: 'Cancel',
    addMedia: 'Add media file',
    storage: 'Storage location',
    drive: 'Google Drive',
    local: 'Application server',
    info: 'General information',
    location: 'Location and management',
    content: 'Detail page content',
    status: 'Status and display',
    addRecord: {
      artifacts: 'Add artifact form',
      amenities: 'Add amenity form',
      figures: 'Add historical figure form',
    },
    remove: 'Remove survey',
    spreadsheetDone: 'Excel import completed',
    savingRelated: 'Saving related forms for',
  },
  lo: {
    title: 'ເພີ່ມແຫຼ່ງທ່ອງທ່ຽວ',
    destinationKicker: 'ແບບສຳຫຼວດແຫຼ່ງທ່ອງທ່ຽວ',
    intro:
      'ປ້ອນຂໍ້ມູນຜ່ານແຖບພາສາ ແລະ ປະເພດແບບຟອມ. ສາມາດພັບກຸ່ມຟິວໄດ້; ຂໍ້ຄວາມຍາວຈະຂະຫຍາຍຕາມການພິມ.',
    festivalTitle: 'ເພີ່ມງານບຸນ',
    festivalKicker: 'ແບບສຳຫຼວດງານບຸນ',
    festivalIntro:
      'ປ້ອນຂໍ້ມູນງານບຸນໃນແຕ່ລະແຖບພາສາ. ສາມາດພັບກຸ່ມຟິວໄດ້; ຂໍ້ຄວາມຍາວຈະຂະຫຍາຍຕາມການພິມ.',
    festivalSave: 'ສ້າງງານບຸນ',
    festival: 'ງານບຸນ',
    festivalMediaIntro:
      'ເລືອກຮູບພາບ, ວິດີໂອ ຫຼື ສຽງ ເພື່ອອັບໂຫຼດ ແລະ ແນບກັບງານບຸນຫຼັງຈາກສ້າງແລ້ວ.',
    save: 'ບັນທຶກແບບສຳຫຼວດ',
    loading: 'ກຳລັງໂຫຼດຟິວແບບສຳຫຼວດ...',
    destination: 'ແຫຼ່ງທ່ອງທ່ຽວ',
    artifacts: 'ວັດຖຸຈັດສະແດງ',
    amenities: 'ສິ່ງອຳນວຍຄວາມສະດວກ',
    figures: 'ບຸກຄົນສຳຄັນ',
    media: 'ຮູບພາບ, ວິດີໂອ, ສຽງ',
    cancel: 'ຍົກເລີກ',
    addMedia: 'ເພີ່ມໄຟລ໌ສື່',
    storage: 'ບ່ອນເກັບໄຟລ໌',
    drive: 'Google Drive',
    local: 'ເຊີບເວີແອັບ',
    info: 'ຂໍ້ມູນທົ່ວໄປ',
    location: 'ສະຖານທີ່ ແລະ ການຈັດການ',
    content: 'ເນື້ອຫາໜ້າລາຍລະອຽດ',
    status: 'ສະຖານະ ແລະ ການສະແດງ',
    addRecord: {
      artifacts: 'ເພີ່ມແບບຟອມວັດຖຸຈັດສະແດງ',
      amenities: 'ເພີ່ມແບບຟອມສິ່ງອຳນວຍຄວາມສະດວກ',
      figures: 'ເພີ່ມແບບຟອມບຸກຄົນສຳຄັນ',
    },
    remove: 'ລຶບແບບຟອມ',
    spreadsheetDone: 'ນຳເຂົ້າ Excel ສຳເລັດ',
    savingRelated: 'ກຳລັງບັນທຶກແບບຟອມທີ່ກ່ຽວຂ້ອງສຳລັບ',
  },
};
const destinationSurveyLabelsEn = {
  ma_thuc_the: 'Destination code',
  ma_thuc_the_nguon: 'Source record code',
  ma_cha: 'Parent area code',
  cap_do: 'Level',
  loai_thuc_the: 'Destination type',
  ten_tieng_viet: 'Vietnamese name',
  ten_tieng_anh: 'English name',
  ten_tieng_lao: 'Lao name',
  ten_chinh_thuc: 'Official name',
  ten_khai_sinh: 'Birth name',
  ten_hien_vat: 'Artifact name',
  ten_danh_nhan: 'Historical figure name',
  ten_tien_ich: 'Amenity name',
  ten_le_hoi: 'Festival name',
  ten_le_hoi_en: 'Festival name (English)',
  ten_le_hoi_lo: 'Festival name (Lao)',
  ten_khac: 'Other names',
  phan_nhom: 'Category',
  cap_xep_hang: 'Classification',
  so_quyet_dinh: 'Decision number',
  mo_hinh_quan_ly: 'Management model',
  don_vi_quan_ly: 'Managing organization',
  nguoi_lien_he: 'Contact person',
  so_dien_thoai: 'Contact phone',
  dia_chi_cu: 'Former address',
  vi_do: 'Latitude',
  kinh_do: 'Longitude',
  do_cao: 'Elevation',
  dien_tich: 'Area',
  gia_tri_giao_duc: 'Educational value',
  doi_tuong_khach_phu_hop: 'Suitable visitors',
  diem_check_in: 'Check-in point',
  mo_ta_thoi_diem_tham_quan: 'Season description',
  diem_chup_anh_dep: 'Best photo spots',
  hoat_dong_theo_mua: 'Seasonal activities',
  luu_y_thoi_tiet: 'Weather notes',
  thoi_gian_tham_quan_tb: 'Average visit duration',
  thoi_luong_tham_quan_trung_binh: 'Average visit duration',
  phan_cap: 'Hierarchy',
  dac_diem_sinh_thai: 'Ecological characteristics',
  phan_loai_hang_muc: 'Category',
  vi_tri_dat_de: 'Display location',
  nien_dai: 'Period',
  nguon_goc_xuat_xu: 'Origin',
  chat_lieu: 'Material',
  kich_thuoc: 'Dimensions',
  tinh_trang_bao_quan: 'Conservation status',
  gia_tri_lich_su: 'Historical value',
  gia_tri_van_hoa: 'Cultural value',
  gia_tri_nghe_thuat: 'Artistic value',
  cau_chuyen_lich_su: 'Historical story',
  thong_tin_de_nham_lan: 'Potentially confusing information',
  ghi_chu: 'Notes',
  noi_dung: 'Content',
  ten_muc: 'Section title',
  ma_muc: 'Section code',
  thu_tu: 'Display order',
  dia_chi_hien_hanh: 'Current address',
  dia_diem: 'Festival location',
  dia_diem_en: 'Festival location (English)',
  dia_diem_lo: 'Festival location (Lao)',
  ten_xa_phuong: 'Commune or ward',
  ten_xa_phuong_en: 'Commune or ward (English)',
  ten_xa_phuong_lo: 'Commune or ward (Lao)',
  tu_ngay: 'Start date',
  den_ngay: 'End date',
  quy_mo: 'Scale',
  quy_mo_en: 'Scale (English)',
  quy_mo_lo: 'Scale (Lao)',
  noi_dung_chinh: 'Main content',
  noi_dung_chinh_en: 'Main content (English)',
  noi_dung_chinh_lo: 'Main content (Lao)',
  nguon_api: 'Data source',
  logo: 'Festival image or logo',
  mo_ta_chung: 'Introduction',
  lich_su_hinh_thanh: 'History',
  gia_tri_noi_bat: 'Highlights',
  gia_ve: 'Admission fee',
  thoi_gian_mo_cua: 'Opening hours',
  thoi_diem_tham_quan_dep_nhat: 'Best time to visit',
  trang_thai: 'Active',
};
const destinationSurveyLabelsLo = {
  ma_thuc_the: 'ລະຫັດແຫຼ່ງທ່ອງທ່ຽວ',
  ma_thuc_the_nguon: 'ລະຫັດລາຍການຕົ້ນສະບັບ',
  ma_cha: 'ລະຫັດພື້ນທີ່ແມ່',
  cap_do: 'ລະດັບ',
  loai_thuc_the: 'ປະເພດແຫຼ່ງທ່ອງທ່ຽວ',
  ten_tieng_viet: 'ຊື່ພາສາຫວຽດນາມ',
  ten_tieng_anh: 'ຊື່ພາສາອັງກິດ',
  ten_tieng_lao: 'ຊື່ພາສາລາວ',
  ten_chinh_thuc: 'ຊື່ທາງການ',
  ten_khai_sinh: 'ຊື່ເກີດ',
  ten_hien_vat: 'ຊື່ວັດຖຸຈັດສະແດງ',
  ten_danh_nhan: 'ຊື່ບຸກຄົນສຳຄັນ',
  ten_tien_ich: 'ຊື່ສິ່ງອຳນວຍຄວາມສະດວກ',
  ten_le_hoi: 'ຊື່ງານບຸນ',
  ten_le_hoi_en: 'ຊື່ງານບຸນພາສາອັງກິດ',
  ten_le_hoi_lo: 'ຊື່ງານບຸນພາສາລາວ',
  ten_khac: 'ຊື່ອື່ນ',
  phan_nhom: 'ໝວດໝູ່',
  cap_xep_hang: 'ລະດັບການຈັດປະເພດ',
  so_quyet_dinh: 'ເລກທີຄຳສັ່ງ',
  mo_hinh_quan_ly: 'ຮູບແບບການຄຸ້ມຄອງ',
  don_vi_quan_ly: 'ອົງການຄຸ້ມຄອງ',
  nguoi_lien_he: 'ຜູ້ຕິດຕໍ່',
  so_dien_thoai: 'ເບີໂທຕິດຕໍ່',
  dia_chi_hien_hanh: 'ທີ່ຢູ່ປັດຈຸບັນ',
  dia_diem: 'ສະຖານທີ່ຈັດງານບຸນ',
  dia_diem_en: 'ສະຖານທີ່ຈັດງານບຸນພາສາອັງກິດ',
  dia_diem_lo: 'ສະຖານທີ່ຈັດງານບຸນພາສາລາວ',
  ten_xa_phuong: 'ຊື່ຕາແສງ ຫຼື ເມືອງ',
  ten_xa_phuong_en: 'ຊື່ຕາແສງ ຫຼື ເມືອງພາສາອັງກິດ',
  ten_xa_phuong_lo: 'ຊື່ຕາແສງ ຫຼື ເມືອງພາສາລາວ',
  tu_ngay: 'ວັນເລີ່ມຕົ້ນ',
  den_ngay: 'ວັນສິ້ນສຸດ',
  quy_mo: 'ຂະໜາດ',
  quy_mo_en: 'ຂະໜາດພາສາອັງກິດ',
  quy_mo_lo: 'ຂະໜາດພາສາລາວ',
  noi_dung_chinh: 'ເນື້ອໃນຫຼັກ',
  noi_dung_chinh_en: 'ເນື້ອໃນຫຼັກພາສາອັງກິດ',
  noi_dung_chinh_lo: 'ເນື້ອໃນຫຼັກພາສາລາວ',
  nguon_api: 'ແຫຼ່ງຂໍ້ມູນ',
  logo: 'ຮູບພາບ ຫຼື ໂລໂກ້ງານບຸນ',
  dia_chi_cu: 'ທີ່ຢູ່ເກົ່າ',
  vi_do: 'ເສັ້ນຂະໜານ',
  kinh_do: 'ເສັ້ນແວງ',
  do_cao: 'ຄວາມສູງ',
  dien_tich: 'ເນື້ອທີ່',
  gia_tri_giao_duc: 'ຄຸນຄ່າດ້ານການສຶກສາ',
  doi_tuong_khach_phu_hop: 'ກຸ່ມນັກທ່ອງທ່ຽວທີ່ເໝາະສົມ',
  diem_check_in: 'ຈຸດເຊັກອິນ',
  mo_ta_thoi_diem_tham_quan: 'ຄຳອະທິບາຍລະດູການ',
  diem_chup_anh_dep: 'ຈຸດຖ່າຍຮູບທີ່ງາມ',
  hoat_dong_theo_mua: 'ກິດຈະກຳຕາມລະດູການ',
  luu_y_thoi_tiet: 'ຂໍ້ຄວນລະວັງອາກາດ',
  thoi_gian_tham_quan_tb: 'ໄລຍະເວລາຢ້ຽມຊົມສະເລ່ຍ',
  thoi_luong_tham_quan_trung_binh: 'ໄລຍະເວລາຢ້ຽມຊົມສະເລ່ຍ',
  phan_cap: 'ລຳດັບຊັ້ນ',
  dac_diem_sinh_thai: 'ລັກສະນະທາງນິເວດ',
  phan_loai_hang_muc: 'ປະເພດລາຍການ',
  vi_tri_dat_de: 'ສະຖານທີ່ຈັດວາງ',
  nien_dai: 'ຍຸກສະໄໝ',
  nguon_goc_xuat_xu: 'ຕົ້ນກຳເນີດ',
  chat_lieu: 'ວັດສະດຸ',
  kich_thuoc: 'ຂະໜາດ',
  tinh_trang_bao_quan: 'ສະພາບການອະນຸລັກ',
  gia_tri_lich_su: 'ຄຸນຄ່າທາງປະຫວັດສາດ',
  gia_tri_van_hoa: 'ຄຸນຄ່າທາງວັດທະນະທຳ',
  gia_tri_nghe_thuat: 'ຄຸນຄ່າທາງສິລະປະ',
  cau_chuyen_lich_su: 'ເລື່ອງລາວປະຫວັດສາດ',
  thong_tin_de_nham_lan: 'ຂໍ້ມູນທີ່ອາດສັບສົນ',
  ghi_chu: 'ໝາຍເຫດ',
  noi_dung: 'ເນື້ອໃນ',
  ten_muc: 'ຫົວຂໍ້ສ່ວນ',
  ma_muc: 'ລະຫັດສ່ວນ',
  thu_tu: 'ລຳດັບການສະແດງ',
  mo_ta_chung: 'ຄຳແນະນຳ',
  lich_su_hinh_thanh: 'ປະຫວັດຄວາມເປັນມາ',
  gia_tri_noi_bat: 'ຈຸດເດັ່ນ',
  gia_ve: 'ຄ່າເຂົ້າຊົມ',
  thoi_gian_mo_cua: 'ເວລາເປີດ',
  thoi_diem_tham_quan_dep_nhat: 'ເວລາທີ່ເໝາະສົມທີ່ສຸດ',
  trang_thai: 'ເປີດໃຊ້ງານ',
};
const surveyPanelIntros = {
  vi: {
    artifacts:
      'Thêm hiện vật thuộc khu du lịch này. Mỗi phiếu hiện vật có thể thu gọn để dễ theo dõi.',
    amenities:
      'Thêm tiện ích, dịch vụ và thông tin vận hành thuộc khu du lịch này.',
    figures: 'Thêm danh nhân gắn với khu du lịch này.',
    media:
      'Chọn ảnh, video hoặc audio để tải lên và tự động gắn vào khu du lịch sau khi tạo.',
  },
  en: {
    artifacts:
      'Add artifacts associated with this destination. Each artifact form can be collapsed.',
    amenities:
      'Add amenities, services, and operating information for this destination.',
    figures: 'Add historical figures associated with this destination.',
    media:
      'Choose images, video, or audio to upload and attach to this destination.',
  },
  lo: {
    artifacts: 'ເພີ່ມວັດຖຸຈັດສະແດງທີ່ກ່ຽວຂ້ອງ. ແຕ່ລະແບບຟອມສາມາດພັບໄດ້.',
    amenities: 'ເພີ່ມສິ່ງອຳນວຍຄວາມສະດວກ, ບໍລິການ ແລະ ຂໍ້ມູນການດຳເນີນງານ.',
    figures: 'ເພີ່ມບຸກຄົນສຳຄັນທີ່ກ່ຽວຂ້ອງ.',
    media: 'ເລືອກຮູບພາບ, ວິດີໂອ ຫຼື ສຽງ ເພື່ອອັບໂຫຼດ ແລະ ແນບກັບແຫຼ່ງທ່ອງທ່ຽວ.',
  },
};
let destinationSurveyColumns = { vi: [], en: [], lo: [] };
let festivalSurveyColumns = { vi: [], en: [], lo: [] };
let relatedSurveyColumns = { vi: {}, en: {}, lo: {} };
let activeSurveyType = 'destination';
let destinationSurveyLanguage =
  window.siteLanguage === 'en' || window.siteLanguage === 'lo'
    ? window.siteLanguage
    : 'vi';
let destinationSurveyValues = {};
let destinationSurveyEntries = {
  artifacts: [],
  amenities: [],
  figures: [],
};
let destinationSurveyMedia = [];
let destinationSurveyPlace = null;
let nextSurveyEntryId = 1;

function getActiveSurveyColumns(language) {
  const columns =
    activeSurveyType === 'festival'
      ? festivalSurveyColumns
      : destinationSurveyColumns;
  return columns[language] || [];
}

const destinationSurveyLabels = {
  ma_thuc_the: 'Mã điểm đến',
  ma_thuc_the_nguon: 'Mã hồ sơ nguồn',
  ma_cha: 'Mã khu vực cha',
  cap_do: 'Cấp độ',
  loai_thuc_the: 'Loại hình điểm đến',
  ten_tieng_viet: 'Tên điểm đến',
  ten_tieng_anh: 'Tên tiếng Anh',
  ten_le_hoi: 'Tên lễ hội',
  ten_le_hoi_en: 'Tên lễ hội tiếng Anh',
  ten_le_hoi_lo: 'Tên lễ hội tiếng Lào',
  ten_khac: 'Tên gọi khác',
  phan_nhom: 'Phân nhóm',
  cap_xep_hang: 'Xếp hạng',
  so_quyet_dinh: 'Số quyết định',
  mo_hinh_quan_ly: 'Mô hình quản lý',
  don_vi_quan_ly: 'Đơn vị quản lý',
  nguoi_lien_he: 'Người liên hệ',
  so_dien_thoai: 'Số điện thoại liên hệ',
  dia_chi_hien_hanh: 'Địa chỉ hiện nay',
  dia_diem: 'Địa điểm tổ chức',
  dia_diem_en: 'Địa điểm tổ chức tiếng Anh',
  dia_diem_lo: 'Địa điểm tổ chức tiếng Lào',
  ten_xa_phuong: 'Tên xã, phường',
  ten_xa_phuong_en: 'Tên xã, phường tiếng Anh',
  ten_xa_phuong_lo: 'Tên xã, phường tiếng Lào',
  tu_ngay: 'Từ ngày',
  den_ngay: 'Đến ngày',
  quy_mo: 'Quy mô',
  quy_mo_en: 'Quy mô tiếng Anh',
  quy_mo_lo: 'Quy mô tiếng Lào',
  noi_dung_chinh: 'Nội dung chính',
  noi_dung_chinh_en: 'Nội dung chính tiếng Anh',
  noi_dung_chinh_lo: 'Nội dung chính tiếng Lào',
  nguon_api: 'Nguồn dữ liệu',
  logo: 'Ảnh hoặc logo lễ hội',
  dia_chi_cu: 'Địa chỉ trước đây',
  vi_do: 'Vĩ độ',
  kinh_do: 'Kinh độ',
  do_cao: 'Độ cao',
  dien_tich: 'Diện tích',
  mo_ta_ngan: 'Mô tả ngắn',
  mo_ta_chung: 'Giới thiệu',
  lich_su: 'Lịch sử',
  lich_su_hinh_thanh: 'Lịch sử hình thành',
  y_nghia_lich_su: 'Ý nghĩa lịch sử',
  gia_tri_noi_bat: 'Giá trị nổi bật',
  gia_tri_du_lich: 'Giá trị du lịch',
  gia_tri_kien_truc: 'Giá trị kiến trúc',
  gia_tri_canh_quan: 'Giá trị cảnh quan',
  dac_diem_sinh_thai: 'Đặc điểm sinh thái',
  dac_diem_kien_truc: 'Đặc điểm kiến trúc',
  gia_tri_giao_duc: 'Giá trị giáo dục',
  gia_tri_tam_linh: 'Giá trị tâm linh',
  mo_ta_chi_tiet: 'Mô tả chi tiết',
  noi_dung_thuyet_minh: 'Nội dung thuyết minh',
  thoi_gian_mo_cua: 'Thời gian mở cửa',
  gia_ve: 'Giá vé',
  gia_ve_rieng: 'Giá vé riêng',
  thoi_gian_tham_quan_tb: 'Thời gian tham quan trung bình',
  suc_chua: 'Sức chứa',
  doi_tuong_khach_phu_hop: 'Đối tượng khách phù hợp',
  tiep_can_khuyet_tat: 'Khả năng tiếp cận cho người khuyết tật',
  luu_y_an_toan: 'Lưu ý an toàn',
  khuyen_cao: 'Khuyến cáo',
  diem_check_in: 'Điểm check-in',
  thoi_diem_tham_quan_dep_nhat: 'Thời điểm tham quan đẹp nhất',
  trang_thai: 'Trạng thái hoạt động',
  thu_tu_hien_thi: 'Thứ tự hiển thị',
  nguon_thong_tin: 'Nguồn thông tin',
  muc_do_tin_cay: 'Mức độ tin cậy',
  nguoi_khao_sat: 'Người khảo sát',
  ngay_khao_sat: 'Ngày khảo sát',
  danh_sach_faq: 'Câu hỏi thường gặp',
};

function surveyFieldLanguage(name) {
  if (/(?:_en|_english|_tieng_anh|en)$/u.test(name)) return 'en';
  if (/(?:_lo|_lao|_tieng_lao|lo)$/u.test(name)) return 'lo';
  if (/(?:_vi|_vn|_vietnamese|_tieng_viet)$/u.test(name)) return 'vi';
  return null;
}

function surveyFieldLabel(column, language = destinationSurveyLanguage) {
  const localeLabels =
    language === 'en'
      ? destinationSurveyLabelsEn
      : language === 'lo'
        ? destinationSurveyLabelsLo
        : destinationSurveyLabels;
  if (localeLabels[column.columnName]) return localeLabels[column.columnName];
  const normalizedColumnName = column.columnName.replace(
    /(?:_en|_english|_tieng_anh|_lo|_lao|_tieng_lao|_vi|_vn|_vietnamese|_tieng_viet)$/u,
    '',
  );
  if (localeLabels[normalizedColumnName]) {
    return localeLabels[normalizedColumnName];
  }
  const base = normalizedColumnName.replaceAll('_', ' ');
  if (language === 'lo') return `ຂໍ້ມູນ ${base}`;
  if (language === 'en') {
    return base
      .split(' ')
      .map((word) => word.charAt(0).toLocaleUpperCase('en') + word.slice(1))
      .join(' ');
  }
  return base.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase('vi'));
}

function surveyFieldGroup(name) {
  if (activeSurveyType === 'festival') {
    if (
      /^(dia_diem|ten_xa_phuong|vi_do|kinh_do|tu_ngay|den_ngay)/u.test(name)
    ) {
      return surveyLocales[destinationSurveyLanguage].location;
    }
    if (
      /^(trang_thai|ngay_tao|ngay_cap_nhat|created_at|updated_at)/u.test(name)
    ) {
      return surveyLocales[destinationSurveyLanguage].status;
    }
    if (/^(ma_|ten_le_hoi|nguon_api|logo)/u.test(name)) {
      return surveyLocales[destinationSurveyLanguage].info;
    }
    return surveyLocales[destinationSurveyLanguage].content;
  }
  if (
    /^(ma_thuc_the|ma_cha|cap_do|loai_thuc_the|ten_|phan_nhom|cap_xep_hang|so_quyet_dinh)/u.test(
      name,
    )
  ) {
    return surveyLocales[destinationSurveyLanguage].info;
  }
  if (
    /^(dia_chi|vi_do|kinh_do|do_cao|dien_tich|mo_hinh_quan_ly|don_vi_quan_ly|nguoi_lien_he|so_dien_thoai)/u.test(
      name,
    )
  ) {
    return surveyLocales[destinationSurveyLanguage].location;
  }
  if (
    /^(trang_thai|thu_tu_hien_thi|ngay_tao|ngay_cap_nhat|created_at|updated_at)/u.test(
      name,
    )
  ) {
    return surveyLocales[destinationSurveyLanguage].status;
  }
  return surveyLocales[destinationSurveyLanguage].content;
}

function isSurveyColumnEditable(column) {
  return (
    !column.isPrimaryKey &&
    column.isGenerated === 'NEVER' &&
    column.isIdentity !== 'YES' &&
    !['created_at', 'updated_at', 'ngay_tao', 'ngay_cap_nhat'].includes(
      column.columnName,
    )
  );
}

function createSurveyControl(column, index, valueKey, language, required) {
  const field = document.createElement('label');
  field.className = 'destination-survey-field';
  const label = document.createElement('span');
  label.textContent = `${surveyFieldLabel(column, language)}${
    required && column.isNullable === 'NO' && !column.columnDefault ? ' *' : ''
  }`;
  const id = `destination-survey-field-${index}`;
  label.htmlFor = id;
  const type = column.dataType.toLowerCase();
  let input;
  if (type === 'boolean') {
    input = document.createElement('select');
    for (const [value, text] of [
      ['', 'Chọn trạng thái'],
      ['true', 'Có / Hoạt động'],
      ['false', 'Không / Ngừng hoạt động'],
    ]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      input.append(option);
    }
  } else if (
    ['text', 'json', 'jsonb', 'array'].includes(type) ||
    /mo_ta|lich_su|gia_tri|noi_dung|thuyet_minh|danh_sach|truyen_thuyet|cau_chuyen|faq/u.test(
      column.columnName,
    )
  ) {
    input = document.createElement('textarea');
    input.rows = 3;
    if (type === 'json' || type === 'jsonb' || type === 'array') {
      input.placeholder = 'Nhập dữ liệu JSON hợp lệ';
    }
  } else {
    input = document.createElement('input');
    if (
      /^(smallint|integer|bigint|numeric|decimal|real|double precision)$/u.test(
        type,
      )
    ) {
      input.type = 'number';
      input.step = 'any';
    } else if (type === 'date') {
      input.type = 'date';
    } else if (type.includes('timestamp')) {
      input.type = 'datetime-local';
    } else {
      input.type = 'text';
    }
  }
  input.id = id;
  input.dataset.columnName = column.columnName;
  input.dataset.dataType = type;
  input.dataset.surveyValueKey = valueKey;
  input.required =
    required && column.isNullable === 'NO' && !column.columnDefault;
  const initialValue = destinationSurveyValues[valueKey];
  if (initialValue !== undefined && initialValue !== null) {
    input.value = String(initialValue);
  }
  if (input instanceof HTMLTextAreaElement && input.value) {
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight}px`;
  }
  input.addEventListener('input', () => {
    destinationSurveyValues[valueKey] = input.value;
    if (input instanceof HTMLTextAreaElement) {
      input.style.height = 'auto';
      input.style.height = `${input.scrollHeight}px`;
    }
  });
  field.append(label, input);
  return field;
}

function renderDestinationSurvey() {
  destinationSurveyFields.replaceChildren();
  const grouped = new Map();
  const visibleColumns = getActiveSurveyColumns(destinationSurveyLanguage)
    .filter(isSurveyColumnEditable)
    .filter((column) => {
      const fieldLanguage = surveyFieldLanguage(column.columnName);
      return !fieldLanguage || fieldLanguage === destinationSurveyLanguage;
    });
  visibleColumns.forEach((column) => {
    const group = surveyFieldGroup(column.columnName);
    if (!grouped.has(group)) grouped.set(group, []);
    grouped.get(group).push(column);
  });
  let index = 0;
  for (const [title, columns] of grouped) {
    const section = document.createElement('details');
    section.className = 'destination-survey-group';
    section.open = true;
    const heading = document.createElement('summary');
    heading.textContent = title;
    const fields = document.createElement('div');
    fields.className = 'destination-survey-group-fields';
    columns.forEach((column) =>
      fields.append(
        createSurveyControl(
          column,
          index++,
          column.columnName,
          destinationSurveyLanguage,
          true,
        ),
      ),
    );
    section.append(heading, fields);
    destinationSurveyFields.append(section);
  }
}

function relatedFieldValue(entry, columnName) {
  return entry.values[columnName];
}

function renderRelatedSurveyRows() {
  for (const [kind, config] of Object.entries(surveyTableConfig)) {
    const container = document.querySelector(config.container);
    container.replaceChildren();
    const columns = relatedSurveyColumns[destinationSurveyLanguage][kind] || [];
    for (const entry of destinationSurveyEntries[kind]) {
      const card = document.createElement('details');
      card.className = 'destination-survey-related-card';
      card.open = !entry.saved;
      card.dataset.surveyEntry = String(entry.id);
      const summary = document.createElement('summary');
      const titleColumn = columns.find((column) =>
        config.titleFields.includes(column.columnName),
      );
      summary.textContent =
        titleColumn && relatedFieldValue(entry, titleColumn.columnName)
          ? String(relatedFieldValue(entry, titleColumn.columnName))
          : `${surveyLocales[destinationSurveyLanguage][kind]} #${entry.id}`;
      const fields = document.createElement('div');
      fields.className = 'destination-survey-group-fields';
      let index = 0;
      for (const column of columns) {
        if (
          !isSurveyColumnEditable(column) ||
          column.columnName === 'ma_thuc_the' ||
          ['created_at', 'updated_at', 'ngay_tao', 'ngay_cap_nhat'].includes(
            column.columnName,
          )
        ) {
          continue;
        }
        const key = `${kind}.${entry.id}.${column.columnName}`;
        if (entry.values[column.columnName] !== undefined) {
          destinationSurveyValues[key] = entry.values[column.columnName];
        }
        const input = createSurveyControl(
          column,
          index++,
          key,
          destinationSurveyLanguage,
          false,
        );
        input.querySelector('input, textarea, select').disabled = entry.saved;
        input
          .querySelector('input, textarea, select')
          .addEventListener('input', (event) => {
            entry.values[column.columnName] = event.target.value;
            summary.textContent =
              event.target.value ||
              `${surveyLocales[destinationSurveyLanguage][kind]} #${entry.id}`;
          });
        fields.append(input);
      }
      card.append(summary, fields);
      if (!entry.saved) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'button-secondary destination-survey-remove';
        remove.textContent = surveyLocales[destinationSurveyLanguage].remove;
        remove.addEventListener('click', () => {
          destinationSurveyEntries[kind] = destinationSurveyEntries[
            kind
          ].filter((item) => item.id !== entry.id);
          renderRelatedSurveyRows();
        });
        card.append(remove);
      }
      container.append(card);
    }
  }
}

function createSurveyMediaEntry() {
  const entry = {
    id: nextSurveyEntryId++,
    file: null,
    title: '',
    description: '',
    uploaded: null,
    saved: false,
  };
  destinationSurveyMedia.push(entry);
  renderSurveyMediaEntries();
}

function renderSurveyMediaEntries() {
  const container = document.querySelector('#destination-survey-media');
  container.replaceChildren();
  for (const entry of destinationSurveyMedia) {
    const card = document.createElement('details');
    card.className = 'destination-survey-related-card';
    card.open = !entry.saved;
    const summary = document.createElement('summary');
    summary.textContent =
      entry.title ||
      entry.file?.name ||
      `${surveyLocales[destinationSurveyLanguage].media} #${entry.id}`;
    const fields = document.createElement('div');
    fields.className = 'destination-survey-media-fields';
    const fileLabel = document.createElement('label');
    fileLabel.className = 'destination-survey-field';
    const fileText = document.createElement('span');
    fileText.textContent =
      destinationSurveyLanguage === 'en'
        ? 'Image, video or audio file'
        : destinationSurveyLanguage === 'lo'
          ? 'ໄຟລ໌ຮູບພາບ, ວິດີໂອ ຫຼື ສຽງ'
          : 'Tệp ảnh, video hoặc audio';
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*,video/*,audio/*';
    fileInput.disabled = entry.saved || Boolean(entry.uploaded);
    fileInput.addEventListener('change', () => {
      entry.file = fileInput.files?.[0] || null;
      summary.textContent =
        entry.title || entry.file?.name || summary.textContent;
    });
    fileLabel.append(fileText, fileInput);
    const titleLabel = document.createElement('label');
    titleLabel.className = 'destination-survey-field';
    const titleText = document.createElement('span');
    titleText.textContent =
      destinationSurveyLanguage === 'en'
        ? 'Title'
        : destinationSurveyLanguage === 'lo'
          ? 'ຫົວຂໍ້'
          : 'Tiêu đề';
    const titleInput = document.createElement('input');
    titleInput.value = entry.title;
    titleInput.disabled = entry.saved;
    titleInput.addEventListener('input', () => {
      entry.title = titleInput.value;
      summary.textContent =
        titleInput.value || entry.file?.name || summary.textContent;
    });
    titleLabel.append(titleText, titleInput);
    const descriptionLabel = document.createElement('label');
    descriptionLabel.className = 'destination-survey-field';
    const descriptionText = document.createElement('span');
    descriptionText.textContent =
      destinationSurveyLanguage === 'en'
        ? 'Description'
        : destinationSurveyLanguage === 'lo'
          ? 'ລາຍລະອຽດ'
          : 'Mô tả';
    const descriptionInput = document.createElement('textarea');
    descriptionInput.rows = 3;
    descriptionInput.value = entry.description;
    descriptionInput.disabled = entry.saved;
    descriptionInput.addEventListener('input', () => {
      entry.description = descriptionInput.value;
      descriptionInput.style.height = 'auto';
      descriptionInput.style.height = `${descriptionInput.scrollHeight}px`;
    });
    descriptionLabel.append(descriptionText, descriptionInput);
    fields.append(fileLabel, titleLabel, descriptionLabel);
    card.append(summary, fields);
    if (!entry.saved) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'button-secondary destination-survey-remove';
      remove.textContent = surveyLocales[destinationSurveyLanguage].remove;
      remove.addEventListener('click', () => {
        destinationSurveyMedia = destinationSurveyMedia.filter(
          (item) => item.id !== entry.id,
        );
        renderSurveyMediaEntries();
      });
      card.append(remove);
    }
    container.append(card);
  }
}

function updateSurveyLocaleCopy() {
  const copy = surveyLocales[destinationSurveyLanguage];
  const isFestival = activeSurveyType === 'festival';
  document.querySelector('#destination-survey-kicker').textContent = isFestival
    ? copy.festivalKicker
    : copy.destinationKicker;
  document.querySelector('#destination-survey-title').textContent = isFestival
    ? copy.festivalTitle
    : copy.title;
  document.querySelector('.destination-survey-intro').textContent = isFestival
    ? copy.festivalIntro
    : copy.intro;
  destinationSurveySave.textContent = isFestival
    ? copy.festivalSave
    : copy.save;
  document.querySelector(
    '[data-destination-survey-close]:not(.database-dialog-close)',
  ).textContent = copy.cancel;
  document.querySelector('#destination-survey-add-media').textContent =
    `+ ${copy.addMedia}`;
  document.querySelector('.destination-survey-storage > span').textContent =
    copy.storage;
  document.querySelector(
    '#destination-survey-storage option[value="drive"]',
  ).textContent = copy.drive;
  document.querySelector(
    '#destination-survey-storage option[value="local"]',
  ).textContent = copy.local;
  for (const [key, label] of Object.entries({
    destination: copy.destination,
    artifacts: copy.artifacts,
    amenities: copy.amenities,
    figures: copy.figures,
    media: copy.media,
  })) {
    const tab = document.querySelector(`[data-survey-tab="${key}"]`);
    const availableInFestivalForm = key === 'destination' || key === 'media';
    tab.hidden = isFestival && !availableInFestivalForm;
    tab.textContent =
      key === 'destination' && isFestival ? copy.festival : label;
    const intro = document.querySelector(
      `[data-survey-panel="${key}"] > .destination-survey-intro`,
    );
    if (intro) {
      intro.textContent =
        key === 'media' && isFestival
          ? copy.festivalMediaIntro
          : surveyPanelIntros[destinationSurveyLanguage][key];
    }
    const addButton = document.querySelector(
      `[data-add-survey-record="${key}"]`,
    );
    if (addButton) addButton.textContent = `+ ${copy.addRecord[key]}`;
  }
  document.querySelectorAll('[data-survey-language]').forEach((button) => {
    const selected =
      button.dataset.surveyLanguage === destinationSurveyLanguage;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', String(selected));
  });
  renderDestinationSurvey();
  renderRelatedSurveyRows();
  renderSurveyMediaEntries();
}

async function loadSurveyTable(tableName, language) {
  const response = await fetch(
    `/api/admin/database-editor/tables/${encodeURIComponent(tableName)}?page=1&language=${encodeURIComponent(language)}`,
    { headers: { 'X-Admin-Request': '1' } },
  );
  if (response.status === 401) {
    redirectToAdminLogin();
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(
      Array.isArray(result.message)
        ? result.message.join(', ')
        : result.message || `Không thể tải cấu trúc bảng ${tableName}.`,
    );
  }
  return response.json();
}

async function loadDestinationSurveySchemas() {
  const tableNames = {
    destination: 'thuc_the_diem_den',
    artifacts: surveyTableConfig.artifacts.table,
    amenities: surveyTableConfig.amenities.table,
    figures: surveyTableConfig.figures.table,
  };
  for (const language of ['vi', 'en', 'lo']) {
    const results = await Promise.all(
      Object.entries(tableNames).map(async ([kind, tableName]) => [
        kind,
        await loadSurveyTable(tableName, language),
      ]),
    );
    for (const [kind, result] of results) {
      if (kind === 'destination') {
        destinationSurveyColumns[language] = result.columns;
      } else {
        relatedSurveyColumns[language][kind] = result.columns;
      }
    }
  }
}

async function loadFestivalSurveySchemas() {
  const results = await Promise.all(
    ['vi', 'en', 'lo'].map(async (language) => [
      language,
      await loadSurveyTable('vhttdl_le_hoi', language),
    ]),
  );
  for (const [language, result] of results) {
    festivalSurveyColumns[language] = result.columns;
  }
}

function selectSurveyTab(tab) {
  document.querySelectorAll('[data-survey-tab]').forEach((button) => {
    const selected = button.dataset.surveyTab === tab;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', String(selected));
  });
  document.querySelectorAll('[data-survey-panel]').forEach((panel) => {
    const selected = panel.dataset.surveyPanel === tab;
    panel.hidden = !selected;
    panel.classList.toggle('active', selected);
  });
}

async function openDestinationSurvey() {
  activeSurveyType = 'destination';
  destinationSurveyError.textContent = '';
  destinationSurveyProgress.textContent = '';
  destinationSurveyLoading.classList.remove('error');
  destinationSurveyLanguage =
    window.siteLanguage === 'en' || window.siteLanguage === 'lo'
      ? window.siteLanguage
      : 'vi';
  destinationSurveyValues = {};
  destinationSurveyEntries = { artifacts: [], amenities: [], figures: [] };
  destinationSurveyMedia = [];
  destinationSurveyPlace = null;
  destinationSurveySave.disabled = false;
  destinationSurveySave.textContent = surveyLocales.vi.save;
  destinationSurveyLoading.textContent =
    surveyLocales[destinationSurveyLanguage].loading;
  document.querySelector('#destination-survey-storage').value = 'drive';
  selectSurveyTab('destination');
  updateSurveyLocaleCopy();
  destinationSurveySave.disabled = true;
  destinationSurveyDialog.showModal();
  try {
    await loadDestinationSurveySchemas();
    renderDestinationSurvey();
    renderRelatedSurveyRows();
    destinationSurveySave.disabled = false;
    destinationSurveyLoading.textContent = destinationSurveyColumns.vi.length
      ? destinationSurveyLanguage === 'en'
        ? `Survey includes ${destinationSurveyColumns.en.length} destination fields and related forms.`
        : destinationSurveyLanguage === 'lo'
          ? `ແບບສຳຫຼວດມີ ${destinationSurveyColumns.lo.length} ຟິວ ແລະ ແບບຟອມທີ່ກ່ຽວຂ້ອງ.`
          : `Phiếu khảo sát có ${destinationSurveyColumns.vi.length} trường khu du lịch và các phiếu liên quan.`
      : 'Không tìm thấy trường dữ liệu khảo sát.';
  } catch (error) {
    destinationSurveyLoading.textContent = error.message;
    destinationSurveyLoading.classList.add('error');
  }
}

async function openFestivalSurvey() {
  activeSurveyType = 'festival';
  destinationSurveyError.textContent = '';
  destinationSurveyProgress.textContent = '';
  destinationSurveyLoading.classList.remove('error');
  destinationSurveyLanguage =
    window.siteLanguage === 'en' || window.siteLanguage === 'lo'
      ? window.siteLanguage
      : 'vi';
  destinationSurveyValues = {};
  destinationSurveyEntries = { artifacts: [], amenities: [], figures: [] };
  destinationSurveyMedia = [];
  destinationSurveyPlace = null;
  destinationSurveySave.textContent =
    surveyLocales[destinationSurveyLanguage].festivalSave;
  destinationSurveyLoading.textContent =
    surveyLocales[destinationSurveyLanguage].loading;
  document.querySelector('#destination-survey-storage').value = 'drive';
  selectSurveyTab('destination');
  updateSurveyLocaleCopy();
  destinationSurveySave.disabled = true;
  destinationSurveyDialog.showModal();
  try {
    await loadFestivalSurveySchemas();
    renderDestinationSurvey();
    destinationSurveySave.disabled = false;
    const fieldCount = getActiveSurveyColumns(destinationSurveyLanguage)
      .filter(isSurveyColumnEditable)
      .filter((column) => {
        const fieldLanguage = surveyFieldLanguage(column.columnName);
        return !fieldLanguage || fieldLanguage === destinationSurveyLanguage;
      }).length;
    destinationSurveyLoading.textContent =
      destinationSurveyLanguage === 'en'
        ? `Survey includes ${fieldCount} festival fields.`
        : destinationSurveyLanguage === 'lo'
          ? `ແບບສຳຫຼວດມີ ${fieldCount} ຟິວງານບຸນ.`
          : `Phiếu khảo sát có ${fieldCount} trường lễ hội.`;
  } catch (error) {
    destinationSurveyLoading.textContent = error.message;
    destinationSurveyLoading.classList.add('error');
  }
}

function parseSurveyControl(input) {
  const rawValue = input.value.trim();
  if (!rawValue) return undefined;
  const type = input.dataset.dataType;
  if (type === 'boolean') return rawValue === 'true';
  if (
    [
      'smallint',
      'integer',
      'bigint',
      'numeric',
      'decimal',
      'real',
      'double precision',
    ].includes(type)
  ) {
    const value = Number(rawValue);
    if (!Number.isFinite(value)) {
      throw new Error(
        `Giá trị số của "${surveyFieldLabel({ columnName: input.dataset.columnName })}" không hợp lệ.`,
      );
    }
    return value;
  }
  if (type === 'json' || type === 'jsonb' || type === 'array') {
    try {
      return JSON.parse(rawValue);
    } catch {
      throw new Error(
        `Dữ liệu JSON trong trường "${surveyFieldLabel({ columnName: input.dataset.columnName })}" không hợp lệ.`,
      );
    }
  }
  return rawValue;
}

function collectDestinationSurveyValues() {
  const values = {};
  for (const input of destinationSurveyFields.querySelectorAll(
    '[data-column-name]',
  )) {
    const value = parseSurveyControl(input);
    if (value !== undefined) values[input.dataset.columnName] = value;
  }
  for (const language of ['vi', 'en', 'lo']) {
    const columns = getActiveSurveyColumns(language);
    for (const column of columns) {
      const value = destinationSurveyValues[column.columnName];
      if (value === undefined || value === '') continue;
      const type = column.dataType.toLowerCase();
      if (type === 'boolean') values[column.columnName] = value === 'true';
      else if (
        [
          'smallint',
          'integer',
          'bigint',
          'numeric',
          'decimal',
          'real',
          'double precision',
        ].includes(type)
      ) {
        const numeric = Number(value);
        if (!Number.isFinite(numeric)) {
          throw new Error(
            `Giá trị số của "${surveyFieldLabel(column, language)}" không hợp lệ.`,
          );
        }
        values[column.columnName] = numeric;
      } else if (type === 'json' || type === 'jsonb' || type === 'array') {
        try {
          values[column.columnName] = JSON.parse(value);
        } catch {
          throw new Error(
            `Dữ liệu JSON của "${surveyFieldLabel(column, language)}" không hợp lệ.`,
          );
        }
      } else {
        values[column.columnName] = value;
      }
    }
  }
  return values;
}

async function createSurveyRecord(tableName, values) {
  const response = await fetch(
    `/api/admin/database-editor/tables/${encodeURIComponent(tableName)}`,
    {
      method: 'POST',
      headers: {
        'X-Admin-Request': '1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    },
  );
  if (response.status === 401) {
    redirectToAdminLogin();
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      Array.isArray(result.message)
        ? result.message.join(', ')
        : result.message || `Không thể lưu bảng ${tableName}.`,
    );
  }
  return result;
}

async function saveRelatedSurveyEntries() {
  const code =
    destinationSurveyPlace.ma_thuc_the ||
    destinationSurveyValues.ma_thuc_the ||
    '';
  for (const [kind, entries] of Object.entries(destinationSurveyEntries)) {
    const tableName = surveyTableConfig[kind].table;
    for (const entry of entries) {
      if (entry.saved) continue;
      const values = { ...entry.values };
      for (const [name, value] of Object.entries(values)) {
        const column = ['vi', 'en', 'lo']
          .flatMap((language) => relatedSurveyColumns[language][kind] || [])
          .find((item) => item.columnName === name);
        if (!column || value === '') {
          delete values[name];
          continue;
        }
        const type = column.dataType.toLowerCase();
        if (type === 'boolean') values[name] = value === 'true';
        else if (
          [
            'smallint',
            'integer',
            'bigint',
            'numeric',
            'decimal',
            'real',
            'double precision',
          ].includes(type)
        ) {
          const numeric = Number(value);
          if (!Number.isFinite(numeric)) {
            throw new Error(
              `Giá trị số trong phiếu ${surveyLocales[destinationSurveyLanguage][kind]} không hợp lệ.`,
            );
          }
          values[name] = numeric;
        } else if (type === 'json' || type === 'jsonb' || type === 'array') {
          try {
            values[name] = JSON.parse(value);
          } catch {
            throw new Error(
              `JSON trong phiếu ${surveyLocales[destinationSurveyLanguage][kind]} không hợp lệ.`,
            );
          }
        }
      }
      const hasValues = Object.keys(values).length > 0;
      if (!hasValues) {
        entry.saved = true;
        continue;
      }
      const columns = ['vi', 'en', 'lo'].flatMap(
        (language) => relatedSurveyColumns[language][kind] || [],
      );
      for (const column of columns) {
        if (
          column.columnName === 'ma_thuc_the' ||
          column.isNullable === 'YES' ||
          column.columnDefault ||
          column.isPrimaryKey ||
          column.isGenerated !== 'NEVER' ||
          column.isIdentity === 'YES' ||
          surveyFieldLanguage(column.columnName)
        ) {
          continue;
        }
        if (!Object.hasOwn(values, column.columnName)) {
          throw new Error(
            `Phiếu ${surveyLocales[destinationSurveyLanguage][kind]} còn thiếu "${surveyFieldLabel(column)}".`,
          );
        }
      }
      if (columns.some((column) => column.columnName === 'ma_thuc_the')) {
        values.ma_thuc_the = code;
      }
      await createSurveyRecord(tableName, values);
      entry.saved = true;
    }
  }
  renderRelatedSurveyRows();
}

async function saveSurveyMedia() {
  const targetType =
    activeSurveyType === 'festival' ? 'festival' : 'destination';
  for (const entry of destinationSurveyMedia) {
    if (entry.saved) continue;
    if (!entry.file && !entry.uploaded) {
      throw new Error('Chọn tệp ảnh, video hoặc audio cho từng phiếu media.');
    }
    if (!entry.uploaded) {
      const formData = new FormData();
      formData.append('file', entry.file);
      const params = new URLSearchParams({
        targetType,
        targetId: String(destinationSurveyPlace.id),
        storageProvider: entry.file.type.startsWith('image/')
          ? 'drive'
          : document.querySelector('#destination-survey-storage').value,
      });
      const uploadResponse = await fetch(`/api/media/upload?${params}`, {
        method: 'POST',
        headers: { 'X-Admin-Request': '1' },
        body: formData,
      });
      const uploaded = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok) {
        throw new Error(uploaded.message || 'Không thể tải tệp media lên.');
      }
      entry.uploaded = uploaded;
    }
    const mediaType =
      entry.uploaded.resourceType || entry.file?.type.split('/')[0] || '';
    if (!['image', 'audio', 'video'].includes(mediaType)) {
      throw new Error(
        `Không xác định được loại tệp của "${entry.file?.name || entry.title}".`,
      );
    }
    const mediaResponse = await fetch('/api/media', {
      method: 'POST',
      headers: {
        'X-Admin-Request': '1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetType,
        targetId: destinationSurveyPlace.id,
        loai_media: mediaType,
        tieu_de: entry.title || entry.file?.name || '',
        duong_dan_file: entry.uploaded.secureUrl || entry.uploaded.url,
        duong_dan_local: entry.uploaded.localUrl || null,
        mo_ta: entry.description || '',
        dinh_dang_file:
          entry.uploaded.format || entry.file?.name.split('.').pop() || '',
        kich_thuoc_file: entry.uploaded.bytes || entry.file?.size || 0,
        trang_thai: true,
      }),
    });
    const savedMedia = await mediaResponse.json().catch(() => ({}));
    if (!mediaResponse.ok) {
      throw new Error(
        savedMedia.message ||
          localizedTourismText(
            'Đã tải tệp nhưng không thể gắn vào nội dung.',
            'The file was uploaded but could not be attached to the record.',
            'ອັບໂຫຼດໄຟລ໌ແລ້ວ ແຕ່ບໍ່ສາມາດແນບກັບລາຍການໄດ້.',
          ),
      );
    }
    entry.saved = true;
  }
  renderSurveyMediaEntries();
}

async function submitDestinationSurvey(event) {
  event.preventDefault();
  destinationSurveyError.textContent = '';
  destinationSurveySave.disabled = true;
  try {
    const isFestival = activeSurveyType === 'festival';
    if (!destinationSurveyPlace) {
      const values = collectDestinationSurveyValues();
      const created = await createSurveyRecord(
        isFestival ? 'vhttdl_le_hoi' : 'thuc_the_diem_den',
        values,
      );
      if (!created.id) {
        throw new Error(
          isFestival
            ? 'Máy chủ chưa trả về mã lễ hội mới tạo.'
            : 'Máy chủ chưa trả về mã khu du lịch mới tạo.',
        );
      }
      destinationSurveyPlace = {
        id: created.id,
        ma_thuc_the: created.ma_thuc_the || values.ma_thuc_the,
      };
      destinationSurveyProgress.textContent = isFestival
        ? localizedTourismText(
            'Đã tạo lễ hội. Đang lưu media đính kèm...',
            'Festival created. Saving attached media...',
            'ສ້າງງານບຸນແລ້ວ. ກຳລັງບັນທຶກສື່ທີ່ແນບ...',
          )
        : `${surveyLocales[destinationSurveyLanguage].savingRelated} ${values.ten_tieng_viet || destinationSurveyPlace.ma_thuc_the}...`;
      destinationSurveySave.textContent = isFestival
        ? surveyLocales[destinationSurveyLanguage].festivalSave
        : surveyLocales[destinationSurveyLanguage].save;
    }
    if (isFestival) {
      await saveSurveyMedia();
      await loadTourismRows(1, '');
      destinationSurveyDialog.close();
      if (tourismState.page) {
        const festivalName = destinationSurveyValues.ten_le_hoi?.trim();
        setTourismNotice(
          localizedTourismText(
            festivalName ? `Đã tạo lễ hội ${festivalName}.` : 'Đã tạo lễ hội.',
            festivalName
              ? `Festival ${festivalName} created.`
              : 'Festival created.',
            festivalName
              ? `ສ້າງງານບຸນ ${festivalName} ແລ້ວ.`
              : 'ສ້າງງານບຸນແລ້ວ.',
          ),
        );
      }
      return;
    }
    await saveRelatedSurveyEntries();
    await saveSurveyMedia();
    const url = new URL(
      `/chi-tiet/${encodeURIComponent(destinationSurveyPlace.id)}?portal=admin`,
      window.location.origin,
    );
    url.searchParams.set('lang', window.siteLanguage || 'vi');
    location.href = url.href;
  } catch (error) {
    destinationSurveyError.textContent =
      error.message || 'Không thể lưu phiếu khảo sát.';
  } finally {
    destinationSurveySave.disabled = false;
  }
}

function tourismText(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function tourismCell(value) {
  const cell = document.createElement('td');
  cell.textContent = tourismText(value);
  cell.title = cell.textContent;
  return cell;
}

function setTourismNotice(message, isError = false) {
  tourismNotice.textContent = message;
  tourismNotice.classList.toggle('error', isError);
  tourismNotice.setAttribute('role', isError ? 'alert' : 'status');
  tourismNotice.setAttribute('aria-live', isError ? 'assertive' : 'polite');
}

function tourismRowAriaLabel(category, item) {
  const language = window.siteLanguage || 'vi';
  const name = tourismText(
    category === 'festivals' ? item.ten_le_hoi : item.ten_tieng_viet,
  );
  if (language === 'en') {
    if (category === 'best-times')
      return `Open visit season details for ${name}`;
    if (category === 'destinations')
      return `Open destination details for ${name}`;
    return `View festival details for ${name}`;
  }
  if (language === 'lo') {
    if (category === 'best-times') {
      return `ເປີດລາຍລະອຽດລະດູທ່ຽວຂອງ ${name}`;
    }
    if (category === 'destinations') {
      return `ເປີດລາຍລະອຽດຈຸດໝາຍ ${name}`;
    }
    return `ເບິ່ງລາຍລະອຽດງານບຸນ ${name}`;
  }
  if (category === 'best-times') return `Mở chi tiết mùa tham quan của ${name}`;
  if (category === 'destinations') return `Mở chi tiết điểm đến ${name}`;
  return `Xem chi tiết lễ hội ${name}`;
}

function renderTourismRows() {
  const page = tourismState.page;
  tourismColumnsElement.replaceChildren();
  tourismRows.replaceChildren();
  const columns = tourismColumns[tourismState.category];
  const header = document.createElement('tr');
  const selectionHeader = document.createElement('th');
  const selectPage = document.createElement('input');
  selectPage.type = 'checkbox';
  const selectableIds = (page?.rows || []).map((item) => String(item.id));
  selectPage.checked =
    selectableIds.length > 0 &&
    selectableIds.every((id) => tourismState.selectedIds.has(id));
  selectPage.indeterminate =
    selectableIds.some((id) => tourismState.selectedIds.has(id)) &&
    !selectPage.checked;
  selectPage.setAttribute(
    'aria-label',
    localizedTourismText(
      'Chọn tất cả bản ghi trên trang này',
      'Select all records on this page',
      'ເລືອກລາຍການທັງໝົດໃນໜ້ານີ້',
    ),
  );
  selectPage.dataset.selectTourismPage = 'true';
  selectionHeader.scope = 'col';
  selectionHeader.className = 'tourism-selection-cell';
  selectionHeader.append(selectPage);
  header.append(selectionHeader);
  for (const column of columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column.label;
    header.append(cell);
  }
  const actionHeader = document.createElement('th');
  actionHeader.scope = 'col';
  actionHeader.textContent =
    tourismState.category === 'best-times' ? 'Thao tác' : 'Chi tiết';
  header.append(actionHeader);
  tourismColumnsElement.append(header);

  if (!page?.rows.length) {
    const emptyRow = document.createElement('tr');
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = columns.length + 2;
    emptyCell.className = 'tourism-empty';
    emptyCell.textContent = tourismState.search
      ? 'Không tìm thấy bản ghi phù hợp.'
      : 'Danh mục này chưa có bản ghi.';
    emptyRow.append(emptyCell);
    tourismRows.append(emptyRow);
    return;
  }

  for (const item of page.rows) {
    const row = document.createElement('tr');
    row.className = 'tourism-data-row';
    if (tourismState.category === 'best-times') {
      row.classList.add('tourism-best-times-row');
    }
    row.dataset.recordId = String(item.id);
    row.tabIndex = 0;
    row.setAttribute(
      'aria-label',
      tourismRowAriaLabel(tourismState.category, item),
    );
    const selectionCell = document.createElement('td');
    const selection = document.createElement('input');
    selection.type = 'checkbox';
    selection.className = 'tourism-row-selection';
    selection.dataset.selectTourismId = String(item.id);
    selection.setAttribute(
      'aria-label',
      localizedTourismText(
        `Chọn ${item.ten_tieng_viet || item.ten_le_hoi || `mã ${item.id}`} để xuất Excel`,
        `Select ${item.ten_tieng_viet || item.ten_le_hoi || `record ${item.id}`} for Excel export`,
        `ເລືອກ ${item.ten_tieng_viet || item.ten_le_hoi || `ລະຫັດ ${item.id}`} ເພື່ອສົ່ງອອກ Excel`,
      ),
    );
    selection.checked = tourismState.selectedIds.has(String(item.id));
    selectionCell.className = 'tourism-selection-cell';
    selectionCell.append(selection);
    row.append(selectionCell);
    for (const column of columns) {
      if (column.key === 'trang_thai') {
        const statusCell = document.createElement('td');
        const badge = document.createElement('span');
        const active = item.trang_thai === true || item.trang_thai === 't';
        badge.className = `status${active ? '' : ' inactive'}`;
        badge.textContent = active ? 'Hoạt động' : 'Ngừng hoạt động';
        statusCell.append(badge);
        row.append(statusCell);
      } else if (
        tourismState.category === 'best-times' &&
        column.key === 'thoi_diem_tham_quan_dep_nhat'
      ) {
        const cell = tourismCell(
          item.thoi_diem_tham_quan_dep_nhat || 'Chưa cập nhật',
        );
        cell.classList.add('tourism-best-time-cell');
        row.append(cell);
      } else {
        row.append(tourismCell(item[column.key]));
      }
    }
    const actionCell = document.createElement('td');
    actionCell.className = 'tourism-row-action';
    if (tourismState.category === 'best-times') {
      actionCell.classList.add('tourism-best-time-actions');
      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'tourism-best-time-action';
      editButton.dataset.bestTimeAction = 'edit';
      editButton.dataset.recordId = String(item.id);
      editButton.textContent = item.thoi_diem_tham_quan_dep_nhat
        ? 'Sửa'
        : 'Thêm';
      actionCell.append(editButton);
      if (item.thoi_diem_tham_quan_dep_nhat) {
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'tourism-best-time-action danger';
        deleteButton.dataset.bestTimeAction = 'delete';
        deleteButton.dataset.recordId = String(item.id);
        deleteButton.textContent = 'Xóa';
        actionCell.append(deleteButton);
      }
    } else {
      const action = document.createElement('span');
      const isFolder =
        tourismState.category === 'destinations' &&
        tourismState.parentId === null &&
        ((item.parentId !== null && item.parentId !== undefined) ||
          Number(item.childCount) > 0);
      action.textContent = isFolder ? 'Mở thư mục →' : 'Xem chi tiết →';
      actionCell.append(action);
    }
    const isFolder =
      tourismState.category === 'destinations' &&
      tourismState.parentId === null &&
      ((item.parentId !== null && item.parentId !== undefined) ||
        Number(item.childCount) > 0);
    if (isFolder) {
      row.classList.add('tourism-folder-row');
      row.dataset.folderId = String(item.parentId ?? item.id);
      const nameCell = row.children[2];
      const folderIcon = document.createElement('span');
      folderIcon.className = 'tourism-folder-icon';
      folderIcon.setAttribute('aria-hidden', 'true');
      nameCell.prepend(folderIcon);
    }
    row.append(actionCell);
    tourismRows.append(row);
  }
}

function updateTourismControls() {
  const page = tourismState.page;
  addDestinationButton.hidden = tourismState.category !== 'destinations';
  addFestivalButton.hidden = tourismState.category !== 'festivals';
  const folderBack = document.querySelector('#tourism-folder-back');
  folderBack.hidden =
    tourismState.category !== 'destinations' || tourismState.parentId === null;
  document.querySelector('#tourism-list-title').textContent =
    tourismState.category === 'destinations' && tourismState.parent
      ? `Thư mục: ${tourismText(tourismState.parent.ten_tieng_viet)}`
      : tourismState.category === 'destinations'
        ? 'Danh sách điểm đến'
      : tourismState.category === 'best-times'
        ? 'Mùa tham quan theo địa điểm'
        : 'Danh sách lễ hội';
  document.querySelector('#tourism-list-count').textContent = page
    ? `${page.total.toLocaleString('vi-VN')} bản ghi`
    : '';
  document.querySelector('#tourism-page-label').textContent = page
    ? `Trang ${tourismState.pageNumber} · ${page.total.toLocaleString('vi-VN')} bản ghi`
    : '—';
  document.querySelector('#tourism-previous').disabled =
    tourismState.loading || !page || tourismState.pageNumber <= 1;
  document.querySelector('#tourism-next').disabled =
    tourismState.loading ||
    !page ||
    tourismState.pageNumber * tourismPageSize >= page.total;
  tourismExportSelectedButton.disabled =
    tourismState.loading || tourismState.selectedIds.size === 0;
  tourismExportSelectedButton.textContent = localizedTourismText(
    `Xuất mục đã chọn (${tourismState.selectedIds.size})`,
    `Export selected (${tourismState.selectedIds.size})`,
    `ສົ່ງອອກທີ່ເລືອກ (${tourismState.selectedIds.size})`,
  );
  document.querySelector('#tourism-selected-count').textContent = tourismState
    .selectedIds.size
    ? localizedTourismText(
        `Đã chọn ${tourismState.selectedIds.size} bản ghi`,
        `${tourismState.selectedIds.size} records selected`,
        `ເລືອກແລ້ວ ${tourismState.selectedIds.size} ລາຍການ`,
      )
    : '';
}

async function loadTourismRows(pageNumber = 1, search = tourismState.search) {
  const requestId = ++tourismState.requestId;
  tourismState.pageNumber = pageNumber;
  tourismState.search = search;
  tourismState.loading = true;
  tourismState.page = null;
  tourismSearch.value = search;
  setTourismNotice('Đang tải dữ liệu...');
  renderTourismRows();
  updateTourismControls();

  try {
    const query = new URLSearchParams({ page: String(pageNumber), q: search });
    if (tourismState.parentId !== null) {
      query.set('parentId', String(tourismState.parentId));
    }
    const response = await fetch(
      `/api/admin/tourism/${encodeURIComponent(tourismState.category)}?${query}`,
      { headers: { 'X-Admin-Request': '1' } },
    );
    if (response.status === 401) {
      redirectToAdminLogin();
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.message || 'Không thể tải danh sách.');
    }
    const result = await response.json();
    if (requestId === tourismState.requestId) {
      tourismState.page = result;
      tourismState.parent = result.parent;
      setTourismNotice('');
    }
  } catch (error) {
    if (requestId === tourismState.requestId) {
      setTourismNotice(error.message, true);
    }
  } finally {
    if (requestId === tourismState.requestId) {
      tourismState.loading = false;
      renderTourismRows();
      updateTourismControls();
    }
  }
}

function openFestivalDetails(recordId) {
  const festival = tourismState.page?.rows.find(
    (item) => String(item.id) === String(recordId),
  );
  if (!festival) return;
  const fields = [
    ['Tên lễ hội', festival.ten_le_hoi],
    ['Từ ngày', festival.tu_ngay],
    ['Đến ngày', festival.den_ngay],
    ['Xã, phường', festival.ten_xa_phuong],
    ['Địa điểm', festival.dia_diem],
    ['Quy mô', festival.quy_mo],
    ['Nội dung chính', festival.noi_dung_chinh],
  ];
  const list = document.querySelector('#festival-detail-fields');
  list.replaceChildren();
  for (const [label, value] of fields) {
    if (value === null || value === undefined || value === '') continue;
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = tourismText(value);
    list.append(term, description);
  }
  document.querySelector('#festival-detail-title').textContent = tourismText(
    festival.ten_le_hoi,
  );
  tourismDialog.showModal();
}

function openBestTimeEditor(recordId) {
  const place = tourismState.page?.rows.find(
    (item) => String(item.id) === String(recordId),
  );
  if (!place) return;
  editingBestTime = place;
  bestTimePlaceName.textContent = tourismText(place.ten_tieng_viet);
  bestTimeFormError.textContent = '';
  bestTimeValue.value = place.thoi_diem_tham_quan_dep_nhat || '';
  bestTimeDescription.value = place.mo_ta_thoi_diem_tham_quan || '';
  bestTimePhotoSpots.value = place.diem_chup_anh_dep || '';
  bestTimeSeasonalActivities.value = place.hoat_dong_theo_mua || '';
  bestTimeWeatherNotes.value = place.luu_y_thoi_tiet || '';
  document.querySelector('#best-time-dialog-title').textContent =
    bestTimeValue.value
      ? 'Sửa gợi ý mùa tham quan'
      : 'Thêm gợi ý mùa tham quan';
  bestTimeDialog.showModal();
  bestTimeValue.focus();
}

async function requestBestTimeChange(recordId, method, value) {
  const response = await fetch(
    `/api/admin/tourism/best-times/${encodeURIComponent(recordId)}`,
    {
      method,
      headers: {
        'X-Admin-Request': '1',
        ...(value === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(value === undefined ? {} : { body: JSON.stringify(value) }),
    },
  );
  if (response.status === 401) {
    redirectToAdminLogin();
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || 'Không thể cập nhật mùa tham quan.');
  }
}

async function saveBestTime(event) {
  event.preventDefault();
  if (!editingBestTime) return;
  const bestTime = bestTimeValue.value.trim();
  if (!bestTime) {
    bestTimeFormError.textContent = 'Hãy nhập thời điểm tham quan đẹp nhất.';
    bestTimeValue.focus();
    return;
  }

  bestTimeSaveButton.disabled = true;
  bestTimeFormError.textContent = '';
  try {
    await requestBestTimeChange(editingBestTime.id, 'PATCH', {
      bestTime,
      description: bestTimeDescription.value.trim(),
      photoSpots: bestTimePhotoSpots.value.trim(),
      seasonalActivities: bestTimeSeasonalActivities.value.trim(),
      weatherNotes: bestTimeWeatherNotes.value.trim(),
    });
    bestTimeDialog.close();
    await loadTourismRows(tourismState.pageNumber, tourismState.search);
    if (tourismState.page) {
      setTourismNotice('Đã lưu gợi ý mùa tham quan.');
    }
  } catch (error) {
    bestTimeFormError.textContent =
      error.message || 'Không thể lưu gợi ý mùa tham quan.';
  } finally {
    bestTimeSaveButton.disabled = false;
  }
}

async function deleteBestTime(recordId) {
  const place = tourismState.page?.rows.find(
    (item) => String(item.id) === String(recordId),
  );
  if (
    !place ||
    !confirm(
      localizedTourismText(
        `Xóa gợi ý mùa tham quan của "${place.ten_tieng_viet}"?`,
        `Delete the visit-season recommendation for "${place.ten_tieng_viet}"?`,
        `ລຶບຄຳແນະນຳລະດູທ່ຽວຂອງ "${place.ten_tieng_viet}" ບໍ?`,
      ),
    )
  ) {
    return;
  }

  try {
    await requestBestTimeChange(recordId, 'DELETE');
    await loadTourismRows(tourismState.pageNumber, tourismState.search);
    if (tourismState.page) {
      setTourismNotice(
        'Đã xóa gợi ý mùa tham quan. Địa điểm vẫn được giữ nguyên.',
      );
    }
  } catch (error) {
    setTourismNotice(
      error.message || 'Không thể xóa gợi ý mùa tham quan.',
      true,
    );
  }
}

async function downloadTourismExcel(url, fallbackName) {
  const response = await fetch(url, {
    headers: { 'X-Admin-Request': '1' },
  });
  if (response.status === 401) {
    redirectToAdminLogin();
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || 'Không thể tải tệp Excel.');
  }
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const filename = /filename="([^"]+)"/u.exec(disposition)?.[1] || fallbackName;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

async function importTourismExcel(file, mode) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mode', mode);
  const response = await fetch('/api/admin/tourism/excel/import', {
    method: 'POST',
    headers: { 'X-Admin-Request': '1' },
    body: formData,
  });
  if (response.status === 401) {
    redirectToAdminLogin();
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errors = Array.isArray(result.errors) ? result.errors.join('\n') : '';
    throw new Error(
      errors ||
        (Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể nhập dữ liệu Excel.'),
    );
  }
  const importedTables = (result.tables || [])
    .map((table) => `${table.tableName}: ${table.rowCount}`)
    .join(' · ');
  await loadTourismRows(1, '');
  const warnings = result.warnings?.length
    ? `\n${result.warnings.slice(0, 5).join('\n')}`
    : '';
  const hasDestinationRows = result.tables?.some(
    (table) => table.tableName === 'thuc_the_diem_den',
  );
  const importSummary = hasDestinationRows
    ? mode === 'update'
      ? localizedTourismText(
          `Đối chiếu hoàn tất: ${result.updatedDestinations ?? 0} điểm đã cập nhật, ${result.createdDestinations ?? 0} điểm mới.`,
          `Reconciliation complete: ${result.updatedDestinations ?? 0} destinations updated, ${result.createdDestinations ?? 0} new.`,
          `ກວດທຽບສຳເລັດ: ອັບເດດ ${result.updatedDestinations ?? 0} ຈຸດໝາຍ, ໃໝ່ ${result.createdDestinations ?? 0}.`,
        )
      : localizedTourismText(
          `Đã thêm ${result.createdDestinations ?? 0} điểm du lịch mới.`,
          `Added ${result.createdDestinations ?? 0} new destinations.`,
          `ເພີ່ມຈຸດໝາຍໃໝ່ ${result.createdDestinations ?? 0} ລາຍການ.`,
        )
    : surveyLocales[destinationSurveyLanguage].spreadsheetDone;
  setTourismNotice(
    `${importSummary} ${result.totalRows} bản ghi${importedTables ? ` (${importedTables})` : ''}.${warnings}`,
    Boolean(result.warnings?.length),
  );
}

document.querySelectorAll('[data-tourism-category]').forEach((button) => {
  button.addEventListener('click', () => {
    const reviewPanel = document.querySelector('#area-manager-review-panel');
    const tourismPanel = document.querySelector('#tourism');
    tourismState.selectedIds.clear();
    document.querySelectorAll('[data-tourism-category]').forEach((tab) => {
      const selected = tab === button;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    if (button.dataset.tourismCategory === 'area-manager-review') {
      tourismPanel.classList.add('show-area-manager-review');
      reviewPanel.hidden = false;
      void loadAreaManagerProposals();
      return;
    }
    tourismPanel.classList.remove('show-area-manager-review');
    reviewPanel.hidden = true;
    tourismState.category = button.dataset.tourismCategory;
    tourismState.parentId = null;
    tourismState.parent = null;
    void loadTourismRows(1, '');
  });
});

reviewStatus?.addEventListener('change', () => {
  void loadAreaManagerProposals();
});

void refreshReviewPendingBadge();
window.setInterval(() => {
  if (!document.hidden) void refreshReviewPendingBadge();
}, 30_000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void refreshReviewPendingBadge();
});

tourismExportSelectedButton.addEventListener('click', () => {
  if (!tourismState.selectedIds.size) return;
  const url = new URL(
    `/api/admin/tourism/excel/export/${encodeURIComponent(tourismState.category)}`,
    window.location.origin,
  );
  url.searchParams.set('ids', [...tourismState.selectedIds].join(','));
  void downloadTourismExcel(
    url.href,
    `du-lieu-${tourismState.category}-da-chon.xlsx`,
  ).catch((error) => setTourismNotice(error.message, true));
});

addDestinationButton.addEventListener('click', () => {
  void openDestinationSurvey();
});

addFestivalButton.addEventListener('click', () => {
  void openFestivalSurvey();
});

document.querySelectorAll('[data-survey-language]').forEach((button) => {
  button.addEventListener('click', () => {
    destinationSurveyLanguage = button.dataset.surveyLanguage;
    updateSurveyLocaleCopy();
  });
});

document.querySelectorAll('[data-survey-tab]').forEach((button) => {
  button.addEventListener('click', () => {
    selectSurveyTab(button.dataset.surveyTab);
  });
});

document.querySelectorAll('[data-add-survey-record]').forEach((button) => {
  button.addEventListener('click', () => {
    const kind = button.dataset.addSurveyRecord;
    destinationSurveyEntries[kind].push({
      id: nextSurveyEntryId++,
      values: {},
      saved: false,
    });
    selectSurveyTab(kind);
    renderRelatedSurveyRows();
  });
});

document
  .querySelector('#destination-survey-add-media')
  .addEventListener('click', () => {
    createSurveyMediaEntry();
    selectSurveyTab('media');
  });

destinationSurveyForm.addEventListener('submit', (event) => {
  void submitDestinationSurvey(event);
});

document
  .querySelector('#tourism-excel-template')
  .addEventListener('click', () => {
    void downloadTourismExcel(
      '/api/admin/tourism/excel/template',
      'mau-nhap-du-lich-nghe-an.xlsx',
    ).catch((error) => setTourismNotice(error.message, true));
  });

document
  .querySelector('#tourism-excel-export')
  .addEventListener('click', () => {
    void downloadTourismExcel(
      `/api/admin/tourism/excel/export/${encodeURIComponent(tourismState.category)}`,
      `du-lieu-${tourismState.category}.xlsx`,
    ).catch((error) => setTourismNotice(error.message, true));
  });

const tourismExcelImportInput = document.querySelector('#tourism-excel-import');
let tourismExcelImportMode = 'add';
document.querySelector('#tourism-actions-summary').textContent =
  localizedTourismText('Các chức năng', 'Actions', 'ຟັງຊັນ');
addDestinationButton.textContent = localizedTourismText(
  '+ Thêm khu du lịch',
  '+ Add destination',
  '+ ເພີ່ມແຫຼ່ງທ່ອງທ່ຽວ',
);
addFestivalButton.textContent = localizedTourismText(
  '+ Thêm lễ hội',
  '+ Add festival',
  '+ ເພີ່ມງານບຸນ',
);
document.querySelector('#tourism-excel-template').textContent =
  localizedTourismText('Mẫu Excel chuẩn', 'Excel template', 'ແມ່ແບບ Excel');
document.querySelector('#tourism-excel-export').textContent =
  localizedTourismText('Xuất Excel', 'Export Excel', 'ສົ່ງອອກ Excel');
tourismExcelAddButton.textContent = localizedTourismText(
  'Thêm bằng Excel',
  'Add with Excel',
  'ເພີ່ມດ້ວຍ Excel',
);
tourismExcelUpdateButton.textContent = localizedTourismText(
  'Cập nhật Excel',
  'Update with Excel',
  'ອັບເດດດ້ວຍ Excel',
);
tourismExcelAddButton.addEventListener('click', () => {
  tourismExcelImportMode = 'add';
  tourismExcelImportInput.click();
});
tourismExcelUpdateButton.addEventListener('click', () => {
  tourismExcelImportMode = 'update';
  tourismExcelImportInput.click();
});
tourismExcelImportInput.addEventListener('change', () => {
  const file = tourismExcelImportInput.files?.[0];
  if (!file) return;
  void importTourismExcel(file, tourismExcelImportMode)
    .catch((error) => setTourismNotice(error.message, true))
    .finally(() => {
      tourismExcelImportInput.value = '';
    });
});

document
  .querySelectorAll('[data-destination-survey-close]')
  .forEach((button) => {
    button.addEventListener('click', () => {
      const hasPendingSurvey =
        Object.values(destinationSurveyEntries).some((entries) =>
          entries.some((entry) => !entry.saved),
        ) || destinationSurveyMedia.some((entry) => !entry.saved);
      if (
        destinationSurveyPlace &&
        hasPendingSurvey &&
        !confirm(
          localizedTourismText(
            activeSurveyType === 'festival'
              ? 'Đã tạo lễ hội nhưng còn media chưa lưu. Bạn có muốn đóng không?'
              : 'Đã tạo điểm đến nhưng còn phiếu chưa lưu. Bạn có muốn đóng không?',
            activeSurveyType === 'festival'
              ? 'The festival has been created, but some media is unsaved. Close anyway?'
              : 'The destination has been created, but some forms are unsaved. Close anyway?',
            activeSurveyType === 'festival'
              ? 'ສ້າງງານບຸນແລ້ວ ແຕ່ຍັງມີສື່ທີ່ບໍ່ໄດ້ບັນທຶກ. ຕ້ອງການປິດບໍ?'
              : 'ສ້າງຈຸດໝາຍແລ້ວ ແຕ່ຍັງມີແບບຟອມທີ່ບໍ່ໄດ້ບັນທຶກ. ຕ້ອງການປິດບໍ?',
          ),
        )
      ) {
        return;
      }
      destinationSurveyDialog.close();
    });
  });

document
  .querySelector('#tourism-search-form')
  .addEventListener('submit', (event) => {
    event.preventDefault();
    void loadTourismRows(1, tourismSearch.value.trim());
  });

function openTourismRow(row) {
  if (tourismState.category === 'destinations') {
    const item = tourismState.page?.rows.find(
      (record) => String(record.id) === row.dataset.recordId,
    );
    if (
      tourismState.parentId === null &&
      item &&
      ((item.parentId !== null && item.parentId !== undefined) ||
        Number(item.childCount) > 0)
    ) {
      tourismState.parentId = Number(item.parentId ?? item.id);
      tourismState.parent = null;
      void loadTourismRows(1, '');
      return;
    }
    const url = new URL(
      `/chi-tiet/${encodeURIComponent(row.dataset.recordId)}?portal=admin`,
      window.location.origin,
    );
    url.searchParams.set('lang', window.siteLanguage || 'vi');
    location.href = url.href;
    return;
  }
  if (tourismState.category === 'best-times') {
    const url = new URL(
      `/mua-tham-quan/${encodeURIComponent(row.dataset.recordId)}`,
      location.origin,
    );
    url.searchParams.set('lang', window.siteLanguage || 'vi');
    location.href = url.href;
    return;
  }
  if (tourismState.category === 'festivals') {
    openFestivalDetails(row.dataset.recordId);
  }
}

tourismRows.addEventListener('click', (event) => {
  if (event.target.closest('.tourism-row-selection')) return;
  const action = event.target.closest('[data-best-time-action]');
  if (action) {
    if (action.dataset.bestTimeAction === 'edit') {
      openBestTimeEditor(action.dataset.recordId);
    } else if (action.dataset.bestTimeAction === 'delete') {
      void deleteBestTime(action.dataset.recordId);
    }
    return;
  }
  const row = event.target.closest('[data-record-id]');
  if (row) openTourismRow(row);
});

document.querySelector('#tourism-folder-back').addEventListener('click', () => {
  tourismState.parentId = null;
  tourismState.parent = null;
  void loadTourismRows(1, '');
});

tourismRows.addEventListener('change', (event) => {
  const checkbox = event.target.closest('[data-select-tourism-id]');
  if (!checkbox) return;
  const id = checkbox.dataset.selectTourismId;
  if (checkbox.checked) {
    if (tourismState.selectedIds.size >= 500) {
      checkbox.checked = false;
      setTourismNotice(
        localizedTourismText(
          'Có thể xuất tối đa 500 bản ghi mỗi lần.',
          'You can export up to 500 records at a time.',
          'ສາມາດສົ່ງອອກໄດ້ສູງສຸດ 500 ລາຍການຕໍ່ຄັ້ງ.',
        ),
        true,
      );
      return;
    }
    tourismState.selectedIds.add(id);
  } else {
    tourismState.selectedIds.delete(id);
  }
  renderTourismRows();
  updateTourismControls();
});

tourismColumnsElement.addEventListener('change', (event) => {
  if (!event.target.matches('[data-select-tourism-page]')) return;
  for (const item of tourismState.page?.rows || []) {
    const id = String(item.id);
    if (event.target.checked) {
      if (
        tourismState.selectedIds.size >= 500 &&
        !tourismState.selectedIds.has(id)
      ) {
        event.target.checked = false;
        setTourismNotice(
          localizedTourismText(
            'Có thể xuất tối đa 500 bản ghi mỗi lần.',
            'You can export up to 500 records at a time.',
            'ສາມາດສົ່ງອອກໄດ້ສູງສຸດ 500 ລາຍການຕໍ່ຄັ້ງ.',
          ),
          true,
        );
        break;
      }
      tourismState.selectedIds.add(id);
    } else {
      tourismState.selectedIds.delete(id);
    }
  }
  renderTourismRows();
  updateTourismControls();
});

tourismRows.addEventListener('keydown', (event) => {
  if (event.target.closest('button, a, input, select, textarea')) return;
  const row = event.target.closest('[data-record-id]');
  if (row && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    openTourismRow(row);
  }
});

document.querySelector('#tourism-previous').addEventListener('click', () => {
  if (tourismState.pageNumber > 1) {
    void loadTourismRows(tourismState.pageNumber - 1);
  }
});

document.querySelector('#tourism-next').addEventListener('click', () => {
  if (
    tourismState.page &&
    tourismState.pageNumber * tourismPageSize < tourismState.page.total
  ) {
    void loadTourismRows(tourismState.pageNumber + 1);
  }
});

document.querySelectorAll('[data-festival-dialog-close]').forEach((button) => {
  button.addEventListener('click', () => tourismDialog.close());
});

bestTimeForm.addEventListener('submit', (event) => {
  void saveBestTime(event);
});

document.querySelectorAll('[data-best-time-dialog-close]').forEach((button) => {
  button.addEventListener('click', () => bestTimeDialog.close());
});

document.querySelector('[data-tab="tourism"]').addEventListener('click', () => {
  if (!tourismState.page && !tourismState.loading) {
    void loadTourismRows();
  }
});

function openAreaManagerReviewFromHash() {
  if (window.location.hash !== '#area-manager-review') return;
  document.querySelector('[data-tab="tourism"]')?.click();
  document
    .querySelector('[data-tourism-category="area-manager-review"]')
    ?.click();
  document.querySelector('#tourism')?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}

openAreaManagerReviewFromHash();
window.addEventListener('hashchange', openAreaManagerReviewFromHash);
