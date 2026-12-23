(() => {
  const apiUrl = '/api/admin/site-ui-translations';
  const pageSize = 25;
  const languages = ['vi', 'en', 'lo'];
  const languageLabels = { vi: 'Tiếng Việt', en: 'Tiếng Anh', lo: 'Tiếng Lào' };
  const searchInput = document.querySelector('#translationSearch');
  const typeFilter = document.querySelector('#translationType');
  const pageFilter = document.querySelector('#translationPage');
  const rowsContainer = document.querySelector('#translationRows');
  const status = document.querySelector('#translationStatus');
  const total = document.querySelector('#translationTotal');
  const pageSummary = document.querySelector('#translationPageSummary');
  const previousButton = document.querySelector('#translationPrevious');
  const nextButton = document.querySelector('#translationNext');
  let translations = [];
  let currentPage = 1;

  function getFilteredTranslations() {
    const search = searchInput.value.trim().toLocaleLowerCase('vi');
    const type = typeFilter.value;
    const page = pageFilter.value;
    return translations.filter((entry) => {
      if (type !== 'all' && entry.elementType !== type) return false;
      if (page !== 'all' && !entry.pages.includes(page)) return false;
      if (!search) return true;
      return [entry.key, entry.vi, entry.en, entry.lo].some((value) =>
        (value || '').toLocaleLowerCase('vi').includes(search),
      );
    });
  }

  function createTranslationCell(entry, language, index) {
    const cell = document.createElement('td');
    const input = document.createElement('textarea');
    input.id = `translation-${index}-${language}`;
    input.rows = 2;
    input.value = entry[language] || '';
    input.setAttribute(
      'aria-labelledby',
      `translation-column-${language}`,
    );
    input.setAttribute(
      'aria-label',
      `${entry.key} — ${languageLabels[language]}`,
    );
    input.dataset.language = language;
    cell.append(input);
    return { cell, input };
  }

  function createTranslationRow(entry, index) {
    const row = document.createElement('tr');
    row.className = `language-row language-row-${entry.elementType}`;

    const keyCell = document.createElement('th');
    keyCell.scope = 'row';
    keyCell.className = 'translation-key-column';
    keyCell.id = `translation-row-key-${index}`;
    const key = document.createElement('code');
    key.textContent = entry.key;
    keyCell.append(key);
    row.append(keyCell);

    const typeCell = document.createElement('td');
    const typeBadge = document.createElement('span');
    typeBadge.className = `language-type-badge language-type-badge-${entry.elementType}`;
    typeBadge.textContent = entry.elementType === 'button' ? 'Nút bấm' : 'Chữ';
    typeBadge.dataset.siteI18n =
      entry.elementType === 'button'
        ? 'admin.language-management.type.button'
        : 'admin.language-management.type.text';
    typeCell.append(typeBadge);
    row.append(typeCell);

    const inputs = {};
    for (const language of languages) {
      const { cell, input } = createTranslationCell(entry, language, index);
      inputs[language] = input;
      row.append(cell);
    }

    const actionCell = document.createElement('td');
    const action = document.createElement('div');
    action.className = 'language-row-action';
    const message = document.createElement('span');
    message.className = 'language-row-message';
    message.setAttribute('aria-live', 'polite');
    const saveButton = document.createElement('button');
    saveButton.type = 'button';
    saveButton.className = 'language-save-button';
    saveButton.textContent = 'Lưu';
    saveButton.dataset.siteI18n = 'admin.language-management.save';
    action.append(message, saveButton);
    actionCell.append(action);
    row.append(actionCell);

    const original = Object.fromEntries(
      languages.map((language) => [language, inputs[language].value]),
    );
    const updateSaveState = () => {
      const changed = languages.some(
        (language) => inputs[language].value !== original[language],
      );
      saveButton.disabled = !changed;
    };
    Object.values(inputs).forEach((input) =>
      input.addEventListener('input', () => {
        message.textContent = '';
        updateSaveState();
      }),
    );
    updateSaveState();

    saveButton.addEventListener('click', async () => {
      saveButton.disabled = true;
      message.textContent = 'Đang lưu...';
      try {
        const response = await fetch(apiUrl, {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-request': '1',
          },
          body: JSON.stringify({
            key: entry.key,
            vi: inputs.vi.value,
            en: inputs.en.value,
            lo: inputs.lo.value,
          }),
        });
        const result = await response.json();
        if (!response.ok) {
          const reason =
            typeof result.message === 'string'
              ? result.message
              : 'Không thể lưu bản dịch.';
          throw new Error(reason);
        }

        entry.vi = result.vi;
        entry.en = result.en;
        entry.lo = result.lo;
        for (const language of languages) {
          original[language] = inputs[language].value;
        }
        message.textContent = 'Đã lưu';
        setStatus(`Đã lưu thay đổi cho ${entry.key}.`);
      } catch (error) {
        message.textContent =
          error instanceof Error ? error.message : 'Không thể lưu bản dịch.';
      } finally {
        updateSaveState();
      }
    });

    return row;
  }

  function render() {
    const filtered = getFilteredTranslations();
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const pageRows = filtered.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize,
    );
    rowsContainer.replaceChildren(
      ...pageRows.map((entry, index) =>
        createTranslationRow(entry, (currentPage - 1) * pageSize + index),
      ),
    );
    total.textContent = String(translations.length);
    pageSummary.textContent = filtered.length
      ? `Hiển thị ${(currentPage - 1) * pageSize + 1}–${Math.min(
          currentPage * pageSize,
          filtered.length,
        )} / ${filtered.length} mục`
      : 'Không có mục phù hợp.';
    previousButton.disabled = currentPage <= 1;
    nextButton.disabled = currentPage >= pageCount;
  }

  function setStatus(message) {
    status.removeAttribute('data-site-i18n');
    status.textContent = message;
  }

  async function loadData() {
    try {
      const language =
        window.siteLanguage === 'en' || window.siteLanguage === 'lo'
          ? window.siteLanguage
          : 'vi';
      const headers = { 'x-admin-request': '1' };
      const [translationsResponse, pagesResponse] = await Promise.all([
        fetch(apiUrl, { credentials: 'same-origin', headers }),
        fetch(`${apiUrl}/pages?lang=${encodeURIComponent(language)}`, {
          credentials: 'same-origin',
          headers,
        }),
      ]);
      const [translationsResult, pagesResult] = await Promise.all([
        translationsResponse.json(),
        pagesResponse.json(),
      ]);
      if (!translationsResponse.ok || !pagesResponse.ok) {
        const result = !translationsResponse.ok
          ? translationsResult
          : pagesResult;
        const reason =
          typeof result.message === 'string'
            ? result.message
            : 'Không thể tải danh sách ngôn ngữ.';
        throw new Error(reason);
      }
      if (!Array.isArray(translationsResult) || !Array.isArray(pagesResult)) {
        throw new Error('Dữ liệu danh sách ngôn ngữ không hợp lệ.');
      }
      translations = translationsResult;
      pageFilter.replaceChildren(
        ...pagesResult.map((page) => {
          if (typeof page.key !== 'string' || typeof page.label !== 'string') {
            throw new Error('Dữ liệu bộ lọc trang không hợp lệ.');
          }
          const option = document.createElement('option');
          option.value = page.key;
          option.textContent = page.label;
          return option;
        }),
      );
      setStatus('Đã tải danh sách bản dịch.');
      render();
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : 'Không thể tải danh sách ngôn ngữ.',
      );
      rowsContainer.replaceChildren();
      total.textContent = '0';
      pageSummary.textContent = 'Không tải được dữ liệu.';
    }
  }

  searchInput.addEventListener('input', () => {
    currentPage = 1;
    render();
  });
  typeFilter.addEventListener('change', () => {
    currentPage = 1;
    render();
  });
  pageFilter.addEventListener('change', () => {
    currentPage = 1;
    render();
  });
  previousButton.addEventListener('click', () => {
    currentPage--;
    render();
  });
  nextButton.addEventListener('click', () => {
    currentPage++;
    render();
  });

  void loadData();
})();
