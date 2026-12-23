const form = document.querySelector('[data-auth-endpoint]');

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = form.querySelector('.form-error');
  const submitButton = form.querySelector('button[type="submit"]');
  const defaultLabel = submitButton.textContent;
  const values = Object.fromEntries(new FormData(form));
  const rememberMe = form.querySelector('[name="rememberMe"]');
  if (rememberMe instanceof HTMLInputElement) {
    values.rememberMe = rememberMe.checked;
  }

  error.textContent = '';
  if (
    form.dataset.confirmPassword === 'true' &&
    values.password !== values.confirmPassword
  ) {
    error.textContent = 'Mật khẩu nhập lại chưa khớp.';
    return;
  }
  delete values.confirmPassword;

  submitButton.disabled = true;
  submitButton.textContent = 'Đang xử lý...';
  form.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch(form.dataset.authEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể xác thực tài khoản.',
      );
    }
    window.location.assign(form.dataset.redirect);
  } catch (reason) {
    error.textContent = reason.message || 'Không thể kết nối máy chủ.';
    submitButton.disabled = false;
    submitButton.textContent = defaultLabel;
    form.removeAttribute('aria-busy');
  }
});
