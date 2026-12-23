(function () {
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  function renderPendingProposalMedia() {
    document
      .querySelectorAll('.detail-section-media-admin-slot')
      .forEach((slot) => {
        slot.querySelector('.manager-proposed-media')?.remove();
        const additions = pendingAreaManagerMedia.additions.filter(
          (item) =>
            item.sectionKey === slot.dataset.sectionKey &&
            item.paragraphIndex === Number(slot.dataset.paragraphIndex),
        );
        if (!additions.length) return;
        const preview = document.createElement('div');
        preview.className = 'manager-proposed-media is-pending';
        const heading = document.createElement('strong');
        heading.textContent =
          'Ảnh/video đề xuất · bản nháp, chưa gửi admin duyệt';
        preview.append(heading);
        additions.forEach((item) => {
          const entry = document.createElement('figure');
          entry.className = 'manager-proposed-media-item';
          const mediaUrl = safeUrl(item.fileUrl);
          if (item.mediaType === 'video' && mediaUrl) {
            const video = document.createElement('video');
            video.src = mediaUrl;
            video.controls = true;
            video.preload = 'metadata';
            entry.append(video);
          } else if (item.mediaType === 'video') {
            const label = document.createElement('span');
            label.textContent = 'Video đề xuất chưa thể xem trước';
            entry.append(label);
          } else {
            if (mediaUrl) {
              const image = document.createElement('img');
              image.src = mediaUrl;
              image.alt = item.sectionTitle;
              image.loading = 'lazy';
              image.addEventListener(
                'error',
                () => {
                  image.replaceWith(
                    document.createTextNode('Không tải được ảnh xem trước.'),
                  );
                },
                { once: true },
              );
              entry.append(image);
            } else {
              const label = document.createElement('span');
              label.textContent = 'Ảnh đề xuất chưa thể xem trước';
              entry.append(label);
            }
          }
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.textContent = 'Bỏ';
          remove.setAttribute('aria-label', 'Bỏ media khỏi đề xuất');
          remove.addEventListener('click', () => {
            const currentIndex =
              pendingAreaManagerMedia.additions.indexOf(item);
            if (currentIndex >= 0)
              pendingAreaManagerMedia.additions.splice(currentIndex, 1);
            if (activePlaceEditorData) {
              renderInlineSectionMediaEditors(activePlaceEditorData);
            }
            renderPendingProposalMedia();
          });
          entry.append(remove);
          preview.append(entry);
        });
        slot.insertBefore(preview, slot.firstChild);
      });
  }

  const IS_ENGLISH = window.siteLanguage === 'en';
  const SECTION_MEDIA_TITLE_PREFIX = '[detail-section:';
  const placeId = decodeURIComponent(document.body.dataset.placeId || '');
  const IS_AREA_MANAGER = document.body.dataset.areaManager === 'true';
  const IS_ADMIN = document.body.dataset.admin === 'true';
  let isVerifiedAdminSession = IS_ADMIN;
  function canManageRelatedRecords() {
    return IS_AREA_MANAGER || IS_ADMIN || isVerifiedAdminSession;
  }
  const floatingAudio = document.getElementById('floatingAudio');
  const floatingIcon = document.getElementById('floatingAudioIcon');
  const floatingLabel = document.getElementById('floatingAudioLabel');
  const detail360Link = document.querySelector('.detail-360-link');
  const detailImage = document.getElementById('detailImage');
  const detailImageFallback = document.getElementById('detailImageFallback');
  const detailImageControls = document.getElementById('detailImageControls');
  const detailImagePrevious = document.getElementById('detailImagePrevious');
  const detailImageNext = document.getElementById('detailImageNext');
  const detailImagePosition = document.getElementById('detailImagePosition');
  const detailCover = document.querySelector('.detail-cover');
  const detailAddJourneyButton = document.getElementById(
    'detailAddJourneyButton',
  );
  const detailAddJourneyLabel = document.getElementById(
    'detailAddJourneyLabel',
  );
  const detailJourneyStatus = document.getElementById('detailJourneyStatus');
  const artifactsButton = document.getElementById('artifactsButton');
  const amenitiesButton = document.getElementById('amenitiesButton');
  const figuresButton = document.getElementById('figuresButton');
  const relatedRecords = document.getElementById('relatedRecords');
  const relatedRecordsTitle = document.getElementById('relatedRecordsTitle');
  const relatedRecordsLabel = document.getElementById('relatedRecordsLabel');
  const relatedRecordsStatus = document.getElementById('relatedRecordsStatus');
  const relatedRecordsList = document.getElementById('relatedRecordsList');
  const relatedRecordsClose = document.getElementById('relatedRecordsClose');
  const relatedRecordsAddButton = document.getElementById(
    'relatedRecordsAddButton',
  );
  const relatedCrudDialog = document.getElementById('relatedRecordCrudDialog');
  const relatedCrudForm = document.getElementById('relatedCrudForm');
  const relatedCrudKicker = document.getElementById('relatedCrudKicker');
  const relatedCrudTitle = document.getElementById('relatedCrudTitle');
  const relatedCrudFields = document.getElementById('relatedCrudFields');
  const relatedCrudStatus = document.getElementById('relatedCrudStatus');
  const relatedCrudClose = document.getElementById('relatedCrudClose');
  const relatedCrudCancel = document.getElementById('relatedCrudCancel');
  const relatedCrudSubmit = document.getElementById('relatedCrudSubmit');
  let activeRelatedKind = '';
  let activeCrudState = null;
  const DETAIL_FEED_PATHS = {
    'diem-du-lich': '/api/tai-nguyen/diem-du-lich',
    'di-san': '/api/map/heritage',
    'le-hoi': '/api/tai-nguyen/le-hoi',
    'su-kien': '/api/tai-nguyen/su-kien',
    'visit-events': '/api/tai-nguyen/visit-events',
    tour: '/api/tai-nguyen/tour',
    'doanh-nghiep-lu-hanh': '/api/tai-nguyen/doanh-nghiep-lu-hanh',
    'luu-tru': '/api/tai-nguyen/luu-tru',
    'the-thao-dan-toc': '/api/tai-nguyen/the-thao-dan-toc',
    'giai-the-thao': '/api/tai-nguyen/giai-the-thao',
    'tong-hop': '/api/tai-nguyen/tong-hop',
    'bai-viet': '/api/tai-nguyen/bai-viet',
    video: '/api/tai-nguyen/video',
    'cam-nang': '/api/tai-nguyen/cam-nang',
    'cam-nang-atlas': '/api/handbooks',
  };
  const SAVED_FOR_LATER_KEY = 'atlas-nghe-an-later-places';
  let audioItems = [];
  let activeDetailContentSections = [];
  let activeJourneyPlace = null;
  let relatedRecordPlaceId = '';
  let relatedRecordsRequest = null;
  let detailImageSlides = [];
  let detailImageIndex = 0;
  let detailImageAlt = '';
  let detailImageRotation = null;
  let isPointerOverDetailCover = false;
  let isFocusWithinDetailCover = false;

  document.addEventListener(
    'play',
    (event) => {
      if (event.target instanceof HTMLMediaElement) {
        document.querySelectorAll('audio, video').forEach((media) => {
          if (media !== event.target) media.pause();
        });
      }
    },
    true,
  );

  window.addEventListener('pagehide', () => {
    document.querySelectorAll('audio, video').forEach((media) => media.pause());
    stopDetailImageRotation();
  });

  function text(value) {
    return typeof value === 'string' && value.trim() ? value.trim() : '';
  }

  function scalarText(value) {
    if (typeof value === 'string') return text(value);
    if (typeof value === 'number' && Number.isFinite(value))
      return String(value);
    return '';
  }

  function safeUrl(value) {
    if (!text(value)) return null;
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin === window.location.origin) {
        const driveProxyMatch = url.pathname.match(
          /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u,
        );
        if (driveProxyMatch) {
          if (IS_AREA_MANAGER) {
            return new URL(
              `/api/public/media/drive/${encodeURIComponent(driveProxyMatch[1])}`,
              window.location.origin,
            ).href;
          }
          return url.href;
        }
        if (
          /^\/api\/public\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(
            url.pathname,
          )
        ) {
          return url.href;
        }
        if (/^\/api\/public\/panoramas\/360\/\d+\/image$/u.test(url.pathname)) {
          return url.href;
        }
        if (/^\/(?:media-files|uploads)\//u.test(url.pathname)) {
          return url.href;
        }
        if (/^\/images\/tourism\/[a-z-]+\.svg$/u.test(url.pathname)) {
          return url.href;
        }
      }
      if (
        url.hostname === 'drive.google.com' &&
        url.protocol === 'https:' &&
        !url.username &&
        !url.password
      ) {
        const pathId = url.pathname.match(
          /(?:^|\/)file\/d\/([A-Za-z0-9_-]+)/u,
        )?.[1];
        const fileId = pathId || url.searchParams.get('id');
        if (fileId && /^[A-Za-z0-9_-]{10,200}$/u.test(fileId)) {
          const route = IS_AREA_MANAGER
            ? '/api/public/media/drive/'
            : '/api/media/drive/';
          return new URL(
            `${route}${encodeURIComponent(fileId)}`,
            window.location.origin,
          ).href;
        }
        return null;
      }
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }

  function safeImageUrl(value) {
    const url = safeUrl(value);
    if (!url) return null;

    const parsed = new URL(url, window.location.origin);
    if (
      parsed.origin === window.location.origin &&
      !/^\/api\/public\/panoramas\/360\/\d+\/image$/u.test(parsed.pathname) &&
      !/^\/(?:api\/media\/drive|api\/public\/media\/drive|media-files|uploads)\//u.test(
        parsed.pathname,
      )
    ) {
      return null;
    }
    return url;
  }

  function defaultDetailImage(title) {
    const normalizedTitle = normalize(title);
    if (
      normalizedTitle.includes('cua lo') ||
      normalizedTitle.includes('bien') ||
      normalizedTitle.includes('beach')
    ) {
      return '/images/tourism/cua-lo-beach.svg';
    }
    if (
      normalizedTitle.includes('pu mat') ||
      normalizedTitle.includes('thac') ||
      normalizedTitle.includes('rung') ||
      normalizedTitle.includes('nature')
    ) {
      return '/images/tourism/pu-mat-landscape.svg';
    }
    return '/images/tourism/kim-lien-village.svg';
  }

  function randomDestinationImage(images) {
    const candidates = (Array.isArray(images) ? images : []).filter(
      (image) =>
        safeUrl(image) &&
        !/^\/api\/public\/panoramas\/360\/\d+\/image$/u.test(
          new URL(image, window.location.origin).pathname,
        ),
    );
    if (!candidates.length) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function placeMediaImageUrl(record) {
    return safeImageUrl(
      adminRecordFieldValue(record, 'duong_dan_file') ||
        adminRecordFieldValue(record, 'duong_dan_local'),
    );
  }

  function showDetailImage(index) {
    if (!detailImageSlides.length) return;
    detailImageIndex =
      (index + detailImageSlides.length) % detailImageSlides.length;
    detailImage.fetchPriority = detailImageIndex === 0 ? 'high' : 'auto';
    detailImage.loading = detailImageIndex === 0 ? 'eager' : 'lazy';
    detailImage.decoding = 'async';
    detailImage.src = detailImageSlides[detailImageIndex];
    detailImage.alt = detailImageAlt;
    detailImage.classList.remove('hidden');
    detailImageFallback.classList.add('hidden');
    detailImagePosition.textContent = `${detailImageIndex + 1}/${detailImageSlides.length}`;
  }

  function stopDetailImageRotation() {
    if (detailImageRotation !== null) {
      window.clearInterval(detailImageRotation);
      detailImageRotation = null;
    }
  }

  function startDetailImageRotation() {
    stopDetailImageRotation();
    if (
      detailImageSlides.length < 2 ||
      document.hidden ||
      isPointerOverDetailCover ||
      isFocusWithinDetailCover ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    detailImageRotation = window.setInterval(() => {
      showDetailImage(detailImageIndex + 1);
    }, 5000);
  }

  function setDetailImageSlides(images, fallbackUrl, title) {
    stopDetailImageRotation();
    const candidates = [fallbackUrl, ...(Array.isArray(images) ? images : [])];
    detailImageSlides = [
      ...new Set(
        candidates.flatMap((candidate) => {
          const url = safeUrl(candidate);
          return url ? [url] : [];
        }),
      ),
    ];
    detailImageIndex = 0;
    detailImageAlt = title;
    detailImageControls.hidden = detailImageSlides.length < 2;
    detailImageControls.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Location photos' : 'Ảnh địa điểm',
    );
    detailImagePrevious.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Previous image' : 'Ảnh trước',
    );
    detailImageNext.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Next image' : 'Ảnh tiếp theo',
    );

    if (detailImageSlides.length) {
      showDetailImage(0);
      startDetailImageRotation();
    } else {
      detailImage.removeAttribute('src');
      detailImage.classList.add('hidden');
      detailImageFallback.classList.remove('hidden');
    }
  }

  detailImagePrevious.addEventListener('click', () => {
    showDetailImage(detailImageIndex - 1);
  });
  detailImageNext.addEventListener('click', () => {
    showDetailImage(detailImageIndex + 1);
  });
  detailCover.addEventListener('mouseenter', () => {
    isPointerOverDetailCover = true;
    stopDetailImageRotation();
  });
  detailCover.addEventListener('mouseleave', () => {
    isPointerOverDetailCover = false;
    startDetailImageRotation();
  });
  detailCover.addEventListener('focusin', () => {
    isFocusWithinDetailCover = true;
    stopDetailImageRotation();
  });
  detailCover.addEventListener('focusout', (event) => {
    if (!detailCover.contains(event.relatedTarget)) {
      isFocusWithinDetailCover = false;
      startDetailImageRotation();
    }
  });
  document.addEventListener('visibilitychange', startDetailImageRotation);

  function setMissing(container) {
    container.innerHTML = '';
    const empty = document.createElement('p');
    empty.className = 'missing-data';
    empty.textContent = IS_ENGLISH
      ? 'No data is available to display.'
      : 'Chưa có dữ liệu để hiển thị';
    container.append(empty);
  }

  function configureRecordButtons(place) {
    const isLocalPlace = place?.source === 'database';
    const linkedPlaceId = [
      place?.relatedPlaceId,
      place?.destinationId,
      place?.placeId,
      place?.maThucThe,
      place?.ma_thuc_the,
    ]
      .map(scalarText)
      .find(Boolean);
    relatedRecordPlaceId = isLocalPlace
      ? scalarText(place.id)
      : linkedPlaceId || '';
    relatedRecordsRequest = null;
    artifactsButton.hidden = !place;
    amenitiesButton.hidden = !place;
    figuresButton.hidden = !place;
    artifactsButton.textContent = IS_ENGLISH ? 'Artifacts' : 'Hiện vật';
    amenitiesButton.textContent = IS_ENGLISH ? 'Amenities' : 'Tiện ích';
    figuresButton.textContent = IS_ENGLISH ? 'Notable people' : 'Danh nhân';
    relatedRecordsLabel.textContent = IS_ENGLISH
      ? 'RELATED CONTENT'
      : 'NỘI DUNG LIÊN QUAN';
    relatedRecordsClose.textContent = IS_ENGLISH ? 'Close' : 'Đóng';
    relatedRecordsClose.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Close list' : 'Đóng danh sách',
    );
  }

  function loadRelatedRecords() {
    if (relatedRecordsRequest) return relatedRecordsRequest;

    const query = new URLSearchParams({
      lang: IS_ENGLISH ? 'en' : 'vi',
    });
    const path = `/api/map/places/${encodeURIComponent(relatedRecordPlaceId)}/records?${query}`;
    relatedRecordsRequest = fetch(window.siteApiUrl(path))
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const records = await response.json();
        if (
          !records ||
          !Array.isArray(records.artifacts) ||
          !Array.isArray(records.amenities) ||
          !Array.isArray(records.figures)
        ) {
          throw new Error('Invalid place records response');
        }
        return records;
      })
      .catch((error) => {
        relatedRecordsRequest = null;
        throw error;
      });
    return relatedRecordsRequest;
  }

  function collectRelatedRecordImages(item, usedImageKeys) {
    const candidates =
      Array.isArray(item.images) && item.images.length
        ? item.images
        : item.imageUrl
          ? [
              {
                url: item.imageUrl,
                caption: item.imageCaption,
                attribution: item.imageAttribution,
              },
            ]
          : [];
    const seenImageKeys = new Set();
    const images = candidates.flatMap((candidate) => {
      const image =
        typeof candidate === 'string'
          ? { url: candidate, caption: '', attribution: '' }
          : candidate && typeof candidate === 'object'
            ? candidate
            : null;
      if (!image) return [];

      const sourceCaption = text(image.caption);
      const caption = /chưa xác nhận|not verified/iu.test(sourceCaption)
        ? IS_ENGLISH
          ? 'Reference image'
          : 'Ảnh tham khảo'
        : sourceCaption;
      const attribution = text(image.attribution);

      const url = safeImageUrl(image.url);
      if (!url) return [];
      const sourceUrl = attribution.match(
        /https:\/\/commons\.wikimedia\.org\/wiki\/File:[^\s;]+/u,
      )?.[0];
      const key = sourceUrl ? sourceUrl.toLocaleLowerCase() : url;
      if (seenImageKeys.has(key) || usedImageKeys.has(key)) return [];
      seenImageKeys.add(key);
      usedImageKeys.add(key);
      return [{ url, caption, attribution }];
    });

    return images;
  }

  function appendRecordImageAttribution(figure, attributionText) {
    if (!attributionText) return;
    const attribution = document.createElement('small');
    attribution.className = 'related-record-attribution';
    const links = attributionText.matchAll(
      /https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:[^\s;]+|creativecommons\.org\/(?:licenses\/by-sa\/4\.0|publicdomain\/zero\/1\.0)\/?)/gu,
    );
    let previousIndex = 0;
    for (const match of links) {
      if (typeof match.index !== 'number') continue;
      attribution.append(
        document.createTextNode(
          attributionText.slice(previousIndex, match.index),
        ),
      );
      const href = safeUrl(match[0]);
      if (href) {
        const link = document.createElement('a');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        if (match[0].includes('creativecommons.org')) {
          link.textContent = IS_ENGLISH
            ? 'License terms'
            : 'Điều khoản giấy phép';
        } else {
          link.textContent = IS_ENGLISH
            ? 'Wikimedia Commons source'
            : 'Nguồn Wikimedia Commons';
        }
        attribution.append(link);
      } else {
        attribution.append(document.createTextNode(match[0]));
      }
      previousIndex = match.index + match[0].length;
    }
    attribution.append(
      document.createTextNode(attributionText.slice(previousIndex)),
    );
    figure.append(attribution);
  }

  function appendRecordDirections(card, header, item) {
    const latitude = text(item.latitude);
    const longitude = text(item.longitude);
    if (!latitude || !longitude) return;

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return;
    }

    const name = text(item.name) || scalarText(item.code);
    const button = document.createElement('button');
    button.className = 'related-record-directions';
    button.type = 'button';
    button.textContent = IS_ENGLISH ? 'Directions' : 'Chỉ đường';
    button.setAttribute('aria-expanded', 'false');

    const panel = document.createElement('section');
    panel.className = 'related-record-directions-panel';
    panel.hidden = true;
    const status = document.createElement('p');
    status.className = 'related-record-route-status';
    status.setAttribute('role', 'status');
    const mapElement = document.createElement('div');
    mapElement.className = 'related-record-mini-map';
    mapElement.setAttribute('role', 'region');
    mapElement.setAttribute(
      'aria-label',
      IS_ENGLISH ? `Route to ${name}` : `Bản đồ chỉ đường đến ${name}`,
    );
    panel.append(status, mapElement);
    header.append(button);
    card.append(panel);

    let map;
    let currentPosition;
    let geolocationPending = false;
    let routeLoading = false;
    let routeDrawn = false;

    const displayMap = (origin) => {
      if (!window.L) {
        throw new Error(
          IS_ENGLISH
            ? 'The mini-map could not be loaded.'
            : 'Không tải được thư viện bản đồ.',
        );
      }
      if (!map) {
        map = window.L.map(mapElement, { scrollWheelZoom: false });
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        const originLabel = document.createElement('span');
        originLabel.textContent = IS_ENGLISH
          ? 'Your location'
          : 'Vị trí của bạn';
        const destinationLabel = document.createElement('span');
        destinationLabel.textContent = name;

        window.L.circleMarker([origin.lat, origin.lng], {
          radius: 8,
          color: '#fff',
          weight: 2,
          fillColor: '#4488d3',
          fillOpacity: 1,
        })
          .bindTooltip(IS_ENGLISH ? 'You' : 'Bạn', { permanent: true })
          .bindPopup(originLabel)
          .addTo(map);
        window.L.circleMarker([lat, lng], {
          radius: 8,
          color: '#fff',
          weight: 2,
          fillColor: '#14836e',
          fillOpacity: 1,
        })
          .bindTooltip(IS_ENGLISH ? 'To' : 'Đến', { permanent: true })
          .bindPopup(destinationLabel)
          .addTo(map);
        map.setView([lat, lng], 14);
      }
      setTimeout(() => map?.invalidateSize(), 0);
    };

    const drawRoute = async (origin) => {
      if (routeLoading || routeDrawn) return;
      routeLoading = true;
      status.textContent = IS_ENGLISH
        ? 'Calculating the route...'
        : 'Đang tính tuyến đường...';
      try {
        const response = await fetch(window.siteApiUrl('/api/map/route'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            points: [
              { lat: origin.lat, lng: origin.lng },
              { lat, lng },
            ],
            profile: 'driving',
          }),
        });
        if (!response.ok) {
          let message = IS_ENGLISH
            ? `Routing service returned ${response.status}.`
            : `Dịch vụ chỉ đường trả về lỗi ${response.status}.`;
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
          throw new Error(
            IS_ENGLISH
              ? 'The route service returned invalid data.'
              : 'Dữ liệu tuyến đường trả về không hợp lệ.',
          );
        }
        const routeCoordinates = result.coordinates.map(
          ([routeLng, routeLat]) => {
            if (
              !Number.isFinite(routeLat) ||
              !Number.isFinite(routeLng) ||
              routeLat < -90 ||
              routeLat > 90 ||
              routeLng < -180 ||
              routeLng > 180
            ) {
              throw new Error(
                IS_ENGLISH
                  ? 'The route contains invalid coordinates.'
                  : 'Tuyến đường có tọa độ không hợp lệ.',
              );
            }
            return [routeLat, routeLng];
          },
        );
        const routeLine = window.L.polyline(routeCoordinates, {
          color: '#fff',
          weight: 9,
          opacity: 0.95,
        }).addTo(map);
        window.L.polyline(routeCoordinates, {
          color: '#1a73e8',
          weight: 5,
          opacity: 0.95,
        }).addTo(map);
        map.fitBounds(routeLine.getBounds(), { padding: [24, 24] });

        const distance = new Intl.NumberFormat(IS_ENGLISH ? 'en-US' : 'vi-VN', {
          maximumFractionDigits: 1,
        }).format(result.distanceMeters / 1000);
        const duration = Math.max(1, Math.ceil(result.durationSeconds / 60));
        status.textContent = IS_ENGLISH
          ? `${distance} km · about ${duration} min by road`
          : `${distance} km · khoảng ${duration} phút đường bộ`;
        routeDrawn = true;
      } catch (error) {
        status.textContent =
          error instanceof Error
            ? error.message
            : IS_ENGLISH
              ? 'Unable to calculate the route.'
              : 'Không thể tính tuyến đường.';
      } finally {
        routeLoading = false;
      }
    };

    button.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
      if (panel.hidden) return;

      try {
        if (!window.L) {
          throw new Error(
            IS_ENGLISH
              ? 'The mini-map could not be loaded.'
              : 'Không tải được thư viện bản đồ.',
          );
        }
        if (currentPosition) {
          displayMap(currentPosition);
          void drawRoute(currentPosition);
          return;
        }
        if (geolocationPending) return;
        if (!navigator.geolocation) {
          status.textContent = IS_ENGLISH
            ? 'This browser does not support location access.'
            : 'Trình duyệt không hỗ trợ xác định vị trí.';
          return;
        }

        geolocationPending = true;
        status.textContent = IS_ENGLISH
          ? 'Getting your location...'
          : 'Đang xác định vị trí của bạn...';
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            geolocationPending = false;
            currentPosition = {
              lat: coords.latitude,
              lng: coords.longitude,
            };
            try {
              displayMap(currentPosition);
              void drawRoute(currentPosition);
            } catch (error) {
              status.textContent =
                error instanceof Error
                  ? error.message
                  : IS_ENGLISH
                    ? 'Unable to show the mini-map.'
                    : 'Không thể hiển thị bản đồ nhỏ.';
            }
          },
          (error) => {
            geolocationPending = false;
            status.textContent =
              error.code === 1
                ? IS_ENGLISH
                  ? 'Allow location access to show directions.'
                  : 'Hãy cấp quyền vị trí để xem chỉ đường.'
                : IS_ENGLISH
                  ? 'Unable to get your current location.'
                  : 'Không lấy được vị trí hiện tại.';
          },
          { enableHighAccuracy: true, maximumAge: 60000, timeout: 12000 },
        );
      } catch (error) {
        status.textContent =
          error instanceof Error
            ? error.message
            : IS_ENGLISH
              ? 'Unable to show the mini-map.'
              : 'Không thể hiển thị bản đồ nhỏ.';
      }
    });
  }

  function renderRelatedRecord(kind, item, usedImageKeys) {
    const card = document.createElement('article');
    card.className = 'related-record-card';

    const cardHeader = document.createElement('div');
    cardHeader.className = 'related-record-card-header';
    const heading = document.createElement('h3');
    heading.textContent = text(item.name) || scalarText(item.code);
    cardHeader.append(heading);
    card.append(cardHeader);
    if (text(item.areaName)) {
      const area = document.createElement('p');
      area.className = 'related-record-meta';
      area.textContent = `${IS_ENGLISH ? 'CSDL area' : 'Khu vực trong CSDL'}: ${item.areaName}`;
      card.append(area);
    }

    const details =
      kind === 'artifacts'
        ? [
            [IS_ENGLISH ? 'Record code' : 'Mã hồ sơ', item.code],
            [IS_ENGLISH ? 'Latitude' : 'Vĩ độ', item.latitude],
            [IS_ENGLISH ? 'Longitude' : 'Kinh độ', item.longitude],
            [IS_ENGLISH ? 'Type' : 'Loại hiện vật', item.category],
            [IS_ENGLISH ? 'Period' : 'Niên đại', item.period],
            [IS_ENGLISH ? 'Material' : 'Chất liệu', item.material],
            [IS_ENGLISH ? 'Size' : 'Kích thước', item.size],
            [IS_ENGLISH ? 'Condition' : 'Tình trạng', item.condition],
            [IS_ENGLISH ? 'Location' : 'Vị trí', item.location],
            [
              IS_ENGLISH ? 'Historical value' : 'Giá trị lịch sử',
              item.historicalValue,
            ],
            [
              IS_ENGLISH ? 'Cultural value' : 'Giá trị văn hóa',
              item.culturalValue,
            ],
            [
              IS_ENGLISH ? 'Artistic value' : 'Giá trị nghệ thuật',
              item.artisticValue,
            ],
            [
              IS_ENGLISH ? 'Related people' : 'Nhân vật liên quan',
              item.relatedFigures,
            ],
            [
              IS_ENGLISH ? 'Related events' : 'Sự kiện liên quan',
              item.relatedEvents,
            ],
            [IS_ENGLISH ? 'Conservation' : 'Bảo quản', item.conservation],
            [
              IS_ENGLISH ? 'Photography' : 'Quy định chụp ảnh',
              item.photoPermission,
            ],
            [
              IS_ENGLISH ? 'Display permission' : 'Quy định trưng bày',
              item.displayPermission,
            ],
            [
              IS_ENGLISH ? 'Database source' : 'Nguồn ghi trong CSDL',
              item.dataSource,
            ],
            [
              IS_ENGLISH ? 'Recorded confidence' : 'Độ tin cậy ghi trong CSDL',
              item.confidence,
            ],
          ]
        : kind === 'figures'
          ? [
              [IS_ENGLISH ? 'Record code' : 'Mã hồ sơ', item.code],
              [IS_ENGLISH ? 'Birth name' : 'Tên khai sinh', item.birthName],
              [IS_ENGLISH ? 'Other names' : 'Tên khác', item.alternateNames],
              [IS_ENGLISH ? 'Role' : 'Loại nhân vật', item.role],
              [IS_ENGLISH ? 'Title' : 'Danh hiệu', item.title],
              [
                IS_ENGLISH ? 'Historical period' : 'Thời kỳ lịch sử',
                item.period,
              ],
              [IS_ENGLISH ? 'Born' : 'Ngày sinh', item.birthDate],
              [IS_ENGLISH ? 'Died' : 'Ngày mất', item.deathDate],
              [IS_ENGLISH ? 'Hometown' : 'Quê quán', item.hometown],
              [IS_ENGLISH ? 'Birthplace' : 'Nơi sinh', item.birthplace],
              [IS_ENGLISH ? 'Burial place' : 'Nơi an táng', item.burialPlace],
              [
                IS_ENGLISH ? 'Achievements' : 'Công trạng nổi bật',
                item.achievements,
              ],
              [
                IS_ENGLISH ? 'Contribution to Nghệ An' : 'Đóng góp cho xứ Nghệ',
                item.regionalContribution,
              ],
              [
                IS_ENGLISH ? 'Thought and philosophy' : 'Tư tưởng, triết lý',
                item.thought,
              ],
              [IS_ENGLISH ? 'Works' : 'Tác phẩm', item.works],
              [IS_ENGLISH ? 'Family' : 'Gia đình, dòng họ', item.family],
              [
                IS_ENGLISH ? 'Memorial sites' : 'Di tích thờ tưởng niệm',
                item.memorialSites,
              ],
              [
                IS_ENGLISH ? 'Database source' : 'Nguồn ghi trong CSDL',
                item.dataSource,
              ],
              [
                IS_ENGLISH
                  ? 'Recorded confidence'
                  : 'Độ tin cậy ghi trong CSDL',
                item.confidence,
              ],
            ]
          : [
              [IS_ENGLISH ? 'Record code' : 'Mã hồ sơ', item.code],
              [IS_ENGLISH ? 'Type' : 'Loại tiện ích', item.category],
              [IS_ENGLISH ? 'Location' : 'Vị trí', item.location],
              [IS_ENGLISH ? 'Latitude' : 'Vĩ độ', item.latitude],
              [IS_ENGLISH ? 'Longitude' : 'Kinh độ', item.longitude],
              [IS_ENGLISH ? 'Status' : 'Tình trạng hoạt động', item.status],
              [IS_ENGLISH ? 'Hours' : 'Giờ phục vụ', item.hours],
              [IS_ENGLISH ? 'Admission' : 'Miễn phí', item.free],
              [IS_ENGLISH ? 'Price' : 'Mức giá', item.price],
              [IS_ENGLISH ? 'Capacity' : 'Sức chứa', item.capacity],
              [
                IS_ENGLISH ? 'Accessibility' : 'Hỗ trợ tiếp cận',
                item.accessibility,
              ],
              [IS_ENGLISH ? 'Operator' : 'Đơn vị vận hành', item.operator],
              [IS_ENGLISH ? 'Contact' : 'Điện thoại', item.phone],
              [IS_ENGLISH ? 'Equipment' : 'Trang thiết bị', item.equipment],
              [
                IS_ENGLISH ? 'Quality standard' : 'Tiêu chuẩn chất lượng',
                item.qualityStandard,
              ],
              [
                IS_ENGLISH ? 'Technical details' : 'Đặc điểm kỹ thuật',
                item.technicalDetails,
              ],
              [
                IS_ENGLISH ? 'Payment methods' : 'Thanh toán',
                item.paymentMethods,
              ],
              [IS_ENGLISH ? 'Signage' : 'Biển chỉ dẫn', item.signage],
              [
                IS_ENGLISH ? 'Special notes' : 'Ghi chú đặc biệt',
                item.specialNotes,
              ],
              [
                IS_ENGLISH ? 'Database source' : 'Nguồn ghi trong CSDL',
                item.dataSource,
              ],
              [
                IS_ENGLISH
                  ? 'Recorded confidence'
                  : 'Độ tin cậy ghi trong CSDL',
                item.confidence,
              ],
            ];

    details.forEach(([label, value]) => {
      const valueText = scalarText(value);
      if (!valueText) return;
      const line = document.createElement('p');
      const labelElement = document.createElement('strong');
      labelElement.textContent = `${label}: `;
      line.append(labelElement, document.createTextNode(valueText));
      card.append(line);
    });
    appendRecordDirections(card, cardHeader, item);

    if (text(item.description)) {
      const description = document.createElement('p');
      description.textContent = item.description;
      card.append(description);
    }
    if (text(item.biography)) {
      const biography = document.createElement('p');
      biography.textContent = item.biography;
      card.append(biography);
    }
    if (text(item.notes)) {
      const notes = document.createElement('p');
      notes.textContent = item.notes;
      card.append(notes);
    }

    const images = collectRelatedRecordImages(item, usedImageKeys);
    if (images.length) {
      const gallery = document.createElement('div');
      gallery.className = 'related-record-gallery';
      images.forEach(({ url, caption, attribution }) => {
        const figure = document.createElement('figure');
        figure.className = 'related-record-media';
        appendInlineEditButton(
          figure,
          [caption, url, heading.textContent],
          `Cập nhật media của ${heading.textContent}`,
        );
        const image = document.createElement('img');
        image.className = 'related-record-image';
        image.src = url;
        image.alt = caption || heading.textContent;
        image.loading = 'lazy';
        figure.append(image);

        if (caption) {
          const captionElement = document.createElement('figcaption');
          captionElement.className = 'related-record-caption';
          captionElement.textContent = caption;
          figure.append(captionElement);
        }
        appendRecordImageAttribution(figure, attribution);
        gallery.append(figure);
      });
      card.append(gallery);
    }
    if (
      canManageRelatedRecords() &&
      ['amenities', 'artifacts', 'figures'].includes(kind) &&
      scalarText(item.code)
    ) {
      const manageActions = document.createElement('div');
      manageActions.className = 'related-record-crud-actions';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'related-crud-inline-btn is-edit';
      editBtn.textContent = '✎ Sửa';
      editBtn.addEventListener('click', () => {
        openRelatedCrudDialog(kind, 'edit', item);
      });
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'related-crud-inline-btn is-delete';
      deleteBtn.textContent = '🗑 Xóa';
      deleteBtn.addEventListener('click', () => {
        void deleteRelatedRecordItem(kind, item, deleteBtn);
      });
      manageActions.append(editBtn, deleteBtn);
      cardHeader.append(manageActions);
    } else {
      appendInlineEditButton(
        cardHeader,
        [heading.textContent, text(item.code), text(item.name)],
        `Chỉnh sửa ${heading.textContent}`,
      );
    }
    return card;
  }

  function relatedCrudApiBase() {
    const targetPlaceId = relatedRecordPlaceId || placeId;
    const prefix = IS_AREA_MANAGER ? '/api/area-manager' : '/api/admin';
    return `${prefix}/places/${encodeURIComponent(targetPlaceId)}`;
  }

  function relatedCrudHeaders(includeJson = false) {
    const headers = {
      [IS_AREA_MANAGER ? 'X-Area-Manager-Request' : 'X-Admin-Request']: '1',
    };
    if (includeJson) headers['Content-Type'] = 'application/json';
    return headers;
  }

  function getRelatedCrudFieldDefs(kind) {
    if (kind === 'amenities') {
      return [
        { name: 'name', label: 'Tên tiện ích *', required: true, full: true },
        { name: 'nameEn', label: 'Tên tiếng Anh', full: true },
        {
          name: 'category',
          label: 'Loại hình tiện ích',
          placeholder:
            'Nhà vệ sinh công cộng, Cây ATM, Bãi đậu xe ô tô, Wi-Fi...',
        },
        {
          name: 'status',
          label: 'Tình trạng hoạt động',
          placeholder: 'Đang hoạt động tốt',
        },
        { name: 'location', label: 'Vị trí cụ thể', full: true },
        { name: 'latitude', label: 'Vĩ độ (GPS)', type: 'number', step: 'any' },
        {
          name: 'longitude',
          label: 'Kinh độ (GPS)',
          type: 'number',
          step: 'any',
        },
        {
          name: 'hours',
          label: 'Giờ phục vụ',
          placeholder: '07:00 - 17:30 hằng ngày',
        },
        { name: 'free', label: 'Miễn phí / Thu phí', placeholder: 'Miễn phí' },
        { name: 'price', label: 'Mức giá dịch vụ' },
        { name: 'capacity', label: 'Sức chứa / Công suất' },
        { name: 'operator', label: 'Đơn vị vận hành' },
        { name: 'phone', label: 'Số điện thoại hỗ trợ' },
        { name: 'paymentMethods', label: 'Phương thức thanh toán' },
        { name: 'accessibility', label: 'Hỗ trợ người khuyết tật' },
        {
          name: 'equipment',
          label: 'Trang thiết bị',
          type: 'textarea',
          full: true,
        },
        { name: 'signage', label: 'Biển chỉ dẫn', full: true },
        {
          name: 'imageUrl',
          label: 'Đường dẫn ảnh (URL)',
          placeholder: '/api/media/drive/... hoặc https://...',
          full: true,
        },
        { name: 'notes', label: 'Ghi chú', type: 'textarea', full: true },
      ];
    }
    if (kind === 'figures') {
      return [
        {
          name: 'name',
          valueKey: 'canonicalName',
          label: 'Tên danh nhân *',
          required: true,
          full: true,
        },
        {
          name: 'nameEn',
          valueKey: 'canonicalNameEn',
          label: 'Tên tiếng Anh',
          full: true,
        },
        { name: 'birthName', label: 'Tên khai sinh' },
        { name: 'alternateNames', label: 'Tên khác', full: true },
        { name: 'role', label: 'Loại nhân vật' },
        { name: 'title', label: 'Danh hiệu' },
        { name: 'period', label: 'Thời kỳ lịch sử' },
        {
          name: 'birthDate',
          valueKey: 'birthDateIso',
          label: 'Ngày sinh',
          type: 'date',
        },
        {
          name: 'deathDate',
          valueKey: 'deathDateIso',
          label: 'Ngày mất',
          type: 'date',
        },
        { name: 'hometown', label: 'Quê quán' },
        { name: 'birthplace', label: 'Nơi sinh' },
        { name: 'burialPlace', label: 'Nơi an táng', full: true },
        {
          name: 'biography',
          label: 'Tóm tắt tiểu sử',
          type: 'textarea',
          full: true,
        },
        {
          name: 'achievements',
          label: 'Công trạng nổi bật',
          type: 'textarea',
          full: true,
        },
        {
          name: 'regionalContribution',
          label: 'Đóng góp cho xứ Nghệ',
          type: 'textarea',
          full: true,
        },
        {
          name: 'thought',
          label: 'Tư tưởng, triết lý',
          type: 'textarea',
          full: true,
        },
        { name: 'works', label: 'Tác phẩm', type: 'textarea', full: true },
        {
          name: 'family',
          label: 'Gia đình, dòng họ',
          type: 'textarea',
          full: true,
        },
        {
          name: 'memorialSites',
          label: 'Di tích thờ tưởng niệm',
          type: 'textarea',
          full: true,
        },
        { name: 'dataSource', label: 'Nguồn tham chiếu', full: true },
        { name: 'confidence', label: 'Độ tin cậy' },
        {
          name: 'imageUrl',
          label: 'Ảnh đại diện',
          placeholder: '/api/media/drive/... hoặc https://...',
          full: true,
        },
      ];
    }
    return [
      { name: 'name', label: 'Tên hiện vật *', required: true, full: true },
      { name: 'nameEn', label: 'Tên tiếng Anh', full: true },
      {
        name: 'category',
        label: 'Loại hiện vật',
        placeholder: 'Hiện vật lịch sử, Đồ thờ cổ, Tư liệu...',
      },
      { name: 'period', label: 'Niên đại', placeholder: 'Thế kỷ XIX' },
      {
        name: 'material',
        label: 'Chất liệu',
        placeholder: 'Gỗ mít, đồng, đá xanh...',
      },
      { name: 'size', label: 'Kích thước' },
      {
        name: 'condition',
        label: 'Tình trạng bảo quản',
        placeholder: 'Bảo quản tốt',
      },
      { name: 'location', label: 'Vị trí đặt để' },
      { name: 'latitude', label: 'Vĩ độ (GPS)', type: 'number', step: 'any' },
      {
        name: 'longitude',
        label: 'Kinh độ (GPS)',
        type: 'number',
        step: 'any',
      },
      { name: 'relatedFigures', label: 'Nhân vật liên quan', full: true },
      { name: 'relatedEvents', label: 'Sự kiện liên quan', full: true },
      {
        name: 'historicalValue',
        label: 'Giá trị lịch sử',
        type: 'textarea',
        full: true,
      },
      {
        name: 'culturalValue',
        label: 'Giá trị văn hóa',
        type: 'textarea',
        full: true,
      },
      {
        name: 'artisticValue',
        label: 'Giá trị nghệ thuật',
        type: 'textarea',
        full: true,
      },
      {
        name: 'imageUrl',
        label: 'Đường dẫn ảnh (URL)',
        placeholder: '/api/media/drive/... hoặc https://...',
        full: true,
      },
      {
        name: 'description',
        label: 'Mô tả / Câu chuyện lịch sử',
        type: 'textarea',
        full: true,
      },
    ];
  }

  function driveLocationSlug() {
    const title = document.getElementById('detailTitle')?.textContent || '';
    return driveLocationSlugForSegment(title);
  }

  function createDriveImagePicker(input, folder, subjectName = '') {
    const picker = document.createElement('div');
    picker.className = 'related-crud-drive-picker';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'related-crud-drive-picker-trigger';
    trigger.textContent = 'Chọn ảnh đã có trên Drive';
    trigger.setAttribute('aria-expanded', 'false');

    const panel = document.createElement('div');
    panel.className = 'related-crud-drive-picker-panel';
    panel.hidden = true;
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'related-crud-drive-picker-search';
    search.placeholder = subjectName
      ? `Tìm ảnh cho ${subjectName}...`
      : 'Tìm ảnh theo tên...';
    search.setAttribute('aria-label', 'Tìm ảnh theo tên trên Google Drive');
    const status = document.createElement('p');
    status.className = 'related-crud-drive-picker-status';
    status.setAttribute('role', 'status');
    const options = document.createElement('div');
    options.className = 'related-crud-drive-picker-options';
    panel.append(search, status, options);
    picker.append(trigger, panel);

    let rows = [];
    let loaded = false;
    const locationSlug = driveLocationSlug();
    const renderOptions = () => {
      options.replaceChildren();
      const term = search.value.trim().toLocaleLowerCase('vi-VN');
      const visibleRows = rows.filter((row) =>
        `${row.name || ''} ${row.folderPath || ''}`
          .toLocaleLowerCase('vi-VN')
          .includes(term),
      );
      if (!visibleRows.length) {
        status.textContent = rows.length
          ? 'Không tìm thấy ảnh phù hợp với từ khóa.'
          : 'Không có ảnh trong thư mục Drive của khu vực và nội dung này.';
        return;
      }
      status.textContent = `${visibleRows.length} ảnh trong thư mục Drive của khu vực này.`;
      visibleRows.forEach((row) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'related-crud-drive-picker-option';
        const image = document.createElement('img');
        image.src = row.previewUrl || row.url;
        image.alt = '';
        image.loading = 'lazy';
        const details = document.createElement('span');
        const name = document.createElement('strong');
        name.textContent = row.name || 'Ảnh không có tên';
        const path = document.createElement('small');
        path.textContent = row.folderPath || '';
        details.append(name, path);
        option.append(image, details);
        option.addEventListener('click', () => {
          input.value = row.url;
          input.dataset.previewFor = row.url;
          input.dataset.previewUrl = row.previewUrl || '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          panel.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
        });
        options.append(option);
      });
    };

    search.addEventListener('input', renderOptions);
    trigger.addEventListener('click', async () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      trigger.setAttribute('aria-expanded', String(opening));
      if (!opening || loaded) return;
      const targetPlaceId = relatedRecordPlaceId || activePlaceEditorId || placeId;
      if (!/^\d+$/u.test(String(targetPlaceId || ''))) {
        status.textContent = 'Không xác định được mã địa điểm để lọc ảnh Drive.';
        loaded = true;
        return;
      }
      status.classList.remove('is-error');
      status.textContent = 'Đang tải ảnh trong thư mục Drive của khu vực...';
      try {
        const params = new URLSearchParams({ folder });
        const catalogUrl = IS_AREA_MANAGER
          ? `/api/area-manager/places/${encodeURIComponent(targetPlaceId)}/drive-catalog?${params}`
          : `/api/media/places/${encodeURIComponent(targetPlaceId)}/drive-catalog?${params}`;
        const response = await fetch(catalogUrl, {
          credentials: 'same-origin',
          headers: relatedCrudHeaders(false),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            Array.isArray(result.message)
              ? result.message.join(', ')
              : result.message ||
                  `Không thể tải ảnh Drive (HTTP ${response.status}).`,
          );
        }
        const result = await response.json();
        rows = Array.isArray(result.rows) ? result.rows : [];
        loaded = true;
        renderOptions();
      } catch (error) {
        status.textContent =
          error instanceof Error ? error.message : 'Không thể tải ảnh Drive.';
        status.classList.add('is-error');
      }
    });

    return picker;
  }

  function driveLocationSlugForSegment(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/[đ]/giu, 'd')
      .toLocaleLowerCase('en-US')
      .replace(/[^a-z0-9-]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .slice(0, 100);
  }

  function setRelatedCrudStatus(message, isError = false) {
    if (!relatedCrudStatus) return;
    if (!message) {
      relatedCrudStatus.textContent = '';
      relatedCrudStatus.hidden = true;
      relatedCrudStatus.classList.remove('is-error');
      return;
    }
    relatedCrudStatus.textContent = message;
    relatedCrudStatus.hidden = false;
    relatedCrudStatus.classList.toggle('is-error', isError);
  }

  function openRelatedCrudDialog(kind, mode, item = null) {
    if (!relatedCrudDialog || !relatedCrudFields) return;
    activeCrudState = {
      kind,
      mode,
      code: item ? scalarText(item.code) : '',
    };
    const isAmenity = kind === 'amenities';
    const isFigure = kind === 'figures';
    const label = isAmenity ? 'tiện ích' : isFigure ? 'danh nhân' : 'hiện vật';
    if (relatedCrudKicker) {
      relatedCrudKicker.textContent = IS_AREA_MANAGER
        ? 'CỔNG QUẢN LÝ KHU VỰC'
        : 'CỔNG QUẢN TRỊ HỆ THỐNG';
    }
    if (relatedCrudTitle) {
      relatedCrudTitle.textContent =
        mode === 'create'
          ? `Thêm ${label} mới`
          : `Chỉnh sửa ${label} (${activeCrudState.code})`;
    }
    if (relatedCrudSubmit) {
      relatedCrudSubmit.textContent =
        mode === 'create' ? `Thêm ${label}` : 'Lưu thay đổi';
      relatedCrudSubmit.disabled = false;
    }
    setRelatedCrudStatus('');
    relatedCrudFields.replaceChildren();
    const defs = getRelatedCrudFieldDefs(kind);
    defs.forEach((def) => {
      if (def.name === 'imageUrl') {
        const wrap = document.createElement('div');
        wrap.className = 'related-crud-field related-crud-image-field is-full';

        const labelSpan = document.createElement('span');
        const imageSourceHelp =
          'Chưa có ảnh — chọn từ Drive hoặc dán URL bên dưới';
        labelSpan.textContent = `${def.label} (chọn từ Drive hoặc nhập URL)`;
        const previewBox = document.createElement('div');
        previewBox.className = 'related-crud-image-preview';
        const previewImg = document.createElement('img');
        previewImg.alt = 'Ảnh xem trước';
        const previewEmpty = document.createElement('span');
        previewEmpty.className = 'related-crud-image-empty';
        previewEmpty.textContent = imageSourceHelp;
        previewBox.append(previewImg, previewEmpty);

        const actionsRow = document.createElement('div');
        actionsRow.className = 'related-crud-image-actions';

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'related-crud-image-clear-btn';
        clearBtn.textContent = '✕ Xóa ảnh';

        actionsRow.append(clearBtn);

        const urlInput = document.createElement('input');
        urlInput.type = 'text';
        urlInput.name = 'imageUrl';
        urlInput.placeholder =
          def.placeholder || '/api/media/drive/... hoặc https://...';
        const initialUrl =
          item && item.imageUrl !== undefined && item.imageUrl !== null
            ? String(item.imageUrl)
            : '';
        urlInput.value = initialUrl;

        const syncPreview = (src) => {
          const clean = String(src || '').trim();
          if (clean) {
            previewImg.src = clean;
            previewImg.hidden = false;
            previewEmpty.hidden = true;
            clearBtn.hidden = false;
          } else {
            previewImg.removeAttribute('src');
            previewImg.hidden = true;
            previewEmpty.hidden = false;
            clearBtn.hidden = true;
          }
        };
        previewImg.addEventListener('error', () => {
          previewImg.hidden = true;
          previewEmpty.hidden = false;
          previewEmpty.textContent =
            'Không tải được ảnh xem trước từ đường dẫn này';
        });
        const previewUrlFor = (value) => {
          const clean = String(value || '').trim();
          return IS_AREA_MANAGER
            ? clean.replace(
                /^\/api\/media\/drive\//u,
                '/api/public/media/drive/',
              )
            : clean;
        };
        syncPreview(previewUrlFor(initialUrl));

        urlInput.addEventListener('input', () => {
          previewEmpty.textContent = imageSourceHelp;
          const selectedPreview =
            urlInput.dataset.previewFor === urlInput.value
              ? urlInput.dataset.previewUrl
              : '';
          syncPreview(selectedPreview || previewUrlFor(urlInput.value));
        });

        clearBtn.addEventListener('click', () => {
          urlInput.value = '';
          delete urlInput.dataset.previewFor;
          delete urlInput.dataset.previewUrl;
          previewEmpty.textContent = imageSourceHelp;
          syncPreview('');
        });

        const driveFolders = {
          amenities: 'amenities',
          artifacts: 'artifacts',
          figures: 'figures',
        };
        const drivePicker = createDriveImagePicker(
          urlInput,
          driveFolders[kind],
          item?.name || '',
        );
        wrap.append(labelSpan, previewBox, actionsRow);
        if (drivePicker) wrap.append(drivePicker);
        wrap.append(urlInput);
        relatedCrudFields.append(wrap);
        return;
      }

      const wrap = document.createElement('label');
      wrap.className = `related-crud-field${def.full ? ' is-full' : ''}`;
      const labelSpan = document.createElement('span');
      labelSpan.textContent = def.label;
      const input =
        def.type === 'textarea'
          ? document.createElement('textarea')
          : document.createElement('input');
      input.name = def.name;
      if (def.type && def.type !== 'textarea') input.type = def.type;
      if (def.step) input.step = def.step;
      if (def.required) input.required = true;
      if (def.placeholder) input.placeholder = def.placeholder;
      if (def.type === 'textarea') input.rows = 2;
      const valueKey = def.valueKey || def.name;
      const initialVal =
        item && item[valueKey] !== undefined && item[valueKey] !== null
          ? String(item[valueKey])
          : '';
      input.value = initialVal;
      wrap.append(labelSpan, input);
      relatedCrudFields.append(wrap);
    });
    if (!relatedCrudDialog.open) relatedCrudDialog.showModal();
  }

  async function deleteRelatedRecordItem(kind, item, button) {
    const code = scalarText(item.code);
    if (!code) return;
    const label =
      kind === 'amenities'
        ? 'tiện ích'
        : kind === 'figures'
          ? 'danh nhân'
          : 'hiện vật';
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa ${label} “${item.name || code}” không?`,
    );
    if (!confirmed) return;
    button.disabled = true;
    button.textContent = 'Đang xóa…';
    try {
      const segment =
        kind === 'amenities'
          ? 'amenities'
          : kind === 'figures'
            ? 'figures'
            : 'artifacts';
      const response = await fetch(
        `${relatedCrudApiBase()}/${segment}/${encodeURIComponent(code)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: relatedCrudHeaders(false),
        },
      );
      if (!response.ok) {
        let err = `HTTP ${response.status}`;
        try {
          const payload = await response.json();
          err = Array.isArray(payload.message)
            ? payload.message.join(', ')
            : payload.message || err;
        } catch {
          // ignore
        }
        throw new Error(err);
      }
      relatedRecordsRequest = null;
      await showRelatedRecords(kind);
    } catch (error) {
      window.alert(
        `Không thể xóa ${label}: ${error instanceof Error ? error.message : 'Lỗi kết nối.'}`,
      );
      button.disabled = false;
      button.textContent = '🗑 Xóa';
    }
  }

  relatedRecordsAddButton?.addEventListener('click', () => {
    if (
      activeRelatedKind === 'amenities' ||
      activeRelatedKind === 'artifacts' ||
      activeRelatedKind === 'figures'
    ) {
      openRelatedCrudDialog(activeRelatedKind, 'create', null);
    }
  });

  relatedCrudClose?.addEventListener('click', () => relatedCrudDialog?.close());
  relatedCrudCancel?.addEventListener('click', () =>
    relatedCrudDialog?.close(),
  );

  relatedCrudForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!activeCrudState) return;
    const { kind, mode, code } = activeCrudState;
    const formData = new FormData(relatedCrudForm);
    const payload = {};
    for (const [key, value] of formData.entries()) {
      payload[key] = typeof value === 'string' ? value.trim() : value;
    }
    if (!payload.name) {
      setRelatedCrudStatus('Vui lòng nhập tên bắt buộc.', true);
      return;
    }
    if (relatedCrudSubmit) {
      relatedCrudSubmit.disabled = true;
      relatedCrudSubmit.textContent = 'Đang lưu…';
    }
    setRelatedCrudStatus('Đang lưu dữ liệu vào CSDL…');
    try {
      const segment =
        kind === 'amenities'
          ? 'amenities'
          : kind === 'figures'
            ? 'figures'
            : 'artifacts';
      const url =
        mode === 'create'
          ? `${relatedCrudApiBase()}/${segment}`
          : `${relatedCrudApiBase()}/${segment}/${encodeURIComponent(code)}`;
      const response = await fetch(url, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        credentials: 'same-origin',
        headers: relatedCrudHeaders(true),
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        let err = `HTTP ${response.status}`;
        try {
          const data = await response.json();
          err = Array.isArray(data.message)
            ? data.message.join(', ')
            : data.message || err;
        } catch {
          // ignore
        }
        throw new Error(err);
      }
      relatedRecordsRequest = null;
      relatedCrudDialog?.close();
      await showRelatedRecords(kind);
    } catch (error) {
      setRelatedCrudStatus(
        error instanceof Error ? error.message : 'Không thể lưu dữ liệu.',
        true,
      );
      if (relatedCrudSubmit) {
        relatedCrudSubmit.disabled = false;
        relatedCrudSubmit.textContent =
          mode === 'create' ? 'Thêm mới' : 'Lưu thay đổi';
      }
    }
  });

  async function showRelatedRecords(kind) {
    activeRelatedKind = kind;
    const buttons = {
      artifacts: artifactsButton,
      amenities: amenitiesButton,
      figures: figuresButton,
    };
    Object.entries(buttons).forEach(([buttonKind, button]) => {
      button.setAttribute('aria-expanded', String(buttonKind === kind));
    });
    if (relatedRecordsAddButton) {
      const canAddThisKind =
        canManageRelatedRecords() &&
        (kind === 'amenities' || kind === 'artifacts' || kind === 'figures');
      relatedRecordsAddButton.hidden = !canAddThisKind;
      if (canAddThisKind) {
        relatedRecordsAddButton.textContent =
          kind === 'amenities'
            ? '＋ Thêm tiện ích'
            : kind === 'figures'
              ? '＋ Thêm danh nhân'
              : '＋ Thêm hiện vật';
      }
    }
    relatedRecords.hidden = false;
    relatedRecordsTitle.textContent = IS_ENGLISH
      ? kind === 'artifacts'
        ? 'Artifacts'
        : kind === 'figures'
          ? 'Notable people'
          : 'Amenities'
      : kind === 'artifacts'
        ? 'Hiện vật'
        : kind === 'figures'
          ? 'Danh nhân'
          : 'Tiện ích';
    relatedRecordsStatus.textContent = IS_ENGLISH
      ? 'Loading...'
      : 'Đang tải dữ liệu...';
    relatedRecordsList.replaceChildren();

    if (!relatedRecordPlaceId) {
      relatedRecordsStatus.textContent = IS_ENGLISH
        ? 'No linked destination is available for this item.'
        : 'Mục này chưa có liên kết địa điểm để tải nội dung liên quan.';
      relatedRecords.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    try {
      const records = await loadRelatedRecords();
      const uniqueItems = new Map();
      records[kind].forEach((item) => {
        const key = scalarText(item.code) || normalize(item.name);
        if (key && !uniqueItems.has(key)) uniqueItems.set(key, item);
      });
      const items = [...uniqueItems.values()];
      if (!items.length) {
        relatedRecordsStatus.textContent = IS_ENGLISH
          ? 'No data is available to display.'
          : 'Chưa có dữ liệu để hiển thị.';
      } else {
        relatedRecordsStatus.textContent = '';
        const usedImageKeys = new Set();
        items.forEach((item) => {
          relatedRecordsList.append(
            renderRelatedRecord(kind, item, usedImageKeys),
          );
        });
      }
      relatedRecords.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      relatedRecordsStatus.textContent = IS_ENGLISH
        ? 'Unable to load this list. Please try again.'
        : 'Không thể tải danh sách này. Vui lòng thử lại.';
      console.error(error);
    }
  }

  function normalize(value) {
    return text(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLocaleLowerCase('vi');
  }

  function groupContentSections(sections) {
    const groups = new Map();
    sections.forEach((section) => {
      const titleKey = normalize(section.title);
      if (!groups.has(titleKey)) {
        groups.set(titleKey, { title: section.title, sections: [] });
      }
      groups.get(titleKey).sections.push(section);
    });
    return [...groups.values()];
  }

  function isIntroductionTitle(value) {
    return ['gioi thieu', 'introduction'].includes(normalize(value));
  }

  function showJourneyStatus(message, isError = false) {
    detailJourneyStatus.textContent = message;
    detailJourneyStatus.classList.toggle('is-error', isError);
    detailJourneyStatus.hidden = false;
  }

  function getActivePlaceLaterKey() {
    const placeId = String(activeJourneyPlace?.id ?? '').trim();
    if (!placeId) return null;
    return JSON.stringify([activeJourneyPlace.source || 'database', placeId]);
  }

  function readSavedForLater() {
    const store = window.AccountItineraryStore;
    let parsed;
    if (store && typeof store.readLaterPlaces === 'function') {
      parsed = store.readLaterPlaces();
    } else {
      const saved = window.localStorage.getItem(SAVED_FOR_LATER_KEY);
      if (!saved) return [];
      parsed = JSON.parse(saved);
    }
    if (
      !Array.isArray(parsed) ||
      parsed.some((key) => {
        if (typeof key !== 'string') return true;
        try {
          const identity = JSON.parse(key);
          return (
            !Array.isArray(identity) ||
            identity.length !== 2 ||
            identity.some((value) => typeof value !== 'string' || !value)
          );
        } catch {
          return true;
        }
      })
    ) {
      throw new Error('Dữ liệu danh sách Đi sau không đúng định dạng.');
    }
    return [...new Set(parsed)];
  }

  function updateJourneyActionState(isSaved) {
    detailAddJourneyLabel.textContent = IS_ENGLISH
      ? isSaved
        ? 'Remove from journey'
        : 'Add to journey'
      : isSaved
        ? 'Bỏ khỏi danh sách hành trình'
        : 'Thêm vào hành trình';
    detailAddJourneyButton.setAttribute('aria-pressed', String(isSaved));
  }

  function configureJourneyAction(place) {
    activeJourneyPlace = place;
    detailAddJourneyButton.hidden = false;
    detailAddJourneyButton.disabled = false;
    detailJourneyStatus.hidden = true;
    const key = getActivePlaceLaterKey();
    if (!key) {
      detailAddJourneyButton.disabled = true;
      detailAddJourneyButton.title = IS_ENGLISH
        ? 'This place has no valid ID.'
        : 'Địa điểm không có mã hợp lệ.';
      return;
    }
    detailAddJourneyButton.title = '';
    const refreshLaterState = () => {
      try {
        updateJourneyActionState(readSavedForLater().includes(key));
      } catch (error) {
        console.error('Không thể đọc danh sách Đi sau:', error);
        showJourneyStatus(
          IS_ENGLISH
            ? 'Could not load your journey list. Please reload the page.'
            : 'Không thể đọc danh sách hành trình. Vui lòng tải lại trang.',
          true,
        );
      }
    };
    const store = window.AccountItineraryStore;
    if (store && typeof store.resolveAccountScope === 'function') {
      void store.resolveAccountScope().then(refreshLaterState);
    } else {
      refreshLaterState();
    }
  }

  function toggleActivePlaceForLater() {
    if (!activeJourneyPlace || detailAddJourneyButton.disabled) return;
    const key = getActivePlaceLaterKey();
    if (!key) return;
    try {
      const savedKeys = readSavedForLater();
      const isSaved = savedKeys.includes(key);
      const nextKeys = isSaved
        ? savedKeys.filter((savedKey) => savedKey !== key)
        : [...savedKeys, key];
      const store = window.AccountItineraryStore;
      if (store && typeof store.writeLaterPlaces === 'function') {
        store.writeLaterPlaces(nextKeys);
      } else {
        window.localStorage.setItem(
          SAVED_FOR_LATER_KEY,
          JSON.stringify(nextKeys),
        );
      }
      updateJourneyActionState(!isSaved);
      showJourneyStatus(
        isSaved
          ? IS_ENGLISH
            ? 'Removed from your itinerary.'
            : 'Đã xóa khỏi danh sách hành trình.'
          : IS_ENGLISH
            ? 'Added to your itinerary. Find it on the Plan your journey page.'
            : 'Đã thêm vào hành trình. Bạn có thể xem trong trang Bắt đầu hành trình.',
      );
    } catch (error) {
      console.error('Không thể cập nhật danh sách Đi sau:', error);
      showJourneyStatus(
        IS_ENGLISH
          ? 'Could not update your journey list. Please try again.'
          : 'Không thể cập nhật danh sách hành trình. Vui lòng thử lại.',
        true,
      );
    }
  }

  function set360LinkTarget(targetTitle, targetId = '', targetType = '') {
    const url = new URL('/vr360', window.location.origin);
    const id = scalarText(targetId);
    if (id && text(targetType)) {
      url.searchParams.set('targetId', id);
      url.searchParams.set('targetType', text(targetType));
    }
    if (text(targetTitle))
      url.searchParams.set('targetTitle', text(targetTitle));
    detail360Link.href = `${url.pathname}${url.search}`;
  }

  function displayTitle(item) {
    return text(
      item.title ||
        item.tenDiem ||
        item.name ||
        item.tenLeHoi ||
        item.tenSuKien ||
        item.tenGiai ||
        item.tenMonTheThao,
    );
  }

  function displayId(item) {
    return scalarText(
      item.id ??
        item.code ??
        item.slug ??
        item.maDiem ??
        item.maLeHoi ??
        item.maSuKien,
    );
  }

  function setGenericFacts(item) {
    const labels = {
      address: IS_ENGLISH ? 'Location' : 'Địa điểm',
      diaDiem: IS_ENGLISH ? 'Location' : 'Địa điểm',
      tenXaPhuong: IS_ENGLISH ? 'Locality' : 'Địa phương',
      start_time: IS_ENGLISH ? 'Start time' : 'Thời gian bắt đầu',
      end_time: IS_ENGLISH ? 'End time' : 'Thời gian kết thúc',
      tuNgay: IS_ENGLISH ? 'Start date' : 'Thời gian bắt đầu',
      denNgay: IS_ENGLISH ? 'End date' : 'Thời gian kết thúc',
      quyMo: IS_ENGLISH ? 'Scale' : 'Quy mô',
      duration: IS_ENGLISH ? 'Duration' : 'Thời lượng',
      category: IS_ENGLISH ? 'Category' : 'Danh mục',
      category_name: IS_ENGLISH ? 'Category' : 'Danh mục',
      donViQuanLy: IS_ENGLISH ? 'Managing organization' : 'Đơn vị quản lý',
      organizer: IS_ENGLISH ? 'Organizer' : 'Đơn vị tổ chức',
    };
    const facts = document.getElementById('detailFacts');
    facts.replaceChildren();
    Object.entries(item)
      .filter(
        ([key, value]) =>
          labels[key] &&
          (typeof value === 'string' || typeof value === 'number') &&
          scalarText(value),
      )
      .slice(0, 8)
      .forEach(([key, value]) => {
        const row = document.createElement('div');
        row.className = 'detail-fact';
        const heading = document.createElement('strong');
        heading.textContent = labels[key];
        const content = document.createElement('span');
        content.textContent = scalarText(value);
        row.append(heading, content);
        facts.append(row);
      });
    if (!facts.childElementCount) setMissing(facts);
  }

  function pauseAllDetailMedia(except) {
    document.querySelectorAll('audio, video').forEach((player) => {
      if (player !== except) player.pause();
    });
  }

  function detailMediaManageAllowed() {
    return (
      !document.getElementById('adminEditButton').hidden &&
      (!IS_AREA_MANAGER || activeAreaManagerCanManageMedia)
    );
  }

  function getEditableDetailMediaIds() {
    return new Set(
      (activePlaceEditorData?.groups || [])
        .flatMap((group) => group.records || [])
        .filter((record) => record.tableName === 'media')
        .map((record) => String(record.key?.id)),
    );
  }

  function appendDetailMediaActions(card, item, mediaType) {
    if (!/^[1-9]\d*$/u.test(String(item.id || ''))) return;
    const actions = document.createElement('div');
    actions.className = 'detail-media-management-controls';
    actions.dataset.mediaId = String(item.id);
    actions.hidden =
      !detailMediaManageAllowed() ||
      !getEditableDetailMediaIds().has(actions.dataset.mediaId);
    const status = document.createElement('p');
    status.className = 'detail-media-management-status';
    status.setAttribute('role', 'status');
    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.textContent = 'Sửa';
    editButton.addEventListener('click', () => {
      void openDetailMediaEditor(card, item, mediaType, status);
    });
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Xóa';
    deleteButton.addEventListener('click', () => {
      void deleteDetailMedia(item, mediaType, deleteButton, status);
    });
    actions.append(editButton, deleteButton, status);
    card.append(actions);
  }

  function renderDetailMedia(mediaItems) {
    const items = Array.isArray(mediaItems) ? mediaItems : [];
    audioItems = items
      .filter((item) => item.type === 'audio' && safeUrl(item.url))
      .map((item) => ({ ...item, url: safeUrl(item.url) }));
    const videoItems = items
      .filter((item) => item.type === 'video' && safeUrl(item.url))
      .map((item) => ({ ...item, url: safeUrl(item.url) }));

    const videosContainer = document.getElementById('detailVideos');
    videosContainer.replaceChildren();
    if (videoItems.length) {
      videoItems.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'detail-video';
        const title = document.createElement('strong');
        title.textContent = item.title || (IS_ENGLISH ? 'Video' : 'Video');
        const video = document.createElement('video');
        video.src = item.url;
        video.controls = true;
        video.playsInline = true;
        video.preload = 'metadata';
        if (item.thumbnail) {
          const poster = safeUrl(item.thumbnail);
          if (poster) video.poster = poster;
        }
        video.addEventListener('play', () => {
          pauseAllDetailMedia(video);
        });
        card.append(title, video);
        appendDetailMediaActions(card, item, 'video');
        videosContainer.append(card);
      });
    } else {
      setMissing(videosContainer);
    }

    const audiosContainer = document.getElementById('detailAudios');
    audiosContainer.replaceChildren();
    if (audioItems.length) {
      audioItems.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'detail-audio';
        const title = document.createElement('strong');
        title.textContent =
          item.title || (IS_ENGLISH ? 'Audio guide' : 'Âm thanh thuyết minh');
        const audio = document.createElement('audio');
        audio.src = item.url;
        audio.controls = true;
        audio.preload = 'metadata';
        audio.addEventListener('play', () => {
          pauseAllDetailMedia(audio);
          floatingIcon.textContent = 'Ⅱ';
        });
        audio.addEventListener('pause', () => {
          floatingIcon.textContent = '▶';
        });
        card.append(title, audio);
        appendDetailMediaActions(card, item, 'audio');
        audiosContainer.append(card);
      });

      floatingAudio.hidden = false;
      floatingLabel.textContent = 'Audio';
      floatingAudio.title =
        audioItems[0].title ||
        (IS_ENGLISH ? 'Listen to the audio guide' : 'Nghe thuyết minh');
    } else {
      setMissing(audiosContainer);
      floatingAudio.hidden = true;
    }
  }

  async function getPlaceDriveMedia(mediaType) {
    if (!/^\d+$/u.test(String(activePlaceEditorId || ''))) {
      throw new Error('Không xác định được mã địa điểm để lọc media Drive.');
    }
    const params = new URLSearchParams({ loai: mediaType });
    const catalogUrl = IS_AREA_MANAGER
      ? `/api/area-manager/places/${encodeURIComponent(activePlaceEditorId)}/drive-media-catalog?${params}`
      : `/api/media/places/${encodeURIComponent(activePlaceEditorId)}/drive-media-catalog?${params}`;
    const response = await fetch(catalogUrl, {
      credentials: 'same-origin',
      headers: {
        [IS_AREA_MANAGER ? 'X-Area-Manager-Request' : 'X-Admin-Request']: '1',
      },
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể tải danh sách media từ Drive.',
      );
    }
    const result = await response.json();
    return (Array.isArray(result.rows) ? result.rows : []).filter(
      (row) => !row.isPanorama,
    );
  }

  async function openDetailMediaEditor(card, item, mediaType, status) {
    card.querySelector('.detail-media-edit-form')?.remove();
    const form = document.createElement('form');
    form.className = 'detail-media-edit-form';
    const titleLabel = document.createElement('label');
    titleLabel.textContent = 'Tên hiển thị';
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.required = true;
    titleInput.maxLength = 500;
    const editorRecord = (activePlaceEditorData?.groups || [])
      .flatMap((group) => group.records || [])
      .find(
        (record) =>
          record.tableName === 'media' &&
          String(record.key?.id) === String(item.id),
      );
    const editorTitle = editorRecord?.fields?.find(
      (field) => field.name === 'tieu_de',
    )?.value;
    titleInput.value =
      typeof editorTitle === 'string' ? editorTitle : item.title || '';
    titleLabel.append(titleInput);

    const sourceLabel = document.createElement('label');
    sourceLabel.textContent =
      mediaType === 'audio'
        ? 'Thay audio từ Drive (không bắt buộc)'
        : 'Thay video từ Drive (không bắt buộc)';
    const sourceSelect = document.createElement('select');
    const keepOption = document.createElement('option');
    keepOption.value = '';
    keepOption.textContent = 'Giữ tệp hiện tại';
    sourceSelect.append(keepOption);
    sourceLabel.append(sourceSelect);

    const formStatus = document.createElement('p');
    formStatus.className = 'detail-media-management-status';
    formStatus.setAttribute('role', 'status');
    const buttons = document.createElement('div');
    buttons.className = 'detail-media-edit-actions';
    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.textContent = 'Lưu';
    saveButton.disabled = true;
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = 'Hủy';
    cancelButton.addEventListener('click', () => form.remove());
    buttons.append(saveButton, cancelButton);
    form.append(titleLabel, sourceLabel, formStatus, buttons);
    card.querySelector('.detail-media-management-controls')?.before(form);
    status.textContent = '';
    status.classList.remove('is-error');
    formStatus.textContent = 'Đang tải media phù hợp trong Drive...';

    try {
      const rows = await getPlaceDriveMedia(mediaType);
      rows.forEach((row) => {
        const option = document.createElement('option');
        option.value = row.url;
        option.textContent = `${row.name || mediaType} · ${row.folderPath || 'Google Drive'}`;
        sourceSelect.append(option);
      });
      formStatus.textContent = rows.length
        ? 'Có thể đổi sang media khác trong Drive của khu vực.'
        : 'Không tìm thấy media khác cho khu vực này.';
    } catch (error) {
      formStatus.classList.add('is-error');
      formStatus.textContent =
        error.message || 'Không thể tải danh sách media từ Drive.';
    }
    saveButton.disabled = false;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = titleInput.value.trim();
      if (!title) {
        formStatus.classList.add('is-error');
        formStatus.textContent = 'Tên hiển thị không được để trống.';
        return;
      }
      const values = { tieu_de: title };
      if (sourceSelect.value) values.duong_dan_file = sourceSelect.value;
      saveButton.disabled = true;
      try {
        const result = await saveDetailMediaChanges(item, values);
        formStatus.classList.remove('is-error');
        formStatus.textContent = IS_AREA_MANAGER
          ? `Đã gửi đề xuất${result?.id ? ` #${result.id}` : ''} sửa media để admin duyệt.`
          : 'Đã cập nhật media.';
        if (!IS_AREA_MANAGER) {
          await loadPlaceEditor(activePlaceEditorId);
          await loadDetail();
        }
      } catch (error) {
        saveButton.disabled = false;
        formStatus.classList.add('is-error');
        formStatus.textContent =
          error.message || 'Không thể cập nhật media.';
      }
    });
  }

  async function saveDetailMediaChanges(item, values) {
    const update = {
      tableName: 'media',
      key: { id: item.id },
      values,
    };
    const response = IS_AREA_MANAGER
      ? await fetch(
          `/api/area-manager/places/${encodeURIComponent(activePlaceEditorId)}/proposals`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Area-Manager-Request': '1',
            },
            body: JSON.stringify({ updates: [update] }),
          },
        )
      : await fetch(
          `/api/admin/places/${encodeURIComponent(activePlaceEditorId)}/editor`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Admin-Request': '1',
            },
            body: JSON.stringify({ updates: [update] }),
          },
        );
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể lưu thay đổi media.',
      );
    }
    return IS_AREA_MANAGER ? response.json() : null;
  }

  async function deleteDetailMedia(item, mediaType, button, status) {
    const mediaName = item.title || mediaType;
    if (!window.confirm(`Xóa ${mediaType} “${mediaName}” khỏi địa điểm?`)) {
      return;
    }
    button.disabled = true;
    try {
      const result = await saveDetailMediaChanges(item, { trang_thai: false });
      status.classList.remove('is-error');
      if (IS_AREA_MANAGER) {
        status.textContent = `Đã gửi đề xuất${result?.id ? ` #${result.id}` : ''} xóa media để admin duyệt.`;
        return;
      }
      await loadPlaceEditor(activePlaceEditorId);
      await loadDetail();
    } catch (error) {
      button.disabled = false;
      status.classList.add('is-error');
      status.textContent = error.message || 'Không thể xóa media.';
    }
  }

  async function loadCatalogMedia(title, recordId) {
    try {
      const response = await fetch(window.siteApiUrl('/api/map/catalog'));
      if (!response.ok) return [];
      const catalog = await response.json();
      const places = (Array.isArray(catalog?.places) ? catalog.places : [])
        .filter((item) => item.group === 'destinations');
      const normalizedTitle = normalize(title);
      const normalizedRecord = normalize(recordId);
      const recordMatches = normalizedRecord
        ? places.filter(
            (item) =>
              normalize(item.id) === normalizedRecord ||
              normalize(displayId(item)) === normalizedRecord,
          )
        : [];
      const titleMatches = normalizedTitle
        ? places.filter((item) => normalize(item.name) === normalizedTitle)
        : [];
      const place =
        recordMatches.length === 1
          ? recordMatches[0]
          : recordMatches.length === 0 && titleMatches.length === 1
            ? titleMatches[0]
            : null;
      return Array.isArray(place?.media) ? place.media : [];
    } catch {
      return [];
    }
  }

  async function loadFeedDetail(feed, recordId) {
    const response = await fetch(window.siteApiUrl(DETAIL_FEED_PATHS[feed]));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const items = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.data)
          ? data.data
          : [];
    const requestedId = normalize(recordId);
    const requestedTitle = normalize(placeId);
    const item =
      items.find(
        (candidate) =>
          displayId(candidate) &&
          normalize(displayId(candidate)) === requestedId,
      ) ||
      items.find(
        (candidate) => normalize(displayTitle(candidate)) === requestedTitle,
      );
    if (!item) {
      document.getElementById('detailTitle').textContent = IS_ENGLISH
        ? 'No data found'
        : 'Không tìm thấy dữ liệu';
      setMissing(document.getElementById('detailDescription'));
      setMissing(document.getElementById('detailRichText'));
      setMissing(document.getElementById('detailVideos'));
      setMissing(document.getElementById('detailAudios'));
      return;
    }

    const title = window.siteDataText(
      displayTitle(item),
      IS_ENGLISH ? 'English version not available yet' : placeId,
    );
    configureRecordButtons(item);
    set360LinkTarget(item.diaDiem || item.address || item.tenXaPhuong || title);
    document.title = `${title} | Atlas Nghệ An`;
    document.getElementById('detailTitle').textContent = title;
    document.getElementById('detailType').textContent = feed.replaceAll(
      '-',
      ' ',
    );
    document.getElementById('detailAddress').textContent = window.siteDataText(
      text(item.address || item.diaDiem || item.tenXaPhuong),
      IS_ENGLISH ? 'Location is not available' : 'Chưa có dữ liệu địa điểm',
    );

    const imageUrl = safeUrl(
      item.imageUrl || item.image_big || item.image || item.thumbnail,
    );
    setDetailImageSlides(item.images, imageUrl, title);

    const description = text(
      item.intro ||
        item.moTa ||
        item.moTaChung ||
        item.noiDungChinh ||
        item.noiDung ||
        item.description,
    );
    document.getElementById('detailDescription').textContent =
      window.siteDataText(
        description,
        IS_ENGLISH
          ? 'English content is not available yet.'
          : 'Chưa có dữ liệu để hiển thị',
      );
    appendInlineEditButton(
      document.getElementById('detailDescription'),
      ['mo_ta_chung', 'mo_ta_chung_en'],
      'Chỉnh sửa phần giới thiệu',
    );
    setGenericFacts(item);

    const richText = document.getElementById('detailRichText');
    richText.replaceChildren();
    const excluded = new Set([
      'id',
      'code',
      'slug',
      'title',
      'tenDiem',
      'name',
      'tenLeHoi',
      'tenSuKien',
      'tenGiai',
      'tenMonTheThao',
      'intro',
      'moTa',
      'moTaChung',
      'noiDungChinh',
      'noiDung',
      'description',
      'image',
      'imageUrl',
      'image_big',
      'thumbnail',
      'files',
    ]);
    const extraDetails = Object.entries(item).filter(
      ([key, value]) =>
        !excluded.has(key) &&
        typeof value === 'string' &&
        value.trim().length > 120,
    );
    if (extraDetails.length) {
      extraDetails.slice(0, 8).forEach(([key, value]) => {
        const section = document.createElement('article');
        section.className = 'detail-toc-section';
        const heading = document.createElement('h3');
        heading.textContent = key.replace(/([a-z])([A-Z])/g, '$1 $2');
        const content = document.createElement('p');
        content.textContent = value;
        section.append(heading, content);
        richText.append(section);
      });
      richText.classList.remove('missing-data');
    } else {
      setMissing(richText);
    }
    const catalogMedia = await loadCatalogMedia(title, recordId);
    renderDetailMedia(catalogMedia);
    document.getElementById('mapLink').hidden = true;
  }

  function showAudioPlayer(index) {
    const audio = document.querySelectorAll('.detail-audio audio')[index];
    if (!audio) return;
    pauseAllDetailMedia(audio);
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }

  floatingAudio.addEventListener('click', () => {
    if (!audioItems.length) return;
    showAudioPlayer(0);
  });

  let activePlaceEditorId = null;
  let activePlaceEditorKey = null;
  let activePlaceEditorData = null;
  let activeCoverImageIds = [];
  let activeAreaManagerCanManageMedia = false;
  const pendingAreaManagerMedia = {
    additions: [],
    removals: [],
    creations: [],
  };

  function adminFieldValue(field) {
    if (field.value === null || field.value === undefined) return '';
    if (typeof field.value === 'object')
      return JSON.stringify(field.value, null, 2);
    if (typeof field.value === 'boolean') return field.value ? 'true' : 'false';
    return String(field.value);
  }

  function adminInputForField(field) {
    const isBoolean = field.dataType === 'boolean';
    const isJson = field.dataType === 'json' || field.dataType === 'jsonb';
    let input;
    if (isBoolean) {
      input = document.createElement('select');
      ['', 'true', 'false'].forEach((value) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent =
          value === '' ? 'Không có dữ liệu' : value === 'true' ? 'Có' : 'Không';
        input.append(option);
      });
      input.value =
        field.value === true ? 'true' : field.value === false ? 'false' : '';
    } else if (
      isJson ||
      field.dataType === 'text' ||
      /text$/u.test(field.dataType) ||
      field.name.includes('mo_ta') ||
      field.name.includes('noi_dung') ||
      field.name.includes('ghi_chu') ||
      field.name.includes('thuyet_minh')
    ) {
      input = document.createElement('textarea');
      input.value = adminFieldValue(field);
      if (isJson) input.placeholder = 'Nhập dữ liệu JSON hợp lệ';
    } else {
      input = document.createElement('input');
      input.value = adminFieldValue(field);
      if (/int|numeric|decimal|real|double/u.test(field.dataType)) {
        input.type = 'number';
        input.step = 'any';
      } else if (field.dataType === 'date') {
        input.type = 'date';
      } else if (/timestamp/u.test(field.dataType)) {
        input.type = 'datetime-local';
      } else {
        input.type = 'text';
      }
    }
    input.disabled = !field.editable;
    input.dataset.original = adminFieldValue(field);
    input.dataset.fieldName = field.name;
    input.dataset.fieldType = field.dataType;
    input.dataset.nullable = String(field.nullable);
    input.id = `editor-${Math.random().toString(36).slice(2)}-${field.name}`;
    return input;
  }

  function adminRecordFieldValue(record, fieldName) {
    return record?.fields?.find((field) => field.name === fieldName)?.value;
  }

  function splitContentParagraphs(value) {
    return String(value || '')
      .replace(/\r\n?/gu, '\n')
      .split(/\n+/u)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }

  function openSectionImageViewer(media, startIndex, sectionTitle, trigger) {
    const overlay = document.createElement('div');
    overlay.className = 'detail-section-image-viewer';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', sectionTitle);
    overlay.tabIndex = -1;

    const content = document.createElement('div');
    content.className = 'detail-section-image-viewer-content';
    const image = document.createElement('img');
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    const caption = document.createElement('p');
    caption.className = 'detail-section-image-viewer-caption';
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'detail-section-image-viewer-close';
    closeButton.textContent = '×';
    closeButton.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Close image viewer' : 'Đóng ảnh',
    );
    const previousButton = document.createElement('button');
    previousButton.type = 'button';
    previousButton.className = 'detail-section-image-viewer-previous';
    previousButton.textContent = '‹';
    previousButton.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Previous image' : 'Ảnh trước',
    );
    const nextButton = document.createElement('button');
    nextButton.type = 'button';
    nextButton.className = 'detail-section-image-viewer-next';
    nextButton.textContent = '›';
    nextButton.setAttribute(
      'aria-label',
      IS_ENGLISH ? 'Next image' : 'Ảnh tiếp theo',
    );

    let index = startIndex;
    const updateImage = () => {
      video.pause();
      const currentMedia = media[index];
      if (currentMedia.type === 'video') {
        image.hidden = true;
        image.removeAttribute('src');
        video.hidden = false;
        video.src = currentMedia.url;
      } else {
        video.hidden = true;
        video.removeAttribute('src');
        image.hidden = false;
        image.src = currentMedia.url;
        image.alt = `${sectionTitle} - ảnh ${index + 1}`;
      }
      caption.textContent = `${index + 1} / ${media.length}`;
    };
    const closeViewer = () => {
      video.pause();
      overlay.remove();
      trigger?.focus();
    };
    closeButton.addEventListener('click', closeViewer);
    previousButton.addEventListener('click', () => {
      index = (index - 1 + media.length) % media.length;
      updateImage();
    });
    nextButton.addEventListener('click', () => {
      index = (index + 1) % media.length;
      updateImage();
    });
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closeViewer();
    });
    overlay.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeViewer();
      if (event.key === 'ArrowLeft') previousButton.click();
      if (event.key === 'ArrowRight') nextButton.click();
    });
    content.append(
      closeButton,
      previousButton,
      image,
      video,
      nextButton,
      caption,
    );
    overlay.append(content);
    document.body.append(overlay);
    updateImage();
    closeButton.focus();
  }

  function createSectionMediaRemoveButton(mediaId, index, mediaType) {
    if (!Number.isSafeInteger(Number(mediaId)) || Number(mediaId) <= 0) {
      return null;
    }

    const hideButton = document.createElement('button');
    hideButton.type = 'button';
    hideButton.className = 'detail-section-media-hide';
    hideButton.textContent = '×';
    const mediaLabel = mediaType === 'video' ? 'video' : 'ảnh';
    hideButton.title = IS_ENGLISH
      ? 'Remove media from this section'
      : `Gỡ ${mediaLabel} khỏi đoạn này`;
    hideButton.setAttribute(
      'aria-label',
      IS_ENGLISH
        ? `Remove media ${index + 1} from this section`
        : `Gỡ ${mediaLabel} ${index + 1} khỏi đoạn này`,
    );
    hideButton.addEventListener('click', (event) => {
      event.stopPropagation();
      if (IS_AREA_MANAGER) {
        const numericId = Number(mediaId);
        if (
          !pendingAreaManagerMedia.removals.some(
            (item) => item.mediaId === numericId,
          )
        ) {
          pendingAreaManagerMedia.removals.push({ mediaId: numericId });
        }
        hideButton.disabled = true;
        hideButton.title = 'Đã thêm vào đề xuất gỡ media';
        hideButton.setAttribute('aria-label', 'Đã thêm vào đề xuất gỡ media');
        const status = document.getElementById('adminEditorStatus');
        status.classList.remove('error');
        status.textContent = 'Đã thêm yêu cầu gỡ media vào đề xuất tạm.';
        return;
      }
      void removeSectionMediaFromParagraph(mediaId, hideButton);
    });
    return hideButton;
  }

  function appendSectionMediaRemoveButtons() {
    document
      .querySelectorAll('.detail-section-media-item[data-media-id]')
      .forEach((frame, index) => {
        if (frame.querySelector('.detail-section-media-hide')) return;
        const button = createSectionMediaRemoveButton(
          frame.dataset.mediaId,
          index,
          frame.dataset.mediaType,
        );
        if (button) frame.append(button);
      });
  }

  function appendSectionMediaGallery(container, items, sectionTitle) {
    const validMedia = (items || []).flatMap((item) => {
      const url = safeImageUrl(item?.url);
      return url
        ? [
            {
              id: item.id,
              type: item.type === 'video' ? 'video' : 'image',
              url,
            },
          ]
        : [];
    });
    if (!validMedia.length) return;

    const adminEditButton = document.getElementById('adminEditButton');
    const canManageImages = Boolean(
      adminEditButton &&
      !adminEditButton.hidden &&
      (!IS_AREA_MANAGER || activeAreaManagerCanManageMedia),
    );
    const visibleMedia = validMedia.slice(0, 4);
    const gallery = document.createElement('div');
    gallery.className = 'detail-section-media';
    gallery.dataset.count = String(visibleMedia.length);
    gallery.dataset.total = String(validMedia.length);
    visibleMedia.forEach(({ id, type, url }, index) => {
      const frame = document.createElement('figure');
      frame.className = 'detail-section-media-item';
      if (id !== undefined && id !== null) {
        frame.dataset.mediaId = String(id);
      }
      frame.dataset.mediaType = type;
      if (type === 'video') {
        const video = document.createElement('video');
        video.className = 'detail-section-media-video';
        video.src = url;
        video.controls = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.setAttribute(
          'aria-label',
          `${IS_ENGLISH ? 'Video' : 'Video'} ${index + 1}`,
        );
        frame.append(video);
      } else {
        const openButton = document.createElement('button');
        openButton.type = 'button';
        openButton.className = 'detail-section-media-open';
        openButton.setAttribute(
          'aria-label',
          `${IS_ENGLISH ? 'View image' : 'Xem ảnh'} ${index + 1} / ${validMedia.length}`,
        );
        const image = document.createElement('img');
        image.src = url;
        image.alt = `${sectionTitle} - ảnh ${index + 1}`;
        image.loading = 'lazy';
        image.decoding = 'async';
        image.addEventListener(
          'error',
          () => {
            const message = document.createElement('figcaption');
            message.className = 'detail-section-media-error';
            message.textContent = IS_ENGLISH
              ? 'Unable to load this image.'
              : 'Không thể tải ảnh minh họa.';
            frame.replaceChildren(message);
          },
          { once: true },
        );
        openButton.append(image);
        openButton.addEventListener('click', () => {
          openSectionImageViewer(validMedia, index, sectionTitle, openButton);
        });
        frame.append(openButton);
      }
      if (validMedia.length > 4 && index === 3) {
        const moreButton = document.createElement('button');
        moreButton.type = 'button';
        moreButton.className = 'detail-section-media-more';
        moreButton.textContent = `+${validMedia.length - 4}`;
        moreButton.setAttribute(
          'aria-label',
          IS_ENGLISH
            ? `View ${validMedia.length - 4} more media items`
            : `Xem thêm ${validMedia.length - 4} mục`,
        );
        moreButton.addEventListener('click', () => {
          openSectionImageViewer(validMedia, 4, sectionTitle, moreButton);
        });
        frame.append(moreButton);
      }
      if (canManageImages) {
        const hideButton = createSectionMediaRemoveButton(id, index, type);
        if (hideButton) frame.append(hideButton);
      }
      gallery.append(frame);
    });
    container.append(gallery);
  }

  async function removeSectionMediaFromParagraph(mediaId, button) {
    button.disabled = true;
    try {
      const response = await fetch(
        `/api/media/section-media/${encodeURIComponent(mediaId)}`,
        {
          method: 'DELETE',
          headers: { 'X-Admin-Request': '1' },
        },
      );
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        const message = Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message;
        throw new Error(message || 'Không thể gỡ media khỏi đoạn này.');
      }
      await loadPlaceEditor(activePlaceEditorId);
      await loadDetail();
      const status = document.getElementById('adminEditorStatus');
      status.classList.remove('error');
      status.textContent = IS_ENGLISH
        ? 'Media removed from this section. The original file remains in Media.'
        : 'Đã gỡ media khỏi đoạn này. Tệp gốc vẫn còn trong Media.';
    } catch (error) {
      button.disabled = false;
      const status = document.getElementById('adminEditorStatus');
      status.classList.add('error');
      status.textContent = error.message || 'Không thể gỡ media khỏi đoạn này.';
    }
  }

  function sectionMediaMarker(record) {
    const title = adminRecordFieldValue(record, 'tieu_de');
    return typeof title === 'string'
      ? title.match(/^\[detail-section:([a-z0-9_-]+)(?::p([0-9]+))?\]/u)
      : null;
  }

  function appendContentSectionMediaEditor(
    recordElement,
    section,
    paragraphIndex,
    editor,
  ) {
    const sectionKey = section.key;
    if (!/^[a-z0-9_-]+$/u.test(sectionKey)) return;

    const mediaRecords = (editor?.groups || [])
      .flatMap((group) => group.records || [])
      .filter((record) => record.tableName === 'media');
    const usedMediaUrls = new Set(
      mediaRecords
        .filter((record) => {
          const marker = sectionMediaMarker(record);
          return (
            marker?.[1] === sectionKey &&
            Number(marker[2] || 0) === paragraphIndex
          );
        })
        .map(placeMediaImageUrl)
        .filter(Boolean),
    );
    const availableMedia = mediaRecords.filter((record) => {
      const mediaUrl = placeMediaImageUrl(record);
      const mediaType = adminRecordFieldValue(record, 'loai_media');
      const alreadyProposed = pendingAreaManagerMedia.additions.some(
        (item) => item.mediaId === Number(record.key?.id),
      );
      return (
        record.key?.id !== undefined &&
        record.key.id !== null &&
        (mediaType === 'image' || mediaType === 'video') &&
        adminRecordFieldValue(record, 'anh_360') !== true &&
        !sectionMediaMarker(record) &&
        !alreadyProposed &&
        mediaUrl &&
        !usedMediaUrls.has(mediaUrl)
      );
    });
    const editorElement = document.createElement('div');
    editorElement.className = 'admin-detail-section-media-editor';
    editorElement.classList.add('admin-detail-inline-section-media-editor');
    const label = document.createElement('strong');
    label.textContent = `Thêm ảnh hoặc video cho đoạn ${paragraphIndex + 1}`;
    editorElement.append(label);

    const picker = document.createElement('div');
    picker.className = 'admin-detail-section-media-picker';
    const pickerButton = document.createElement('button');
    pickerButton.type = 'button';
    pickerButton.className = 'admin-detail-media-picker-trigger';
    pickerButton.textContent = availableMedia.length
      ? 'Chọn ảnh/video trong Media của địa điểm'
      : 'Không còn media chưa chọn trong Media';
    pickerButton.disabled = availableMedia.length === 0;
    pickerButton.setAttribute('aria-haspopup', 'listbox');
    pickerButton.setAttribute('aria-expanded', 'false');

    const pickerDropdown = document.createElement('div');
    pickerDropdown.className = 'admin-detail-media-picker-dropdown';
    pickerDropdown.hidden = true;
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'admin-detail-media-picker-search';
    searchInput.placeholder = 'Tìm ảnh hoặc video...';
    searchInput.setAttribute('aria-label', 'Tìm ảnh hoặc video trong Media');

    const imageList = document.createElement('div');
    imageList.className = 'admin-detail-media-picker-list';
    imageList.setAttribute('role', 'listbox');
    imageList.setAttribute(
      'aria-label',
      `Media của địa điểm cho đoạn ${paragraphIndex + 1}`,
    );
    const emptySearchResult = document.createElement('p');
    emptySearchResult.className = 'admin-detail-media-picker-empty';
    emptySearchResult.textContent = 'Không tìm thấy media phù hợp.';
    emptySearchResult.hidden = true;
    pickerDropdown.append(searchInput, imageList, emptySearchResult);

    const preview = document.createElement('div');
    preview.className = 'admin-detail-media-hover-preview';
    preview.hidden = true;
    const previewImage = document.createElement('img');
    previewImage.alt = '';
    const previewCaption = document.createElement('span');
    preview.append(previewImage, previewCaption);

    const selectedRecords = new Map();
    let outsideListener = null;
    const hidePreview = () => {
      preview.hidden = true;
    };
    const showPreview = (mediaRecord, anchor) => {
      const mediaType = adminRecordFieldValue(mediaRecord, 'loai_media');
      const previewUrl =
        mediaType === 'video'
          ? safeImageUrl(adminRecordFieldValue(mediaRecord, 'thumbnail'))
          : placeMediaImageUrl(mediaRecord);
      if (!previewUrl && mediaType !== 'video') {
        hidePreview();
        return;
      }

      const title =
        adminRecordFieldValue(mediaRecord, 'tieu_de') ||
        `Media #${mediaRecord.key.id}`;
      previewImage.hidden = true;
      previewCaption.textContent =
        mediaType === 'video' && !previewUrl
          ? `▶ Video · ${title}`
          : String(title);
      preview.hidden = false;
      if (previewUrl) {
        previewImage.onload = () => {
          previewImage.hidden = false;
        };
        previewImage.onerror = () => {
          previewImage.hidden = true;
          previewCaption.textContent = 'Không thể tải ảnh xem trước.';
        };
        previewImage.src = previewUrl;
      } else {
        previewImage.removeAttribute('src');
      }

      const anchorRect = anchor.getBoundingClientRect();
      const panelWidth = preview.offsetWidth;
      const panelHeight = preview.offsetHeight;
      let left = anchorRect.right + 12;
      if (left + panelWidth > window.innerWidth - 8) {
        left = anchorRect.left - panelWidth - 12;
      }
      left = Math.max(8, Math.min(left, window.innerWidth - panelWidth - 8));
      const top = Math.max(
        8,
        Math.min(anchorRect.top, window.innerHeight - panelHeight - 8),
      );
      preview.style.left = `${left}px`;
      preview.style.top = `${top}px`;
    };
    const closeImageList = () => {
      pickerDropdown.hidden = true;
      pickerButton.setAttribute('aria-expanded', 'false');
      hidePreview();
      if (outsideListener) {
        document.removeEventListener('pointerdown', outsideListener);
        outsideListener = null;
      }
    };

    const addImageButton = document.createElement('button');
    addImageButton.type = 'button';
    addImageButton.textContent = 'Thêm media vào đoạn';
    addImageButton.disabled = true;
    const selectedPreview = document.createElement('div');
    selectedPreview.className = 'admin-detail-media-selected-preview';
    selectedPreview.hidden = true;
    const inlineStatus = document.createElement('p');
    inlineStatus.className = 'admin-detail-section-media-status';
    inlineStatus.setAttribute('role', 'status');
    inlineStatus.hidden = true;
    const renderSelectedPreview = () => {
      selectedPreview.replaceChildren();
      selectedPreview.hidden = selectedRecords.size === 0;
      addImageButton.disabled = selectedRecords.size === 0;
      addImageButton.textContent = selectedRecords.size
        ? `Thêm ${selectedRecords.size} mục vào đoạn`
        : 'Thêm media vào đoạn';
      pickerButton.textContent = selectedRecords.size
        ? `Đã chọn ${selectedRecords.size} mục - chọn thêm`
        : availableMedia.length
          ? 'Chọn ảnh/video trong Media của địa điểm'
          : 'Không còn media chưa chọn trong Media';
      selectedRecords.forEach((record, recordId) => {
        const item = document.createElement('div');
        item.className = 'admin-detail-media-selected-item';
        const mediaType = adminRecordFieldValue(record, 'loai_media');
        let thumbnail;
        if (mediaType === 'video') {
          thumbnail = document.createElement('span');
          thumbnail.className = 'admin-detail-media-video-placeholder';
          thumbnail.textContent = '▶ Video';
        } else {
          thumbnail = document.createElement('img');
          thumbnail.src = placeMediaImageUrl(record);
          thumbnail.alt = '';
          thumbnail.loading = 'lazy';
        }
        const title = document.createElement('span');
        title.textContent = `${mediaType === 'video' ? 'Video' : 'Ảnh'}: ${adminRecordFieldValue(record, 'tieu_de') || `Media #${recordId}`}`;
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.textContent = '×';
        removeButton.setAttribute(
          'aria-label',
          `Bỏ ${mediaType === 'video' ? 'video' : 'ảnh'} ${title.textContent} khỏi danh sách đã chọn`,
        );
        removeButton.addEventListener('click', () => {
          selectedRecords.delete(recordId);
          const option = imageList.querySelector(
            `[data-media-id="${recordId}"]`,
          );
          option?.setAttribute('aria-selected', 'false');
          renderSelectedPreview();
        });
        item.append(thumbnail, title, removeButton);
        selectedPreview.append(item);
      });
    };
    addImageButton.addEventListener('click', () => {
      if (selectedRecords.size === 0) return;
      closeImageList();
      addImageButton.disabled = true;
      void addSectionMedia(
        sectionKey,
        paragraphIndex,
        section.title || sectionKey,
        [...selectedRecords.values()],
        inlineStatus,
      )
        .then((added) => {
          if (added && editorElement.isConnected) {
            selectedRecords.clear();
            renderSelectedPreview();
          }
        })
        .finally(() => {
          if (editorElement.isConnected) {
            addImageButton.disabled = selectedRecords.size === 0;
          }
        });
    });

    availableMedia.forEach((mediaRecord) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'admin-detail-media-picker-option';
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.dataset.mediaId = String(mediaRecord.key.id);
      const mediaType = adminRecordFieldValue(mediaRecord, 'loai_media');
      const optionTitle =
        adminRecordFieldValue(mediaRecord, 'tieu_de') ||
        `Media #${mediaRecord.key.id}`;
      option.dataset.searchText =
        `${mediaType === 'video' ? 'video' : 'image ảnh'} ${optionTitle} ${mediaRecord.key.id}`.toLocaleLowerCase();
      let thumbnail;
      if (mediaType === 'video') {
        const thumbnailUrl = safeImageUrl(
          adminRecordFieldValue(mediaRecord, 'thumbnail'),
        );
        if (thumbnailUrl) {
          thumbnail = document.createElement('img');
          thumbnail.src = thumbnailUrl;
          thumbnail.alt = '';
          thumbnail.loading = 'lazy';
          thumbnail.decoding = 'async';
        } else {
          thumbnail = document.createElement('span');
          thumbnail.className = 'admin-detail-media-video-placeholder';
          thumbnail.textContent = '▶ Video';
        }
      } else {
        thumbnail = document.createElement('img');
        thumbnail.src = placeMediaImageUrl(mediaRecord);
        thumbnail.alt = '';
        thumbnail.loading = 'lazy';
        thumbnail.decoding = 'async';
      }
      const optionLabel = document.createElement('span');
      optionLabel.textContent = `${mediaType === 'video' ? 'Video' : 'Ảnh'}: ${optionTitle}`;
      option.append(thumbnail, optionLabel);
      option.setAttribute('aria-label', optionLabel.textContent);
      option.addEventListener('pointerenter', () => {
        showPreview(mediaRecord, option);
      });
      option.addEventListener('pointerleave', hidePreview);
      option.addEventListener('focus', () => {
        showPreview(mediaRecord, option);
      });
      option.addEventListener('blur', hidePreview);
      option.addEventListener('click', () => {
        const recordId = String(mediaRecord.key.id);
        if (selectedRecords.has(recordId)) {
          selectedRecords.delete(recordId);
          option.setAttribute('aria-selected', 'false');
        } else {
          selectedRecords.set(recordId, mediaRecord);
          option.setAttribute('aria-selected', 'true');
        }
        renderSelectedPreview();
      });
      imageList.append(option);
    });

    const filterMediaOptions = () => {
      const query = searchInput.value.trim().toLocaleLowerCase();
      let visibleCount = 0;
      imageList
        .querySelectorAll('.admin-detail-media-picker-option')
        .forEach((option) => {
          const matches = option.dataset.searchText.includes(query);
          option.hidden = !matches;
          if (matches) visibleCount += 1;
        });
      emptySearchResult.hidden = visibleCount > 0;
    };
    searchInput.addEventListener('input', filterMediaOptions);

    pickerButton.addEventListener('click', () => {
      if (!pickerDropdown.hidden) {
        closeImageList();
        return;
      }
      pickerDropdown.hidden = false;
      pickerButton.setAttribute('aria-expanded', 'true');
      searchInput.focus();
      outsideListener = (event) => {
        if (!picker.contains(event.target)) closeImageList();
      };
      document.addEventListener('pointerdown', outsideListener);
    });
    pickerDropdown.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeImageList();
        pickerButton.focus();
      }
    });
    pickerButton.addEventListener('pointerleave', hidePreview);

    picker.append(pickerButton, addImageButton, pickerDropdown, preview);
    editorElement.append(picker, selectedPreview, inlineStatus);
    recordElement.append(editorElement);
  }

  function renderInlineSectionMediaEditors(editor) {
    document
      .querySelectorAll('.detail-section-media-admin-slot')
      .forEach((slot) => {
        slot.replaceChildren();
        if (IS_AREA_MANAGER && !activeAreaManagerCanManageMedia) return;
        const section = activeDetailContentSections.find(
          (item) => item.key === slot.dataset.sectionKey,
        );
        const paragraphIndex = Number(slot.dataset.paragraphIndex);
        if (!section || !Number.isInteger(paragraphIndex)) return;
        appendContentSectionMediaEditor(slot, section, paragraphIndex, editor);
      });
  }

  async function setPlaceCoverImages(mediaIds) {
    const status = document.getElementById('adminEditorStatus');
    status.classList.remove('error');
    status.textContent = 'Đang lưu ảnh đầu trang...';
    const response = await fetch(
      `/api/media/destinations/${encodeURIComponent(activePlaceEditorKey)}/cover-images`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        body: JSON.stringify({ mediaIds }),
      },
    );
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể lưu ảnh đầu trang.',
      );
    }
    await loadPlaceEditor(activePlaceEditorId);
    await loadDetail();
    status.classList.remove('error');
    status.textContent = mediaIds.length
      ? `Đã lưu ${mediaIds.length} ảnh đầu trang thành công.`
      : 'Đã xóa danh sách ảnh bìa. Khu vực ảnh bìa sẽ để trống.';
  }

  function renderCoverImageEditor(editor) {
    detailCover.querySelector('.detail-cover-admin-control')?.remove();
    if (
      IS_AREA_MANAGER ||
      !activePlaceEditorId ||
      document.getElementById('adminEditButton').hidden
    ) {
      return;
    }

    const images = (editor?.groups || [])
      .flatMap((group) => group.records || [])
      .filter(
        (record) =>
          record.tableName === 'media' &&
          record.key?.id !== undefined &&
          record.key.id !== null &&
          adminRecordFieldValue(record, 'loai_media') === 'image' &&
          adminRecordFieldValue(record, 'anh_360') !== true &&
          adminRecordFieldValue(record, 'trang_thai') !== false &&
          !sectionMediaMarker(record) &&
          placeMediaImageUrl(record),
      );
    const control = document.createElement('div');
    control.className = 'detail-cover-admin-control';
    const toggleButton = document.createElement('button');
    toggleButton.type = 'button';
    toggleButton.className = 'detail-cover-admin-button';
    toggleButton.textContent = IS_ENGLISH
      ? 'Change cover image'
      : 'Đổi ảnh đại diện';
    toggleButton.disabled = images.length === 0;
    toggleButton.setAttribute('aria-expanded', 'false');

    const panel = document.createElement('div');
    panel.className = 'detail-cover-admin-panel';
    panel.hidden = true;
    const columns = document.createElement('div');
    columns.className = 'detail-cover-admin-columns';
    const availableSection = document.createElement('section');
    const availableHeading = document.createElement('h3');
    availableHeading.textContent = IS_ENGLISH
      ? 'Available images'
      : 'Ảnh có thể chọn';
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'admin-detail-media-picker-search';
    searchInput.placeholder = IS_ENGLISH ? 'Search images...' : 'Tìm ảnh...';
    const availableList = document.createElement('div');
    availableList.className =
      'detail-cover-admin-available admin-detail-media-picker-list';
    const emptySearchResult = document.createElement('p');
    emptySearchResult.className = 'admin-detail-media-picker-empty';
    emptySearchResult.textContent = IS_ENGLISH
      ? 'No matching images.'
      : 'Không tìm thấy ảnh phù hợp.';
    emptySearchResult.hidden = images.length > 0;
    availableSection.append(
      availableHeading,
      searchInput,
      availableList,
      emptySearchResult,
    );

    const selectedSection = document.createElement('section');
    const selectedHeading = document.createElement('h3');
    selectedHeading.textContent = IS_ENGLISH
      ? 'Images shown on the cover'
      : 'Ảnh đang hiển thị';
    const selectedList = document.createElement('div');
    selectedList.className = 'detail-cover-admin-selected';
    selectedSection.append(selectedHeading, selectedList);
    columns.append(availableSection, selectedSection);

    const recordsById = new Map(
      images.map((record) => [String(record.key.id), record]),
    );
    let selectedIds = activeCoverImageIds.filter((id) =>
      recordsById.has(String(id)),
    );
    const originalIds = [...activeCoverImageIds].map(String);
    const status = document.createElement('p');
    status.className = 'detail-cover-admin-selection-status';
    const saveButton = document.createElement('button');
    saveButton.type = 'button';
    saveButton.className = 'detail-cover-admin-save';
    saveButton.textContent = IS_ENGLISH
      ? 'Save cover images'
      : 'Lưu ảnh đầu trang';
    const updateSaveState = () => {
      status.textContent = IS_ENGLISH
        ? `${selectedIds.length} image${selectedIds.length === 1 ? '' : 's'} selected.`
        : `Đang chọn ${selectedIds.length} ảnh.`;
      saveButton.disabled =
        selectedIds.length === originalIds.length &&
        selectedIds.every((id, index) => id === originalIds[index]);
    };

    images.forEach((record) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className =
        'admin-detail-media-picker-option detail-cover-admin-option';
      const id = String(record.key.id);
      const isSelected = selectedIds.includes(id);
      option.dataset.mediaId = id;
      option.dataset.searchText =
        `${adminRecordFieldValue(record, 'tieu_de') || `Media #${id}`}`.toLocaleLowerCase(
          'vi',
        );
      option.setAttribute('aria-selected', String(isSelected));
      option.classList.toggle('selected', isSelected);
      const thumbnail = document.createElement('img');
      thumbnail.src = placeMediaImageUrl(record);
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.addEventListener(
        'error',
        () => {
          thumbnail.hidden = true;
        },
        { once: true },
      );
      const title = document.createElement('span');
      title.textContent =
        adminRecordFieldValue(record, 'tieu_de') || `Media #${id}`;
      option.append(thumbnail, title);
      option.setAttribute('aria-label', title.textContent);
      option.addEventListener('click', () => {
        if (selectedIds.includes(id)) {
          selectedIds = selectedIds.filter((selectedId) => selectedId !== id);
        } else {
          selectedIds.push(id);
        }
        const isNowSelected = selectedIds.includes(id);
        option.setAttribute('aria-selected', String(isNowSelected));
        option.classList.toggle('selected', isNowSelected);
        renderSelectedImages();
      });
      availableList.append(option);
    });

    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLocaleLowerCase('vi');
      let visibleCount = 0;
      availableList
        .querySelectorAll('.detail-cover-admin-option')
        .forEach((option) => {
          option.hidden = !option.dataset.searchText.includes(query);
          if (!option.hidden) visibleCount += 1;
        });
      emptySearchResult.hidden = visibleCount > 0;
    });

    function renderSelectedImages() {
      selectedList.replaceChildren();
      if (!selectedIds.length) {
        const empty = document.createElement('p');
        empty.className = 'detail-cover-admin-empty';
        empty.textContent = IS_ENGLISH
          ? 'No cover images selected. The cover image area will remain empty.'
          : 'Chưa chọn ảnh bìa. Khu vực ảnh bìa sẽ để trống.';
        selectedList.append(empty);
      }

      selectedIds.forEach((id, index) => {
        const record = recordsById.get(id);
        if (!record) return;
        const item = document.createElement('div');
        item.className = 'detail-cover-admin-selected-item';
        const thumbnail = document.createElement('img');
        thumbnail.src = placeMediaImageUrl(record);
        thumbnail.alt = '';
        thumbnail.loading = 'lazy';
        const title = document.createElement('span');
        title.textContent =
          adminRecordFieldValue(record, 'tieu_de') || `Media #${id}`;
        item.append(thumbnail, title);

        const moveButton = (direction) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = direction < 0 ? '↑' : '↓';
          button.disabled =
            direction < 0 ? index === 0 : index === selectedIds.length - 1;
          button.setAttribute(
            'aria-label',
            direction < 0
              ? `Đưa ${title.textContent} lên`
              : `Đưa ${title.textContent} xuống`,
          );
          button.addEventListener('click', () => {
            const targetIndex = index + direction;
            [selectedIds[index], selectedIds[targetIndex]] = [
              selectedIds[targetIndex],
              selectedIds[index],
            ];
            renderSelectedImages();
          });
          return button;
        };
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.textContent = IS_ENGLISH ? 'Remove' : 'Bỏ';
        removeButton.setAttribute(
          'aria-label',
          `${IS_ENGLISH ? 'Remove' : 'Bỏ'} ${title.textContent}`,
        );
        removeButton.addEventListener('click', () => {
          selectedIds = selectedIds.filter((selectedId) => selectedId !== id);
          const option = availableList.querySelector(`[data-media-id="${id}"]`);
          option?.setAttribute('aria-selected', 'false');
          option?.classList.remove('selected');
          renderSelectedImages();
        });
        item.append(moveButton(-1), moveButton(1), removeButton);
        selectedList.append(item);
      });
      updateSaveState();
    }

    saveButton.addEventListener('click', () => {
      saveButton.disabled = true;
      void setPlaceCoverImages(selectedIds).catch((error) => {
        const status = document.getElementById('adminEditorStatus');
        status.classList.add('error');
        status.textContent = error.message || 'Không thể lưu ảnh đầu trang.';
        updateSaveState();
      });
    });
    renderSelectedImages();
    panel.append(status, columns, saveButton);
    toggleButton.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      toggleButton.setAttribute('aria-expanded', String(!panel.hidden));
    });
    control.append(toggleButton, panel);
    detailCover.append(control);
  }

  function driveFolderForAdminImageField(record, field) {
    if (field.name === 'logo') return 'figures';
    if (field.name === 'anh') return 'artifacts';
    if (
      record.tableName !== 'media' ||
      field.name !== 'duong_dan_file' ||
      adminRecordFieldValue(record, 'loai_media') !== 'image'
    ) {
      return null;
    }
    const folders = {
      danh_nhan: 'figures',
      hien_vat: 'artifacts',
      tien_ich: 'amenities',
    };
    return folders[adminRecordFieldValue(record, 'doi_tuong_loai')] || 'images';
  }

  function renderPlaceEditor(editor) {
    const groupsContainer = document.getElementById('adminEditorGroups');
    groupsContainer.replaceChildren();
    activeAreaManagerCanManageMedia = editor.canManageMedia === true;
    updateDetailMediaAddButtons();
    (editor.groups || []).forEach((group) => {
      const groupElement = document.createElement('details');
      groupElement.className = 'admin-detail-editor-group';
      groupElement.open = group.title === 'Thông tin địa điểm';
      const groupSummary = document.createElement('summary');
      groupSummary.textContent = group.title;
      groupElement.append(groupSummary);

      const recordsContainer = document.createElement('div');
      recordsContainer.className = 'admin-detail-editor-records';
      group.records.forEach((record) => {
        const recordElement = document.createElement('details');
        recordElement.className = 'admin-detail-editor-record';
        const recordSummary = document.createElement('summary');
        recordSummary.textContent =
          record.title || `${record.tableName} #${JSON.stringify(record.key)}`;
        recordElement.append(recordSummary);

        const fieldsContainer = document.createElement('div');
        fieldsContainer.className = 'admin-detail-editor-fields';
        record.fields.forEach((field) => {
          const fieldElement = document.createElement('div');
          fieldElement.className = 'admin-detail-editor-field';
          const label = document.createElement('label');
          const input = adminInputForField(field);
          label.htmlFor = input.id;
          label.textContent = field.label;
          input.dataset.tableName = record.tableName;
          input.dataset.key = JSON.stringify(record.key);
          fieldElement.append(label, input);
          const driveFolder = driveFolderForAdminImageField(record, field);
          if (driveFolder) {
            const picker = createDriveImagePicker(
              input,
              driveFolder,
              record.title || field.label,
            );
            if (picker) fieldElement.append(picker);
          }
          fieldsContainer.append(fieldElement);
        });
        recordElement.append(fieldsContainer);

        if (
          record.tableName === 'media' &&
          (!IS_AREA_MANAGER || activeAreaManagerCanManageMedia)
        ) {
          const mediaActions = document.createElement('div');
          mediaActions.className = 'admin-detail-media-actions';
          const fileInput = document.createElement('input');
          fileInput.type = 'file';
          fileInput.accept = IS_AREA_MANAGER
            ? 'image/*,video/*'
            : 'image/*,video/*,audio/*';
          fileInput.dataset.mediaId = String(record.key.id ?? '');
          const uploadButton = document.createElement('button');
          uploadButton.type = 'button';
          uploadButton.textContent = IS_AREA_MANAGER
            ? 'Tải ảnh/video để đề xuất thay thế'
            : 'Thay thế hình ảnh/video/audio';
          uploadButton.addEventListener('click', () => {
            void uploadPlaceMedia(record, fileInput);
          });
          mediaActions.append(fileInput, uploadButton);
          recordElement.append(mediaActions);
        }
        recordsContainer.append(recordElement);
      });
      groupElement.append(recordsContainer);
      groupsContainer.append(groupElement);
    });
    renderInlineSectionMediaEditors(editor);
    if (!IS_AREA_MANAGER) renderCoverImageEditor(editor);
  }

  async function loadPlaceEditorData(placeId) {
    const apiBase = IS_AREA_MANAGER ? '/api/area-manager' : '/api/admin';
    const response = await fetch(
      `${apiBase}/places/${encodeURIComponent(placeId)}/editor`,
      {
        headers: {
          [IS_AREA_MANAGER ? 'X-Area-Manager-Request' : 'X-Admin-Request']: '1',
        },
      },
    );
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message || 'Không thể tải dữ liệu chỉnh sửa.',
      );
    }
    return response.json();
  }

  async function loadPlaceEditor(placeId) {
    const status = document.getElementById('adminEditorStatus');
    status.classList.remove('error', 'success');
    status.textContent = 'Đang tải dữ liệu có thể chỉnh sửa...';
    const editor = await loadPlaceEditorData(placeId);
    if (IS_AREA_MANAGER) {
      activeCoverImageIds = [];
    } else {
      try {
        const coverResponse = await fetch(
          `/api/media/destinations/${encodeURIComponent(placeId)}/cover-images`,
          { headers: { 'X-Admin-Request': '1' } },
        );
        if (coverResponse.ok) {
          const coverSelection = await coverResponse.json();
          activeCoverImageIds = Array.isArray(coverSelection?.mediaIds)
            ? coverSelection.mediaIds.map(String)
            : [];
        } else {
          activeCoverImageIds = [];
        }
      } catch {
        activeCoverImageIds = [];
      }
    }
    activePlaceEditorKey = placeId;
    activePlaceEditorData = editor;
    renderPlaceEditor(editor);
    status.textContent = `Đã tải ${editor.groups?.reduce((sum, group) => sum + group.records.length, 0) || 0} nhóm bản ghi.`;
  }

  function updateDetailMediaAddButtons() {
    const canManage =
      !document.getElementById('adminEditButton').hidden &&
      (!IS_AREA_MANAGER || activeAreaManagerCanManageMedia);
    const editableMediaIds = getEditableDetailMediaIds();
    document.getElementById('detailVideosAddMedia').hidden = !canManage;
    document.getElementById('detailAudiosAddMedia').hidden = !canManage;
    document
      .querySelectorAll('.detail-media-management-controls')
      .forEach((controls) => {
        controls.hidden =
          !canManage || !editableMediaIds.has(controls.dataset.mediaId);
      });
  }

  function createDetailMediaDrivePicker(mediaType) {
    const panel = document.getElementById(
      mediaType === 'audio'
        ? 'detailAudiosDrivePicker'
        : 'detailVideosDrivePicker',
    );
    const button = document.getElementById(
      mediaType === 'audio'
        ? 'detailAudiosAddMedia'
        : 'detailVideosAddMedia',
    );
    const tools = document.createElement('div');
    tools.className = 'detail-drive-media-picker-tools';
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder =
      mediaType === 'audio' ? 'Tìm audio trong Drive...' : 'Tìm video trong Drive...';
    const loadButton = document.createElement('button');
    loadButton.type = 'button';
    loadButton.textContent = 'Tải danh sách Drive';
    tools.append(search, loadButton);
    const status = document.createElement('p');
    status.className = 'detail-drive-media-picker-status';
    status.setAttribute('role', 'status');
    const list = document.createElement('div');
    list.className = 'admin-detail-media-picker-list';
    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.textContent =
      mediaType === 'audio' ? 'Thêm audio đã chọn' : 'Thêm video đã chọn';
    addButton.disabled = true;
    panel.replaceChildren(tools, status, list, addButton);

    let rows = [];
    const selected = new Map();
    const renderRows = () => {
      list.replaceChildren();
      const term = search.value.trim().toLocaleLowerCase('vi-VN');
      const visibleRows = rows.filter((row) =>
        `${row.name || ''} ${row.folderPath || ''}`
          .toLocaleLowerCase('vi-VN')
          .includes(term),
      );
      visibleRows.forEach((row) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'admin-detail-media-picker-option';
        option.classList.toggle('selected', selected.has(row.id));
        option.setAttribute('aria-pressed', String(selected.has(row.id)));
        const kind = document.createElement('span');
        kind.className = 'admin-detail-media-video-placeholder';
        kind.textContent = mediaType === 'audio' ? '♫ Audio' : '▶ Video';
        const details = document.createElement('span');
        const title = document.createElement('strong');
        title.textContent = row.name || (mediaType === 'audio' ? 'Audio' : 'Video');
        const path = document.createElement('small');
        path.textContent = row.folderPath || 'Google Drive';
        details.append(title, path);
        option.append(kind, details);
        option.addEventListener('click', () => {
          if (selected.has(row.id)) selected.delete(row.id);
          else selected.set(row.id, row);
          option.classList.toggle('selected', selected.has(row.id));
          option.setAttribute('aria-pressed', String(selected.has(row.id)));
          addButton.disabled = selected.size === 0;
          addButton.textContent =
            `${mediaType === 'audio' ? 'Thêm audio' : 'Thêm video'} đã chọn (${selected.size})`;
        });
        list.append(option);
      });
      status.textContent = visibleRows.length
        ? `Tìm thấy ${visibleRows.length} ${mediaType === 'audio' ? 'audio' : 'video'} trong Drive của khu vực.`
        : rows.length
          ? 'Không tìm thấy media phù hợp với từ khóa.'
          : 'Chưa tải danh sách media từ Drive.';
      addButton.disabled = selected.size === 0;
    };

    const loadRows = async () => {
      if (!/^\d+$/u.test(String(activePlaceEditorId || ''))) {
        status.classList.add('is-error');
        status.textContent = 'Không xác định được mã địa điểm để lọc media Drive.';
        return;
      }
      loadButton.disabled = true;
      status.classList.remove('is-error');
      status.textContent = 'Đang tìm media trong Drive của khu vực...';
      const params = new URLSearchParams({ loai: mediaType });
      const catalogUrl = IS_AREA_MANAGER
        ? `/api/area-manager/places/${encodeURIComponent(activePlaceEditorId)}/drive-media-catalog?${params}`
        : `/api/media/places/${encodeURIComponent(activePlaceEditorId)}/drive-media-catalog?${params}`;
      try {
        const response = await fetch(catalogUrl, {
          credentials: 'same-origin',
          headers: {
            [IS_AREA_MANAGER ? 'X-Area-Manager-Request' : 'X-Admin-Request']:
              '1',
          },
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            Array.isArray(result.message)
              ? result.message.join(', ')
              : result.message || 'Không thể tải danh sách media từ Drive.',
          );
        }
        const result = await response.json();
        rows = (Array.isArray(result.rows) ? result.rows : []).filter(
          (row) =>
            !row.mediaRecord ||
            String(row.mediaRecord.ma_thuc_the) !==
              String(activePlaceEditorId) ||
            row.mediaRecord.doi_tuong_loai !== 'thuc_the_diem_den',
        );
        selected.clear();
        addButton.textContent =
          mediaType === 'audio' ? 'Thêm audio đã chọn' : 'Thêm video đã chọn';
        renderRows();
      } catch (error) {
        rows = [];
        selected.clear();
        list.replaceChildren();
        addButton.disabled = true;
        status.classList.add('is-error');
        status.textContent =
          error.message || 'Không thể tải danh sách media từ Drive.';
      } finally {
        loadButton.disabled = false;
      }
    };

    loadButton.addEventListener('click', () => void loadRows());
    search.addEventListener('input', renderRows);
    addButton.addEventListener('click', async () => {
      if (!selected.size) return;
      addButton.disabled = true;
      status.classList.remove('is-error');
      let added = 0;
      try {
        for (const [fileId, row] of [...selected]) {
          const payload = {
            loai_media: mediaType,
            tieu_de: row.name,
            duong_dan_file: row.url,
          };
          const response = IS_AREA_MANAGER
            ? await fetch(
                `/api/area-manager/places/${encodeURIComponent(activePlaceEditorId)}/proposals/media`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'X-Area-Manager-Request': '1',
                  },
                  body: JSON.stringify(payload),
                },
              )
            : await fetch('/api/media', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Admin-Request': '1',
                },
                body: JSON.stringify({
                  ...payload,
                  targetType: 'destination',
                  targetId: Number(activePlaceEditorId),
                  trang_thai: true,
                }),
              });
          if (!response.ok) {
            const result = await response.json().catch(() => ({}));
            throw new Error(
              Array.isArray(result.message)
                ? result.message.join(', ')
                : result.message || `Không thể thêm ${row.name || mediaType}.`,
            );
          }
          const record = await response.json();
          if (IS_AREA_MANAGER) {
            pendingAreaManagerMedia.creations.push(record.id);
          }
          selected.delete(fileId);
          added += 1;
        }
        await loadPlaceEditor(activePlaceEditorId);
        if (!IS_AREA_MANAGER) await loadDetail();
        renderRows();
        status.textContent = IS_AREA_MANAGER
          ? `Đã thêm ${added} audio/video vào bản nháp. Gửi đề xuất trong trình sửa để admin duyệt.`
          : `Đã thêm ${added} audio/video từ Drive vào địa điểm.`;
      } catch (error) {
        status.classList.add('is-error');
        status.textContent =
          error.message || 'Không thể thêm media đã chọn.';
      } finally {
        addButton.disabled = selected.size === 0;
      }
    });

    button.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
    });
  }

  function configureDetailMediaDrivePickers() {
    createDetailMediaDrivePicker('video');
    createDetailMediaDrivePicker('audio');
    updateDetailMediaAddButtons();
  }

  async function uploadPlaceMedia(record, fileInput) {
    const status = document.getElementById('adminEditorStatus');
    const file = fileInput.files?.[0];
    if (!file) {
      status.classList.add('error');
      status.textContent = 'Hãy chọn một tệp hình ảnh, video hoặc âm thanh.';
      return;
    }
    status.classList.remove('error');
    status.textContent = 'Đang tải tệp media lên Google Drive...';
    const formData = new FormData();
    formData.append('file', file);
    const storageFolderByObjectType = {
      tien_ich: 'amenities',
      danh_nhan: 'figures',
      hien_vat: 'artifacts',
    };
    const storageFolder =
      storageFolderByObjectType[
        adminRecordFieldValue(record, 'doi_tuong_loai')
      ];
    const uploadParams = new URLSearchParams({ publicName: file.name });
    if (!IS_AREA_MANAGER) {
      uploadParams.set('targetType', 'destination');
      uploadParams.set('targetId', String(activePlaceEditorId));
      if (storageFolder) uploadParams.set('storageFolder', storageFolder);
    }
    try {
      const uploadUrl = IS_AREA_MANAGER
        ? `/api/area-manager/places/${encodeURIComponent(activePlaceEditorId)}/proposals/media-upload?${uploadParams}`
        : `/api/media/upload?${uploadParams}`;
      const uploadResponse = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          [IS_AREA_MANAGER ? 'X-Area-Manager-Request' : 'X-Admin-Request']: '1',
        },
        body: formData,
      });
      if (!uploadResponse.ok) {
        const result = await uploadResponse.json().catch(() => ({}));
        throw new Error(result.message || 'Không thể tải tệp media.');
      }
      const uploaded = await uploadResponse.json();
      const secureUrl =
        uploaded.secureUrl || uploaded.url || uploaded.duong_dan_file;
      if (!secureUrl) throw new Error('Máy chủ không trả về đường dẫn media.');
      const currentTitle = adminRecordFieldValue(record, 'tieu_de');
      const updatePayload = {
        updates: [
          {
            tableName: 'media',
            key: record.key,
            values: {
              loai_media: uploaded.resourceType,
              duong_dan_file: secureUrl,
              ...(uploaded.localUrl
                ? { duong_dan_local: uploaded.localUrl }
                : {}),
              tieu_de: sectionMediaMarker(record) ? currentTitle : file.name,
            },
          },
        ],
      };
      if (IS_AREA_MANAGER) {
        const inputs = document.querySelectorAll(
          '#adminEditorGroups [data-table-name="media"]',
        );
        inputs.forEach((input) => {
          let key;
          try {
            key = JSON.parse(input.dataset.key);
          } catch {
            return;
          }
          if (String(key.id) !== String(record.key.id)) return;
          const fieldValue =
            updatePayload.updates[0].values[input.dataset.fieldName];
          if (fieldValue === undefined) return;
          input.value =
            fieldValue === null
              ? ''
              : typeof fieldValue === 'object'
                ? JSON.stringify(fieldValue, null, 2)
                : String(fieldValue);
        });
        status.classList.remove('error');
        status.textContent =
          'Tệp đã tải lên và được thêm vào đề xuất tạm. Nội dung chỉ đổi sau khi admin duyệt.';
        return;
      }
      const updateResponse = await fetch(
        `/api/admin/places/${encodeURIComponent(activePlaceEditorKey)}/editor`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify(updatePayload),
        },
      );
      if (!updateResponse.ok) {
        const result = await updateResponse.json().catch(() => ({}));
        throw new Error(
          result.message || 'Đã tải tệp nhưng không cập nhật được CSDL.',
        );
      }
      await updateResponse.json();
      await loadPlaceEditor(activePlaceEditorId);
      await loadDetail();
      status.textContent = 'Đã cập nhật media thành công.';
    } catch (error) {
      status.classList.add('error');
      status.textContent = error.message || 'Không thể cập nhật media.';
    }
  }

  async function addSectionMedia(
    sectionKey,
    paragraphIndex,
    sectionTitle,
    mediaRecords,
    inlineStatus,
  ) {
    const setStatus = (message, isError = false) => {
      const currentSlot = [
        ...document.querySelectorAll('.detail-section-media-admin-slot'),
      ].find(
        (slot) =>
          slot.dataset.sectionKey === sectionKey &&
          Number(slot.dataset.paragraphIndex) === paragraphIndex,
      );
      const currentStatus =
        currentSlot?.querySelector('.admin-detail-section-media-status') ||
        inlineStatus;
      currentStatus.hidden = false;
      currentStatus.classList.toggle('error', isError);
      currentStatus.textContent = message;

      const adminStatus = document.getElementById('adminEditorStatus');
      adminStatus.classList.toggle('error', isError);
      adminStatus.textContent = message;
    };
    let selectedMedia;
    try {
      selectedMedia = mediaRecords.map((record, index) => {
        const mediaType = adminRecordFieldValue(record, 'loai_media');
        const fileUrl =
          adminRecordFieldValue(record, 'duong_dan_file') ||
          adminRecordFieldValue(record, 'duong_dan_local');
        if (
          !record.key?.id ||
          (mediaType !== 'image' && mediaType !== 'video') ||
          typeof fileUrl !== 'string' ||
          !safeImageUrl(fileUrl)
        ) {
          throw new Error(`Media đã chọn thứ ${index + 1} không hợp lệ.`);
        }
        return {
          mediaId: Number(record.key.id),
          mediaType,
          fileUrl: fileUrl.trim(),
          localUrl: adminRecordFieldValue(record, 'duong_dan_local'),
        };
      });
    } catch (error) {
      setStatus(error.message || 'Media đã chọn không hợp lệ.', true);
      return false;
    }
    if (!selectedMedia.length) {
      setStatus('Hãy chọn ít nhất một ảnh hoặc video để thêm.', true);
      return false;
    }

    if (IS_AREA_MANAGER) {
      selectedMedia.forEach((media) => {
        pendingAreaManagerMedia.additions.push({
          ...media,
          sectionKey,
          paragraphIndex,
          sectionTitle,
        });
      });
      if (activePlaceEditorData) {
        renderInlineSectionMediaEditors(activePlaceEditorData);
      }
      renderPendingProposalMedia();
      setStatus(
        'Đã thêm media vào bản nháp dưới đoạn văn. Ảnh đang hiển thị mờ và chưa công khai; hãy gửi đề xuất để admin duyệt.',
      );
      return true;
    }

    setStatus('');
    let addedCount = 0;
    let addError = null;
    for (const [index, media] of selectedMedia.entries()) {
      setStatus(
        `Đang thêm media ${index + 1}/${selectedMedia.length} vào đoạn ${paragraphIndex + 1}...`,
      );
      try {
        const payload = {
          targetType: 'destination',
          targetId: Number(activePlaceEditorId),
          loai_media: media.mediaType,
          tieu_de: `${SECTION_MEDIA_TITLE_PREFIX}${sectionKey}:p${paragraphIndex}] ${sectionTitle}`,
          mo_ta: sectionTitle,
          duong_dan_file: media.fileUrl,
          ...(media.localUrl ? { duong_dan_local: media.localUrl } : {}),
          anh_360: false,
          trang_thai: true,
        };
        const response = await fetch('/api/media', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          const message = Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message;
          throw new Error(
            message || `Không thể thêm media thứ ${index + 1} vào đoạn.`,
          );
        }
        addedCount += 1;
      } catch (error) {
        addError = error;
        break;
      }
    }

    if (addedCount > 0) {
      try {
        await loadPlaceEditor(activePlaceEditorId);
        await loadDetail();
      } catch (error) {
        setStatus(
          `Đã thêm ${addedCount}/${selectedMedia.length} media nhưng không thể tải lại nội dung: ${error.message || 'Lỗi không xác định.'}`,
          true,
        );
        return false;
      }
    }
    if (addError) {
      setStatus(
        addedCount
          ? `Đã thêm ${addedCount}/${selectedMedia.length} media. ${addError.message || 'Các mục còn lại chưa được thêm.'}`
          : addError.message || 'Không thể thêm media vào đoạn nội dung.',
        true,
      );
      return false;
    }
    setStatus(`Đã thêm ${addedCount} mục ảnh/video vào đoạn nội dung.`);
    return addedCount > 0;
  }

  function readAdminInputValue(input) {
    const raw = input.value;
    if (input.dataset.fieldType === 'boolean') {
      if (raw === '') return null;
      return raw === 'true';
    }
    if (raw === '' && input.dataset.nullable === 'true') return null;
    if (
      input.dataset.fieldType === 'json' ||
      input.dataset.fieldType === 'jsonb'
    ) {
      if (!raw.trim()) return null;
      return JSON.parse(raw);
    }
    if (input.dataset.fieldType === 'ARRAY')
      return raw
        ? raw
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : [];
    if (
      /int|numeric|decimal|real|double/u.test(input.dataset.fieldType) &&
      raw !== ''
    ) {
      const number = Number(raw);
      if (!Number.isFinite(number))
        throw new Error(
          `Giá trị trường ${input.dataset.fieldName} không hợp lệ.`,
        );
      return number;
    }
    return raw;
  }

  function normalizeEditorText(value) {
    return String(value ?? '').replace(/\r\n?/gu, '\n');
  }

  function isEditorValueUnchanged(input, next, original) {
    if (
      ['vi_do', 'kinh_do'].includes(input.dataset.fieldName) &&
      String(original).trim() !== '' &&
      next !== null &&
      next !== ''
    ) {
      const currentCoordinate = Number(original);
      if (Number.isFinite(currentCoordinate) && typeof next === 'number') {
        return currentCoordinate === next;
      }
    }
    const nextText =
      next === null
        ? ''
        : typeof next === 'object'
          ? JSON.stringify(next, null, 2)
          : String(next);
    return normalizeEditorText(nextText) === normalizeEditorText(original);
  }

  async function savePlaceEditor() {
    const status = document.getElementById('adminEditorStatus');
    status.classList.remove('error', 'success');
    const updatesByRecord = new Map();
    const mediaUrlReplacements = [];
    const inputs = document.querySelectorAll(
      '#adminEditorGroups input:not([data-media-picker]):not(:disabled), #adminEditorGroups textarea:not([data-media-picker]):not(:disabled), #adminEditorGroups select:not([data-media-picker]):not(:disabled)',
    );
    for (const input of inputs) {
      const original = input.dataset.original;
      let next;
      try {
        next = readAdminInputValue(input);
      } catch (error) {
        status.classList.add('error');
        status.textContent = error.message;
        return;
      }
      if (isEditorValueUnchanged(input, next, original)) {
        continue;
      }
      if (
        !IS_AREA_MANAGER &&
        input.dataset.tableName === 'media' &&
        input.dataset.fieldName === 'duong_dan_file'
      ) {
        if (typeof next !== 'string' || !next.trim()) {
          status.classList.add('error');
          status.textContent =
            'Không thể để trống đường dẫn media. Hãy chọn tệp thay thế để cập nhật media.';
          return;
        }
        mediaUrlReplacements.push({
          mediaId: JSON.parse(input.dataset.key).id,
          url: next.trim(),
        });
        continue;
      }
      const recordKey = `${input.dataset.tableName}:${input.dataset.key}`;
      if (!updatesByRecord.has(recordKey)) {
        updatesByRecord.set(recordKey, {
          tableName: input.dataset.tableName,
          key: JSON.parse(input.dataset.key),
          values: {},
        });
      }
      updatesByRecord.get(recordKey).values[input.dataset.fieldName] = next;
    }
    const hasPendingMedia =
      pendingAreaManagerMedia.additions.length > 0 ||
      pendingAreaManagerMedia.removals.length > 0 ||
      pendingAreaManagerMedia.creations.length > 0;
    if (updatesByRecord.size === 0 && !hasPendingMedia) {
      if (mediaUrlReplacements.length === 0) {
        status.textContent = 'Không có thay đổi nào để lưu.';
        return;
      }
    }
    status.textContent = 'Đang lưu thay đổi...';
    const saveButton = document.getElementById('adminEditorSave');
    saveButton.disabled = true;
    try {
      if (IS_AREA_MANAGER) {
        pendingAreaManagerMedia.creations.forEach((mediaId) => {
          const key = { id: mediaId };
          updatesByRecord.set(`media:${JSON.stringify(key)}`, {
            tableName: 'media',
            key,
            values: { trang_thai: true },
          });
        });
        const response = await fetch(
          `/api/area-manager/places/${encodeURIComponent(activePlaceEditorKey)}/proposals`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Area-Manager-Request': '1',
            },
            body: JSON.stringify({
              updates: [...updatesByRecord.values()],
              mediaAdditions: pendingAreaManagerMedia.additions.map(
                ({ mediaId, sectionKey, paragraphIndex, sectionTitle }) => ({
                  mediaId,
                  sectionKey,
                  paragraphIndex,
                  sectionTitle,
                }),
              ),
              mediaRemovals: pendingAreaManagerMedia.removals,
            }),
          },
        );
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            Array.isArray(result.message)
              ? result.message.join(', ')
              : result.message || 'Không thể gửi đề xuất chỉnh sửa.',
          );
        }
        const proposal = await response.json();
        pendingAreaManagerMedia.additions = [];
        pendingAreaManagerMedia.removals = [];
        pendingAreaManagerMedia.creations = [];
        await loadPlaceEditor(activePlaceEditorId);
        await loadDetail();
        status.classList.remove('error');
        status.classList.add('success');
        status.textContent = `Đề xuất #${proposal.id} đã được lưu tạm và đang chờ admin duyệt. Nội dung công khai chưa thay đổi.`;
        return;
      }

      for (const replacement of mediaUrlReplacements) {
        status.textContent =
          'Đang đưa media lên Google Drive và thay thế bản ghi...';
        const replaceResponse = await fetch(
          `/api/media/${encodeURIComponent(replacement.mediaId)}/replace-url`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Admin-Request': '1',
            },
            body: JSON.stringify({
              url: replacement.url,
              targetType: 'destination',
              targetId: Number(activePlaceEditorId),
            }),
          },
        );
        if (!replaceResponse.ok) {
          const result = await replaceResponse.json().catch(() => ({}));
          throw new Error(
            Array.isArray(result.message)
              ? result.message.join(', ')
              : result.message || 'Không thể thay thế media.',
          );
        }
      }

      let editor = null;
      if (updatesByRecord.size > 0) {
        const response = await fetch(
          `/api/admin/places/${encodeURIComponent(activePlaceEditorKey)}/editor`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Admin-Request': '1',
            },
            body: JSON.stringify({ updates: [...updatesByRecord.values()] }),
          },
        );
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            Array.isArray(result.message)
              ? result.message.join(', ')
              : result.message || 'Không thể lưu thay đổi.',
          );
        }
        editor = await response.json();
      } else {
        editor = await loadPlaceEditorData(activePlaceEditorId);
      }
      renderPlaceEditor(editor);
      status.textContent = 'Đã lưu mọi thay đổi thành công.';
      await loadDetail();
    } catch (error) {
      status.classList.add('error');
      status.textContent = error.message || 'Không thể lưu thay đổi.';
    } finally {
      saveButton.disabled = false;
    }
  }

  async function setupPlaceAdminEditor(place) {
    if (!/^\d+$/.test(String(place.id))) return;
    if (IS_AREA_MANAGER && activePlaceEditorKey === String(place.id)) return;
    try {
      if (!IS_AREA_MANAGER) {
        const response = await fetch('/api/admin/session', {
          headers: { 'X-Admin-Request': '1' },
        });
        if (!response.ok) return;
        await response.json();
        isVerifiedAdminSession = true;
      }
      activePlaceEditorId = String(place.id);
      if (IS_AREA_MANAGER) {
        const editor = document.getElementById('adminEditor');
        document.querySelector('#adminEditor .section-label').textContent =
          'ĐỀ XUẤT CHỈNH SỬA';
        document.querySelector('#adminEditor h2').textContent =
          'Chỉnh sửa tạm thời nội dung địa điểm';
        document.getElementById('adminEditorSave').textContent =
          'Gửi đề xuất chờ admin duyệt';
        editor.hidden = false;
        document
          .getElementById('adminEditButton')
          .setAttribute('aria-expanded', 'true');
        document.getElementById('adminEditorStatus').textContent =
          'Đang tải nội dung chỉnh sửa...';
      }
      document.getElementById('adminEditButton').hidden = false;
      await loadPlaceEditor(activePlaceEditorId);
      updateDetailMediaAddButtons();
      if (!IS_AREA_MANAGER || activeAreaManagerCanManageMedia) {
        appendSectionMediaRemoveButtons();
      }
      refreshInlineEditButtons();
      window.setTimeout(refreshInlineEditButtons, 500);
      if (IS_AREA_MANAGER) {
        document
          .getElementById('adminEditor')
          .scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (error) {
      const status = document.getElementById('adminEditorStatus');
      if (status) {
        status.classList.add('error');
        status.textContent =
          error.message ||
          (IS_AREA_MANAGER
            ? 'Không thể tải nội dung chỉnh sửa trong phạm vi được giao.'
            : 'Không thể tải nội dung chỉnh sửa địa điểm.');
      }
      if (!IS_AREA_MANAGER) {
        console.error(error);
      }
    }
  }

  function openPlaceEditorField(hints) {
    document.getElementById('adminEditor').hidden = false;
    document
      .getElementById('adminEditButton')
      .setAttribute('aria-expanded', 'true');
    const normalizedHints = hints
      .map((hint) =>
        String(hint || '')
          .trim()
          .toLowerCase(),
      )
      .filter(Boolean);
    const inputs = [
      ...document.querySelectorAll(
        '#adminEditorGroups input:not([data-media-picker]):not(:disabled), #adminEditorGroups textarea:not([data-media-picker]):not(:disabled), #adminEditorGroups select:not([data-media-picker]):not(:disabled)',
      ),
    ];
    const input = inputs.find((candidate) =>
      normalizedHints.some(
        (hint) =>
          candidate.dataset.fieldName.toLowerCase().includes(hint) ||
          String(candidate.value || '')
            .toLowerCase()
            .includes(hint) ||
          candidate.dataset.fieldName
            .toLowerCase()
            .replaceAll('_', ' ')
            .includes(hint),
      ),
    );
    if (!input) {
      const status = document.getElementById('adminEditorStatus');
      status.classList.add('error');
      status.textContent = 'Không tìm thấy ô dữ liệu tương ứng để chỉnh sửa.';
      return;
    }
    let ancestor = input.closest('details');
    while (ancestor) {
      ancestor.open = true;
      ancestor = ancestor.parentElement?.closest('details');
    }
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => input.focus(), 300);
  }

  function appendInlineEditButton(container, hints, ariaLabel) {
    if (!container || document.getElementById('adminEditButton').hidden) return;
    if (container.querySelector(':scope > .inline-detail-edit-button')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'inline-detail-edit-button';
    button.textContent = '✎';
    button.setAttribute('aria-label', ariaLabel || 'Chỉnh sửa mục này');
    button.title = ariaLabel || 'Chỉnh sửa mục này';
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openPlaceEditorField(hints);
    });
    container.append(button);
  }

  function refreshInlineEditButtons() {
    appendInlineEditButton(
      document.getElementById('detailDescription'),
      ['mo_ta_chung', 'mo_ta_chung_en'],
      'Chỉnh sửa phần giới thiệu',
    );
    document
      .querySelectorAll('#detailRichText .detail-toc-section')
      .forEach((section) => {
        const heading = section.querySelector('h3');
        const content = section.querySelector('p');
        if (heading && content) {
          appendInlineEditButton(
            section,
            [heading.textContent, content.textContent],
            `Chỉnh sửa ${heading.textContent}`,
          );
        }
      });
    document.querySelectorAll('#detailFacts .detail-fact').forEach((fact) => {
      const label = fact.querySelector('strong')?.textContent;
      const value = fact.querySelector('span')?.textContent;
      appendInlineEditButton(fact, [label, value], `Chỉnh sửa ${label}`);
    });
  }

  async function loadDetail() {
    try {
      const params = new URLSearchParams(window.location.search);
      const feed = params.get('feed');
      if (feed && Object.hasOwn(DETAIL_FEED_PATHS, feed)) {
        await loadFeedDetail(feed, params.get('record') || placeId);
        return;
      }

      const response = await fetch(window.siteApiUrl('/api/map/catalog'));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const catalog = await response.json();
      const places = Array.isArray(catalog?.places) ? catalog.places : [];
      const normalizedId = normalize(placeId);
      const requestedRecordId = normalize(params.get('record'));
      const place =
        places.find(
          (item) =>
            requestedRecordId && normalize(item.id) === requestedRecordId,
        ) ||
        places.find((item) => normalize(item.id) === normalizedId) ||
        places.find((item) => normalize(item.name) === normalizedId) ||
        places.find((item) => normalize(item.name).includes(normalizedId));

      if (!place) {
        document.getElementById('detailTitle').textContent = IS_ENGLISH
          ? 'No data found'
          : 'Không tìm thấy dữ liệu';
        setMissing(document.getElementById('detailDescription'));
        setMissing(document.getElementById('detailRichText'));
        setMissing(document.getElementById('detailVideos'));
        setMissing(document.getElementById('detailAudios'));
        return;
      }

      configureRecordButtons(place);
      void setupPlaceAdminEditor(place);

      const placeTitle = window.siteDataText(
        text(place.name),
        IS_ENGLISH
          ? 'English version not available yet'
          : 'Chưa có tên địa điểm',
      );
      set360LinkTarget(placeTitle, place.id, 'destination');
      document.title = `${placeTitle} | Atlas Nghe An`;
      document.getElementById('detailTitle').textContent = placeTitle;
      document.getElementById('detailAddress').textContent =
        window.siteDataText(
          place.address,
          IS_ENGLISH ? 'Address is not available' : 'Chưa có dữ liệu địa chỉ',
        );
      document.getElementById('detailType').textContent = window.siteDataText(
        place.type,
        place.sourceLabel ||
          (IS_ENGLISH ? 'Location information' : 'Thông tin địa điểm'),
      );
      const bestTimeSection = document.getElementById('detailBestTimeSection');
      const bestTime = text(place.bestTime);
      bestTimeSection.hidden = !bestTime;
      document.getElementById('detailBestTimeLabel').textContent = IS_ENGLISH
        ? 'BEST TIME TO VISIT'
        : 'THỜI ĐIỂM THAM QUAN ĐẸP NHẤT';
      document.getElementById('detailBestTime').textContent = bestTime;

      const selectedCoverImages = Array.isArray(place.coverImages)
        ? place.coverImages
        : [];
      const defaultImage =
        randomDestinationImage(place.images) ||
        safeUrl(place.imageUrl) ||
        defaultDetailImage(placeTitle);
      setDetailImageSlides(
        selectedCoverImages.length ? selectedCoverImages : [defaultImage],
        null,
        placeTitle,
      );

      const description = text(place.description);
      document.getElementById('detailDescription').textContent =
        window.siteDataText(
          description,
          IS_ENGLISH
            ? 'English content is not available yet.'
            : 'Chưa có dữ liệu để hiển thị',
        );

      const richParts = (place.details || [])
        .filter(
          (item) =>
            !isIntroductionTitle(item.label) &&
            ![
              normalize('Thời điểm tham quan đẹp nhất'),
              normalize('Best time to visit'),
            ].includes(normalize(item.label)),
        )
        .map((item) => (text(item.value) ? `${item.label}: ${item.value}` : ''))
        .filter(Boolean);
      const richText = document.getElementById('detailRichText');
      activeDetailContentSections = Array.isArray(place.contentSections)
        ? place.contentSections.filter(
            (section) => text(section.title) && text(section.value),
          )
        : [];
      const sections = groupContentSections(
        activeDetailContentSections.filter(
          (section) => !isIntroductionTitle(section.title),
        ),
      );
      configureJourneyAction(place);
      const toc = document.getElementById('detailToc');
      toc.replaceChildren();
      richText.innerHTML = '';
      if (sections.length) {
        sections.forEach((section, index) => {
          const sectionId = `content-${index + 1}`;
          const link = document.createElement('a');
          link.href = `#${sectionId}`;
          link.textContent = section.title;
          toc.append(link);

          const articleSection = document.createElement('article');
          articleSection.id = sectionId;
          articleSection.className = 'detail-toc-section';
          const heading = document.createElement('h3');
          heading.textContent = section.title;
          articleSection.append(heading);
          section.sections.forEach((contentSection) => {
            const paragraphs = splitContentParagraphs(contentSection.value);
            paragraphs.forEach((paragraph, paragraphIndex) => {
              const content = document.createElement('p');
              content.textContent = paragraph;
              articleSection.append(content);
              const mediaEditorSlot = document.createElement('div');
              mediaEditorSlot.className = 'detail-section-media-admin-slot';
              mediaEditorSlot.dataset.sectionKey = contentSection.key;
              mediaEditorSlot.dataset.paragraphIndex = String(paragraphIndex);
              articleSection.append(mediaEditorSlot);
              const paragraphMedia = (
                place.sectionMedia ||
                place.sectionImages ||
                []
              ).filter(
                (item) =>
                  item.sectionKey === contentSection.key &&
                  item.paragraphIndex === paragraphIndex,
              );
              appendSectionMediaGallery(
                articleSection,
                paragraphMedia,
                section.title,
              );
            });
          });
          appendInlineEditButton(
            articleSection,
            [
              ...section.sections.map((item) => item.key),
              ...section.sections.map((item) => item.value),
              heading.textContent,
            ],
            `Chỉnh sửa ${heading.textContent}`,
          );
          richText.append(articleSection);
        });
        richText.classList.remove('missing-data');
      } else if (richParts.length) {
        const articleSection = document.createElement('article');
        articleSection.className = 'detail-toc-section';
        const content = document.createElement('p');
        content.textContent = richParts.join('\n\n');
        articleSection.append(content);
        richText.append(articleSection);
        richText.classList.remove('missing-data');
      } else {
        setMissing(richText);
      }

      const facts = [
        [IS_ENGLISH ? 'Address' : 'Địa chỉ', place.address],
        [IS_ENGLISH ? 'Type' : 'Loại', place.type],
        [
          IS_ENGLISH ? 'Coordinates' : 'Tọa độ',
          place.lat != null && place.lng != null
            ? `${place.lat}, ${place.lng}`
            : null,
        ],
        [IS_ENGLISH ? 'Source' : 'Nguồn', place.sourceLabel],
      ];
      const factsContainer = document.getElementById('detailFacts');
      factsContainer.replaceChildren();
      let factCount = 0;
      facts.forEach(([label, value]) => {
        if (!text(value) && value !== 0) return;
        factCount += 1;
        const row = document.createElement('div');
        row.className = 'detail-fact';
        const heading = document.createElement('strong');
        heading.textContent = label;
        const content = document.createElement('span');
        content.textContent = text(value) || String(value);
        row.append(heading, content);
        factsContainer.append(row);
      });
      if (!factCount) setMissing(factsContainer);

      if (place.lat != null && place.lng != null) {
        const mapLink = document.getElementById('mapLink');
        mapLink.hidden = false;
        mapLink.href = `/ban-do?lat=${encodeURIComponent(place.lat)}&lng=${encodeURIComponent(place.lng)}&name=${encodeURIComponent(place.name)}`;
      }

      renderDetailMedia(place.media);
      if (
        !document.getElementById('adminEditButton').hidden &&
        (!IS_AREA_MANAGER || activeAreaManagerCanManageMedia)
      ) {
        appendSectionMediaRemoveButtons();
        refreshInlineEditButtons();
      }
      renderPendingProposalMedia();
    } catch (error) {
      document.getElementById('detailTitle').textContent = IS_ENGLISH
        ? 'Unable to load data'
        : 'Không thể tải dữ liệu';
      [
        'detailDescription',
        'detailRichText',
        'detailVideos',
        'detailAudios',
      ].forEach((id) => {
        setMissing(document.getElementById(id));
      });
      console.error(error);
    }
  }

  document.getElementById('backButton').addEventListener('click', () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = '/';
  });

  document
    .getElementById('adminEditButton')
    .addEventListener('click', async () => {
      const button = document.getElementById('adminEditButton');
      const editor = document.getElementById('adminEditor');
      editor.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      try {
        await loadPlaceEditor(activePlaceEditorId);
        editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (error) {
        const status = document.getElementById('adminEditorStatus');
        status.classList.add('error');
        status.textContent = error.message || 'Không thể mở trình chỉnh sửa.';
      }
    });
  detailAddJourneyButton.addEventListener('click', toggleActivePlaceForLater);
  document.getElementById('adminEditorClose').addEventListener('click', () => {
    document.getElementById('adminEditor').hidden = true;
    document
      .getElementById('adminEditButton')
      .setAttribute('aria-expanded', 'false');
  });
  document.getElementById('adminEditorSave').addEventListener('click', () => {
    void savePlaceEditor();
  });
  configureDetailMediaDrivePickers();

  artifactsButton.addEventListener('click', () => {
    void showRelatedRecords('artifacts');
  });
  amenitiesButton.addEventListener('click', () => {
    void showRelatedRecords('amenities');
  });
  figuresButton.addEventListener('click', () => {
    void showRelatedRecords('figures');
  });
  relatedRecordsClose.addEventListener('click', () => {
    relatedRecords.hidden = true;
    artifactsButton.setAttribute('aria-expanded', 'false');
    amenitiesButton.setAttribute('aria-expanded', 'false');
    figuresButton.setAttribute('aria-expanded', 'false');
  });

  void loadDetail();
})();
