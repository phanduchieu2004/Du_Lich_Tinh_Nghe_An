import { sortByDestinationPopularity } from './destination-ranking.js';

(() => {
  const MAX_STOPS = 10;
  const PAGE_SIZE = 12;
  const SAVED_ITINERARY_KEY = 'atlas-nghe-an-itinerary';
  const SAVED_FOR_LATER_KEY = 'atlas-nghe-an-later-places';
  const GROUPS = [
    { key: 'destinations', label: 'Điểm đến' },
    { key: 'events', label: 'Lễ hội & sự kiện' },
    { key: 'services', label: 'Tour & dịch vụ' },
    { key: 'culture', label: 'Văn hóa' },
  ];

  const placesContainer = document.getElementById('journeyPlaces');
  const groupFilters = document.getElementById('journeyGroupFilters');
  const journeyViewTabs = document.querySelector('.journey-view-tabs');
  const searchInput = document.getElementById('journeySearch');
  const resultCount = document.getElementById('journeyResultCount');
  const loadMoreButton = document.getElementById('journeyLoadMore');
  const stopsContainer = document.getElementById('journeyStops');
  const stopCount = document.getElementById('journeyStopCount');
  const emptyState = document.getElementById('journeyEmpty');
  const openMapButton = document.getElementById('journeyOpenMap');
  const transportSelect = document.getElementById('journeyTransport');
  const status = document.getElementById('journeyStatus');
  const pinStatus = document.getElementById('journeyPinStatus');
  const historyPanel = document.getElementById('journeyHistoryPanel');
  const areaSurveyDialog = document.getElementById('journeyAreaSurveyDialog');
  const areaSurveyTitle = document.getElementById('journeyAreaSurveyTitle');
  const areaSurveyQuestion = document.getElementById(
    'journeyAreaSurveyQuestion',
  );
  const areaSurveyProgress = document.getElementById(
    'journeyAreaSurveyProgress',
  );
  const areaSurveyPlaces = document.getElementById('journeyAreaSurveyPlaces');
  const placesById = new Map();
  const interactionStates = new Map();
  const pinnedPlaceKeys = new Set();
  const visitedPlaceKeys = new Set();
  const savedForLaterPlaceKeys = new Set();
  let places = [];
  let selectedIds = [];
  const requestedGroup = new URLSearchParams(window.location.search).get('group');
  let activeGroup = GROUPS.some(({ key }) => key === requestedGroup)
    ? requestedGroup
    : 'unvisited';
  let activeJourneyView = 'unvisited';
  let visibleLimit = PAGE_SIZE;
  let pinnedSessionAuthenticated = null;
  let pinnedPlacesLoaded = false;
  let pinnedPlacesError = false;
  groupFilters.querySelectorAll('button[data-group]').forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.group === activeGroup),
    );
  });

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('error', isError);
  }

  function hasCoordinates(place) {
    return Number.isFinite(place.lat) && Number.isFinite(place.lng);
  }

  function destinationIdentity(place) {
    return {
      source: place.source || 'database',
      id: place.id,
    };
  }

  function detailUrl(place) {
    const feed =
      place.source === 'festivals'
        ? 'le-hoi'
        : place.source === 'cultural-events'
          ? 'su-kien'
          : null;
    if (!feed) return `/chi-tiet/${encodeURIComponent(place.id)}`;
    const query = new URLSearchParams({
      feed,
      record: place.id,
    });
    return `/chi-tiet/${encodeURIComponent(place.name)}?${query}`;
  }

  function destinationIdentityKey(place) {
    const identity = destinationIdentity(place);
    return JSON.stringify([identity.source, identity.id]);
  }

  function destinationIdentityKeyFrom(source, id) {
    return JSON.stringify([source, id]);
  }

  function isDestinationIdentityKey(value) {
    if (typeof value !== 'string') return false;
    try {
      const identity = JSON.parse(value);
      return (
        Array.isArray(identity) &&
        identity.length === 2 &&
        identity.every((part) => typeof part === 'string' && part.length > 0)
      );
    } catch {
      return false;
    }
  }

  function getAreaPlaces(place) {
    const normalizeName = (name) =>
      String(name || '')
        .trim()
        .toLocaleLowerCase('vi');
    const placeName = normalizeName(place.name);
    const siblingsParent = normalizeName(place.parentName);
    const sameSource = places.filter(
      (candidate) => candidate.source === place.source,
    );
    const children = sameSource.filter(
      (candidate) =>
        candidate.id !== place.id &&
        normalizeName(candidate.parentName) === placeName,
    );
    const relatedPlaces = children.length
      ? [place, ...children]
      : siblingsParent
        ? sameSource.filter(
            (candidate) =>
              normalizeName(candidate.parentName) === siblingsParent,
          )
        : [place];
    const uniquePlaces = new Map(
      relatedPlaces.map((candidate) => [
        destinationIdentityKey(candidate),
        candidate,
      ]),
    );
    uniquePlaces.set(destinationIdentityKey(place), place);
    return {
      name: children.length ? place.name : place.parentName || place.name,
      places: [...uniquePlaces.values()],
    };
  }

  function renderAreaSurvey(place) {
    const area = getAreaPlaces(place);
    const visitedCount = area.places.filter((candidate) =>
      visitedPlaceKeys.has(destinationIdentityKey(candidate)),
    ).length;
    const missingCount = area.places.length - visitedCount;
    areaSurveyTitle.textContent = area.name;
    areaSurveyQuestion.textContent = `Bạn đã tham quan hết ${area.name} chưa?`;
    areaSurveyProgress.textContent = missingCount
      ? `Đã đi ${visitedCount}/${area.places.length} điểm. Còn ${missingCount} điểm chưa đi; bạn có thể thêm vào hành trình để ghé tiếp.`
      : `Đã đi đủ ${area.places.length}/${area.places.length} điểm hiện có trong khu vực này.`;
    areaSurveyPlaces.replaceChildren();

    area.places.forEach((candidate) => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const state = document.createElement('span');
      const addButton = document.createElement('button');
      const hasVisited = visitedPlaceKeys.has(
        destinationIdentityKey(candidate),
      );
      const alreadySelected = selectedIds.includes(candidate.id);
      item.className = `journey-area-survey-place${hasVisited ? ' is-visited' : ''}`;
      name.className = 'journey-area-survey-place-name';
      name.textContent = candidate.name;
      state.className = 'journey-area-survey-state';
      state.textContent = hasVisited ? '✓ Đã đi' : 'Chưa đi';
      addButton.type = 'button';
      addButton.className = 'journey-area-survey-add';
      addButton.disabled =
        hasVisited ||
        alreadySelected ||
        !hasCoordinates(candidate) ||
        selectedIds.length >= MAX_STOPS;
      addButton.textContent = hasVisited
        ? 'Đã đi'
        : alreadySelected
          ? 'Đã thêm'
          : hasCoordinates(candidate)
            ? '+ Thêm điểm dừng'
            : 'Thiếu tọa độ';
      addButton.addEventListener('click', () => {
        if (addPlaceToItinerary(candidate)) renderAreaSurvey(place);
      });
      item.append(name, state, addButton);
      areaSurveyPlaces.append(item);
    });

    if (!areaSurveyDialog.open) areaSurveyDialog.showModal();
  }

  function restoreSavedItinerary() {
    try {
      const saved = window.localStorage.getItem(SAVED_ITINERARY_KEY);
      if (!saved) return;

      const parsed = JSON.parse(saved);
      if (
        !parsed ||
        !Array.isArray(parsed.placeIds) ||
        !['driving', 'walking'].includes(parsed.profile)
      ) {
        throw new Error('Dữ liệu lộ trình đã lưu không đúng định dạng.');
      }

      selectedIds = [...new Set(
        parsed.placeIds.filter(
          (id) =>
            typeof id === 'string' &&
            placesById.has(id) &&
            hasCoordinates(placesById.get(id)),
        ),
      )].slice(0, MAX_STOPS);
      transportSelect.value = parsed.profile;
    } catch (error) {
      console.error('Không thể khôi phục hành trình đã lưu:', error);
      showStatus(
        'Không đọc được hành trình đã lưu. Hãy tạo một hành trình mới.',
        true,
      );
    }
  }

  function persistItinerary() {
    try {
      window.localStorage.setItem(
        SAVED_ITINERARY_KEY,
        JSON.stringify({
          placeIds: selectedIds,
          profile: transportSelect.value,
        }),
      );
      return true;
    } catch (error) {
      console.error('Không thể lưu hành trình trên thiết bị:', error);
      return false;
    }
  }

  function restoreSavedForLater() {
    try {
      const saved = window.localStorage.getItem(SAVED_FOR_LATER_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (
        !Array.isArray(parsed) ||
        parsed.some((key) => !isDestinationIdentityKey(key))
      ) {
        throw new Error('Dữ liệu danh sách Đi sau không đúng định dạng.');
      }
      parsed.forEach((key) => savedForLaterPlaceKeys.add(key));
    } catch (error) {
      console.error('Không thể khôi phục danh sách Đi sau:', error);
      showStatus(
        'Không đọc được danh sách hành trình. Hãy tải lại trang hoặc kiểm tra bộ nhớ trình duyệt.',
        true,
      );
    }
  }

  function persistSavedForLater() {
    try {
      window.localStorage.setItem(
        SAVED_FOR_LATER_KEY,
        JSON.stringify([...savedForLaterPlaceKeys]),
      );
      return true;
    } catch (error) {
      console.error('Không thể lưu danh sách Đi sau:', error);
      return false;
    }
  }

  function removePlaceFromLater(place) {
    const key = destinationIdentityKey(place);
    if (!savedForLaterPlaceKeys.delete(key)) return;
    if (!persistSavedForLater()) {
      savedForLaterPlaceKeys.add(key);
      showStatus(
        'Không thể cập nhật danh sách hành trình trên thiết bị này.',
        true,
      );
      return;
    }
    renderGroupCounts();
    renderPlaces();
    showStatus(`Đã bỏ ${place.name} khỏi danh sách hành trình.`);
  }

  function renderGroupCounts() {
    const counts = new Map(GROUPS.map(({ key }) => [key, 0]));
    places.forEach((place) => {
      counts.set(place.group, (counts.get(place.group) || 0) + 1);
    });
    counts.set(
      'pinned',
      places.filter((place) => pinnedPlaceKeys.has(destinationIdentityKey(place)))
        .length,
    );
    counts.set(
      'visited',
      places.filter((place) => visitedPlaceKeys.has(destinationIdentityKey(place)))
        .length,
    );
    counts.set(
      'unvisited',
      places.filter(
        (place) => !visitedPlaceKeys.has(destinationIdentityKey(place)),
      ).length,
    );
    counts.set(
      'later',
      places.filter((place) =>
        savedForLaterPlaceKeys.has(destinationIdentityKey(place)),
      ).length,
    );

    groupFilters.querySelectorAll('button[data-group]').forEach((button) => {
      const key = button.dataset.group;
      const count =
        key === 'all'
          ? places.length
          : counts.get(key) || 0;
      button.querySelector('small').textContent = String(count);
      button.hidden =
        key !== 'all' &&
        key !== 'pinned' &&
        key !== 'visited' &&
        key !== 'later' &&
        key !== 'unvisited' &&
        count === 0;
    });
    journeyViewTabs
      .querySelectorAll('button[data-journey-view-tab]')
      .forEach((button) => {
        const key = button.dataset.journeyViewTab;
        const count =
          key === 'all'
            ? places.length
            : key === 'visited'
              ? counts.get('visited') || 0
              : counts.get('unvisited') || 0;
        button.querySelector('small').textContent = String(count);
      });
  }

  function getFilteredPlaces() {
    const query = searchInput.value.trim().toLocaleLowerCase('vi');
    return places.filter((place) => {
      const visited = visitedPlaceKeys.has(destinationIdentityKey(place));
      if (activeJourneyView === 'visited' && !visited) return false;
      if (activeJourneyView === 'unvisited' && visited) return false;
      if (
        activeGroup === 'pinned' &&
        !pinnedPlaceKeys.has(destinationIdentityKey(place))
      ) {
        return false;
      }
      if (
        activeGroup === 'later' &&
        !savedForLaterPlaceKeys.has(destinationIdentityKey(place))
      ) {
        return false;
      }
      if (
        activeGroup !== 'all' &&
        activeGroup !== 'unvisited' &&
        activeGroup !== 'pinned' &&
        activeGroup !== 'later' &&
        place.group !== activeGroup
      ) {
        return false;
      }
      if (!query) return true;
      return [
        place.name,
        place.type,
        place.address,
        place.description,
        place.parentName,
        ...(place.details || []).flatMap(({ label, value }) => [label, value]),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase('vi').includes(query));
    });
  }

  function createPlaceCard(place) {
    const card = document.createElement('article');
    const cardLink = document.createElement('a');
    const imageRegion = document.createElement('div');
    const image = document.createElement('img');
    const fallback = document.createElement('span');
    const type = document.createElement('span');
    const visitedBadge = document.createElement('span');
    const activityBadge =
      window.DestinationInteractionWidgets.createStatusBadge(place.status);
    const content = document.createElement('div');
    const title = document.createElement('h3');
    const address = document.createElement('p');
    const detailsToggle = document.createElement('button');
    const details = document.createElement('div');
    const addButton = document.createElement('button');
    const removeLaterButton =
      activeGroup === 'later' ? document.createElement('button') : null;
    const hasLocation = hasCoordinates(place);
    const isAdded = selectedIds.includes(place.id);

    const isVisited = visitedPlaceKeys.has(destinationIdentityKey(place));
    card.className = `journey-place-card${isVisited ? ' is-visited' : ''}`;
    cardLink.className = 'journey-place-card-detail-link';
    cardLink.href = detailUrl(place);
    cardLink.setAttribute('aria-label', `Xem chi tiết: ${place.name}`);
    imageRegion.className = 'journey-place-image';
    fallback.className = 'journey-place-image-fallback';
    fallback.textContent = place.name.trim().charAt(0).toLocaleUpperCase('vi');
    image.alt = '';
    image.loading = 'lazy';
    image.onerror = () => image.remove();
    imageRegion.append(fallback);
    if (place.imageUrl) {
      image.src = place.imageUrl;
      imageRegion.append(image);
    }

    type.className = 'journey-place-type';
    type.textContent = window.siteDataText(place.type, 'Điểm du lịch');
    activityBadge.classList.add('journey-place-activity-badge');
    visitedBadge.className = 'journey-place-visited-badge';
    visitedBadge.textContent = '✓ Đã đi';
    visitedBadge.hidden = !isVisited;
    imageRegion.append(type, visitedBadge, activityBadge);
    content.className = 'journey-place-content';
    title.textContent = place.name;
    address.className = 'journey-place-address';
    address.textContent = window.siteDataText(
      place.address || place.parentName,
      'Nghệ An',
    );
    const detailsId = `journey-place-details-${places.indexOf(place)}`;
    detailsToggle.className = 'journey-place-details-toggle';
    detailsToggle.type = 'button';
    detailsToggle.textContent = 'Xem chi tiết';
    detailsToggle.setAttribute('aria-expanded', 'false');
    detailsToggle.setAttribute('aria-controls', detailsId);
    details.className = 'journey-place-details';
    details.id = detailsId;
    details.hidden = true;
    const detailRows = [
      ['Giới thiệu', place.description],
      ...(place.details || []).map(({ label, value }) => [label, value]),
      [
        'Tọa độ',
        hasLocation ? `${place.lat}, ${place.lng}` : '',
      ],
    ];
    let detailRowCount = 0;
    detailRows.forEach(([label, value]) => {
      if (!label || !value || detailRowCount >= 5) return;
      const row = document.createElement('p');
      const heading = document.createElement('strong');
      heading.textContent = `${label}: `;
      const valueText = document.createElement('span');
      valueText.textContent = String(value);
      row.append(heading, valueText);
      details.append(row);
      detailRowCount += 1;
    });
    if (detailRowCount === 0) {
      const emptyDetails = document.createElement('p');
      emptyDetails.textContent = 'Chưa có mô tả chi tiết cho địa điểm này.';
      details.append(emptyDetails);
    }
    const detailLink = document.createElement('a');
    detailLink.href = detailUrl(place);
    detailLink.textContent = 'Mở trang chi tiết';
    details.append(detailLink);
    detailsToggle.addEventListener('click', () => {
      details.hidden = !details.hidden;
      detailsToggle.setAttribute('aria-expanded', String(!details.hidden));
      detailsToggle.textContent = details.hidden ? 'Xem chi tiết' : 'Thu gọn';
    });
    addButton.className = 'journey-add-stop';
    addButton.type = 'button';
    addButton.disabled =
      !hasLocation || (!isAdded && selectedIds.length >= MAX_STOPS);
    addButton.textContent = isAdded
      ? '✓ Đã thêm'
      : hasLocation
        ? '+ Thêm điểm dừng'
        : 'Chưa có vị trí';
    addButton.setAttribute(
      'aria-label',
      isAdded ? `Đã thêm ${place.name} vào hành trình` : `Thêm ${place.name} vào hành trình`,
    );
    addButton.addEventListener('click', () => {
      if (selectedIds.includes(place.id)) {
        selectedIds = selectedIds.filter((id) => id !== place.id);
      } else if (selectedIds.length < MAX_STOPS) {
        selectedIds.push(place.id);
      }
      renderStops();
      renderPlaces();
    });
    if (removeLaterButton) {
      removeLaterButton.className = 'journey-remove-later';
      removeLaterButton.type = 'button';
      removeLaterButton.textContent = 'Bỏ khỏi danh sách hành trình';
      removeLaterButton.addEventListener('click', () =>
        removePlaceFromLater(place),
      );
    }

    content.append(
      title,
      address,
      window.DestinationInteractionWidgets.mount(
        destinationIdentity(place),
        place.name,
      ),
      detailsToggle,
      details,
      addButton,
      ...(removeLaterButton ? [removeLaterButton] : []),
    );
    card.append(cardLink, imageRegion, content);
    return card;
  }

  function addPlaceToItinerary(place) {
    if (!place || !hasCoordinates(place)) {
      showStatus('Địa điểm này chưa có tọa độ để thêm vào điểm dừng.', true);
      return false;
    }
    if (selectedIds.includes(place.id)) {
      showStatus(`${place.name} đã có trong điểm dừng.`);
      return false;
    }
    if (selectedIds.length >= MAX_STOPS) {
      showStatus(`Mỗi hành trình chỉ thêm tối đa ${MAX_STOPS} điểm dừng.`, true);
      return false;
    }
    selectedIds.push(place.id);
    renderStops();
    renderPlaces();
    showStatus(`Đã thêm ${place.name} vào điểm dừng.`);
    return true;
  }

  document.addEventListener('journey-add-stop', (event) => {
    const identity = event.detail;
    if (
      !identity ||
      typeof identity.source !== 'string' ||
      typeof identity.id !== 'string'
    ) {
      showStatus('Không xác định được địa điểm cần thêm.', true);
      return;
    }
    const place = places.find(
      (candidate) =>
        destinationIdentityKey(candidate) ===
        destinationIdentityKeyFrom(identity.source, identity.id),
    );
    if (!place) {
      showStatus('Không tìm thấy địa điểm này trong danh sách.', true);
      return;
    }
    addPlaceToItinerary(place);
  });

  function renderPlaces() {
    placesContainer.hidden = false;
    historyPanel.hidden = true;
    const filteredPlaces = sortByDestinationPopularity(
      getFilteredPlaces(),
      (place) =>
        interactionStates.get(destinationIdentityKey(place)),
    );
    const visiblePlaces = filteredPlaces.slice(0, visibleLimit);
    placesContainer.replaceChildren();
    resultCount.textContent = `${filteredPlaces.length} địa điểm`;

    if (visiblePlaces.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'journey-empty-results';
      if (activeGroup === 'pinned' && !pinnedPlacesLoaded) {
        empty.textContent = 'Đang tải danh sách điểm đã ghim…';
      } else if (activeGroup === 'pinned' && pinnedPlacesError) {
        empty.textContent = 'Không tải được danh sách điểm đã ghim. Hãy thử tải lại trang.';
      } else if (
        activeGroup === 'pinned' &&
        pinnedSessionAuthenticated !== true
      ) {
        empty.append('Đăng nhập để xem các điểm đã ghim theo tài khoản của bạn. ');
        const loginLink = document.createElement('a');
        const returnTo = `${window.location.pathname}${window.location.search}`;
        loginLink.href = `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}`;
        loginLink.textContent = 'Đăng nhập';
        empty.append(loginLink);
      } else if (activeGroup === 'pinned' && pinnedPlaceKeys.size === 0) {
        empty.textContent = 'Bạn chưa ghim điểm đến nào. Hãy ghim điểm từ trang khám phá.';
      } else if (
        activeGroup === 'later' &&
        !places.some((place) =>
          savedForLaterPlaceKeys.has(destinationIdentityKey(place)),
        )
      ) {
        empty.textContent = 'Chưa có điểm nào trong danh sách hành trình. Hãy mở trang chi tiết và chọn “Thêm vào hành trình”.';
      } else {
        empty.textContent = places.length
          ? 'Không tìm thấy địa điểm phù hợp. Hãy thử từ khóa hoặc danh mục khác.'
          : 'CSDL hiện chưa có địa điểm phù hợp để tạo hành trình.';
      }
      placesContainer.append(empty);
    } else {
      visiblePlaces.forEach((place) => {
        placesContainer.append(createPlaceCard(place));
      });
    }

    loadMoreButton.hidden = visiblePlaces.length >= filteredPlaces.length;
    if (!loadMoreButton.hidden) {
      loadMoreButton.textContent = `Xem thêm ${Math.min(
        PAGE_SIZE,
        filteredPlaces.length - visiblePlaces.length,
      )} địa điểm`;
    }
  }

  function renderStops() {
    stopsContainer.replaceChildren();
    selectedIds.forEach((id, index) => {
      const place = placesById.get(id);
      if (!place) return;

      const item = document.createElement('li');
      const number = document.createElement('span');
      const name = document.createElement('span');
      const visitedBadge = document.createElement('span');
      const details = document.createElement('div');
      const visitButton = document.createElement('button');
      const controls = document.createElement('div');
      const hasVisited = visitedPlaceKeys.has(destinationIdentityKey(place));
      item.className = `journey-stop-item${hasVisited ? ' is-visited' : ''}`;
      number.className = 'journey-stop-number';
      number.textContent = String(index + 1);
      name.className = 'journey-stop-name';
      name.textContent = place.name;
      details.className = 'journey-stop-details';
      details.append(name);
      if (hasVisited) {
        visitedBadge.className = 'journey-stop-visited-badge';
        visitedBadge.textContent = '✓ Đã đi';
        details.append(visitedBadge);
      }
      visitButton.className = 'journey-stop-visit';
      visitButton.type = 'button';
      visitButton.textContent = hasVisited
        ? '+ Ghi thêm lượt ghé'
        : 'Đánh dấu đã đi';
      visitButton.setAttribute(
        'aria-label',
        `${hasVisited ? 'Ghi thêm lượt ghé' : 'Đánh dấu đã đi'}: ${place.name}`,
      );
      visitButton.addEventListener('click', () => {
        void markPlaceVisited(place, visitButton);
      });
      details.append(visitButton);
      controls.className = 'journey-stop-controls';

      [
        {
          label: '↑',
          title: 'Di chuyển lên',
          disabled: index === 0,
          action: () => moveStop(index, -1),
        },
        {
          label: '↓',
          title: 'Di chuyển xuống',
          disabled: index === selectedIds.length - 1,
          action: () => moveStop(index, 1),
        },
        {
          label: '×',
          title: 'Xóa khỏi hành trình',
          disabled: false,
          action: () => {
            selectedIds.splice(index, 1);
            renderStops();
            renderPlaces();
          },
        },
      ].forEach(({ label, title, disabled, action }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.title = title;
        button.setAttribute('aria-label', `${title}: ${place.name}`);
        button.disabled = disabled;
        button.addEventListener('click', action);
        controls.append(button);
      });

      item.append(number, details, controls);
      stopsContainer.append(item);
    });

    stopCount.textContent = `${selectedIds.length} / ${MAX_STOPS}`;
    emptyState.hidden = selectedIds.length > 0;
    openMapButton.disabled = selectedIds.length === 0;
  }

  async function markPlaceVisited(place, button) {
    button.disabled = true;
    try {
      const response = await fetch(
        window.siteApiUrl('/api/user/travel-history'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            ...destinationIdentity(place),
            name: place.name,
            latitude: place.lat,
            longitude: place.lng,
          }),
        },
      );
      if (response.status === 401) {
        const returnTo = `${window.location.pathname}${window.location.search}`;
        window.location.assign(
          `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}`,
        );
        return;
      }
      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          result.message ||
            `Không thể lưu điểm tham quan (HTTP ${response.status}).`,
        );
      }
      const result = await response.json();
      const scrollPosition = {
        left: window.scrollX,
        top: window.scrollY,
      };
      visitedPlaceKeys.add(destinationIdentityKey(place));
      const removedFromItinerary = selectedIds.includes(place.id);
      selectedIds = selectedIds.filter((id) => id !== place.id);
      const itinerarySaved =
        !removedFromItinerary || persistItinerary();
      renderGroupCounts();
      renderStops();
      renderPlaces();
      if (itinerarySaved) {
        showStatus(
          result.created
            ? `Đã lưu điểm tham quan thứ ${result.visit.visitOrder}: ${place.name}.`
            : `${place.name} đã có trong lịch sử tham quan.`,
        );
      } else {
        showStatus(
          `Đã ghi nhận ${place.name} là đã đi nhưng không thể cập nhật lộ trình đã lưu trên thiết bị.`,
          true,
        );
      }
      renderAreaSurvey(place);
      window.requestAnimationFrame(() => {
        window.scrollTo(scrollPosition.left, scrollPosition.top);
      });
    } catch (error) {
      console.error('Không thể ghi nhận điểm tham quan:', error);
      showStatus(
        error instanceof Error
          ? error.message
          : 'Không thể lưu điểm tham quan.',
        true,
      );
      button.disabled = false;
    }
  }

  async function loadVisitedPlaces() {
    try {
      const response = await fetch(
        window.siteApiUrl('/api/user/travel-history/visited'),
        { cache: 'no-store', credentials: 'same-origin' },
      );
      if (response.status === 401) return;
      if (!response.ok) {
        throw new Error(
          `Không tải được lịch sử tham quan (HTTP ${response.status}).`,
        );
      }
      const result = await response.json();
      if (!result || !Array.isArray(result.visited)) {
        throw new Error('Dữ liệu lịch sử tham quan không đúng định dạng.');
      }
      result.visited.forEach(({ source, id }) => {
        if (typeof source === 'string' && typeof id === 'string') {
          visitedPlaceKeys.add(destinationIdentityKeyFrom(source, id));
        }
      });
      const previousStopCount = selectedIds.length;
      selectedIds = selectedIds.filter((id) => {
        const place = placesById.get(id);
        return (
          !place || !visitedPlaceKeys.has(destinationIdentityKey(place))
        );
      });
      const itinerarySaved =
        selectedIds.length === previousStopCount || persistItinerary();
      renderGroupCounts();
      renderStops();
      renderPlaces();
      if (!itinerarySaved) {
        showStatus(
          'Đã bỏ các điểm đã đi khỏi hành trình hiện tại nhưng không thể cập nhật lộ trình đã lưu trên thiết bị.',
          true,
        );
      }

    } catch (error) {
      console.error('Không thể tải trạng thái điểm tham quan:', error);
      showStatus(
        'Không tải được trạng thái lịch sử tham quan. Bạn vẫn có thể thử đánh dấu lại.',
        true,
      );
    }
  }

  async function loadJourneyInteractions() {
    const identities = places.map(destinationIdentity);
    const batches = [];
    for (let offset = 0; offset < identities.length; offset += 100) {
      batches.push(identities.slice(offset, offset + 100));
    }
    for (const batch of batches) {
      const response = await fetch(
        window.siteApiUrl(
          `/api/destination-interactions?${new URLSearchParams({
            destinations: JSON.stringify(batch),
          })}`,
        ),
        { cache: 'no-store', credentials: 'same-origin' },
      );
      if (!response.ok) {
        throw new Error(
          `Không tải được mức tương tác (HTTP ${response.status}).`,
        );
      }
      const result = await response.json();
      if (!Array.isArray(result?.interactions)) {
        throw new Error('Dữ liệu tương tác không hợp lệ.');
      }
      result.interactions.forEach((state) =>
        interactionStates.set(
          destinationIdentityKeyFrom(state.source, state.id),
          state,
        ),
      );
    }
    renderPlaces();
  }

  function moveStop(index, offset) {
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= selectedIds.length) return;
    [selectedIds[index], selectedIds[targetIndex]] = [
      selectedIds[targetIndex],
      selectedIds[index],
    ];
    renderStops();
  }

  function renderFeature() {
    const candidates = places
      .filter((place) => hasCoordinates(place))
      .sort((first, second) => first.name.length - second.name.length);
    const featuredPlace =
      candidates.find((place) => place.imageUrl && place.name.length <= 70) ||
      candidates.find((place) => place.name.length <= 70) ||
      candidates.find((place) => place.imageUrl) ||
      candidates[0];
    if (!featuredPlace) return;

    const image = document.getElementById('journeyHeroImage');
    const feature = document.getElementById('journeyFeature');
    image.src = featuredPlace.imageUrl;
    image.hidden = false;
    image.onerror = () => {
      image.remove();
    };
    document.getElementById('journeyFeatureName').textContent =
      featuredPlace.name;
    document.getElementById('journeyFeatureAddress').textContent =
      window.siteDataText(
        featuredPlace.address || featuredPlace.parentName,
        'Nghệ An',
      );
    feature.hidden = false;
  }

  async function loadCatalog() {
    try {
      if (typeof window.siteApiUrl !== 'function') {
        throw new Error('Thiếu cấu hình địa chỉ API của trang.');
      }
      const response = await fetch(window.siteApiUrl('/api/map/catalog'));
      if (!response.ok) {
        throw new Error(`Tải danh mục du lịch thất bại (HTTP ${response.status}).`);
      }
      const catalog = await response.json();
      if (!catalog || !Array.isArray(catalog.places)) {
        throw new Error('Dữ liệu danh mục du lịch không đúng định dạng.');
      }

      places = catalog.places.filter(
        (place) =>
          place &&
          typeof place.id === 'string' &&
          typeof place.name === 'string' &&
          GROUPS.some(({ key }) => key === (place.group || 'destinations')),
      );
      places = places.map((place) => ({
        ...place,
        group: place.group || 'destinations',
      }));
      places.forEach((place) => placesById.set(place.id, place));

      document.getElementById('journeyPlaceCount').textContent =
        String(places.length);
      document.getElementById('journeyLocatedCount').textContent = String(
        places.filter(hasCoordinates).length,
      );
      renderFeature();
      restoreSavedForLater();
      renderGroupCounts();
      restoreSavedItinerary();
      renderStops();
      renderPlaces();
      void loadPinnedPlaces();
      void loadVisitedPlaces();
      void loadJourneyInteractions().catch((error) => {
        console.error('Không thể tải mức tương tác hành trình.', error);
      });
    } catch (error) {
      console.error('Không thể tải dữ liệu hành trình:', error);
      resultCount.textContent = 'Dữ liệu chưa tải được';
      showStatus(
        'Không tải được dữ liệu từ CSDL. Hãy tải lại trang hoặc thử lại sau.',
        true,
      );
      placesContainer.replaceChildren();
      const empty = document.createElement('p');
      empty.className = 'journey-empty-results';
      empty.textContent = 'Không thể kết nối tới danh mục điểm đến.';
      placesContainer.append(empty);
    }
  }

  async function loadPinnedPlaces() {
    pinnedPlaceKeys.clear();
    try {
      for (let offset = 0; offset < places.length; offset += 100) {
        const batch = places.slice(offset, offset + 100);
        const query = new URLSearchParams({
          destinations: JSON.stringify(batch.map(destinationIdentity)),
        });
        const response = await fetch(
          window.siteApiUrl(`/api/destination-interactions?${query}`),
        );
        if (!response.ok) {
          throw new Error(
            `Tải danh sách điểm đã ghim thất bại (HTTP ${response.status}).`,
          );
        }
        const result = await response.json();
        if (
          typeof result?.authenticated !== 'boolean' ||
          !Array.isArray(result.interactions)
        ) {
          throw new Error('Dữ liệu điểm đã ghim không đúng định dạng.');
        }
        if (
          pinnedSessionAuthenticated !== null &&
          pinnedSessionAuthenticated !== result.authenticated
        ) {
          throw new Error('Trạng thái đăng nhập thay đổi khi tải điểm đã ghim.');
        }
        pinnedSessionAuthenticated = result.authenticated;
        result.interactions.forEach((interaction) => {
          if (
            interaction?.pinned === true &&
            typeof interaction.source === 'string' &&
            typeof interaction.id === 'string'
          ) {
            pinnedPlaceKeys.add(
              JSON.stringify([interaction.source, interaction.id]),
            );
          }
        });
      }
      pinnedPlacesLoaded = true;
      pinStatus.hidden = true;
    } catch (error) {
      console.error('Không thể tải danh sách điểm đã ghim:', error);
      pinnedPlaceKeys.clear();
      pinnedPlacesLoaded = true;
      pinnedPlacesError = true;
      pinStatus.textContent =
        'Không thể tải danh sách điểm đã ghim. Vui lòng thử lại sau.';
      pinStatus.classList.add('error');
      pinStatus.hidden = false;
    }
    renderGroupCounts();
    renderPlaces();
  }

  journeyViewTabs.addEventListener('click', (event) => {
    const viewButton = event.target.closest('button[data-journey-view-tab]');
    if (!viewButton) return;
    activeJourneyView = viewButton.dataset.journeyViewTab;
    journeyViewTabs
      .querySelectorAll('button[data-journey-view-tab]')
      .forEach((button) => {
        const active = button === viewButton;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('active', active);
      });
    visibleLimit = PAGE_SIZE;
    historyPanel.hidden = true;
    renderPlaces();
  });

  groupFilters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-group]');
    if (!button) return;
    activeGroup = button.dataset.group;
    visibleLimit = PAGE_SIZE;
    groupFilters.querySelectorAll('button[data-group]').forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    const url = new URL(window.location.href);
    if (activeGroup === 'later') {
      url.searchParams.set('tab', 'later');
    } else {
      url.searchParams.delete('tab');
    }
    if (GROUPS.some(({ key }) => key === activeGroup)) {
      url.searchParams.set('group', activeGroup);
    } else {
      url.searchParams.delete('group');
    }
    window.history.replaceState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
    historyPanel.hidden = true;
    renderPlaces();
  });

  searchInput.addEventListener('input', () => {
    visibleLimit = PAGE_SIZE;
    renderPlaces();
  });

  loadMoreButton.addEventListener('click', () => {
    visibleLimit += PAGE_SIZE;
    renderPlaces();
  });

  openMapButton.addEventListener('click', () => {
    if (selectedIds.length === 0) {
      showStatus('Hãy thêm ít nhất một điểm dừng trước khi mở bản đồ.', true);
      return;
    }
    if (!persistItinerary()) {
      showStatus(
        'Không thể lưu hành trình trên thiết bị này. Hãy kiểm tra quyền lưu trữ của trình duyệt.',
        true,
      );
      return;
    }
    window.location.href = '/ban-do?itinerary=1';
  });

  document
    .querySelector('.journey-hero-actions a[href="#journeyBuilder"]')
    .addEventListener('click', () => {
      document.getElementById('journeySearch').focus({ preventScroll: true });
    });

  renderStops();
  const initialTab = new URLSearchParams(window.location.search).get('tab');
  if (initialTab === 'history') {
    groupFilters
      .querySelector('button[data-journey-view-tab="visited"]')
      .click();
  } else if (initialTab === 'later') {
    const initialTabButton = groupFilters.querySelector(
      'button[data-group="later"]',
    );
    initialTabButton.click();
  }
  void loadCatalog();
})();
