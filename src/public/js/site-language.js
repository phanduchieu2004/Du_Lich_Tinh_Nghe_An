(() => {
  const params = new URLSearchParams(window.location.search);
  const requestedLanguage = params.get('lang');
  const language =
    requestedLanguage === 'en' || requestedLanguage === 'vi'
      ? requestedLanguage
      : 'vi';

  window.siteLanguage = language;
  window.siteApiUrl = (path) => {
    const url = new URL(path, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith('/api/')
    ) {
      return path;
    }
    url.searchParams.set('lang', language);
    return `${url.pathname}${url.search}${url.hash}`;
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.lang = language;
    const selector = document.getElementById('siteLanguageSwitcher');
    if (!selector) return;

    selector.value = language;
    selector.addEventListener('change', () => {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('lang', selector.value);
      window.location.assign(nextUrl);
    });
  });

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest('a[href]');
      if (!link || link.target === '_blank') return;
      const url = new URL(link.href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      url.searchParams.set('lang', language);
      link.href = url.href;
    },
    true,
  );
})();
