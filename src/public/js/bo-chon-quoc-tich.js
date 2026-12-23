(() => {
  const data = document.querySelector('#nationality-options-data');
  if (!data) return;

  const options = JSON.parse(data.textContent);
  const copyByLanguage = {
    vi: {
      label: 'Quốc tịch',
      placeholder: 'Tìm và chọn quốc tịch',
      choose: 'Hãy chọn quốc tịch trong danh sách.',
      noResults: 'Không tìm thấy quốc tịch phù hợp.',
    },
    en: {
      label: 'Nationality',
      placeholder: 'Search and select a nationality',
      choose: 'Choose a nationality from the list.',
      noResults: 'No matching nationality found.',
    },
    lo: {
      label: 'ສັນຊາດ',
      placeholder: 'ຄົ້ນຫາ ແລະ ເລືອກສັນຊາດ',
      choose: 'ກະລຸນາເລືອກສັນຊາດຈາກລາຍການ.',
      noResults: 'ບໍ່ພົບສັນຊາດທີ່ກົງກັນ.',
    },
  };
  const copy =
    copyByLanguage[window.siteLanguage] || copyByLanguage.vi;
  const normalize = (value) =>
    value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLocaleLowerCase();
  const flagFor = (code) =>
    [...code].map((letter) =>
      String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 65),
    ).join('');

  document.querySelectorAll('[data-nationality-picker]').forEach((picker) => {
    const input = picker.querySelector('[role="combobox"]');
    const valueInput = picker.querySelector('input[type="hidden"]');
    const list = picker.querySelector('[role="listbox"]');
    if (!input || !valueInput || !list) return;
    const label = picker.querySelector('label');
    if (label) label.textContent = copy.label;
    input.placeholder = copy.placeholder;

    let activeIndex = -1;
    let selectedDisplay = '';

    function closeList() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIndex = -1;
    }

    function selectNationality(code) {
      if (!code) {
        valueInput.value = '';
        input.value = '';
        selectedDisplay = '';
        input.setCustomValidity('');
        closeList();
        return;
      }

      const option = options.find((item) => item.code === code);
      if (!option) {
        valueInput.value = '';
        input.value = '';
        selectedDisplay = '';
        input.setCustomValidity(copy.choose);
        closeList();
        return;
      }

      selectedDisplay = `${flagFor(option.code)} ${option.name}`;
      valueInput.value = option.code;
      input.value = selectedDisplay;
      input.setCustomValidity('');
      closeList();
      valueInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function setActive(index) {
      const items = [...list.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
      if (!items.length) return;
      activeIndex = (index + items.length) % items.length;
      items.forEach((item, itemIndex) => {
        item.classList.toggle('is-active', itemIndex === activeIndex);
      });
      input.setAttribute('aria-activedescendant', items[activeIndex].id);
      items[activeIndex].scrollIntoView({ block: 'nearest' });
    }

    function renderOptions(searchTerm) {
      const query = normalize(searchTerm.trim());
      const filtered = options.filter((option) =>
        normalize(`${option.name} ${option.code}`).includes(query),
      );
      list.replaceChildren();
      activeIndex = -1;

      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'nationality-picker-empty';
        empty.setAttribute('role', 'option');
        empty.setAttribute('aria-disabled', 'true');
        empty.textContent = copy.noResults;
        list.append(empty);
        return;
      }

      filtered.forEach((option) => {
        const item = document.createElement('div');
        item.className = 'nationality-picker-option';
        item.id = `${list.id}-option-${option.code}`;
        item.setAttribute('role', 'option');
        item.setAttribute(
          'aria-selected',
          String(valueInput.value === option.code),
        );
        item.dataset.code = option.code;
        if (valueInput.value === option.code) {
          item.classList.add('is-selected');
        }

        const flag = document.createElement('span');
        flag.className = 'nationality-picker-flag';
        flag.setAttribute('aria-hidden', 'true');
        flag.textContent = flagFor(option.code);
        const name = document.createElement('span');
        name.textContent = option.name;
        const code = document.createElement('span');
        code.className = 'nationality-picker-code';
        code.textContent = option.code;
        item.append(flag, name, code);
        item.addEventListener('mousedown', (event) => event.preventDefault());
        item.addEventListener('click', () => selectNationality(option.code));
        list.append(item);
      });
    }

    function openList(searchTerm = input.value) {
      renderOptions(searchTerm);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('focus', () => {
      openList(valueInput.value ? '' : input.value);
    });
    input.addEventListener('input', () => {
      if (valueInput.value && input.value !== selectedDisplay) {
        valueInput.value = '';
        selectedDisplay = '';
      }
      input.setCustomValidity(input.value ? copy.choose : '');
      openList(input.value);
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (list.hidden) openList(valueInput.value ? '' : input.value);
        setActive(activeIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (list.hidden) openList(valueInput.value ? '' : input.value);
        setActive(activeIndex < 0 ? 0 : activeIndex - 1);
      } else if (
        event.key === 'Enter' &&
        !list.hidden &&
        activeIndex >= 0
      ) {
        event.preventDefault();
        const activeOption = list.querySelector('.is-active');
        if (activeOption) selectNationality(activeOption.dataset.code);
      } else if (event.key === 'Escape') {
        closeList();
      } else if (event.key === 'Tab') {
        closeList();
      }
    });
    document.addEventListener('click', (event) => {
      if (!picker.contains(event.target)) closeList();
    });
    picker.addEventListener('nationality:set', (event) => {
      selectNationality(event.detail?.code || '');
    });
    picker.closest('form')?.addEventListener('reset', () => {
      window.setTimeout(() => {
        valueInput.value = '';
        input.value = '';
        selectedDisplay = '';
        input.setCustomValidity('');
        closeList();
      }, 0);
    });
  });
})();
