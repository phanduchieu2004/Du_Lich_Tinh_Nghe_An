(() => {
  const config = window.VR360_PAGE_CONFIG || { isAdmin: false };
  const query = new URLSearchParams(window.location.search);
  const requestedType = query.get('targetType') || '';
  const requestedId = query.get('targetId') || '';
  const requestedTitle = query.get('targetTitle') || '';
  const language = query.get('lang') || 'vi';
  const requestedScene = query.get('scene') || '';
  const mount = document.getElementById('vr360Mount');
  const list = document.getElementById('vr360TourList');
  const status = document.getElementById('vr360Status');
  const empty = document.getElementById('vr360Empty');
  const emptyTitle = document.getElementById('vr360EmptyTitle');
  const emptyMessage = document.getElementById('vr360EmptyMessage');
  const viewerSdk = window.NgheAnVR360;
  let tours = [];
  let activeTour = null;
  let viewerControl = null;
  let currentHfov = 95;

  function displayEmpty(title, message) {
    emptyTitle.textContent = title;
    emptyMessage.textContent = message;
    empty.hidden = false;
    status.textContent = 'Không tải được tour';
  }

  function getPrimaryLink(tour) {
    return tour.primaryTarget || (Array.isArray(tour.targetLinks) ? tour.targetLinks[0] : null) || null;
  }

  function tourMatchesRequested(tour) {
    return (tour.targetLinks || []).some((link) =>
      (!requestedType || link.targetType === requestedType) &&
      (!requestedId || String(link.targetId) === requestedId),
    );
  }

  function renderTourList(filter = '') {
    const term = filter.trim().toLocaleLowerCase();
    const visible = tours.filter((tour) => {
      const title = `${tour.title || ''} ${(tour.targetLinks || []).map((link) => link.name || '').join(' ')}`;
      return title.toLocaleLowerCase().includes(term);
    });
    list.replaceChildren();
    visible.forEach((tour) => {
      const link = getPrimaryLink(tour);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'vr360-tour-option';
      button.dataset.tourId = tour.id;
      button.setAttribute('aria-current', activeTour?.id === tour.id ? 'true' : 'false');
      const title = document.createElement('strong');
      title.textContent = tour.title || tour.id || 'Tour VR360';
      const subtitle = document.createElement('small');
      subtitle.textContent = [link?.name, `${Number(tour.sceneCount) || 0} cảnh`].filter(Boolean).join(' · ');
      button.append(title, subtitle);
      button.addEventListener('click', () => openTour(tour));
      list.append(button);
    });
    document.getElementById('vr360TourCount').textContent = `${visible.length} / ${tours.length} tour`;
  }

  function openTour(tour) {
    if (!viewerSdk || !mount) {
      displayEmpty('Chưa nạp được trình xem', 'Không tìm thấy SDK VR360 đã tích hợp.');
      return;
    }
    activeTour = tour;
    currentHfov = 95;
    const primary = getPrimaryLink(tour);
    const sameRequestedTarget = requestedType && requestedId && tourMatchesRequested(tour);
    const targetType = sameRequestedTarget ? requestedType : primary?.targetType;
    const targetId = sameRequestedTarget ? requestedId : primary?.targetId;
    const targetTitle = requestedTitle || primary?.name || '';
    const options = {
      targetType,
      targetId,
      targetTitle,
      id: tour.id,
      tour: tour.tourKey,
      scene: requestedScene || tour.defaultScene || '',
      lang: language,
      autoRotate: true,
      chromeless: true,
      readOnly: !config.isAdmin,
      width: '100%',
      height: '100%',
      borderRadius: '0',
    };
    viewerControl?.destroy();
    empty.hidden = true;
    viewerControl = new viewerSdk().mountViewer(mount, options);
    document.getElementById('vr360CurrentTitle').textContent = tour.title || 'Tour VR360 Nghệ An';
    document.getElementById('vr360CurrentPlace').textContent = [primary?.name, tour.commune].filter(Boolean).join(' · ') || 'Nghệ An';
    status.textContent = `${Number(tour.sceneCount) || 'Nhiều'} cảnh · Nguồn API VR360`;
    renderTourList(document.getElementById('vr360Search').value);
    viewerControl.onTourLoaded((event) => {
      if (event.title) document.getElementById('vr360CurrentTitle').textContent = event.title;
    });
  }

  async function loadTours() {
    if (!viewerSdk) throw new Error('Không nạp được SDK VR360.');
    const params = new URLSearchParams({ lang: language });
    if (requestedType) params.set('targetType', requestedType);
    if (requestedId) params.set('targetId', requestedId);
    if (requestedTitle) params.set('q', requestedTitle);
    let response = await fetch(`/api/v1/vr360/tours?${params.toString()}`, { credentials: 'same-origin' });
    let payload = await response.json();
    if (!response.ok || !payload.ok) throw new Error(payload.error || `HTTP ${response.status}`);
    tours = Array.isArray(payload.tours) ? payload.tours : [];
    if (!tours.length && (requestedType || requestedId || requestedTitle)) {
      response = await fetch(`/api/v1/vr360/tours?lang=${encodeURIComponent(language)}`, { credentials: 'same-origin' });
      payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error || `HTTP ${response.status}`);
      tours = Array.isArray(payload.tours) ? payload.tours : [];
    }
    renderTourList();
    if (!tours.length) {
      displayEmpty('Chưa có tour VR360', 'API chưa trả về tour nào để hiển thị.');
      return;
    }
    const initial = tours.find(tourMatchesRequested) || tours[0];
    openTour(initial);
  }

  document.getElementById('vr360Search').addEventListener('input', (event) => renderTourList(event.target.value));
  document.getElementById('vr360ZoomIn').addEventListener('click', () => {
    currentHfov = Math.max(35, currentHfov - 10);
    viewerControl?.setZoom(currentHfov);
  });
  document.getElementById('vr360ZoomOut').addEventListener('click', () => {
    currentHfov = Math.min(120, currentHfov + 10);
    viewerControl?.setZoom(currentHfov);
  });
  document.getElementById('vr360ZoomReset').addEventListener('click', () => {
    currentHfov = 95;
    viewerControl?.setZoom(currentHfov);
  });
  document.getElementById('vr360AddLink')?.addEventListener('click', () => {
    if (!viewerControl || !activeTour) return;
    viewerControl.setAddPointMode(true);
  });
  document.getElementById('vr360EditScene')?.addEventListener('click', () => {
    if (!viewerControl || !activeTour) return;
    viewerControl.openEditSceneDialog?.();
  });
  document.getElementById('vr360DeleteScene')?.addEventListener('click', () => {
    if (!viewerControl || !activeTour) return;
    viewerControl.deleteScene?.();
  });

  loadTours().catch((error) => displayEmpty('Không kết nối được API VR360', error.message));
})();
