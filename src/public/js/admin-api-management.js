(() => {
  const panel = document.querySelector('#api-management');
  if (!panel) return;

  const list = panel.querySelector('#api-management-list');
  const summary = panel.querySelector('#api-management-summary');
  const errorMessage = panel.querySelector('#api-management-error');
  const closeAllButton = panel.querySelector('#api-management-close-all');
  const openAllButton = panel.querySelector('#api-management-open-all');

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
  }

  async function request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: {
        'X-Admin-Request': '1',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        result.message || `Không thể quản lý API (HTTP ${response.status}).`,
      );
    }
    return response.json();
  }

  function render(status) {
    summary.textContent = `Đang mở ${status.enabledCount} / ${status.apis.length} API · Đã đóng ${status.disabledCount}.`;
    list.replaceChildren();

    for (const api of status.apis) {
      const row = document.createElement('tr');
      const endpointCell = document.createElement('td');
      const endpoint = document.createElement('code');
      endpoint.textContent = api.path;
      endpointCell.append(endpoint);

      const methodCell = document.createElement('td');
      const method = document.createElement('span');
      method.className = `api-management-method api-management-method-${api.method.toLowerCase()}`;
      method.textContent = api.method;
      methodCell.append(method);

      const summaryCell = document.createElement('td');
      summaryCell.textContent = api.summary || '—';

      const stateCell = document.createElement('td');
      const state = document.createElement('span');
      state.className = `api-management-state ${api.enabled ? 'is-enabled' : 'is-disabled'}`;
      state.textContent = api.enabled ? 'Đang mở' : 'Đã đóng';
      stateCell.append(state);

      const actionCell = document.createElement('td');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = api.enabled
        ? 'button-secondary api-management-toggle is-close'
        : 'database-primary-button api-management-toggle';
      toggle.textContent = api.enabled ? 'Đóng API' : 'Mở API';
      toggle.setAttribute(
        'aria-label',
        `${api.enabled ? 'Đóng' : 'Mở'} ${api.method} ${api.path}`,
      );
      toggle.addEventListener('click', () => {
        void update(`/api/admin/api-management`, {
          method: 'PATCH',
          body: JSON.stringify({ id: api.id, enabled: !api.enabled }),
        });
      });
      actionCell.append(toggle);
      row.append(endpointCell, methodCell, summaryCell, stateCell, actionCell);
      list.append(row);
    }
  }

  async function update(url, options) {
    errorMessage.hidden = true;
    closeAllButton.disabled = true;
    openAllButton.disabled = true;
    try {
      render(await request(url, options));
    } catch (error) {
      showError(
        error instanceof Error ? error.message : 'Không thể cập nhật API.',
      );
    } finally {
      closeAllButton.disabled = false;
      openAllButton.disabled = false;
    }
  }

  closeAllButton.addEventListener('click', () => {
    if (!window.confirm('Đóng tất cả API trong tài liệu OpenAPI?')) return;
    void update('/api/admin/api-management/close-all', { method: 'POST' });
  });
  openAllButton.addEventListener('click', () => {
    void update('/api/admin/api-management/open-all', { method: 'POST' });
  });

  request('/api/admin/api-management')
    .then(render)
    .catch((error) => {
      showError(
        error instanceof Error
          ? error.message
          : 'Không thể tải trạng thái API.',
      );
      summary.textContent = 'Chưa tải được trạng thái API.';
    });
})();
