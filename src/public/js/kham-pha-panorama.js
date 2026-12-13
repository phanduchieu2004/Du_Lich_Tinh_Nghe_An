import { Viewer } from '@photo-sphere-viewer/core';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';

const panoramaBackground = document.getElementById(
  'destinationPanoramaBackground',
);

function publicImageUrl(panorama) {
  const source =
    typeof panorama.duong_dan_file === 'string'
      ? panorama.duong_dan_file.trim()
      : '';
  if (!source) return null;
  if (/^\/api\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(source)) {
    const mediaId = Number(panorama.id);
    return Number.isSafeInteger(mediaId) && mediaId > 0
      ? `/api/public/panoramas/360/${mediaId}/image`
      : null;
  }
  try {
    const url = new URL(source, window.location.origin);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function panoramaImageCandidates(panorama) {
  return [publicImageUrl(panorama)].filter(Boolean);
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

function showPanoramaFallback(url) {
  panoramaBackground.style.backgroundImage =
    `linear-gradient(90deg, #0f172a99, #0f172a73 52%, #0f172a99), url(${JSON.stringify(url)})`;
}

function isWebGLSupported() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

async function loadDestinationPanorama() {
  if (!panoramaBackground) return;

  const [response, featuredResponse] = await Promise.all([
    fetch('/api/public/panoramas/360'),
    fetch('/api/public/panoramas/360/featured').catch((error) => {
      console.warn('Không tải được ảnh 360° được chọn.', error);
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
  } else if (featuredResponse) {
    console.warn(
      `Không tải được ảnh 360° được chọn (HTTP ${featuredResponse.status}); sẽ tự chọn ảnh khả dụng.`,
    );
  }

  const scenes = catalog
    .filter(
      (panorama) =>
        panorama &&
        ['destination', 'festival', 'cultural-event'].includes(
          panorama.target_type,
        ),
    )
    .map((panorama) => ({
      id: String(panorama.id),
      imageCandidates: panoramaImageCandidates(panorama),
      unavailable: false,
      title:
        (typeof panorama.object_title === 'string' &&
          panorama.object_title.trim()) ||
        (typeof panorama.tieu_de === 'string' && panorama.tieu_de.trim()) ||
        'Điểm đến Nghệ An',
    }))
    .filter((scene) => scene.imageCandidates.length > 0)
    .filter(
      (scene, index, availableScenes) =>
        availableScenes.findIndex((candidate) => candidate.id === scene.id) ===
        index,
    );
  if (scenes.length === 0) return;

  if (featuredMediaIds.length > 0) {
    const orderedScenes = featuredMediaIds
      .map((id) => scenes.find((scene) => scene.id === id))
      .filter(Boolean);
    scenes.splice(0, scenes.length, ...orderedScenes);
  }

  let currentSceneIndex = -1;
  let activeImageUrl = null;
  for (let index = 0; index < scenes.length; index += 1) {
    const scene = scenes[index];
    for (const candidate of scene.imageCandidates) {
      if (await canDecodePanorama(candidate)) {
        currentSceneIndex = index;
        activeImageUrl = candidate;
        break;
      }
    }
    if (activeImageUrl) break;
    scene.unavailable = true;
    console.warn(`Đã bỏ qua ảnh nền 360° không tải được: ${scene.title}`);
  }
  if (!activeImageUrl) return;

  if (!isWebGLSupported()) {
    showPanoramaFallback(activeImageUrl);
    return;
  }

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  let viewer;
  try {
    viewer = new Viewer({
      container: panoramaBackground,
      panorama: activeImageUrl,
      caption: scenes[currentSceneIndex].title,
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
  } catch (error) {
    console.error('Không thể khởi tạo trình xem ảnh nền 360°.', error);
    showPanoramaFallback(activeImageUrl);
    return;
  }
  if (prefersReducedMotion || scenes.length < 2) return;

  const autorotate = viewer.getPlugin(AutorotatePlugin);
  let previousYaw = null;
  let rotatedRadians = 0;
  let autorotationEnabled = autorotate.isEnabled();
  let changingScene = false;

  const advanceScene = async () => {
    if (changingScene) return;
    changingScene = true;
    autorotate.stop();
    try {
      for (let offset = 1; offset < scenes.length; offset += 1) {
        const nextIndex = (currentSceneIndex + offset) % scenes.length;
        if (nextIndex === currentSceneIndex) continue;
        const scene = scenes[nextIndex];
        if (scene.unavailable) continue;
        let changed = false;
        for (const candidate of scene.imageCandidates) {
          try {
            changed = await viewer.setPanorama(candidate, {
              caption: scene.title,
            });
            if (changed) {
              activeImageUrl = candidate;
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
        console.warn(`Đã bỏ qua ảnh nền 360° không tải được: ${scene.title}`);
      }
      if (
        !scenes.some(
          (scene, index) =>
            index !== currentSceneIndex && !scene.unavailable,
        )
      ) {
        autorotationEnabled = false;
        autorotate.stop();
        return;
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
    if (rotatedRadians >= Math.PI * 2) {
      void advanceScene();
    }
  });

  autorotate.addEventListener('autorotate', ({ autorotateEnabled: enabled }) => {
    autorotationEnabled = enabled;
    previousYaw = null;
  });
}

void loadDestinationPanorama().catch((error) => {
  console.error('Không thể tải ảnh 360° cho trang điểm đến.', error);
});

const panoramaManager = document.getElementById(
  'destinationPanoramaManager',
);

if (panoramaManager) {
  const availableList = document.getElementById(
    'destinationPanoramaAvailable',
  );
  const selectedList = document.getElementById(
    'destinationPanoramaSelected',
  );
  const status = document.getElementById(
    'destinationPanoramaManagerStatus',
  );
  const saveButton = document.getElementById(
    'saveDestinationPanoramas',
  );
  const mediaTabs = panoramaManager.querySelectorAll('[data-media-tab]');
  const videoPreviewDialog = document.getElementById(
    'backgroundVideoPreview',
  );
  const videoPreviewPlayer = document.getElementById(
    'backgroundVideoPreviewPlayer',
  );
  const videoPreviewTitle = document.getElementById(
    'backgroundVideoPreviewTitle',
  );
  const closeVideoPreviewButton = document.getElementById(
    'closeBackgroundVideoPreview',
  );
  const videoThumbnailObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const video = entry.target;
            video.src = video.dataset.previewUrl;
            video.load();
            observer.unobserve(video);
          });
        })
      : null;
  let adminScenes = [];
  let selectedIds = [];
  let activeMediaTab = 'image';
  let isSaving = false;

  function getMediaTitle(scene) {
    return (
      (typeof scene.object_title === 'string' && scene.object_title.trim()) ||
      (typeof scene.tieu_de === 'string' && scene.tieu_de.trim()) ||
      `Media #${scene.id}`
    );
  }

  function getMediaType(scene) {
    if (scene.loai_media === 'video') return 'video';
    return scene.anh_360 === true ? 'image360' : 'image';
  }

  function getPublicMediaUrl(scene, sourceValue = scene.duong_dan_file) {
    const source =
      typeof sourceValue === 'string' ? sourceValue.trim() : '';
    if (!source) return null;
    if (
      sourceValue === scene.duong_dan_file &&
      getMediaType(scene) === 'image360'
    ) {
      if (
        !/^\/api\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(source) &&
        !/^https:\/\/drive\.google\.com\//iu.test(source)
      ) {
        return null;
      }
      const mediaId = Number(scene.id);
      return Number.isSafeInteger(mediaId) && mediaId > 0
        ? `/api/public/panoramas/360/${mediaId}/image`
        : null;
    }
    const drivePath = source.match(
      /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u,
    );
    if (drivePath) {
      return `/api/public/media/drive/${encodeURIComponent(drivePath[1])}`;
    }
    if (source.startsWith('/media-files/')) return source;
    try {
      const url = new URL(source, window.location.origin);
      if (url.hostname === 'drive.google.com') {
        const fileId =
          url.pathname.match(/(?:^|\/)file\/d\/([A-Za-z0-9_-]{10,200})/u)?.[1] ||
          url.searchParams.get('id');
        return fileId && /^[A-Za-z0-9_-]{10,200}$/u.test(fileId)
          ? `/api/public/media/drive/${encodeURIComponent(fileId)}`
          : null;
      }
      return url.protocol === 'https:' || url.protocol === 'http:'
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  function showVideoPreview(scene) {
    const url = getPublicMediaUrl(scene);
    if (!url) {
      setManagerStatus('Không tìm thấy đường dẫn phát video.');
      return;
    }
    videoPreviewTitle.textContent = getMediaTitle(scene);
    videoPreviewPlayer.src = url;
    const poster = scene.thumbnail
      ? getPublicMediaUrl(scene, scene.thumbnail)
      : null;
    if (poster) {
      videoPreviewPlayer.poster = poster;
    } else {
      videoPreviewPlayer.removeAttribute('poster');
    }
    videoPreviewDialog.showModal();
    videoPreviewPlayer.load();
    void videoPreviewPlayer.play().catch((error) => {
      console.warn('Không thể tự phát video xem trước.', error);
    });
  }

  function createVideoPreview(scene) {
    const preview = document.createElement('div');
    preview.className = 'destination-panorama-video-preview';
    preview.setAttribute('role', 'button');
    preview.setAttribute('tabindex', '0');
    preview.setAttribute('aria-label', `Xem trước video ${getMediaTitle(scene)}`);
    const poster = scene.thumbnail
      ? getPublicMediaUrl(scene, scene.thumbnail)
      : null;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-hidden', 'true');
    video.dataset.previewUrl = getPublicMediaUrl(scene) || '';
    if (poster) video.poster = poster;
    const fallback = poster
      ? null
      : document.createElement('span');
    if (fallback) {
      fallback.className =
        'destination-panorama-media-placeholder destination-panorama-video-fallback';
      fallback.textContent = 'VIDEO';
    }
    video.addEventListener('loadedmetadata', () => {
      const seekTime =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.min(1, video.duration / 2)
          : 0.1;
      video.currentTime = seekTime;
    });
    video.addEventListener('loadeddata', () => {
      preview.classList.add('has-frame');
    });
    video.addEventListener('seeked', () => {
      video.pause();
      preview.classList.add('has-frame');
    });
    video.addEventListener('error', () => {
      if (fallback) fallback.textContent = 'Không tải được';
    });
    preview.append(video);
    if (fallback) preview.append(fallback);
    if (video.dataset.previewUrl) {
      if (videoThumbnailObserver) {
        videoThumbnailObserver.observe(video);
      } else {
        video.src = video.dataset.previewUrl;
        video.load();
      }
    }
    const playIcon = document.createElement('span');
    playIcon.setAttribute('aria-hidden', 'true');
    playIcon.textContent = '▶';
    preview.append(playIcon);
    const openPreview = (event) => {
      event.preventDefault();
      event.stopPropagation();
      showVideoPreview(scene);
    };
    preview.addEventListener('click', openPreview);
    preview.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') openPreview(event);
    });
    return preview;
  }

  function createMediaThumbnail(scene) {
    if (getMediaType(scene) === 'video') {
      return createVideoPreview(scene);
    }
    const source =
      scene.duong_dan_file;
    const url = getPublicMediaUrl(scene, source);
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.src = url || '';
    image.addEventListener('error', () => {
      image.hidden = true;
    });
    return image;
  }

  function setManagerStatus(message) {
    status.textContent = message;
  }

  async function loadMediaRows(mediaType) {
    const getPage = async (page) => {
      const response = await fetch(
        `/api/media?loai=${encodeURIComponent(mediaType)}&page=${page}`,
        { credentials: 'same-origin' },
      );
      if (!response.ok) {
        throw new Error(
          `Tải danh sách ${mediaType === 'video' ? 'video' : 'ảnh'} thất bại (HTTP ${response.status}).`,
        );
      }
      const result = await response.json();
      if (
        !Array.isArray(result?.rows) ||
        !Number.isSafeInteger(result.total) ||
        !Number.isSafeInteger(result.pageSize) ||
        result.pageSize < 1
      ) {
        throw new Error('Dữ liệu thư viện media không hợp lệ.');
      }
      return result;
    };

    const firstPage = await getPage(1);
    const pageCount = Math.ceil(firstPage.total / firstPage.pageSize);
    const remainingPages = await Promise.all(
      Array.from({ length: Math.max(0, pageCount - 1) }, (_value, index) =>
        getPage(index + 2),
      ),
    );
    return [firstPage, ...remainingPages].flatMap((page) => page.rows);
  }

  function renderSelectedMedia() {
    selectedList.replaceChildren();
    if (selectedIds.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'destination-panorama-manager-hint';
      empty.textContent =
        'Chưa giới hạn media. Trang tự dùng các ảnh 360° khả dụng.';
      selectedList.append(empty);
      return;
    }

    selectedIds.forEach((id, index) => {
      const scene = adminScenes.find((item) => String(item.id) === id);
      if (!scene) return;
      const item = document.createElement('div');
      item.className = 'destination-panorama-selected-item';
      item.append(createMediaThumbnail(scene));
      const title = document.createElement('span');
      const mediaTypeLabel = {
        image: 'Ảnh',
        image360: 'Ảnh 360°',
        video: 'Video',
      }[getMediaType(scene)];
      title.textContent = `${mediaTypeLabel} · ${getMediaTitle(scene)}`;
      item.append(title);

      const moveUp = document.createElement('button');
      moveUp.type = 'button';
      moveUp.textContent = '↑';
      moveUp.setAttribute('aria-label', `Đưa ${getMediaTitle(scene)} lên`);
      moveUp.disabled = index === 0;
      moveUp.addEventListener('click', () => {
        [selectedIds[index - 1], selectedIds[index]] = [
          selectedIds[index],
          selectedIds[index - 1],
        ];
        renderSelectedMedia();
      });

      const moveDown = document.createElement('button');
      moveDown.type = 'button';
      moveDown.textContent = '↓';
      moveDown.setAttribute(
        'aria-label',
        `Đưa ${getMediaTitle(scene)} xuống`,
      );
      moveDown.disabled = index === selectedIds.length - 1;
      moveDown.addEventListener('click', () => {
        [selectedIds[index], selectedIds[index + 1]] = [
          selectedIds[index + 1],
          selectedIds[index],
        ];
        renderSelectedMedia();
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Bỏ';
      remove.setAttribute('aria-label', `Bỏ ${getMediaTitle(scene)}`);
      remove.addEventListener('click', () => {
        selectedIds = selectedIds.filter((selectedId) => selectedId !== id);
        const checkbox = availableList.querySelector(
          `input[data-media-id="${id}"]`,
        );
        if (checkbox) checkbox.checked = false;
        renderSelectedMedia();
      });

      item.append(moveUp, moveDown, remove);
      selectedList.append(item);
    });
  }

  function renderAvailableMedia() {
    availableList.replaceChildren();
    const visibleMedia = adminScenes.filter(
      (scene) =>
        getMediaType(scene) === activeMediaTab &&
        getPublicMediaUrl(scene),
    );
    for (const scene of visibleMedia) {
      const item = document.createElement('div');
      item.className = 'destination-panorama-option';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.mediaId = String(scene.id);
      checkbox.setAttribute('aria-label', `Chọn ${getMediaTitle(scene)}`);
      checkbox.checked = selectedIds.includes(String(scene.id));
      checkbox.addEventListener('change', () => {
        const id = String(scene.id);
        if (checkbox.checked) {
          if (selectedIds.length >= 20) {
            checkbox.checked = false;
            setManagerStatus('Chỉ chọn tối đa 20 media nền.');
            return;
          }
          if (!selectedIds.includes(id)) selectedIds.push(id);
        } else {
          selectedIds = selectedIds.filter(
            (selectedId) => selectedId !== id,
          );
        }
        setManagerStatus(`${selectedIds.length} media đang được chọn.`);
        renderSelectedMedia();
      });
      item.append(checkbox, createMediaThumbnail(scene));
      const title = document.createElement('span');
      title.textContent = `${getMediaTitle(scene)} · #${scene.id}`;
      item.append(title);
      availableList.append(item);
    }
    if (visibleMedia.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = 'Chưa có media phù hợp để chọn.';
      availableList.append(empty);
    }
  }

  function renderMediaManager() {
    videoThumbnailObserver?.disconnect();
    mediaTabs.forEach((tab) => {
      tab.setAttribute(
        'aria-selected',
        String(tab.dataset.mediaTab === activeMediaTab),
      );
    });
    renderAvailableMedia();
    renderSelectedMedia();
  }

  async function openPanoramaManager() {
    setManagerStatus('Đang tải thư viện media...');
    saveButton.disabled = true;
    panoramaManager.showModal();
    try {
      const [imageRows, videoRows, selectedResponse] = await Promise.all([
        loadMediaRows('image'),
        loadMediaRows('video'),
        fetch('/api/media/featured-background', {
          credentials: 'same-origin',
        }),
      ]);
      if (!selectedResponse.ok) {
        throw new Error(`Không thể tải cấu hình ảnh nền (HTTP ${selectedResponse.status}).`);
      }
      const selected = await selectedResponse.json();
      if (!Array.isArray(selected?.mediaIds)) {
        throw new Error('Dữ liệu cấu hình media nền không hợp lệ.');
      }
      adminScenes = [...imageRows, ...videoRows].filter(
        (scene) =>
          scene &&
          scene.trang_thai !== false &&
          ['image', 'video'].includes(scene.loai_media) &&
          getPublicMediaUrl(scene),
      );
      const validIds = new Set(adminScenes.map((scene) => String(scene.id)));
      selectedIds = selected.mediaIds
        .map(String)
        .filter((id) => validIds.has(id));
      renderMediaManager();
      setManagerStatus(
        selectedIds.length
          ? `${selectedIds.length} media đang được chọn. Bỏ chọn hoặc sắp xếp lại trước khi lưu.`
          : 'Đang ở chế độ tự động: các ảnh 360° khả dụng sẽ được luân phiên.',
      );
      saveButton.disabled = false;
    } catch (error) {
      setManagerStatus(
        error instanceof Error ? error.message : 'Không thể tải thư viện media.',
      );
    }
  }

  async function savePanoramaManager() {
    if (isSaving) return;
    isSaving = true;
    saveButton.disabled = true;
    setManagerStatus('Đang lưu danh sách và thứ tự media...');
    try {
      const response = await fetch('/api/media/featured-background', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
          'x-admin-request': '1',
        },
        body: JSON.stringify({ mediaIds: selectedIds }),
      });
      const result = await response.json();
      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(' ')
          : result.message;
        throw new Error(message || 'Không thể lưu danh sách media nền.');
      }
      setManagerStatus('Đã lưu media nền. Đang cập nhật trang...');
      window.location.reload();
    } catch (error) {
      setManagerStatus(
        error instanceof Error ? error.message : 'Không thể lưu media nền.',
      );
      saveButton.disabled = false;
      isSaving = false;
    }
  }

  document
    .getElementById('editDestinationPanorama')
    .addEventListener('click', () => {
      void openPanoramaManager();
    });
  document
    .getElementById('closeDestinationPanoramaManager')
    .addEventListener('click', () => panoramaManager.close());
  document
    .getElementById('cancelDestinationPanoramaChanges')
    .addEventListener('click', () => panoramaManager.close());
  closeVideoPreviewButton.addEventListener('click', () => {
    videoPreviewDialog.close();
  });
  videoPreviewDialog.addEventListener('close', () => {
    videoPreviewPlayer.pause();
    videoPreviewPlayer.removeAttribute('src');
    videoPreviewPlayer.removeAttribute('poster');
    videoPreviewPlayer.load();
  });
  mediaTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.mediaTab !== activeMediaTab) {
        activeMediaTab = tab.dataset.mediaTab;
        renderMediaManager();
      }
    });
  });
  saveButton.addEventListener('click', () => {
    void savePanoramaManager();
  });
}
