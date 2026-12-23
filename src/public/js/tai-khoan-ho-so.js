(() => {
  const root = document.querySelector('[data-account-profile]');
  const form = root?.querySelector('[data-profile-form]');
  if (!(root instanceof HTMLElement) || !(form instanceof HTMLFormElement))
    return;

  const endpoint = root.dataset.profileEndpoint;
  const role = root.dataset.profileRole;
  const message = root.querySelector('[data-profile-message]');
  const closeButton = root.querySelector('[data-profile-close]');
  const avatarInput = form.elements.namedItem('avatar');
  const avatar = root.querySelector('[data-profile-avatar]');
  const initials = root.querySelector('[data-profile-initials]');
  const language = window.siteLanguage || 'vi';
  const copy = {
    vi: {
      loadError: 'Không thể tải thông tin tài khoản.',
      saveError: 'Không thể lưu thay đổi.',
      saved: 'Thông tin tài khoản đã được cập nhật.',
      saving: 'Đang lưu...',
    },
    en: {
      loadError: 'Unable to load account details.',
      saveError: 'Unable to save changes.',
      saved: 'Your account details have been updated.',
      saving: 'Saving...',
    },
    lo: {
      loadError: 'ບໍ່ສາມາດໂຫຼດຂໍ້ມູນບັນຊີໄດ້.',
      saveError: 'ບໍ່ສາມາດບັນທຶກການປ່ຽນແປງໄດ້.',
      saved: 'ໄດ້ອັບເດດຂໍ້ມູນບັນຊີແລ້ວ.',
      saving: 'ກຳລັງບັນທຶກ...',
    },
  }[language] || {
    loadError: 'Không thể tải thông tin tài khoản.',
    saveError: 'Không thể lưu thay đổi.',
    saved: 'Thông tin tài khoản đã được cập nhật.',
    saving: 'Đang lưu...',
  };

  function setMessage(text, state = 'error') {
    if (!(message instanceof HTMLElement)) return;
    message.textContent = text;
    message.dataset.state = state;
  }

  closeButton?.addEventListener('click', () => {
    const referrer = document.referrer;
    const canReturnToPreviousPage =
      referrer !== '' &&
      new URL(referrer).origin === window.location.origin &&
      window.history.length > 1;
    if (canReturnToPreviousPage) {
      window.history.back();
      return;
    }
    window.location.assign(role === 'admin' ? '/admin' : '/');
  });

  function updateAvatar(account) {
    const name =
      account.fullName || account.displayName || account.email || '?';
    const letters = name
      .trim()
      .split(/\s+/u)
      .slice(-2)
      .map((part) => [...part][0] || '')
      .join('')
      .toLocaleUpperCase();
    if (initials) initials.textContent = letters || '?';
    if (avatar instanceof HTMLImageElement) {
      avatar.onerror = () => {
        avatar.hidden = true;
        if (initials) initials.hidden = false;
      };
      avatar.hidden = !account.avatarUrl;
      if (account.avatarUrl) avatar.src = account.avatarUrl;
    }
    if (initials) initials.hidden = Boolean(account.avatarUrl);
  }

  function fillAccount(account) {
    const nameField = form.elements.namedItem(
      role === 'admin' ? 'displayName' : 'fullName',
    );
    const emailField = form.elements.namedItem('email');
    if (nameField instanceof HTMLInputElement) {
      nameField.value =
        role === 'admin' ? account.displayName || '' : account.fullName || '';
    }
    if (emailField instanceof HTMLInputElement)
      emailField.value = account.email || '';
    if (role === 'user') {
      const phoneField = form.elements.namedItem('phone');
      if (phoneField instanceof HTMLInputElement)
        phoneField.value = account.phone || '';
      const picker = root.querySelector('[data-nationality-picker]');
      if (picker && account.nationalityCode) {
        picker.dispatchEvent(
          new CustomEvent('nationality:set', {
            detail: { code: account.nationalityCode },
          }),
        );
      }
    }
    updateAvatar(account);
  }

  async function loadProfile() {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.status === 401) {
      window.location.assign(role === 'admin' ? '/admin/login' : '/dang-nhap');
      return;
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        result.message || `${copy.loadError} (HTTP ${response.status})`,
      );
    }
    fillAccount(result);
  }

  if (avatarInput instanceof HTMLInputElement) {
    avatarInput.addEventListener('change', () => {
      const file = avatarInput.files?.[0];
      if (!file || !(avatar instanceof HTMLImageElement)) return;
      avatar.src = URL.createObjectURL(file);
      avatar.hidden = false;
      if (initials) initials.hidden = true;
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!endpoint) return;
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton instanceof HTMLButtonElement) {
      submitButton.disabled = true;
      submitButton.textContent = copy.saving;
    }
    setMessage('');
    try {
      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: {
          [role === 'admin' ? 'X-Admin-Request' : 'X-User-Request']: '1',
        },
        credentials: 'same-origin',
        body: new FormData(form),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = Array.isArray(result.message)
          ? result.message.join(' ')
          : result.message;
        throw new Error(
          detail || `${copy.saveError} (HTTP ${response.status})`,
        );
      }
      fillAccount(result);
      form.reset();
      fillAccount(result);
      setMessage(copy.saved, 'success');
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : copy.saveError);
    } finally {
      if (submitButton instanceof HTMLButtonElement) {
        submitButton.disabled = false;
        submitButton.textContent =
          language === 'en'
            ? 'Save changes'
            : language === 'lo'
              ? 'ບັນທຶກການປ່ຽນແປງ'
              : 'Lưu thay đổi';
      }
    }
  });

  void loadProfile().catch((error) => {
    setMessage(error instanceof Error ? error.message : copy.loadError);
  });
})();
