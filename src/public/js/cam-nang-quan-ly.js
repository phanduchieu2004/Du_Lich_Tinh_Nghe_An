const form = document.getElementById('handbookForm');
const list = document.getElementById('handbookList');
const formMessage = document.getElementById('formMessage');
const listMessage = document.getElementById('listMessage');
const submitButton = document.getElementById('submitButton');
const handbookFile = document.getElementById('handbookFile');

function showMessage(element, message, success = false) {
  element.textContent = message;
  element.classList.toggle('visible', Boolean(message));
  element.classList.toggle('success', success);
}

async function requestJson(url, options) {
  const requestOptions = { ...options };
  const method = (requestOptions.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    requestOptions.headers = new Headers(requestOptions.headers || {});
    requestOptions.headers.set('X-Admin-Request', '1');
  }
  const response = await fetch(url, requestOptions);
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message = Array.isArray(result?.message)
      ? result.message.join(' ')
      : result?.message || `Máy chủ trả về HTTP ${response.status}.`;
    throw new Error(message);
  }
  return result;
}

function renderHandbooks(handbooks) {
  list.replaceChildren();
  if (handbooks.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Chưa có cẩm nang. Hãy tải PDF đầu tiên lên.';
    list.append(empty);
    return;
  }

  handbooks.forEach((handbook) => {
    const item = document.createElement('article');
    item.className = 'handbook-item';
    const details = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = window.siteDataText(handbook.title);
    const description = document.createElement('p');
    description.textContent = window.siteDataText(
      handbook.description,
      handbook.file_name,
    );
    const status = document.createElement('span');
    status.className = `status${handbook.is_published ? '' : ' draft'}`;
    status.textContent = handbook.is_published ? 'Đang hiển thị' : 'Bản nháp';
    details.append(title, description, status);

    const actions = document.createElement('div');
    actions.className = 'item-actions';
    const preview = document.createElement('a');
    preview.className = 'button';
    preview.href = `/api/handbooks/manage/${encodeURIComponent(handbook.id)}/file`;
    preview.target = '_blank';
    preview.rel = 'noopener noreferrer';
    preview.textContent = 'Xem PDF';
    const edit = document.createElement('button');
    edit.className = 'button';
    edit.type = 'button';
    edit.textContent = 'Sửa';
    edit.addEventListener('click', () => editHandbook(handbook));
    const remove = document.createElement('button');
    remove.className = 'button danger';
    remove.type = 'button';
    remove.textContent = 'Xóa';
    remove.addEventListener('click', () => deleteHandbook(handbook));
    actions.append(preview, edit, remove);
    item.append(details, actions);
    list.append(item);
  });
}

async function loadHandbooks() {
  showMessage(listMessage, 'Đang tải danh sách...');
  try {
    const handbooks = await requestJson('/api/handbooks/manage');
    renderHandbooks(handbooks);
    showMessage(listMessage, `${handbooks.length} cẩm nang trong thư viện.`, true);
  } catch (error) {
    showMessage(listMessage, error.message);
    list.replaceChildren();
  }
}

function editHandbook(handbook) {
  form.elements.id.value = handbook.id;
  form.elements.title.value = handbook.title;
  form.elements.title_en.value = handbook.title_en || '';
  form.elements.category.value = handbook.category;
  form.elements.category_en.value = handbook.category_en || '';
  form.elements.description.value = handbook.description || '';
  form.elements.description_en.value = handbook.description_en || '';
  form.elements.is_published.checked = handbook.is_published;
  handbookFile.required = false;
  handbookFile.value = '';
  document.getElementById('formTitle').textContent = 'Sửa cẩm nang';
  submitButton.textContent = 'Lưu thay đổi';
  document.getElementById('cancelEdit').hidden = false;
  showMessage(formMessage, '');
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetForm() {
  form.reset();
  form.elements.id.value = '';
  form.elements.category.value = 'CẨM NANG NGHỆ AN';
  form.elements.is_published.checked = true;
  document.querySelector('[data-language="vi"]')?.click();
  handbookFile.required = true;
  document.getElementById('formTitle').textContent = 'Thêm cẩm nang';
  submitButton.textContent = 'Lưu cẩm nang';
  document.getElementById('cancelEdit').hidden = true;
}

async function deleteHandbook(handbook) {
  if (!window.confirm(`Xóa cẩm nang “${handbook.title}” khỏi cơ sở dữ liệu?`)) {
    return;
  }
  try {
    await requestJson(`/api/handbooks/${encodeURIComponent(handbook.id)}`, {
      method: 'DELETE',
    });
    showMessage(listMessage, 'Đã xóa cẩm nang.', true);
    if (form.elements.id.value === String(handbook.id)) resetForm();
    await loadHandbooks();
  } catch (error) {
    showMessage(listMessage, error.message);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage(formMessage, '');
  submitButton.disabled = true;
  try {
    const id = form.elements.id.value;
    if (id) {
      const payload = {
        title: form.elements.title.value,
        title_en: form.elements.title_en.value,
        category: form.elements.category.value,
        category_en: form.elements.category_en.value,
        description: form.elements.description.value,
        description_en: form.elements.description_en.value,
        is_published: form.elements.is_published.checked,
      };
      await requestJson(`/api/handbooks/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } else {
      if (!handbookFile.files?.[0]) {
        throw new Error('Hãy chọn một tệp PDF cẩm nang.');
      }
      const payload = new FormData(form);
      payload.set('is_published', String(form.elements.is_published.checked));
      await requestJson('/api/handbooks', { method: 'POST', body: payload });
    }
    resetForm();
    showMessage(formMessage, 'Đã lưu cẩm nang vào cơ sở dữ liệu.', true);
    await loadHandbooks();
  } catch (error) {
    showMessage(formMessage, error.message);
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById('cancelEdit').addEventListener('click', resetForm);
document.getElementById('refreshButton').addEventListener('click', loadHandbooks);
document.querySelectorAll('[data-language]').forEach((tab) => {
  tab.addEventListener('click', () => {
    const language = tab.dataset.language;
    document.querySelectorAll('[data-language]').forEach((item) => {
      const selected = item === tab;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-selected', String(selected));
    });
    document.querySelectorAll('[data-language-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.languagePanel !== language;
    });
  });
});
void loadHandbooks();
