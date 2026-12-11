(() => {
  const menu = document.querySelector(
    '[data-account-menu][data-account-role="user"]',
  );
  const guestActions = document.querySelector(
    '[data-guest-account-actions]:not([data-admin-account-actions])',
  );
  if (!menu || !guestActions) return;

  const language = window.siteLanguage || 'vi';
  const copy = {
    vi: {
      fallback: 'Tài khoản',
      signOutError: 'Không thể đăng xuất.',
      sessionError: 'Không thể kiểm tra phiên đăng nhập.',
    },
    en: {
      fallback: 'Account',
      signOutError: 'Unable to sign out.',
      sessionError: 'Unable to check the sign-in session.',
    },
    lo: {
      fallback: 'ບັນຊີ',
      signOutError: 'ບໍ່ສາມາດອອກຈາກລະບົບໄດ້.',
      sessionError: 'ບໍ່ສາມາດກວດສອບການເຂົ້າລະບົບໄດ້.',
    },
  }[language] || {
    fallback: 'Tài khoản',
    signOutError: 'Không thể đăng xuất.',
    sessionError: 'Không thể kiểm tra phiên đăng nhập.',
  };
  const nameElement = menu.querySelector('[data-account-name]');
  const emailElement = menu.querySelector('[data-account-email]');
  const avatar = menu.querySelector('[data-account-avatar]');
  const initials = menu.querySelector('[data-account-initials]');
  const logoutButton = menu.querySelector('[data-user-logout]');

  function getInitials(user) {
    const name = user.fullName || user.email || copy.fallback;
    return name
      .trim()
      .split(/\s+/u)
      .slice(-2)
      .map((part) => [...part][0] || '')
      .join('')
      .toLocaleUpperCase();
  }

  function setAccount(user) {
    const name = user.fullName?.trim() || user.email || copy.fallback;
    if (nameElement) nameElement.textContent = name;
    if (emailElement) emailElement.textContent = user.email || '';
    if (initials) initials.textContent = getInitials(user);
    if (avatar instanceof HTMLImageElement) {
      avatar.hidden = !user.avatarUrl;
      avatar.onerror = () => {
        avatar.hidden = true;
        if (initials) initials.hidden = false;
      };
      if (user.avatarUrl) avatar.src = user.avatarUrl;
    }
    if (initials) initials.hidden = Boolean(user.avatarUrl);
    menu.hidden = false;
    guestActions.hidden = true;
  }

  function setSignedOut() {
    menu.hidden = true;
    guestActions.hidden = false;
  }

  async function signOut() {
    if (!(logoutButton instanceof HTMLButtonElement)) return;
    const error = document.querySelector('#siteNavigationError');
    if (error instanceof HTMLElement) {
      error.hidden = true;
      error.textContent = '';
    }
    logoutButton.disabled = true;
    try {
      const response = await fetch('/api/user/logout', {
        method: 'POST',
        headers: { 'X-User-Request': '1' },
        credentials: 'same-origin',
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message || `Logout failed with HTTP ${response.status}`,
        );
      }
      window.location.assign('/dang-nhap');
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : copy.signOutError;
      if (error instanceof HTMLElement) {
        error.textContent = message;
        error.hidden = false;
      } else {
        window.alert(message);
      }
    } finally {
      logoutButton.disabled = false;
    }
  }

  logoutButton?.addEventListener('click', () => void signOut());
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') menu.open = false;
  });

  async function checkSession() {
    const response = await fetch('/api/user/session', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.ok) {
      setAccount(await response.json());
      return;
    }
    if (response.status === 401) {
      setSignedOut();
      return;
    }
    throw new Error(`Session check failed with HTTP ${response.status}`);
  }

  void checkSession().catch((error) => {
    console.error(copy.sessionError, error);
  });
})();
