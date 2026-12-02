(() => {
  const button = document.querySelector('#adminLogoutButton');
  if (!button) return;

  button.addEventListener('click', async () => {
    const error = document.querySelector('#siteNavigationError');
    if (error) {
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
          result.message || `Không thể đăng xuất (HTTP ${response.status}).`,
        );
      }
      window.location.assign('/admin/login');
    } catch (reason) {
      if (error) {
        error.textContent =
          reason instanceof Error ? reason.message : 'Không thể đăng xuất.';
        error.hidden = false;
      }
    } finally {
      button.disabled = false;
    }
  });
})();
