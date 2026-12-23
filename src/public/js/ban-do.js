function sourceIcon(paths) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const mapToolbar = document.querySelector('.map-search-toolbar');
const mapMenuToggle = document.getElementById('mapMobileMenuToggle');
const mapMenuPanel = document.getElementById('mapMobileMenuPanel');

if (mapToolbar && mapMenuToggle && mapMenuPanel) {
  function closeMapMenu() {
    mapToolbar.classList.remove('menu-open');
    mapMenuToggle.setAttribute('aria-expanded', 'false');
    mapMenuToggle.setAttribute('aria-label', 'Mở menu');
  }

  mapMenuToggle.addEventListener('click', () => {
    const isOpen = mapToolbar.classList.toggle('menu-open');
    mapMenuToggle.setAttribute('aria-expanded', String(isOpen));
    mapMenuToggle.setAttribute('aria-label', isOpen ? 'Đóng menu' : 'Mở menu');
  });

  mapMenuPanel.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) {
      closeMapMenu();
    }
  });

  document.addEventListener('click', (event) => {
    if (event.target instanceof Node && !mapToolbar.contains(event.target)) {
      closeMapMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMapMenu();
  });
}

document.addEventListener('play', (event) => {
  if (!(event.target instanceof HTMLMediaElement)) return;
  document.querySelectorAll('audio, video').forEach((media) => {
    if (media !== event.target) media.pause();
  });
}, true);

window.addEventListener('pagehide', () => {
  document.querySelectorAll('audio, video').forEach((media) => media.pause());
});

const SOURCE_STYLES = {
  database: {
    label: 'CSDL dự án',
    group: 'destinations',
    color: '#14836e',
    icon: sourceIcon('<path d="M4 5c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2Zm0 0v14c0 1.1 3.6 2 8 2s8-.9 8-2V5M4 12c0 1.1 3.6 2 8 2s8-.9 8-2"/>'),
  },
  featured: {
    label: 'Điểm đến nổi bật',
    group: 'destinations',
    color: '#d2783f',
    icon: sourceIcon('<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>'),
  },
  heritage: {
    label: 'Di sản văn hóa',
    group: 'destinations',
    color: '#7553a6',
    icon: sourceIcon('<path d="M3 9h18M5 9v11m4-11v11m6-11v11m4-11v11M3 20h18M12 3 3 8h18L12 3Z"/>'),
  },
  tourism: {
    label: 'Điểm du lịch được công nhận',
    group: 'destinations',
    color: '#b85f34',
    icon: sourceIcon('<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'),
  },
  festivals: {
    label: 'Lễ hội văn hóa',
    group: 'events',
    color: '#c43d59',
    icon: sourceIcon('<path d="m12 3 1.8 5.2L19 6l-2.2 5.2L22 13l-5.2 1.8L19 20l-5.2-2.2L12 23l-1.8-5.2L5 20l2.2-5.2L2 13l5.2-1.8L5 6l5.2 2.2L12 3Z"/>'),
  },
  'cultural-events': {
    label: 'Sự kiện văn hóa – thể thao – du lịch',
    group: 'events',
    color: '#dc623a',
    icon: sourceIcon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3m-3 3h7"/>'),
  },
  'visit-events': {
    label: 'Sự kiện Visit Nghệ An',
    group: 'events',
    color: '#a63e78',
    icon: sourceIcon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><circle cx="12" cy="15" r="2.5"/><path d="M12 13.5v1.7l1.2.8"/>'),
  },
  tours: {
    label: 'Tour du lịch',
    group: 'services',
    color: '#137d9d',
    icon: sourceIcon('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h3a3 3 0 0 0 3-3v-6a3 3 0 0 1 3-3M5 6h3m-1.5-1.5v3"/>'),
  },
  'travel-companies': {
    label: 'Doanh nghiệp lữ hành',
    group: 'services',
    color: '#3466b2',
    icon: sourceIcon('<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/>'),
  },
  accommodation: {
    label: 'Cơ sở lưu trú',
    group: 'services',
    color: '#368078',
    icon: sourceIcon('<path d="M3 18v-7m0 4h18v3M5 15v-4h5a3 3 0 0 1 3 3v1m0-3h4a4 4 0 0 1 4 4"/><path d="M3 20v1m18-1v1"/>'),
  },
  'family-culture': {
    label: 'Công tác gia đình',
    group: 'culture',
    color: '#9860b8',
    icon: sourceIcon('<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-6v-6h-4v6H4a1 1 0 0 1-1-1v-9Z"/><path d="M9 10a2 2 0 0 1 3 0 2 2 0 0 1 3 0c0 2-3 4-3 4s-3-2-3-4Z"/>'),
  },
  'traditional-sports': {
    label: 'Thể thao dân tộc',
    group: 'culture',
    color: '#d17b20',
    icon: sourceIcon('<circle cx="12" cy="12" r="9"/><path d="m12 7 3 2v4l-3 2-3-2V9l3-2Zm-3 2-4-1m4 8-2 4m9-4 2 4m-2-12 4-1"/>'),
  },
  'public-sports': {
    label: 'Giải thể thao quần chúng',
    group: 'culture',
    color: '#b94f2f',
    icon: sourceIcon('<circle cx="12" cy="8" r="5"/><path d="m8 12-1 9 5-3 5 3-1-9M10 8l1.3 1.3L14 7"/>'),
  },
  'elite-sports': {
    label: 'Thể thao thành tích cao',
    group: 'culture',
    color: '#6f55a2',
    icon: sourceIcon('<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/><path d="m12 6 .8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2L12 6Z"/>'),
  },
  industry: {
    label: 'Tổng hợp toàn ngành',
    group: 'culture',
    color: '#52616b',
    icon: sourceIcon('<path d="M4 20V10m5 10V4m5 16v-7m5 7V7M2 20h20"/>'),
  },
  articles: {
    label: 'Bài viết',
    group: 'media',
    color: '#18836f',
    icon: sourceIcon('<path d="M5 3h12l3 3v15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M16 3v4h4M7 11h10M7 15h10M7 18h6"/>'),
  },
  videos: {
    label: 'Video quảng bá',
    group: 'media',
    color: '#ca5137',
    icon: sourceIcon('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3v-4Z"/><path d="m8 10 4 2-4 2v-4Z"/>'),
  },
  handbooks: {
    label: 'Cẩm nang điện tử',
    group: 'media',
    color: '#8c5caa',
    icon: sourceIcon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Zm0 0V22m4-15h8m-8 4h8"/>'),
  },
  faqs: {
    label: 'Hỏi đáp du khách',
    group: 'faq',
    color: '#477591',
    icon: sourceIcon('<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1.1-1.7 1.4-1.7 2.7m0 3h.01"/>'),
  },
};
const PLACE_TYPE_STYLES = {
  tourism: SOURCE_STYLES.tourism,
  festival: SOURCE_STYLES.festivals,
  event: SOURCE_STYLES['cultural-events'],
  heritage: SOURCE_STYLES.heritage,
  landscape: {
    color: '#54834e',
    icon: sourceIcon('<path d="m3 20 6-10 4 6 3-4 5 8H3Z"/><path d="m8 12 2 2m4 0 2-2"/>'),
  },
  memorial: {
    color: '#b57b35',
    icon: sourceIcon('<path d="M12 3 4 7v2h16V7l-8-4ZM6 10v9m4-9v9m4-9v9m4-9v9M3 20h18"/>'),
  },
  house: {
    color: '#b85f34',
    icon: sourceIcon('<path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-6h6v6"/>'),
  },
  museum: {
    color: '#3466b2',
    icon: sourceIcon('<path d="M3 9h18L12 3 3 9Zm2 2v7m4-7v7m6-7v7m4-7v7M3 20h18"/>'),
  },
  spiritual: {
    color: '#8a5a9e',
    icon: sourceIcon('<path d="M12 3 4 8h16l-8-5Zm-6 7v9m4-9v9m4-9v9m4-9v9M3 20h18"/><path d="m12 11 .8 1.5 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2L12 11Z"/>'),
  },
};
const ACTIVE_SOURCE_KEYS = ['database', 'festivals', 'cultural-events'];

function placeTypeStyle(place) {
  const type = (place.type || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLocaleLowerCase('vi');
  if (type.includes('le hoi')) return PLACE_TYPE_STYLES.festival;
  if (type.includes('su kien')) return PLACE_TYPE_STYLES.event;
  if (type.includes('diem du lich')) return PLACE_TYPE_STYLES.tourism;
  if (type.includes('di tich canh quan')) return PLACE_TYPE_STYLES.landscape;
  if (type.includes('bao tang')) return PLACE_TYPE_STYLES.museum;
  if (type.includes('tuong niem') && type.includes('tam linh')) {
    return PLACE_TYPE_STYLES.spiritual;
  }
  if (type.includes('tuong niem')) return PLACE_TYPE_STYLES.memorial;
  if (type.includes('di tich nha o')) return PLACE_TYPE_STYLES.house;
  if (type.includes('di tich') || type.includes('di san')) {
    return PLACE_TYPE_STYLES.heritage;
  }
  return SOURCE_STYLES[place.source] || SOURCE_STYLES.database;
}

async function initializeMap() {
  const map = L.map('map', { zoomControl: false }).setView([19.25, 104.95], 8);
  const groups = [
    { key: 'destinations', label: 'Địa điểm', color: '#14836e' },
    { key: 'events', label: 'Lễ hội & sự kiện', color: '#c43d59' },
  ];
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  }).addTo(map);
  L.control
    .zoom({
      position: 'topright',
      zoomInTitle: 'Phóng to',
      zoomOutTitle: 'Thu nhỏ',
    })
    .addTo(map);
  const markerClusters = L.markerClusterGroup({
    maxClusterRadius: 55,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
    spiderfyDistanceMultiplier: 1.6,
  }).addTo(map);
  const directionsLayer = L.layerGroup().addTo(map);

  const [catalogResponse, provinceResponse] = await Promise.all([
    fetch(window.siteApiUrl('/api/map/catalog')),
    fetch('/ranh-gioi-nghe-an.geojson'),
  ]);
  if (!catalogResponse.ok) {
    throw new Error(
      `Không tải được dữ liệu bản đồ (${catalogResponse.status}).`,
    );
  }
  if (!provinceResponse.ok) {
    throw new Error(
      `Không tải được ranh giới Nghệ An (${provinceResponse.status}).`,
    );
  }

  const [catalog, provinceGeoJson] = await Promise.all([
    catalogResponse.json(),
    provinceResponse.json(),
  ]);
  if (
    !catalog ||
    !Array.isArray(catalog.places) ||
    !Array.isArray(catalog.failures)
  ) {
    throw new Error('Dữ liệu danh mục bản đồ không đúng định dạng.');
  }
  const places = catalog.places;
  const placesById = new Map(places.map((place) => [place.id, place]));
  const placesWithCoordinates = places.filter(
    (place) => Number.isFinite(place.lat) && Number.isFinite(place.lng),
  );
  const toast = document.getElementById('toast');
  const placeList = document.getElementById('placeList');
  const placeListLabel = document.getElementById('placeListLabel');
  const zoomHint = document.getElementById('zoomHint');
  const catalogErrors = document.getElementById('catalogErrors');
  const categoryFilter = document.getElementById('categoryFilter');
  const sourceKeyItems = document.getElementById('sourceKeyItems');
  document.getElementById('mapSourceCount').textContent =
    `CSDL dự án · ${places.length} mục`;
  const mapLayerToggles = document.getElementById('mapLayerToggles');
  const markersBySource = new Map(
    ACTIVE_SOURCE_KEYS.map((source) => [source, new Set()]),
  );
  const markersById = new Map();
  const coordinatesById = new Map(
    placesWithCoordinates.map((place) => [
      place.id,
      { lat: place.lat, lng: place.lng, estimated: false },
    ]),
  );
  const geocodeRequests = new Map();
  const layerCountLabels = new Map();
  const sourceVisibility = new Map(
    ACTIVE_SOURCE_KEYS.map((source) => [source, true]),
  );
  const itineraryPlanner = document.getElementById('itineraryPlanner');
  const itineraryCount = document.getElementById('itineraryCount');
  const itineraryEmpty = document.getElementById('itineraryEmpty');
  const itineraryList = document.getElementById('itineraryList');
  const clearItineraryButton = document.getElementById(
    'clearItineraryButton',
  );
  const openItineraryButton = document.getElementById('openItineraryButton');
  const routeSummary = document.getElementById('routeSummary');
  const routeSteps = document.getElementById('routeSteps');
  const clearRouteButton = document.getElementById('clearRouteButton');
  const optimizeItineraryButton = document.getElementById(
    'optimizeItineraryButton',
  );
  const routeProfile = document.getElementById('routeProfile');
  const manualItineraryMode = document.getElementById('manualItineraryMode');
  const suggestedItineraryMode = document.getElementById(
    'suggestedItineraryMode',
  );
  const manualItineraryPanel = document.getElementById(
    'manualItineraryPanel',
  );
  const suggestedItineraryPanel = document.getElementById(
    'suggestedItineraryPanel',
  );
  const itineraryRecommendations = document.getElementById(
    'itineraryRecommendations',
  );
  const itineraryThemeFilter = document.getElementById(
    'itineraryThemeFilter',
  );
  const itineraryPlaceFilter = document.getElementById(
    'itineraryPlaceFilter',
  );
  const itineraryRadiusFilter = document.getElementById(
    'itineraryRadiusFilter',
  );
  const itineraryUseLocation = document.getElementById(
    'itineraryUseLocation',
  );
  const itineraryPlaceIds = [];
  const MAX_ITINERARY_STOPS = 10;
  const SAVED_ITINERARY_KEY = 'atlas-nghe-an-itinerary';
  let selectedPlaceId = null;
  let activeFilter = categoryFilter.value;
  let toastTimer;
  let directionsRequestId = 0;
  let routeRequestController;
  let itineraryMarkerMode = false;
  let itineraryOriginCoordinates = null;

  if (catalog.failures.length > 0) {
    catalogErrors.hidden = false;
    catalogErrors.textContent = `Chưa tải được ${catalog.failures.length} nguồn: ${catalog.failures.map((failure) => failure.label).join(', ')}.`;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3400);
  }

  function clearDirections() {
    directionsRequestId += 1;
    routeRequestController?.abort();
    routeRequestController = undefined;
    directionsLayer.clearLayers();
    routeSummary.hidden = true;
    routeSteps.replaceChildren();
    routeSteps.hidden = true;
    clearRouteButton.disabled = true;
  }

  function applyItineraryMarkerVisibility() {
    const selectedIds = new Set(itineraryPlaceIds);
    markerClusters.clearLayers();
    markersById.forEach((marker, id) => {
      const place = placesById.get(id);
      if (
        place &&
        sourceVisibility.get(place.source) &&
        (!itineraryMarkerMode || selectedIds.has(id))
      ) {
        markerClusters.addLayer(marker);
      }
    });
  }

  function startDirections(stops) {
    const requestId = directionsRequestId + 1;
    clearDirections();
    directionsRequestId = requestId;
    itineraryPlanner.open = true;
    itineraryPlanner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!navigator.geolocation) {
      showToast('Trình duyệt này không hỗ trợ lấy vị trí để chỉ đường.');
      return;
    }

    showToast('Đang xác định vị trí của bạn để vẽ tuyến trên bản đồ...');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (requestId !== directionsRequestId) return;
        const origin = L.latLng(coords.latitude, coords.longitude);
        void drawDirections(stops, origin, requestId);
      },
      (error) => {
        if (requestId !== directionsRequestId) return;
        showToast(
          error.code === 1
            ? 'Cần cấp quyền vị trí để vẽ tuyến đường.'
            : 'Không lấy được vị trí hiện tại để vẽ tuyến đường.',
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 },
    );
  }

  function openDirections(placeIds) {
    const stops = placeIds
      .map((id) => ({
        place: placesById.get(id),
        coordinates: coordinatesById.get(id),
      }))
      .filter(
        ({ place, coordinates }) => place && coordinates,
      );
    if (stops.length === 0) {
      showToast('Chưa có tọa độ để mở chỉ đường cho địa điểm này.');
      return;
    }

    itineraryPlanner.open = true;
    itineraryPlanner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    startDirections(stops);
  }

  function openPlannedDirections(placeIds) {
    const stops = placeIds
      .map((id) => ({
        place: placesById.get(id),
        coordinates: coordinatesById.get(id),
      }))
      .filter(
        ({ place, coordinates }) => place && coordinates,
      );
    if (stops.length < 2) {
      showToast(
        'Lộ trình cần ít nhất 2 địa điểm có tọa độ để vẽ tuyến.',
      );
      return;
    }
    itineraryPlanner.open = true;
    itineraryPlanner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    void drawPlannedDirections(stops);
  }

  async function drawPlannedDirections(stops) {
    const requestId = directionsRequestId + 1;
    clearDirections();
    directionsRequestId = requestId;
    const points = stops.map(({ coordinates }) => ({
      lat: coordinates.lat,
      lng: coordinates.lng,
    }));
    const controller = new AbortController();
    routeRequestController = controller;
    showToast('Đang vẽ lộ trình đúng theo thứ tự Ngày 1, Ngày 2...');
    try {
      const response = await fetch(window.siteApiUrl('/api/map/route'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        body: JSON.stringify({
          points,
          profile: routeProfile.value,
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(
          typeof errorBody.message === 'string'
            ? errorBody.message
            : 'Không thể tạo tuyến lộ trình.',
        );
      }
      const result = await response.json();
      if (
        !Array.isArray(result.coordinates) ||
        result.coordinates.length < 2 ||
        !Number.isFinite(result.distanceMeters) ||
        !Number.isFinite(result.durationSeconds)
      ) {
        throw new Error('Dữ liệu tuyến lộ trình không hợp lệ.');
      }
      if (requestId !== directionsRequestId) return false;

      const routeCoordinates = result.coordinates.map(([lng, lat]) => [
        lat,
        lng,
      ]);
      L.polyline(routeCoordinates, {
        color: '#fff',
        weight: 12,
        opacity: 0.95,
        lineJoin: 'round',
      }).addTo(directionsLayer);
      const routeLine = L.polyline(routeCoordinates, {
        color: '#1a73e8',
        weight: 7,
        opacity: 0.95,
        lineJoin: 'round',
      }).addTo(directionsLayer);

      stops.forEach(({ place, coordinates }, index) => {
        L.circleMarker([coordinates.lat, coordinates.lng], {
          radius: 8,
          color: '#fff',
          weight: 2,
          fillColor: '#14836e',
          fillOpacity: 1,
        })
          .bindTooltip(String(index + 1), {
            permanent: true,
            direction: 'center',
            className: 'route-stop-number',
          })
          .bindPopup(`${index + 1}. ${place.name}`)
          .addTo(directionsLayer);
      });

      const mobile = window.matchMedia('(max-width: 650px)').matches;
      map.fitBounds(routeLine.getBounds(), {
        paddingTopLeft: mobile ? [18, 18] : [350, 22],
        paddingBottomRight: mobile ? [18, 290] : [22, 24],
        maxZoom: 15,
      });
      const distance = new Intl.NumberFormat('vi-VN', {
        maximumFractionDigits: 1,
      }).format(result.distanceMeters / 1000);
      const duration = Math.max(1, Math.ceil(result.durationSeconds / 60));
      routeSummary.textContent =
        `${distance} km · khoảng ${duration} phút ${routeProfile.value === 'walking' ? 'đi bộ' : 'lái xe'} · ${stops.length} điểm theo lộ trình AI`;
      routeSummary.hidden = false;
      renderRouteSteps(result.steps);
      clearRouteButton.disabled = false;
      showToast('Đã vẽ đúng tuyến của giải pháp AI đang chọn.');
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return false;
      if (requestId !== directionsRequestId) return false;
      console.error('Không thể vẽ tuyến lộ trình AI:', error);
      showToast(
        error instanceof Error
          ? error.message
          : 'Không thể vẽ tuyến lộ trình AI.',
      );
      return false;
    } finally {
      if (routeRequestController === controller) {
        routeRequestController = undefined;
      }
    }
  }

  async function drawDirections(stops, origin, requestId) {
    const points = [
      { lat: origin.lat, lng: origin.lng },
      ...stops.map(({ coordinates }) => ({
        lat: coordinates.lat,
        lng: coordinates.lng,
      })),
      { lat: origin.lat, lng: origin.lng },
    ];
    directionsLayer.clearLayers();
    addRouteOriginMarker(origin);
    clearRouteButton.disabled = false;
    map.flyTo([origin.lat, origin.lng], Math.max(map.getZoom(), 14), {
      duration: 0.8,
    });
    const controller = new AbortController();
    routeRequestController = controller;
    showToast('Đang tính tuyến đường...');

    try {
      const selectedProfile = routeProfile.value;
      const response = await fetch(window.siteApiUrl('/api/map/route'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        body: JSON.stringify({ points, profile: selectedProfile }),
        signal: controller.signal,
      });
      if (!response.ok) {
        let message = `Máy chủ định tuyến trả về lỗi ${response.status}.`;
        try {
          const errorBody = await response.json();
          if (typeof errorBody.message === 'string') {
            message = errorBody.message;
          }
        } catch {
          throw new Error(message);
        }
        throw new Error(message);
      }

      const result = await response.json();
      if (
        !Array.isArray(result.coordinates) ||
        result.coordinates.length < 2 ||
        !Number.isFinite(result.distanceMeters) ||
        !Number.isFinite(result.durationSeconds)
      ) {
        throw new Error('Dữ liệu tuyến đường trả về không hợp lệ.');
      }
      const routeCoordinates = result.coordinates.map(([lng, lat]) => {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          throw new Error('Tọa độ tuyến đường trả về không hợp lệ.');
        }
        return [lat, lng];
      });
      if (requestId !== directionsRequestId) return;

      directionsLayer.clearLayers();
      L.polyline(routeCoordinates, {
        color: '#fff',
        weight: 12,
        opacity: 0.95,
        lineJoin: 'round',
      }).addTo(directionsLayer);
      const routeLine = L.polyline(routeCoordinates, {
        color: '#1a73e8',
        weight: 7,
        opacity: 0.95,
        lineJoin: 'round',
      }).addTo(directionsLayer);
      addRouteOriginMarker(origin);
      const lastStop = stops.at(-1)?.coordinates;
      if (lastStop) {
        let returnStartIndex = 0;
        let shortestDistance = Number.POSITIVE_INFINITY;
        routeCoordinates.forEach(([latitude, longitude], index) => {
          const distance =
            (latitude - lastStop.lat) ** 2 +
            (longitude - lastStop.lng) ** 2;
          if (distance < shortestDistance) {
            shortestDistance = distance;
            returnStartIndex = index;
          }
        });
        L.polyline(routeCoordinates.slice(returnStartIndex), {
          color: '#f59e0b',
          weight: 8,
          opacity: 0.95,
          lineJoin: 'round',
          dashArray: '12 8',
        }).addTo(directionsLayer);
      }
      stops.forEach(({ place, coordinates }, index) => {
        L.circleMarker([coordinates.lat, coordinates.lng], {
          radius: 8,
          color: '#fff',
          weight: 2,
          fillColor: '#14836e',
          fillOpacity: 1,
        })
          .bindTooltip(String(index + 1), {
            permanent: true,
            direction: 'center',
            className: 'route-stop-number',
          })
          .bindPopup(`${index + 1}. ${place.name}`)
          .addTo(directionsLayer);
      });

      const mobile = window.matchMedia('(max-width: 650px)').matches;
      map.fitBounds(routeLine.getBounds(), {
        paddingTopLeft: mobile ? [18, 18] : [350, 22],
        paddingBottomRight: mobile ? [18, 290] : [22, 24],
        maxZoom: 15,
      });
      const distance = new Intl.NumberFormat('vi-VN', {
        maximumFractionDigits: 1,
      }).format(result.distanceMeters / 1000);
      const duration = Math.max(1, Math.ceil(result.durationSeconds / 60));
      routeSummary.textContent =
        `${distance} km · khoảng ${duration} phút ${selectedProfile === 'walking' ? 'đi bộ' : 'lái xe'} · ${stops.length} điểm dừng`;
      routeSummary.hidden = false;
      renderRouteSteps(result.steps);
      clearRouteButton.disabled = false;
      showToast('Đã vẽ tuyến đường trên bản đồ.');
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (requestId !== directionsRequestId) return;
      console.error('Không thể tính tuyến đường trên bản đồ:', error);
      showToast(
        error instanceof Error
          ? error.message
          : 'Không thể tính tuyến đường trên bản đồ.',
      );
      return false;
    } finally {
      if (routeRequestController === controller) {
        routeRequestController = undefined;
      }
    }
  }

  function renderRouteSteps(steps) {
    routeSteps.replaceChildren();
    if (!Array.isArray(steps)) {
      routeSteps.hidden = true;
      return;
    }

    steps.forEach((step) => {
      if (
        typeof step.instruction !== 'string' ||
        !Number.isFinite(step.distanceMeters) ||
        typeof step.roadName !== 'string'
      ) {
        return;
      }

      const item = document.createElement('li');
      const number = document.createElement('span');
      const content = document.createElement('div');
      const instruction = document.createElement('strong');
      const details = document.createElement('small');
      item.className = 'itinerary-route-step';
      number.className = 'itinerary-route-step-number';
      number.textContent = String(routeSteps.children.length + 1);
      instruction.textContent = step.instruction;
      details.textContent = [
        step.roadName,
        formatRouteDistance(step.distanceMeters),
      ]
        .filter(Boolean)
        .join(' · ');
      content.append(instruction, details);
      item.append(number, content);
      routeSteps.append(item);
    });
    routeSteps.hidden = routeSteps.children.length === 0;
  }

  function formatRouteDistance(meters) {
    if (meters >= 1000) {
      return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(meters / 1000)} km`;
    }
    return `${Math.round(meters)} m`;
  }

  function addRouteOriginMarker(origin) {
    L.circleMarker([origin.lat, origin.lng], {
      radius: 8,
      color: '#fff',
      weight: 2,
      fillColor: '#4488d3',
      fillOpacity: 1,
    })
      .bindTooltip('B', {
        permanent: true,
        direction: 'center',
        className: 'route-origin-number',
      })
      .bindPopup('Vị trí hiện tại')
      .addTo(directionsLayer);
  }

  function addToItinerary(place) {
    if (!coordinatesById.has(place.id)) {
      showToast('Địa điểm chưa có tọa độ để lập lộ trình.');
      return;
    }
    if (itineraryPlaceIds.includes(place.id)) {
      itineraryPlanner.open = true;
      setItineraryMode('manual');
      itineraryPlanner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      showToast('Địa điểm này đã có trong lộ trình.');
      return;
    }
    if (itineraryPlaceIds.length >= MAX_ITINERARY_STOPS) {
      showToast(`Lộ trình chỉ hỗ trợ tối đa ${MAX_ITINERARY_STOPS} điểm dừng.`);
      return;
    }

    clearDirections();
    itineraryPlaceIds.push(place.id);
    renderItinerary();
    persistItinerary();
    setItineraryMode('manual');
    itineraryPlanner.open = true;
    itineraryPlanner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    showToast(`Đã thêm ${place.name} vào lộ trình tham quan.`);
  }

  function persistItinerary() {
    try {
      const payload = {
        placeIds: itineraryPlaceIds,
        profile: routeProfile.value,
      };
      const store = window.AccountItineraryStore;
      if (store && typeof store.writeItinerary === 'function') {
        store.writeItinerary(payload);
        return;
      }
      window.localStorage.setItem(SAVED_ITINERARY_KEY, JSON.stringify(payload));
    } catch (error) {
      console.error('Không thể lưu lộ trình:', error);
    }
  }

  function replaceItinerary(placeIds, options = {}) {
    clearDirections();
    const validIds = [...new Set(
      (Array.isArray(placeIds) ? placeIds : [])
        .filter(
          (id) =>
            typeof id === 'string' &&
            placesById.has(id) &&
            coordinatesById.has(id),
        )
        .slice(0, MAX_ITINERARY_STOPS),
    )];
    itineraryPlaceIds.splice(
      0,
      itineraryPlaceIds.length,
      ...validIds,
    );
    if (options.profile === 'driving' || options.profile === 'walking') {
      routeProfile.value = options.profile;
    }
    renderItinerary();
    if (options.openPlanner !== false) {
      itineraryPlanner.open = true;
      setItineraryMode('manual');
    }
    persistItinerary();
  }

  function renderItinerary() {
    itineraryCount.textContent = `${itineraryPlaceIds.length} điểm`;
    itineraryEmpty.hidden = itineraryPlaceIds.length > 0;
    clearItineraryButton.disabled = itineraryPlaceIds.length === 0;
    openItineraryButton.disabled = itineraryPlaceIds.length === 0;
    optimizeItineraryButton.disabled = itineraryPlaceIds.length === 0;
    itineraryList.replaceChildren();
    applyItineraryMarkerVisibility();

    itineraryPlaceIds.forEach((placeId, index) => {
      const place = placesById.get(placeId);
      if (!place) return;

      const item = document.createElement('li');
      const name = document.createElement('span');
      const controls = document.createElement('div');
      item.className = 'itinerary-stop';
      name.className = 'itinerary-stop-name';
      name.textContent = `${index + 1}. ${place.name}`;
      controls.className = 'itinerary-stop-controls';

      [
        {
          label: 'Lên',
          disabled: index === 0,
          action: () => moveItineraryStop(index, -1),
        },
        {
          label: 'Xuống',
          disabled: index === itineraryPlaceIds.length - 1,
          action: () => moveItineraryStop(index, 1),
        },
        {
          label: 'Bỏ',
          disabled: false,
          action: () => {
            clearDirections();
            itineraryPlaceIds.splice(index, 1);
            renderItinerary();
            persistItinerary();
          },
        },
      ].forEach(({ label, disabled, action }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.disabled = disabled;
        button.setAttribute('aria-label', `${label} ${place.name}`);
        button.addEventListener('click', action);
        controls.append(button);
      });

      item.append(name, controls);
      itineraryList.append(item);
    });
  }

  function moveItineraryStop(index, direction) {
    const destinationIndex = index + direction;
    if (
      destinationIndex < 0 ||
      destinationIndex >= itineraryPlaceIds.length
    ) {
      return;
    }
    clearDirections();
    [itineraryPlaceIds[index], itineraryPlaceIds[destinationIndex]] = [
      itineraryPlaceIds[destinationIndex],
      itineraryPlaceIds[index],
    ];
    renderItinerary();
    persistItinerary();
  }

  function setItineraryMode(mode) {
    const showSuggestions = mode === 'suggested';
    manualItineraryMode.setAttribute('aria-pressed', String(!showSuggestions));
    suggestedItineraryMode.setAttribute(
      'aria-pressed',
      String(showSuggestions),
    );
    manualItineraryPanel.hidden = showSuggestions;
    suggestedItineraryPanel.hidden = !showSuggestions;
  }

  function normalizeRecommendationText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .toLocaleLowerCase('vi')
      .replace(/[^a-z0-9]+/gu, ' ')
      .trim();
  }

  function recommendationDistanceKm(place) {
    if (
      !itineraryOriginCoordinates ||
      !Number.isFinite(place.lat) ||
      !Number.isFinite(place.lng)
    ) {
      return null;
    }
    const radians = (value) => (value * Math.PI) / 180;
    const latitudeDelta = radians(place.lat - itineraryOriginCoordinates.lat);
    const longitudeDelta = radians(place.lng - itineraryOriginCoordinates.lng);
    const originLatitude = radians(itineraryOriginCoordinates.lat);
    const placeLatitude = radians(place.lat);
    const haversine =
      Math.sin(latitudeDelta / 2) ** 2 +
      Math.cos(originLatitude) *
        Math.cos(placeLatitude) *
        Math.sin(longitudeDelta / 2) ** 2;
    return 6371 * 2 * Math.atan2(
      Math.sqrt(haversine),
      Math.sqrt(1 - haversine),
    );
  }

  function findRecommendationPlaces(tokens, group) {
    return placesWithCoordinates
      .filter((place) => {
        if (group && place.group !== group) return false;
        const searchable =
          `${place.name} ${place.type ?? ''} ${place.description ?? ''} ${place.address ?? ''}`
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/gu, '')
            .toLocaleLowerCase('vi');
        return tokens.some((token) => searchable.includes(token));
      })
      .slice(0, MAX_ITINERARY_STOPS);
  }

  function renderItineraryRecommendations() {
    const theme = itineraryThemeFilter?.value || 'all';
    const placeQuery = normalizeRecommendationText(
      itineraryPlaceFilter?.value,
    );
    const radius =
      itineraryRadiusFilter?.value === 'all'
        ? null
        : Number(itineraryRadiusFilter?.value);
    const themeDefinitions = {
      heritage: {
        title: 'Di tích & tâm linh',
        group: 'destinations',
        tokens: ['di tich', 'den ', 'chua ', 'tam linh', 'lang mo'],
      },
      nature: {
        title: 'Thiên nhiên & sinh thái',
        group: 'destinations',
        tokens: ['thien nhien', 'sinh thai', 'vuon quoc gia', 'thac ', 'rung '],
      },
      sea: {
        title: 'Biển & nghỉ dưỡng',
        group: 'destinations',
        tokens: ['bien', 'dao ', 'cua lo', 'bai tam'],
      },
      culture: {
        title: 'Văn hóa Xứ Nghệ',
        group: 'culture',
        tokens: [''],
      },
      festival: {
        title: 'Lễ hội & sự kiện',
        group: 'events',
        tokens: [''],
      },
      service: {
        title: 'Tour & dịch vụ',
        group: 'services',
        tokens: [''],
      },
      vinh: {
        title: 'Khám phá thành phố Vinh',
        group: 'destinations',
        tokens: ['vinh'],
      },
    };
    const definitions =
      theme === 'all'
        ? [
            {
              title: 'Điểm đến gần bạn',
              group: 'destinations',
              tokens: [''],
            },
          ]
        : [themeDefinitions[theme]].filter(Boolean);
    itineraryRecommendations.replaceChildren();
    const routes = definitions
      .map((definition) => {
        const candidates = definition.tokens[0]
          ? findRecommendationPlaces(definition.tokens, definition.group)
          : placesWithCoordinates
              .filter(
                (place) =>
                  !definition.group || place.group === definition.group,
              )
              .slice(0, MAX_ITINERARY_STOPS);
        const distinctStops = [
          ...new Map(candidates.map((place) => [place.id, place])).values(),
        ];
        const filteredStops = distinctStops
          .filter((place) => {
            if (!placeQuery) return true;
            const searchable = normalizeRecommendationText(
              `${place.name} ${place.type ?? ''} ${place.address ?? ''} ${place.description ?? ''}`,
            );
            return placeQuery
              .split(' ')
              .every((word) => searchable.includes(word));
          })
          .filter((place) => {
            if (!radius || !itineraryOriginCoordinates) return true;
            const distance = recommendationDistanceKm(place);
            return distance !== null && distance <= radius;
          })
          .sort((left, right) => {
            if (!itineraryOriginCoordinates) {
              return left.name.localeCompare(right.name);
            }
            const leftDistance = recommendationDistanceKm(left);
            const rightDistance = recommendationDistanceKm(right);
            if (leftDistance === null) return 1;
            if (rightDistance === null) return -1;
            return leftDistance - rightDistance;
          });
        const stops = filteredStops.slice(0, 5);
        return stops.length >= 2 ? { ...definition, stops } : null;
      })
      .filter((route) => route !== null);

    routes.forEach((route) => {
      const button = document.createElement('button');
      const title = document.createElement('strong');
      const summary = document.createElement('small');
      button.className = 'itinerary-recommendation';
      button.type = 'button';
      title.textContent = route.title;
      summary.textContent =
        `${route.stops.length} điểm` +
        (itineraryOriginCoordinates
          ? ` · điểm gần nhất khoảng ${recommendationDistanceKm(route.stops[0])?.toFixed(1) ?? '?'} km`
          : '') +
        ` · ${route.stops.map(({ name }) => name).join(' → ')}`;
      button.append(title, summary);
      button.addEventListener('click', () => {
        replaceItinerary(route.stops.map(({ id }) => id));
        showToast(`Đã tải gợi ý “${route.title}” vào lộ trình.`);
      });
      itineraryRecommendations.append(button);
    });

    if (routes.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'itinerary-empty';
      empty.textContent =
        'Chưa có đủ điểm đến có tọa độ để tạo lộ trình gợi ý.';
      itineraryRecommendations.append(empty);
    }
  }

  async function optimizeItinerary() {
    if (itineraryPlaceIds.length === 0) return;
    if (!navigator.geolocation) {
      showToast('Trình duyệt này không hỗ trợ xác định điểm xuất phát.');
      return;
    }
    optimizeItineraryButton.disabled = true;
    showToast('Đang xác định vị trí thiết bị để tối ưu lộ trình...');
    try {
      const coords = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          ({ coords: currentCoords }) => resolve(currentCoords),
          reject,
          { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 },
        );
      });
      showToast('Đã xác định vị trí. Đang tính tuyến ngắn nhất...');
      const points = [
        { lat: coords.latitude, lng: coords.longitude },
        ...itineraryPlaceIds.map((id) => {
          const coordinate = coordinatesById.get(id);
          return { lat: coordinate.lat, lng: coordinate.lng };
        }),
      ];
      const response = await fetch(window.siteApiUrl('/api/map/route'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
        body: JSON.stringify({
          points,
          profile: routeProfile.value,
          optimize: true,
        }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || 'Không thể tối ưu lộ trình.');
      }
      const result = await response.json();
      const optimizedIds = Array.isArray(result.stopIndexes)
        ? result.stopIndexes
            .map((index) => itineraryPlaceIds[index - 1])
            .filter(Boolean)
        : [];
      if (optimizedIds.length !== itineraryPlaceIds.length) {
        optimizedIds.splice(
          0,
          optimizedIds.length,
          ...itineraryPlaceIds,
        );
      }
      clearDirections();
      itineraryPlaceIds.splice(
        0,
        itineraryPlaceIds.length,
        ...optimizedIds,
      );
      renderItinerary();
      persistItinerary();
      clearDirections();
      showToast(
        `Đã tối ưu thứ tự theo quãng đường ngắn nhất. Bấm "Vẽ tuyến trên bản đồ" để hiển thị tuyến.`,
      );
    } catch (error) {
      console.error('Không thể tối ưu lộ trình:', error);
      showToast(
        error instanceof GeolocationPositionError
          ? error.code === 1
            ? 'Cần cấp quyền vị trí để tối ưu lộ trình.'
            : 'Không lấy được vị trí hiện tại để tối ưu lộ trình.'
          : error instanceof Error
            ? error.message
            : 'Không thể tối ưu lộ trình.',
      );
    } finally {
      optimizeItineraryButton.disabled = itineraryPlaceIds.length === 0;
    }
  }

  function saveItinerary() {
    persistItinerary();
    showToast('Đã lưu lộ trình trên thiết bị này.');
  }

  async function restoreItinerary() {
    try {
      const store = window.AccountItineraryStore;
      if (store && typeof store.resolveAccountScope === 'function') {
        await store.resolveAccountScope();
      }
      const query = new URLSearchParams(window.location.search);
      const requestedPlaceIds = (query.get('placeIds') || '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      if (requestedPlaceIds.length) {
        await Promise.all(
          requestedPlaceIds.map(async (id) => {
            if (coordinatesById.has(id)) return;
            const place = placesById.get(id);
            if (place) await locatePlace(place, false);
          }),
        );
        const validRequestedIds = [
          ...new Set(
            requestedPlaceIds
              .filter(
                (id) =>
                  typeof id === 'string' &&
                  placesById.has(id) &&
                  coordinatesById.has(id),
              )
              .slice(0, MAX_ITINERARY_STOPS),
          ),
        ];
        const requestedProfile = query.get('profile');
        if (
          requestedProfile === 'driving' ||
          requestedProfile === 'walking'
        ) {
          routeProfile.value = requestedProfile;
        }
        if (validRequestedIds.length) {
          replaceItinerary(validRequestedIds, {
            profile:
              requestedProfile === 'driving' ||
              requestedProfile === 'walking'
                ? requestedProfile
                : routeProfile.value,
          });
          showToast(
            'Đã tạo lộ trình từ gợi ý AI. Bấm “Vẽ tuyến trên bản đồ” để xem lộ trình di chuyển.',
          );
          if (validRequestedIds.length >= 2) {
            openPlannedDirections(validRequestedIds);
          }
          return;
        }
        replaceItinerary([], { openPlanner: true });
        showToast(
          'Các điểm của lộ trình AI chưa có tọa độ trong CSDL. Chưa thể tạo tuyến di chuyển.',
        );
        return;
      }
      let parsed = null;
      if (store && typeof store.readItinerary === 'function') {
        parsed = store.readItinerary();
      } else {
        const saved = window.localStorage.getItem(SAVED_ITINERARY_KEY);
        parsed = saved ? JSON.parse(saved) : null;
      }
      if (!parsed) return;
      if (
        !Array.isArray(parsed.placeIds) ||
        (parsed.profile !== 'driving' && parsed.profile !== 'walking')
      ) {
        throw new Error('Dữ liệu lộ trình đã lưu không đúng định dạng.');
      }
      routeProfile.value = parsed.profile;
      const validIds = parsed.placeIds
        .filter(
          (id) =>
            typeof id === 'string' &&
            placesById.has(id) &&
            coordinatesById.has(id),
        )
        .slice(0, MAX_ITINERARY_STOPS);
      itineraryPlaceIds.splice(0, itineraryPlaceIds.length, ...new Set(validIds));
      renderItinerary();
    } catch (error) {
      console.error('Không thể khôi phục lộ trình đã lưu:', error);
      showToast('Không đọc được lộ trình đã lưu trên thiết bị.');
    }
  }

  manualItineraryMode.addEventListener('click', () =>
    setItineraryMode('manual'),
  );
  itineraryThemeFilter.addEventListener('change', () =>
    renderItineraryRecommendations(),
  );
  itineraryPlaceFilter.addEventListener('input', () =>
    renderItineraryRecommendations(),
  );
  itineraryRadiusFilter.addEventListener('change', () =>
    renderItineraryRecommendations(),
  );
  itineraryUseLocation.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ lấy vị trí hiện tại.');
      return;
    }
    itineraryUseLocation.disabled = true;
    itineraryUseLocation.textContent = '📍 Đang xác định vị trí...';
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        itineraryOriginCoordinates = {
          lat: coords.latitude,
          lng: coords.longitude,
        };
        itineraryUseLocation.disabled = false;
        itineraryUseLocation.classList.add('is-active');
        itineraryUseLocation.textContent = '📍 Đang dùng vị trí của tôi';
        renderItineraryRecommendations();
        showToast('Đã lọc địa điểm theo vị trí hiện tại.');
      },
      (error) => {
        itineraryUseLocation.disabled = false;
        itineraryUseLocation.textContent = '📍 Dùng vị trí của tôi';
        showToast(
          error.code === 1
            ? 'Hãy cấp quyền vị trí để lọc địa điểm gần bạn.'
            : 'Không lấy được vị trí hiện tại.',
        );
      },
      {
        enableHighAccuracy: true,
        maximumAge: 30000,
        timeout: 12000,
      },
    );
  });
  suggestedItineraryMode.addEventListener('click', () => {
    setItineraryMode('suggested');
    renderItineraryRecommendations();
  });
  optimizeItineraryButton.addEventListener('click', optimizeItinerary);
  document
    .getElementById('saveItineraryButton')
    .addEventListener('click', saveItinerary);
  routeProfile.addEventListener('change', () => {
    clearDirections();
    persistItinerary();
    showToast('Phương tiện đã đổi. Vẽ lại tuyến để cập nhật chỉ dẫn.');
  });
  clearItineraryButton.addEventListener('click', () => {
    clearDirections();
    itineraryPlaceIds.length = 0;
    itineraryMarkerMode = false;
    renderItinerary();
    persistItinerary();
  });
  openItineraryButton.addEventListener('click', () =>
    openDirections(itineraryPlaceIds),
  );
  clearRouteButton.addEventListener('click', clearDirections);
  itineraryPlanner.addEventListener('toggle', () => {
    itineraryMarkerMode =
      itineraryPlanner.open && itineraryPlaceIds.length > 0;
    applyItineraryMarkerVisibility();
  });
  void restoreItinerary().finally(() => {
    renderItinerary();
  });
  if (new URLSearchParams(window.location.search).get('itinerary') === '1') {
    itineraryPlanner.open = true;
  }

  function sourceLabel(place) {
    if (window.siteLanguage === 'lo') return '';
    if (place.sourceLabel) return place.sourceLabel;
    if (place.source === 'database') return 'CSDL dự án';
    if (place.source === 'featured') return 'Điểm đến nổi bật';
    return place.type ? `Di sản văn hóa · ${place.type}` : 'Di sản văn hóa';
  }

  function createSourceIcon(place, className) {
    const style = placeTypeStyle(place);
    const icon = document.createElement('span');
    icon.className = className;
    icon.style.setProperty('--source-color', style.color);
    icon.innerHTML = style.icon;
    return icon;
  }

  function pinIcon(place, selected = false) {
    const style = placeTypeStyle(place);
    return L.divIcon({
      className: '',
      html: `<div class="map-pin${selected ? ' selected' : ''}" style="--source-color:${style.color}">${style.icon}</div>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      popupAnchor: [0, -23],
    });
  }

  function popupContent(place) {
    const container = document.createElement('div');
    const heading = document.createElement('p');
    const description = document.createElement('p');
    const actions = document.createElement('div');
    const itineraryButton = document.createElement('button');
    const directionsButton = document.createElement('button');
    const button = document.createElement('button');
    heading.className = 'popup-title';
    heading.textContent = place.name;
    description.className = 'popup-description';
    description.textContent = window.siteDataText(
      place.description || place.address,
      sourceLabel(place),
    );
    actions.className = 'popup-actions';
    itineraryButton.className = 'popup-action-button';
    itineraryButton.type = 'button';
    itineraryButton.textContent = 'Lập lộ trình tham quan';
    itineraryButton.addEventListener('click', () => addToItinerary(place));
    directionsButton.className = 'popup-action-button directions';
    directionsButton.type = 'button';
    directionsButton.textContent = 'Chỉ đường';
    directionsButton.addEventListener('click', () =>
      openDirections([place.id]),
    );
    actions.append(itineraryButton, directionsButton);
    button.className = 'popup-detail-button';
    button.type = 'button';
    button.textContent = 'Xem chi tiết';
    button.addEventListener('click', () => {
      window.location.href = `/chi-tiet/${encodeURIComponent(place.id)}`;
    });
    container.append(heading, description, actions, button);
    return container;
  }

  function showPlaceDetails(place) {
    selectedPlaceId = place.id;
    markersById.forEach((marker, id) => {
      marker.setIcon(pinIcon(placesById.get(id), id === selectedPlaceId));
    });
    document.getElementById('detailTitle').textContent = place.name;
    const coordinates = coordinatesById.get(place.id);
    const coordinateText =
      coordinates
        ? `Tọa độ ${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}${coordinates.estimated ? ' · ước tính theo địa chỉ' : ''}`
        : 'Chưa có tọa độ';
    document.getElementById('detailSubtitle').textContent =
      `${sourceLabel(place)} · ${coordinateText}`;

    const image = document.getElementById('detailImage');
    image.hidden = !place.imageUrl;
    image.alt = place.name;
    image.onerror = () => {
      image.hidden = true;
    };
    if (place.imageUrl) image.src = place.imageUrl;
    else image.removeAttribute('src');

    const mediaContainer = document.getElementById('detailMedia');
    mediaContainer.replaceChildren();
    const mediaItems = Array.isArray(place.media) ? place.media : [];
    for (const item of mediaItems) {
      if (!item || (item.type !== 'audio' && item.type !== 'video')) continue;
      const itemContainer = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = item.title || (item.type === 'video' ? 'Video' : 'Âm thanh');
      itemContainer.className = 'detail-media-item';
      if (item.type === 'video') {
        const video = document.createElement('video');
        video.src = item.url;
        video.controls = true;
        video.playsInline = true;
        video.preload = 'metadata';
        if (item.thumbnail) video.poster = item.thumbnail;
        itemContainer.append(title, video);
      } else {
        const audio = document.createElement('audio');
        audio.src = item.url;
        audio.controls = true;
        audio.preload = 'none';
        itemContainer.append(title, audio);
      }
      mediaContainer.append(itemContainer);
    }
    mediaContainer.hidden = mediaItems.length === 0;

    const fields = document.getElementById('detailFields');
    fields.replaceChildren();
    const detailRows = [['Giới thiệu', place.description]];
    (place.details || []).forEach(({ label, value }) => {
      if (!detailRows.some(([existingLabel]) => existingLabel === label)) {
        detailRows.push([label, value]);
      }
    });
    if (coordinates?.estimated) {
      detailRows.push(['Vị trí ước tính', coordinates.displayName]);
    }
    detailRows.forEach(([label, value]) => {
      if (!value) return;
      const row = document.createElement('p');
      const heading = document.createElement('strong');
      const text = document.createElement('span');
      row.className = 'detail-row';
      heading.textContent = label;
      text.textContent = value;
      row.append(heading, text);
      fields.append(row);
    });
    const detailLink = document.getElementById('detailLink');
    detailLink.hidden = !place.linkUrl;
    if (place.linkUrl) {
      detailLink.href = place.linkUrl;
      detailLink.textContent = `Mở ${sourceLabel(place)}`;
    } else {
      detailLink.removeAttribute('href');
    }
    document.getElementById('detailOverlay').classList.add('open');
    document.getElementById('detailClose').focus();
    renderPlaceList();
  }

  function createPlaceListButton(place) {
    const button = document.createElement('button');
    button.className = `place ${place.source === 'heritage' ? 'artifact' : 'point'}${place.id === selectedPlaceId ? ' active' : ''}`;
    button.type = 'button';
    const thumbnail = document.createElement('span');
    thumbnail.className = 'place-thumb';
    thumbnail.append(createSourceIcon(place, 'place-symbol'));
    if (place.imageUrl) {
      const image = document.createElement('img');
      image.src = place.imageUrl;
      image.alt = '';
      image.loading = 'lazy';
      image.onerror = () => {
        thumbnail.replaceChildren(createSourceIcon(place, 'place-symbol'));
      };
      thumbnail.replaceChildren(image);
    }

    const text = document.createElement('span');
    text.className = 'place-text';
    const name = document.createElement('strong');
    const detail = document.createElement('small');
    if (!markersById.has(place.id)) detail.className = 'place-unlocated';
    name.textContent = place.name;
    const coordinates = coordinatesById.get(place.id);
    const locationNote = coordinates?.estimated ? ' · Vị trí ước tính' : '';
    detail.textContent = place.address
      ? `${sourceLabel(place)} · ${place.address}${locationNote}`
      : `${sourceLabel(place)}${markersById.has(place.id) ? '' : ' · Chưa có tọa độ'}`;
    text.append(name, detail);
    button.append(thumbnail, text);
    button.addEventListener('click', () => {
      const marker = markersById.get(place.id);
      if (!marker) {
        showPlaceDetails(place);
        if (place.address) void locatePlace(place);
        else
          showToast(
            'Nguồn dữ liệu không có tọa độ hoặc địa chỉ để định vị mục này.',
          );
        return;
      }
      if (!sourceVisibility.get(place.source)) {
        setSourceVisibility(place.source, true);
      }
      showPlaceDetails(place);
      const coordinates = coordinatesById.get(place.id);
      map.flyTo([coordinates.lat, coordinates.lng], 14, { duration: 1.2 });
      setTimeout(() => marker.openPopup(), 1100);
    });
    return button;
  }

  function renderPlaceList() {
    const visiblePlaces = places.filter(
      (place) => activeFilter === 'all' || place.group === activeFilter,
    );
    placeList.replaceChildren();
    visiblePlaces.forEach((place) => {
      placeList.append(createPlaceListButton(place));
    });
    const group = groups.find((item) => item.key === activeFilter);
    placeListLabel.textContent = `${group ? group.label : 'TẤT CẢ DỮ LIỆU'}`.toLocaleUpperCase('vi') + ` · ${visiblePlaces.length}`;
    const locatedCount = visiblePlaces.filter((place) =>
      coordinatesById.has(place.id),
    ).length;
    zoomHint.textContent = `${visiblePlaces.length} mục · ${locatedCount} có vị trí · ${visiblePlaces.length - locatedCount} chưa có marker${catalog.failures.length ? ` · ${catalog.failures.length} nguồn lỗi` : ''}.`;
    if (visiblePlaces.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'search-info';
      empty.textContent =
        'Nguồn dữ liệu hiện chưa có mục nào trong danh mục này.';
      placeList.append(empty);
    }
  }

  categoryFilter.addEventListener('change', () => {
    activeFilter = categoryFilter.value;
    renderPlaceList();
  });

  function renderPlaceTypeKey() {
    sourceKeyItems.replaceChildren();
    const countsByType = new Map();
    places.forEach((place) => {
      const type = window.siteDataText(place.type, 'Chưa phân loại');
      countsByType.set(type, (countsByType.get(type) || 0) + 1);
    });
    [...countsByType.entries()]
      .sort(([first], [second]) => first.localeCompare(second, 'vi'))
      .forEach(([type, count]) => {
        const item = document.createElement('div');
        item.className = 'source-key-item';
        item.append(
          createSourceIcon(
            { source: 'database', type },
            'source-key-icon',
          ),
        );
        const label = document.createElement('span');
        label.textContent = type;
        const countLabel = document.createElement('small');
        countLabel.className = 'source-key-count';
        countLabel.textContent = `${count} mục`;
        item.append(label, countLabel);
        sourceKeyItems.append(item);
      });
  }

  renderPlaceTypeKey();

  function sourceCountText(source) {
    const sourcePlaces = places.filter((place) => place.source === source);
    const locatedCount = sourcePlaces.filter((place) =>
      coordinatesById.has(place.id),
    ).length;
    return `${sourcePlaces.length} mục · ${locatedCount} có vị trí`;
  }

  function updateSourceCounts() {
    ACTIVE_SOURCE_KEYS.forEach((source) => {
      const count = sourceCountText(source);
      const layerLabel = layerCountLabels.get(source);
      if (layerLabel) layerLabel.textContent = count;
    });
  }

  function setSourceVisibility(source, visible) {
    sourceVisibility.set(source, visible);
    const markers = [...(markersBySource.get(source) || [])];
    if (visible) {
      markerClusters.addLayers(
        itineraryMarkerMode
          ? markers.filter((marker) =>
              itineraryPlaceIds.includes(
                [...markersById.entries()].find(
                  ([, candidate]) => candidate === marker,
                )?.[0],
              ),
            )
          : markers,
      );
    } else {
      markerClusters.removeLayers(markers);
    }
    mapLayerToggles
      .querySelector(`[data-layer-source="${source}"]`)
      .setAttribute('aria-pressed', String(visible));
  }

  function addMarker(place, coordinates, estimated = false) {
    if (markersById.has(place.id)) return markersById.get(place.id);
    const marker = L.marker([coordinates.lat, coordinates.lng], {
      icon: pinIcon(place),
    }).bindPopup(popupContent(place));
    markersBySource.get(place.source)?.add(marker);
    if (
      sourceVisibility.get(place.source) &&
      (!itineraryMarkerMode || itineraryPlaceIds.includes(place.id))
    ) {
      markerClusters.addLayer(marker);
    }
    markersById.set(place.id, marker);
    coordinatesById.set(place.id, {
      lat: coordinates.lat,
      lng: coordinates.lng,
      estimated,
      ...(coordinates.displayName
        ? { displayName: coordinates.displayName }
        : {}),
    });
    marker.on('click', () => {
      selectedPlaceId = place.id;
      renderPlaceList();
    });
    updateSourceCounts();
    return marker;
  }

  async function locatePlace(place, focus = true) {
    if (geocodeRequests.has(place.id)) {
      return geocodeRequests.get(place.id);
    }

    const request = (async () => {
      if (focus) showToast(`Đang tra cứu địa chỉ: ${place.name}`);
      try {
        const response = await fetch(
          window.siteApiUrl(
            `/api/map/geocode?${new URLSearchParams({ id: place.id })}`,
          ),
        );
        if (!response.ok) {
          throw new Error(
            response.status === 404 || response.status === 400
              ? 'Không tìm thấy vị trí cụ thể cho địa chỉ này.'
              : 'Dịch vụ tra cứu địa chỉ đang tạm thời không khả dụng.',
          );
        }
        const coordinates = await response.json();
        const lat = Number(coordinates.lat);
        const lng = Number(coordinates.lng);
        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          !provinceBoundary.getBounds().contains([lat, lng])
        ) {
          throw new Error(
            'Kết quả địa chỉ nằm ngoài ranh giới Nghệ An nên không đặt marker.',
          );
        }

        const marker = addMarker(
          place,
          { lat, lng, displayName: coordinates.displayName },
          true,
        );
        if (focus && !sourceVisibility.get(place.source)) {
          setSourceVisibility(place.source, true);
        }
        if (focus) {
          showPlaceDetails(place);
          map.flyTo([lat, lng], 14, { duration: 1.2 });
          setTimeout(() => marker.openPopup(), 1100);
          showToast('Đã định vị ước tính theo địa chỉ OpenStreetMap.');
        } else {
          renderPlaceList();
        }
        return true;
      } catch (error) {
        console.error(`Không định vị được ${place.name}:`, error);
        if (focus) {
          showToast(
            error instanceof Error
              ? error.message
              : 'Không thể định vị mục này.',
          );
        }
        return false;
      } finally {
        geocodeRequests.delete(place.id);
      }
    })();

    geocodeRequests.set(place.id, request);
    return request;
  }

  placesWithCoordinates.forEach((place) => {
    addMarker(place, { lat: place.lat, lng: place.lng });
  });

  ACTIVE_SOURCE_KEYS.map((source) => [source, SOURCE_STYLES[source]]).forEach(
    ([source, style]) => {
    const button = document.createElement('button');
    button.className = 'legend-item';
    button.type = 'button';
    button.dataset.layerSource = source;
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('aria-label', `Bật hoặc tắt lớp ${style.label}`);
    button.append(createSourceIcon({ source }, 'source-key-icon'));
    const label = document.createElement('span');
    label.className = 'legend-source-label';
    label.textContent = style.label;
    const count = document.createElement('small');
    count.className = 'legend-source-count';
    layerCountLabels.set(source, count);
    button.append(label, count);
    button.addEventListener('click', () => {
      setSourceVisibility(source, !sourceVisibility.get(source));
      },
    );
    mapLayerToggles.append(button);
  });
  updateSourceCounts();

  const provinceBoundary = L.geoJSON(provinceGeoJson, {
    style: { color: '#dc2626', weight: 3, opacity: 1, fill: false },
    interactive: false,
  }).addTo(map);
  const provinceBounds = provinceBoundary.getBounds();
  map.options.maxBoundsViscosity = 1;
  map.setMaxBounds(provinceBounds);
  const boundaryToggle = document.getElementById('boundaryLayerToggle');
  boundaryToggle.addEventListener('click', () => {
    const visible = boundaryToggle.getAttribute('aria-pressed') !== 'true';
    if (visible) provinceBoundary.addTo(map);
    else map.removeLayer(provinceBoundary);
    boundaryToggle.setAttribute('aria-pressed', String(visible));
  });

  const mobileMapPadding = window.matchMedia('(max-width: 650px)').matches;
  const mapPadding = {
    padding: mobileMapPadding ? [18, 18] : [22, 22],
    maxZoom: 9,
  };
  map.fitBounds(provinceBounds, mapPadding);
  map.setMinZoom(map.getZoom());
  document
    .getElementById('provinceViewButton')
    .addEventListener('click', () => {
      map.flyToBounds(provinceBounds, {
        ...mapPadding,
        duration: 1.2,
      });
    });

  const detailOverlay = document.getElementById('detailOverlay');
  document.getElementById('detailClose').addEventListener('click', () => {
    detailOverlay.classList.remove('open');
  });
  detailOverlay.addEventListener('click', (event) => {
    if (event.target === detailOverlay) detailOverlay.classList.remove('open');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      detailOverlay.classList.remove('open');
      document.getElementById('searchResults').classList.remove('open');
    }
  });

  let userMarker;
  let accuracyCircle;
  document.getElementById('locateButton').addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt này không hỗ trợ định vị.');
      return;
    }
    showToast('Đang xác định vị trí của bạn...');
    map.locate({
      setView: true,
      maxZoom: 15,
      enableHighAccuracy: true,
      timeout: 12000,
    });
  });
  map.on('locationfound', (event) => {
    if (userMarker) map.removeLayer(userMarker);
    if (accuracyCircle) map.removeLayer(accuracyCircle);
    userMarker = L.marker(event.latlng, {
      icon: L.divIcon({
        className: '',
        html: '<div class="map-pin point user"><span></span></div>',
        iconSize: [34, 40],
        iconAnchor: [17, 36],
      }),
    })
      .addTo(map)
      .bindPopup('Vị trí gần đúng dựa trên thiết bị của bạn.')
      .openPopup();
    accuracyCircle = L.circle(event.latlng, {
      radius: event.accuracy,
      color: '#4488d3',
      fillColor: '#4488d3',
      fillOpacity: 0.1,
      weight: 1,
    }).addTo(map);
    showToast('Đã tìm thấy vị trí của bạn.');
  });
  map.on('locationerror', () => {
    showToast('Không thể xác định vị trí. Hãy kiểm tra quyền truy cập vị trí.');
  });

  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('searchInput');
  const resultsBox = document.getElementById('searchResults');
  let searchMarker;
  let searchController;
  let lastSearchAt = 0;

  function resultMessage(message) {
    resultsBox.replaceChildren();
    const text = document.createElement('p');
    text.className = 'search-info';
    text.textContent = message;
    resultsBox.append(text);
    resultsBox.classList.add('open');
  }

  searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (!query) {
      searchInput.focus();
      return;
    }
    if (Date.now() - lastSearchAt < 1100) {
      showToast('Vui lòng đợi một giây trước khi tìm tiếp.');
      return;
    }
    lastSearchAt = Date.now();
    searchController?.abort();
    searchController = new AbortController();
    resultMessage('AI đang phân tích câu hỏi và CSDL...');
    try {
      const assistantResponse = await fetch(
        window.siteApiUrl('/api/tro-ly-du-lich/chat'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          credentials: 'same-origin',
          body: JSON.stringify({
            question: query,
            length: 'standard',
            language: window.siteLanguage || 'vi',
          }),
          signal: searchController.signal,
        },
      );
      const assistant = await assistantResponse.json();
      if (assistantResponse.ok) {
        const aiSources = Array.isArray(assistant.sources)
          ? assistant.sources
              .map((source) => ({
                id: source.id,
                name: source.name,
                address: source.address,
                place: placesById.get(source.id),
              }))
              .filter((item) => item.place)
              .slice(0, 5)
          : [];
        resultsBox.replaceChildren();
        if (typeof assistant.answer === 'string' && assistant.answer.trim()) {
          const answer = document.createElement('p');
          answer.className = 'search-ai-answer';
          answer.textContent = assistant.answer;
          resultsBox.append(answer);
        }
        if (aiSources.length) {
          aiSources.forEach(({ place }) => {
            const button = document.createElement('button');
            button.className = 'ai-search-suggestion';
            button.type = 'button';
            const title = document.createElement('strong');
            title.textContent = place.name;
            const detail = document.createElement('span');
            detail.textContent =
              place.address || place.type || 'Điểm trong CSDL';
            button.append(title, detail);
            button.addEventListener('click', () => {
              document.dispatchEvent(
                new CustomEvent('ai-search-place-selected', {
                  detail: { place, inputId: 'searchInput' },
                }),
              );
              searchInput.value = place.name;
              resultsBox.classList.remove('open');
            });
            resultsBox.append(button);
          });
          resultsBox.classList.add('open');
          return;
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
    }
    try {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.search = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        limit: '5',
        'accept-language': 'vi',
      }).toString();
      const response = await fetch(window.siteApiUrl(url), {
        signal: searchController.signal,
      });
      if (!response.ok) throw new Error('Search unavailable');
      const results = await response.json();
      resultsBox.replaceChildren();
      if (!results.length) {
        resultMessage('Không tìm thấy địa điểm. Hãy thử một từ khóa khác.');
        return;
      }
      results.forEach((result) => {
        const button = document.createElement('button');
        button.className = 'search-result';
        button.type = 'button';
        button.textContent = result.display_name;
        button.addEventListener('click', () => {
          const lat = Number(result.lat);
          const lng = Number(result.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
          if (searchMarker) map.removeLayer(searchMarker);
          searchMarker = L.marker([lat, lng], {
            icon: L.divIcon({
              className: '',
              html: `<div class="map-pin selected" style="--source-color:${SOURCE_STYLES.database.color}">${SOURCE_STYLES.database.icon}</div>`,
              iconSize: [34, 40],
              iconAnchor: [17, 36],
            }),
          })
            .addTo(map)
            .bindPopup(result.display_name);
          map.flyTo([lat, lng], 14, { duration: 1.2 });
          setTimeout(() => searchMarker.openPopup(), 1100);
          searchInput.value = result.display_name.split(',')[0];
          resultsBox.classList.remove('open');
        });
        resultsBox.append(button);
      });
      const credit = document.createElement('div');
      credit.className = 'search-credit';
      credit.innerHTML =
        'Kết quả từ <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> / Nominatim';
      resultsBox.append(credit);
      resultsBox.classList.add('open');
    } catch (error) {
      if (error.name !== 'AbortError') {
        resultMessage('Không thể tìm kiếm lúc này. Vui lòng thử lại sau.');
      }
    }
  });
  searchInput.addEventListener('input', () =>
    resultsBox.classList.remove('open'),
  );
  document.addEventListener('ai-search-place-selected', (event) => {
    if (event.detail?.inputId !== 'searchInput') return;
    const place = event.detail.place;
    if (!place) return;
    const existingMarker = markersById.get(place.id);
    if (existingMarker) {
      if (!sourceVisibility.get(place.source)) {
        setSourceVisibility(place.source, true);
      }
      const coordinates = coordinatesById.get(place.id);
      selectedPlaceId = place.id;
      showPlaceDetails(place);
      map.flyTo([coordinates.lat, coordinates.lng], 15, {
        duration: 1.2,
      });
      setTimeout(() => existingMarker.openPopup(), 1100);
      searchInput.value = place.name;
      resultsBox.classList.remove('open');
      showToast(`Đang đưa bản đồ đến ${place.name}.`);
      return;
    }
    if (place.address) {
      void locatePlace(place, true);
      searchInput.value = place.name;
      resultsBox.classList.remove('open');
    }
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.search-area')) {
      resultsBox.classList.remove('open');
    }
  });

  renderPlaceList();

  const requestedCoordinates = new URLSearchParams(window.location.search);
  if (requestedCoordinates.has('lat') && requestedCoordinates.has('lng')) {
    const lat = Number(requestedCoordinates.get('lat'));
    const lng = Number(requestedCoordinates.get('lng'));
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      provinceBoundary.getBounds().contains([lat, lng])
    ) {
      const place = placesWithCoordinates.find(
        (item) =>
          Math.abs(item.lat - lat) < 0.00002 &&
          Math.abs(item.lng - lng) < 0.00002,
      );
      if (place && markersById.has(place.id)) {
        if (sourceVisibility.get(place.source) === false) {
          setSourceVisibility(place.source, true);
        }
        map.flyTo([lat, lng], 15, { duration: 1.2 });
        setTimeout(() => markersById.get(place.id).openPopup(), 1100);
      } else {
        const name = requestedCoordinates.get('name') || 'Vị trí được chọn';
        const popup = document.createElement('div');
        const title = document.createElement('strong');
        const coordinateText = document.createElement('small');
        title.textContent = name;
        coordinateText.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        popup.append(title, document.createElement('br'), coordinateText);
        searchMarker = L.marker([lat, lng], {
          icon: L.divIcon({
            className: '',
            html: `<div class="map-pin selected" style="--source-color:${SOURCE_STYLES.database.color}">${SOURCE_STYLES.database.icon}</div>`,
            iconSize: [34, 40],
            iconAnchor: [17, 36],
          }),
        })
          .addTo(map)
          .bindPopup(popup);
        map.flyTo([lat, lng], 15, { duration: 1.2 });
        setTimeout(() => searchMarker.openPopup(), 1100);
      }
    } else {
      showToast('Tọa độ không hợp lệ hoặc nằm ngoài địa giới Nghệ An.');
    }
  }

  if (catalog.failures.length > 0) {
    showToast(
      `${catalog.failures.length} nguồn chưa tải được: ${catalog.failures.map((failure) => failure.label).join(', ')}`,
    );
  }

  const festivalsWithoutCoordinates = places.filter(
    (place) =>
      place.source === 'festivals' &&
      !coordinatesById.has(place.id) &&
      Boolean(place.address?.trim()),
  );
  if (festivalsWithoutCoordinates.length > 0) {
    void Promise.all(
      festivalsWithoutCoordinates.map((place) => locatePlace(place, false)),
    ).then((results) => {
      const locatedCount = results.filter(Boolean).length;
      showToast(
        `Đã tự động hiển thị ${locatedCount}/${festivalsWithoutCoordinates.length} lễ hội theo vị trí địa phương${locatedCount === festivalsWithoutCoordinates.length ? '.' : '; một số địa chỉ chưa xác định được.'}`,
      );
    });
  }
}

initializeMap().catch((error) => {
  console.error('Không thể khởi tạo bản đồ du lịch Nghệ An:', error);
  const toast = document.getElementById('toast');
  toast.textContent =
    'Không thể tải dữ liệu từ CSDL VHTT&DL Nghệ An. Vui lòng thử lại sau.';
  toast.classList.add('show');
});
