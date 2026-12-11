(() => {
  const notifications = document.querySelector('[data-admin-notifications]');
  const notificationBadge = notifications?.querySelector(
    '[data-admin-notifications-badge]',
  );
  const notificationCount = notifications?.querySelector(
    '[data-admin-notifications-count]',
  );
  const notificationStatus = notifications?.querySelector(
    '[data-admin-notifications-status]',
  );
  const notificationList = notifications?.querySelector(
    '[data-admin-notifications-list]',
  );
  let notificationRequestId = 0;

  function notificationText(value, fallback = '—') {
    if (value === null || value === undefined || value === '') return fallback;
    return String(value);
  }

  function formatNotificationTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const localeByLanguage = {
      vi: 'vi-VN',
      en: 'en-GB',
      lo: 'lo-LA',
    };
    return date.toLocaleString(
      localeByLanguage[window.siteLanguage] || 'vi-VN',
      {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      },
    );
  }

  function renderNotifications(proposals) {
    if (
      !(notificationBadge instanceof HTMLElement) ||
      !(notificationCount instanceof HTMLElement) ||
      !(notificationStatus instanceof HTMLElement) ||
      !(notificationList instanceof HTMLElement)
    ) {
      return;
    }

    const groupedByManager = new Map();
    for (const proposal of proposals) {
      const managerId = String(proposal.managerId);
      const current = groupedByManager.get(managerId);
      if (
        !current ||
        new Date(proposal.submittedAt).getTime() >
          new Date(current.submittedAt).getTime()
      ) {
        groupedByManager.set(managerId, proposal);
      }
    }
    const groupedProposals = [...groupedByManager.values()];
    const count = proposals.length;
    notificationBadge.hidden = count === 0;
    notificationBadge.textContent = count > 99 ? '99+' : String(count);
    notificationBadge.setAttribute('aria-label', `${count} yêu cầu chờ duyệt`);
    notificationCount.textContent = `${count} yêu cầu`;
    notificationStatus.hidden = count > 0;
    notificationStatus.textContent =
      count === 0 ? 'Không có yêu cầu chờ duyệt.' : '';
    notificationList.replaceChildren();

    for (const proposal of groupedProposals.slice(0, 10)) {
      const link = document.createElement('a');
      link.className = 'admin-notification-item';
      link.href = `/admin?managerId=${encodeURIComponent(proposal.managerId)}#area-manager-review`;

      const title = document.createElement('strong');
      title.textContent = notificationText(
        proposal.managerName || proposal.managerEmail,
        `Tài khoản #${notificationText(proposal.managerId)}`,
      );
      const detail = document.createElement('span');
      const requestCount = proposals.filter(
        (item) => String(item.managerId) === String(proposal.managerId),
      ).length;
      detail.textContent = `${requestCount} yêu cầu · ${notificationText(proposal.placeName, `Điểm đến #${notificationText(proposal.placeId)}`)}`;
      const time = document.createElement('time');
      time.textContent = formatNotificationTime(proposal.submittedAt);
      if (proposal.submittedAt) {
        time.dateTime = String(proposal.submittedAt);
      }

      link.append(title, detail, time);
      notificationList.append(link);
    }
  }

  async function refreshNotifications() {
    if (!notifications) return;
    const requestId = ++notificationRequestId;
    try {
      const response = await fetch(
        '/api/admin/area-manager-content-proposals?status=pending',
        {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { 'X-Admin-Request': '1' },
        },
      );
      if (response.status === 401) return;
      if (!response.ok) {
        throw new Error(
          `Notification request failed with HTTP ${response.status}`,
        );
      }
      const proposals = await response.json();
      if (requestId === notificationRequestId && Array.isArray(proposals)) {
        renderNotifications(proposals);
      }
    } catch (error) {
      if (
        requestId === notificationRequestId &&
        notificationStatus instanceof HTMLElement
      ) {
        notificationStatus.hidden = false;
        notificationStatus.textContent = 'Không thể tải thông báo.';
      }
      console.error('Unable to load approval notifications.', error);
    }
  }

  notifications?.addEventListener('toggle', () => {
    if (notifications.open) void refreshNotifications();
  });
  document.addEventListener('click', (event) => {
    if (notifications && !notifications.contains(event.target)) {
      notifications.open = false;
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && notifications) notifications.open = false;
  });

  void refreshNotifications();
  window.setInterval(() => {
    if (!document.hidden) void refreshNotifications();
  }, 30_000);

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
