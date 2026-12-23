import { sortByDestinationPopularity } from './diem-den-xep-hang.js';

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
  const accountScopeLabel = document.getElementById('journeyAccountScope');
  const newRouteButton = document.getElementById('journeyNewRouteButton');
  const emptyState = document.getElementById('journeyEmpty');
  const openMapButton = document.getElementById('journeyOpenMap');
  const transportSelect = document.getElementById('journeyTransport');
  const status = document.getElementById('journeyStatus');
  const pinStatus = document.getElementById('journeyPinStatus');
  const historyPanel = document.getElementById('journeyHistoryPanel');
  const checkinDialog = document.getElementById('journeyCheckinDialog');
  const checkinTitle = document.getElementById('journeyCheckinTitle');
  const checkinAddress = document.getElementById('journeyCheckinAddress');
  const checkinGpsCard = document.getElementById('journeyCheckinGpsCard');
  const checkinGpsStatus = document.getElementById('journeyCheckinGpsStatus');
  const checkinGpsMeta = document.getElementById('journeyCheckinGpsMeta');
  const checkinRecheckBtn = document.getElementById('journeyCheckinRecheck');
  const checkinOverrideWrap = document.getElementById(
    'journeyCheckinOverrideWrap',
  );
  const checkinOverride = document.getElementById('journeyCheckinOverride');
  const checkinPhotoCount = document.getElementById('journeyCheckinPhotoCount');
  const checkinCameraInput = document.getElementById(
    'journeyCheckinCameraInput',
  );
  const checkinFileInput = document.getElementById('journeyCheckinFileInput');
  const checkinPreviews = document.getElementById('journeyCheckinPreviews');
  const checkinFeedback = document.getElementById('journeyCheckinFeedback');
  const checkinCancelBtn = document.getElementById('journeyCheckinCancel');
  const checkinSubmitBtn = document.getElementById('journeyCheckinSubmit');
  const areaSurveyDialog = document.getElementById('journeyAreaSurveyDialog');
  const areaSurveyTitle = document.getElementById('journeyAreaSurveyTitle');
  const areaSurveyQuestion = document.getElementById(
    'journeyAreaSurveyQuestion',
  );
  const areaSurveyProgress = document.getElementById(
    'journeyAreaSurveyProgress',
  );
  const areaSurveyPlaces = document.getElementById('journeyAreaSurveyPlaces');
  const aiSubtitle = document.getElementById('journeyAiSubtitle');
  const aiThemeSelect = document.getElementById('journeyAiTheme');
  const aiRadiusSelect = document.getElementById('journeyAiRadius');
  const aiSuggestBtn = document.getElementById('journeyAiSuggestBtn');
  const aiStatus = document.getElementById('journeyAiStatus');
  const aiOptimizeBox = document.getElementById('journeyAiOptimize');
  const aiOptimizeText = document.getElementById('journeyAiOptimizeText');
  const aiOptimizeBtn = document.getElementById('journeyAiOptimizeBtn');
  const aiList = document.getElementById('journeyAiList');
  const aiFooter = document.getElementById('journeyAiFooter');
  const aiAddAllBtn = document.getElementById('journeyAiAddAllBtn');
  const aiAskChatBtn = document.getElementById('journeyAiAskChatBtn');
  const placesById = new Map();
  const interactionStates = new Map();
  const pinnedPlaceKeys = new Set();
  const visitedPlaceKeys = new Set();
  const savedForLaterPlaceKeys = new Set();
  let places = [];
  let selectedIds = [];
  let aiSuggestions = [];
  let aiRouteOptimization = null;
  let aiHasRequested = false;
  let aiLoading = false;
  let cachedUserLocation = null;
  let activeAccountScope = {
    scopeKey: 'guest',
    role: 'guest',
    email: null,
    displayName: null,
    authenticated: false,
  };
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

  function updateAccountScopeUi() {
    if (!accountScopeLabel) return;
    if (activeAccountScope?.authenticated) {
      const label =
        activeAccountScope.displayName ||
        activeAccountScope.email ||
        'Tài khoản hiện tại';
      accountScopeLabel.textContent = `Tài khoản: ${label}`;
      accountScopeLabel.title = activeAccountScope.email || label;
      accountScopeLabel.classList.add('is-authenticated');
    } else {
      accountScopeLabel.textContent = 'Chế độ khách · Lưu riêng thiết bị';
      accountScopeLabel.title = 'Đăng nhập để lưu lộ trình riêng theo tài khoản của bạn';
      accountScopeLabel.classList.remove('is-authenticated');
    }
  }

  function restoreSavedItinerary() {
    try {
      const store = window.AccountItineraryStore;
      let parsed = null;
      if (store && typeof store.readItinerary === 'function') {
        parsed = store.readItinerary(activeAccountScope.scopeKey);
      } else {
        const saved = window.localStorage.getItem(SAVED_ITINERARY_KEY);
        parsed = saved ? JSON.parse(saved) : null;
      }
      if (!parsed) {
        selectedIds = [];
        return;
      }

      if (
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
      selectedIds = [];
      showStatus(
        'Không đọc được hành trình đã lưu. Hãy tạo một hành trình mới.',
        true,
      );
    }
  }

  function persistItinerary() {
    try {
      const payload = {
        placeIds: selectedIds,
        profile: transportSelect.value,
      };
      const store = window.AccountItineraryStore;
      if (store && typeof store.writeItinerary === 'function') {
        return store.writeItinerary(payload, activeAccountScope.scopeKey);
      }
      window.localStorage.setItem(SAVED_ITINERARY_KEY, JSON.stringify(payload));
      return true;
    } catch (error) {
      console.error('Không thể lưu hành trình theo tài khoản:', error);
      return false;
    }
  }

  function startNewItinerary() {
    const hadPreviousStops = selectedIds.length > 0;
    const store = window.AccountItineraryStore;
    if (store && typeof store.clearItinerary === 'function') {
      store.clearItinerary(activeAccountScope.scopeKey);
    } else {
      try {
        window.localStorage.removeItem(SAVED_ITINERARY_KEY);
      } catch {
        // Ignore storage errors when clearing.
      }
    }
    selectedIds = [];
    aiSuggestions = [];
    aiRouteOptimization = null;
    aiHasRequested = false;
    if (aiOptimizeBox) aiOptimizeBox.hidden = true;
    if (aiOptimizeBtn) aiOptimizeBtn.hidden = true;
    if (aiList) {
      aiList.hidden = true;
      aiList.replaceChildren();
    }
    if (aiFooter) aiFooter.hidden = true;
    if (aiStatus) {
      aiStatus.hidden = true;
      aiStatus.textContent = '';
      aiStatus.classList.remove('is-error');
    }
    renderStops();
    renderPlaces();
    showStatus(
      hadPreviousStops
        ? 'Đã xóa lộ trình cũ và tạo lộ trình mới. Hãy chọn các điểm dừng mới cho hành trình của bạn.'
        : 'Đã sẵn sàng cho lộ trình mới. Hãy chọn các điểm dừng từ danh sách bên trái.',
    );
  }

  function restoreSavedForLater() {
    savedForLaterPlaceKeys.clear();
    try {
      const store = window.AccountItineraryStore;
      let parsed = null;
      if (store && typeof store.readLaterPlaces === 'function') {
        parsed = store.readLaterPlaces(activeAccountScope.scopeKey);
      } else {
        const saved = window.localStorage.getItem(SAVED_FOR_LATER_KEY);
        parsed = saved ? JSON.parse(saved) : [];
      }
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
      const store = window.AccountItineraryStore;
      if (store && typeof store.writeLaterPlaces === 'function') {
        return store.writeLaterPlaces(
          [...savedForLaterPlaceKeys],
          activeAccountScope.scopeKey,
        );
      }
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
      const isPinned = pinnedPlaceKeys.has(destinationIdentityKey(place));
      if (activeGroup === 'pinned') {
        if (!isPinned) return false;
      } else if (isPinned) {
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
      persistItinerary();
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
    persistItinerary();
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
        openCheckinDialog(place, visitButton);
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
            persistItinerary();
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
    updateAiPromptState();
    renderAiSuggestions();
  }

  function updateAiPromptState() {
    if (!aiSubtitle || !aiSuggestBtn) return;
    if (selectedIds.length === 0) {
      aiSubtitle.textContent =
        'Chưa chọn địa điểm nào — AI sẽ định vị và gợi ý các điểm du lịch đẹp gần vị trí hiện tại của bạn.';
    } else if (selectedIds.length === 1) {
      const stop = placesById.get(selectedIds[0]);
      aiSubtitle.textContent = stop
        ? `AI sẽ gợi ý các điểm du lịch đẹp gần ${stop.name} để kết nối thành lộ trình thuận đường.`
        : 'AI sẽ gợi ý các điểm du lịch đẹp gần địa điểm bạn đã chọn.';
    } else {
      aiSubtitle.textContent = `AI sẽ gợi ý điểm du lịch đẹp gần ${selectedIds.length} điểm dừng của bạn và tối ưu thứ tự tuyến đi.`;
    }
    const labelSpan = aiSuggestBtn.querySelector('span:last-child');
    if (labelSpan && !aiLoading) {
      if (selectedIds.length === 0) {
        labelSpan.textContent = aiHasRequested
          ? 'Cập nhật gợi ý AI gần vị trí của tôi'
          : 'Gợi ý điểm du lịch gần tôi bằng AI';
      } else {
        labelSpan.textContent = aiHasRequested
          ? 'Cập nhật gợi ý AI theo điểm đã chọn'
          : 'Gợi ý điểm gần điểm đã chọn bằng AI';
      }
    }
  }

  async function resolveUserLocation({ interactive = true } = {}) {
    const CACHE_TTL_MS = 5 * 60 * 1000;
    if (
      cachedUserLocation &&
      Date.now() - cachedUserLocation.fetchedAt < CACHE_TTL_MS
    ) {
      return {
        location: { lat: cachedUserLocation.lat, lng: cachedUserLocation.lng },
        reason: null,
      };
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.geolocation ||
      typeof navigator.geolocation.getCurrentPosition !== 'function'
    ) {
      return { location: null, reason: 'unavailable' };
    }

    if (!interactive) {
      try {
        if (navigator.permissions?.query) {
          const perm = await navigator.permissions.query({
            name: 'geolocation',
          });
          if (perm.state !== 'granted') {
            return { location: null, reason: 'prompt' };
          }
        } else {
          return { location: null, reason: 'prompt' };
        }
      } catch {
        return { location: null, reason: 'prompt' };
      }
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position?.coords?.latitude;
          const lng = position?.coords?.longitude;
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            cachedUserLocation = { lat, lng, fetchedAt: Date.now() };
            resolve({ location: { lat, lng }, reason: null });
          } else {
            resolve({ location: null, reason: 'invalid' });
          }
        },
        (error) => {
          const reason =
            error && error.code === 1
              ? 'denied'
              : error && error.code === 3
                ? 'timeout'
                : 'unavailable';
          resolve({ location: null, reason });
        },
        {
          enableHighAccuracy: false,
          timeout: 7000,
          maximumAge: 180000,
        },
      );
    });
  }

  function renderAiOptimization() {
    if (!aiOptimizeBox || !aiOptimizeText || !aiOptimizeBtn) return;
    if (
      !aiRouteOptimization ||
      selectedIds.length < 2 ||
      aiRouteOptimization.orderedPlaceIds.length !== selectedIds.length
    ) {
      aiOptimizeBox.hidden = true;
      aiOptimizeBtn.hidden = true;
      return;
    }

    const sameSet = selectedIds.every((id) =>
      aiRouteOptimization.orderedPlaceIds.includes(id),
    );
    if (!sameSet) {
      aiOptimizeBox.hidden = true;
      aiOptimizeBtn.hidden = true;
      return;
    }

    const sameOrder = selectedIds.every(
      (id, index) => aiRouteOptimization.orderedPlaceIds[index] === id,
    );
    const modeLabel =
      transportSelect.value === 'walking' ? 'đi bộ' : 'ô tô / xe máy';

    if (aiRouteOptimization.isAlreadyOptimal || sameOrder) {
      aiOptimizeText.textContent = `✓ Thứ tự hiện tại đã hợp lý (~${aiRouteOptimization.optimizedDistanceKm} km · ước tính ${aiRouteOptimization.estimatedMinutes} phút ${modeLabel}).`;
      aiOptimizeBtn.hidden = true;
    } else {
      aiOptimizeText.textContent = `Tuyến đề xuất giúp rút ngắn ~${aiRouteOptimization.savedDistanceKm} km (còn ~${aiRouteOptimization.optimizedDistanceKm} km · ${aiRouteOptimization.estimatedMinutes} phút ${modeLabel}).`;
      aiOptimizeBtn.hidden = false;
    }
    aiOptimizeBox.hidden = false;
  }

  function renderAiSuggestions() {
    if (!aiList || !aiFooter) return;
    renderAiOptimization();

    if (!aiSuggestions.length) {
      aiList.hidden = true;
      aiFooter.hidden = !aiHasRequested;
      if (aiAddAllBtn) aiAddAllBtn.hidden = true;
      return;
    }

    aiList.replaceChildren();
    let addableCount = 0;

    aiSuggestions.forEach((item) => {
      const place = placesById.get(item.id) || {
        id: item.id,
        source: item.source || 'database',
        name: item.name,
        lat: item.lat,
        lng: item.lng,
      };
      const isAdded = selectedIds.includes(item.id);
      const canAdd =
        !isAdded &&
        hasCoordinates(place) &&
        selectedIds.length < MAX_STOPS;
      if (canAdd) addableCount += 1;

      const li = document.createElement('li');
      li.className = 'journey-ai-item';

      const thumb = document.createElement('div');
      thumb.className = 'journey-ai-thumb';
      thumb.textContent = String(item.name || '?')
        .trim()
        .charAt(0)
        .toLocaleUpperCase('vi');
      if (item.imageUrl) {
        const img = document.createElement('img');
        img.src = item.imageUrl;
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => img.remove();
        thumb.append(img);
      }

      const body = document.createElement('div');
      body.className = 'journey-ai-item-body';

      const name = document.createElement('p');
      name.className = 'journey-ai-item-name';
      name.textContent = item.name;

      const meta = document.createElement('div');
      meta.className = 'journey-ai-item-meta';
      if (item.nearestStopName) {
        const distBadge = document.createElement('span');
        distBadge.className = `journey-ai-badge${item.onRouteCorridor ? ' is-corridor' : ''}`;
        distBadge.textContent = item.onRouteCorridor
          ? `Trên tuyến · ~${item.distanceKm} km`
          : `Cách ${item.nearestStopName} ~${item.distanceKm} km`;
        meta.append(distBadge);
      } else if (item.type) {
        const typeBadge = document.createElement('span');
        typeBadge.className = 'journey-ai-badge';
        typeBadge.textContent = item.type;
        meta.append(typeBadge);
      }

      const reason = document.createElement('p');
      reason.className = 'journey-ai-item-reason';
      reason.textContent = item.reason;

      const actions = document.createElement('div');
      actions.className = 'journey-ai-item-actions';

      const addButton = document.createElement('button');
      addButton.type = 'button';
      addButton.className = 'journey-ai-add-btn';
      addButton.disabled = !canAdd;
      addButton.textContent = isAdded
        ? '✓ Đã trong lộ trình'
        : selectedIds.length >= MAX_STOPS
          ? 'Đã đủ 10 điểm'
          : '+ Thêm điểm dừng';
      addButton.addEventListener('click', () => {
        if (addPlaceToItinerary(place)) {
          persistItinerary();
        }
      });

      const detailLink = document.createElement('a');
      detailLink.className = 'journey-ai-detail-link';
      detailLink.href = item.url || detailUrl(place);
      detailLink.textContent = 'Xem chi tiết';

      actions.append(addButton, detailLink);
      body.append(name, meta, reason, actions);
      li.append(thumb, body);
      aiList.append(li);
    });

    aiList.hidden = false;
    aiFooter.hidden = false;
    if (aiAddAllBtn) {
      aiAddAllBtn.hidden = false;
      aiAddAllBtn.disabled =
        addableCount === 0 || selectedIds.length >= MAX_STOPS;
      aiAddAllBtn.textContent =
        addableCount > 0
          ? `+ Thêm ${Math.min(addableCount, MAX_STOPS - selectedIds.length)} điểm gợi ý vào lộ trình`
          : 'Đã thêm tất cả điểm gợi ý';
    }
  }

  async function requestAiRouteSuggestions({ silent = false } = {}) {
    if (!aiSuggestBtn || !aiStatus || aiLoading) return;
    aiLoading = true;
    aiHasRequested = true;
    aiSuggestBtn.disabled = true;
    const isNearMeMode = selectedIds.length === 0;
    const labelSpan = aiSuggestBtn.querySelector('span:last-child');
    if (labelSpan) {
      labelSpan.textContent = isNearMeMode
        ? 'Đang định vị & tìm điểm gần bạn...'
        : 'AI đang phân tích lộ trình...';
    }
    if (!silent) {
      aiStatus.hidden = false;
      aiStatus.classList.remove('is-error');
      aiStatus.textContent = isNearMeMode
        ? 'Đang xác định vị trí của bạn để tìm điểm du lịch đẹp gần đây...'
        : 'Đang tìm các điểm du lịch đẹp gần địa điểm bạn đã chọn...';
    }

    try {
      let userLocation = null;
      let locationFallbackNote = '';
      if (isNearMeMode) {
        const geo = await resolveUserLocation({ interactive: !silent });
        userLocation = geo.location;
        if (!userLocation && !silent) {
          locationFallbackNote =
            geo.reason === 'denied'
              ? ' (Trình duyệt chưa cấp quyền vị trí nên đang gợi ý cụm điểm nổi bật tại Nghệ An.)'
              : ' (Chưa lấy được vị trí thiết bị nên đang gợi ý cụm điểm nổi bật tại Nghệ An.)';
        }
      }

      const radiusValue = aiRadiusSelect?.value || '25';
      const maxRadiusKm =
        radiusValue === 'all' ? null : Number(radiusValue) || 25;
      const excludePlaceIds =
        activeJourneyView === 'unvisited'
          ? places
              .filter((place) =>
                visitedPlaceKeys.has(destinationIdentityKey(place)),
              )
              .map((place) => place.id)
          : [];
      const apiUrl =
        typeof window.siteApiUrl === 'function'
          ? window.siteApiUrl('/api/tro-ly-du-lich/goi-y-lo-trinh')
          : '/api/tro-ly-du-lich/goi-y-lo-trinh';

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          selectedPlaceIds: selectedIds,
          excludePlaceIds,
          userLocation,
          profile: transportSelect.value,
          theme: aiThemeSelect?.value || 'all',
          maxRadiusKm,
          limit: 5,
          language: window.siteLanguage || 'vi',
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(' ')
          : result?.message;
        throw new Error(
          message || `Không thể lấy gợi ý AI (HTTP ${response.status}).`,
        );
      }

      aiSuggestions = Array.isArray(result?.suggestions)
        ? result.suggestions
        : [];
      aiRouteOptimization = result?.routeOptimization || null;
      aiStatus.hidden = false;
      aiStatus.classList.remove('is-error');
      const baseSummary =
        result?.summary ||
        (isNearMeMode
          ? 'Đã cập nhật gợi ý điểm du lịch gần bạn.'
          : 'Đã cập nhật gợi ý điểm du lịch gần lộ trình.');
      aiStatus.textContent = `${baseSummary}${locationFallbackNote}`;
      renderAiSuggestions();
    } catch (error) {
      console.error('Không thể tải gợi ý lộ trình AI:', error);
      aiStatus.hidden = false;
      aiStatus.classList.add('is-error');
      aiStatus.textContent =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối tới trợ lý AI lúc này.';
    } finally {
      aiLoading = false;
      aiSuggestBtn.disabled = false;
      updateAiPromptState();
    }
  }

  const CHECKIN_RADIUS_METERS = 1000;
  const MAX_CHECKIN_PHOTOS = 10;
  const ALLOWED_CHECKIN_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  const checkinState = {
    place: null,
    triggerButton: null,
    gps: {
      status: 'idle',
      lat: null,
      lng: null,
      accuracy: null,
      distanceMeters: null,
    },
    files: [],
    submitting: false,
  };

  function haversineMeters(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatCheckinDistance(meters) {
    if (!Number.isFinite(meters)) return '—';
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
  }

  function setCheckinFeedback(message, isError = false) {
    if (!checkinFeedback) return;
    if (!message) {
      checkinFeedback.textContent = '';
      checkinFeedback.hidden = true;
      checkinFeedback.classList.remove('is-error');
      return;
    }
    checkinFeedback.textContent = message;
    checkinFeedback.hidden = false;
    checkinFeedback.classList.toggle('is-error', isError);
  }

  function clearCheckinFiles() {
    checkinState.files.forEach((entry) => {
      if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
    });
    checkinState.files = [];
    if (checkinCameraInput) checkinCameraInput.value = '';
    if (checkinFileInput) checkinFileInput.value = '';
    renderCheckinPreviews();
  }

  function updateCheckinSubmitState() {
    if (!checkinSubmitBtn) return;
    const gpsOk =
      checkinState.gps.status === 'verified' ||
      Boolean(checkinOverride?.checked);
    checkinSubmitBtn.disabled = checkinState.submitting || !gpsOk;
    if (checkinState.submitting) return;
    const count = checkinState.files.length;
    checkinSubmitBtn.textContent =
      count > 0
        ? `Xác nhận đã đi & lưu ${count} ảnh check-in`
        : 'Xác nhận đã đi & lưu check-in';
  }

  function renderCheckinPreviews() {
    if (!checkinPreviews || !checkinPhotoCount) return;
    checkinPhotoCount.textContent = `${checkinState.files.length} / ${MAX_CHECKIN_PHOTOS} ảnh`;
    checkinPreviews.replaceChildren();
    checkinPreviews.hidden = checkinState.files.length === 0;
    checkinState.files.forEach((entry, index) => {
      const figure = document.createElement('figure');
      const img = document.createElement('img');
      const removeBtn = document.createElement('button');
      figure.className = 'journey-checkin-preview-item';
      img.src = entry.previewUrl;
      img.alt = `Ảnh check-in ${index + 1}`;
      removeBtn.type = 'button';
      removeBtn.className = 'journey-checkin-preview-remove';
      removeBtn.textContent = '×';
      removeBtn.setAttribute('aria-label', `Xóa ảnh ${index + 1}`);
      removeBtn.addEventListener('click', () => {
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
        checkinState.files.splice(index, 1);
        renderCheckinPreviews();
        updateCheckinSubmitState();
      });
      figure.append(img, removeBtn);
      checkinPreviews.append(figure);
    });
    updateCheckinSubmitState();
  }

  function addCheckinFiles(fileList) {
    const incoming = [...(fileList || [])].filter(
      (file) => file && typeof file.type === 'string' && file.type.startsWith('image/'),
    );
    if (!incoming.length) return;
    const available = MAX_CHECKIN_PHOTOS - checkinState.files.length;
    if (available <= 0) {
      setCheckinFeedback(
        `Mỗi lượt check-in lưu tối đa ${MAX_CHECKIN_PHOTOS} ảnh.`,
        true,
      );
      return;
    }
    const accepted = incoming.slice(0, available);
    accepted.forEach((file) => {
      checkinState.files.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    });
    if (incoming.length > available) {
      setCheckinFeedback(
        `Chỉ thêm ${available} ảnh đầu tiên (tối đa ${MAX_CHECKIN_PHOTOS} ảnh/lượt).`,
      );
    } else {
      setCheckinFeedback('');
    }
    renderCheckinPreviews();
  }

  async function normalizeImageForUpload(file) {
    if (
      ALLOWED_CHECKIN_MIME_TYPES.has((file.type || '').toLowerCase()) &&
      file.size <= 9.5 * 1024 * 1024
    ) {
      return file;
    }
    const imageUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolveImg, rejectImg) => {
        const el = new Image();
        el.onload = () => resolveImg(el);
        el.onerror = () =>
          rejectImg(new Error('Không thể đọc định dạng ảnh đã chọn.'));
        el.src = imageUrl;
      });
      const maxEdge = 2048;
      const scale = Math.min(
        1,
        maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1),
      );
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolveBlob) =>
        canvas.toBlob(resolveBlob, 'image/jpeg', 0.88),
      );
      if (!blob) return file;
      const baseName = (file.name || 'checkin').replace(/\.[^.]+$/, '');
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  }

  function checkDeviceLocationForPlace(place) {
    if (!checkinGpsCard || !checkinGpsStatus || !checkinGpsMeta) return;
    checkinState.gps = {
      status: 'checking',
      lat: null,
      lng: null,
      accuracy: null,
      distanceMeters: null,
    };
    checkinGpsCard.dataset.state = 'checking';
    checkinGpsStatus.textContent =
      'Đang xác định vị trí GPS hiện tại của thiết bị…';
    checkinGpsMeta.textContent = '';
    checkinGpsMeta.hidden = true;
    if (checkinOverrideWrap) checkinOverrideWrap.hidden = true;
    if (checkinOverride) checkinOverride.checked = false;
    updateCheckinSubmitState();

    if (
      !navigator.geolocation ||
      typeof navigator.geolocation.getCurrentPosition !== 'function'
    ) {
      checkinState.gps.status = 'error';
      checkinGpsCard.dataset.state = 'error';
      checkinGpsStatus.textContent =
        'Trình duyệt trên thiết bị này không hỗ trợ định vị GPS.';
      if (checkinOverrideWrap) checkinOverrideWrap.hidden = false;
      updateCheckinSubmitState();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (checkinState.place !== place) return;
        const lat = Number(position.coords.latitude);
        const lng = Number(position.coords.longitude);
        const accuracy = Number(position.coords.accuracy);
        cachedUserLocation = { lat, lng };
        checkinState.gps.lat = lat;
        checkinState.gps.lng = lng;
        checkinState.gps.accuracy = Number.isFinite(accuracy) ? accuracy : null;

        if (hasCoordinates(place)) {
          const distanceMeters = haversineMeters(
            lat,
            lng,
            place.lat,
            place.lng,
          );
          checkinState.gps.distanceMeters = distanceMeters;
          const accText = Number.isFinite(accuracy)
            ? ` · sai số ±${Math.round(accuracy)} m`
            : '';
          checkinGpsMeta.textContent = `Vị trí của bạn: ${lat.toFixed(5)}, ${lng.toFixed(5)}${accText}`;
          checkinGpsMeta.hidden = false;

          if (distanceMeters <= CHECKIN_RADIUS_METERS) {
            checkinState.gps.status = 'verified';
            checkinGpsCard.dataset.state = 'verified';
            checkinGpsStatus.textContent = `✓ Đã xác thực tại địa điểm — Cách ${formatCheckinDistance(distanceMeters)} (trong phạm vi 1 km).`;
            if (checkinOverrideWrap) checkinOverrideWrap.hidden = true;
          } else {
            checkinState.gps.status = 'far';
            checkinGpsCard.dataset.state = 'far';
            checkinGpsStatus.textContent = `⚠ Thiết bị đang cách địa điểm ${formatCheckinDistance(distanceMeters)} (ngoài phạm vi check-in 1 km).`;
            if (checkinOverrideWrap) checkinOverrideWrap.hidden = false;
          }
        } else {
          checkinState.gps.status = 'verified';
          checkinGpsCard.dataset.state = 'verified';
          checkinGpsStatus.textContent =
            '✓ Đã ghi nhận vị trí GPS hiện tại của thiết bị.';
          checkinGpsMeta.textContent = `Vị trí của bạn: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          checkinGpsMeta.hidden = false;
          if (checkinOverrideWrap) checkinOverrideWrap.hidden = true;
        }
        updateCheckinSubmitState();
      },
      (error) => {
        if (checkinState.place !== place) return;
        checkinState.gps.status = 'error';
        checkinGpsCard.dataset.state = 'error';
        if (error && error.code === 1) {
          checkinGpsStatus.textContent =
            'Bạn chưa cấp quyền truy cập vị trí cho trình duyệt. Hãy bật quyền GPS rồi bấm “Kiểm tra lại GPS”.';
        } else if (error && error.code === 3) {
          checkinGpsStatus.textContent =
            'Quá thời gian lấy tọa độ GPS. Hãy kiểm tra kết nối rồi bấm “Kiểm tra lại GPS”.';
        } else {
          checkinGpsStatus.textContent =
            'Không lấy được tọa độ GPS hiện tại của thiết bị.';
        }
        if (checkinOverrideWrap) checkinOverrideWrap.hidden = false;
        updateCheckinSubmitState();
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000,
      },
    );
  }

  function openCheckinDialog(place, button) {
    if (!checkinDialog) {
      void markPlaceVisited(place, button);
      return;
    }
    checkinState.place = place;
    checkinState.triggerButton = button;
    checkinState.submitting = false;
    clearCheckinFiles();
    setCheckinFeedback('');
    if (checkinTitle) checkinTitle.textContent = place.name;
    if (checkinAddress) {
      checkinAddress.textContent = window.siteDataText(
        place.address || place.parentName,
        'Nghệ An',
      );
    }
    if (!checkinDialog.open) checkinDialog.showModal();
    checkDeviceLocationForPlace(place);
  }

  async function markPlaceVisited(
    place,
    button,
    options = { latitude: null, longitude: null, files: [] },
  ) {
    if (button) button.disabled = true;
    const visitLat = Number.isFinite(options?.latitude)
      ? options.latitude
      : place.lat;
    const visitLng = Number.isFinite(options?.longitude)
      ? options.longitude
      : place.lng;
    const photoFiles = Array.isArray(options?.files) ? options.files : [];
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
            latitude: visitLat,
            longitude: visitLng,
          }),
        },
      );
      if (response.status === 401) {
        if (checkinDialog?.open) checkinDialog.close();
        const returnTo = `${window.location.pathname}${window.location.search}`;
        window.location.assign(
          `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}`,
        );
        return false;
      }
      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          result.message ||
            `Không thể lưu điểm tham quan (HTTP ${response.status}).`,
        );
      }
      const result = await response.json();
      let uploadedPhotos = 0;
      const photoErrors = [];
      if (photoFiles.length > 0 && result?.visit?.id) {
        for (let i = 0; i < photoFiles.length; i += 1) {
          setCheckinFeedback(
            `Đang lưu ảnh check-in ${i + 1}/${photoFiles.length} vào kho tài khoản…`,
          );
          try {
            const normalizedFile = await normalizeImageForUpload(photoFiles[i]);
            const formData = new FormData();
            formData.append('photo', normalizedFile);
            const uploadResponse = await fetch(
              window.siteApiUrl(
                `/api/user/travel-history/${encodeURIComponent(result.visit.id)}/photos`,
              ),
              {
                method: 'POST',
                credentials: 'same-origin',
                body: formData,
              },
            );
            if (!uploadResponse.ok) {
              let errText = `HTTP ${uploadResponse.status}`;
              try {
                const payload = await uploadResponse.json();
                errText = Array.isArray(payload.message)
                  ? payload.message.join(', ')
                  : payload.message || errText;
              } catch {
                // ignore parse error
              }
              photoErrors.push(errText);
            } else {
              uploadedPhotos += 1;
            }
          } catch (uploadError) {
            photoErrors.push(
              uploadError instanceof Error
                ? uploadError.message
                : 'Lỗi tải ảnh',
            );
          }
        }
      }

      const scrollPosition = {
        left: window.scrollX,
        top: window.scrollY,
      };
      visitedPlaceKeys.add(destinationIdentityKey(place));
      const removedFromItinerary = selectedIds.includes(place.id);
      selectedIds = selectedIds.filter((id) => id !== place.id);
      const itinerarySaved = !removedFromItinerary || persistItinerary();
      renderGroupCounts();
      renderStops();
      renderPlaces();
      document.dispatchEvent(new CustomEvent('journey-history-tab-open'));

      const photoSummary =
        uploadedPhotos > 0
          ? ` và đã lưu ${uploadedPhotos} ảnh check-in vào mục “Đã tham quan” của tài khoản`
          : '';
      const photoWarn =
        photoErrors.length > 0
          ? ` (${photoErrors.length} ảnh tải chưa thành công)`
          : '';
      if (itinerarySaved) {
        showStatus(
          result.created
            ? `Đã check-in điểm thứ ${result.visit.visitOrder}: ${place.name}${photoSummary}${photoWarn}.`
            : `${place.name} đã có trong lịch sử tham quan${photoSummary}.`,
        );
      } else {
        showStatus(
          `Đã ghi nhận ${place.name} là đã đi${photoSummary} nhưng không thể cập nhật lộ trình đã lưu trên thiết bị.`,
          true,
        );
      }
      renderAreaSurvey(place);
      window.requestAnimationFrame(() => {
        window.scrollTo(scrollPosition.left, scrollPosition.top);
      });
      return true;
    } catch (error) {
      console.error('Không thể ghi nhận điểm tham quan:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể lưu điểm tham quan.';
      setCheckinFeedback(message, true);
      showStatus(message, true);
      if (button) button.disabled = false;
      return false;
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

  async function loadJourneyInteractionsAndPins() {
    pinnedPlaceKeys.clear();
    const identities = places.map(destinationIdentity);
    const batches = [];
    for (let offset = 0; offset < identities.length; offset += 100) {
      batches.push(identities.slice(offset, offset + 100));
    }
    try {
      const results = await Promise.all(
        batches.map(async (batch) => {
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
          if (
            typeof result?.authenticated !== 'boolean' ||
            !Array.isArray(result.interactions)
          ) {
            throw new Error('Dữ liệu tương tác không đúng định dạng.');
          }
          return result;
        }),
      );
      for (const result of results) {
        if (
          pinnedSessionAuthenticated !== null &&
          pinnedSessionAuthenticated !== result.authenticated
        ) {
          throw new Error('Trạng thái đăng nhập thay đổi khi tải điểm đã ghim.');
        }
        pinnedSessionAuthenticated = result.authenticated;
        result.interactions.forEach((state) => {
          if (
            typeof state?.source !== 'string' ||
            typeof state?.id !== 'string'
          ) {
            return;
          }
          interactionStates.set(
            destinationIdentityKeyFrom(state.source, state.id),
            state,
          );
          if (state.pinned === true) {
            pinnedPlaceKeys.add(JSON.stringify([state.source, state.id]));
          }
        });
      }
      pinnedPlacesLoaded = true;
      pinnedPlacesError = false;
      pinStatus.hidden = true;
    } catch (error) {
      console.error('Không thể tải dữ liệu tương tác & điểm đã ghim:', error);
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

  function moveStop(index, offset) {
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= selectedIds.length) return;
    [selectedIds[index], selectedIds[targetIndex]] = [
      selectedIds[targetIndex],
      selectedIds[index],
    ];
    persistItinerary();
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
      if (
        window.AccountItineraryStore &&
        typeof window.AccountItineraryStore.resolveAccountScope === 'function'
      ) {
        activeAccountScope =
          await window.AccountItineraryStore.resolveAccountScope();
      }
      updateAccountScopeUi();
      renderFeature();
      restoreSavedForLater();
      renderGroupCounts();
      restoreSavedItinerary();
      renderStops();
      renderPlaces();
      if (selectedIds.length > 0) {
        void requestAiRouteSuggestions({ silent: true });
      } else {
        void resolveUserLocation({ interactive: false }).then(({ location }) => {
          if (location && selectedIds.length === 0 && !aiHasRequested) {
            void requestAiRouteSuggestions({ silent: true });
          }
        });
      }
      void loadJourneyInteractionsAndPins();
      void loadVisitedPlaces();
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

  // Merged into loadJourneyInteractionsAndPins() above to avoid duplicate sequential fetches.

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
  document.addEventListener('ai-search-filter-change', (event) => {
    const theme = event.detail?.theme || 'all';
    const groupMap = {
      heritage: 'destinations',
      nature: 'destinations',
      sea: 'destinations',
      culture: 'culture',
      festival: 'events',
      service: 'services',
      vinh: 'destinations',
    };
    activeGroup = groupMap[theme] || 'all';
    groupFilters.querySelectorAll('button[data-group]').forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.group === activeGroup),
      );
    });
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

  aiSuggestBtn?.addEventListener('click', () => {
    void requestAiRouteSuggestions();
  });

  aiThemeSelect?.addEventListener('change', () => {
    if (aiHasRequested) void requestAiRouteSuggestions();
  });

  aiRadiusSelect?.addEventListener('change', () => {
    if (aiHasRequested) void requestAiRouteSuggestions();
  });

  newRouteButton?.addEventListener('click', () => {
    startNewItinerary();
  });

  transportSelect.addEventListener('change', () => {
    persistItinerary();
    if (aiHasRequested && selectedIds.length >= 2) {
      void requestAiRouteSuggestions({ silent: true });
    }
  });

  aiOptimizeBtn?.addEventListener('click', () => {
    if (
      !aiRouteOptimization ||
      !Array.isArray(aiRouteOptimization.orderedPlaceIds)
    ) {
      return;
    }
    const validIds = aiRouteOptimization.orderedPlaceIds.filter((id) =>
      selectedIds.includes(id),
    );
    const remainingIds = selectedIds.filter((id) => !validIds.includes(id));
    selectedIds = [...validIds, ...remainingIds].slice(0, MAX_STOPS);
    persistItinerary();
    renderStops();
    renderPlaces();
    showStatus('Đã sắp xếp lại các điểm dừng theo tuyến tối ưu từ AI.');
  });

  aiAddAllBtn?.addEventListener('click', () => {
    let added = 0;
    for (const item of aiSuggestions) {
      if (selectedIds.length >= MAX_STOPS) break;
      if (selectedIds.includes(item.id)) continue;
      const place = placesById.get(item.id) || {
        id: item.id,
        source: item.source || 'database',
        name: item.name,
        lat: item.lat,
        lng: item.lng,
      };
      if (!hasCoordinates(place)) continue;
      selectedIds.push(place.id);
      added += 1;
    }
    if (added > 0) {
      persistItinerary();
      renderStops();
      renderPlaces();
      showStatus(`Đã thêm ${added} điểm gợi ý từ AI vào hành trình.`);
    }
  });

  aiAskChatBtn?.addEventListener('click', () => {
    const names = selectedIds
      .map((id) => placesById.get(id)?.name)
      .filter(Boolean);
    const prefill = names.length
      ? `Gợi ý các điểm du lịch đẹp gần ${names.join(', ')} để kết hợp vào lộ trình tham quan`
      : 'Gợi ý tuyến điểm du lịch đẹp nổi bật ở Nghệ An';
    document.dispatchEvent(
      new CustomEvent('tourism-assistant-open', {
        detail: { prefill },
      }),
    );
  });

  document
    .querySelector('.journey-hero-actions a[href="#journeyBuilder"]')
    .addEventListener('click', () => {
      document.getElementById('journeySearch').focus({ preventScroll: true });
    });

  checkinRecheckBtn?.addEventListener('click', () => {
    if (checkinState.place) {
      checkDeviceLocationForPlace(checkinState.place);
    }
  });

  checkinOverride?.addEventListener('change', () => {
    updateCheckinSubmitState();
  });

  checkinCameraInput?.addEventListener('change', (event) => {
    addCheckinFiles(event.target.files);
    checkinCameraInput.value = '';
  });

  checkinFileInput?.addEventListener('change', (event) => {
    addCheckinFiles(event.target.files);
    checkinFileInput.value = '';
  });

  checkinCancelBtn?.addEventListener('click', () => {
    checkinDialog?.close();
  });

  checkinDialog?.addEventListener('close', () => {
    clearCheckinFiles();
    setCheckinFeedback('');
    checkinState.place = null;
    checkinState.triggerButton = null;
    checkinState.submitting = false;
  });

  checkinSubmitBtn?.addEventListener('click', async () => {
    if (!checkinState.place || checkinState.submitting) return;
    checkinState.submitting = true;
    checkinSubmitBtn.disabled = true;
    checkinSubmitBtn.textContent = 'Đang lưu check-in…';
    setCheckinFeedback('Đang ghi nhận lượt tham quan của tài khoản…');
    const filesToUpload = checkinState.files.map((entry) => entry.file);
    const saved = await markPlaceVisited(
      checkinState.place,
      checkinState.triggerButton,
      {
        latitude: checkinState.gps.lat,
        longitude: checkinState.gps.lng,
        files: filesToUpload,
      },
    );
    checkinState.submitting = false;
    if (saved) {
      checkinDialog?.close();
    } else {
      updateCheckinSubmitState();
    }
  });

  renderStops();
  const initialTab = new URLSearchParams(window.location.search).get('tab');
  if (initialTab === 'history') {
    journeyViewTabs
      ?.querySelector('button[data-journey-view-tab="visited"]')
      ?.click();
  } else if (initialTab === 'later') {
    const initialTabButton = groupFilters.querySelector(
      'button[data-group="later"]',
    );
    initialTabButton?.click();
  }
  void loadCatalog();
})();
