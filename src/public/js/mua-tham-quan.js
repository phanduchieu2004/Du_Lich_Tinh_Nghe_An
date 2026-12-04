(() => {
  const isEnglish = window.siteLanguage === 'en';
  const searchInput = document.getElementById('bestTimeSearch');
  const typeSelect = document.getElementById('bestTimeType');
  const status = document.getElementById('bestTimeStatus');
  const cards = document.getElementById('bestTimeCards');
  const pagination = document.getElementById('bestTimePagination');
  const pageSize = 12;
  let places = [];
  let pageNumber = 1;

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
      };

  function displayText(value) {
    return typeof value === 'string' ? value.trim() : '';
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
    if (image) {
      const media = document.createElement('div');
      media.className = 'best-time-card-media';
      const img = document.createElement('img');
      img.src = image;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => media.remove(), { once: true });
      media.append(img);
      article.append(media);
    }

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

    const recommendation = document.createElement('div');
    recommendation.className = 'best-time-recommendation';
    const recommendationTitle = document.createElement('h3');
    recommendationTitle.textContent = labels.visit;
    const recommendationText = document.createElement('p');
    recommendationText.textContent = displayText(place.bestTime);
    recommendation.append(recommendationTitle, recommendationText);

    content.append(type, heading, location, recommendation);
    article.append(content);
    return article;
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
    cards.replaceChildren();
    try {
      const response = await fetch(window.siteApiUrl('/api/map/places'));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      if (!Array.isArray(result)) {
        throw new Error('Dữ liệu danh sách địa điểm không hợp lệ.');
      }
      places = result.filter(
        (place) =>
          place &&
          place.source === 'database' &&
          place.group === 'destinations' &&
          displayText(place.bestTime),
      );
      renderTypeOptions();
      pageNumber = 1;
      renderPlaces();
    } catch (error) {
      console.error(error);
      setStatus(labels.loadError, true, true);
    }
  }

  updateStaticLabels();
  searchInput.addEventListener('input', () => {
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

  void loadPlaces();
})();
