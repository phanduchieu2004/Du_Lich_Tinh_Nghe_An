(() => {
  const historyList = document.getElementById('travelHistoryList');
  const status = document.getElementById('travelHistoryStatus');
  const loginMessage = document.getElementById('travelHistoryLogin');
  const visitDialog = document.getElementById('travelVisitDialog');
  const visitDialogContent = document.getElementById(
    'travelVisitDialogContent',
  );
  let visitsByIdentity = new Map();
  let placesByIdentity = new Map();
  let selectedVisitIndexes = new Map();
  let activePlaceIdentity = null;

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('error', isError);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Thời gian không hợp lệ';
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(date);
  }

  async function errorMessage(response) {
    try {
      const payload = await response.json();
      return Array.isArray(payload.message)
        ? payload.message.join(', ')
        : payload.message || `Yêu cầu thất bại (HTTP ${response.status}).`;
    } catch {
      return `Yêu cầu thất bại (HTTP ${response.status}).`;
    }
  }

  function createPhotoForm(visit) {
    const form = document.createElement('form');
    const label = document.createElement('label');
    const input = document.createElement('input');
    const button = document.createElement('button');
    form.className = 'travel-photo-form';
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.multiple = true;
    input.required = true;
    label.textContent = 'Thêm ảnh bạn đã chụp';
    label.append(input);
    button.type = 'submit';
    button.textContent = 'Tải ảnh lên';
    form.append(label, button);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void uploadPhotos(visit, input, button);
    });
    return form;
  }

  async function uploadPhotos(visit, input, button) {
    const files = [...input.files];
    if (files.length === 0) return;
    button.disabled = true;
    button.textContent = 'Đang tải ảnh…';
    let uploadedCount = 0;
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('photo', file);
        const response = await fetch(
          `/api/user/travel-history/${encodeURIComponent(visit.id)}/photos`,
          {
            method: 'POST',
            credentials: 'same-origin',
            body: formData,
          },
        );
        if (response.status === 401) {
          window.location.assign(
            '/dang-nhap?returnTo=%2Fbat-dau-hanh-trinh%3Ftab%3Dhistory',
          );
          return;
        }
        if (!response.ok) {
          throw new Error(await errorMessage(response));
        }
        await response.json();
        uploadedCount += 1;
      }
      input.value = '';
      if (await loadHistory(true)) {
        setStatus(`Đã lưu ${uploadedCount} ảnh cho ${visit.destinationName}.`);
      }
    } catch (error) {
      console.error('Không thể tải ảnh lịch sử tham quan:', error);
      if (uploadedCount > 0) await loadHistory(true);
      setStatus(
        error instanceof Error ? error.message : 'Không thể tải ảnh lên.',
        true,
      );
    } finally {
      button.disabled = false;
      button.textContent = 'Tải ảnh lên';
    }
  }

  function createVisitDetails(visit) {
    const article = document.createElement('article');
    const header = document.createElement('header');
    const title = document.createElement('h3');
    const order = document.createElement('span');
    const time = document.createElement('time');
    const photos = document.createElement('div');
    article.className = 'travel-visit-detail';
    header.className = 'travel-visit-detail-header';
    title.textContent = `Lượt tham quan ${visit.visitOrder}`;
    order.className = 'travel-visit-order';
    order.textContent = `Điểm thứ ${visit.visitOrder}`;
    time.className = 'travel-visit-time';
    time.dateTime = visit.visitedAt;
    time.textContent = formatDate(visit.visitedAt);
    header.append(title, order, time);
    article.append(header);

    if (Number.isFinite(visit.latitude) && Number.isFinite(visit.longitude)) {
      const coordinates = document.createElement('p');
      coordinates.className = 'travel-visit-coordinates';
      coordinates.textContent = `Tọa độ check-in: ${visit.latitude.toFixed(5)}, ${visit.longitude.toFixed(5)}`;
      article.append(coordinates);
    }

    photos.className = 'travel-visit-photos';
    if (!visit.photos.length) {
      const empty = document.createElement('p');
      empty.className = 'travel-visit-no-photos';
      empty.textContent = 'Chưa có ảnh cho lượt tham quan này.';
      photos.append(empty);
    } else {
      visit.photos.forEach((photo) => {
        const link = document.createElement('a');
        const image = document.createElement('img');
        const uploadedAt = document.createElement('time');
        link.className = 'travel-visit-photo';
        link.href = photo.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        image.src = photo.url;
        image.alt = 'Ảnh kỷ niệm tại địa điểm đã tham quan';
        image.loading = 'lazy';
        uploadedAt.dateTime = photo.uploadedAt;
        uploadedAt.textContent = `Đã tải ${formatDate(photo.uploadedAt)}`;
        link.append(image, uploadedAt);
        photos.append(link);
      });
    }
    article.append(photos, createPhotoForm(visit));
    return article;
  }

  function openVisitDialog(identityKey, show = true) {
    const place = placesByIdentity.get(identityKey);
    const visits = visitsByIdentity.get(identityKey) || [];
    if (!place || visits.length === 0) return;
    activePlaceIdentity = identityKey;
    const visitIndex = Math.min(
      selectedVisitIndexes.get(identityKey) ?? visits.length - 1,
      visits.length - 1,
    );
    selectedVisitIndexes.set(identityKey, visitIndex);
    visitDialogContent.replaceChildren();

    const header = document.createElement('header');
    const title = document.createElement('h2');
    const address = document.createElement('p');
    header.className = 'travel-visit-dialog-place';
    title.id = 'travelVisitDialogTitle';
    title.textContent = place.name;
    address.textContent = window.siteDataText(
      place.address || place.parentName,
      'Nghệ An',
    );
    header.append(title, address);
    visitDialogContent.append(header);

    const navigation = document.createElement('div');
    const previous = document.createElement('button');
    const counter = document.createElement('span');
    const next = document.createElement('button');
    const addVisit = document.createElement('button');
    navigation.className = 'travel-visit-navigation';
    previous.type = 'button';
    previous.className = 'travel-visit-page-button';
    previous.textContent = '‹';
    previous.setAttribute('aria-label', 'Xem lượt tham quan trước');
    previous.disabled = visitIndex === 0;
    counter.className = 'travel-visit-page-count';
    counter.textContent = `Lượt ${visitIndex + 1} / ${visits.length}`;
    next.type = 'button';
    next.className = 'travel-visit-page-button';
    next.textContent = '›';
    next.setAttribute('aria-label', 'Xem lượt tham quan tiếp theo');
    next.disabled = visitIndex === visits.length - 1;
    addVisit.type = 'button';
    addVisit.className = 'travel-visit-add-button';
    addVisit.textContent = '+';
    addVisit.title = 'Thêm lượt tham quan';
    addVisit.setAttribute('aria-label', `Thêm lượt tham quan tại ${place.name}`);
    previous.addEventListener('click', () => {
      selectedVisitIndexes.set(identityKey, visitIndex - 1);
      openVisitDialog(identityKey, false);
    });
    next.addEventListener('click', () => {
      selectedVisitIndexes.set(identityKey, visitIndex + 1);
      openVisitDialog(identityKey, false);
    });
    addVisit.addEventListener('click', () => {
      void addTravelVisit(identityKey, addVisit);
    });
    navigation.append(previous, counter, next, addVisit);
    visitDialogContent.append(navigation, createVisitDetails(visits[visitIndex]));

    if (show && !visitDialog.open) visitDialog.showModal();
  }

  async function addTravelVisit(identityKey, button) {
    const place = placesByIdentity.get(identityKey);
    const visits = visitsByIdentity.get(identityKey) || [];
    if (!place || visits.length === 0) return;
    button.disabled = true;
    try {
      const latestVisit = visits[visits.length - 1];
      const response = await fetch('/api/user/travel-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          source: place.source,
          id: place.id,
          name: place.name,
          latitude: Number.isFinite(place.lat)
            ? place.lat
            : latestVisit.latitude,
          longitude: Number.isFinite(place.lng)
            ? place.lng
            : latestVisit.longitude,
        }),
      });
      if (response.status === 401) {
        window.location.assign(
          '/dang-nhap?returnTo=%2Fbat-dau-hanh-trinh%3Ftab%3Dhistory',
        );
        return;
      }
      if (!response.ok) {
        throw new Error(await errorMessage(response));
      }
      const result = await response.json();
      if (result?.created !== true) {
        throw new Error('Không thể tạo lượt tham quan mới.');
      }
      const previousIndex =
        selectedVisitIndexes.get(identityKey) ?? visits.length - 1;
      selectedVisitIndexes.set(identityKey, visits.length);
      if (await loadHistory(true)) {
        setStatus(`Đã thêm lượt tham quan tại ${place.name}.`);
      } else {
        selectedVisitIndexes.set(identityKey, previousIndex);
      }
    } catch (error) {
      console.error('Không thể thêm lượt tham quan:', error);
      setStatus(
        error instanceof Error
          ? error.message
          : 'Không thể thêm lượt tham quan.',
        true,
      );
    } finally {
      button.disabled = false;
    }
  }

  function createVisitedPlaceCard(place, identityKey, visits) {
    const item = document.createElement('li');
    const card = document.createElement('article');
    const imageRegion = document.createElement('div');
    const fallback = document.createElement('span');
    const type = document.createElement('span');
    const activityBadge =
      window.DestinationInteractionWidgets.createStatusBadge(
        place.status ?? false,
      );
    const content = document.createElement('div');
    const title = document.createElement('h3');
    const address = document.createElement('p');
    const summary = document.createElement('p');
    const openButton = document.createElement('button');
    const revisitButton = document.createElement('button');
    const latestVisit = visits[visits.length - 1];
    const allVisitPhotos = visits.flatMap((visit) =>
      Array.isArray(visit.photos) ? visit.photos : [],
    );
    const latestPhotoUrl =
      allVisitPhotos.length > 0
        ? allVisitPhotos[allVisitPhotos.length - 1].url
        : null;

    item.className = 'travel-visit-item';
    card.className = 'journey-place-card journey-visited-place-card';
    imageRegion.className = 'journey-place-image';
    fallback.className = 'journey-place-image-fallback';
    fallback.textContent = place.name.trim().charAt(0).toLocaleUpperCase('vi');
    imageRegion.append(fallback);
    const previewImageUrl = latestPhotoUrl || place.imageUrl;
    if (previewImageUrl) {
      const image = document.createElement('img');
      image.src = previewImageUrl;
      image.alt = latestPhotoUrl
        ? `Ảnh check-in tại ${place.name}`
        : '';
      image.loading = 'lazy';
      image.onerror = () => image.remove();
      imageRegion.append(image);
    }
    type.className = 'journey-place-type';
    type.textContent =
      allVisitPhotos.length > 0
        ? `📷 ${allVisitPhotos.length} ảnh check-in`
        : window.siteDataText(place.type, 'Điểm đã tham quan');
    activityBadge.classList.add('journey-place-activity-badge');
    imageRegion.append(type, activityBadge);
    content.className = 'journey-place-content';
    title.textContent = place.name;
    address.className = 'journey-place-address';
    address.textContent = window.siteDataText(
      place.address || place.parentName,
      'Nghệ An',
    );
    summary.className = 'journey-visited-summary';
    summary.textContent = `${visits.length} lượt ghé · ${allVisitPhotos.length} ảnh check-in · Gần nhất ${formatDate(latestVisit.visitedAt)}`;
    openButton.type = 'button';
    openButton.className = 'journey-visited-open-button';
    openButton.textContent =
      allVisitPhotos.length > 0
        ? `Xem kho ảnh check-in (${allVisitPhotos.length}) →`
        : 'Thêm ảnh check-in →';
    openButton.addEventListener('click', () => openVisitDialog(identityKey));
    content.append(title, address, summary, openButton);
    content.append(
      window.DestinationInteractionWidgets.mount(
        {
          source: place.source,
          id: place.id,
        },
        place.name,
      ),
    );
    revisitButton.type = 'button';
    revisitButton.className = 'journey-visited-revisit-button';
    revisitButton.textContent = '↻ Tham quan lại';
    revisitButton.disabled =
      !Number.isFinite(place.lat) || !Number.isFinite(place.lng);
    if (revisitButton.disabled) {
      revisitButton.title = 'Địa điểm chưa có tọa độ để thêm vào hành trình';
    }
    revisitButton.addEventListener('click', () => {
      document.dispatchEvent(
        new CustomEvent('journey-add-stop', {
          detail: { source: place.source, id: place.id },
        }),
      );
    });
    content.append(revisitButton);
    card.append(imageRegion, content);
    card.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('button')) {
        return;
      }
      openVisitDialog(identityKey);
    });
    item.append(card);
    return item;
  }

  async function loadHistory(quiet = false) {
    loginMessage.hidden = true;
    if (!quiet) setStatus('Đang tải lịch sử tham quan…');
    try {
      const response = await fetch('/api/user/travel-history', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (response.status === 401) {
        if (visitDialog.open) visitDialog.close();
        activePlaceIdentity = null;
        if (visitDialog.open) visitDialog.close();
        activePlaceIdentity = null;
        selectedVisitIndexes.clear();
        historyList.replaceChildren();
        loginMessage.hidden = false;
        setStatus('Hãy đăng nhập để xem lịch sử tham quan.', true);
        return false;
      }
      if (!response.ok) {
        throw new Error(await errorMessage(response));
      }
      const result = await response.json();
      if (!result || !Array.isArray(result.visits)) {
        throw new Error('Dữ liệu lịch sử tham quan không đúng định dạng.');
      }
      const catalogUrl =
        typeof window.siteApiUrl === 'function'
          ? window.siteApiUrl('/api/map/catalog')
          : '/api/map/catalog';
      const catalogResponse = await fetch(catalogUrl, { cache: 'no-store' });
      if (!catalogResponse.ok) {
        throw new Error(
          `Không tải được dữ liệu điểm đến (HTTP ${catalogResponse.status}).`,
        );
      }
      const catalog = await catalogResponse.json();
      if (!catalog || !Array.isArray(catalog.places)) {
        throw new Error('Dữ liệu danh mục điểm đến không đúng định dạng.');
      }
      placesByIdentity = new Map(
        catalog.places
          .filter(
            (place) =>
              place &&
              typeof place.id === 'string' &&
              typeof place.source === 'string',
          )
          .map((place) => [JSON.stringify([place.source, place.id]), place]),
      );
      const groupedVisits = new Map();
      result.visits.forEach((visit) => {
        const key = JSON.stringify([visit.source, visit.destinationId]);
        const place = placesByIdentity.get(key) || {
          id: visit.destinationId,
          source: visit.source,
          name: visit.destinationName,
          type: 'Điểm đã tham quan',
        };
        placesByIdentity.set(key, place);
        const visits = groupedVisits.get(key) || [];
        visits.push(visit);
        groupedVisits.set(key, visits);
      });
      visitsByIdentity = groupedVisits;
      const wasDialogOpen = visitDialog.open;
      historyList.replaceChildren();
      if (result.visits.length === 0) {
        if (visitDialog.open) visitDialog.close();
        activePlaceIdentity = null;
        selectedVisitIndexes.clear();
        const empty = document.createElement('li');
        empty.className = 'travel-history-empty';
        empty.textContent =
          'Bạn chưa đánh dấu điểm tham quan nào. Hãy thêm điểm dừng và đánh dấu sau khi ghé thăm.';
        historyList.append(empty);
      } else {
        groupedVisits.forEach((visits, key) => {
          historyList.append(
            createVisitedPlaceCard(placesByIdentity.get(key), key, visits),
          );
        });
        if (wasDialogOpen && activePlaceIdentity) {
          if (groupedVisits.has(activePlaceIdentity)) {
            openVisitDialog(activePlaceIdentity, false);
          } else {
            visitDialog.close();
            activePlaceIdentity = null;
          }
        }
      }
      if (!quiet) {
        setStatus(
          result.visits.length
            ? `Đã lưu ${result.visits.length} điểm tham quan.`
            : 'Chưa có điểm tham quan nào được ghi nhận.',
        );
      }
      return true;
    } catch (error) {
      console.error('Không thể tải lịch sử tham quan:', error);
      setStatus(
        error instanceof Error
          ? error.message
          : 'Không thể tải lịch sử tham quan.',
        true,
      );
      return false;
    }
  }

  document.addEventListener('journey-history-tab-open', () => {
    void loadHistory();
  });
})();
