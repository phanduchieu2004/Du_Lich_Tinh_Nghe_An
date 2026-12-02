(() => {
  const DRIVE_FILE_ID_PATTERN = /^[A-Za-z0-9_-]{10,200}$/u;

  function driveFileIdFromImageUrl(value) {
    let url;
    try {
      url = new URL(value, window.location.origin);
    } catch {
      return null;
    }

    if (url.origin === window.location.origin) {
      const match = url.pathname.match(
        /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u,
      );
      return match?.[1] || null;
    }

    if (url.protocol !== 'https:' || url.hostname !== 'drive.google.com') {
      return null;
    }

    const pathId = url.pathname.match(
      /\/file\/d\/([A-Za-z0-9_-]{10,200})/u,
    )?.[1];
    const fileId = pathId || url.searchParams.get('id');
    return fileId && DRIVE_FILE_ID_PATTERN.test(fileId) ? fileId : null;
  }

  function localImageUrl(image) {
    try {
      const url = new URL(
        image.dataset.localFallbackUrl || '',
        window.location.origin,
      );
      return url.origin === window.location.origin &&
        url.pathname.startsWith('/media-files/')
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  document.addEventListener(
    'error',
    (event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;

      const failedUrl = image.currentSrc || image.src;
      if (image.dataset.fallbackSource === failedUrl) return;
      const localUrl = localImageUrl(image);
      if (localUrl && localUrl !== failedUrl) {
        image.dataset.fallbackSource = failedUrl;
        image.src = localUrl;
        event.stopImmediatePropagation();
        return;
      }
      const fileId = driveFileIdFromImageUrl(failedUrl);
      if (!fileId) return;

      image.dataset.fallbackSource = failedUrl;
      image.src = `/api/public/media/drive/${encodeURIComponent(fileId)}`;
      event.stopImmediatePropagation();
    },
    true,
  );
})();
