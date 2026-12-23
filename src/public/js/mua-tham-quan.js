(() => {
  const isEnglish = window.siteLanguage === 'en';
  const searchInput = document.getElementById('bestTimeSearch');
  const typeSelect = document.getElementById('bestTimeType');
  const status = document.getElementById('bestTimeStatus');
  const cards = document.getElementById('bestTimeCards');
  const pagination = document.getElementById('bestTimePagination');
  const pageSize = 12;
  let places = [];
  let eventPlaces = [];
  let pageNumber = 1;
  let activeSeason = '';
  let catalogLoaded = false;
  let catalogError = false;

  const labels = isEnglish
    ? {
        title: 'Best time to visit',
        description:
          'Find a good time to visit destinations in Nghe An. Open a destination to explore its photos and full details.',
        results: 'Destinations with seasonal recommendations',
        search: 'Search destinations or areas...',
        allTypes: 'All destination types',
        loading: 'Loading recommendations...',
        loadError: 'Could not load recommendations.',
        retry: 'Try again',
        empty: 'No destinations match your search.',
        noRecommendations: 'No seasonal recommendations have been published yet.',
        count: (count) => `${count.toLocaleString()} destinations`,
        location: 'Location not available',
        visit: 'Best time to visit',
        previous: 'Previous',
        next: 'Next',
        page: (current, total) => `Page ${current} of ${total}`,
        home: 'Home',
        breadcrumb: 'Best time to visit',
        eyebrow: 'TRIP INSPIRATION',
        allDestinations: 'Explore all destinations',
        typeLabel: 'Search destinations',
        filterLabel: 'Filter by destination type',
        introLink: 'Find inspiration for your trip',
        guideKicker: 'CHOOSE A SEASON FOR YOUR TRIP',
        guideLabel: 'Seasonal experiences in Nghe An',
        statsLabel: 'Seasonal recommendations overview',
        springTitle: 'Spring',
        springDescription: 'Festivals, heritage and the first green days.',
        springDetail:
          'Spring is a lovely time to explore heritage sites and local traditions. Festival dates can change each year, so check the event schedule before you travel.',
        summerTitle: 'Summer',
        summerDescription: 'Coastal escapes and outdoor adventures.',
        summerDetail:
          'Plan a beach day or an outdoor trip, and check the local forecast for heat, rain and changing sea conditions before setting out.',
        autumnTitle: 'Autumn',
        autumnDescription: 'Landscapes, local life and cultural stops.',
        autumnDetail:
          'Take time to explore the landscape and local culture. Weather can shift between days, so check the forecast and travel conditions.',
        winterTitle: 'Winter',
        winterDescription: 'Heritage trails and comforting local food.',
        winterDetail:
          'Slow down with heritage visits and local food. Check opening hours and prepare for cooler or rainy weather.',
        festivalsTitle: 'Festivals & holidays',
        festivalsDescription: 'Discover festivals and cultural events in Nghe An.',
        festivalsDetail:
          'Explore published festival and cultural-event records. Dates and venues may change; confirm details with the organizer before departure.',
        guideNote: 'Choose a season to see trip ideas and destinations with matching recommendations.',
        panelKicker: 'SEASONAL TRIP GUIDE',
        matchingPlaces: 'Destinations with matching recommendations',
        matchingEvents: 'Festivals & events in Nghe An',
        noSeasonMatches: 'No destination has a published recommendation for this season yet. Browse all destinations for more ideas.',
        noEvents: 'No festival or cultural-event records are currently available.',
        allFestivals: 'Explore all festivals & events',
        openPlace: 'View seasonal guide',
        eventDate: 'Date to be confirmed',
        eventLocation: 'Location to be confirmed',
        eventDescription: 'Discover this local event.',
        closePanel: 'Close seasonal guide',
        loadingCatalog: 'Loading destinations and event details...',
        placesLabel: 'destinations to explore',
        typesLabel: 'experience categories',
        tipTitle: 'Plan at your own pace',
        tipDescription: 'Match the best season to the time you have',
        summary: 'A place to discover',
        openDetail: 'Explore this destination',
      }
    : {
        title: 'Mùa tham quan đẹp nhất',
        description:
          'Khám phá thời điểm phù hợp để ghé thăm các điểm đến ở Nghệ An. Chọn một địa điểm để xem thông tin, hình ảnh và nội dung chi tiết.',
        results: 'Điểm đến có gợi ý mùa tham quan',
        search: 'Tìm tên địa điểm, khu vực...',
        allTypes: 'Tất cả loại địa điểm',
        loading: 'Đang tải gợi ý tham quan...',
        loadError: 'Không thể tải danh sách gợi ý.',
        retry: 'Tải lại',
        empty: 'Không có địa điểm phù hợp với nội dung tìm kiếm.',
        noRecommendations: 'Chưa có gợi ý mùa tham quan được công bố.',
        count: (count) => `${count.toLocaleString('vi-VN')} điểm đến`,
        location: 'Chưa có thông tin khu vực',
        visit: 'Thời điểm tham quan đẹp nhất',
        previous: 'Trang trước',
        next: 'Trang sau',
        page: (current, total) => `Trang ${current} / ${total}`,
        home: 'Trang chủ',
        breadcrumb: 'Mùa tham quan',
        eyebrow: 'GỢI Ý HÀNH TRÌNH',
        allDestinations: 'Khám phá tất cả điểm đến',
        typeLabel: 'Tìm kiếm địa điểm',
        filterLabel: 'Lọc theo loại địa điểm',
        introLink: 'Tìm cảm hứng cho chuyến đi',
        guideKicker: 'CHỌN MÙA CHO CHUYẾN ĐI',
        guideLabel: 'Gợi ý trải nghiệm theo mùa',
        statsLabel: 'Tổng quan gợi ý mùa tham quan',
        springTitle: 'Mùa xuân',
        springDescription: 'Lễ hội đầu năm, di tích và sắc xanh mới.',
        springDetail:
          'Mùa xuân phù hợp để khám phá di tích và nét đẹp văn hóa địa phương. Lịch lễ hội có thể thay đổi từng năm, nên kiểm tra thời gian tổ chức trước chuyến đi.',
        summerTitle: 'Mùa hè',
        summerDescription: 'Biển xanh, nắng vàng và chuyến đi ngoài trời.',
        summerDetail:
          'Có thể lên lịch đi biển hoặc trải nghiệm ngoài trời; hãy xem dự báo nắng nóng, mưa và tình hình biển tại thời điểm khởi hành.',
        autumnTitle: 'Mùa thu',
        autumnDescription: 'Khám phá cảnh sắc và nhịp sống địa phương.',
        autumnDetail:
          'Dành thời gian khám phá cảnh quan và văn hóa địa phương. Thời tiết có thể đổi nhanh, hãy kiểm tra dự báo và điều kiện di chuyển.',
        winterTitle: 'Mùa đông',
        winterDescription: 'Chậm lại với di sản và ẩm thực xứ Nghệ.',
        winterDetail:
          'Thưởng thức ẩm thực địa phương và tham quan di tích theo nhịp chậm; nên kiểm tra giờ mở cửa và chuẩn bị cho ngày lạnh hoặc mưa.',
        festivalsTitle: 'Lễ hội & ngày Tết',
        festivalsDescription: 'Theo dấu lễ hội và sự kiện văn hóa Nghệ An.',
        festivalsDetail:
          'Khám phá các hồ sơ lễ hội và sự kiện văn hóa đã được cập nhật. Ngày tổ chức, địa điểm có thể thay đổi — nên xác nhận với đơn vị tổ chức trước khi đi.',
        guideNote: 'Chọn một mùa để xem gợi ý trải nghiệm và điểm đến phù hợp.',
        panelKicker: 'CẨM NANG DU LỊCH THEO MÙA',
        matchingPlaces: 'Điểm đến có gợi ý phù hợp',
        matchingEvents: 'Lễ hội & sự kiện tại Nghệ An',
        noSeasonMatches: 'Chưa có điểm đến được cập nhật gợi ý riêng cho mùa này. Bạn có thể khám phá thêm các điểm đến khác.',
        noEvents: 'Hiện chưa có dữ liệu lễ hội hoặc sự kiện văn hóa.',
        allFestivals: 'Khám phá tất cả lễ hội & sự kiện',
        openPlace: 'Xem cẩm nang mùa tham quan',
        eventDate: 'Thời gian đang cập nhật',
        eventLocation: 'Địa điểm đang cập nhật',
        eventDescription: 'Khám phá sự kiện văn hóa địa phương.',
        closePanel: 'Đóng gợi ý mùa',
        loadingCatalog: 'Đang tải thông tin điểm đến và sự kiện...',
        placesLabel: 'điểm đến phù hợp',
        typesLabel: 'nhóm trải nghiệm',
        tipTitle: 'Lên lịch linh hoạt',
        tipDescription: 'Đối chiếu mùa đẹp với thời gian bạn có',
        summary: 'Một điểm đến đáng khám phá',
        openDetail: 'Khám phá điểm đến',
      };

  function displayText(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function normalize(value) {
    return displayText(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .toLocaleLowerCase('vi')
      .replace(/[^a-z0-9]+/gu, ' ')
      .trim();
  }

  function imageUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, window.location.origin);
      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        return null;
      }
      return url.href;
    } catch {
      return null;
    }
  }

  function updateStaticLabels() {
    document.title = `${labels.title} | Du lịch Nghệ An`;
    document.getElementById('bestTimePageTitle').textContent = labels.title;
    document.getElementById('bestTimePageDescription').textContent =
      labels.description;
    document.getElementById('bestTimeResultsTitle').textContent = labels.results;
    searchInput.placeholder = labels.search;
    typeSelect.options[0].textContent = labels.allTypes;
    document.querySelector('.best-time-eyebrow').textContent = labels.eyebrow;
    document.querySelector('.best-time-breadcrumb a').textContent = labels.home;
    document.querySelector(
      '.best-time-breadcrumb [aria-current="page"]',
    ).textContent = labels.breadcrumb;
    document.querySelector('.best-time-footer a').textContent =
      labels.allDestinations;
    searchInput.closest('label').querySelector('span').textContent =
      labels.typeLabel;
    typeSelect.closest('label').querySelector('span').textContent =
      labels.filterLabel;
    document.getElementById('bestTimePrevious').textContent = labels.previous;
    document.getElementById('bestTimeNext').textContent = labels.next;
    document.getElementById('bestTimeIntroLink').textContent = labels.introLink;
    document.getElementById('bestTimeGuideKicker').textContent = labels.guideKicker;
    document
      .querySelector('.best-time-season-guide')
      .setAttribute('aria-label', labels.guideLabel);
    document
      .querySelector('.best-time-stats')
      .setAttribute('aria-label', labels.statsLabel);
    for (const season of ['spring', 'summer', 'autumn', 'winter', 'festivals']) {
      const seasonId = season === 'festivals' ? 'Festival' : capitalize(season);
      document.getElementById(`bestTimeGuide${seasonId}Title`).textContent =
        labels[`${season}Title`];
      document.getElementById(
        `bestTimeGuide${seasonId}Description`,
      ).textContent = labels[`${season}Description`];
    }
    document.getElementById('bestTimeGuideNote').textContent = labels.guideNote;
    document
      .getElementById('bestTimeSeasonPanelClose')
      .setAttribute('aria-label', labels.closePanel);
    document.getElementById('bestTimeStatPlacesLabel').textContent =
      labels.placesLabel;
    document.getElementById('bestTimeStatTypesLabel').textContent =
      labels.typesLabel;
    document.getElementById('bestTimeStatTipTitle').textContent = labels.tipTitle;
    document.getElementById('bestTimeStatTipDescription').textContent =
      labels.tipDescription;
  }

  function setStatus(message, isError = false, retry = false) {
    status.replaceChildren();
    status.classList.toggle('is-error', isError);
    const text = document.createElement('span');
    text.textContent = message;
    status.append(text);
    if (retry) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = labels.retry;
      button.addEventListener('click', () => void loadPlaces());
      status.append(button);
    }
  }

  function renderTypeOptions() {
    const types = [...new Set(places.map((place) => displayText(place.type)))]
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right, isEnglish ? 'en' : 'vi'));
    typeSelect.replaceChildren();
    const allOption = document.createElement('option');
    allOption.value = '';
    allOption.textContent = labels.allTypes;
    typeSelect.append(allOption);
    for (const type of types) {
      const option = document.createElement('option');
      option.value = type;
      option.textContent = type;
      typeSelect.append(option);
    }
  }

  function createCard(place) {
    const article = document.createElement('a');
    article.className = 'best-time-card';
    article.href = `/mua-tham-quan/${encodeURIComponent(place.id)}`;
    article.setAttribute(
      'aria-label',
      `${displayText(place.name) || labels.visit}: ${labels.visit}`,
    );

    const image = imageUrl(place.imageUrl);
    const media = document.createElement('div');
    media.className = 'best-time-card-media';
    if (image) {
      const img = document.createElement('img');
      img.src = image;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => media.remove(), { once: true });
      media.append(img);
    } else {
      media.classList.add('is-placeholder');
      const placeholder = document.createElement('span');
      placeholder.textContent = displayText(place.name).slice(0, 1) || 'N';
      placeholder.setAttribute('aria-hidden', 'true');
      media.append(placeholder);
    }
    article.append(media);

    const content = document.createElement('div');
    content.className = 'best-time-card-content';

    const type = document.createElement('p');
    type.className = 'best-time-card-type';
    type.textContent = displayText(place.type) || labels.visit;

    const heading = document.createElement('h2');
    heading.textContent = displayText(place.name) || labels.visit;

    const location = document.createElement('p');
    location.className = 'best-time-card-location';
    location.textContent = displayText(place.address) || labels.location;

    const description = document.createElement('p');
    description.className = 'best-time-card-description';
    description.textContent = displayText(place.description) || labels.summary;

    const recommendation = document.createElement('div');
    recommendation.className = 'best-time-recommendation';
    const recommendationTitle = document.createElement('h3');
    recommendationTitle.textContent = labels.visit;
    const recommendationText = document.createElement('p');
    recommendationText.textContent = displayText(place.bestTime);
    recommendation.append(recommendationTitle, recommendationText);

    const detail = document.createElement('span');
    detail.className = 'best-time-card-detail';
    detail.textContent = labels.openDetail;

    content.append(type, heading, location, description, recommendation, detail);
    article.append(content);
    return article;
  }

  function contentValue(place, key) {
    const section = Array.isArray(place.contentSections)
      ? place.contentSections.find((item) => normalize(item?.key) === key)
      : null;
    return displayText(section?.value);
  }

  function createSeasonPlaceCard(place) {
    const link = document.createElement('a');
    link.className = 'best-time-season-result';
    link.href = `/mua-tham-quan/${encodeURIComponent(place.id)}`;

    const title = document.createElement('h4');
    title.textContent = displayText(place.name) || labels.visit;
    const location = document.createElement('p');
    location.className = 'best-time-season-result-location';
    location.textContent = displayText(place.address) || labels.location;
    const recommendation = document.createElement('p');
    recommendation.className = 'best-time-season-result-recommendation';
    recommendation.textContent = displayText(place.bestTime);
    const action = document.createElement('span');
    action.textContent = labels.openPlace;

    link.append(title, location, recommendation, action);
    return link;
  }

  function createFestivalCard(event) {
    const card = document.createElement('article');
    card.className = 'best-time-festival-card';
    const image = imageUrl(event.imageUrl);
    if (image) {
      const media = document.createElement('div');
      media.className = 'best-time-festival-card-media';
      const imageElement = document.createElement('img');
      imageElement.src = image;
      imageElement.alt = '';
      imageElement.loading = 'lazy';
      imageElement.addEventListener('error', () => media.remove(), {
        once: true,
      });
      media.append(imageElement);
      card.append(media);
    }

    const body = document.createElement('div');
    body.className = 'best-time-festival-card-body';
    const title = document.createElement('h4');
    title.textContent = displayText(event.name) || labels.festivalsTitle;
    const date = document.createElement('p');
    date.className = 'best-time-festival-card-date';
    const startDate = contentValue(event, 'tu ngay');
    const endDate = contentValue(event, 'den ngay');
    date.textContent = startDate
      ? endDate && endDate !== startDate
        ? `${startDate} – ${endDate}`
        : startDate
      : labels.eventDate;
    const location = document.createElement('p');
    location.className = 'best-time-festival-card-location';
    location.textContent = displayText(event.address) || labels.eventLocation;
    const description = document.createElement('p');
    description.textContent =
      displayText(event.description) ||
      contentValue(event, 'noi dung chinh') ||
      labels.eventDescription;
    body.append(title, date, location, description);
    card.append(body);
    return card;
  }

  function matchingSeasonPlaces(season) {
    const keywords = {
      spring: [
        'mua xuan',
        'xuan',
        'spring',
        'thang 1',
        'thang 2',
        'thang 3',
        'thang 4',
      ],
      summer: [
        'mua he',
        'mua ha',
        'he',
        'ha',
        'summer',
        'thang 5',
        'thang 6',
        'thang 7',
        'thang 8',
      ],
      autumn: [
        'mua thu',
        'thu',
        'autumn',
        'fall',
        'thang 9',
        'thang 10',
        'thang 11',
      ],
      winter: [
        'mua dong',
        'dong',
        'winter',
        'thang 12',
        'thang 1',
      ],
    };
    return places.filter((place) => {
      const text = ` ${normalize(
        [
          place.bestTime,
          place.seasonDescription,
          place.seasonalActivities,
          place.weatherNotes,
        ]
          .map(displayText)
          .join(' '),
      )} `;
      return keywords[season].some((keyword) =>
        text.includes(` ${normalize(keyword)} `),
      );
    });
  }

  function renderSeasonPanel(season) {
    const panel = document.getElementById('bestTimeSeasonPanel');
    const panelItems = document.getElementById('bestTimeSeasonPanelItems');
    const title = labels[`${season}Title`];
    document.getElementById('bestTimeSeasonPanelKicker').textContent =
      labels.panelKicker;
    document.getElementById('bestTimeSeasonPanelTitle').textContent = title;
    document.getElementById('bestTimeSeasonPanelDescription').textContent =
      labels[`${season}Detail`];
    panelItems.replaceChildren();

    const sectionTitle = document.createElement('h3');
    sectionTitle.className = 'best-time-season-panel-items-title';
    if (!catalogLoaded) {
      sectionTitle.textContent =
        season === 'festivals' ? labels.matchingEvents : labels.matchingPlaces;
      const message = document.createElement('p');
      message.className = 'best-time-season-empty';
      message.textContent = catalogError ? labels.loadError : labels.loadingCatalog;
      panelItems.append(sectionTitle, message);
      document.getElementById('bestTimeSeasonPanelLink').hidden = true;
      panel.hidden = false;
      return;
    }

    if (season === 'festivals') {
      sectionTitle.textContent = labels.matchingEvents;
      panelItems.append(sectionTitle);
      if (eventPlaces.length) {
        for (const event of eventPlaces.slice(0, 6)) {
          panelItems.append(createFestivalCard(event));
        }
      } else {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'best-time-season-empty';
        emptyMessage.textContent = labels.noEvents;
        panelItems.append(emptyMessage);
      }
      const allLink = document.getElementById('bestTimeSeasonPanelLink');
      allLink.href = '/le-hoi';
      allLink.textContent = labels.allFestivals;
      allLink.hidden = false;
    } else {
      sectionTitle.textContent = labels.matchingPlaces;
      panelItems.append(sectionTitle);
      const matchingPlaces = matchingSeasonPlaces(season);
      if (matchingPlaces.length) {
        for (const place of matchingPlaces.slice(0, 6)) {
          panelItems.append(createSeasonPlaceCard(place));
        }
      } else {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'best-time-season-empty';
        emptyMessage.textContent = labels.noSeasonMatches;
        panelItems.append(emptyMessage);
      }
      document.getElementById('bestTimeSeasonPanelLink').hidden = true;
    }

    panel.hidden = false;
  }

  function closeSeasonPanel(restoreFocus = false) {
    const panel = document.getElementById('bestTimeSeasonPanel');
    panel.hidden = true;
    document.querySelectorAll('[data-season-choice]').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.classList.remove('is-selected');
    });
    if (restoreFocus && activeSeason) {
      document
        .querySelector(`[data-season-choice="${activeSeason}"]`)
        ?.focus();
    }
    activeSeason = '';
  }

  function toggleSeasonPanel(season, button) {
    if (activeSeason === season) {
      closeSeasonPanel();
      return;
    }
    document.querySelectorAll('[data-season-choice]').forEach((choice) => {
      choice.setAttribute('aria-expanded', 'false');
      choice.classList.remove('is-selected');
    });
    activeSeason = season;
    button.setAttribute('aria-expanded', 'true');
    button.classList.add('is-selected');
    renderSeasonPanel(season);
  }

  function renderPlaces() {
    const query = displayText(searchInput.value).toLocaleLowerCase(
      isEnglish ? 'en' : 'vi',
    );
    const selectedType = typeSelect.value;
    const filteredPlaces = places.filter((place) => {
      if (selectedType && displayText(place.type) !== selectedType) return false;
      const searchable = [
        place.name,
        place.type,
        place.address,
        place.bestTime,
      ]
        .map(displayText)
        .join(' ')
        .toLocaleLowerCase(isEnglish ? 'en' : 'vi');
      return searchable.includes(query);
    });

    const pageCount = Math.max(1, Math.ceil(filteredPlaces.length / pageSize));
    pageNumber = Math.min(pageNumber, pageCount);
    const start = (pageNumber - 1) * pageSize;
    cards.replaceChildren(
      ...filteredPlaces
        .slice(start, start + pageSize)
        .map(createCard),
    );
    document.getElementById('bestTimeCount').textContent =
      labels.count(filteredPlaces.length);
    document.getElementById('bestTimeStatPlaces').textContent =
      filteredPlaces.length.toLocaleString(isEnglish ? 'en' : 'vi-VN');
    document.getElementById('bestTimeStatTypes').textContent = new Set(
      filteredPlaces.map((place) => displayText(place.type)).filter(Boolean),
    ).size.toLocaleString(isEnglish ? 'en' : 'vi-VN');

    if (places.length === 0) {
      setStatus(labels.noRecommendations);
    } else if (filteredPlaces.length === 0) {
      setStatus(labels.empty);
    } else {
      setStatus('');
    }

    pagination.hidden = pageCount <= 1;
    document.getElementById('bestTimePrevious').disabled = pageNumber <= 1;
    document.getElementById('bestTimeNext').disabled = pageNumber >= pageCount;
    document.getElementById('bestTimePageLabel').textContent = labels.page(
      pageNumber,
      pageCount,
    );
  }

  async function loadPlaces() {
    setStatus(labels.loading);
    catalogError = false;
    cards.replaceChildren();
    try {
      const response = await fetch(window.siteApiUrl('/api/map/places'));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (!Array.isArray(result)) {
        throw new Error('Dữ liệu danh sách địa điểm không hợp lệ.');
      }
      eventPlaces = result.filter(
        (place) => place && place.group === 'events',
      );
      places = result.filter(
        (place) =>
          place &&
          place.source === 'database' &&
          place.group === 'destinations' &&
          displayText(place.bestTime),
      );
      catalogLoaded = true;
      renderTypeOptions();
      pageNumber = 1;
      renderPlaces();
      if (activeSeason) renderSeasonPanel(activeSeason);
    } catch (error) {
      console.error(error);
      catalogError = true;
      if (activeSeason) renderSeasonPanel(activeSeason);
      setStatus(labels.loadError, true, true);
    }
  }

  updateStaticLabels();
  searchInput.addEventListener('input', () => {
    pageNumber = 1;
    renderPlaces();
  });
  document.addEventListener('ai-search-filter-change', (event) => {
    const theme = event.detail?.theme || 'all';
    const themeKeywords = {
      heritage: ['di tích', 'đền', 'chùa', 'tâm linh'],
      nature: ['thiên nhiên', 'sinh thái', 'vườn quốc gia', 'thác'],
      sea: ['biển', 'cửa lò', 'bãi tắm'],
      culture: ['văn hóa', 'làng nghề', 'di sản'],
      festival: ['lễ hội', 'sự kiện'],
      service: ['tour', 'lưu trú', 'khách sạn'],
      vinh: ['vinh'],
    };
    const terms = themeKeywords[theme] || [];
    if (!terms.length) {
      typeSelect.value = '';
    } else {
      const matchingType = [...typeSelect.options]
        .map((option) => option.value)
        .find((value) =>
          terms.some((term) =>
            value.toLocaleLowerCase('vi').includes(term),
          ),
        );
      if (matchingType) typeSelect.value = matchingType;
    }
    pageNumber = 1;
    renderPlaces();
  });
  typeSelect.addEventListener('change', () => {
    pageNumber = 1;
    renderPlaces();
  });
  document.getElementById('bestTimeSearchForm').addEventListener('submit', (event) => {
    event.preventDefault();
    pageNumber = 1;
    renderPlaces();
  });
  document.getElementById('bestTimePrevious').addEventListener('click', () => {
    pageNumber -= 1;
    renderPlaces();
  });
  document.getElementById('bestTimeNext').addEventListener('click', () => {
    pageNumber += 1;
    renderPlaces();
  });
  document.querySelectorAll('[data-season-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      toggleSeasonPanel(button.dataset.seasonChoice, button);
    });
  });
  document
    .getElementById('bestTimeSeasonPanelClose')
    .addEventListener('click', () => closeSeasonPanel(true));

  void loadPlaces();
})();
