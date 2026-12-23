const proposalId = document.body.dataset.proposalId;
const restoreMode =
  new URLSearchParams(window.location.search).get('mode') === 'restore';
const notice = document.querySelector('#reviewNotice');
const contentRoot = document.querySelector('#reviewContentSections');
const actionFeedback = document.querySelector('#reviewActionFeedback');
const pendingItems = [];
const restoreSelectionInputs = [];
let canReview = false;

function setActionFeedback(message, isError = false) {
  actionFeedback.textContent = message;
  actionFeedback.classList.toggle('is-error', isError);
  actionFeedback.hidden = false;
}

function text(value) {
  if (value === null || value === undefined || value === '') return '—';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

function safeMediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, window.location.origin);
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
        return new URL(
          `/api/media/drive/${encodeURIComponent(fileId)}`,
          window.location.origin,
        ).href;
      }
      return null;
    }
    return ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function setNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('is-error', isError);
}

function makeParagraph(value, className = '') {
  const paragraph = document.createElement('p');
  if (className) paragraph.className = className;
  paragraph.textContent = text(value);
  return paragraph;
}

function addSelection(parent, key, labelText) {
  if (!canReview) return;
  const keys = Array.isArray(key) ? key : [key];
  const label = document.createElement('label');
  label.className = 'manager-review-approval';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = true;
  input.dataset.selectionKeys = JSON.stringify(keys);
  const caption = document.createElement('span');
  caption.textContent = labelText;
  label.append(input, caption);
  parent.append(label);
  pendingItems.push(input);
  input.addEventListener('change', updateSelectionCount);
}

function updateSelectionCount() {
  const selectedCount = pendingItems.filter((input) => input.checked).length;
  document.querySelector('#reviewSelectionCount').textContent =
    `Đã chọn ${selectedCount}/${pendingItems.length} mục. Mục bỏ chọn vẫn tiếp tục chờ duyệt.`;
  const selectAll = document.querySelector('#reviewSelectAll');
  selectAll.checked = selectedCount === pendingItems.length;
  selectAll.indeterminate =
    selectedCount > 0 && selectedCount < pendingItems.length;
}

function addChange(
  parent,
  update,
  fieldName,
  value,
  beforeValue,
  selectionKey,
) {
  const item = document.createElement('article');
  item.className = 'manager-review-change manager-review-inline-change';
  if (update.tableName === 'media' && fieldName === 'duong_dan_file') {
    markMediaReviewTarget(item);
  }
  const heading = document.createElement('div');
  heading.className = 'manager-review-change-heading';
  const title = document.createElement('h3');
  title.textContent = update.labels?.[fieldName] || fieldName;
  heading.append(title);
  addSelection(heading, selectionKey, 'Đồng ý thay đổi này');

  const current = document.createElement('div');
  current.className = 'manager-review-current';
  current.append(makeParagraph('Nội dung hiện tại', 'manager-review-caption'));
  current.append(makeParagraph(beforeValue));
  const proposed = document.createElement('div');
  proposed.className = 'manager-review-proposed';
  proposed.append(makeParagraph('Nội dung đề xuất', 'manager-review-caption'));
  proposed.append(makeParagraph(value));

  if (update.tableName === 'media' && fieldName === 'duong_dan_file') {
    appendMediaPreview(
      current,
      beforeValue,
      update.before?.loai_media,
      'Ảnh/media hiện tại',
    );
    appendMediaPreview(
      proposed,
      value,
      update.values?.loai_media || update.before?.loai_media,
      'Ảnh/media đề xuất',
    );
  }
  item.append(heading, current, proposed);
  parent.append(item);
}

function appendMediaPreview(parent, source, typeValue, label) {
  const url = safeMediaUrl(source);
  if (!url) {
    parent.append(
      makeParagraph(
        `${label}: chưa có đường dẫn xem trước.`,
        'manager-review-media-unavailable',
      ),
    );
    return;
  }
  const type = String(typeValue || '').toLowerCase();
  let media;
  if (type === 'video') {
    media = document.createElement('video');
    media.controls = true;
    media.preload = 'metadata';
  } else if (type === 'audio') {
    media = document.createElement('audio');
    media.controls = true;
    media.preload = 'none';
  } else {
    media = document.createElement('img');
    media.alt = label;
    media.loading = 'lazy';
  }
  media.src = url;
  media.classList.add('manager-review-media-preview');
  media.addEventListener(
    'error',
    () => {
      media.replaceWith(
        makeParagraph(
          `${label}: không tải được media.`,
          'manager-review-media-unavailable',
        ),
      );
    },
    { once: true },
  );
  parent.append(media);
}

function addRestoreSelection(parent, index) {
  const label = document.createElement('label');
  label.className = 'manager-review-approval';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = false;
  input.dataset.restoreIndex = String(index);
  const caption = document.createElement('span');
  caption.textContent = 'Tích để hoàn tác mục này';
  label.append(input, caption);
  parent.append(label);
  restoreSelectionInputs.push(input);
  input.addEventListener('change', () => {
    parent
      .closest('.manager-review-restore-item')
      ?.classList.toggle('is-selected', input.checked);
    updateRestoreSelectionCount();
  });
}

function updateRestoreSelectionCount() {
  const selectedCount = restoreSelectionInputs.filter(
    (input) => input.checked,
  ).length;
  document.querySelector('#reviewRestoreSelectionCount').textContent =
    `Đã chọn ${selectedCount}/${restoreSelectionInputs.length} mục.`;
  const selectAll = document.querySelector('#reviewRestoreSelectAll');
  selectAll.checked =
    selectedCount > 0 && selectedCount === restoreSelectionInputs.length;
  selectAll.indeterminate =
    selectedCount > 0 && selectedCount < restoreSelectionInputs.length;
  document.querySelector('#reviewRestoreButton').disabled = selectedCount === 0;
}

function addRestoreComparison(parent, label, value, typeValue) {
  const section = document.createElement('div');
  section.className = 'manager-review-restore-value';
  section.append(makeParagraph(label, 'manager-review-caption'));
  section.append(makeParagraph(value));
  if (typeValue !== undefined) {
    appendMediaPreview(section, value, typeValue, label);
  }
  parent.append(section);
}

function renderRestoreItems(items) {
  const section = document.querySelector('#reviewRestoreSection');
  const root = document.querySelector('#reviewRestoreItems');
  const button = document.querySelector('#reviewRestoreButton');
  section.hidden = false;
  root.replaceChildren();
  restoreSelectionInputs.length = 0;
  if (!items.length) {
    root.append(makeParagraph('Không còn mục nào có thể khôi phục.'));
    button.hidden = true;
    document.querySelector('#reviewRestoreSelectAll').closest('label').hidden =
      true;
    updateRestoreSelectionCount();
    return;
  }
  button.hidden = false;
  document.querySelector('#reviewRestoreSelectAll').closest('label').hidden =
    false;
  items.forEach((restoreItem, index) => {
    const card = document.createElement('article');
    card.className =
      'manager-review-change manager-review-inline-change manager-review-restore-item';
    const heading = document.createElement('div');
    heading.className = 'manager-review-change-heading';
    const title = document.createElement('h3');
    heading.append(title);
    addRestoreSelection(heading, index);
    card.append(heading);

    if (restoreItem.kind === 'field') {
      title.textContent = `Khôi phục ${restoreItem.label || restoreItem.fieldName}`;
      const comparison = document.createElement('div');
      comparison.className = 'manager-review-media-comparison';
      const applied = document.createElement('div');
      applied.className = 'manager-review-media-side';
      addRestoreComparison(
        applied,
        'Giá trị đã duyệt · đang áp dụng',
        restoreItem.approvedValue,
        restoreItem.fieldName === 'duong_dan_file'
          ? restoreItem.mediaType || 'image'
          : undefined,
      );
      const original = document.createElement('div');
      original.className = 'manager-review-media-side is-proposed';
      addRestoreComparison(
        original,
        'Giá trị cũ · sẽ khôi phục nếu tích chọn',
        restoreItem.originalValue,
        restoreItem.fieldName === 'duong_dan_file'
          ? restoreItem.mediaType || 'image'
          : undefined,
      );
      comparison.append(applied, original);
      card.append(comparison);
    } else if (restoreItem.kind === 'media-addition') {
      title.textContent = `Media đã thêm · ${restoreItem.sectionTitle || 'Nội dung điểm đến'}`;
      card.append(
        makeParagraph(
          'Khôi phục mục này sẽ gỡ media đã thêm khỏi nội dung công khai.',
        ),
      );
      appendMediaPreview(
        card,
        restoreItem.previewUrl || restoreItem.sourceUrl,
        restoreItem.mediaType,
        'Media đã thêm',
      );
      if (restoreItem.sourceUpdates?.length) {
        card.append(
          makeParagraph(
            'Đường dẫn hoặc metadata của media nguồn cũng sẽ được đưa về giá trị trước khi duyệt.',
          ),
        );
      }
    } else if (restoreItem.kind === 'media-removal') {
      title.textContent = `Media đã gỡ · ${restoreItem.sectionTitle || 'Nội dung điểm đến'}`;
      card.append(makeParagraph('Media này sẽ được kích hoạt lại.'));
      appendMediaPreview(
        card,
        restoreItem.previewUrl || restoreItem.sourceUrl,
        restoreItem.mediaType,
        'Media sẽ khôi phục',
      );
    }
    root.append(card);
  });
  document.querySelector('#reviewRestoreSelectAll').checked = false;
  document.querySelector('#reviewRestoreSelectAll').indeterminate = false;
  updateRestoreSelectionCount();
}

function changeCard(update, updateIndex, fieldName, value) {
  const card = document.createElement('div');
  card.className = 'manager-review-change-slot';
  addChange(
    card,
    update,
    fieldName,
    value,
    update.before?.[fieldName],
    `u:${updateIndex}:${fieldName}`,
  );
  return card;
}

function mediaCard(media, selectionKeys, actionText, linkedUpdate = null) {
  const item = document.createElement('article');
  item.className =
    'manager-review-change manager-review-inline-change manager-review-media-item';
  markMediaReviewTarget(item);
  const type = String(
    linkedUpdate?.update.values?.loai_media || media.mediaType || '',
  ).toLowerCase();
  const heading = document.createElement('div');
  heading.className = 'manager-review-change-heading';
  const title = document.createElement('h3');
  title.textContent = `${actionText} · ${type === 'video' ? 'Video' : type === 'audio' ? 'Âm thanh' : 'Ảnh'}`;
  heading.append(title);
  addSelection(heading, selectionKeys, 'Đồng ý thay đổi media này');
  const caption = document.createElement('p');
  caption.textContent = media.sectionTitle
    ? `${media.sectionTitle} · đoạn ${(Number(media.paragraphIndex) || 0) + 1}`
    : 'Media gắn với nội dung điểm đến';
  item.append(heading, caption);

  const proposedUrl =
    linkedUpdate?.update.values?.duong_dan_file ||
    media.previewUrl ||
    media.sourceUrl ||
    media.url;
  const proposedType =
    linkedUpdate?.update.values?.loai_media || media.mediaType || type;
  if (linkedUpdate) {
    const current = document.createElement('div');
    current.className = 'manager-review-media-side';
    const currentLabel = makeParagraph(
      'Media hiện tại',
      'manager-review-caption',
    );
    current.append(currentLabel);
    appendMediaPreview(
      current,
      linkedUpdate.update.before?.duong_dan_file || media.sourceUrl,
      linkedUpdate.update.before?.loai_media || media.mediaType,
      'Media hiện tại',
    );
    const proposed = document.createElement('div');
    proposed.className = 'manager-review-media-side is-proposed';
    const proposedLabel = makeParagraph(
      'Media được đề xuất',
      'manager-review-caption',
    );
    proposed.append(proposedLabel);
    appendMediaPreview(
      proposed,
      proposedUrl,
      proposedType,
      'Media được đề xuất',
    );
    const comparison = document.createElement('div');
    comparison.className = 'manager-review-media-comparison';
    comparison.append(current, proposed);
    item.append(comparison);
  } else {
    appendMediaPreview(item, proposedUrl, proposedType, actionText);
  }
  return item;
}

function markMediaReviewTarget(item) {
  if (!document.querySelector('#review-media-changes')) {
    item.id = 'review-media-changes';
  }
}

function sectionMatch(section, item) {
  const key = String(item.sectionKey || '');
  const title = String(item.sectionTitle || item.recordTitle || '')
    .trim()
    .toLocaleLowerCase();
  return (
    (key && section.key === key) ||
    (title && section.title.trim().toLocaleLowerCase() === title)
  );
}

function splitParagraphs(value) {
  return String(value || '')
    .split(/\r?\n/u)
    .filter((paragraph) => paragraph.trim());
}

function isIntroductionSection(section) {
  return (
    section.key === 'mo_ta_chung' ||
    ['giới thiệu', 'introduction'].includes(
      String(section.title || '')
        .trim()
        .toLocaleLowerCase(),
    )
  );
}

function groupContentSections(sections) {
  const groups = new Map();
  for (const section of sections) {
    const key = String(section.title || '')
      .trim()
      .toLocaleLowerCase();
    if (!groups.has(key))
      groups.set(key, { title: section.title, sections: [] });
    groups.get(key).sections.push(section);
  }
  return [...groups.values()];
}

function appendSectionMedia(parent, media) {
  const type = String(media.type || '').toLowerCase();
  const url = safeMediaUrl(media.url);
  if (!url) return;
  const wrapper = document.createElement('figure');
  wrapper.className = 'detail-section-media manager-review-existing-media';
  if (type === 'video') {
    const video = document.createElement('video');
    video.src = url;
    video.controls = true;
    video.preload = 'metadata';
    wrapper.append(video);
  } else {
    const image = document.createElement('img');
    image.src = url;
    image.alt = 'Media hiện có của nội dung';
    image.loading = 'lazy';
    wrapper.append(image);
  }
  parent.append(wrapper);
}

function renderPlace(place, proposal) {
  canReview = proposal.status === 'pending';
  document.querySelector('#reviewTitle').textContent = place.name;
  document.querySelector('#reviewAddress').textContent =
    place.address || 'Chưa có địa chỉ';
  document.querySelector('#reviewType').textContent =
    place.type || place.sourceLabel || 'ĐIỂM ĐẾN';
  const cover = place.coverImages?.[0] || place.images?.[0] || place.imageUrl;
  const coverUrl = safeMediaUrl(cover);
  if (coverUrl) {
    const image = document.querySelector('#reviewCover');
    image.src = coverUrl;
    image.alt = place.name;
    image.hidden = false;
    document.querySelector('#reviewCoverFallback').hidden = true;
  } else {
    document.querySelector('#reviewCoverFallback').textContent =
      'Chưa có dữ liệu ảnh';
  }

  const facts = document.querySelector('#reviewFacts');
  for (const fact of (place.details || []).slice(0, 6)) {
    const wrapper = document.createElement('div');
    wrapper.className = 'detail-fact';
    const label = document.createElement('strong');
    label.textContent = fact.label;
    const value = document.createElement('span');
    value.textContent = text(fact.value);
    wrapper.append(label, value);
    facts.append(wrapper);
  }
  if (place.address) {
    const address = document.createElement('div');
    address.className = 'detail-fact';
    const label = document.createElement('strong');
    label.textContent = 'Địa chỉ';
    const value = document.createElement('span');
    value.textContent = place.address;
    address.append(label, value);
    facts.append(address);
  }

  const bestTime = place.bestTime;
  if (bestTime) {
    document.querySelector('#reviewBestTimeCopy').textContent = bestTime;
    document.querySelector('#reviewBestTime').hidden = false;
  }

  let payload = proposal.payload;
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = {};
    }
  }
  payload = payload && typeof payload === 'object' ? payload : {};
  const updates = Array.isArray(payload.updates) ? payload.updates : [];
  const additions = Array.isArray(payload.mediaAdditions)
    ? payload.mediaAdditions
    : [];
  const removals = Array.isArray(payload.mediaRemovals)
    ? payload.mediaRemovals
    : [];
  const additionMediaIds = new Set(
    additions.map((media) => String(media.mediaId)),
  );
  const standaloneImageReplacements = updates.filter(
    (update) =>
      update.tableName === 'media' &&
      Object.hasOwn(update.values || {}, 'duong_dan_file') &&
      !additionMediaIds.has(String(update.key?.id ?? '')),
  ).length;
  const mediaChangeCount =
    additions.length + removals.length + standaloneImageReplacements;
  if (mediaChangeCount > 0) {
    document.querySelector('#reviewMediaShortcutText').textContent =
      `Có ${mediaChangeCount} yêu cầu thay đổi ảnh/media trong đề xuất này.`;
    document.querySelector('#reviewMediaShortcut').hidden = false;
  }
  const allSections = Array.isArray(place.contentSections)
    ? place.contentSections
    : [];
  const introSection = allSections.find(isIntroductionSection);
  const sections = allSections.filter(
    (section) =>
      section.title && section.value && !isIntroductionSection(section),
  );
  const sectionGroups = groupContentSections(sections);
  const usedUpdates = new Set();
  const usedAdditions = new Set();
  const usedRemovals = new Set();
  const linkedMediaUpdates = new Map();
  const linkedMediaUpdateKeys = new Set();
  updates.forEach((update, updateIndex) => {
    if (update.tableName !== 'media') return;
    const mediaId = String(update.key?.id ?? '');
    if (
      !mediaId ||
      !additions.some((media) => String(media.mediaId) === mediaId)
    ) {
      return;
    }
    linkedMediaUpdates.set(mediaId, { update, updateIndex });
    Object.keys(update.values || {}).forEach((fieldName) => {
      linkedMediaUpdateKeys.add(`${updateIndex}:${fieldName}`);
    });
  });
  const mediaAdditionSelection = (media, index) => {
    const linkedUpdate = linkedMediaUpdates.get(String(media.mediaId)) || null;
    return { linkedUpdate, keys: [`a:${index}`] };
  };
  const markLinkedMediaUpdateUsed = (linkedUpdate) => {
    if (!linkedUpdate) return;
    Object.keys(linkedUpdate.update.values || {}).forEach((fieldName) => {
      usedUpdates.add(`${linkedUpdate.updateIndex}:${fieldName}`);
    });
  };

  updates.forEach((update, updateIndex) => {
    const values =
      update.values && typeof update.values === 'object' ? update.values : {};
    for (const [fieldName, value] of Object.entries(values)) {
      if (linkedMediaUpdateKeys.has(`${updateIndex}:${fieldName}`)) continue;
      if (['mo_ta_chung', 'mo_ta_chung_en'].includes(fieldName)) {
        addChange(
          document.querySelector('#reviewIntroductionChanges'),
          update,
          fieldName,
          value,
          update.before?.[fieldName],
          `u:${updateIndex}:${fieldName}`,
        );
        document.querySelector('#reviewIntroduction').hidden = false;
        usedUpdates.add(`${updateIndex}:${fieldName}`);
      } else if (
        ['thoi_diem_tham_quan_dep_nhat', 'best_time'].includes(fieldName)
      ) {
        addChange(
          document.querySelector('#reviewBestTimeChanges'),
          update,
          fieldName,
          value,
          update.before?.[fieldName],
          `u:${updateIndex}:${fieldName}`,
        );
        document.querySelector('#reviewBestTime').hidden = false;
        usedUpdates.add(`${updateIndex}:${fieldName}`);
      }
    }
  });

  const introduction = document.querySelector('#reviewIntroduction');
  const description = document.querySelector('#reviewDescription');
  const introKey = introSection?.key || 'mo_ta_chung';
  const introTitle = introSection?.title || 'Giới thiệu';
  const introParagraphs = splitParagraphs(
    place.description || introSection?.value,
  );
  const introUpdates = updates.flatMap((update, updateIndex) =>
    Object.entries(update.values || {})
      .map(([fieldName, value]) => ({
        update,
        updateIndex,
        fieldName,
        value,
      }))
      .filter(
        ({ update, updateIndex, fieldName }) =>
          !usedUpdates.has(`${updateIndex}:${fieldName}`) &&
          !linkedMediaUpdateKeys.has(`${updateIndex}:${fieldName}`) &&
          (update.sectionKey === introKey || update.recordTitle === introTitle),
      ),
  );
  const introAdditions = additions
    .map((media, index) => ({ media, index }))
    .filter(({ media }) =>
      sectionMatch({ key: introKey, title: introTitle }, media),
    );
  const introRemovals = removals
    .map((media, index) => ({ media, index }))
    .filter(({ media }) =>
      sectionMatch({ key: introKey, title: introTitle }, media),
    );
  const introCurrentMedia = (place.sectionMedia || []).filter(
    (media) => media.sectionKey === introKey,
  );
  introParagraphs.forEach((paragraph, paragraphIndex) => {
    const paragraphBlock = document.createElement('div');
    paragraphBlock.className = 'manager-review-paragraph-block';
    paragraphBlock.append(makeParagraph(paragraph));
    introCurrentMedia
      .filter((media) => Number(media.paragraphIndex) === paragraphIndex)
      .forEach((media) => appendSectionMedia(paragraphBlock, media));
    introUpdates
      .filter(({ update }) =>
        update.paragraphIndex === undefined
          ? paragraphIndex === introParagraphs.length - 1
          : Number(update.paragraphIndex) === paragraphIndex,
      )
      .forEach(({ update, updateIndex, fieldName, value }) => {
        paragraphBlock.append(
          changeCard(update, updateIndex, fieldName, value),
        );
        usedUpdates.add(`${updateIndex}:${fieldName}`);
      });
    introAdditions
      .filter(({ media }) => Number(media.paragraphIndex) === paragraphIndex)
      .forEach(({ media, index }) => {
        const selection = mediaAdditionSelection(media, index);
        paragraphBlock.append(
          mediaCard(
            media,
            selection.keys,
            'Media được đề xuất thêm',
            selection.linkedUpdate,
          ),
        );
        markLinkedMediaUpdateUsed(selection.linkedUpdate);
        usedAdditions.add(index);
      });
    introRemovals
      .filter(({ media }) => Number(media.paragraphIndex) === paragraphIndex)
      .forEach(({ media, index }) => {
        paragraphBlock.append(
          mediaCard(media, `r:${index}`, 'Media được đề xuất gỡ'),
        );
        usedRemovals.add(index);
      });
    description.append(paragraphBlock);
  });
  if (
    introParagraphs.length ||
    introCurrentMedia.length ||
    introUpdates.length ||
    introAdditions.length ||
    introRemovals.length
  ) {
    introduction.hidden = false;
  }

  sectionGroups.forEach((sectionGroup, sectionIndex) => {
    const sectionId = `review-content-${sectionIndex}`;
    const sectionEl = document.createElement('section');
    sectionEl.className = 'detail-section manager-review-content-section';
    sectionEl.id = sectionId;
    const heading = document.createElement('div');
    heading.className = 'detail-section-heading';
    const label = document.createElement('p');
    label.className = 'section-label';
    label.textContent = sectionGroup.title;
    heading.append(label);
    sectionEl.append(heading);

    const body = document.createElement('div');
    body.className = 'detail-rich-text';
    sectionGroup.sections.forEach((section) => {
      const paragraphs = splitParagraphs(section.value);
      const displayedParagraphs = paragraphs.length
        ? paragraphs
        : ['Chưa có nội dung'];
      const currentMedia = (place.sectionMedia || []).filter(
        (media) => media.sectionKey === section.key,
      );
      const sectionUpdates = updates.flatMap((update, updateIndex) =>
        Object.entries(update.values || {})
          .map(([fieldName, value]) => ({
            update,
            updateIndex,
            fieldName,
            value,
          }))
          .filter(
            ({ update, updateIndex, fieldName }) =>
              !usedUpdates.has(`${updateIndex}:${fieldName}`) &&
              !linkedMediaUpdateKeys.has(`${updateIndex}:${fieldName}`) &&
              (update.sectionKey === section.key ||
                update.recordTitle === section.title),
          ),
      );
      const sectionAdditions = additions
        .map((media, index) => ({ media, index }))
        .filter(({ media }) => sectionMatch(section, media));
      const sectionRemovals = removals
        .map((media, index) => ({ media, index }))
        .filter(({ media }) => sectionMatch(section, media));

      displayedParagraphs.forEach((paragraph, paragraphIndex) => {
        const paragraphBlock = document.createElement('div');
        paragraphBlock.className = 'manager-review-paragraph-block';
        paragraphBlock.append(makeParagraph(paragraph));
        currentMedia
          .filter((media) => Number(media.paragraphIndex) === paragraphIndex)
          .forEach((media) => appendSectionMedia(paragraphBlock, media));
        sectionUpdates
          .filter(({ update }) =>
            update.paragraphIndex === undefined
              ? paragraphIndex === displayedParagraphs.length - 1
              : Number(update.paragraphIndex) === paragraphIndex,
          )
          .forEach(({ update, updateIndex, fieldName, value }) => {
            paragraphBlock.append(
              changeCard(update, updateIndex, fieldName, value),
            );
            usedUpdates.add(`${updateIndex}:${fieldName}`);
          });
        sectionAdditions
          .filter(
            ({ media }) => Number(media.paragraphIndex) === paragraphIndex,
          )
          .forEach(({ media, index }) => {
            const selection = mediaAdditionSelection(media, index);
            paragraphBlock.append(
              mediaCard(
                media,
                selection.keys,
                'Media được đề xuất thêm',
                selection.linkedUpdate,
              ),
            );
            markLinkedMediaUpdateUsed(selection.linkedUpdate);
            usedAdditions.add(index);
          });
        sectionRemovals
          .filter(
            ({ media }) => Number(media.paragraphIndex) === paragraphIndex,
          )
          .forEach(({ media, index }) => {
            paragraphBlock.append(
              mediaCard(media, `r:${index}`, 'Media được đề xuất gỡ'),
            );
            usedRemovals.add(index);
          });
        body.append(paragraphBlock);
      });
    });
    sectionEl.append(body);
    contentRoot.append(sectionEl);

    const tocLink = document.createElement('a');
    tocLink.href = `#${sectionId}`;
    tocLink.textContent = sectionGroup.title;
    document.querySelector('#reviewToc').append(tocLink);
  });

  updates.forEach((update, updateIndex) => {
    for (const [fieldName, value] of Object.entries(update.values || {})) {
      if (
        usedUpdates.has(`${updateIndex}:${fieldName}`) ||
        linkedMediaUpdateKeys.has(`${updateIndex}:${fieldName}`)
      )
        continue;
      const host = document.querySelector('#reviewOtherChangesList');
      addChange(
        host,
        update,
        fieldName,
        value,
        update.before?.[fieldName],
        `u:${updateIndex}:${fieldName}`,
      );
      usedUpdates.add(`${updateIndex}:${fieldName}`);
      document.querySelector('#reviewOtherChanges').hidden = false;
    }
  });
  additions.forEach((media, index) => {
    if (usedAdditions.has(index)) return;
    const selection = mediaAdditionSelection(media, index);
    document
      .querySelector('#reviewOtherChangesList')
      .append(
        mediaCard(
          media,
          selection.keys,
          'Media được đề xuất thêm',
          selection.linkedUpdate,
        ),
      );
    markLinkedMediaUpdateUsed(selection.linkedUpdate);
    document.querySelector('#reviewOtherChanges').hidden = false;
  });
  removals.forEach((media, index) => {
    if (usedRemovals.has(index)) return;
    document
      .querySelector('#reviewOtherChangesList')
      .append(mediaCard(media, `r:${index}`, 'Media được đề xuất gỡ'));
    document.querySelector('#reviewOtherChanges').hidden = false;
  });
  if (document.querySelector('#reviewOtherChanges').hidden === false) {
    const tocLink = document.createElement('a');
    tocLink.href = '#reviewOtherChanges';
    tocLink.textContent = 'Các thay đổi khác';
    document.querySelector('#reviewToc').append(tocLink);
  }

  const generalMedia = (place.media || []).filter((media) =>
    ['video', 'audio'].includes(String(media.type || '').toLowerCase()),
  );
  if (generalMedia.length) {
    const mediaSection = document.createElement('section');
    mediaSection.className = 'detail-section';
    mediaSection.id = 'review-general-media';
    const mediaTitle = document.createElement('p');
    mediaTitle.className = 'section-label';
    mediaTitle.textContent = 'VIDEO VÀ ÂM THANH';
    mediaSection.append(mediaTitle);
    for (const media of generalMedia) {
      const card = document.createElement('article');
      card.className = 'manager-review-general-media';
      const title = document.createElement('h3');
      title.textContent =
        media.title || (media.type === 'video' ? 'Video' : 'Âm thanh');
      card.append(title);
      appendMediaPreview(card, media.url, media.type, title.textContent);
      mediaSection.append(card);
    }
    contentRoot.append(mediaSection);
    const tocLink = document.createElement('a');
    tocLink.href = '#review-general-media';
    tocLink.textContent = 'Video và âm thanh';
    document.querySelector('#reviewToc').append(tocLink);
  }

  const summary = document.querySelector('#reviewFullSummaryContent');
  if (place.description) {
    summary.append(makeParagraph('GIỚI THIỆU', 'section-label'));
    summary.append(makeParagraph(place.description));
  }
  if (place.bestTime) {
    summary.append(
      makeParagraph('THỜI ĐIỂM THAM QUAN ĐẸP NHẤT', 'section-label'),
    );
    summary.append(makeParagraph(place.bestTime));
  }
  for (const section of sections) {
    summary.append(makeParagraph(section.title, 'section-label'));
    summary.append(makeParagraph(section.value || 'Chưa có nội dung'));
  }
  document.querySelector('#reviewFullSummary').hidden = false;

  document.querySelector('#reviewType').textContent =
    proposal.status === 'pending'
      ? 'ĐỀ XUẤT CHỜ DUYỆT'
      : proposal.status === 'approved'
        ? 'ĐỀ XUẤT ĐÃ DUYỆT'
        : 'ĐỀ XUẤT ĐÃ TỪ CHỐI';
  const submitted = proposal.submittedAt
    ? new Date(proposal.submittedAt).toLocaleString('vi-VN')
    : '';
  const statusMessage =
    proposal.status === 'pending'
      ? proposal.reviewedAt
        ? `Đã duyệt một phần và cập nhật nội dung được chọn vào cơ sở dữ liệu${proposal.reviewedBy ? ` bởi ${proposal.reviewedBy}` : ''}. Còn ${pendingItems.length} mục tiếp tục chờ duyệt.`
        : `Đề xuất của ${proposal.managerEmail} · ${proposal.regionName} · gửi lúc ${submitted}. Tích các mục muốn áp dụng; mục bỏ tích sẽ tiếp tục chờ duyệt.`
      : proposal.status === 'approved'
        ? `Đề xuất đã được duyệt và nội dung đã được cập nhật vào cơ sở dữ liệu${proposal.reviewedBy ? ` bởi ${proposal.reviewedBy}` : ''}.`
        : `Đề xuất đã bị từ chối${proposal.reviewNote ? `: ${proposal.reviewNote}` : ''}.`;
  setNotice(statusMessage);
  if (proposal.reviewedAt) {
    notice.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (proposal.status === 'pending') {
    document.querySelector('#reviewActions').hidden = false;
    updateSelectionCount();
  }
}

async function loadProposal() {
  try {
    const [proposalResponse, catalogResponse] = await Promise.all([
      fetch(
        `/api/admin/area-manager-content-proposals/${encodeURIComponent(proposalId)}`,
        {
          headers: { 'X-Admin-Request': '1' },
        },
      ),
      fetch(
        `/api/map/catalog?lang=${encodeURIComponent(window.siteLanguage || 'vi')}`,
      ),
    ]);
    if (!proposalResponse.ok) {
      const result = await proposalResponse.json().catch(() => ({}));
      throw new Error(result.message || 'Không thể tải đề xuất cần duyệt.');
    }
    if (!catalogResponse.ok) {
      throw new Error('Không thể tải nội dung chi tiết của địa điểm.');
    }
    const proposal = await proposalResponse.json();
    const catalog = await catalogResponse.json();
    const place = (catalog.places || []).find(
      (item) => String(item.id) === String(proposal.placeId),
    );
    if (!place) {
      throw new Error(
        'Không tìm thấy nội dung chi tiết của địa điểm trong dữ liệu hiện hành.',
      );
    }
    renderPlace(place, proposal);
    if (restoreMode) {
      if (proposal.status !== 'approved') {
        throw new Error('Chỉ có thể khôi phục đề xuất đã được duyệt.');
      }
      renderRestoreItems(
        Array.isArray(proposal.restoreItems) ? proposal.restoreItems : [],
      );
    }
  } catch (error) {
    setNotice(error.message || 'Không thể tải trang duyệt đề xuất.', true);
  }
}

async function postReview(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Request': '1',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(
      Array.isArray(result.message)
        ? result.message.join(', ')
        : result.message || 'Không thể xử lý đề xuất.',
    );
  }
  return response.json();
}

document
  .querySelector('#reviewSelectAll')
  .addEventListener('change', (event) => {
    for (const checkbox of pendingItems)
      checkbox.checked = event.target.checked;
    updateSelectionCount();
  });

document
  .querySelector('#reviewRestoreSelectAll')
  .addEventListener('change', (event) => {
    for (const checkbox of restoreSelectionInputs) {
      checkbox.checked = event.target.checked;
      checkbox
        .closest('.manager-review-restore-item')
        ?.classList.toggle('is-selected', checkbox.checked);
    }
    updateRestoreSelectionCount();
  });

document
  .querySelector('#reviewRestoreButton')
  .addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const selections = restoreSelectionInputs
      .filter((input) => input.checked)
      .map((input) => Number(input.dataset.restoreIndex));
    if (!selections.length) {
      setNotice('Hãy chọn ít nhất một mục muốn khôi phục.', true);
      return;
    }
    button.disabled = true;
    setNotice('Đang khôi phục các mục đã chọn...');
    try {
      const result = await postReview(
        `/api/admin/area-manager-content-proposals/${encodeURIComponent(proposalId)}/restore-selected`,
        { selections },
      );
      const message =
        result.remainingCount > 0
          ? `Đã khôi phục ${selections.length} mục. Còn ${result.remainingCount} mục có thể khôi phục.`
          : 'Đã khôi phục toàn bộ các mục đã chọn.';
      setNotice(message);
      const feedback = document.querySelector('#reviewRestoreFeedback');
      feedback.textContent = message;
      feedback.classList.remove('is-error');
      feedback.hidden = false;
      window.setTimeout(() => window.location.reload(), 3000);
    } catch (error) {
      const message = error.message || 'Không thể khôi phục các mục đã chọn.';
      setNotice(message, true);
      const feedback = document.querySelector('#reviewRestoreFeedback');
      feedback.textContent = message;
      feedback.classList.add('is-error');
      feedback.hidden = false;
      button.disabled = false;
    }
  });

document
  .querySelector('#reviewApprove')
  .addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const selections = pendingItems
      .filter((input) => input.checked)
      .flatMap((input) => JSON.parse(input.dataset.selectionKeys || '[]'));
    if (!selections.length) {
      setNotice(
        'Hãy tích chọn ít nhất một nội dung hoặc media cần duyệt.',
        true,
      );
      return;
    }
    button.disabled = true;
    const pendingMessage = 'Đang ghi các mục đã chọn vào PostgreSQL...';
    setNotice(pendingMessage);
    setActionFeedback(pendingMessage);
    try {
      const result = await postReview(
        `/api/admin/area-manager-content-proposals/${encodeURIComponent(proposalId)}/approve-selected`,
        { selections },
      );
      const successMessage =
        result.remainingCount > 0
          ? `Đã duyệt và cập nhật ${selections.length} mục vào cơ sở dữ liệu. Còn ${result.remainingCount} mục tiếp tục chờ duyệt.`
          : 'Đã duyệt đề xuất và cập nhật nội dung vào cơ sở dữ liệu thành công.';
      setNotice(successMessage);
      setActionFeedback(successMessage);
      notice.scrollIntoView({ behavior: 'smooth', block: 'center' });
      document
        .querySelector('#reviewActions')
        .querySelectorAll('button')
        .forEach((actionButton) => {
          actionButton.disabled = true;
        });
      window.setTimeout(() => window.location.reload(), 5000);
    } catch (error) {
      const errorMessage = error.message || 'Không thể duyệt các mục đã chọn.';
      setNotice(errorMessage, true);
      setActionFeedback(errorMessage, true);
      notice.scrollIntoView({ behavior: 'smooth', block: 'center' });
      button.disabled = false;
    }
  });

document
  .querySelector('#reviewReject')
  .addEventListener('click', async (event) => {
    if (!window.confirm('Từ chối toàn bộ đề xuất này?')) return;
    const button = event.currentTarget;
    button.disabled = true;
    setNotice('Đang từ chối đề xuất...');
    try {
      const note = document.querySelector('#reviewRejectNote').value;
      await postReview(
        `/api/admin/area-manager-content-proposals/${encodeURIComponent(proposalId)}/reject`,
        { note },
      );
      setNotice('Đã từ chối toàn bộ đề xuất.');
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      setNotice(error.message || 'Không thể từ chối đề xuất.', true);
      button.disabled = false;
    }
  });

void loadProposal();
