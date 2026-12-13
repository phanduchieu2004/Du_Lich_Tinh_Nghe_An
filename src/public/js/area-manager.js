(() => {
  const notice = document.querySelector('#area-manager-notice');
  const areaRows = document.querySelector('#manager-area-rows');
  const subareaRows = document.querySelector('#manager-subarea-rows');
  const showAllPlacesButton = document.querySelector(
    '#manager-places-show-all',
  );
  const selectedPlacesAreaLabel = document.querySelector(
    '#manager-places-area-filter',
  );
  const placeRows = document.querySelector('#manager-place-rows');
  const searchInput = document.querySelector('#manager-place-search');
  const managerTabButtons = document.querySelectorAll('[data-manager-tab]');
  const managerPanels = document.querySelectorAll('[data-manager-panel]');
  const managerContentTabButtons = document.querySelectorAll(
    '[data-manager-content-tab]',
  );
  const managerContentPanels = document.querySelectorAll(
    '[data-manager-content-panel]',
  );
  const managerAreaTabButtons = document.querySelectorAll(
    '[data-manager-area-tab]',
  );
  const managerAreaPanels = document.querySelectorAll(
    '[data-manager-area-panel]',
  );
  const proposalHistoryRows = document.querySelector(
    '#manager-proposal-history-rows',
  );
  const proposalHistoryNotice = document.querySelector(
    '#manager-proposal-history-notice',
  );
  const managerPermissions = new Set(
    document.body.dataset.managerPermissions.split(',').filter(Boolean),
  );
  const canManageAreas = managerPermissions.has('areas');
  const canManagePlaces = [
    'places',
    'content',
    'artifacts',
    'amenities',
    'figures',
    'media',
  ].some((permission) => managerPermissions.has(permission));
  const canManageSubordinates =
    document.body.dataset.managerCanManageSubordinates === 'true';
  const managerRegionId = document.body.dataset.managerRegionId;
  const siteLocale =
    window.siteLanguage === 'en'
      ? 'en-US'
      : window.siteLanguage === 'lo'
        ? 'lo-LA'
        : 'vi-VN';
  const numberFormatter = new Intl.NumberFormat(siteLocale);
  const canManageSubareas = canManagePlaces;
  const subordinateForm = document.querySelector('#manager-subordinate-form');
  const subordinateRows = document.querySelector('#manager-subordinate-rows');
  let areas = [];
  let places = [];
  let currentPage = 1;
  let totalPlaces = 0;
  let subordinatePage = 1;
  let subordinatePageSize = 10;
  let subordinateTotal = 0;
  let searchTimer;
  let isLoadingProposalHistory = false;

  const positionLabels = {
    region_manager: 'Trưởng khu vực',
    deputy: 'Phó khu vực',
    specialist: 'Cán bộ chuyên môn',
  };
  const permissionLabels = {
    areas: 'Khu vực phụ trách',
    places: 'Thông tin điểm đến',
    content: 'Nội dung chi tiết',
    artifacts: 'Hiện vật',
    amenities: 'Tiện ích',
    figures: 'Danh nhân',
    media: 'Ảnh, âm thanh và video',
  };
  const areaLevelLabels = {
    zone: 'Khu vực',
    'sub-zone': 'Khu vực con',
    point: 'Điểm đến',
  };
  let selectedPlacesAreaId = null;

  function safeText(value) {
    const element = document.createElement('span');
    element.textContent = value ?? '';
    return element.innerHTML;
  }

  function safeAttribute(value) {
    return safeText(value)
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function navigateToDetailRow(event) {
    const target = event.target;
    if (
      !(target instanceof Element) ||
      target.closest('a, button, input, select, textarea')
    ) {
      return;
    }
    const row = target.closest('tr[data-row-url]');
    if (row) location.assign(row.dataset.rowUrl);
  }

  function activateDetailRowWithKeyboard(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target;
    if (
      !(target instanceof Element) ||
      target.closest('a, button, input, select, textarea')
    ) {
      return;
    }
    const row = target.closest('tr[data-row-url]');
    if (!row) return;
    event.preventDefault();
    location.assign(row.dataset.rowUrl);
  }

  function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.classList.toggle('error', isError);
  }

  async function api(path, options = {}) {
    const headers = {
      'X-Area-Manager-Request': '1',
      ...options.headers,
    };
    if (options.body) headers['Content-Type'] = 'application/json';
    const url = new URL(`/api/area-manager${path}`, window.location.origin);
    url.searchParams.set(
      'lang',
      ['en', 'lo'].includes(window.siteLanguage) ? window.siteLanguage : 'vi',
    );
    const response = await fetch(`${url.pathname}${url.search}`, {
      ...options,
      headers,
    });
    if (response.status === 401) {
      location.assign('/khu-vuc/dang-nhap');
      throw new Error('Phiên đăng nhập đã hết hạn.');
    }
    const result = response.status === 204 ? null : await response.json();
    if (!response.ok) {
      throw new Error(
        Array.isArray(result?.message)
          ? result.message.join(', ')
          : result?.message || 'Thao tác thất bại.',
      );
    }
    return result;
  }

  function renderAreas() {
    document.querySelector('#manager-area-count').textContent =
      numberFormatter.format(areas.length);
    const assignedArea =
      areas.find((area) => String(area.id) === managerRegionId) || areas[0];
    const assignedAreaUrl = assignedArea
      ? `/chi-tiet/${encodeURIComponent(assignedArea.id)}?portal=area-manager`
      : '';
    areaRows.innerHTML = assignedArea
      ? `<tr>
          <td><a class="manager-area-detail-link" href="${safeAttribute(assignedAreaUrl)}">${safeText(assignedArea.name)}</a></td>
          <td>${safeText(assignedArea.code)}</td>
          <td>${safeText(areaLevelLabels[assignedArea.level] || assignedArea.level)}</td>
          <td>${safeText(assignedArea.category || '—')}</td>
          <td><span class="status ${assignedArea.isActive ? 'active' : 'inactive'}">${assignedArea.isActive ? 'Hoạt động' : 'Đã ngừng'}</span></td>
        </tr>`
      : '<tr><td colspan="5">Chưa có khu vực được giao.</td></tr>';
    const assignedAreaRow = areaRows.querySelector('tr');
    if (assignedArea && assignedAreaRow) {
      assignedAreaRow.dataset.rowUrl = assignedAreaUrl;
      assignedAreaRow.tabIndex = 0;
      assignedAreaRow.setAttribute(
        'aria-label',
        `Mở chi tiết khu vực ${assignedArea.name}`,
      );
    }

    const subareas = assignedArea ? getAreaDescendants(assignedArea) : [];
    if (subareaRows) {
      subareaRows.innerHTML = subareas.length
        ? subareas
            .map(
              (area) => `
          <tr data-area-id="${safeAttribute(area.id)}" tabindex="0" aria-label="Xem điểm đến thuộc ${safeAttribute(area.name)}">
            <td>${'&nbsp;'.repeat(Math.min(Math.max(1, area.depth - assignedArea.depth) * 4, 24))}${safeText(area.name)}</td>
            <td>${safeText(area.code)}</td>
            <td>${safeText(areaLevelLabels[area.level] || area.level)}</td>
            <td>${safeText(area.parentName || '—')}</td>
            <td><span class="status ${area.isActive ? 'active' : 'inactive'}">${area.isActive ? 'Hoạt động' : 'Đã ngừng'}</span></td>
            <td class="actions">
              <button type="button" class="button-secondary" data-filter-area="${safeAttribute(area.id)}">Xem điểm đến</button>
            </td>
          </tr>`,
            )
            .join('')
        : '<tr><td colspan="6">Chưa có khu vực con trong phạm vi được giao.</td></tr>';
      document.querySelector('#manager-subarea-table').hidden =
        !canManageSubareas;
    }

    if (assignedArea && showAllPlacesButton) {
      showAllPlacesButton.hidden = !selectedPlacesAreaId;
    }
    if (selectedPlacesAreaLabel) {
      const selectedArea = areas.find(
        (area) => String(area.id) === String(selectedPlacesAreaId),
      );
      selectedPlacesAreaLabel.textContent = selectedArea
        ? `Đang lọc theo khu vực: ${selectedArea.name}`
        : 'Đang hiển thị tất cả điểm đến trong khu vực được giao.';
    }
  }

  function getAreaDescendants(parentArea) {
    const descendants = [];
    const visited = new Set([String(parentArea.id)]);
    const parentCodes = new Set([parentArea.code]);
    let foundChild = true;
    while (foundChild) {
      foundChild = false;
      for (const area of areas) {
        if (!visited.has(String(area.id)) && parentCodes.has(area.parentCode)) {
          visited.add(String(area.id));
          parentCodes.add(area.code);
          descendants.push(area);
          foundChild = true;
        }
      }
    }
    return descendants;
  }

  function renderPlaces() {
    document.querySelector('#manager-place-count').textContent =
      numberFormatter.format(totalPlaces);
    placeRows.innerHTML = places
      .map(
        (place) => `
    <tr data-row-url="/chi-tiet/${encodeURIComponent(place.id)}?portal=area-manager" tabindex="0" aria-label="Mở chi tiết điểm đến ${safeAttribute(place.name)}">
      <td><a class="manager-area-detail-link" href="/chi-tiet/${encodeURIComponent(place.id)}?portal=area-manager">${safeText(place.name)}</a></td>
      <td>${safeText(place.code)}</td>
      <td>${safeText(place.areaName || '—')}</td>
      <td>${safeText(place.category || place.level || '—')}</td>
      <td><span class="status ${place.isActive ? 'active' : 'inactive'}">${place.isActive ? 'Hoạt động' : 'Đã ngừng'}</span></td>
    </tr>`,
      )
      .join('');
    const pageCount = Math.max(1, Math.ceil(totalPlaces / 50));
    document.querySelector('#manager-places-page').textContent =
      `Trang ${currentPage} / ${pageCount} · ${totalPlaces} điểm đến`;
    document.querySelector('#manager-places-prev').disabled = currentPage <= 1;
    document.querySelector('#manager-places-next').disabled =
      currentPage >= pageCount;
  }

  function renderSubordinates(accounts) {
    subordinateRows.innerHTML = accounts
      .map(
        (account) => `
    <tr>
        <td>${safeText(account.displayName || account.email.split('@')[0])}</td>
      <td>${safeText(account.email)}</td>
      <td>${safeText(positionLabels[account.position] || account.position)}</td>
      <td>${safeText(account.permissions.map((permission) => permissionLabels[permission] || permission).join(', '))}</td>
      <td><span class="status ${account.isActive ? 'active' : 'inactive'}">${account.isActive ? 'Hoạt động' : 'Đã khóa'}</span></td>
      <td class="actions">${account.isActive ? `<button type="button" class="button-secondary" data-deactivate-subordinate="${account.id}">Khóa</button>` : '—'}</td>
    </tr>`,
      )
      .join('');
    const pageCount = Math.max(
      1,
      Math.ceil(subordinateTotal / subordinatePageSize),
    );
    document.querySelector('#manager-subordinates-page').textContent =
      `Trang ${subordinatePage} / ${pageCount} · ${subordinateTotal} tài khoản`;
    document.querySelector('#manager-subordinates-prev').disabled =
      subordinatePage <= 1;
    document.querySelector('#manager-subordinates-next').disabled =
      subordinatePage >= pageCount;
  }

  function selectManagerTab(tabName) {
    for (const button of managerTabButtons) {
      const isActive = button.dataset.managerTab === tabName;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-selected', String(isActive));
    }
    for (const panel of managerPanels) {
      const isActive = panel.dataset.managerPanel === tabName;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    }
    if (
      tabName === 'areas' &&
      document.querySelector('[data-manager-area-tab="history"].active')
    ) {
      void loadProposalHistory();
    }
  }

  function selectManagerContentTab(tabName) {
    for (const button of managerContentTabButtons) {
      const isActive = button.dataset.managerContentTab === tabName;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-selected', String(isActive));
    }
    for (const panel of managerContentPanels) {
      const isActive = panel.dataset.managerContentPanel === tabName;
      panel.hidden = !isActive;
    }
  }

  function selectManagerAreaTab(tabName) {
    for (const button of managerAreaTabButtons) {
      const isActive = button.dataset.managerAreaTab === tabName;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-selected', String(isActive));
    }
    for (const panel of managerAreaPanels) {
      const isActive = panel.dataset.managerAreaPanel === tabName;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    }
    if (tabName === 'history') void loadProposalHistory();
  }

  const requestedManagerTab =
    window.location.hash === '#manager-places-panel'
      ? 'places'
      : window.location.hash === '#manager-areas-panel'
        ? 'areas'
        : window.location.hash === '#manager-accounts-panel'
          ? 'accounts'
          : null;
  const defaultManagerTab = document.body.dataset.managerDefaultTab;
  const initialManagerTab =
    requestedManagerTab &&
    Array.from(managerTabButtons).some(
      (button) =>
        button.dataset.managerTab === requestedManagerTab && !button.hidden,
    )
      ? requestedManagerTab
      : defaultManagerTab;
  if (initialManagerTab) {
    selectManagerTab(initialManagerTab);
  }
  if (requestedManagerTab && initialManagerTab === requestedManagerTab) {
    document.querySelector('#manager-workspace').scrollIntoView({
      block: 'start',
    });
  }

  managerTabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      selectManagerTab(button.dataset.managerTab);
    });
  });

  managerContentTabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      selectManagerContentTab(button.dataset.managerContentTab);
    });
  });

  managerAreaTabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      selectManagerAreaTab(button.dataset.managerAreaTab);
    });
  });

  document.querySelectorAll('[data-manager-open-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      const tabName = button.dataset.managerOpenTab;
      selectManagerTab(tabName);
      document.querySelector('#manager-workspace').scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  });

  document.querySelectorAll('[data-manager-nav-tab]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const tabName = link.dataset.managerNavTab;
      selectManagerTab(tabName);
      document.querySelector('#manager-workspace').scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  });

  async function loadAreas() {
    areas = await api('/areas');
    renderAreas();
  }

  function renderProposalHistory(proposals) {
    if (!proposalHistoryRows) return;
    if (!proposals.length) {
      proposalHistoryRows.innerHTML =
        '<tr><td colspan="6">Chưa có đề xuất chỉnh sửa.</td></tr>';
      return;
    }

    proposalHistoryRows.innerHTML = proposals
      .map((proposal) => {
        const detailUrl = `/chi-tiet/${encodeURIComponent(proposal.placeId)}?portal=area-manager`;
        const statusLabels = {
          pending: 'Chờ admin duyệt',
          approved: 'Đã duyệt',
          rejected: 'Đã từ chối',
        };
        const requestedAt = proposal.submittedAt
          ? new Date(proposal.submittedAt).toLocaleString(siteLocale)
          : '—';
        const reviewedAt = proposal.reviewedAt
          ? new Date(proposal.reviewedAt).toLocaleString(siteLocale)
          : '—';
        return `
          <tr data-row-url="${safeAttribute(detailUrl)}" tabindex="0" aria-label="Mở đề xuất ${safeAttribute(proposal.placeName)}">
            <td><a class="manager-area-detail-link" href="${safeAttribute(detailUrl)}">${safeText(proposal.placeName)}</a></td>
            <td>${safeText(requestedAt)}</td>
            <td><span class="manager-proposal-history-status is-${safeAttribute(proposal.status)}">${safeText(statusLabels[proposal.status] || proposal.status)}</span></td>
            <td>${safeText(proposal.reviewerName || proposal.reviewedBy || '—')}</td>
            <td>${safeText(reviewedAt)}</td>
            <td>${safeText(proposal.reviewNote || '—')}</td>
          </tr>`;
      })
      .join('');
  }

  async function loadProposalHistory() {
    if (!proposalHistoryRows || isLoadingProposalHistory) return;
    isLoadingProposalHistory = true;
    proposalHistoryNotice.classList.remove('error');
    proposalHistoryNotice.textContent = 'Đang tải lịch sử đề xuất...';
    try {
      const proposals = await api('/proposals');
      if (!Array.isArray(proposals)) {
        throw new Error('Dữ liệu lịch sử đề xuất không hợp lệ.');
      }
      renderProposalHistory(proposals);
      proposalHistoryNotice.textContent = '';
    } catch (error) {
      proposalHistoryNotice.classList.add('error');
      proposalHistoryNotice.textContent =
        error.message || 'Không thể tải lịch sử đề xuất.';
      proposalHistoryRows.innerHTML =
        '<tr><td colspan="6">Không thể tải lịch sử đề xuất.</td></tr>';
    } finally {
      isLoadingProposalHistory = false;
    }
  }

  async function loadSubordinates(page = subordinatePage) {
    const result = await api(`/accounts?page=${page}`);
    const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));
    if (result.page > pageCount) {
      return loadSubordinates(pageCount);
    }
    subordinatePage = result.page;
    subordinatePageSize = result.pageSize;
    subordinateTotal = result.total;
    renderSubordinates(result.rows);
  }

  async function loadPlaces(page = 1, areaId = selectedPlacesAreaId) {
    currentPage = page;
    selectedPlacesAreaId = areaId;
    const query = new URLSearchParams({
      page: String(page),
      q: searchInput.value.trim(),
    });
    if (areaId) query.set('areaId', String(areaId));
    const result = await api(`/places?${query}`);
    places = result.rows;
    totalPlaces = result.total;
    renderPlaces();
    renderAreas();
  }

  if (subareaRows) {
    subareaRows.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const filterButton = target.closest('[data-filter-area]');
      const row = target.closest('tr[data-area-id]');
      const areaId =
        filterButton?.dataset.filterArea ||
        (!target.closest('a, button, input, select, textarea')
          ? row?.dataset.areaId
          : undefined);
      if (!areaId) return;
      selectManagerContentTab('destinations');
      loadPlaces(1, areaId).catch((error) =>
        showNotice(error.message, true),
      );
    });

    subareaRows.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target;
      if (
        !(target instanceof Element) ||
        target.closest('a, button, input, select, textarea')
      ) {
        return;
      }
      const row = target.closest('tr[data-area-id]');
      if (!row) return;
      event.preventDefault();
      selectManagerContentTab('destinations');
      loadPlaces(1, row.dataset.areaId).catch((error) =>
        showNotice(error.message, true),
      );
    });
  }

  [areaRows, placeRows, proposalHistoryRows].forEach((rows) => {
    rows?.addEventListener('click', navigateToDetailRow);
    rows?.addEventListener('keydown', activateDetailRowWithKeyboard);
  });

  showAllPlacesButton?.addEventListener('click', () => {
    loadPlaces(1, null).catch((error) => showNotice(error.message, true));
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      loadPlaces(1).catch((error) => showNotice(error.message, true));
    }, 250);
  });

  document
    .querySelector('#manager-places-prev')
    .addEventListener('click', () => {
      if (currentPage > 1)
        loadPlaces(currentPage - 1).catch((error) =>
          showNotice(error.message, true),
        );
    });

  document
    .querySelector('#manager-places-next')
    .addEventListener('click', () => {
      if (currentPage * 50 < totalPlaces) {
        loadPlaces(currentPage + 1).catch((error) =>
          showNotice(error.message, true),
        );
      }
    });

  if (subordinateForm && subordinateRows) {
    subordinateForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(subordinateForm));
      values.permissions = Array.from(
        subordinateForm.querySelectorAll('input[name="permissions"]:checked'),
        (input) => input.value,
      );
      try {
        await api('/accounts', {
          method: 'POST',
          body: JSON.stringify(values),
        });
        subordinateForm.reset();
        await loadSubordinates(1);
        showNotice('Đã tạo tài khoản cấp dưới và giao quyền trong khu vực.');
      } catch (error) {
        showNotice(error.message, true);
      }
    });

    subordinateRows.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-deactivate-subordinate]');
      if (
        !button ||
        !confirm('Khóa tài khoản cấp dưới này và kết thúc các phiên đăng nhập?')
      ) {
        return;
      }
      try {
        await api(
          `/accounts/${encodeURIComponent(button.dataset.deactivateSubordinate)}`,
          {
            method: 'DELETE',
          },
        );
        await loadSubordinates();
        showNotice('Đã khóa tài khoản cấp dưới.');
      } catch (error) {
        showNotice(error.message, true);
      }
    });

    document
      .querySelector('#manager-subordinates-prev')
      .addEventListener('click', () => {
        if (subordinatePage > 1) {
          loadSubordinates(subordinatePage - 1).catch((error) =>
            showNotice(error.message, true),
          );
        }
      });

    document
      .querySelector('#manager-subordinates-next')
      .addEventListener('click', () => {
        if (subordinatePage * subordinatePageSize < subordinateTotal) {
          loadSubordinates(subordinatePage + 1).catch((error) =>
            showNotice(error.message, true),
          );
        }
      });
  }

  document
    .querySelector('#areaManagerLogoutButton')
    ?.addEventListener('click', async () => {
      try {
        await api('/logout', { method: 'POST' });
        location.assign('/khu-vuc/dang-nhap');
      } catch (error) {
        showNotice(error.message, true);
      }
    });

  const initialLoads = [];
  if (canManageAreas || canManagePlaces) initialLoads.push(loadAreas());
  if (canManagePlaces) initialLoads.push(loadPlaces());
  if (canManageSubordinates) initialLoads.push(loadSubordinates(1));
  Promise.all(initialLoads).catch((error) => showNotice(error.message, true));
})();
