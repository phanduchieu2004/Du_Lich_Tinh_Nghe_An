(() => {
  const header = document.querySelector('[data-site-navigation]');
  if (!header) return;

  const toggle = header.querySelector('#mobileMenuToggle');
  const nav = header.querySelector('#mainNav');
  const headerActions = header.querySelector('.header-actions');
  const exploreMenu = header.querySelector('.admin-explore-menu');
  const exploreToggle = exploreMenu?.querySelector('summary');
  const desktopBreakpoint = header.classList.contains('template-navigation')
    ? 1240
    : 980;
  const mobileActionControls = headerActions
    ? [...headerActions.children].filter((child) =>
        child.matches(
          '.site-language-switch, .header-login, .header-logout, .guest-account-actions, .account-menu',
        ),
      )
    : [];

  if (nav && headerActions && toggle && mobileActionControls.length > 0) {
    const mobileActions = document.createElement('div');
    mobileActions.className = 'mobile-nav-actions';
    nav.append(mobileActions);

    let controlsInMenu = false;
    function updateMobileActions() {
      const shouldMove = window.innerWidth <= 650;
      if (shouldMove === controlsInMenu) return;

      for (const control of mobileActionControls) {
        if (shouldMove) {
          mobileActions.append(control);
        } else {
          headerActions.insertBefore(control, toggle);
        }
      }
      controlsInMenu = shouldMove;
    }

    updateMobileActions();
    window.addEventListener('resize', updateMobileActions);
  }

  function closeExploreMenu() {
    if (exploreMenu) exploreMenu.open = false;
  }

  exploreMenu?.addEventListener('toggle', () => {
    exploreToggle?.setAttribute('aria-expanded', String(exploreMenu.open));
  });

  function closeMenu() {
    closeExploreMenu();
    if (!toggle) return;
    header.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Mở menu');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const isOpen = header.classList.toggle('menu-open');
      if (!isOpen) closeExploreMenu();
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Đóng menu' : 'Mở menu');
    });
    nav.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a')) {
        closeMenu();
      }
    });
    document.addEventListener('click', (event) => {
      if (exploreMenu && !exploreMenu.contains(event.target)) {
        closeExploreMenu();
      }
      if (!header.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > desktopBreakpoint) closeMenu();
    });
  }

  function updateCurrentNavigation() {
    const currentUrl = new URL(window.location.href);
    let hasCurrentLink = false;
    for (const link of header.querySelectorAll('.main-nav a')) {
      link.removeAttribute('aria-current');
      const linkUrl = new URL(link.href);
      const linkSection = linkUrl.searchParams.get('section');
      const isCurrentHashLink =
        linkUrl.pathname === currentUrl.pathname &&
        linkUrl.hash !== '' &&
        linkUrl.hash === currentUrl.hash;
      const isCurrentRouteLink =
        linkUrl.pathname === currentUrl.pathname &&
        linkUrl.hash === '' &&
        (!linkSection ||
          linkSection === currentUrl.searchParams.get('section'));
      if (isCurrentHashLink || isCurrentRouteLink) {
        link.setAttribute('aria-current', 'page');
        hasCurrentLink = true;
      }
    }
    if (
      !hasCurrentLink &&
      currentUrl.pathname === '/' &&
      currentUrl.hash === ''
    ) {
      header
        .querySelector('.main-nav .nav-link')
        ?.setAttribute('aria-current', 'page');
    }
  }

  updateCurrentNavigation();
  window.addEventListener('hashchange', updateCurrentNavigation);

  if (
    header.id === 'navbar' &&
    !header.classList.contains('vr-site-header') &&
    !header.classList.contains('scrolled')
  ) {
    const syncNavbarScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', syncNavbarScroll, { passive: true });
    syncNavbarScroll();
  }

  // Re-initialize deferred Lucide icons and enable async image decoding
  const hydrateIconsAndImages = () => {
    if (typeof window.lucide !== 'undefined') {
      window.lucide.createIcons();
    }
    document.querySelectorAll('img:not([decoding])').forEach((img) => {
      img.setAttribute('decoding', 'async');
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateIconsAndImages, { once: true });
  } else {
    hydrateIconsAndImages();
  }
})();
