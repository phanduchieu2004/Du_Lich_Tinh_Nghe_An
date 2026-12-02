const tourismState = {
  category: 'destinations',
  page: null,
  pageNumber: 1,
  search: '',
  loading: false,
  requestId: 0,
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
};

const tourismRows = document.querySelector('#tourism-rows');
const tourismColumnsElement = document.querySelector('#tourism-columns');
const tourismSearch = document.querySelector('#tourism-search');
const tourismNotice = document.querySelector('#tourism-notice');
const tourismDialog = document.querySelector('#festival-detail-dialog');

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
}

function renderTourismRows() {
  const page = tourismState.page;
  tourismColumnsElement.replaceChildren();
  tourismRows.replaceChildren();
  const columns = tourismColumns[tourismState.category];
  const header = document.createElement('tr');
  for (const column of columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column.label;
    header.append(cell);
  }
  const actionHeader = document.createElement('th');
  actionHeader.scope = 'col';
  actionHeader.textContent = 'Chi tiết';
  header.append(actionHeader);
  tourismColumnsElement.append(header);

  if (!page?.rows.length) {
    const emptyRow = document.createElement('tr');
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = columns.length + 1;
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
    row.dataset.recordId = String(item.id);
    row.tabIndex = 0;
    row.setAttribute(
      'aria-label',
      tourismState.category === 'destinations'
        ? `Mở chi tiết điểm đến ${tourismText(item.ten_tieng_viet)}`
        : `Xem chi tiết lễ hội ${tourismText(item.ten_le_hoi)}`,
    );
    for (const column of columns) {
      if (column.key === 'trang_thai') {
        const statusCell = document.createElement('td');
        const badge = document.createElement('span');
        const active = item.trang_thai === true || item.trang_thai === 't';
        badge.className = `status${active ? '' : ' inactive'}`;
        badge.textContent = active ? 'Hoạt động' : 'Ngừng hoạt động';
        statusCell.append(badge);
        row.append(statusCell);
      } else {
        row.append(tourismCell(item[column.key]));
      }
    }
    const actionCell = document.createElement('td');
    actionCell.className = 'tourism-row-action';
    const action = document.createElement('span');
    action.textContent = 'Xem chi tiết →';
    actionCell.append(action);
    row.append(actionCell);
    tourismRows.append(row);
  }
}

function updateTourismControls() {
  const page = tourismState.page;
  document.querySelector('#tourism-list-title').textContent =
    tourismState.category === 'destinations' ? 'Danh sách điểm đến' : 'Danh sách lễ hội';
  document.querySelector('#tourism-list-count').textContent = page
    ? `${page.total.toLocaleString('vi-VN')} bản ghi`
    : '';
  document.querySelector('#tourism-page-label').textContent = page
    ? `Trang ${tourismState.pageNumber} · ${page.total.toLocaleString('vi-VN')} bản ghi`
    : '—';
  document.querySelector('#tourism-previous').disabled =
    tourismState.loading || !page || tourismState.pageNumber <= 1;
  document.querySelector('#tourism-next').disabled =
    tourismState.loading || !page || tourismState.pageNumber * tourismPageSize >= page.total;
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
    const response = await fetch(
      `/api/admin/tourism/${encodeURIComponent(tourismState.category)}?${query}`,
      { headers: { 'X-Admin-Request': '1' } },
    );
    if (response.status === 401) {
      location.href = '/admin/login';
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.message || 'Không thể tải danh sách.');
    }
    const result = await response.json();
    if (requestId === tourismState.requestId) {
      tourismState.page = result;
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
  document.querySelector('#festival-detail-title').textContent =
    tourismText(festival.ten_le_hoi);
  tourismDialog.showModal();
}

document.querySelectorAll('[data-tourism-category]').forEach((button) => {
  button.addEventListener('click', () => {
    tourismState.category = button.dataset.tourismCategory;
    document.querySelectorAll('[data-tourism-category]').forEach((tab) => {
      const selected = tab === button;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
    void loadTourismRows(1, '');
  });
});

document.querySelector('#tourism-search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void loadTourismRows(1, tourismSearch.value.trim());
});

function openTourismRow(row) {
  if (tourismState.category === 'destinations') {
    const url = `/chi-tiet/${encodeURIComponent(row.dataset.recordId)}?portal=admin`;
    location.href = url;
    return;
  }
  openFestivalDetails(row.dataset.recordId);
}

tourismRows.addEventListener('click', (event) => {
  const row = event.target.closest('[data-record-id]');
  if (row) openTourismRow(row);
});

tourismRows.addEventListener('keydown', (event) => {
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
  if (tourismState.page &&
      tourismState.pageNumber * tourismPageSize < tourismState.page.total) {
    void loadTourismRows(tourismState.pageNumber + 1);
  }
});

document.querySelectorAll('[data-festival-dialog-close]').forEach((button) => {
  button.addEventListener('click', () => tourismDialog.close());
});

document.querySelector('[data-tab="tourism"]').addEventListener('click', () => {
  if (!tourismState.page && !tourismState.loading) {
    void loadTourismRows();
  }
});
