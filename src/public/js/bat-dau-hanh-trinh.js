(() => {
  const MAX_STOPS = 10;
  const PAGE_SIZE = 12;
  const SAVED_ITINERARY_KEY = 'atlas-nghe-an-itinerary';
  const GROUPS = [
    { key: 'destinations', label: 'Điểm đến' },
    { key: 'events', label: 'Lễ hội & sự kiện' },
    { key: 'services', label: 'Tour & dịch vụ' },
    { key: 'culture', label: 'Văn hóa' },
  ];

  const placesContainer = document.getElementById('journeyPlaces');
  const groupFilters = document.getElementById('journeyGroupFilters');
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
  const placesById = new Map();
  const pinnedPlaceKeys = new Set();
  let places = [];
  let selectedIds = [];
  let activeGroup = 'destinations';
  let visibleLimit = PAGE_SIZE;
  let pinnedSessionAuthenticated = null;
  let pinnedPlacesLoaded = false;
  let pinnedPlacesError = false;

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

  function destinationIdentityKey(place) {
    const identity = destinationIdentity(place);
    return JSON.stringify([identity.source, identity.id]);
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

    groupFilters.querySelectorAll('button[data-group]').forEach((button) => {
      const key = button.dataset.group;
      const count =
        key === 'all'
          ? places.length
          : counts.get(key) || 0;
      button.querySelector('small').textContent = String(count);
      button.hidden =
        key !== 'all' && key !== 'pinned' && count === 0;
    });
  }

  function getFilteredPlaces() {
    const query = searchInput.value.trim().toLocaleLowerCase('vi');
    return places.filter((place) => {
      if (
        activeGroup === 'pinned' &&
        !pinnedPlaceKeys.has(destinationIdentityKey(place))
      ) {
        return false;
      }
      if (
        activeGroup !== 'all' &&
        activeGroup !== 'pinned' &&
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
    const imageRegion = document.createElement('div');
    const image = document.createElement('img');
    const fallback = document.createElement('span');
    const type = document.createElement('span');
    const content = document.createElement('div');
    const title = document.createElement('h3');
    const address = document.createElement('p');
    const detailsToggle = document.createElement('button');
    const details = document.createElement('div');
    const addButton = document.createElement('button');
    const hasLocation = hasCoordinates(place);
    const isAdded = selectedIds.includes(place.id);

    card.className = 'journey-place-card';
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
    type.textContent = place.type || 'Điểm du lịch';
    imageRegion.append(type);
    content.className = 'journey-place-content';
    title.textContent = place.name;
    address.className = 'journey-place-address';
    address.textContent =
      place.address || place.parentName || 'Nghệ An';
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
    detailLink.href = `/chi-tiet/${encodeURIComponent(place.id)}`;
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

    content.append(title, address, detailsToggle, details, addButton);
    card.append(imageRegion, content);
    return card;
  }

  function renderPlaces() {
    const filteredPlaces = getFilteredPlaces();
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
      const controls = document.createElement('div');
      item.className = 'journey-stop-item';
      number.className = 'journey-stop-number';
      number.textContent = String(index + 1);
      name.className = 'journey-stop-name';
      name.textContent = place.name;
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

      item.append(number, name, controls);
      stopsContainer.append(item);
    });

    stopCount.textContent = `${selectedIds.length} / ${MAX_STOPS}`;
    emptyState.hidden = selectedIds.length > 0;
    openMapButton.disabled = selectedIds.length === 0;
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
      featuredPlace.address || featuredPlace.parentName || 'Nghệ An';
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
      renderGroupCounts();
      restoreSavedItinerary();
      renderStops();
      renderPlaces();
      void loadPinnedPlaces();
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

  groupFilters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-group]');
    if (!button) return;
    activeGroup = button.dataset.group;
    visibleLimit = PAGE_SIZE;
    groupFilters.querySelectorAll('button[data-group]').forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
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
    try {
      window.localStorage.setItem(
        SAVED_ITINERARY_KEY,
        JSON.stringify({
          placeIds: selectedIds,
          profile: transportSelect.value,
        }),
      );
      window.location.href = '/ban-do?itinerary=1';
    } catch (error) {
      console.error('Không thể lưu hành trình trên thiết bị:', error);
      showStatus(
        'Không thể lưu hành trình trên thiết bị này. Hãy kiểm tra quyền lưu trữ của trình duyệt.',
        true,
      );
    }
  });

  document
    .querySelector('.journey-hero-actions a[href="#journeyBuilder"]')
    .addEventListener('click', () => {
      document.getElementById('journeySearch').focus({ preventScroll: true });
    });

  renderStops();
  void loadCatalog();
})();
