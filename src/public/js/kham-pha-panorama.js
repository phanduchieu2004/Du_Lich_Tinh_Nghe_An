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
  if (source.startsWith('/media-files/')) return source;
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
  const mediaId = Number(panorama.id);
  const candidates = [publicImageUrl(panorama)];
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
  let adminScenes = [];
  let selectedIds = [];
  let isSaving = false;

  function getPanoramaTitle(scene) {
    return (
      (typeof scene.object_title === 'string' && scene.object_title.trim()) ||
      (typeof scene.tieu_de === 'string' && scene.tieu_de.trim()) ||
      `Ảnh #${scene.id}`
    );
  }

  function setManagerStatus(message) {
    status.textContent = message;
  }

  function createPanoramaThumbnail(scene) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    const candidates = panoramaImageCandidates(scene);
    let triedLocalFallback = false;
    image.src = candidates[0] || '';
    image.addEventListener(
      'error',
      () => {
        const localFallback = candidates.find((candidate) =>
          candidate.includes('?source=local'),
        );
        if (localFallback && !triedLocalFallback) {
          triedLocalFallback = true;
          image.src = localFallback;
          return;
        }
        image.hidden = true;
      },
    );
    return image;
  }

  function renderSelectedPanoramas() {
    selectedList.replaceChildren();
    if (selectedIds.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'destination-panorama-manager-hint';
      empty.textContent =
        'Chưa giới hạn ảnh. Trang tự dùng các ảnh 360° khả dụng.';
      selectedList.append(empty);
      return;
    }

    selectedIds.forEach((id, index) => {
      const scene = adminScenes.find((item) => String(item.id) === id);
      if (!scene) return;
      const item = document.createElement('div');
      item.className = 'destination-panorama-selected-item';
      item.append(createPanoramaThumbnail(scene));
      const title = document.createElement('span');
      title.textContent = getPanoramaTitle(scene);
      item.append(title);

      const moveUp = document.createElement('button');
      moveUp.type = 'button';
      moveUp.textContent = '↑';
      moveUp.setAttribute('aria-label', `Đưa ${getPanoramaTitle(scene)} lên`);
      moveUp.disabled = index === 0;
      moveUp.addEventListener('click', () => {
        [selectedIds[index - 1], selectedIds[index]] = [
          selectedIds[index],
          selectedIds[index - 1],
        ];
        renderSelectedPanoramas();
      });

      const moveDown = document.createElement('button');
      moveDown.type = 'button';
      moveDown.textContent = '↓';
      moveDown.setAttribute(
        'aria-label',
        `Đưa ${getPanoramaTitle(scene)} xuống`,
      );
      moveDown.disabled = index === selectedIds.length - 1;
      moveDown.addEventListener('click', () => {
        [selectedIds[index], selectedIds[index + 1]] = [
          selectedIds[index + 1],
          selectedIds[index],
        ];
        renderSelectedPanoramas();
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Bỏ';
      remove.setAttribute('aria-label', `Bỏ ${getPanoramaTitle(scene)}`);
      remove.addEventListener('click', () => {
        selectedIds = selectedIds.filter((selectedId) => selectedId !== id);
        const checkbox = availableList.querySelector(
          `input[data-media-id="${id}"]`,
        );
        if (checkbox) checkbox.checked = false;
        renderSelectedPanoramas();
      });

      item.append(moveUp, moveDown, remove);
      selectedList.append(item);
    });
  }

  function renderAvailablePanoramas() {
    availableList.replaceChildren();
    for (const scene of adminScenes) {
      const label = document.createElement('label');
      label.className = 'destination-panorama-option';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.mediaId = String(scene.id);
      checkbox.checked = selectedIds.includes(String(scene.id));
      checkbox.addEventListener('change', () => {
        const id = String(scene.id);
        if (checkbox.checked) {
          if (selectedIds.length >= 20) {
            checkbox.checked = false;
            setManagerStatus('Chỉ chọn tối đa 20 ảnh nền.');
            return;
          }
          if (!selectedIds.includes(id)) selectedIds.push(id);
        } else {
          selectedIds = selectedIds.filter(
            (selectedId) => selectedId !== id,
          );
        }
        setManagerStatus(`${selectedIds.length} ảnh đang được chọn.`);
        renderSelectedPanoramas();
      });
      label.append(checkbox, createPanoramaThumbnail(scene));
      const title = document.createElement('span');
      title.textContent = `${getPanoramaTitle(scene)} · #${scene.id}`;
      label.append(title);
      availableList.append(label);
    }
    if (adminScenes.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = 'Chưa có ảnh 360° công khai để chọn.';
      availableList.append(empty);
    }
  }

  function renderPanoramaManager() {
    renderAvailablePanoramas();
    renderSelectedPanoramas();
  }

  async function openPanoramaManager() {
    setManagerStatus('Đang tải danh sách ảnh 360°...');
    saveButton.disabled = true;
    panoramaManager.showModal();
    try {
      const [catalogResponse, selectedResponse] = await Promise.all([
        fetch('/api/public/panoramas/360'),
        fetch('/api/media/featured-panoramas', {
          credentials: 'same-origin',
        }),
      ]);
      if (!catalogResponse.ok) {
        throw new Error(`Tải danh sách ảnh thất bại (HTTP ${catalogResponse.status}).`);
      }
      if (!selectedResponse.ok) {
        throw new Error(`Không thể tải cấu hình ảnh nền (HTTP ${selectedResponse.status}).`);
      }
      const [catalog, selected] = await Promise.all([
        catalogResponse.json(),
        selectedResponse.json(),
      ]);
      if (!Array.isArray(catalog) || !Array.isArray(selected?.mediaIds)) {
        throw new Error('Dữ liệu ảnh nền không hợp lệ.');
      }
      adminScenes = catalog.filter(
        (scene) =>
          scene &&
          ['destination', 'festival', 'cultural-event'].includes(
            scene.target_type,
          ),
      );
      const validIds = new Set(adminScenes.map((scene) => String(scene.id)));
      selectedIds = selected.mediaIds
        .map(String)
        .filter((id) => validIds.has(id));
      renderPanoramaManager();
      setManagerStatus(
        selectedIds.length
          ? `${selectedIds.length} ảnh đang được chọn. Bỏ chọn hoặc sắp xếp lại trước khi lưu.`
          : 'Đang ở chế độ tự động: tất cả ảnh 360° khả dụng sẽ được luân phiên.',
      );
      saveButton.disabled = false;
    } catch (error) {
      setManagerStatus(error.message || 'Không thể tải danh sách ảnh.');
    }
  }

  async function savePanoramaManager() {
    if (isSaving) return;
    isSaving = true;
    saveButton.disabled = true;
    setManagerStatus('Đang lưu danh sách và thứ tự ảnh...');
    try {
      const response = await fetch('/api/media/featured-panoramas', {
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
        throw new Error(message || 'Không thể lưu danh sách ảnh nền.');
      }
      setManagerStatus('Đã lưu ảnh nền. Đang cập nhật trang...');
      window.location.reload();
    } catch (error) {
      setManagerStatus(error.message || 'Không thể lưu danh sách ảnh nền.');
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
  saveButton.addEventListener('click', () => {
    void savePanoramaManager();
  });
}
