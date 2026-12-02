(() => {
  const controls = [...document.querySelectorAll('[data-user-session-control]')];
  if (!controls.length) return;

  const isEnglish = window.siteLanguage === 'en';
  let isAuthenticated = false;

  function setControlState(authenticated) {
    isAuthenticated = authenticated;
    controls.forEach((control) => {
      control.textContent = authenticated
        ? isEnglish
          ? 'Sign out'
          : 'Đăng xuất'
        : isEnglish
          ? 'Sign in'
          : 'Đăng nhập';
      control.setAttribute(
        'aria-label',
        authenticated
          ? isEnglish
            ? 'Sign out of user account'
            : 'Đăng xuất tài khoản người dùng'
          : isEnglish
            ? 'Sign in to user account'
            : 'Đăng nhập cổng người dùng',
      );
    });
  }

  async function checkSession() {
    const response = await fetch('/api/user/session', {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.ok) {
      setControlState(true);
      return;
    }
    if (response.status === 401) {
      setControlState(false);
      return;
    }
    throw new Error(`Session check failed with HTTP ${response.status}`);
  }

  controls.forEach((control) => {
    control.addEventListener('click', async (event) => {
      event.preventDefault();
      if (!isAuthenticated) {
        window.location.assign('/dang-nhap');
        return;
      }

      control.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch('/api/user/logout', {
          method: 'POST',
          headers: { 'X-User-Request': '1' },
          credentials: 'same-origin',
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            result.message ||
              `Logout failed with HTTP ${response.status}`,
          );
        }
        window.location.assign('/dang-nhap');
      } catch (error) {
        window.alert(
          error instanceof Error
            ? error.message
            : isEnglish
              ? 'Unable to sign out.'
              : 'Không thể đăng xuất.',
        );
      } finally {
        control.removeAttribute('aria-busy');
      }
    });
  });

  void checkSession().catch((error) => {
    console.error('Unable to determine the user session.', error);
  });
})();
