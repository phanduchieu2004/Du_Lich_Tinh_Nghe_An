(() => {
  const initAiSearchSuggestions = () => {
    if (window.__aiSearchSuggestionsInitialized) return;
    window.__aiSearchSuggestionsInitialized = true;
    const apiUrl = (path) =>
      typeof window.siteApiUrl === 'function' ? window.siteApiUrl(path) : path;
    const language = window.siteLanguage || 'vi';
  let places = [];
  let loadRequest = null;
  let origin = null;

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .toLocaleLowerCase('vi')
      .replace(/[^a-z0-9]+/gu, ' ')
      .trim();
  }

  function distanceKm(place) {
    if (
      !origin ||
      !Number.isFinite(place.lat) ||
      !Number.isFinite(place.lng)
    ) {
      return null;
    }
    const radians = (value) => (value * Math.PI) / 180;
    const latDelta = radians(place.lat - origin.lat);
    const lngDelta = radians(place.lng - origin.lng);
    const first = radians(origin.lat);
    const second = radians(place.lat);
    const haversine =
      Math.sin(latDelta / 2) ** 2 +
      Math.cos(first) *
        Math.cos(second) *
        Math.sin(lngDelta / 2) ** 2;
    return 6371 * 2 * Math.atan2(
      Math.sqrt(haversine),
      Math.sqrt(1 - haversine),
    );
  }

  async function loadPlaces() {
    if (places.length) return places;
    if (loadRequest) return loadRequest;
    loadRequest = fetch(
      apiUrl(`/api/map/places?lang=${encodeURIComponent(language)}`),
      { cache: 'no-store', credentials: 'same-origin' },
    )
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((items) => {
        places = Array.isArray(items) ? items : [];
        return places;
      })
      .catch((error) => {
        console.warn('Không thể tải đề xuất tìm kiếm CSDL.', error);
        return [];
      });
    return loadRequest;
  }

  function searchableText(place) {
    return normalize(
      [
        place.name,
        place.type,
        place.description,
        place.address,
        ...(place.details || []).flatMap((detail) => [
          detail.label,
          detail.value,
        ]),
      ]
        .filter(Boolean)
        .join(' '),
    );
  }

  function matchesTheme(place, theme) {
    if (!theme || theme === 'all') return true;
    const text = searchableText(place);
    const rules = {
      heritage: ['di tich', 'den ', 'chua ', 'tam linh', 'lang mo'],
      nature: ['thien nhien', 'sinh thai', 'vuon quoc gia', 'thac ', 'rung '],
      sea: ['bien', 'dao ', 'cua lo', 'bai tam'],
      culture: ['van hoa', 'lang nghe', 'di san'],
      festival: ['le hoi', 'su kien', 'festival'],
      service: ['tour', 'luu tru', 'khach san', 'nha nghi', 'dich vu'],
      vinh: ['vinh'],
    };
    return (rules[theme] || []).some((term) => text.includes(normalize(term)));
  }

  function getFilteredPlaces(query, theme, radius) {
    const words = normalize(query).split(' ').filter(Boolean);
    const radiusKm = radius === 'all' ? null : Number(radius);
    return places
      .filter((place) => {
        const text = searchableText(place);
        if (!words.length || words.every((word) => text.includes(word))) {
          if (!matchesTheme(place, theme)) return false;
          if (radiusKm && origin) {
            const distance = distanceKm(place);
            return distance !== null && distance <= radiusKm;
          }
          return true;
        }
        return false;
      })
      .map((place) => ({
        place,
        distance: distanceKm(place),
      }))
      .sort((left, right) => {
        if (left.distance !== null && right.distance !== null) {
          return left.distance - right.distance;
        }
        const leftName = normalize(left.place.name);
        const rightName = normalize(right.place.name);
        return leftName.localeCompare(rightName);
      })
      .slice(0, 8);
  }

  function ensureSuggestionBox(input) {
    let box = input.parentElement?.querySelector(
      ':scope > .ai-search-suggestions',
    );
    if (box) return box;
    box = document.createElement('div');
    box.className = 'ai-search-suggestions';
    box.hidden = true;
    box.setAttribute('role', 'listbox');
    if (input.parentElement) input.parentElement.append(box);
    return box;
  }

  async function updateSuggestions(input) {
    const box = ensureSuggestionBox(input);
    const query = input.value.trim();
    await loadPlaces();
    if (!query) {
      box.hidden = true;
      box.replaceChildren();
      return;
    }
    const theme =
      document.query
        ? document.querySelector('#aiSearchTheme')?.value
        : 'all';
    const radius =
      document.querySelector('#aiSearchRadius')?.value || 'all';
    const matches = getFilteredPlaces(query, theme, radius);
    box.replaceChildren();
    if (!matches.length) {
      box.hidden = false;
      const empty = document.createElement('p');
      empty.className = 'ai-search-empty';
      empty.textContent =
        language === 'en'
          ? 'No matching place was found in the database.'
          : 'Không tìm thấy địa điểm phù hợp trong CSDL.';
      box.append(empty);
      return;
    }
    matches.forEach(({ place, distance }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ai-search-suggestion';
      button.setAttribute('role', 'option');
      const title = document.createElement('strong');
      title.textContent = place.name;
      const detail = document.createElement('span');
      detail.textContent =
        distance !== null
          ? `${place.address || place.type || 'Điểm trong CSDL'} · ${distance.toFixed(1)} km`
          : place.address || place.type || 'Điểm trong CSDL';
      button.append(title, detail);
      button.addEventListener('click', () => {
        input.value = place.name;
        box.hidden = true;
        document.dispatchEvent(
          new CustomEvent('ai-search-place-selected', {
            detail: { place, inputId: input.id },
          }),
        );
        if (input.form) {
          input.form.requestSubmit();
        } else {
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (!document.querySelector('#searchInput')) {
          window.location.assign(
            `/chi-tiet/${encodeURIComponent(place.id)}?feed=${encodeURIComponent(place.source)}`,
          );
        }
      });
      box.append(button);
    });
    box.hidden = false;
  }

  function createFilterPanel(input) {
    const theme = document.querySelector('#destinationThemeFilter');
    const radius = document.querySelector('#destinationRadiusFilter');
    const locationStatus = document.querySelector(
      '#destinationAutoLocationStatus',
    );
    if (!theme || !radius) return;
    const refresh = () => {
      document.dispatchEvent(
        new CustomEvent('ai-search-filter-change', {
          detail: {
            theme: theme.value,
            radius: radius.value,
            query: input.value,
            origin,
          },
        }),
      );
      void updateSuggestions(input);
    };
    theme.addEventListener('change', refresh);
    radius.addEventListener('change', refresh);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          origin = { lat: coords.latitude, lng: coords.longitude };
          if (locationStatus) {
            locationStatus.textContent =
              '📍 Đang dùng vị trí hiện tại để lọc';
          }
          refresh();
        },
        () => {
          if (locationStatus) {
            locationStatus.textContent =
              'Chưa thể lấy vị trí; đang dùng danh mục không giới hạn';
          }
          refresh();
        },
        { enableHighAccuracy: true, maximumAge: 30000, timeout: 12000 },
      );
    } else if (locationStatus) {
      locationStatus.textContent =
        'Trình duyệt không hỗ trợ lấy vị trí tự động';
    }
  }

  const inputs = [
    ...document.querySelectorAll(
      '#searchInput, #resourceSearch, #bestTimeSearch, #journeySearch',
    ),
  ];
  inputs.forEach((input) => {
    input.setAttribute('aria-autocomplete', 'list');
    input.addEventListener('input', () => void updateSuggestions(input));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        ensureSuggestionBox(input).hidden = true;
      }
    });
  });

  if (inputs[0]) {
    createFilterPanel(inputs[0]);
  }

  document.addEventListener('click', (event) => {
    inputs.forEach((input) => {
      if (!input.parentElement?.contains(event.target)) {
        ensureSuggestionBox(input).hidden = true;
      }
    });
  });

    if (inputs.length) {
      void loadPlaces();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAiSearchSuggestions, {
      once: true,
    });
  } else {
    initAiSearchSuggestions();
  }
})();
