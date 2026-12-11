(() => {
  const menu = document.querySelector(
    '[data-account-menu][data-account-role="admin"]',
  );
  const guestActions = document.querySelector(
    '[data-guest-account-actions][data-admin-account-actions]',
  );
  const button = document.querySelector('#adminLogoutButton');
  if (!menu || !guestActions || !(button instanceof HTMLButtonElement)) return;

  const language = window.siteLanguage || 'vi';
  const signOutError =
    {
      vi: 'Không thể đăng xuất.',
      en: 'Unable to sign out.',
      lo: 'ບໍ່ສາມາດອອກຈາກລະບົບໄດ້.',
    }[language] || 'Không thể đăng xuất.';
  const nameElement = menu.querySelector('[data-account-name]');
  const emailElement = menu.querySelector('[data-account-email]');
  const avatar = menu.querySelector('[data-account-avatar]');
  const initials = menu.querySelector('[data-account-initials]');

  function setAccount(admin) {
    const name = admin.displayName?.trim() || admin.email || 'Admin';
    if (nameElement) nameElement.textContent = name;
    if (emailElement) emailElement.textContent = admin.email || '';
    if (initials) {
      initials.textContent = name
        .trim()
        .split(/\s+/u)
        .slice(-2)
        .map((part) => [...part][0] || '')
        .join('')
        .toLocaleUpperCase();
    }
    if (avatar instanceof HTMLImageElement) {
      avatar.hidden = !admin.avatarUrl;
      avatar.onerror = () => {
        avatar.hidden = true;
        if (initials) initials.hidden = false;
      };
      if (admin.avatarUrl) avatar.src = admin.avatarUrl;
    }
    if (initials) initials.hidden = Boolean(admin.avatarUrl);
    menu.hidden = false;
    guestActions.hidden = true;
  }

  async function checkSession() {
    const response = await fetch('/api/admin/session', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.status === 401) {
      window.location.assign('/admin/login');
      return;
    }
    if (!response.ok) {
      throw new Error(`Session check failed with HTTP ${response.status}`);
    }
    setAccount(await response.json());
  }

  button.addEventListener('click', async () => {
    const error = document.querySelector('#siteNavigationError');
    if (error instanceof HTMLElement) {
      error.hidden = true;
      error.textContent = '';
    }
    button.disabled = true;
    try {
      const response = await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { 'X-Admin-Request': '1' },
        credentials: 'same-origin',
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message || `Logout failed with HTTP ${response.status}.`,
        );
      }
      window.location.assign('/admin/login');
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : signOutError;
      if (error instanceof HTMLElement) {
        error.textContent = message;
        error.hidden = false;
      }
    } finally {
      button.disabled = false;
    }
  });

  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') menu.open = false;
  });

  void checkSession().catch((error) => {
    console.error('Unable to determine the administrator session.', error);
  });
})();
