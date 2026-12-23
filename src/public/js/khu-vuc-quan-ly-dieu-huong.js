(() => {
  const menu = document.querySelector(
    '[data-account-menu][data-account-role="area-manager"]',
  );
  const guestActions = document.querySelector(
    '[data-area-manager-guest-actions]',
  );
  const button = document.querySelector('#areaManagerLogoutButton');
  if (
    !(menu instanceof HTMLDetailsElement) ||
    !(guestActions instanceof HTMLElement) ||
    !(button instanceof HTMLButtonElement)
  ) {
    return;
  }

  const error = document.querySelector('#siteNavigationError');
  const nameElement = menu.querySelector('[data-account-name]');
  const emailElement = menu.querySelector('[data-account-email]');
  const initials = menu.querySelector('[data-account-initials]');

  function setAccount(manager) {
    if (nameElement) nameElement.textContent = 'Cán bộ khu vực';
    if (emailElement) emailElement.textContent = manager.email || '';
    if (initials) initials.textContent = 'KV';
    menu.hidden = false;
    guestActions.hidden = true;
  }

  async function checkSession() {
    const response = await fetch('/api/area-manager/session', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.status === 401) {
      window.location.assign('/khu-vuc/dang-nhap');
      return;
    }
    if (!response.ok) {
      throw new Error(`Session check failed with HTTP ${response.status}`);
    }
    setAccount(await response.json());
  }

  button.addEventListener('click', async () => {
    if (error instanceof HTMLElement) {
      error.hidden = true;
      error.textContent = '';
    }
    button.disabled = true;
    try {
      const response = await fetch('/api/area-manager/logout', {
        method: 'POST',
        headers: { 'X-Area-Manager-Request': '1' },
        credentials: 'same-origin',
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message || `Logout failed with HTTP ${response.status}.`,
        );
      }
      window.location.assign('/khu-vuc/dang-nhap');
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : 'Không thể đăng xuất.';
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

  void checkSession().catch((reason) => {
    console.error('Unable to determine the area manager session.', reason);
    if (error instanceof HTMLElement) {
      error.textContent = 'Không thể xác minh phiên cán bộ khu vực.';
      error.hidden = false;
    }
  });
})();
