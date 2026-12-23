import {
  computeDestinationCompleteness,
  sortByDestinationPopularity,
} from './diem-den-xep-hang.js';

const API_ROOT = '/api/tai-nguyen';
const FEEDS_BY_SECTION = {
  destinations: ['catalog'],
  events: ['le-hoi', 'su-kien'],
  culture: [
    'cong-tac-gia-dinh',
    'the-thao-dan-toc',
    'giai-the-thao',
    'the-thao-thanh-tich',
    'tong-hop',
  ],
  media: ['catalog', 'cam-nang-atlas'],
};
const FEED_DATA = new Map();
const FEED_REQUESTS = new Map();
const DESTINATIONS_PER_PAGE = 12;
const destinationCarouselIntervals = [];
const destinationInteractionStates = new Map();
let destinationItems = [];
let destinationSessionCheck = null;
let destinationViewTab = 'unvisited';
let activeCommentDestination = null;
let activeCommentParentId = null;
const IS_ENGLISH = window.siteLanguage === 'en';
const MONTH_NAMES = Array.from({ length: 12 }, (_, index) =>
  IS_ENGLISH ? `Month ${index + 1}` : `Tháng ${index + 1}`,
);

function pauseOtherMedia(player) {
  document.querySelectorAll('audio, video').forEach((media) => {
    if (media !== player) media.pause();
  });
}

document.addEventListener('play', (event) => {
  if (event.target instanceof HTMLMediaElement) {
    pauseOtherMedia(event.target);
  }
}, true);

window.addEventListener('pagehide', () => {
  document.querySelectorAll('audio, video').forEach((media) => media.pause());
});
const requestedSection =
  document.body.dataset.initialSection ||
  new URLSearchParams(window.location.search).get('section');
let activeSection = Object.hasOwn(FEEDS_BY_SECTION, requestedSection)
  ? requestedSection
  : 'destinations';
let activeMonth = 'all';

function text(value) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function localizedText(vietnamese, english) {
  return IS_ENGLISH ? english : vietnamese;
}

function isDestinationActive(item) {
  if (typeof item.active === 'boolean') return item.active;
  const status = text(item.status);
  if (!status) return true;
  return !/(?:ẩn|hidden|inactive|không hoạt động|ngừng|tạm ngừng|đóng cửa|false|^0$)/iu.test(
    status,
  );
}

function setPinnedDestinationsExpanded(expanded) {
  const toggle = document.getElementById('destinationPinnedToggle');
  const grid = document.getElementById('destinationPinnedGrid');
  const label = toggle?.querySelector('[data-pinned-toggle-label]');
  if (!(toggle instanceof HTMLButtonElement) || !grid || !label) {
    console.error('Không thể cập nhật danh sách điểm đến đã ghim.');
    return;
  }
  grid.hidden = !expanded;
  toggle.setAttribute('aria-expanded', String(expanded));
  label.textContent = localizedText(
    expanded ? 'Ẩn danh sách' : 'Hiện danh sách',
    expanded ? 'Hide list' : 'Show list',
  );
}

function bindPinnedDestinationsToggle() {
  const toggle = document.getElementById('destinationPinnedToggle');
  if (!(toggle instanceof HTMLButtonElement)) {
    console.error('Không tìm thấy nút đóng mở danh sách đã ghim.');
    return;
  }
  toggle.addEventListener('click', () => {
    setPinnedDestinationsExpanded(
      toggle.getAttribute('aria-expanded') !== 'true',
    );
  });
  setPinnedDestinationsExpanded(false);
}

function plainText(value) {
  return text(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function databaseImage(files) {
  if (!Array.isArray(files)) return null;
  const file =
    files.find((item) => item?.isNoiBat === 1 || item?.isNoiBat === true) ??
    files[0];
  return typeof file?.publicUrl === 'string' &&
    (file.publicUrl.startsWith('/media-files/') ||
      /^\/api\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(file.publicUrl))
    ? file.publicUrl
    : null;
}

function dateValue(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = dateValue(value);
  return date
    ? new Intl.DateTimeFormat(IS_ENGLISH ? 'en-GB' : 'vi-VN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date)
    : text(value);
}

function dateRange(start, end) {
  const first = formatDate(start);
  const last = formatDate(end);
  if (!first) return last;
  if (!last || first === last) return first;
  return `${first} – ${last}`;
}

function makeCard({
  title,
  image,
  meta,
  summary,
  fields = [],
  link,
  linkLabel,
}) {
  const card = document.createElement('article');
  card.className = 'resource-card';
  if (image) {
    const photo = document.createElement('img');
    photo.className = 'resource-card-image';
    photo.src = image;
    photo.alt = '';
    photo.loading = 'lazy';
    photo.onerror = () => {
      photo.hidden = true;
    };
    card.append(photo);
  }

  const content = document.createElement('div');
  content.className = 'resource-card-content';
  if (meta) {
    const tag = document.createElement('span');
    tag.className = 'card-meta';
    tag.textContent = meta;
    content.append(tag);
  }
  const heading = document.createElement('h4');
  heading.textContent = window.siteDataText(
    title,
    localizedText('Chưa có tên', 'English version not available yet'),
  );
  content.append(heading);
  if (summary) {
    const description = document.createElement('p');
    description.className = 'card-summary';
    description.textContent = plainText(summary);
    content.append(description);
  }
  if (fields.length > 0) {
    const list = document.createElement('div');
    list.className = 'card-fields';
    fields.forEach(([label, value]) => {
      if (!text(value)) return;
      const field = document.createElement('p');
      field.className = 'card-field';
      const labelNode = document.createElement('strong');
      labelNode.textContent = `${label}: `;
      field.append(labelNode, document.createTextNode(text(value)));
      list.append(field);
    });
    if (list.childElementCount > 0) content.append(list);
  }
  const href = safeUrl(link);
  if (href) {
    const anchor = document.createElement('a');
    anchor.className = 'card-link';
    anchor.href = href;
    if (new URL(href).origin !== window.location.origin) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    anchor.textContent =
      linkLabel || localizedText('Mở liên kết', 'Open link');
    content.append(anchor);
  }
  card.append(content);
  return card;
}

function addCardDetail(card, feed, item) {
  const textBlocks = card.querySelectorAll('.resource-card p');
  if (!textBlocks.length) return;

  const title = card.querySelector('h4')?.textContent?.trim();
  if (!title) return;

  const recordId =
    item.id ??
    item.code ??
    item.slug ??
    item.maDiem ??
    item.maLeHoi ??
    item.maSuKien ??
    title;
  const href = `/chi-tiet/${encodeURIComponent(title)}?feed=${encodeURIComponent(feed)}&record=${encodeURIComponent(String(recordId))}`;

  card.classList.add('detail-card');
  card.tabIndex = 0;
  card.setAttribute('role', 'link');
  card.setAttribute('aria-label', `Xem chi tiết: ${title}`);
  card.addEventListener('click', (event) => {
    if (event.target.closest('a, button')) return;
    window.location.href = href;
  });
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      window.location.href = href;
    }
  });

  const moreLink = document.createElement('a');
  moreLink.className = 'card-link card-detail-link';
  moreLink.href = href;
  moreLink.textContent = 'Xem thêm';
  moreLink.hidden = true;
  card.querySelector('.resource-card-content').append(moreLink);

  const updateMoreLink = () => {
    moreLink.hidden = ![...textBlocks].some(
      (block) => block.scrollHeight > block.clientHeight + 1,
    );
  };
  requestAnimationFrame(updateMoreLink);
}

window.addEventListener('resize', () => {
  document.querySelectorAll('.card-detail-link').forEach((link) => {
    const textBlocks = link.closest('.resource-card').querySelectorAll('p');
    link.hidden = ![...textBlocks].some(
      (block) => block.scrollHeight > block.clientHeight + 1,
    );
  });
});

function renderCards(key, items, renderItem) {
  const grid = document.querySelector(`[data-feed="${key}"]`);
  grid.replaceChildren();
  items.forEach((item) => {
    const card = renderItem(item);
    if (key !== 'destinations') addCardDetail(card, key, item);
    grid.append(card);
  });
  setFeedState(
    key,
    localizedText(
      `${items.length} mục dữ liệu.`,
      `${items.length} records.`,
    ),
  );
  applySearch();
}

function destinationIdentity(item) {
  return {
    source: text(item.source) || 'database',
    id: text(item.id) || text(item.code),
  };
}

function destinationIdentityKey(identity) {
  return JSON.stringify([identity.source, identity.id]);
}

function createInteractionButton(action, identity, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.destinationAction = action;
  button.dataset.destinationSource = identity.source;
  button.dataset.destinationId = identity.id;
  button.setAttribute('aria-label', label);
  return button;
}

function createVisitStat() {
  const visits = document.createElement('span');
  const visitIcon = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'svg',
  );
  const visitOutline = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'path',
  );
  const visitPupil = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'circle',
  );
  const visitLabel = document.createElement('span');
  const visitTotal = document.createElement('span');
  visits.className = 'destination-visit-stat';
  visitIcon.setAttribute('viewBox', '0 0 24 24');
  visitIcon.setAttribute('fill', 'none');
  visitIcon.setAttribute('stroke', 'currentColor');
  visitIcon.setAttribute('stroke-width', '1.8');
  visitIcon.setAttribute('stroke-linecap', 'round');
  visitIcon.setAttribute('stroke-linejoin', 'round');
  visitIcon.setAttribute('aria-hidden', 'true');
  visitOutline.setAttribute(
    'd',
    'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z',
  );
  visitPupil.setAttribute('cx', '12');
  visitPupil.setAttribute('cy', '12');
  visitPupil.setAttribute('r', '3');
  visitIcon.classList.add('destination-action-icon');
  visitIcon.append(visitOutline, visitPupil);
  visitLabel.textContent = localizedText('Lượt tham quan', 'Visits');
  visitTotal.className = 'destination-visit-total';
  visitTotal.textContent = '0';
  visits.append(visitIcon, visitLabel, visitTotal);
  return visits;
}

function createDestinationActions(item) {
  const identity = destinationIdentity(item);
  const targetLabel =
    text(item.interactionLabel) || localizedText('điểm đến', 'destination');
  const actions = document.createElement('div');
  actions.className = 'destination-card-actions';

  const like = createInteractionButton(
    'like',
    identity,
    localizedText(`Thích ${targetLabel}`, `Like ${targetLabel}`),
  );
  like.className = 'destination-like-button';
  const likeIcon = document.createElement('span');
  likeIcon.className = 'destination-action-icon';
  likeIcon.setAttribute('aria-hidden', 'true');
  likeIcon.textContent = '♡';
  const likeCount = document.createElement('span');
  likeCount.className = 'destination-like-count';
  likeCount.textContent = '0';
  like.append(likeIcon, likeCount);

  const comments = createInteractionButton(
    'comments',
    identity,
    localizedText('Xem bình luận', 'View comments'),
  );
  comments.className = 'destination-comments-button';
  const commentIcon = document.createElement('span');
  commentIcon.setAttribute('aria-hidden', 'true');
  commentIcon.textContent = '💬';
  const commentCount = document.createElement('span');
  commentCount.className = 'destination-comment-count';
  commentCount.textContent = '0';
  comments.append(commentIcon, commentCount);

  const rating = document.createElement('div');
  rating.className = 'destination-rating';
  const stars = document.createElement('div');
  stars.className = 'destination-rating-stars';
  stars.setAttribute('role', 'group');
  stars.setAttribute(
    'aria-label',
    localizedText('Đánh giá từ 1 đến 5 sao', 'Rate from 1 to 5 stars'),
  );
  for (let value = 1; value <= 5; value += 1) {
    const star = createInteractionButton(
      'rating',
      identity,
      localizedText(`${value} sao`, `${value} stars`),
    );
    star.dataset.rating = String(value);
    star.textContent = '★';
    stars.append(star);
  }
  const ratingSummary = document.createElement('span');
  ratingSummary.className = 'destination-rating-summary';
  ratingSummary.textContent = '0.0 (0)';
  rating.append(stars, ratingSummary);

  const pin = createInteractionButton(
    'pin',
    identity,
    localizedText(`Ghim ${targetLabel}`, `Pin ${targetLabel}`),
  );
  pin.className = 'destination-pin-button';
  pin.textContent = '📌';

  const visits = createVisitStat();

  actions.append(like, comments, rating, visits, pin);
  return actions;
}

function createDestinationCard(item, compact = false, pinned = false) {
  const title = window.siteDataText(
    text(item.name),
    localizedText('Chưa có tên điểm đến', 'Destination name unavailable'),
  );
  const recordId = item.id ?? item.code ?? item.slug ?? item.maDiem ?? title;
  const identity = destinationIdentity(item);
  const detailHref = `/chi-tiet/${encodeURIComponent(title)}?${new URLSearchParams({
    feed: text(item.detailFeed) || 'destinations',
    record: String(recordId),
  })}`;
  const card = document.createElement(compact ? 'a' : 'article');
  card.className = compact
    ? 'destination-mini-card'
    : `destination-card resource-card destination-main-card${pinned ? ' destination-pinned-card' : ''}`;
  card.dataset.searchHidden = 'false';
  card.dataset.viewHidden = 'false';
  card.dataset.completenessScore = String(
    computeDestinationCompleteness(item),
  );
  if (!compact) {
    card.dataset.destinationSource = identity.source;
    card.dataset.destinationId = identity.id;
    card.dataset.destinationLabel =
      text(item.interactionLabel) ||
      localizedText('điểm đến', 'destination');
  } else {
    card.dataset.destinationSource = identity.source;
    card.dataset.destinationId = identity.id;
    card.href = detailHref;
  }

  const imageUrl = safeUrl(item.imageUrl) || databaseImage(item.files);
  let image;
  if (imageUrl) {
    image = document.createElement('img');
    image.className = 'resource-card-image';
    image.src = imageUrl;
    image.alt = compact ? '' : title;
    image.loading = 'lazy';
    image.onerror = () => {
      const placeholder = document.createElement('div');
      placeholder.className = 'destination-image-placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      image.replaceWith(placeholder);
    };
  } else {
    image = document.createElement('div');
    image.className = 'destination-image-placeholder';
    image.setAttribute('aria-hidden', 'true');
  }

  const content = document.createElement('span');
  const categoryRow = document.createElement('span');
  categoryRow.className = 'destination-card-category-row';
  const category = document.createElement('small');
  category.textContent = window.siteDataText(
    text(item.type),
    localizedText('Điểm đến', 'Destination'),
  );
  const isActive = isDestinationActive(item);
  const status = document.createElement('span');
  status.className = `destination-card-status${isActive ? '' : ' is-inactive'}`;
  status.textContent = isActive
    ? localizedText('Hoạt động', 'Active')
    : localizedText('Không hoạt động', 'Inactive');
  categoryRow.append(category, status);
  const heading = document.createElement('strong');
  heading.textContent = title;
  content.append(categoryRow, heading);
  if (!compact) {
    const summaryText = plainText(item.shortDescription);
    if (summaryText) {
      const summary = document.createElement('p');
      summary.className = 'destination-card-summary';
      summary.textContent = summaryText;
      content.append(summary);
    }
    const details = document.createElement('em');
    details.textContent =
      text(item.displayDetails) ||
      localizedText('Xem thông tin →', 'View details →');
    content.append(details);
  }
  if (compact) {
    content.append(createVisitStat());
    card.append(image, content);
  } else {
    const link = document.createElement('a');
    link.className = 'destination-card-main-link';
    link.href = detailHref;
    link.append(image, content);
    card.append(link, createDestinationActions(item));
  }
  return card;
}

function refreshDestinationCategory(category) {
  const mainCards = [...category.querySelectorAll('.destination-main-card')];
  const matchingCards = mainCards.filter(
    (card) =>
      card.dataset.searchHidden !== 'true' &&
      card.dataset.viewHidden !== 'true',
  );
  const compactCards = category.querySelectorAll('.destination-mini-card');
  compactCards.forEach((card) => {
    card.hidden =
      card.dataset.searchHidden === 'true' ||
      card.dataset.viewHidden === 'true';
  });
  category.hidden = matchingCards.length === 0;

  const totalPages = Math.max(
    1,
    Math.ceil(matchingCards.length / DESTINATIONS_PER_PAGE),
  );
  const rawPage = Number(category.dataset.pageIndex) || 0;
  const pageIndex = Math.min(Math.max(0, rawPage), totalPages - 1);
  category.dataset.pageIndex = String(pageIndex);

  const visibleStart = pageIndex * DESTINATIONS_PER_PAGE;
  const visibleEnd = Math.min(
    visibleStart + DESTINATIONS_PER_PAGE,
    matchingCards.length,
  );
  let visibleIndex = 0;
  mainCards.forEach((card) => {
    const matches =
      card.dataset.searchHidden !== 'true' &&
      card.dataset.viewHidden !== 'true';
    card.hidden =
      !matches ||
      visibleIndex < visibleStart ||
      visibleIndex >= visibleEnd;
    if (matches) visibleIndex += 1;
  });

  const countLabel = category.querySelector('.destination-category-count');
  if (countLabel) {
    countLabel.textContent =
      matchingCards.length > DESTINATIONS_PER_PAGE
        ? localizedText(
            `Hiển thị ${visibleStart + 1}–${visibleEnd} / ${matchingCards.length} điểm đến`,
            `Showing ${visibleStart + 1}–${visibleEnd} of ${matchingCards.length} destinations`,
          )
        : localizedText(
            `${matchingCards.length} điểm đến`,
            `${matchingCards.length} destinations`,
          );
  }

  const loadMore = category.querySelector('[data-category-load-more]');
  const loadPrevious = category.querySelector(
    '[data-category-load-previous]',
  );
  const loadNext = category.querySelector('[data-category-load-next]');
  const hasMore = pageIndex < totalPages - 1;
  const canGoBack = pageIndex > 0;
  const hasLoadControls = matchingCards.length > DESTINATIONS_PER_PAGE;
  if (loadMore) {
    loadMore.textContent = localizedText('Xem thêm', 'Load more');
    loadMore.disabled = !hasMore;
    loadMore.title = hasMore
      ? localizedText('Mở 12 điểm tiếp theo', 'Show next 12 destinations')
      : localizedText('Đã hiển thị hết hạng mục này', 'End of category');
  }
  loadPrevious.disabled = !canGoBack;
  loadNext.disabled = !hasMore;
  category.querySelector('.destination-load-controls').hidden =
    !hasLoadControls;
  updateDestinationMiniControls(category);
}

function updateDestinationMiniControls(category) {
  const track = category.querySelector('.destination-mini-track');
  const previous = category.querySelector('[data-category-step="previous"]');
  const next = category.querySelector('[data-category-step="next"]');
  const hasOverflow = track.scrollWidth > track.clientWidth + 1;
  previous.hidden = !hasOverflow;
  next.hidden = !hasOverflow;
  previous.disabled = !hasOverflow || track.scrollLeft <= 1;
  next.disabled =
    !hasOverflow ||
    track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
}

function bindDestinationMiniCarousel(category, track) {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  if (reducedMotion || track.childElementCount < 2) return;

  track.addEventListener('pointerenter', () => {
    track.dataset.paused = 'true';
  });
  track.addEventListener('pointerleave', () => {
    track.dataset.paused = 'false';
  });
  track.addEventListener('focusin', () => {
    track.dataset.paused = 'true';
  });
  track.addEventListener('focusout', (event) => {
    if (!track.contains(event.relatedTarget)) {
      track.dataset.paused = 'false';
    }
  });
  destinationCarouselIntervals.push(
    window.setInterval(() => {
      if (
        document.hidden ||
        category.hidden ||
        category.closest('[data-panel][hidden]') ||
        track.dataset.paused === 'true' ||
        track.scrollWidth <= track.clientWidth + 1
      ) {
        return;
      }
      const firstCard = track.firstElementChild;
      const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = (firstCard?.getBoundingClientRect().width ?? 0) + gap;
      const atEnd =
        track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
      const behavior = 'smooth';
      if (atEnd) {
        track.scrollTo({ left: 0, behavior });
      } else {
        track.scrollBy({ left: step, behavior });
      }
    }, 3200),
  );
}

function createDestinationCategory(label, items) {
  const category = document.createElement('section');
  category.className = 'destination-category';
  category.dataset.pageIndex = '0';

  const header = document.createElement('div');
  header.className = 'destination-category-heading';
  const titleBlock = document.createElement('div');
  const heading = document.createElement('h3');
  heading.textContent = label;
  const count = document.createElement('p');
  count.className = 'destination-category-count';
  count.textContent = localizedText(
    `${items.length} điểm đến`,
    `${items.length} destinations`,
  );
  titleBlock.append(heading, count);

  const controls = document.createElement('div');
  controls.className = 'destination-category-controls';
  const previous = document.createElement('button');
  previous.type = 'button';
  previous.dataset.categoryStep = 'previous';
  previous.setAttribute(
    'aria-label',
    localizedText(
      `Trượt danh sách ${label} nhỏ về trước`,
      `Scroll the ${label} highlights left`,
    ),
  );
  previous.textContent = '‹';
  const next = document.createElement('button');
  next.type = 'button';
  next.dataset.categoryStep = 'next';
  next.setAttribute(
    'aria-label',
    localizedText(
      `Trượt danh sách ${label} nhỏ về sau`,
      `Scroll the ${label} highlights right`,
    ),
  );
  next.textContent = '›';
  controls.append(previous, next);
  header.append(titleBlock, controls);

  const miniTrack = document.createElement('div');
  miniTrack.className = 'destination-mini-track';
  miniTrack.setAttribute('role', 'region');
  miniTrack.setAttribute(
    'aria-label',
    localizedText(
      `${label}: các điểm đến nổi bật`,
      `${label}: featured destinations`,
    ),
  );
  miniTrack.append(...items.map((item) => createDestinationCard(item, true)));

  const grid = document.createElement('div');
  grid.className = 'resource-grid destination-category-grid';
  grid.append(...items.map((item) => createDestinationCard(item)));
  const loadControls = document.createElement('div');
  loadControls.className = 'destination-load-controls';
  const loadPrevious = document.createElement('button');
  loadPrevious.type = 'button';
  loadPrevious.className = 'destination-load-previous';
  loadPrevious.dataset.categoryLoadPrevious = '';
  loadPrevious.setAttribute(
    'aria-label',
    localizedText('Quay lại 12 điểm đến trước', 'Show previous 12 destinations'),
  );
  loadPrevious.title = localizedText('Quay lại 12 điểm trước', 'Previous 12');
  loadPrevious.textContent = '‹';
  const loadMore = document.createElement('button');
  loadMore.type = 'button';
  loadMore.className = 'destination-load-more';
  loadMore.dataset.categoryLoadMore = '';
  loadMore.textContent = localizedText('Xem thêm', 'Load more');
  const loadNext = document.createElement('button');
  loadNext.type = 'button';
  loadNext.className = 'destination-load-next';
  loadNext.dataset.categoryLoadNext = '';
  loadNext.setAttribute(
    'aria-label',
    localizedText('Xem thêm 12 điểm đến tiếp theo', 'Show next 12 destinations'),
  );
  loadNext.title = localizedText('Xem 12 điểm tiếp theo', 'Next 12');
  loadNext.textContent = '›';
  loadControls.append(loadPrevious, loadMore, loadNext);
  category.append(header, miniTrack, grid, loadControls);

  const scrollMiniTrack = (direction) => {
    const firstCard = miniTrack.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(miniTrack).columnGap) || 0;
    const step = (firstCard?.getBoundingClientRect().width ?? 0) + gap;
    miniTrack.scrollBy({
      left: direction * step,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  };
  previous.addEventListener('click', () => scrollMiniTrack(-1));
  next.addEventListener('click', () => scrollMiniTrack(1));
  miniTrack.addEventListener(
    'scroll',
    () => updateDestinationMiniControls(category),
    { passive: true },
  );
  loadPrevious.addEventListener('click', () => {
    const current = Number(category.dataset.pageIndex) || 0;
    category.dataset.pageIndex = String(Math.max(0, current - 1));
    refreshDestinationCategory(category);
    category.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  const showNextPage = () => {
    const current = Number(category.dataset.pageIndex) || 0;
    category.dataset.pageIndex = String(current + 1);
    refreshDestinationCategory(category);
    category.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  loadMore.addEventListener('click', showNextPage);
  loadNext.addEventListener('click', showNextPage);

  bindDestinationMiniCarousel(category, miniTrack);
  refreshDestinationCategory(category);
  return category;
}

function renderDatabaseDestinations(data) {
  const items = Array.isArray(data?.places)
    ? data.places.filter((place) => place.group === 'destinations')
    : [];
  destinationItems = items;
  destinationInteractionStates.clear();
  const feed = document.querySelector('[data-feed="destinations"]');
  document.getElementById('destinationPinnedGrid').replaceChildren();
  document.getElementById('destinationPinnedSection').hidden = true;
  setPinnedDestinationsExpanded(false);
  destinationCarouselIntervals.forEach((interval) =>
    window.clearInterval(interval),
  );
  destinationCarouselIntervals.length = 0;

  const groups = new Map();
  items.forEach((item) => {
    const label = window.siteDataText(
      text(item.type),
      localizedText('Khác', 'Other'),
    );
    const key = label.toLocaleLowerCase('vi');
    if (!groups.has(key)) groups.set(key, { label, items: [] });
    groups.get(key).items.push(item);
  });
  const categories = [...groups.values()].map(({ label, items: groupItems }) =>
    createDestinationCategory(label, groupItems),
  );
  feed.replaceChildren(...categories);
  setFeedState(
    'destinations',
    localizedText(
      `${items.length} điểm đến trong ${categories.length} nhóm.`,
      `${items.length} destinations in ${categories.length} categories.`,
    ),
  );
  applySearch();
  renderDatabaseMedia(data);
  void loadDestinationInteractions(items.map(destinationIdentity)).catch(
    (error) => {
      console.error('Không thể tải tương tác điểm đến.', error);
      setDestinationInteractionStatus(
        localizedText(
          'Không thể tải lượt thích, đánh giá và điểm đã ghim.',
          'Could not load likes, ratings, and pinned destinations.',
        ),
        true,
      );
    },
  );
}

function sortDestinationLists() {
  const getStats = (item) => {
    const identity =
      item instanceof HTMLElement
        ? {
            source: item.dataset.destinationSource,
            id: item.dataset.destinationId,
          }
        : destinationIdentity(item);
    return destinationInteractionStates.get(
      destinationIdentityKey(identity),
    );
  };
  destinationItems = sortByDestinationPopularity(destinationItems, getStats);

  document.querySelectorAll('.destination-category').forEach((category) => {
    category
      .querySelectorAll('.destination-mini-track, .destination-category-grid')
      .forEach((list) => {
        list.replaceChildren(
          ...sortByDestinationPopularity([...list.children], getStats),
        );
      });
    refreshDestinationCategory(category);
  });
}

function emptyDestinationInteractionState(identity) {
  return {
    ...identity,
    likeCount: 0,
    commentCount: 0,
    visitCount: 0,
    ratingCount: 0,
    averageRating: null,
    userRating: null,
    liked: false,
    pinned: false,
  };
}

async function loadDestinationInteractions(destinations) {
  const unique = [
    ...new Map(
      destinations
        .filter((destination) => destination.id)
        .map((destination) => [
          destinationIdentityKey(destination),
          destination,
        ]),
    ).values(),
  ];
  for (let offset = 0; offset < unique.length; offset += 100) {
    const batch = unique.slice(offset, offset + 100);
    const query = new URLSearchParams({
      destinations: JSON.stringify(batch),
    });
    const response = await fetch(
      window.siteApiUrl(`/api/destination-interactions?${query}`),
    );
    if (!response.ok) {
      throw new Error(
        `Tải tương tác điểm đến thất bại (HTTP ${response.status}).`,
      );
    }
    const result = await response.json();
    if (
      typeof result?.authenticated !== 'boolean' ||
      !Array.isArray(result.interactions)
    ) {
      throw new Error('Dữ liệu tương tác điểm đến không hợp lệ.');
    }
    destinationSessionCheck = result.authenticated;
    result.interactions.forEach((state) => {
      if (
        typeof state?.source === 'string' &&
        typeof state?.id === 'string'
      ) {
        destinationInteractionStates.set(
          destinationIdentityKey(state),
          state,
        );
      }
    });
  }
  sortDestinationLists();
  updateDestinationInteractionCards();
  renderPinnedDestinations();
  applySearch();
}

function updateDestinationInteractionCards() {
  document
    .querySelectorAll('.destination-main-card, .destination-mini-card')
    .forEach((card) => {
      const identity = {
        source: card.dataset.destinationSource,
        id: card.dataset.destinationId,
      };
      const state =
        destinationInteractionStates.get(
          destinationIdentityKey(identity),
        ) ?? emptyDestinationInteractionState(identity);
      const visitCount = card.querySelector('.destination-visit-total');
      if (visitCount) {
        visitCount.textContent = String(state.visitCount);
      }
      card.dataset.visited = String(state.visited);
      card.dataset.pinned = String(Boolean(state.pinned));

      if (!card.classList.contains('destination-main-card')) return;

      const like = card.querySelector('[data-destination-action="like"]');
      const targetLabel =
        card.dataset.destinationLabel ||
        localizedText('điểm đến', 'destination');
      like.querySelector('.destination-action-icon').textContent = state.liked
        ? '♥'
        : '♡';
      like.querySelector('.destination-like-count').textContent = String(
        state.likeCount,
      );
      like.setAttribute('aria-pressed', String(state.liked));
      like.setAttribute(
        'aria-label',
        localizedText(
          `${state.liked ? 'Bỏ thích' : 'Thích'} ${targetLabel}, ${state.likeCount} lượt`,
          `${state.liked ? 'Unlike' : 'Like'} ${targetLabel}, ${state.likeCount} likes`,
        ),
      );

      const comments = card.querySelector(
        '[data-destination-action="comments"]',
      );
      comments.querySelector('.destination-comment-count').textContent =
        String(state.commentCount);

      card
        .querySelectorAll('[data-destination-action="rating"]')
        .forEach((star) => {
          const value = Number(star.dataset.rating);
          const selected = state.userRating === value;
          star.classList.toggle('is-selected', value <= (state.userRating ?? 0));
          star.setAttribute('aria-pressed', String(selected));
        });
      card.querySelector('.destination-rating-summary').textContent =
        `${state.averageRating?.toFixed(1) ?? '0.0'} (${state.ratingCount})`;

      const pin = card.querySelector('[data-destination-action="pin"]');
      pin.classList.toggle('is-pinned', state.pinned);
      pin.setAttribute('aria-pressed', String(state.pinned));
      pin.setAttribute(
        'aria-label',
        localizedText(
          `${state.pinned ? 'Bỏ ghim' : 'Ghim'} ${targetLabel}`,
          `${state.pinned ? 'Unpin' : 'Pin'} ${targetLabel}`,
        ),
      );
      pin.title = localizedText(
        state.pinned ? 'Đã ghim' : `Ghim ${targetLabel}`,
        state.pinned ? 'Pinned' : `Pin ${targetLabel}`,
      );
    });
  applyDestinationViewFilter();
}

function applyDestinationViewFilter() {
  document
    .querySelectorAll('.destination-main-card, .destination-mini-card')
    .forEach((card) => {
      const isVisited = card.dataset.visited === 'true';
      const isPinned = card.dataset.pinned === 'true';
      const isPinnedCard = card.classList.contains('destination-pinned-card');
      const hiddenByPin = isPinned && !isPinnedCard;
      const hiddenByVisit =
        destinationViewTab === 'visited'
          ? !isVisited
          : destinationViewTab === 'unvisited'
            ? isVisited
            : false;
      card.dataset.viewHidden = String(hiddenByPin || hiddenByVisit);
    });
  document
    .querySelectorAll('.destination-category')
    .forEach(refreshDestinationCategory);
  const pinnedSection = document.getElementById('destinationPinnedSection');
  if (pinnedSection) {
    pinnedSection.hidden =
      destinationViewTab === 'visited'
        ? !pinnedSection.querySelector(
            '.destination-pinned-card:not([data-view-hidden="true"])',
          )
        : destinationViewTab === 'unvisited'
          ? !pinnedSection.querySelector(
              '.destination-pinned-card:not([data-view-hidden="true"])',
            )
          : !pinnedSection.querySelector(
              '.destination-pinned-card:not([hidden])',
            );
  }
}

document
  .querySelectorAll('[data-destination-view-tab]')
  .forEach((button) => {
    button.addEventListener('click', () => {
      destinationViewTab = button.dataset.destinationViewTab;
      document
        .querySelectorAll('[data-destination-view-tab]')
        .forEach((tab) => {
          const active = tab === button;
          tab.classList.toggle('active', active);
          tab.setAttribute('aria-pressed', String(active));
        });
      applyDestinationViewFilter();
    });
  });

function renderPinnedDestinations() {
  const section = document.getElementById('destinationPinnedSection');
  const grid = document.getElementById('destinationPinnedGrid');
  const pinnedItems = destinationItems.filter((item) => {
    const identity = destinationIdentity(item);
    return destinationInteractionStates.get(
      destinationIdentityKey(identity),
    )?.pinned;
  });
  grid.replaceChildren(
    ...pinnedItems.map((item) => createDestinationCard(item, false, true)),
  );
  section.hidden = pinnedItems.length === 0;
  if (!pinnedItems.length) setPinnedDestinationsExpanded(false);
  updateDestinationInteractionCards();
}

function setDestinationInteractionStatus(message, isError = false) {
  const status = document.getElementById('destinationInteractionStatus');
  status.textContent = message;
  status.classList.toggle('is-error', isError);
}

function loginForDestinationInteractions() {
  const returnTo = `${window.location.pathname}${window.location.search}`;
  window.location.assign(
    `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}`,
  );
}

async function ensureDestinationUser() {
  if (destinationSessionCheck === true) return true;
  if (destinationSessionCheck === false) {
    loginForDestinationInteractions();
    return false;
  }
  const response = await fetch('/api/user/session');
  if (response.status === 401) {
    destinationSessionCheck = false;
    loginForDestinationInteractions();
    return false;
  }
  if (!response.ok) {
    throw new Error(
      `Không thể kiểm tra đăng nhập (HTTP ${response.status}).`,
    );
  }
  destinationSessionCheck = true;
  return true;
}

async function sendDestinationInteraction(path, payload) {
  const response = await fetch(`/api/destination-interactions/${path}`, {
    method: path === 'comments' ? 'POST' : 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (response.status === 401) {
    destinationSessionCheck = false;
    loginForDestinationInteractions();
    return false;
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(
      Array.isArray(result.message)
        ? result.message.join(', ')
        : result.message || `Lưu tương tác thất bại (HTTP ${response.status}).`,
    );
  }
  return true;
}

function formatCommentDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat(IS_ENGLISH ? 'en-GB' : 'vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
}

async function loadDestinationComments(destination) {
  const status = document.getElementById('destinationCommentsStatus');
  const list = document.getElementById('destinationCommentsList');
  status.classList.remove('is-error');
  status.textContent = localizedText('Đang tải bình luận...', 'Loading comments...');
  list.replaceChildren();
  const query = new URLSearchParams(destination);
  const response = await fetch(
    `/api/destination-interactions/comments?${query}`,
  );
  if (!response.ok) {
    throw new Error(`Tải bình luận thất bại (HTTP ${response.status}).`);
  }
  const result = await response.json();
  if (!Array.isArray(result?.comments)) {
    throw new Error('Dữ liệu bình luận không hợp lệ.');
  }
  if (result.comments.length === 0) {
    status.textContent = localizedText(
      'Chưa có bình luận nào. Hãy chia sẻ cảm nhận của bạn.',
      'No comments yet. Share your thoughts.',
    );
    return;
  }
  status.textContent = localizedText(
    `${result.comments.length} bình luận gần đây`,
    `${result.comments.length} recent comments`,
  );
  const commentsById = new Map(
    result.comments.map((comment) => [comment.id, comment]),
  );
  const repliesByParent = new Map();
  const roots = [];
  result.comments.forEach((comment) => {
    const parent = commentsById.get(comment.parentCommentId);
    if (parent && !parent.parentCommentId) {
      const replies = repliesByParent.get(parent.id) ?? [];
      replies.push(comment);
      repliesByParent.set(parent.id, replies);
    } else {
      roots.push(comment);
    }
  });
  roots.forEach((comment) => {
    const article = createDestinationComment(comment, true);
    const replies = repliesByParent.get(comment.id) ?? [];
    if (replies.length > 0) {
      const replyList = document.createElement('div');
      replyList.className = 'destination-comment-replies';
      replies
        .slice()
        .reverse()
        .forEach((reply) => {
          replyList.append(createDestinationComment(reply, false));
        });
      article.append(replyList);
    }
    list.append(article);
  });
}

function createDestinationComment(comment, canReply) {
  const article = document.createElement('article');
  article.className = 'destination-comment';
  const header = document.createElement('div');
  header.className = 'destination-comment-header';
  const author = document.createElement('strong');
  author.textContent = text(comment.author) || localizedText('Người dùng', 'User');
  const date = document.createElement('time');
  date.textContent = formatCommentDate(comment.createdAt);
  header.append(author, date);
  const content = document.createElement('p');
  content.textContent = text(comment.content);
  article.append(header, content);
  if (canReply && destinationSessionCheck === true) {
    const reply = document.createElement('button');
    reply.type = 'button';
    reply.className = 'destination-comment-reply-button';
    reply.dataset.commentId = comment.id;
    reply.dataset.commentAuthor = author.textContent;
    reply.textContent = localizedText('Phản hồi', 'Reply');
    article.append(reply);
  }
  return article;
}

async function updateDestinationCommentAccess() {
  if (destinationSessionCheck === null) {
    const response = await fetch('/api/user/session');
    if (response.status === 401) {
      destinationSessionCheck = false;
    } else if (!response.ok) {
      throw new Error(
        `Không thể kiểm tra đăng nhập (HTTP ${response.status}).`,
      );
    } else {
      destinationSessionCheck = true;
    }
  }
  document.getElementById('destinationCommentForm').hidden =
    destinationSessionCheck !== true;
  document.getElementById('destinationCommentsLogin').hidden =
    destinationSessionCheck === true;
  return destinationSessionCheck === true;
}

function setDestinationCommentReply(commentId = null, authorName = '') {
  activeCommentParentId = commentId;
  const label = document.querySelector(
    'label[for="destinationCommentInput"]',
  );
  label.textContent = commentId
    ? localizedText(
        `Phản hồi ${authorName}`,
        `Reply to ${authorName}`,
      )
    : localizedText('Viết bình luận', 'Write a comment');
  document.getElementById('destinationCommentCancelReply').hidden =
    commentId === null;
}

async function handleDestinationAction(button) {
  const identity = {
    source: button.dataset.destinationSource,
    id: button.dataset.destinationId,
  };
  if (!identity.source || !identity.id) {
    throw new Error('Không xác định được điểm đến.');
  }
  const action = button.dataset.destinationAction;
  if (action === 'comments') {
    const item = destinationItems.find(
      (destination) =>
        destinationIdentityKey(destinationIdentity(destination)) ===
        destinationIdentityKey(identity),
    );
    activeCommentDestination = identity;
    document.getElementById('destinationCommentsTitle').textContent =
      localizedText('Bình luận về ', 'Comments for ') +
      (text(item?.name) || localizedText('điểm đến', 'this destination'));
    setDestinationCommentReply();
    document.getElementById('destinationCommentsDialog').showModal();
    try {
      await updateDestinationCommentAccess();
      await loadDestinationComments(identity);
    } catch (error) {
      const status = document.getElementById('destinationCommentsStatus');
      status.textContent =
        error.message ||
        localizedText('Không thể tải bình luận.', 'Could not load comments.');
      status.classList.add('is-error');
      throw error;
    }
    return;
  }

  if (!(await ensureDestinationUser())) return;

  const state =
    destinationInteractionStates.get(destinationIdentityKey(identity)) ??
    emptyDestinationInteractionState(identity);
  let path;
  let payload;
  if (action === 'like') {
    path = 'like';
    payload = { ...identity, liked: !state.liked };
  } else if (action === 'pin') {
    path = 'pin';
    payload = { ...identity, pinned: !state.pinned };
  } else if (action === 'rating') {
    path = 'rating';
    payload = { ...identity, rating: Number(button.dataset.rating) };
  } else {
    return;
  }
  if (!(await sendDestinationInteraction(path, payload))) return;
  await loadDestinationInteractions([identity]);
  setDestinationInteractionStatus('');
}

async function submitDestinationComment(event) {
  event.preventDefault();
  if (!activeCommentDestination) return;
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  const content = document.getElementById('destinationCommentInput').value;
  submit.disabled = true;
  try {
    if (!(await ensureDestinationUser())) return;
    const saved = await sendDestinationInteraction('comments', {
      ...activeCommentDestination,
      content,
      parentCommentId: activeCommentParentId,
    });
    if (!saved) return;
    form.reset();
    setDestinationCommentReply();
    await loadDestinationComments(activeCommentDestination);
    await loadDestinationInteractions([activeCommentDestination]);
  } catch (error) {
    console.error('Không thể gửi bình luận điểm đến.', error);
    document.getElementById('destinationCommentsStatus').textContent =
      error.message || localizedText('Không thể gửi bình luận.', 'Could not post comment.');
    document
      .getElementById('destinationCommentsStatus')
      .classList.add('is-error');
  } finally {
    submit.disabled = false;
  }
}

function bindDestinationInteractions() {
  const root = document.getElementById('destination-catalog');
  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button[data-destination-action]');
    if (!button || !root.contains(button)) return;
    event.preventDefault();
    event.stopPropagation();
    void handleDestinationAction(button).catch((error) => {
      console.error('Không thể lưu tương tác điểm đến.', error);
      setDestinationInteractionStatus(
        error.message ||
          localizedText('Không thể lưu tương tác.', 'Could not save interaction.'),
        true,
      );
    });
  });
  document
    .getElementById('destinationCommentForm')
    .addEventListener('submit', (event) => {
      void submitDestinationComment(event);
    });
  document
    .getElementById('destinationCommentsClose')
    .addEventListener('click', () => {
      document.getElementById('destinationCommentsDialog').close();
    });
  document
    .getElementById('destinationCommentsList')
    .addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest('.destination-comment-reply-button');
      if (!button) return;
      setDestinationCommentReply(
        button.dataset.commentId,
        button.dataset.commentAuthor,
      );
      document.getElementById('destinationCommentInput').focus();
    });
  document
    .getElementById('destinationCommentCancelReply')
    .addEventListener('click', () => setDestinationCommentReply());
  document
    .getElementById('destinationCommentsLoginButton')
    .addEventListener('click', loginForDestinationInteractions);
}

function createEventCard(item, key) {
  const isFestival = key === 'le-hoi';
  return makeCard({
    title: isFestival ? item.tenLeHoi : item.tenSuKien,
    image: safeUrl(item.imageUrl) || databaseImage(item.files),
    meta: dateRange(item.tuNgay, item.denNgay),
    summary: isFestival ? item.noiDungChinh : item.noiDung,
    fields: [
      [localizedText('Địa điểm', 'Location'), item.diaDiem || item.tenXaPhuong],
      [localizedText('Quy mô', 'Scale'), item.quyMo],
      [
        localizedText('Đơn vị', 'Organization'),
        item.donViQuanLy?.tenDonVi || item.donViQuanLy,
      ],
    ],
    linkLabel: localizedText('Thông tin chi tiết', 'Details'),
  });
}

function eventDate(item) {
  return dateValue(item.tuNgay);
}

function renderFestivalCatalog() {
  const keys = ['le-hoi', 'su-kien'];
  const availableKeys = keys.filter((key) =>
    Array.isArray(FEED_DATA.get(key)),
  );
  if (availableKeys.length === 0) return;

  const labelByKey = {
    'le-hoi': localizedText(
      'Lễ hội truyền thống',
      'Traditional festivals',
    ),
    'su-kien': localizedText(
      'Sự kiện văn hóa, thể thao và du lịch',
      'Culture, sports, and tourism events',
    ),
  };
  const itemsByKey = new Map(
    availableKeys.map((key) => [
      key,
      FEED_DATA.get(key).map((item) => {
        const isFestival = key === 'le-hoi';
        const locality = text(item.diaDiem) || text(item.tenXaPhuong);
        const details = [dateRange(item.tuNgay, item.denNgay), locality]
          .filter(Boolean)
          .join(' · ');
        return {
          ...item,
          name: text(isFestival ? item.tenLeHoi : item.tenSuKien),
          type: labelByKey[key],
          source: isFestival ? 'festivals' : 'cultural-events',
          group: 'events',
          detailFeed: key,
          interactionLabel: localizedText(
            isFestival ? 'lễ hội' : 'sự kiện',
            isFestival ? 'festival' : 'event',
          ),
          displayDetails: details,
          shortDescription: isFestival
            ? item.noiDungChinh
            : item.noiDung,
        };
      }),
    ]),
  );
  destinationItems = availableKeys.flatMap((key) => itemsByKey.get(key));
  destinationInteractionStates.clear();
  destinationCarouselIntervals.forEach((interval) =>
    window.clearInterval(interval),
  );
  destinationCarouselIntervals.length = 0;

  const categories = availableKeys.map((key) =>
    createDestinationCategory(labelByKey[key], itemsByKey.get(key)),
  );
  document
    .getElementById('festivalCatalogList')
    .replaceChildren(...categories);
  availableKeys.forEach((key) => {
    setFeedState(
      key,
      localizedText(
        `${itemsByKey.get(key).length} mục dữ liệu.`,
        `${itemsByKey.get(key).length} records.`,
      ),
    );
  });
  applySearch();
  void loadDestinationInteractions(destinationItems.map(destinationIdentity)).catch(
    (error) => {
      console.error('Không thể tải tương tác lễ hội và sự kiện.', error);
      setDestinationInteractionStatus(
        localizedText(
          'Không thể tải lượt thích, đánh giá và mục đã ghim.',
          'Could not load likes, ratings, and pinned events.',
        ),
        true,
      );
    },
  );
}

function renderEventFeed(key) {
  const items = FEED_DATA.get(key);
  if (!Array.isArray(items)) return;
  if (document.body.dataset.festivalPage === 'true') {
    renderFestivalCatalog();
    return;
  }
  const filtered =
    activeMonth === 'all'
      ? items
      : items.filter((item) => {
          const date = eventDate(item);
          return (
            date &&
            date.getFullYear() === new Date().getFullYear() &&
            date.getMonth() === Number(activeMonth)
          );
        });
  renderCards(key, filtered, (item) => createEventCard(item, key));
}

function renderEventTimeline() {
  const container = document.getElementById('eventMonths');
  if (!container) return;
  const year = new Date().getFullYear();
  document.getElementById('eventYear').textContent = String(year);
  const events = ['le-hoi', 'su-kien'].flatMap((key) => {
    const items = FEED_DATA.get(key);
    return Array.isArray(items)
      ? items
          .map(eventDate)
          .filter((date) => date && date.getFullYear() === year)
      : [];
  });
  const counts = Array.from({ length: 12 }, () => 0);
  events.forEach((date) => counts[date.getMonth()]++);
  container.replaceChildren();
  const allLabel = localizedText('Tất cả', 'All');
  const eventLabel = localizedText('sự kiện', 'events');
  [
    ['all', allLabel, events.length],
    ...MONTH_NAMES.map((month, index) => [String(index), month, counts[index]]),
  ].forEach(([value, name, count]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.month = value;
    button.setAttribute('aria-pressed', String(activeMonth === value));
    const label = document.createElement('span');
    label.textContent = name;
    const total = document.createElement('strong');
    total.textContent = `${count} ${eventLabel}`;
    button.append(label, total);
    button.addEventListener('click', () => {
      activeMonth = value;
      renderEventTimeline();
      ['le-hoi', 'su-kien'].forEach(renderEventFeed);
    });
    container.append(button);
  });
}

function renderMetrics(key, data, definitions) {
  const grid = document.querySelector(`[data-feed="${key}"]`);
  grid.replaceChildren();
  definitions.forEach(([field, label, suffix = '']) => {
    const value = data[field];
    if (value === undefined || value === null || value === '') return;
    const metric = document.createElement('article');
    metric.className = 'metric-card';
    const number = document.createElement('strong');
    number.textContent = `${Number.isFinite(Number(value)) ? Number(value).toLocaleString(IS_ENGLISH ? 'en-US' : 'vi-VN') : text(value)}${suffix}`;
    const caption = document.createElement('span');
    caption.textContent = label;
    metric.append(number, caption);
    grid.append(metric);
  });
  if (grid.childElementCount === 0) {
    const empty = document.createElement('p');
    empty.className = 'feed-state';
    empty.textContent = localizedText(
      'CSDL hiện chưa có chỉ số để hiển thị.',
      'No database metrics are available.',
    );
    grid.append(empty);
  }
  setFeedState(
    key,
    localizedText('Số liệu từ CSDL PostgreSQL.', 'Statistics from PostgreSQL.'),
  );
}

function renderTraditionalSports(items) {
  renderCards('the-thao-dan-toc', items, (item) =>
    makeCard({
      title:
        text(item.tenMonTheThao) ||
        localizedText('Môn thể thao dân tộc', 'Traditional sport'),
      meta:
        item.tenHinhThuc ||
        localizedText('THỂ THAO DÂN TỘC', 'TRADITIONAL SPORTS'),
      fields: [
        [localizedText('Địa phương', 'Locality'), item.tenXaPhuong],
        [localizedText('Số người tham gia', 'Participants'), item.soNguoi],
        [localizedText('Giải truyền thống', 'Traditional competition'), item.giaiTruyenThong],
        [localizedText('Nguồn gốc', 'Origin'), item.nguonGoc],
      ],
    }),
  );
}

function renderPublicSports(items) {
  renderCards('giai-the-thao', items, (item) =>
    makeCard({
      title:
        text(item.tenGiai) ||
        localizedText('Giải thể thao quần chúng', 'Community sports competition'),
      meta:
        item.tenMonTheThao ||
        localizedText('THỂ THAO QUẦN CHÚNG', 'COMMUNITY SPORTS'),
      fields: [
        [localizedText('Địa phương', 'Locality'), item.tenXaPhuong],
        [localizedText('Địa điểm', 'Location'), item.diaDiem],
        [localizedText('Vận động viên', 'Athletes'), item.soVdv],
        [localizedText('Người tham gia', 'Participants'), item.soNguoiThamGia],
      ],
    }),
  );
}

function renderIndustrySummary(items) {
  renderCards('tong-hop', items, (item) =>
    makeCard({
      title:
        item.tenDiem ||
        localizedText(
          `Nội dung tổng hợp ${text(item.id)}`,
          `Industry record ${text(item.id)}`,
        ),
      image: databaseImage(item.files),
      meta: item.phanLoai
        ? localizedText(
            `Phân loại ${text(item.phanLoai)}`,
            `Category: ${text(item.phanLoai)}`,
          )
        : localizedText('TỔNG HỢP TOÀN NGÀNH', 'INDUSTRY OVERVIEW'),
      summary: item.moTa,
      fields: [
        [localizedText('Địa chỉ', 'Address'), item.diaChi],
        [
          localizedText('Thời gian', 'Date'),
          dateRange(item.tuNgay, item.denNgay),
        ],
      ],
    }),
  );
}

function renderDatabaseMedia(data) {
  const places = Array.isArray(data?.places) ? data.places : [];
  const items = places.flatMap((place) =>
    (Array.isArray(place.media) ? place.media : []).map((media) => ({
      ...media,
      placeName: place.name,
      placeImage: place.imageUrl,
    })),
  );
  const grid = document.querySelector('[data-feed="database-media"]');
  grid.replaceChildren();
  items.forEach((item) => {
    const url = safeUrl(item.url);
    if (!url) return;

    const card = document.createElement('article');
    card.className = 'resource-card';
    const content = document.createElement('div');
    content.className = 'resource-card-content';
    const meta = document.createElement('span');
    meta.className = 'card-meta';
    meta.textContent =
      item.type === 'video'
        ? localizedText('VIDEO', 'VIDEO')
        : localizedText('ÂM THANH', 'AUDIO');
    const heading = document.createElement('h4');
    heading.textContent = window.siteDataText(
      item.title || item.placeName,
      'Tư liệu',
    );
    content.append(meta, heading);

    const player = document.createElement(
      item.type === 'video' ? 'video' : 'audio',
    );
    player.className = 'database-media-player';
    player.controls = true;
    player.preload = 'metadata';
    player.src = url;
    player.setAttribute('aria-label', heading.textContent);
    if (item.type === 'video') {
      player.playsInline = true;
      const poster = safeUrl(item.thumbnail || item.placeImage);
      if (poster) player.poster = poster;
    }

    card.append(content, player);
    grid.append(card);
  });
  setFeedState(
    'database-media',
    localizedText(
      `${grid.childElementCount} tư liệu từ CSDL.`,
      `${grid.childElementCount} database media items.`,
    ),
  );
  applySearch();
}

function renderFeed(key, data) {
  switch (key) {
    case 'catalog':
      renderDatabaseDestinations(data);
      break;
    case 'le-hoi':
    case 'su-kien':
      renderEventFeed(key);
      renderEventTimeline();
      break;
    case 'cong-tac-gia-dinh':
      renderMetrics(key, data, [
        ['namBaoCao', localizedText('Năm báo cáo', 'Report year')],
        [
          'tyLeGiaDinhVanHoa',
          localizedText('Tỷ lệ gia đình văn hóa', 'Culturally recognized households'),
          '%',
        ],
        [
          'soHoGiaDinhChaMeSongVoiCon',
          localizedText('Hộ gia đình cha mẹ sống cùng con', 'Households with parents and children'),
        ],
        [
          'soHoGiaDinh1TheHe',
          localizedText('Hộ gia đình một thế hệ', 'Single-generation households'),
        ],
        [
          'soHoGiaDinh2TheHe',
          localizedText('Hộ gia đình hai thế hệ', 'Two-generation households'),
        ],
        [
          'soHoGiaDinh3TheHeTroLen',
          localizedText('Hộ gia đình từ ba thế hệ', 'Three-or-more-generation households'),
        ],
        ['soHoGiaDinhKhac', localizedText('Hộ gia đình nhóm khác', 'Other households')],
      ]);
      break;
    case 'the-thao-dan-toc':
      renderTraditionalSports(data);
      break;
    case 'giai-the-thao':
      renderPublicSports(data);
      break;
    case 'the-thao-thanh-tich':
      renderMetrics(key, data, [
        ['namBaoCao', localizedText('Năm báo cáo', 'Report year')],
        ['soVanDongVien', localizedText('Vận động viên', 'Athletes')],
        ['soHuyChuongToanQuoc', localizedText('Huy chương toàn quốc', 'National medals')],
        ['soGiaiTheThaoQuanChung', localizedText('Giải thể thao quần chúng', 'Community sports competitions')],
      ]);
      break;
    case 'tong-hop':
      renderIndustrySummary(data);
      break;
    case 'cam-nang-atlas':
      renderAtlasHandbooks(data);
      break;
  }
}

function setFeedState(
  key,
  message,
  isError = false,
  retry = false,
  retryKey = key,
) {
  const state = document.querySelector(`[data-state-for="${key}"]`);
  if (!state) return;
  state.replaceChildren();
  state.classList.toggle('is-error', isError);
  state.append(document.createTextNode(message));
  if (retry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = localizedText('Thử lại', 'Retry');
    button.addEventListener('click', () => loadFeed(retryKey, true));
    state.append(button);
  }
}

async function loadFeed(key, force = false) {
  if (!force && FEED_DATA.has(key)) return;
  if (!force && FEED_REQUESTS.has(key)) return FEED_REQUESTS.get(key);
  const request = (async () => {
    const stateKeys =
      key === 'catalog' ? ['destinations', 'database-media'] : [key];
    stateKeys.forEach((stateKey) =>
      setFeedState(
        stateKey,
        localizedText('Đang tải dữ liệu...', 'Loading data...'),
      ),
    );
    try {
      const path =
        key === 'catalog'
          ? '/api/map/catalog'
          : key === 'cam-nang-atlas'
            ? '/api/handbooks'
            : `${API_ROOT}/${key}`;
      const response = await fetch(window.siteApiUrl(path));
      if (!response.ok) {
        throw new Error(`Máy chủ trả về HTTP ${response.status}`);
      }
      const data = await response.json();
      if (data === null || typeof data !== 'object') {
        throw new Error('Dữ liệu không đúng định dạng');
      }
      FEED_DATA.set(key, data);
      renderFeed(key, data);
    } catch (error) {
      FEED_DATA.delete(key);
      stateKeys.forEach((stateKey) =>
        setFeedState(
          stateKey,
          localizedText(
            'Không thể tải dữ liệu từ PostgreSQL.',
            'Unable to load data from PostgreSQL.',
          ),
          true,
          true,
          key,
        ),
      );
      console.error(`Không tải được danh mục ${key}:`, error);
    } finally {
      FEED_REQUESTS.delete(key);
    }
  })();
  FEED_REQUESTS.set(key, request);
  return request;
}

function applySearch() {
  const query = document
    .getElementById('resourceSearch')
    .value.trim()
    .toLocaleLowerCase('vi');
  const panel = document.querySelector(`[data-panel="${activeSection}"]`);
  panel
    .querySelectorAll('.resource-card, .destination-mini-card, .faq-item')
    .forEach((item) => {
      const matches =
        !query || item.textContent.toLocaleLowerCase('vi').includes(query);
      if (
        item.classList.contains('destination-main-card') ||
        item.classList.contains('destination-mini-card')
      ) {
        item.dataset.searchHidden = String(!matches);
        if (
          item.classList.contains('destination-pinned-card') ||
          item.classList.contains('destination-mini-card')
        ) {
          item.hidden = !matches;
        }
      } else {
        item.hidden = !matches;
      }
    });
  panel.querySelectorAll('.destination-category').forEach((category) => {
    refreshDestinationCategory(category);
  });
  const pinnedSection = document.getElementById('destinationPinnedSection');
  if (pinnedSection) {
    pinnedSection.hidden =
      !pinnedSection.querySelector('.destination-pinned-card:not([hidden])');
  }
}

function showSection(section) {
  activeSection = section;
  document.body.classList.toggle(
    'destination-view',
    section === 'destinations' ||
      (document.body.dataset.festivalPage === 'true' && section === 'events'),
  );
  updateNavbarState();
  document.querySelectorAll('[data-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.panel !== section;
  });
  const sectionTitles = {
    destinations: 'Điểm đến & di sản',
    events: 'Lễ hội & sự kiện',
    culture: 'Văn hóa & thể thao',
    media: 'Học liệu & media',
  };
  const sectionDescriptions = {
    destinations: 'Địa điểm du lịch, di sản và mô tả tài nguyên được đọc từ CSDL PostgreSQL.',
    events: 'Lễ hội, sự kiện văn hóa và thông tin tổ chức được lấy trực tiếp từ dữ liệu của dự án.',
    culture: 'Thông tin văn hóa, thể thao và tài nguyên cộng đồng theo dữ liệu hiện có.',
    media: 'Bài viết, video, âm thanh, cẩm nang và tư liệu media gắn với từng địa điểm.',
  };
  const pageTitle = document.querySelector('.page-intro h1');
  const pageDescription = document.querySelector('.page-intro > p:last-of-type');
  const breadcrumbTitle = document.querySelector('.content-breadcrumb span:last-child');
  if (pageTitle) pageTitle.textContent = sectionTitles[section];
  if (pageDescription) pageDescription.textContent = sectionDescriptions[section];
  if (breadcrumbTitle) breadcrumbTitle.textContent = sectionTitles[section];
  document.title = `${sectionTitles[section]} | Du lịch Nghệ An`;
  const requestedSearch = new URLSearchParams(window.location.search).get('q');
  document.getElementById('resourceSearch').value = text(requestedSearch);
  document.getElementById('resourceSearch').placeholder =
    section === 'destinations'
      ? localizedText('Tìm điểm đến...', 'Search destinations...')
      : localizedText(
          'Tìm trong danh mục đang mở...',
          'Search the current section...',
        );
  applySearch();
  FEEDS_BY_SECTION[section].forEach((key) => loadFeed(key));
}

document
  .getElementById('resourceSearch')
  .addEventListener('input', applySearch);

document.addEventListener('ai-search-filter-change', (event) => {
  const theme = event.detail?.theme || 'all';
  const themeTerms = {
    heritage: ['di tích', 'đền', 'chùa', 'tâm linh', 'lăng mộ'],
    nature: ['thiên nhiên', 'sinh thái', 'vườn quốc gia', 'thác', 'rừng'],
    sea: ['biển', 'đảo', 'cửa lò', 'bãi tắm'],
    culture: ['văn hóa', 'làng nghề', 'di sản'],
    festival: ['lễ hội', 'sự kiện', 'festival'],
    service: ['tour', 'lưu trú', 'khách sạn', 'nhà nghỉ', 'dịch vụ'],
    vinh: ['vinh'],
  };
  const terms = themeTerms[theme] || [];
  document
    .querySelectorAll(
      '[data-panel] .resource-card, [data-panel] .destination-main-card, [data-panel] .destination-mini-card',
    )
    .forEach((card) => {
      if (!terms.length) {
        card.hidden = false;
        return;
      }
      const text = card.textContent.toLocaleLowerCase('vi');
      card.hidden = !terms.some((term) => text.includes(term));
    });
});

bindDestinationInteractions();

window.addEventListener('resize', () => {
  document
    .querySelectorAll('.destination-category')
    .forEach(updateDestinationMiniControls);
});

const handbookViewerDialog = document.getElementById('handbookViewerDialog');
const handbookViewer = document.getElementById('handbookViewer');
const handbookViewerTitle = document.getElementById('handbookViewerTitle');

function renderAtlasHandbooks(items) {
  const grid = document.querySelector('[data-feed="cam-nang-atlas"]');
  grid.replaceChildren();
  items.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'resource-card';
    const content = document.createElement('div');
    content.className = 'resource-card-content';
    const category = document.createElement('span');
    category.className = 'card-meta';
    category.textContent = item.category || 'CẨM NANG NGHỆ AN';
    const title = document.createElement('h4');
    title.textContent = item.title;
    content.append(category, title);
    if (item.description) {
      const description = document.createElement('p');
      description.textContent = item.description;
      content.append(description);
    }
    const openButton = document.createElement('button');
    openButton.className = 'handbook-open';
    openButton.type = 'button';
    openButton.textContent = 'Đọc cẩm nang';
    openButton.addEventListener('click', () => {
      handbookViewerTitle.textContent = item.title;
      handbookViewer.src = `/api/handbooks/${encodeURIComponent(item.id)}/file`;
      handbookViewer.hidden = false;
      handbookViewerDialog.showModal();
    });
    content.append(openButton);
    card.append(content);
    addCardDetail(card, 'cam-nang-atlas', item);
    grid.append(card);
  });
  setFeedState(
    'cam-nang-atlas',
    items.length ? `${items.length} cẩm nang.` : 'Chưa có cẩm nang được xuất bản.',
  );
  applySearch();
}

document
  .getElementById('handbookViewerClose')
  .addEventListener('click', () => handbookViewerDialog.close());
handbookViewerDialog.addEventListener('click', (event) => {
  if (event.target === handbookViewerDialog) handbookViewerDialog.close();
});
handbookViewerDialog.addEventListener('close', () => {
  handbookViewer.removeAttribute('src');
  handbookViewer.hidden = true;
  handbookViewerTitle.textContent = '';
});

bindPinnedDestinationsToggle();
showSection(activeSection);

function updateNavbarState() {
  document
    .querySelector('#navbar')
    ?.classList.toggle('scrolled', window.scrollY > 40);
}

window.addEventListener('scroll', updateNavbarState, { passive: true });
updateNavbarState();

if (typeof window.lucide !== 'undefined') {
  window.lucide.createIcons();
}
