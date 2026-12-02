import { Viewer } from '@photo-sphere-viewer/core';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';

const featuredGrid = document.getElementById('featuredDestinations');
const eventsGrid = document.getElementById('homeEvents');
const mediaGrid = document.getElementById('homeMedia');
const heroSlidesContainer = document.getElementById('heroSlides');
const heroControlsContainer = document.querySelector('.hero-controls');
const heroPanoramaBackground = document.getElementById(
  'heroPanoramaBackground',
);

if (typeof AOS !== 'undefined') {
  AOS.init({ duration: 800, once: true, easing: 'ease-out', offset: 50 });
}

if (typeof lucide !== 'undefined') {
  lucide.createIcons();
}

const preloader = document.getElementById('preloader');
const hidePreloader = () => preloader?.classList.add('hidden');
window.addEventListener('load', hidePreloader, { once: true });
window.setTimeout(hidePreloader, 2500);

const scrollTopButton = document.getElementById('scroll-top');
const navbar = document.getElementById('navbar');
const updateNavbarState = () =>
  navbar?.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', updateNavbarState, { passive: true });
updateNavbarState();

window.addEventListener(
  'scroll',
  () => scrollTopButton?.classList.toggle('visible', window.scrollY > 400),
  { passive: true },
);
scrollTopButton?.addEventListener('click', () =>
  window.scrollTo({ top: 0, behavior: 'smooth' }),
);

let slides = [...document.querySelectorAll('.hero-slide')];
let slideButtons = [...document.querySelectorAll('[data-slide]')];
const heroLocationMeta = document.getElementById('heroLocationMeta');
const heroLocationName = document.getElementById('heroLocationName');
let slideDetails = [
  { meta: '18°58′N · 104°48′E', name: 'Pù Mát' },
  { meta: '18°40′N · 105°34′E', name: 'Làng Sen' },
  { meta: '18°49′N · 105°46′E', name: 'Cửa Lò' },
];
let activeSlide = 0;

function showHeroSlide(index) {
  if (!slides.length) return;
  activeSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, slideIndex) => {
    slide.classList.toggle('active', slideIndex === activeSlide);
  });
  slideButtons.forEach((button, buttonIndex) => {
    button.classList.toggle('active', buttonIndex === activeSlide);
  });
  if (heroLocationMeta && heroLocationName && slideDetails[activeSlide]) {
    heroLocationMeta.textContent = slideDetails[activeSlide].meta;
    heroLocationName.textContent = slideDetails[activeSlide].name;
  }
}

function bindHeroSlideControls() {
  slides = [...document.querySelectorAll('.hero-slide')];
  slideButtons = [...document.querySelectorAll('.hero-controls [data-slide]')];
  slideButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.slide);
      if (Number.isInteger(index)) {
        showHeroSlide(index);
      }
    });
  });
  activeSlide = Math.min(activeSlide, Math.max(slides.length - 1, 0));
  showHeroSlide(activeSlide);
}

bindHeroSlideControls();

function safeText(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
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
  if (source.startsWith('/media-files/')) return source;
  if (/^\/api\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(source)) {
    const mediaId = Number(panorama.id);
    return Number.isSafeInteger(mediaId) && mediaId > 0
      ? `/api/public/panoramas/360/${mediaId}/image`
      : null;
  }
  return safeImage(source);
}

function getPublicPanoramaImageCandidates(panorama) {
  const mediaId = Number(panorama.id);
  const candidates = [getPublicPanoramaImageUrl(panorama)];
  if (Number.isSafeInteger(mediaId) && mediaId > 0) {
    candidates.push(
      `/api/public/panoramas/360/${encodeURIComponent(mediaId)}/image?source=local`,
    );
  }
  return [...new Set(candidates.filter(Boolean))];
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

function getPublicDestinationImageUrl(panorama) {
  if (panorama.target_type !== 'destination') return null;
  const destinationId = Number(panorama.target_id);
  return Number.isSafeInteger(destinationId) && destinationId > 0
    ? `/api/public/destinations/${destinationId}/image`
    : null;
}

function initializeHeroPanoramaViewer(scene) {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  return new Viewer({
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
  });
}

async function loadHeroPanoramas() {
  if (!heroSlidesContainer || !heroControlsContainer || !heroPanoramaBackground) {
    return;
  }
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
        `linear-gradient(90deg, #0f172a99, #0f172a73 52%, #0f172a99), url(${JSON.stringify(activeImageUrl)})`;
    } else {
      let viewer;
      try {
        viewer = initializeHeroPanoramaViewer({
          imageUrl: activeImageUrl,
          title: backgroundScenes[startSceneIndex].title,
        });
      } catch (error) {
        console.error('Không thể khởi tạo ảnh nền 360° trang chủ.', error);
        heroPanoramaBackground.style.backgroundImage =
          `linear-gradient(90deg, #0f172a99, #0f172a73 52%, #0f172a99), url(${JSON.stringify(activeImageUrl)})`;
      }

      if (viewer && !prefersReducedMotion && backgroundScenes.length > 1) {
        const autorotate = viewer.getPlugin(AutorotatePlugin);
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

  const photoScenes = catalog
    .filter(
      (panorama) =>
        panorama?.target_type === 'destination' &&
        panorama.has_regular_image === true,
    )
    .map((panorama) => ({
      imageUrl: getPublicDestinationImageUrl(panorama),
      title: safeText(
        panorama.object_title,
        safeText(panorama.tieu_de, 'Điểm đến Nghệ An'),
      ),
    }))
    .filter((scene) => scene.imageUrl)
    .slice(0, 5);
  if (!photoScenes.length) return;

  heroSlidesContainer.querySelectorAll('.hero-slide').forEach((slide) => {
    slide.remove();
  });
  const shade = heroSlidesContainer.querySelector('.hero-photo-shade');
  const imageSlides = photoScenes.map((scene, index) => {
    const slide = document.createElement('article');
    slide.className = `hero-slide${index === 0 ? ' active' : ''}`;
    const image = document.createElement('img');
    image.alt = `Ảnh điểm đến: ${scene.title}`;
    installImageFallback(image);
    image.src = scene.imageUrl;
    slide.append(image);
    heroSlidesContainer.insertBefore(slide, shade);
    return slide;
  });
  heroControlsContainer.replaceChildren(
    ...photoScenes.map((scene, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.slide = String(index);
      button.setAttribute('aria-label', `Xem ảnh: ${scene.title}`);
      button.textContent = String(index + 1).padStart(2, '0');
      return button;
    }),
  );
  slideDetails = photoScenes.map((scene) => ({
    meta: 'ẢNH ĐIỂM ĐẾN',
    name: scene.title,
  }));
  slides = imageSlides;
  activeSlide = 0;
  bindHeroSlideControls();
}

document
  .querySelectorAll(
    '.hero-slide img, .about-photo-frame img, .destination-card > img, .event-card > img, .story-feature > img, .video-feature > img',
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
    const card = document.createElement('a');
    card.className = 'destination-card';
    card.href = detailUrl(place);
    card.append(makeImage(safeImage(place.imageUrl), safeText(place.name)));

    const copy = document.createElement('span');
    const type = document.createElement('small');
    type.textContent = safeText(place.type, 'Điểm đến');
    const title = document.createElement('strong');
    title.textContent = safeText(place.name, 'Điểm du lịch');
    const linkText = document.createElement('em');
    linkText.textContent = 'Xem thông tin →';
    copy.append(type, title, linkText);
    card.append(copy);
    return card;
  });
  featuredGrid.replaceChildren(...cards);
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
    if (imageUrl) card.append(makeImage(imageUrl, safeText(place.name)));

    const copy = document.createElement('div');
    const location = document.createElement('span');
    location.textContent = safeText(place.address, 'Nghệ An');
    const title = document.createElement('h3');
    title.textContent = safeText(place.name, 'Sự kiện địa phương');
    const description = document.createElement('p');
    description.textContent = safeText(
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
    if (imageUrl) card.append(makeImage(imageUrl, safeText(featured.name)));
    const copy = document.createElement('div');
    const type = document.createElement('span');
    type.textContent = safeText(featured.type, 'Câu chuyện địa phương');
    const title = document.createElement('h3');
    title.textContent = safeText(featured.name, 'Khám phá Nghệ An');
    const description = document.createElement('p');
    description.textContent = safeText(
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
    if (imageUrl) card.append(makeImage(imageUrl, safeText(video?.title)));
    const link = document.createElement('a');
    link.href = '/kham-pha?section=media';
    link.setAttribute(
      'aria-label',
      `Mở thư viện: ${safeText(video?.title, safeText(mediaPlace.name))}`,
    );
    const play = document.createElement('span');
    play.textContent = '▶';
    link.append(play);
    const copy = document.createElement('div');
    const type = document.createElement('span');
    type.textContent = 'Thư viện media';
    const title = document.createElement('h3');
    title.textContent = safeText(video?.title, safeText(mediaPlace.name));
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
  } catch (error) {
    console.error('Không thể tải dữ liệu du lịch cho trang chủ.', error);
  }
}

void loadHomepageData();
void loadHeroPanoramas().catch((error) => {
  console.error('Không thể tải ảnh 360° cho trang chủ.', error);
});
