const notice = document.querySelector('#notice');
const userForm = document.querySelector('#user-form');
let regions = [];
let users = [];
const nationalityOptions = JSON.parse(
  document.querySelector('#nationality-options-data').textContent,
);
const nationalityNames = new Map(
  nationalityOptions.map((option) => [option.code, option.name]),
);
const nationalityHeading = document.querySelector(
  '#usersNationalityHeading',
);
if (nationalityHeading) {
  nationalityHeading.textContent = localizedText(
    'Quốc tịch',
    'Nationality',
    'ສັນຊາດ',
  );
}

function currentLanguageUrl(path) {
  const url = new URL(path, window.location.origin);
  url.searchParams.set('lang', window.siteLanguage || 'vi');
  return `${url.pathname}${url.search}${url.hash}`;
}

function localizedText(vietnamese, english, lao) {
  if (window.siteLanguage === 'en') return english;
  if (window.siteLanguage === 'lo') return lao;
  return vietnamese;
}

async function api(path, options = {}) {
  const headers = { 'X-Admin-Request': '1', ...options.headers };
  if (options.body) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/admin${path}`, { ...options, headers });
  if (response.status === 401) {
    location.href = currentLanguageUrl('/admin/login');
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(Array.isArray(result.message) ? result.message.join(', ') : result.message || 'Thao tác thất bại.');
  }
  return response.status === 204 ? null : response.json();
}

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('error', isError);
}

function safeText(value) {
  const span = document.createElement('span');
  span.textContent = value ?? '';
  return span.innerHTML;
}

function nationalityFlag(code) {
  return [...code].map((letter) =>
    String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 65),
  ).join('');
}

function renderNationality(code) {
  const name = nationalityNames.get(code);
  if (!name) return '—';
  return `<span class="nationality-display"><span class="nationality-display-flag" aria-hidden="true">${nationalityFlag(code)}</span>${safeText(name)}</span>`;
}

function fillRegionOptions() {
  const activeRegions = regions.filter((region) => region.is_active);
  const userOptions = activeRegions.map((region) =>
    `<option value="${region.id}">${safeText(region.name)}</option>`
  ).join('');
  userForm.elements.regionId.innerHTML = '<option value="">Chưa phân khu</option>' + userOptions;
}

function retainInactiveSelection(select, key, value) {
  if (!value || [...select.options].some((option) => option.value === String(value))) return;
  const region = regions.find((item) => String(item[key]) === String(value));
  if (!region) return;
  select.add(new Option(`${region.name} (đã ngừng)`, region[key]));
}

function renderUsers() {
  document.querySelector('#users-rows').innerHTML = users.map((user) => `
    <tr>
      <td>${safeText(user.full_name)}</td><td>${safeText(user.email)}</td>
      <td>${safeText(user.phone || '—')}</td><td>${renderNationality(user.nationality_code)}</td><td>${safeText(user.region_name || '—')}</td>
      <td><span class="status ${user.is_active ? '' : 'inactive'}">${user.is_active ? 'Hoạt động' : 'Đã khóa'}</span></td>
      <td class="actions"><button data-edit-user="${user.id}">Sửa</button><button class="button-secondary" data-delete-user="${user.id}">Xóa</button></td>
    </tr>`).join('');
}

function updateDashboardSummary(overview) {
  const groups = {
    areas: overview.areas,
    destinations: overview.destinations,
    festivals: overview.festivals,
    users: overview.users,
  };
  for (const [key, counts] of Object.entries(groups)) {
    const total = document.querySelector(`[data-dashboard-stat="${key}Total"]`);
    const status = document.querySelector(`[data-dashboard-status="${key}"]`);
    const activeStatus = status?.querySelector(`[data-dashboard-active="${key}"]`);
    const inactiveStatus = status?.querySelector(`[data-dashboard-inactive="${key}"]`);
    if (total) {
      total.textContent = new Intl.NumberFormat('vi-VN').format(counts.total);
    }
    const format = (value) => new Intl.NumberFormat('vi-VN').format(value);
    if (activeStatus) activeStatus.textContent = `${format(counts.active)} hoạt động`;
    if (inactiveStatus) {
      inactiveStatus.textContent = `${format(counts.total - counts.active)} không hoạt động`;
    }
  }
}

async function refresh() {
  const [nextRegions, nextUsers, statistics] = await Promise.all([
    api('/regions'),
    api('/users'),
    api('/statistics'),
  ]);
  regions = nextRegions;
  users = nextUsers;
  fillRegionOptions();
  renderUsers();
  updateDashboardSummary(statistics.overview);
}

function formValues(form) {
  const values = Object.fromEntries(new FormData(form));
  values.isActive = form.elements.isActive.checked;
  for (const key of ['parentRegionId', 'regionId']) {
    if (key in values) values[key] = values[key] || null;
  }
  return values;
}

function clearForm(form) {
  form.reset();
  form.elements.id.value = '';
  form.elements.isActive.checked = true;
  form.elements.password.required = form === userForm;
}

userForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = userForm.elements.id.value;
  const values = formValues(userForm);
  delete values.id;
  if (!values.password) delete values.password;
  try {
    await api(id ? `/users/${id}` : '/users', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(values),
    });
    clearForm(userForm);
    await refresh();
    showNotice('Đã lưu người dùng.');
  } catch (error) { showNotice(error.message, true); }
});

document.querySelectorAll('.cancel-edit').forEach((button) => {
  button.addEventListener('click', () => clearForm(button.closest('form')));
});

document.querySelectorAll('.tab').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab,.panel').forEach((element) => element.classList.remove('active'));
    button.classList.add('active');
    const panel = document.querySelector(`#${button.dataset.tab}`);
    panel.classList.add('active');
    const managerFrame = panel.querySelector('[data-dashboard-manager]');
    if (managerFrame && !managerFrame.dataset.loaded) {
      managerFrame.addEventListener('load', () => {
        const frameDocument = managerFrame.contentDocument;
        if (!frameDocument) return;
        const resizeFrame = () => {
          managerFrame.style.height =
            `${Math.max(760, frameDocument.documentElement.scrollHeight)}px`;
        };
        const observer = new ResizeObserver(resizeFrame);
        observer.observe(frameDocument.documentElement);
        if (frameDocument.body) observer.observe(frameDocument.body);
        resizeFrame();
      }, { once: true });
      managerFrame.dataset.loaded = 'true';
      managerFrame.src = currentLanguageUrl(managerFrame.dataset.managerSrc);
    }
  });
});

const mediaManagerFrame = document.querySelector('[data-dashboard-manager="media"]');
let mediaDialogFrame = null;

function closeMediaDialog(refreshMedia) {
  if (!mediaDialogFrame) return;
  mediaDialogFrame.remove();
  mediaDialogFrame = null;
  if (refreshMedia && mediaManagerFrame?.contentWindow) {
    mediaManagerFrame.contentWindow.postMessage(
      { type: 'admin-media-refresh' },
      window.location.origin
    );
  }
}

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin) return;

  if (mediaManagerFrame && event.source === mediaManagerFrame.contentWindow) {
    if (
      event.data?.type === 'admin-media-dialog-request' &&
      ['add', 'batch'].includes(event.data.dialog) &&
      !mediaDialogFrame
    ) {
      mediaDialogFrame = document.createElement('iframe');
      mediaDialogFrame.className = 'admin-media-dialog-frame';
      mediaDialogFrame.title =
        event.data.dialog === 'batch' ? 'Nhập media tự động' : 'Thêm media';
      mediaDialogFrame.style.visibility = 'hidden';
      mediaDialogFrame.src = currentLanguageUrl(
        `/media?embed=1&dialog=${event.data.dialog}`,
      );
      document.body.append(mediaDialogFrame);
    }
    return;
  }

  if (!mediaDialogFrame || event.source !== mediaDialogFrame.contentWindow) return;

  if (event.data?.type === 'admin-media-dialog-ready') {
    mediaDialogFrame.style.visibility = 'visible';
  } else if (event.data?.type === 'admin-media-dialog-close') {
    closeMediaDialog(true);
  } else if (event.data?.type === 'admin-media-dialog-error') {
    showNotice(event.data.message || 'Không thể mở hộp thoại media.', true);
    closeMediaDialog(false);
  }
});

document.querySelectorAll('[data-dashboard-tab]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.querySelector(
      `.tab[data-tab="${button.dataset.dashboardTab}"]`,
    );
    if (!target) return;
    target.click();
    document.querySelector(`#${button.dataset.dashboardTab}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  });
});

document.querySelector('#users-rows').addEventListener('click', async (event) => {
  const edit = event.target.closest('[data-edit-user]');
  const remove = event.target.closest('[data-delete-user]');
  if (edit) {
    const user = users.find((item) => String(item.id) === edit.dataset.editUser);
    if (!user) return;
    for (const [field, key] of [['id', 'id'], ['fullName', 'full_name'], ['email', 'email'], ['phone', 'phone']]) {
      userForm.elements[field].value = user[key] || '';
    }
    retainInactiveSelection(userForm.elements.regionId, 'id', user.region_id);
    userForm.elements.regionId.value = user.region_id || '';
    userForm.querySelector('[data-nationality-picker]').dispatchEvent(
      new CustomEvent('nationality:set', {
        detail: { code: user.nationality_code },
      }),
    );
    userForm.elements.isActive.checked = user.is_active;
    userForm.elements.password.value = '';
    userForm.elements.password.required = false;
    document.querySelector('[data-tab="users"]').click();
    return;
  }
  if (
    remove &&
    confirm(
      localizedText(
        'Xóa tài khoản người dùng này?',
        'Delete this user account?',
        'ລຶບບັນຊີຜູ້ໃຊ້ນີ້ບໍ?',
      ),
    )
  ) {
    try {
      await api(`/users/${remove.dataset.deleteUser}`, { method: 'DELETE' });
      await refresh();
      showNotice('Đã xóa người dùng.');
    } catch (error) { showNotice(error.message, true); }
  }
});

refresh().catch((error) => showNotice(error.message, true));
