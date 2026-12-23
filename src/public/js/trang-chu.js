import {
  computeDestinationCompleteness,
  sortByDestinationPopularity,
} from './diem-den-xep-hang.js';

const featuredGrid = document.getElementById('featuredDestinations');
const eventsGrid = document.getElementById('homeEvents');
const mediaGrid = document.getElementById('homeMedia');
const heroPanoramaBackground = document.getElementById(
  'heroPanoramaBackground',
);

if (typeof AOS !== 'undefined') {
  AOS.init({ duration: 800, once: true, easing: 'ease-out', offset: 50 });
}

function renderIcons() {
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

renderIcons();
window.addEventListener('load', renderIcons, { once: true });

const preloader = document.getElementById('preloader');
const hidePreloader = () => preloader?.classList.add('hidden');
window.addEventListener('load', hidePreloader, { once: true });
window.setTimeout(hidePreloader, 2500);

const navbar = document.getElementById('navbar');
const updateNavbarState = () =>
  navbar?.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', updateNavbarState, { passive: true });
updateNavbarState();

const tripSearchInput = document.getElementById('tripSearch');
const tripSearchSection = document.getElementById('tripSearchSection');
const tripSearchChips = document.querySelectorAll('[data-trip-search]');
if (
  !(tripSearchInput instanceof HTMLInputElement) ||
  !(tripSearchSection instanceof HTMLInputElement)
) {
  if (tripSearchChips.length) {
    console.error('Không thể khởi tạo gợi ý tìm kiếm: thiếu trường tìm kiếm.');
  }
} else {
  tripSearchChips.forEach((chip) => {
    const query = chip.dataset.query;
    const section = chip.dataset.section;
    if (!query || !section) {
      console.error('Gợi ý tìm kiếm thiếu từ khóa hoặc danh mục.');
      return;
    }

    chip.addEventListener('click', () => {
      tripSearchInput.value = query;
      tripSearchSection.value = section;
      document.querySelectorAll('.trip-search-chip').forEach((topic) => {
        topic.setAttribute('aria-pressed', String(topic === chip));
      });
      tripSearchInput.focus();
    });
  });
}

function safeText(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function localizedContent(value, fallback = '') {
  return window.siteDataText(value, fallback);
}

function safeImage(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function detailUrl(place) {
  const identifier = place.id ?? place.name;
  return `/chi-tiet/${encodeURIComponent(String(identifier))}`;
}

function makeImage(src, alt) {
  const image = document.createElement('img');
  image.alt = alt;
  image.loading = 'lazy';
  installImageFallback(image);
  image.src = src;
  return image;
}

function fallbackForImage(image) {
  const description = image.alt.toLocaleLowerCase('vi');
  if (description.includes('cửa lò') || description.includes('biển')) {
    return '/images/tourism/cua-lo-beach.svg';
  }
  if (
    description.includes('pù mát') ||
    description.includes('thác') ||
    description.includes('miền tây')
  ) {
    return '/images/tourism/pu-mat-landscape.svg';
  }
  return '/images/tourism/kim-lien-village.svg';
}

function installImageFallback(image) {
  const replaceWithFallback = () => {
    if (image.dataset.fallbackApplied === 'true') {
      image.hidden = true;
      return;
    }
    image.dataset.fallbackApplied = 'true';
    image.src = fallbackForImage(image);
  };
  image.addEventListener('error', replaceWithFallback);
  if (image.complete && image.currentSrc && image.naturalWidth === 0) {
    replaceWithFallback();
  }
}

function getPublicPanoramaImageUrl(panorama) {
  const source = safeText(panorama.duong_dan_file);
  if (/^\/api\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(source)) {
    const mediaId = Number(panorama.id);
    return Number.isSafeInteger(mediaId) && mediaId > 0
      ? `/api/public/panoramas/360/${mediaId}/image`
      : null;
  }
  return safeImage(source);
}

function getPublicPanoramaImageCandidates(panorama) {
  return [getPublicPanoramaImageUrl(panorama)].filter(Boolean);
}

function canDecodePanorama(url) {
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const timeout = window.setTimeout(() => finish(false), 8000);
    const finish = (loaded) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      resolve(loaded);
    };
    image.onload = () => {
      if (typeof image.decode !== 'function') {
        finish(true);
        return;
      }
      image.decode().then(() => finish(true)).catch(() => finish(false));
    };
    image.onerror = () => finish(false);
    image.src = url;
  });
}

function loadHeroPanoramaStylesheet() {
  return new Promise((resolve, reject) => {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href =
      'https://cdn.jsdelivr.net/npm/@photo-sphere-viewer/core@5.15.1/index.min.css';
    stylesheet.onload = resolve;
    stylesheet.onerror = () =>
      reject(new Error('Không tải được stylesheet ảnh nền 360°.'));
    document.head.append(stylesheet);
  });
}

async function initializeHeroPanoramaViewer(scene) {
  const [viewerModule, autorotateModule] = await Promise.all([
    import('@photo-sphere-viewer/core'),
    import('@photo-sphere-viewer/autorotate-plugin'),
    loadHeroPanoramaStylesheet(),
  ]);
  const { Viewer } = viewerModule;
  const { AutorotatePlugin } = autorotateModule;
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  return {
    viewer: new Viewer({
      container: heroPanoramaBackground,
      panorama: scene.imageUrl,
      caption: scene.title,
      defaultYaw: 0,
      defaultPitch: 0,
      defaultZoomLvl: 50,
      navbar: false,
      mousewheelCtrlKey: false,
      plugins: [
        [
          AutorotatePlugin,
          {
            autostartDelay: prefersReducedMotion ? null : 0,
            autorotateSpeed: '1.2rpm',
          },
        ],
      ],
    }),
    AutorotatePlugin,
  };
}

async function loadHeroPanoramas() {
  if (!heroPanoramaBackground) return;
  const [response, featuredResponse] = await Promise.all([
    fetch('/api/public/panoramas/360'),
    fetch('/api/public/panoramas/360/featured').catch((error) => {
      console.warn('Không tải được thứ tự ảnh nền 360°.', error);
      return null;
    }),
  ]);
  if (!response.ok) {
    throw new Error(`Tải ảnh 360° thất bại (HTTP ${response.status}).`);
  }
  const catalog = await response.json();
  if (!Array.isArray(catalog)) {
    throw new Error('Dữ liệu ảnh 360° không hợp lệ.');
  }

  let featuredMediaIds = [];
  if (featuredResponse?.ok) {
    const featured = await featuredResponse.json();
    if (Array.isArray(featured?.mediaIds)) {
      featuredMediaIds = featured.mediaIds.map(String);
    }
  }

  let backgroundScenes = catalog
    .filter(
      (panorama) =>
        panorama &&
        ['destination', 'festival', 'cultural-event'].includes(
          panorama.target_type,
        ),
    )
    .map((panorama) => ({
      id: String(panorama.id),
      imageCandidates: getPublicPanoramaImageCandidates(panorama),
      unavailable: false,
      title: safeText(
        panorama.object_title,
        safeText(panorama.tieu_de, 'Điểm đến Nghệ An'),
      ),
    }))
    .filter((scene) => scene.imageCandidates.length > 0)
    .filter(
      (scene, index, availableScenes) =>
        availableScenes.findIndex((candidate) => candidate.id === scene.id) ===
        index,
    );

  if (featuredMediaIds.length > 0) {
    backgroundScenes = featuredMediaIds
      .map((id) => backgroundScenes.find((scene) => scene.id === id))
      .filter(Boolean);
  }

  let startSceneIndex = -1;
  let activeImageUrl = null;
  for (let index = 0; index < backgroundScenes.length; index += 1) {
    const scene = backgroundScenes[index];
    for (const candidate of scene.imageCandidates) {
      if (await canDecodePanorama(candidate)) {
        startSceneIndex = index;
        activeImageUrl = candidate;
        break;
      }
    }
    if (activeImageUrl) break;
    scene.unavailable = true;
    console.warn(`Đã bỏ qua ảnh nền 360° không tải được: ${scene.title}`);
  }

  if (activeImageUrl) {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const supportsWebGL = Boolean(
      window.WebGLRenderingContext &&
        document.createElement('canvas').getContext('webgl'),
    );
    if (!supportsWebGL) {
      heroPanoramaBackground.style.backgroundImage =
        `url(${JSON.stringify(activeImageUrl)})`;
    } else {
      let viewer;
      let autorotatePlugin;
      try {
        const initializedViewer = await initializeHeroPanoramaViewer({
          imageUrl: activeImageUrl,
          title: backgroundScenes[startSceneIndex].title,
        });
        viewer = initializedViewer.viewer;
        autorotatePlugin = initializedViewer.AutorotatePlugin;
      } catch (error) {
        console.error('Không thể khởi tạo ảnh nền 360° trang chủ.', error);
        heroPanoramaBackground.style.backgroundImage =
          `url(${JSON.stringify(activeImageUrl)})`;
      }

      if (
        viewer &&
        autorotatePlugin &&
        !prefersReducedMotion &&
        backgroundScenes.length > 1
      ) {
        const autorotate = viewer.getPlugin(autorotatePlugin);
        let currentSceneIndex = startSceneIndex;
        let previousYaw = null;
        let rotatedRadians = 0;
        let autorotationEnabled = autorotate.isEnabled();
        let changingScene = false;

        const advanceScene = async () => {
          if (changingScene) return;
          changingScene = true;
          autorotate.stop();
          try {
            for (let offset = 1; offset < backgroundScenes.length; offset += 1) {
              const nextIndex =
                (currentSceneIndex + offset) % backgroundScenes.length;
              if (nextIndex === currentSceneIndex) continue;
              const scene = backgroundScenes[nextIndex];
              if (scene.unavailable) continue;
              let changed = false;
              for (const candidate of scene.imageCandidates) {
                try {
                  changed = await viewer.setPanorama(candidate, {
                    caption: scene.title,
                  });
                  if (changed) {
                    currentSceneIndex = nextIndex;
                    break;
                  }
                } catch (error) {
                  console.warn(
                    `Không thể tải ảnh nền 360° "${scene.title}".`,
                    error,
                  );
                }
              }
              if (changed) return;
              scene.unavailable = true;
            }
            if (
              !backgroundScenes.some(
                (scene, index) =>
                  index !== currentSceneIndex && !scene.unavailable,
              )
            ) {
              autorotationEnabled = false;
              autorotate.stop();
            }
          } finally {
            rotatedRadians = 0;
            previousYaw = viewer.getPosition().yaw;
            changingScene = false;
            if (autorotationEnabled) autorotate.start();
          }
        };

        viewer.addEventListener('position-updated', ({ position }) => {
          if (changingScene || !autorotationEnabled) {
            previousYaw = position.yaw;
            return;
          }
          if (previousYaw === null) {
            previousYaw = position.yaw;
            return;
          }
          let yawDelta = position.yaw - previousYaw;
          if (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
          if (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
          previousYaw = position.yaw;
          rotatedRadians += Math.abs(yawDelta);
          if (rotatedRadians >= Math.PI * 2) void advanceScene();
        });
        autorotate.addEventListener(
          'autorotate',
          ({ autorotateEnabled: enabled }) => {
            autorotationEnabled = enabled;
            previousYaw = null;
          },
        );
      }
    }
  }

}

async function loadFeaturedHeroMedia() {
  if (!heroPanoramaBackground) return;
  const response = await fetch('/api/public/media/featured-background');
  if (!response.ok) {
    throw new Error(
      `Tải media nền thất bại (HTTP ${response.status}).`,
    );
  }
  const result = await response.json();
  if (!Array.isArray(result?.items)) {
    throw new Error('Dữ liệu media nền không hợp lệ.');
  }
  if (result.items.length === 0) {
    await loadHeroPanoramas();
    return;
  }

  const items = result.items.filter(
    (item) =>
      item &&
      typeof item.url === 'string' &&
      (item.type === 'image' || item.type === 'video'),
  );
  if (items.length === 0) {
    await loadHeroPanoramas();
    return;
  }

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  let currentViewer = null;
  let currentVideo = null;
  let renderToken = 0;

  const retireVideo = (video) => {
    if (!video) return;
    video.classList.remove('is-visible', 'is-loading');
    video.classList.add('is-fading');
    window.setTimeout(() => {
      video.pause();
      video.remove();
    }, 500);
  };

  const renderItem = async (item) => {
    const token = ++renderToken;
    const previousVideo = currentVideo;

    const url = safeImage(item.url);
    if (!url) {
      console.warn('Đã bỏ qua media nền có đường dẫn không hợp lệ.');
      return;
    }
    if (item.type === 'video') {
      const video = document.createElement('video');
      video.autoplay = !reducedMotion;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.preload = reducedMotion ? 'metadata' : 'auto';
      video.src = url;
      const hasVisibleBackground =
        Boolean(previousVideo || currentViewer) ||
        heroPanoramaBackground.style.backgroundImage !== 'none';
      if (hasVisibleBackground) video.classList.add('is-loading');
      if (typeof item.thumbnailUrl === 'string') {
        video.poster = item.thumbnailUrl;
      }
      video.addEventListener('error', () => {
        if (token === renderToken) {
          console.warn(`Không thể tải video nền: ${safeText(item.title)}.`);
        }
      });
      heroPanoramaBackground.append(video);

      const activateVideo = () => {
        if (token !== renderToken) {
          video.remove();
          return;
        }
        if (currentViewer) {
          currentViewer.destroy();
          currentViewer = null;
        }
        heroPanoramaBackground.style.backgroundImage = 'none';
        video.classList.remove('is-loading');
        video.classList.add('is-visible');
        if (previousVideo && previousVideo !== video) {
          retireVideo(previousVideo);
        }
        currentVideo = video;
      };

      if (reducedMotion) {
        if (video.poster) activateVideo();
        else video.remove();
        return;
      }
      try {
        await video.play();
        activateVideo();
      } catch (error) {
        console.warn('Không thể tự phát video nền.', error);
        if (video.poster) {
          activateVideo();
        } else {
          video.remove();
        }
      }
      return;
    }

    if (item.isPanorama) {
      try {
        if (!(await canDecodePanorama(url)) || token !== renderToken) return;
        if (currentViewer) {
          currentViewer.destroy();
          currentViewer = null;
        }
        const initialized = await initializeHeroPanoramaViewer({
          imageUrl: url,
          title: safeText(item.title, 'Điểm đến Nghệ An'),
        });
        if (token !== renderToken) {
          initialized.viewer.destroy();
          return;
        }
        currentViewer = initialized.viewer;
        heroPanoramaBackground.style.backgroundImage = 'none';
        if (previousVideo) {
          retireVideo(previousVideo);
          currentVideo = null;
        }
      } catch (error) {
        console.error('Không thể khởi tạo media nền 360°.', error);
        if (token === renderToken && !previousVideo) {
          heroPanoramaBackground.style.backgroundImage =
            `url(${JSON.stringify(url)})`;
        }
      }
      return;
    }

    if (!(await canDecodePanorama(url)) || token !== renderToken) {
      console.warn(`Không thể tải ảnh nền: ${safeText(item.title)}.`);
      return;
    }
    if (currentViewer) {
      currentViewer.destroy();
      currentViewer = null;
    }
    heroPanoramaBackground.style.backgroundImage =
      `url(${JSON.stringify(url)})`;
    if (previousVideo) {
      retireVideo(previousVideo);
      currentVideo = null;
    }
  };

  let currentIndex = 0;
  await renderItem(items[currentIndex]);
  if (!reducedMotion && items.length > 1) {
    window.setInterval(() => {
      currentIndex = (currentIndex + 1) % items.length;
      void renderItem(items[currentIndex]);
    }, 20000);
  }
}

document
  .querySelectorAll(
    '.about-photo-frame img, .destination-card > img, .event-card > img, .story-feature > img, .video-feature > img',
  )
  .forEach(installImageFallback);

const homeCarouselRefreshers = [];

function refreshHomeCarouselControls() {
  homeCarouselRefreshers.forEach((refresh) => refresh());
}

function bindHomeCarouselControls() {
  document
    .querySelectorAll('.home-carousel-controls[data-carousel-target]')
    .forEach((controls) => {
      const targetId = controls.dataset.carouselTarget;
      const track = targetId ? document.getElementById(targetId) : null;
      const previousButton = controls.querySelector('[data-carousel-prev]');
      const nextButton = controls.querySelector('[data-carousel-next]');
      if (!track || !previousButton || !nextButton) {
        console.error(
          `Không thể khởi tạo carousel "${targetId ?? ''}": thiếu phần tử điều khiển.`,
        );
        return;
      }

      const updateButtons = () => {
        const hasOverflow = track.scrollWidth > track.clientWidth + 1;
        controls.hidden = !hasOverflow;
        previousButton.disabled = !hasOverflow || track.scrollLeft <= 1;
        nextButton.disabled =
          !hasOverflow ||
          track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
      };
      const scrollTrack = (direction) => {
        const card = track.firstElementChild;
        const cardWidth =
          card?.getBoundingClientRect().width ?? track.clientWidth;
        const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
        const behavior = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches
          ? 'auto'
          : 'smooth';
        track.scrollBy({ left: direction * (cardWidth + gap), behavior });
      };

      previousButton.addEventListener('click', () => scrollTrack(-1));
      nextButton.addEventListener('click', () => scrollTrack(1));
      track.addEventListener('scroll', updateButtons, { passive: true });
      window.addEventListener('resize', updateButtons);
      homeCarouselRefreshers.push(updateButtons);
      updateButtons();
    });
}

bindHomeCarouselControls();

function renderDestinations(places) {
  if (!featuredGrid) return;
  const destinations = places
    .filter(
      (place) =>
        place.group === 'destinations' &&
        typeof safeImage(place.imageUrl) === 'string',
    );
  if (!destinations.length) return;

  const cards = destinations.map((place) => {
    const card = document.createElement('article');
    const link = document.createElement('a');
    card.className = 'destination-card home-destination-card';
    card.dataset.destinationSource = place.source || 'database';
    card.dataset.destinationId = String(place.id);
    card.dataset.completenessScore = String(
      computeDestinationCompleteness(place),
    );
    link.className = 'home-destination-main-link';
    link.href = detailUrl(place);
    link.append(makeImage(safeImage(place.imageUrl), localizedContent(place.name)));

    const copy = document.createElement('span');
    const categoryRow = document.createElement('span');
    const type = document.createElement('small');
    type.textContent = localizedContent(place.type, 'Điểm đến');
    categoryRow.className = 'destination-card-category-row';
    categoryRow.append(
      type,
      window.DestinationInteractionWidgets.createStatusBadge(place.status),
    );
    const title = document.createElement('strong');
    title.textContent = localizedContent(place.name, 'Điểm du lịch');
    const linkText = document.createElement('em');
    linkText.textContent = 'Xem thông tin →';
    copy.append(categoryRow, title, linkText);
    link.append(copy);
    card.append(
      link,
      window.DestinationInteractionWidgets.mount(
        { source: place.source || 'database', id: String(place.id) },
        localizedContent(place.name, 'điểm đến'),
      ),
    );
    return card;
  });
  featuredGrid.replaceChildren(...cards);
  refreshHomeCarouselControls();
  void personalizeFeaturedDestinations(destinations, cards).catch((error) => {
    console.error('Không thể cá nhân hóa điểm đến nổi bật.', error);
  });
}

async function personalizeFeaturedDestinations(destinations, cards) {
  const identities = destinations.map((place) => ({
    source: place.source || 'database',
    id: String(place.id),
  }));
  const response = await fetch(
    window.siteApiUrl(
      `/api/destination-interactions?${new URLSearchParams({
        destinations: JSON.stringify(identities),
      })}`,
    ),
    { cache: 'no-store', credentials: 'same-origin' },
  );
  if (!response.ok) {
    throw new Error(`Tải ưu tiên điểm đến thất bại (HTTP ${response.status}).`);
  }
  const result = await response.json();
  if (!Array.isArray(result?.interactions)) {
    throw new Error('Dữ liệu ưu tiên điểm đến không hợp lệ.');
  }
  const states = new Map(
    result.interactions.map((state) => [
      `${state.source}:${state.id}`,
      state,
    ]),
  );
  const rankedCards = sortByDestinationPopularity(cards, (card) => {
    const identity = `${card.dataset.destinationSource}:${card.dataset.destinationId}`;
    return states.get(identity);
  });
  const visibleCards = rankedCards.filter((card) => {
    const identity = `${card.dataset.destinationSource}:${card.dataset.destinationId}`;
    const state = states.get(identity);
    return state?.visited !== true && state?.pinned !== true;
  });
  featuredGrid.replaceChildren(...visibleCards);
  refreshHomeCarouselControls();
}

function renderEvents(places) {
  if (!eventsGrid) return;
  const events = places.filter((place) => place.group === 'events');
  if (!events.length) return;

  const cards = events.map((place) => {
    const card = document.createElement('a');
    card.className = 'event-card';
    card.href = detailUrl(place);
    const dateValue = place.details?.find(
      (item) => item.label === 'Từ ngày',
    )?.value;
    const date = dateValue ? new Date(dateValue) : null;
    const dateBlock = document.createElement('div');
    dateBlock.className = 'event-date';
    const day = document.createElement('strong');
    day.textContent =
      date && !Number.isNaN(date.getTime())
        ? String(date.getDate()).padStart(2, '0')
        : '•';
    const month = document.createElement('span');
    month.textContent =
      date && !Number.isNaN(date.getTime())
        ? `THÁNG ${date.getMonth() + 1}`
        : 'SỰ KIỆN';
    dateBlock.append(day, month);
    card.append(dateBlock);

    const imageUrl = safeImage(place.imageUrl);
    if (imageUrl) card.append(makeImage(imageUrl, localizedContent(place.name)));

    const copy = document.createElement('div');
    const location = document.createElement('span');
    location.textContent = localizedContent(place.address, 'Nghệ An');
    const title = document.createElement('h3');
    title.textContent = localizedContent(place.name, 'Sự kiện địa phương');
    const description = document.createElement('p');
    description.textContent = localizedContent(
      place.description,
      'Khám phá thêm thông tin và trải nghiệm tại Nghệ An.',
    );
    copy.append(location, title, description);
    card.append(copy);
    return card;
  });
  eventsGrid.replaceChildren(...cards);
  refreshHomeCarouselControls();
}

function renderStories(places) {
  if (!mediaGrid) return;
  const featured = places.find(
    (place) => place.imageUrl && place.description,
  );
  const mediaPlace = places.find(
    (place) =>
      Array.isArray(place.media) &&
      place.media.some((item) => item.type === 'video'),
  );
  if (!featured && !mediaPlace) return;

  const cards = [];
  if (featured) {
    const card = document.createElement('a');
    card.className = 'story-feature';
    card.href = detailUrl(featured);
    const imageUrl = safeImage(featured.imageUrl);
    if (imageUrl) card.append(makeImage(imageUrl, localizedContent(featured.name)));
    const copy = document.createElement('div');
    const type = document.createElement('span');
    type.textContent = localizedContent(featured.type, 'Câu chuyện địa phương');
    const title = document.createElement('h3');
    title.textContent = localizedContent(featured.name, 'Khám phá Nghệ An');
    const description = document.createElement('p');
    description.textContent = localizedContent(
      featured.description,
      'Tìm hiểu thêm về điểm đến và văn hóa xứ Nghệ.',
    );
    copy.append(type, title, description);
    card.append(copy);
    cards.push(card);
  }

  if (mediaPlace) {
    const video = mediaPlace.media.find((item) => item.type === 'video');
    const card = document.createElement('article');
    card.className = 'video-feature';
    const imageUrl = safeImage(mediaPlace.imageUrl);
    if (imageUrl) card.append(makeImage(imageUrl, localizedContent(video?.title)));
    const link = document.createElement('a');
    link.href = '/kham-pha?section=media';
    link.setAttribute(
      'aria-label',
      `Mở thư viện: ${localizedContent(video?.title, localizedContent(mediaPlace.name))}`,
    );
    const play = document.createElement('span');
    play.textContent = '▶';
    link.append(play);
    const copy = document.createElement('div');
    const type = document.createElement('span');
    type.textContent = 'Thư viện media';
    const title = document.createElement('h3');
    title.textContent = localizedContent(video?.title, localizedContent(mediaPlace.name));
    copy.append(type, title);
    card.append(link, copy);
    cards.push(card);
  }
  mediaGrid.replaceChildren(...cards);
}

function renderCounts(places) {
  const counts = {
    destinations: places.filter((place) => place.group === 'destinations')
      .length,
    events: places.filter((place) => place.group === 'events').length,
  };
  document.querySelectorAll('[data-home-count]').forEach((counter) => {
    const key = counter.dataset.homeCount;
    if (key in counts) counter.textContent = String(counts[key]);
  });
  const locatedCount = places.filter(
    (place) => Number.isFinite(place.lat) && Number.isFinite(place.lng),
  ).length;
  document.querySelectorAll('[data-home-located-count]').forEach((counter) => {
    counter.textContent = String(locatedCount);
  });
}

async function renderSavedJourneyPreview(places) {
  const MAX_STOPS = 10;
  const HOME_JOURNEY_PAGE_SIZE = 3;

  const kickerElement = document.getElementById('homeJourneyAccountKicker');
  const titleElement = document.getElementById('homeJourneyLiveTitle');
  const countElement = document.getElementById('homeJourneyLiveCount');
  const cardsContainer = document.getElementById('homeJourneyCards');
  const groupFilters = document.getElementById('homeJourneyGroupFilters');
  const viewTabs = document.getElementById('homeJourneyViewTabs');
  const statusElement = document.getElementById('homeJourneyStatus');
  const openMapLink = document.getElementById('homeJourneyOpenMapLink');
  const prevBtn = document.getElementById('homeJourneyPrevBtn');
  const nextBtn = document.getElementById('homeJourneyNextBtn');
  const pageInfo = document.getElementById('homeJourneyPageInfo');
  if (!titleElement || !countElement || !cardsContainer || !groupFilters || !viewTabs) {
    return;
  }

  const eligiblePlaces = places.filter(
    (place) =>
      place &&
      typeof place.id === 'string' &&
      typeof place.name === 'string' &&
      ['destinations', 'events', 'services', 'culture'].includes(
        place.group || 'destinations',
      ),
  );
  const placesById = new Map(
    eligiblePlaces.map((place) => [String(place.id), place]),
  );
  const hasCoordinates = (place) =>
    Number.isFinite(place.lat) && Number.isFinite(place.lng);
  const identityFor = (place) => ({
    source: place.source || 'database',
    id: String(place.id),
  });
  const identityKey = (place) => {
    const id = identityFor(place);
    return JSON.stringify([id.source, id.id]);
  };
  const placeDetailUrl = (place) => {
    const feed =
      place.source === 'festivals'
        ? 'le-hoi'
        : place.source === 'cultural-events'
          ? 'su-kien'
          : null;
    if (!feed) return `/chi-tiet/${encodeURIComponent(place.id)}`;
    const query = new URLSearchParams({ feed, record: place.id });
    return `/chi-tiet/${encodeURIComponent(place.name)}?${query}`;
  };

  let accountScope = {
    scopeKey: 'guest',
    role: 'guest',
    email: null,
    displayName: null,
    authenticated: false,
  };
  if (
    window.AccountItineraryStore &&
    typeof window.AccountItineraryStore.resolveAccountScope === 'function'
  ) {
    accountScope = await window.AccountItineraryStore.resolveAccountScope();
  }

  let selectedIds = [];
  let savedProfile = 'driving';
  const visitedKeys = new Set();
  const pinnedKeys = new Set();
  const laterKeys = new Set();
  let activeGroup = 'destinations';
  let activeView = 'unvisited';
  let currentPage = 0;

  const store = window.AccountItineraryStore;
  const savedItinerary =
    store && typeof store.readItinerary === 'function'
      ? store.readItinerary(accountScope.scopeKey)
      : null;
  if (savedItinerary && Array.isArray(savedItinerary.placeIds)) {
    selectedIds = [...new Set(
      savedItinerary.placeIds
        .map(String)
        .filter(
          (id) => placesById.has(id) && hasCoordinates(placesById.get(id)),
        ),
    )].slice(0, MAX_STOPS);
    if (
      savedItinerary.profile === 'walking' ||
      savedItinerary.profile === 'driving'
    ) {
      savedProfile = savedItinerary.profile;
    }
  }

  const savedLater =
    store && typeof store.readLaterPlaces === 'function'
      ? store.readLaterPlaces(accountScope.scopeKey)
      : [];
  savedLater.forEach((key) => {
    if (typeof key === 'string') laterKeys.add(key);
  });

  const persistItinerary = () => {
    if (store && typeof store.writeItinerary === 'function') {
      return store.writeItinerary(
        { placeIds: selectedIds, profile: savedProfile },
        accountScope.scopeKey,
      );
    }
    return false;
  };

  const showPickerStatus = (message, isError = false) => {
    if (!statusElement) return;
    statusElement.textContent = message;
    statusElement.classList.toggle('is-error', isError);
    statusElement.hidden = !message;
  };

  const updateHeaderSummary = () => {
    countElement.textContent = `${selectedIds.length} / ${MAX_STOPS} điểm đã chọn`;
    if (kickerElement) {
      const accountLabel = accountScope.authenticated
        ? accountScope.displayName || accountScope.email || 'Tài khoản hiện tại'
        : 'Chế độ khách';
      kickerElement.replaceChildren();
      const dot = document.createElement('span');
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = '●';
      kickerElement.append(dot, ` Điểm đến theo tài khoản: ${accountLabel}`);
    }
    titleElement.textContent = accountScope.authenticated
      ? 'Danh sách điểm đến theo tài khoản của bạn'
      : 'Khám phá điểm đến và chọn nhanh vào hành trình';
    if (openMapLink) {
      openMapLink.hidden = selectedIds.length === 0;
    }
  };

  const updateFilterCounts = () => {
    const countMap = {
      destinations: eligiblePlaces.filter(
        (place) => (place.group || 'destinations') === 'destinations',
      ).length,
      events: eligiblePlaces.filter((place) => place.group === 'events').length,
      pinned: eligiblePlaces.filter((place) =>
        pinnedKeys.has(identityKey(place)),
      ).length,
      later: eligiblePlaces.filter((place) => laterKeys.has(identityKey(place)))
        .length,
    };
    groupFilters
      .querySelectorAll('button[data-home-journey-group]')
      .forEach((button) => {
        const key = button.dataset.homeJourneyGroup;
        const small = button.querySelector('small');
        if (small && key in countMap) {
          small.textContent = String(countMap[key]);
        }
        button.setAttribute('aria-pressed', String(key === activeGroup));
      });

    const visitedCount = eligiblePlaces.filter((place) =>
      visitedKeys.has(identityKey(place)),
    ).length;
    const unvisitedCount = eligiblePlaces.length - visitedCount;
    const viewCountMap = {
      unvisited: unvisitedCount,
      visited: visitedCount,
      all: eligiblePlaces.length,
    };
    viewTabs
      .querySelectorAll('button[data-home-journey-view]')
      .forEach((button) => {
        const key = button.dataset.homeJourneyView;
        const small = button.querySelector('small');
        if (small && key in viewCountMap) {
          small.textContent = String(viewCountMap[key]);
        }
        const isActive = key === activeView;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });
  };

  const getFilteredPlaces = () =>
    eligiblePlaces.filter((place) => {
      const isVisited = visitedKeys.has(identityKey(place));
      if (activeView === 'visited' && !isVisited) return false;
      if (activeView === 'unvisited' && isVisited) return false;
      const isPinned = pinnedKeys.has(identityKey(place));
      if (activeGroup === 'pinned') {
        if (!isPinned) return false;
      } else if (isPinned) {
        return false;
      }
      if (activeGroup === 'later' && !laterKeys.has(identityKey(place))) {
        return false;
      }
      if (
        (activeGroup === 'destinations' || activeGroup === 'events') &&
        (place.group || 'destinations') !== activeGroup
      ) {
        return false;
      }
      return true;
    });

  const homeInteractionStates = new Map();
  const renderCards = () => {
    updateHeaderSummary();
    updateFilterCounts();
    cardsContainer.replaceChildren();

    const filtered = sortByDestinationPopularity(
      getFilteredPlaces(),
      (place) => homeInteractionStates.get(identityKey(place)),
    );
    const totalCount = filtered.length;
    const totalPages = Math.max(
      1,
      Math.ceil(totalCount / HOME_JOURNEY_PAGE_SIZE),
    );
    if (currentPage >= totalPages) currentPage = totalPages - 1;
    if (currentPage < 0) currentPage = 0;

    const startIndex = currentPage * HOME_JOURNEY_PAGE_SIZE;
    const visible = filtered.slice(
      startIndex,
      startIndex + HOME_JOURNEY_PAGE_SIZE,
    );

    if (pageInfo) {
      if (totalCount === 0) {
        pageInfo.textContent = '0 / 0';
      } else {
        const from = startIndex + 1;
        const to = Math.min(startIndex + visible.length, totalCount);
        pageInfo.textContent = `${from}–${to} / ${totalCount}`;
      }
    }
    if (prevBtn) {
      prevBtn.disabled = currentPage <= 0 || totalCount === 0;
    }
    if (nextBtn) {
      nextBtn.disabled = currentPage >= totalPages - 1 || totalCount === 0;
    }

    if (!visible.length) {
      const empty = document.createElement('p');
      empty.className = 'home-journey-empty';
      empty.textContent =
        activeGroup === 'pinned'
          ? 'Chưa có điểm đã ghim theo tài khoản này. Hãy đăng nhập và ghim các điểm bạn yêu thích.'
          : activeGroup === 'later'
            ? 'Chưa có điểm nào trong danh sách lưu hành trình của tài khoản này.'
            : activeView === 'visited'
              ? 'Tài khoản này chưa đánh dấu điểm đã tham quan nào.'
              : 'Chưa có điểm phù hợp trong mục này.';
      cardsContainer.append(empty);
      return;
    }

    visible.forEach((place) => {
      const card = document.createElement('article');
      const isAdded = selectedIds.includes(String(place.id));
      const isVisited = visitedKeys.has(identityKey(place));
      const canLocate = hasCoordinates(place);
      card.className = `home-journey-place-card${isAdded ? ' is-selected' : ''}${isVisited ? ' is-visited' : ''}`;

      const imageWrap = document.createElement('div');
      imageWrap.className = 'home-journey-place-image';
      const fallback = document.createElement('span');
      fallback.className = 'home-journey-place-fallback';
      fallback.textContent = place.name.trim().charAt(0).toLocaleUpperCase('vi');
      imageWrap.append(fallback);

      const imageSrc = safeImage(place.imageUrl || place.images?.[0]);
      if (imageSrc) {
        const img = document.createElement('img');
        img.src = imageSrc;
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => img.remove();
        imageWrap.append(img);
      }

      if (
        window.DestinationInteractionWidgets &&
        typeof window.DestinationInteractionWidgets.createStatusBadge ===
          'function'
      ) {
        const statusBadge =
          window.DestinationInteractionWidgets.createStatusBadge(place.status);
        statusBadge.classList.add('home-journey-place-status');
        imageWrap.append(statusBadge);
      }

      const typeBadge = document.createElement('span');
      typeBadge.className = 'home-journey-place-type';
      typeBadge.textContent = localizedContent(place.type, 'Điểm du lịch');
      imageWrap.append(typeBadge);

      const body = document.createElement('div');
      body.className = 'home-journey-place-body';

      const heading = document.createElement('h4');
      heading.textContent = place.name;

      const address = document.createElement('p');
      address.className = 'home-journey-place-address';
      address.textContent = localizedContent(
        place.address || place.parentName,
        'Nghệ An',
      );

      body.append(heading, address);

      if (
        window.DestinationInteractionWidgets &&
        typeof window.DestinationInteractionWidgets.mount === 'function'
      ) {
        body.append(
          window.DestinationInteractionWidgets.mount(
            identityFor(place),
            place.name,
          ),
        );
      }

      const detailLink = document.createElement('a');
      detailLink.className = 'home-journey-place-detail';
      detailLink.href = placeDetailUrl(place);
      detailLink.textContent = 'Xem chi tiết';

      const addButton = document.createElement('button');
      addButton.type = 'button';
      addButton.className = `home-journey-place-add${isAdded ? ' is-added' : ''}`;
      addButton.disabled =
        !canLocate || (!isAdded && selectedIds.length >= MAX_STOPS);
      addButton.textContent = isAdded
        ? '✓ Đã thêm'
        : canLocate
          ? '+ Thêm điểm dừng'
          : 'Chưa có vị trí';
      addButton.addEventListener('click', () => {
        const placeId = String(place.id);
        if (selectedIds.includes(placeId)) {
          selectedIds = selectedIds.filter((id) => id !== placeId);
          persistItinerary();
          showPickerStatus(
            `Đã bỏ ${place.name} khỏi hành trình (${selectedIds.length}/${MAX_STOPS}).`,
          );
        } else if (selectedIds.length < MAX_STOPS) {
          selectedIds.push(placeId);
          persistItinerary();
          showPickerStatus(
            `Đã thêm ${place.name} vào hành trình (${selectedIds.length}/${MAX_STOPS}).`,
          );
        } else {
          showPickerStatus(
            `Mỗi hành trình chỉ thêm tối đa ${MAX_STOPS} điểm dừng.`,
            true,
          );
          return;
        }
        renderCards();
      });

      body.append(detailLink, addButton);
      card.append(imageWrap, body);
      cardsContainer.append(card);
    });
  };

  groupFilters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-home-journey-group]');
    if (!button) return;
    activeGroup = button.dataset.homeJourneyGroup;
    currentPage = 0;
    renderCards();
  });

  viewTabs.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-home-journey-view]');
    if (!button) return;
    activeView = button.dataset.homeJourneyView;
    currentPage = 0;
    renderCards();
  });

  prevBtn?.addEventListener('click', () => {
    if (currentPage > 0) {
      currentPage -= 1;
      renderCards();
    }
  });

  nextBtn?.addEventListener('click', () => {
    currentPage += 1;
    renderCards();
  });

  renderCards();

  // Load visited & pinned statuses silently in background for the active account
  void fetch(window.siteApiUrl('/api/user/travel-history/visited'), {
    cache: 'no-store',
    credentials: 'same-origin',
  })
    .then((response) => (response.ok ? response.json() : null))
    .then((result) => {
      if (!result || !Array.isArray(result.visited)) return;
      result.visited.forEach(({ source, id }) => {
        if (typeof source === 'string' && typeof id === 'string') {
          visitedKeys.add(JSON.stringify([source, id]));
        }
      });
      renderCards();
    })
    .catch(() => {});

  void (async () => {
    try {
      const sample = eligiblePlaces.slice(0, 100);
      if (!sample.length) return;
      const query = new URLSearchParams({
        destinations: JSON.stringify(sample.map(identityFor)),
      });
      const response = await fetch(
        window.siteApiUrl(`/api/destination-interactions?${query}`),
        { cache: 'no-store', credentials: 'same-origin' },
      );
      if (!response.ok) return;
      const result = await response.json();
      if (!Array.isArray(result?.interactions)) return;
      result.interactions.forEach((state) => {
        if (state && typeof state.source === 'string' && typeof state.id === 'string') {
          homeInteractionStates.set(JSON.stringify([state.source, state.id]), state);
        }
      });
      renderCards();
      result.interactions.forEach((item) => {
        if (
          item?.pinned === true &&
          typeof item.source === 'string' &&
          typeof item.id === 'string'
        ) {
          pinnedKeys.add(JSON.stringify([item.source, item.id]));
        }
      });
      updateFilterCounts();
      if (activeGroup === 'pinned') renderCards();
    } catch {
      // Ignore background pin load errors on homepage.
    }
  })();
}

async function loadHomepageData() {
  if (typeof window.siteApiUrl !== 'function') {
    console.error('Không thể tải dữ liệu trang chủ: thiếu cấu hình API.');
    return;
  }
  try {
    const response = await fetch(window.siteApiUrl('/api/map/catalog'));
    if (!response.ok) {
      throw new Error(`Tải danh mục thất bại (HTTP ${response.status}).`);
    }
    const catalog = await response.json();
    const places = Array.isArray(catalog?.places) ? catalog.places : [];
    renderDestinations(places);
    renderEvents(places);
    renderStories(places);
    renderCounts(places);
    void renderSavedJourneyPreview(places);
  } catch (error) {
    console.error('Không thể tải dữ liệu du lịch cho trang chủ.', error);
  }
}

void loadHomepageData();
void loadFeaturedHeroMedia().catch((error) => {
  console.error('Không thể tải media nền cho trang chủ.', error);
});
