(() => {
  const form = document.querySelector('#area-manager-account-form');
  const rows = document.querySelector('#area-manager-account-rows');
  const notice = document.querySelector('#area-manager-admin-notice');
  const regionSelect = form.elements.regionId;
  const pageLabel = document.querySelector('#area-manager-accounts-page');
  const previousPageButton = document.querySelector(
    '#area-manager-accounts-prev',
  );
  const nextPageButton = document.querySelector('#area-manager-accounts-next');
  let managers = [];
  let managerPage = 1;
  let managerPageSize = 10;
  let managerTotal = 0;

  const positionLabels = {
    region_manager: 'Trưởng khu vực',
    deputy: 'Phó khu vực',
    specialist: 'Cán bộ chuyên môn',
  };

  function escapeText(value) {
    const element = document.createElement('span');
    element.textContent = value ?? '';
    return element.innerHTML
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.classList.toggle('error', isError);
  }

  async function api(path, options = {}) {
    const headers = { 'X-Admin-Request': '1', ...options.headers };
    if (options.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(`/api/admin${path}`, { ...options, headers });
    if (response.status === 401) {
      location.assign('/admin/login');
      throw new Error('Phiên quản trị đã hết hạn.');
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

  function renderManagers() {
    rows.innerHTML = managers
      .map(
        (manager) => `
    <tr>
      <td><input type="text" maxlength="200" value="${escapeText(manager.displayName || '')}" placeholder="${escapeText(manager.email.split('@')[0])}" aria-label="Họ tên ${escapeText(manager.email)}" data-manager-display-name="${manager.id}"></td>
      <td>${escapeText(manager.email)}</td>
      <td>${escapeText(positionLabels[manager.position] || manager.position)}</td>
      <td>${escapeText(manager.regionName)}</td>
      <td>${escapeText(manager.regionCode)}</td>
      <td><span class="status ${manager.isActive ? '' : 'inactive'}">${manager.isActive ? 'Hoạt động' : 'Đã khóa'}</span></td>
      <td class="actions"><button type="button" class="button-secondary" data-save-manager-name="${manager.id}">Lưu tên</button> ${manager.isActive ? `<button type="button" class="button-secondary" data-deactivate-manager="${manager.id}">Khóa</button>` : '—'}</td>
    </tr>`,
      )
      .join('');
    const pageCount = Math.max(1, Math.ceil(managerTotal / managerPageSize));
    if (pageLabel) {
      pageLabel.textContent = `Trang ${managerPage} / ${pageCount} · ${managerTotal} tài khoản`;
    }
    if (previousPageButton) {
      previousPageButton.disabled = managerPage <= 1;
    }
    if (nextPageButton) {
      nextPageButton.disabled = managerPage >= pageCount;
    }
  }

  async function refresh(page = managerPage) {
    const [regions, nextManagers] = await Promise.all([
      api('/regions'),
      api(`/area-managers?page=${page}`),
    ]);
    const activeRegions = regions.filter((region) => region.is_active);
    regionSelect.innerHTML =
      '<option value="">Chọn khu vực</option>' +
      activeRegions
        .map(
          (region) =>
            `<option value="${region.id}">${escapeText(region.name)} · ${escapeText(region.code)}</option>`,
        )
        .join('');
    const pageCount = Math.max(
      1,
      Math.ceil(nextManagers.total / nextManagers.pageSize),
    );
    if (page > pageCount) return refresh(pageCount);
    managers = nextManagers.rows;
    managerPage = nextManagers.page;
    managerPageSize = nextManagers.pageSize;
    managerTotal = nextManagers.total;
    renderManagers();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    values.regionId = Number(values.regionId);
    try {
      await api('/area-managers', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      form.reset();
      await refresh(1);
      showNotice('Đã tạo tài khoản cán bộ khu vực.');
    } catch (error) {
      showNotice(error.message, true);
    }
  });

  rows.addEventListener('click', async (event) => {
    const saveNameButton = event.target.closest('[data-save-manager-name]');
    if (saveNameButton) {
      const managerId = saveNameButton.dataset.saveManagerName;
      const nameInput = rows.querySelector(
        `[data-manager-display-name="${managerId}"]`,
      );
      try {
        await api(`/area-managers/${encodeURIComponent(managerId)}/display-name`, {
          method: 'PATCH',
          body: JSON.stringify({ displayName: nameInput.value }),
        });
        await refresh();
        showNotice('Đã cập nhật họ tên cán bộ.');
      } catch (error) {
        showNotice(error.message, true);
      }
      return;
    }

    const button = event.target.closest('[data-deactivate-manager]');
    if (
      !button ||
      !confirm('Khóa tài khoản cán bộ này và kết thúc các phiên đăng nhập?')
    )
      return;
    try {
      await api(
        `/area-managers/${encodeURIComponent(button.dataset.deactivateManager)}`,
        {
          method: 'DELETE',
        },
      );
      await refresh();
      showNotice('Đã khóa tài khoản cán bộ khu vực.');
    } catch (error) {
      showNotice(error.message, true);
    }
  });

  previousPageButton?.addEventListener('click', () => {
    if (managerPage > 1)
      refresh(managerPage - 1).catch((error) =>
        showNotice(error.message, true),
      );
  });

  nextPageButton?.addEventListener('click', () => {
    if (managerPage * managerPageSize < managerTotal) {
      refresh(managerPage + 1).catch((error) =>
        showNotice(error.message, true),
      );
    }
  });

  refresh().catch((error) => showNotice(error.message, true));
})();
