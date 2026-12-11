(() => {
  const isEnglish = window.siteLanguage === 'en';
  const placeId = document.body.dataset.placeId || '';
  const status = document.getElementById('bestTimeDetailStatus');
  const content = document.getElementById('bestTimeDetailContent');
  const editButton = document.getElementById('bestTimeEditButton');
  const editDialog = document.getElementById('bestTimeEditDialog');
  const editForm = document.getElementById('bestTimeEditForm');
  let currentPlace = null;
  let adminMediaRecords = [];
  let isAdminSession = false;
  let routeMap = null;
  let routeTarget = null;
  let routeOrigin = null;
  let routeDrawn = false;
  const labels = isEnglish
    ? {
        title: 'Seasonal visit guide',
        loading: 'Loading seasonal information...',
        error: 'Could not load seasonal information for this destination.',
        missing: 'No seasonal recommendation was found for this destination.',
        back: 'Best time to visit',
        location: 'Location not available',
        bestTime: 'Best time to visit',
        introduction: 'About this destination',
        introductionKicker: 'INTRODUCTION',
        description: 'Seasonal description',
        descriptionKicker: 'SEASONAL DESCRIPTION',
        photoSpots: 'Best photo spots',
        activities: 'Seasonal activities',
        weather: 'Weather notes',
        destination: 'VISITOR INFORMATION',
        destinationDescription: 'Visitor information',
        map: 'Open map directions',
        directions: 'Directions',
        mapLoading: 'Loading the mini-map...',
        locationLoading: 'Getting your location...',
        routeLoading: 'Calculating the route...',
        locationDenied: 'Allow location access to show directions.',
        locationUnavailable: 'Unable to get your current location.',
        routeError: 'Unable to calculate the route.',
        edit: 'Edit seasonal content',
        addImage: 'Add image at paragraph end',
        addImageLabel: 'Select images from this destination',
        noImages: 'No unassigned images are available for this destination.',
        addImageAction: 'Add selected images',
        removeImage: 'Remove image from this paragraph',
        storyKicker: 'DESTINATION HIGHLIGHTS',
        storyTitle: 'Stories & highlights',
        history: 'A story through time',
        highlight: 'What makes it special',
        galleryKicker: 'COLORS OF NGHE AN',
        galleryTitle: 'Moments at this destination',
        galleryImage: 'Destination photo',
      }
    : {
        title: 'Thông tin mùa tham quan',
        loading: 'Đang tải thông tin mùa tham quan...',
        error: 'Không thể tải thông tin mùa tham quan cho địa điểm này.',
        missing: 'Địa điểm này chưa có gợi ý mùa tham quan.',
        back: 'Mùa tham quan',
        location: 'Chưa có thông tin khu vực',
        bestTime: 'Thời điểm tham quan đẹp nhất',
        introduction: 'Giới thiệu địa điểm',
        introductionKicker: 'GIỚI THIỆU',
        description: 'Mô tả mùa tham quan',
        descriptionKicker: 'MÔ TẢ MÙA THAM QUAN',
        photoSpots: 'Điểm chụp ảnh đẹp',
        activities: 'Hoạt động theo mùa',
        weather: 'Lưu ý thời tiết',
        destination: 'THÔNG TIN THAM QUAN',
        destinationDescription: 'Thông tin tham quan',
        map: 'Mở chỉ đường trên bản đồ',
        directions: 'Chỉ đường',
        mapLoading: 'Đang tải bản đồ nhỏ...',
        locationLoading: 'Đang xác định vị trí của bạn...',
        routeLoading: 'Đang tính tuyến đường...',
        locationDenied: 'Hãy cấp quyền vị trí để xem chỉ đường.',
        locationUnavailable: 'Không lấy được vị trí hiện tại.',
        routeError: 'Không thể tính tuyến đường.',
        edit: 'Chỉnh sửa nội dung mùa',
        addImage: 'Thêm ảnh cuối đoạn',
        addImageLabel: 'Chọn ảnh trong thư viện của địa điểm',
        noImages: 'Không còn ảnh chưa gắn trong thư viện địa điểm.',
        addImageAction: 'Thêm ảnh đã chọn',
        removeImage: 'Gỡ ảnh khỏi đoạn này',
        storyKicker: 'DẤU ẤN ĐIỂM ĐẾN',
        storyTitle: 'Câu chuyện & giá trị nổi bật',
        history: 'Câu chuyện lịch sử',
        highlight: 'Giá trị nổi bật',
        galleryKicker: 'SẮC MÀU XỨ NGHỆ',
        galleryTitle: 'Khoảnh khắc tại điểm đến',
        galleryImage: 'Ảnh điểm đến',
      };

  function text(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function safeImageUrl(value) {
    if (!text(value)) return null;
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

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function normalize(value) {
    return text(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .toLocaleLowerCase('vi')
      .replace(/[^a-z0-9]+/gu, ' ')
      .trim();
  }

  function contentSections(place) {
    return Array.isArray(place.contentSections)
      ? place.contentSections.filter(
          (item) =>
            item &&
            text(item.title) &&
            text(item.value) &&
            typeof item.value === 'string',
        )
      : [];
  }

  function findContentSection(place, keys, titleTerms = []) {
    const keySet = new Set(keys.map(normalize));
    const normalizedTerms = titleTerms.map(normalize);
    return contentSections(place).find((item) => {
      const key = normalize(item.key);
      const title = normalize(item.title);
      return (
        keySet.has(key) ||
        normalizedTerms.some((term) => title.includes(term))
      );
    });
  }

  function recordValue(record, name) {
    return record?.fields?.find((field) => field.name === name)?.value;
  }

  function mediaUrl(value) {
    if (!text(value)) return null;
    try {
      const url = new URL(value, window.location.origin);
      if (url.hostname === 'drive.google.com' && url.protocol === 'https:') {
        const fileId =
          url.pathname.match(/(?:^|\/)file\/d\/([A-Za-z0-9_-]+)/u)?.[1] ||
          url.searchParams.get('id');
        return fileId && /^[A-Za-z0-9_-]{10,200}$/u.test(fileId)
          ? new URL(
              `/api/media/drive/${encodeURIComponent(fileId)}`,
              window.location.origin,
            ).href
          : null;
      }
      return safeImageUrl(value);
    } catch {
      return null;
    }
  }

  function setAdminNotice(message, isError = false) {
    const notice = document.getElementById('bestTimeAdminNotice');
    if (!notice) return;
    notice.textContent = message;
    notice.classList.toggle('is-error', isError);
  }

  function sectionMedia(place, key, paragraphIndex) {
    return (Array.isArray(place.sectionMedia) ? place.sectionMedia : []).filter(
      (item) =>
        item &&
        item.sectionKey === key &&
        item.paragraphIndex === paragraphIndex &&
        ['image', 'video'].includes(item.type) &&
        safeImageUrl(item.url),
    );
  }

  async function removeParagraphMedia(mediaId, button) {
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
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Không thể gỡ ảnh khỏi đoạn này.',
        );
      }
      setAdminNotice(
        isEnglish
          ? 'Image removed from this paragraph. The source remains in Media.'
          : 'Đã gỡ ảnh khỏi đoạn văn; ảnh gốc vẫn còn trong thư viện Media.',
      );
      await loadPlace();
    } catch (error) {
      button.disabled = false;
      setAdminNotice(
        error instanceof Error ? error.message : 'Không thể gỡ ảnh khỏi đoạn này.',
        true,
      );
    }
  }

  function renderParagraphMedia(container, place, key, paragraphIndex, title) {
    const items = sectionMedia(place, key, paragraphIndex);
    if (!items.length && !isAdminSession) return;
    const gallery = document.createElement('div');
    gallery.className = 'best-time-paragraph-media';
    for (const item of items) {
      const url = safeImageUrl(item.url);
      if (!url) continue;
      const figure = document.createElement('figure');
      if (item.type === 'video') {
        const video = document.createElement('video');
        video.src = url;
        video.controls = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.setAttribute('aria-label', `${title} video`);
        figure.append(video);
      } else {
        const image = document.createElement('img');
        image.src = url;
        image.alt = title;
        image.loading = 'lazy';
        image.decoding = 'async';
        figure.append(image);
      }
      if (isAdminSession && item.id !== undefined) {
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'best-time-paragraph-media-remove';
        removeButton.textContent = '×';
        removeButton.setAttribute('aria-label', labels.removeImage);
        removeButton.addEventListener('click', () => {
          void removeParagraphMedia(item.id, removeButton);
        });
        figure.append(removeButton);
      }
      gallery.append(figure);
    }
    if (gallery.childElementCount) {
      gallery.dataset.count = String(gallery.childElementCount);
      container.append(gallery);
    }
    if (isAdminSession) {
      container.append(
        createParagraphMediaEditor(place, key, paragraphIndex, title),
      );
    }
  }

  async function addParagraphMedia(
    place,
    key,
    paragraphIndex,
    title,
    selectedRecords,
    button,
    localStatus,
  ) {
    const targetId = Number(place.id);
    if (!Number.isSafeInteger(targetId) || targetId < 1) {
      throw new Error('Mã địa điểm không hợp lệ.');
    }
    const selected = [...selectedRecords];
    if (!selected.length) {
      throw new Error('Hãy chọn ít nhất một ảnh.');
    }
    button.disabled = true;
    localStatus.textContent = isEnglish ? 'Adding image...' : 'Đang thêm ảnh...';
    localStatus.classList.remove('is-error');
    try {
      for (const record of selected) {
        const fileUrl =
          recordValue(record, 'duong_dan_file') ||
          recordValue(record, 'duong_dan_local');
        if (
          !record?.key?.id ||
          recordValue(record, 'loai_media') !== 'image' ||
          !mediaUrl(fileUrl)
        ) {
          throw new Error('Ảnh đã chọn không hợp lệ.');
        }
        const response = await fetch('/api/media', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({
            targetType: 'destination',
            targetId,
            loai_media: 'image',
            tieu_de: `[detail-section:${key}:p${paragraphIndex}] ${title}`,
            mo_ta: title,
            duong_dan_file: fileUrl,
            ...(recordValue(record, 'duong_dan_local')
              ? { duong_dan_local: recordValue(record, 'duong_dan_local') }
              : {}),
            anh_360: false,
            trang_thai: true,
          }),
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(
            Array.isArray(result.message)
              ? result.message.join(', ')
              : result.message || 'Không thể thêm ảnh vào đoạn.',
          );
        }
      }
      localStatus.textContent = isEnglish
        ? 'Image added to the end of the paragraph.'
        : 'Đã thêm ảnh ở cuối đoạn văn.';
      setAdminNotice(localStatus.textContent);
      await loadPlace();
    } catch (error) {
      button.disabled = false;
      localStatus.textContent =
        error instanceof Error ? error.message : 'Không thể thêm ảnh vào đoạn.';
      localStatus.classList.add('is-error');
      setAdminNotice(localStatus.textContent, true);
    }
  }

  function createParagraphMediaEditor(place, key, paragraphIndex, title) {
    const details = document.createElement('details');
    details.className = 'best-time-paragraph-media-editor';
    const summary = document.createElement('summary');
    summary.textContent = labels.addImage;
    details.append(summary);

    const controls = document.createElement('div');
    controls.className = 'best-time-paragraph-media-editor-controls';
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder = isEnglish ? 'Search images...' : 'Tìm ảnh...';
    search.setAttribute('aria-label', isEnglish ? 'Search images' : 'Tìm ảnh');
    const select = document.createElement('select');
    select.multiple = true;
    select.setAttribute('aria-label', labels.addImageLabel);
    const attachedIds = new Set(
      (Array.isArray(place.sectionMedia) ? place.sectionMedia : []).map(
        (item) => String(item.id),
      ),
    );
    const available = adminMediaRecords.filter((record) => {
      const id = record?.key?.id;
      const fileUrl =
        recordValue(record, 'duong_dan_file') ||
        recordValue(record, 'duong_dan_local');
      return (
        id !== undefined &&
        id !== null &&
        !attachedIds.has(String(id)) &&
        recordValue(record, 'loai_media') === 'image' &&
        recordValue(record, 'anh_360') !== true &&
        recordValue(record, 'trang_thai') !== false &&
        !String(recordValue(record, 'tieu_de') || '').startsWith(
          '[detail-section:',
        ) &&
        mediaUrl(fileUrl)
      );
    });
    for (const record of available) {
      const option = document.createElement('option');
      option.value = String(record.key.id);
      option.textContent =
        text(recordValue(record, 'tieu_de')) || `Ảnh #${record.key.id}`;
      option.dataset.searchText = option.textContent.toLocaleLowerCase(
        isEnglish ? 'en' : 'vi',
      );
      select.append(option);
    }
    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.textContent = labels.addImageAction;
    addButton.disabled = available.length === 0;
    const localStatus = document.createElement('p');
    localStatus.className = 'best-time-paragraph-media-status';
    localStatus.setAttribute('role', 'status');
    if (!available.length) {
      localStatus.textContent = labels.noImages;
    }
    search.addEventListener('input', () => {
      const query = search.value.trim().toLocaleLowerCase(
        isEnglish ? 'en' : 'vi',
      );
      for (const option of select.options) {
        option.hidden = !option.dataset.searchText.includes(query);
      }
    });
    addButton.addEventListener('click', () => {
      const selectedIds = new Set(
        [...select.selectedOptions].map((option) => option.value),
      );
      const selectedRecords = available.filter((record) =>
        selectedIds.has(String(record.key.id)),
      );
      void addParagraphMedia(
        place,
        key,
        paragraphIndex,
        title,
        selectedRecords,
        addButton,
        localStatus,
      );
    });
    controls.append(select, addButton);
    details.append(search, controls, localStatus);
    return details;
  }

  function appendParagraphs(container, value, key, title, place) {
    const paragraphs = String(value || '')
      .replace(/\r\n?/gu, '\n')
      .split(/\n+/u)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
    paragraphs.forEach((paragraph, paragraphIndex) => {
      const copy = document.createElement('p');
      copy.className = 'best-time-paragraph';
      copy.textContent = paragraph;
      container.append(copy);
      renderParagraphMedia(container, place, key, paragraphIndex, title);
    });
  }

  function renderDestinationContent(place) {
    const section = document.getElementById('bestTimeDestinationSection');
    const sectionsElement = document.getElementById(
      'bestTimeDestinationSections',
    );
    const definitions = [
      {
        title: isEnglish ? 'Opening hours' : 'Giờ hoạt động',
        keys: ['gio_hoat_dong', 'thoi_gian_mo_cua'],
      },
      {
        title: isEnglish ? 'Visit duration' : 'Thời gian tham quan',
        keys: [
          'thoi_luong_tham_quan_trung_binh',
          'thoi_gian_tham_quan_tb',
        ],
      },
      {
        title: isEnglish ? 'Accessibility' : 'Tiếp cận người khuyết tật',
        keys: ['tiep_can_khuyet_tat'],
      },
      {
        title: isEnglish ? 'Recommendations' : 'Khuyến cáo',
        keys: ['khuyen_cao'],
      },
      {
        title: isEnglish ? 'Safety information' : 'Lưu ý an toàn',
        keys: ['luu_y_an_toan'],
      },
      {
        title: isEnglish ? 'Admission' : 'Giá vé',
        keys: ['gia_ve', 'gia_ve_rieng'],
      },
      {
        title: isEnglish ? 'Tourism value' : 'Giá trị du lịch',
        keys: ['gia_tri_du_lich'],
      },
      {
        title: isEnglish ? 'Ecological characteristics' : 'Đặc điểm sinh thái',
        keys: ['dac_diem_sinh_thai'],
      },
    ];
    const entries = contentSections(place);
    sectionsElement.replaceChildren();
    for (const definition of definitions) {
      const matchingEntries = entries.filter((item) =>
        definition.keys.includes(normalize(item.key)),
      );
      if (!matchingEntries.length) continue;
      const article = document.createElement('article');
      article.className = 'best-time-destination-subsection';
      const heading = document.createElement('h3');
      heading.textContent = definition.title;
      article.append(heading);
      const seenValues = new Set();
      for (const item of matchingEntries) {
        if (seenValues.has(text(item.value))) continue;
        seenValues.add(text(item.value));
        appendParagraphs(
          article,
          item.value,
          item.key,
          definition.title,
          place,
        );
      }
      sectionsElement.append(article);
    }

    section.hidden = sectionsElement.childElementCount === 0;
  }

  function renderStory(place) {
    const section = document.getElementById('bestTimeStorySection');
    const container = document.getElementById('bestTimeStory');
    const details = Array.isArray(place.details) ? place.details : [];
    const sections = contentSections(place);
    const definitions = [
      {
        title: labels.history,
        terms: ['lich su', 'history'],
        keys: ['lich_su', 'history'],
      },
      {
        title: labels.highlight,
        terms: ['gia tri noi bat', 'highlight', 'tourism value'],
        keys: ['gia_tri_noi_bat', 'highlight', 'gia_tri_du_lich'],
      },
    ];
    container.replaceChildren();
    for (const definition of definitions) {
      const detail = details.find((item) =>
        definition.terms.some((term) => normalize(item?.label).includes(term)),
      );
      const content = sections.find((item) =>
        definition.keys.includes(normalize(item.key)),
      );
      const value = text(detail?.value) || text(content?.value);
      if (!value) continue;

      const article = document.createElement('article');
      article.className = 'best-time-story-card';
      const heading = document.createElement('h3');
      heading.textContent = definition.title;
      const copy = document.createElement('p');
      copy.textContent = value;
      article.append(heading, copy);
      container.append(article);
    }
    section.hidden = container.childElementCount === 0;
  }

  function renderGallery(place, name) {
    const section = document.getElementById('bestTimeGallerySection');
    const gallery = document.getElementById('bestTimeGallery');
    const heroImage = safeImageUrl(place.imageUrl);
    const images = Array.isArray(place.images) ? place.images : [];
    const urls = [...new Set(images.map(safeImageUrl).filter(Boolean))]
      .filter((url) => url !== heroImage)
      .slice(0, 8);
    gallery.replaceChildren();
    for (const [index, url] of urls.entries()) {
      const figure = document.createElement('figure');
      figure.className = 'best-time-gallery-item';
      const image = document.createElement('img');
      image.src = url;
      image.alt = `${labels.galleryImage} ${index + 1} — ${name}`;
      image.loading = 'lazy';
      image.decoding = 'async';
      figure.append(image);
      gallery.append(figure);
    }
    section.hidden = gallery.childElementCount === 0;
  }

  function renderSeasonalField(sectionId, valueId, value, key, title, place) {
    const section = document.getElementById(sectionId);
    const contentElement = document.getElementById(valueId);
    const paragraphs = String(value || '')
      .replace(/\r\n?/gu, '\n')
      .split(/\n+/u)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
    contentElement.replaceChildren();
    section.hidden = paragraphs.length === 0;
    if (paragraphs.length) {
      appendParagraphs(contentElement, value, key, title, place);
    }
  }

  function setMapLink(place, name) {
    const link = document.getElementById('bestTimeMapLink');
    const coordinates = placeCoordinates(place);
    if (!coordinates) {
      link.hidden = true;
      return;
    }

    link.href = `/ban-do?lat=${encodeURIComponent(coordinates.lat)}&lng=${encodeURIComponent(coordinates.lng)}&name=${encodeURIComponent(name)}`;
    link.hidden = false;
  }

  async function responseError(response, fallback) {
    const result = await response.json().catch(() => ({}));
    return new Error(
      Array.isArray(result.message)
        ? result.message.join(', ')
        : result.message || fallback,
    );
  }

  async function setupAdmin(place) {
    if (!editButton || !/^\d+$/u.test(String(place.id))) return;
    try {
      const sessionResponse = await fetch('/api/admin/session', {
        headers: { 'X-Admin-Request': '1' },
      });
      if (!sessionResponse.ok) return;
      await sessionResponse.json();
      isAdminSession = true;
      editButton.hidden = false;

      const editorResponse = await fetch(
        `/api/admin/places/${encodeURIComponent(place.id)}/editor`,
        { headers: { 'X-Admin-Request': '1' } },
      );
      if (!editorResponse.ok) {
        throw await responseError(
          editorResponse,
          'Không thể tải thư viện ảnh của địa điểm.',
        );
      }
      const editor = await editorResponse.json();
      adminMediaRecords = (editor.groups || [])
        .flatMap((group) => group.records || [])
        .filter((record) => record.tableName === 'media');
    } catch (error) {
      console.error('Không thể tải công cụ quản trị mùa tham quan:', error);
      setAdminNotice(
        error instanceof Error
          ? error.message
          : 'Không thể tải dữ liệu quản trị.',
        true,
      );
    }
  }

  function openEditDialog(place) {
    if (!editDialog || !editForm) return;
    document.getElementById('bestTimeEditPlaceName').textContent =
      text(place.name);
    document.getElementById('bestTimeEditValue').value = text(place.bestTime);
    document.getElementById('bestTimeEditDescription').value = text(
      place.seasonDescription,
    );
    document.getElementById('bestTimeEditPhotoSpots').value = text(
      place.photoSpots ||
        findContentSection(
          place,
          ['diem_chup_anh_dep', 'diem_check_in', 'photo_spots'],
          ['photo spots', 'check in'],
        )?.value,
    );
    document.getElementById('bestTimeEditActivities').value = text(
      place.seasonalActivities,
    );
    document.getElementById('bestTimeEditWeather').value = text(
      place.weatherNotes,
    );
    const editStatus = document.getElementById('bestTimeEditStatus');
    editStatus.textContent = '';
    editStatus.classList.remove('is-error');
    editDialog.showModal();
  }

  async function saveSeasonalContent(event) {
    event.preventDefault();
    if (!currentPlace || !editForm) return;
    const saveButton = document.getElementById('bestTimeEditSave');
    const editStatus = document.getElementById('bestTimeEditStatus');
    const bestTime = text(document.getElementById('bestTimeEditValue').value);
    if (!bestTime) {
      editStatus.textContent = isEnglish
        ? 'Enter the best time to visit.'
        : 'Hãy nhập thời điểm tham quan đẹp nhất.';
      editStatus.classList.add('is-error');
      return;
    }

    saveButton.disabled = true;
    editStatus.textContent = isEnglish ? 'Saving...' : 'Đang lưu...';
    editStatus.classList.remove('is-error');
    try {
      const response = await fetch(
        `/api/admin/tourism/best-times/${encodeURIComponent(currentPlace.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({
            bestTime,
            description: text(
              document.getElementById('bestTimeEditDescription').value,
            ),
            photoSpots: text(
              document.getElementById('bestTimeEditPhotoSpots').value,
            ),
            seasonalActivities: text(
              document.getElementById('bestTimeEditActivities').value,
            ),
            weatherNotes: text(
              document.getElementById('bestTimeEditWeather').value,
            ),
          }),
        },
      );
      if (!response.ok) {
        throw await responseError(
          response,
          'Không thể lưu nội dung mùa tham quan.',
        );
      }
      editDialog.close();
      setAdminNotice(
        isEnglish ? 'Seasonal content saved.' : 'Đã lưu nội dung mùa tham quan.',
      );
      await loadPlace();
    } catch (error) {
      editStatus.textContent =
        error instanceof Error
          ? error.message
          : 'Không thể lưu nội dung mùa tham quan.';
      editStatus.classList.add('is-error');
    } finally {
      saveButton.disabled = false;
    }
  }

  function placeCoordinates(place) {
    const latitude = Number(place.lat);
    const longitude = Number(place.lng);
    if (
      place.lat === null ||
      place.lat === undefined ||
      place.lng === null ||
      place.lng === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return null;
    }
    return { lat: latitude, lng: longitude };
  }

  function initializeDirectionsMap(place, name) {
    const directionsButton = document.getElementById(
      'bestTimeDirectionsButton',
    );
    const panel = document.getElementById('bestTimeDirectionsPanel');
    const mapElement = document.getElementById('bestTimeDirectionsMap');
    const routeStatus = document.getElementById('bestTimeDirectionsStatus');
    const stepsList = document.getElementById('bestTimeDirectionsSteps');
    const destination = placeCoordinates(place);
    if (!directionsButton || !panel || !destination) return;

    routeTarget = destination;
    directionsButton.hidden = false;
    directionsButton.textContent = labels.directions;
    directionsButton.onclick = () => {
      panel.hidden = !panel.hidden;
      directionsButton.setAttribute('aria-expanded', String(!panel.hidden));
      if (panel.hidden) return;
      if (!window.L) {
        routeStatus.textContent = isEnglish
          ? 'The mini-map could not be loaded.'
          : 'Không tải được thư viện bản đồ nhỏ.';
        return;
      }
      if (!routeMap) {
        routeMap = window.L.map(mapElement, { scrollWheelZoom: false });
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(routeMap);
        window.L.marker([destination.lat, destination.lng])
          .addTo(routeMap)
          .bindPopup(name)
          .openPopup();
        routeMap.setView([destination.lat, destination.lng], 14);
        window.setTimeout(() => routeMap?.invalidateSize(), 0);
      } else {
        window.setTimeout(() => routeMap?.invalidateSize(), 0);
      }
      if (routeOrigin) {
        void drawDirectionsRoute(routeOrigin, routeStatus, stepsList);
        return;
      }
      if (!navigator.geolocation) {
        routeStatus.textContent = isEnglish
          ? 'This browser does not support location access.'
          : 'Trình duyệt không hỗ trợ xác định vị trí.';
        return;
      }
      routeStatus.textContent = labels.locationLoading;
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          routeOrigin = { lat: coords.latitude, lng: coords.longitude };
          window.L.marker([routeOrigin.lat, routeOrigin.lng])
            .addTo(routeMap)
            .bindPopup(isEnglish ? 'Your location' : 'Vị trí của bạn');
          void drawDirectionsRoute(routeOrigin, routeStatus, stepsList);
        },
        (error) => {
          routeStatus.textContent =
            error.code === 1
              ? labels.locationDenied
              : labels.locationUnavailable;
        },
        { enableHighAccuracy: true, maximumAge: 60000, timeout: 12000 },
      );
    };
  }

  async function drawDirectionsRoute(origin, routeStatus, stepsList) {
    if (!routeTarget || routeDrawn) return;
    routeStatus.textContent = labels.routeLoading;
    stepsList.replaceChildren();
    try {
      const response = await fetch(window.siteApiUrl('/api/map/route'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points: [origin, routeTarget],
          profile: 'driving',
        }),
      });
      if (!response.ok) {
        throw await responseError(response, labels.routeError);
      }
      const result = await response.json();
      if (
        !Array.isArray(result.coordinates) ||
        result.coordinates.length < 2 ||
        !Number.isFinite(result.distanceMeters) ||
        !Number.isFinite(result.durationSeconds)
      ) {
        throw new Error(
          isEnglish
            ? 'The route service returned invalid data.'
            : 'Dữ liệu tuyến đường trả về không hợp lệ.',
        );
      }
      const coordinates = result.coordinates.map(([lng, lat]) => {
        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          lat < -90 ||
          lat > 90 ||
          lng < -180 ||
          lng > 180
        ) {
          throw new Error(
            isEnglish
              ? 'The route contains invalid coordinates.'
              : 'Tuyến đường có tọa độ không hợp lệ.',
          );
        }
        return [lat, lng];
      });
      const routeLine = window.L.polyline(coordinates, {
        color: '#14836e',
        weight: 5,
      }).addTo(routeMap);
      routeMap.fitBounds(routeLine.getBounds(), { padding: [24, 24] });
      const distance = new Intl.NumberFormat(
        isEnglish ? 'en-US' : 'vi-VN',
        { maximumFractionDigits: 1 },
      ).format(result.distanceMeters / 1000);
      const duration = Math.max(1, Math.ceil(result.durationSeconds / 60));
      routeStatus.textContent = isEnglish
        ? `${distance} km · about ${duration} min by road`
        : `${distance} km · khoảng ${duration} phút đường bộ`;
      for (const step of Array.isArray(result.steps) ? result.steps : []) {
        if (typeof step.instruction !== 'string' || !step.instruction.trim()) {
          continue;
        }
        const item = document.createElement('li');
        item.textContent = step.instruction;
        stepsList.append(item);
      }
      routeDrawn = true;
    } catch (error) {
      routeStatus.textContent =
        error instanceof Error ? error.message : labels.routeError;
    }
  }

  function updateLabels() {
    document.title = `${labels.title} | Du lịch Nghệ An`;
    const backLink = document.getElementById('bestTimeBackLink');
    backLink.setAttribute('aria-label', labels.back);
    backLink.title = labels.back;
    setText('bestTimeDetailLabel', labels.bestTime);
    setText('bestTimeIntroductionTitle', labels.introduction);
    setText('bestTimeIntroductionKicker', labels.introductionKicker);
    setText('bestTimeDescriptionTitle', labels.description);
    setText('bestTimeDescriptionKicker', labels.descriptionKicker);
    setText('bestTimePhotoSpotsTitle', labels.photoSpots);
    setText('bestTimeActivitiesTitle', labels.activities);
    setText('bestTimeWeatherTitle', labels.weather);
    setText('bestTimeDestinationTitle', labels.destinationDescription);
    setText('bestTimeDestinationKicker', labels.destination);
    setText('bestTimeStoryKicker', labels.storyKicker);
    setText('bestTimeStoryTitle', labels.storyTitle);
    setText('bestTimeGalleryKicker', labels.galleryKicker);
    setText('bestTimeGalleryTitle', labels.galleryTitle);
    document.getElementById('bestTimeMapLink').textContent = labels.map;
    if (editButton) editButton.textContent = labels.edit;
    const directionsMap = document.getElementById('bestTimeDirectionsMap');
    if (directionsMap) {
      directionsMap.setAttribute(
        'aria-label',
        isEnglish ? 'Mini-map directions' : 'Bản đồ nhỏ chỉ đường',
      );
    }
  }

  async function loadPlace() {
    status.textContent = labels.loading;
    try {
      const response = await fetch(window.siteApiUrl('/api/map/places'));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const places = await response.json();
      if (!Array.isArray(places)) {
        throw new Error('Dữ liệu địa điểm không hợp lệ.');
      }
      const place = places.find(
        (item) =>
          item &&
          item.source === 'database' &&
          item.group === 'destinations' &&
          String(item.id) === String(placeId),
      );
      if (!place || !text(place.bestTime)) {
        status.textContent = labels.missing;
        return;
      }

      currentPlace = place;
      await setupAdmin(place);
      const name = text(place.name) || labels.title;
      setText('bestTimeDetailTitle', name);
      setText(
        'bestTimeBreadcrumbName',
        name,
      );
      setText('bestTimeDetailType', text(place.type));
      setText('bestTimeDetailAddress', text(place.address) || labels.location);
      setText('bestTimeDetailSummary', text(place.bestTime));
      setMapLink(place, name);
      initializeDirectionsMap(place, name);
      renderStory(place);
      renderGallery(place, name);
      renderSeasonalField(
        'bestTimeIntroductionSection',
        'bestTimeIntroduction',
        text(place.description) ||
          findContentSection(
            place,
            ['mo_ta_chung', 'noi_dung_tong_hop'],
            ['introduction', 'overview'],
          )?.value,
        'destination_introduction',
        labels.introduction,
        place,
      );
      renderSeasonalField(
        'bestTimeDescriptionSection',
        'bestTimeDescription',
        place.seasonDescription,
        'season_description',
        labels.description,
        place,
      );
      renderDestinationContent(place);

      const heroImage = safeImageUrl(place.imageUrl);
      const heroImageElement = document.getElementById('bestTimeDetailImage');
      if (heroImage) {
        heroImageElement.src = heroImage;
        heroImageElement.alt = name;
      } else {
        heroImageElement.hidden = true;
      }

      renderSeasonalField(
        'bestTimePhotoSpotsSection',
        'bestTimePhotoSpots',
        text(place.photoSpots) ||
          findContentSection(
            place,
            ['diem_chup_anh_dep', 'diem_check_in', 'photo_spots'],
            ['photo spots', 'check in'],
          )?.value,
        'season_photo_spots',
        labels.photoSpots,
        place,
      );
      renderSeasonalField(
        'bestTimeActivitiesSection',
        'bestTimeActivities',
        place.seasonalActivities,
        'seasonal_activities',
        labels.activities,
        place,
      );
      renderSeasonalField(
        'bestTimeWeatherSection',
        'bestTimeWeather',
        place.weatherNotes,
        'season_weather_notes',
        labels.weather,
        place,
      );
      document.title = `${name} — ${labels.title} | Du lịch Nghệ An`;
      status.textContent = '';
      content.hidden = false;
    } catch (error) {
      console.error(error);
      status.textContent = labels.error;
      status.classList.add('is-error');
    }
  }

  if (editButton) {
    editButton.addEventListener('click', () => {
      if (currentPlace) openEditDialog(currentPlace);
    });
    document
      .getElementById('bestTimeEditClose')
      .addEventListener('click', () => editDialog.close());
    document
      .getElementById('bestTimeEditCancel')
      .addEventListener('click', () => editDialog.close());
    editForm.addEventListener('submit', (event) => {
      void saveSeasonalContent(event);
    });
  }

  updateLabels();
  void loadPlace();
})();
