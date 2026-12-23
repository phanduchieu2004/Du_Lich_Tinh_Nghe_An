/**
 * KHÔNG GIAN THAM QUAN ẢO ĐA TẦNG (NGHỆ AN SPATIAL VISIT STUDIO)
 * - Tầng 1: Engine WebGL 360° Nội bộ (Pannellum Cubemap ghép đa độ phân giải 5K + Nút chuyển cảnh liên kết 3D & HUD)
 * - Tự động làm mờ (Auto-Dimming) toàn bộ nút điều khiển & hotspot khi không gian VR360 đang xoay / di chuyển
 * - Tầng 2: Panorama Thực địa 360° theo tọa độ GPS chính xác (Google Street View / Photosphere + Google Earth 3D)
 * - Tầng 3: Trình chiếu Không gian Chiều sâu Ken Burns & Thuyết minh Tự động (100% ảnh thật & nội dung CSDL VHTTDL)
 */
(function () {
  const FALLBACK_TOURS = [
    { id: "VR-NA-KIMLIEN", type: "krpano-cubemap", tourPath: "vnpt-na/10/langsen", title: "Khu di tích Quốc gia đặc biệt Kim Liên & Làng Sen", commune: "Xã Kim Liên", sceneCount: 179, lat: 18.674505, lng: 105.553513, csdlUids: ["CSDL-2-42", "CSDL-1-177", "CSDL-2-657"] },
    { id: "VR-NA-HOANGTHILOAN", type: "krpano-cubemap", tourPath: "vnpt-na2/7/hoangthiloan", title: "Khu mộ Bà Hoàng Thị Loan", commune: "Xã Kim Liên", sceneCount: 7, lat: 18.6754, lng: 105.5249, csdlUids: [] },
    { id: "VR-NA-CHUNGSON", type: "krpano-cubemap", tourPath: "vnpt-na/9/denchungson", title: "Đền Chung Sơn — Đền thờ Gia tiên Chủ tịch Hồ Chí Minh", commune: "Xã Kim Liên", sceneCount: 8, lat: 18.6682, lng: 105.5562, csdlUids: ["CSDL-2-704"] },
    { id: "VR-NA-CHUADAITUE", type: "krpano-cubemap", tourPath: "vnpt-na/1/chuadaitue", title: "Chùa Đại Tuệ", commune: "Xã Đại Huệ", sceneCount: 10, lat: 18.7294, lng: 105.5297, csdlUids: ["CSDL-1-164"] },
    { id: "VR-NA-TRUONGBON", type: "krpano-cubemap", tourPath: "vnpt-na/3/truongbon", title: "Khu di tích lịch sử Quốc gia Truông Bồn", commune: "Xã Bạch Hà", sceneCount: 12, lat: 18.8842, lng: 105.4178, csdlUids: ["CSDL-1-142", "CSDL-2-142"] },
    { id: "VR-NA-QTHCM", type: "krpano-cubemap", tourPath: "vnpt-na/5/qthcm", title: "Quảng trường Hồ Chí Minh và Tượng đài Bác Hồ", commune: "Phường Trường Vinh", sceneCount: 6, lat: 18.6733, lng: 105.6923, csdlUids: ["CSDL-1-123", "CSDL-2-162"] },
    { id: "VR-NA-BAOTANGXOVIET", type: "krpano-cubemap", tourPath: "vnpt-na/8/baotangxoviet", title: "Bảo tàng Nghệ An – Xô Viết Nghệ Tĩnh", commune: "Phường Thành Vinh", sceneCount: 12, lat: 18.6695, lng: 105.6708, csdlUids: ["CSDL-1-149"] },
    { id: "VR-NA-THANHCOVINH", type: "krpano-cubemap", tourPath: "vnpt-na/9/thanhcovinh", title: "Di tích Quốc gia Thành cổ Vinh", commune: "Phường Thành Vinh", sceneCount: 4, lat: 18.6711, lng: 105.6699, csdlUids: ["CSDL-2-141"] },
    { id: "VR-NA-PHODIBOVINH", type: "krpano-cubemap", tourPath: "vnpt-na2/8/phodibo", title: "Phố đi bộ Thành phố Vinh", commune: "Phường Trường Vinh", sceneCount: 4, lat: 18.6725, lng: 105.6888, csdlUids: [] },
    { id: "VR-NA-LEHONGPHONG", type: "krpano-cubemap", tourPath: "vnpt-na/3/lehongphong", title: "Khu lưu niệm Tổng Bí thư Lê Hồng Phong", commune: "Xã Hưng Nguyên Nam", sceneCount: 5, lat: 18.6368, lng: 105.6184, csdlUids: ["CSDL-1-159", "CSDL-2-53"] },
    { id: "VR-NA-NGUYENTRUONGTO", type: "krpano-cubemap", tourPath: "vnpt-na2/3/nguyentruongto", title: "Khu mộ Danh nhân Nguyễn Trường Tộ", commune: "Xã Hưng Nguyên", sceneCount: 4, lat: 18.6512, lng: 105.6295, csdlUids: [] },
    { id: "VR-NA-CUALO", type: "krpano-cubemap", tourPath: "vnpt-na/8/cualo", title: "Không gian Biển Cửa Lò & Quảng trường Bình Minh", commune: "Phường Cửa Lò", sceneCount: 4, lat: 18.8025, lng: 105.7269, csdlUids: ["CSDL-4-42", "CSDL-3-25"] },
    { id: "VR-NA-LANCHAU", type: "krpano-cubemap", tourPath: "vnpt-na2/8/lanchau", title: "Đảo Lan Châu – Đảo Ngư – Chùa Song Ngư", commune: "Phường Cửa Lò", sceneCount: 11, lat: 18.8208, lng: 105.7242, csdlUids: ["CSDL-2-349"] },
    { id: "VR-NA-DENBACHMA", type: "krpano-cubemap", tourPath: "vnpt-na/3/denbachma", title: "Di tích Quốc gia Đền Bạch Mã", commune: "Xã Kim Bảng", sceneCount: 6, lat: 18.7819, lng: 105.2895, csdlUids: ["CSDL-2-308"] },
    { id: "VR-NA-HANGTHAMOM", type: "krpano-cubemap", tourPath: "vnpt-na/4/hangthamom", title: "Di tích khảo cổ Hang Thẩm Ồm", commune: "Xã Châu Tiến", sceneCount: 4, lat: 19.5742, lng: 105.0865, csdlUids: ["CSDL-2-143"] },
    { id: "VR-NA-HOATIEN", type: "krpano-cubemap", tourPath: "vnpt-na2/1/hoatien", title: "Làng du lịch cộng đồng Bản Hoa Tiến", commune: "Xã Châu Tiến", sceneCount: 8, lat: 19.5326, lng: 105.1182, csdlUids: ["CSDL-1-155"] },
    { id: "VR-NA-BANNUA", type: "krpano-cubemap", tourPath: "vnpt-na2/4/bannua", title: "Du lịch cộng đồng Bản Nưa & Suối nước Mọc", commune: "Xã Con Cuông", sceneCount: 8, lat: 19.0485, lng: 104.8524, csdlUids: ["CSDL-1-166"] },
    { id: "VR-NA-DUOCLIEU", type: "krpano-cubemap", tourPath: "vnpt-na/6/duoclieu", title: "Khu trải nghiệm Dược liệu Pù Mát", commune: "Xã Con Cuông", sceneCount: 4, lat: 19.0412, lng: 104.8891, csdlUids: ["CSDL-1-148"] },
    { id: "VR-NA-HONMAT", type: "krpano-cubemap", tourPath: "vnpt-na2/1/honmat", title: "Khu du lịch sinh thái Hòn Mát", commune: "Xã Nghĩa Lộc", sceneCount: 6, lat: 19.3082, lng: 105.3821, csdlUids: ["CSDL-1-158"] },
    { id: "VR-NA-DOIHOAXUAN", type: "krpano-cubemap", tourPath: "vnpt-na2/1/doihoaxuan", title: "Đồi Hoa Xuân", commune: "Nghĩa Đàn", sceneCount: 4, lat: 19.3425, lng: 105.4125, csdlUids: [] },
    { id: "VR-NA-BAOTANGVANHOA", type: "krpano-cubemap", tourPath: "vnpt-na2/1/baotangvanhoa", title: "Bảo tàng Văn hóa các Dân tộc miền Tây Nghệ An", commune: "Quỳ Hợp", sceneCount: 9, lat: 19.3238, lng: 105.1835, csdlUids: [] },
    { id: "VR-NA-DENQUYLINH", type: "krpano-cubemap", tourPath: "vnpt-na/9/denquylinh", title: "Di tích lịch sử Đền Quy Lĩnh", commune: "Nghệ An", sceneCount: 6, lat: 18.8942, lng: 105.5921, csdlUids: ["CSDL-2-469"] },
    { id: "VR-NA-DENPHUONGCUONG", type: "krpano-cubemap", tourPath: "vnpt-na2/2/denphuongcuong", title: "Di tích Đền Phượng Cương", commune: "Nghệ An", sceneCount: 4, lat: 18.8615, lng: 105.6542, csdlUids: ["CSDL-2-205"] },
    { id: "VR-NA-PHUNGCHIKIEN", type: "krpano-cubemap", tourPath: "vnpt-na2/2/phungchikien", title: "Khu lưu niệm đồng chí Phùng Chí Kiên", commune: "Diễn Châu", sceneCount: 7, lat: 18.9952, lng: 105.5812, csdlUids: [] },
    { id: "VR-NA-DENTHUONG", type: "krpano-cubemap", tourPath: "vnpt-na2/3/denthuong", title: "Di tích Đền Thượng", commune: "Xã Hợp Minh", sceneCount: 6, lat: 18.9624, lng: 105.4812, csdlUids: ["CSDL-2-316"] },
    { id: "VR-NA-VUCMAU", type: "krpano-cubemap", tourPath: "vnpt-na2/4/vucmau", title: "Danh thắng Hồ Vực Mấu", commune: "Hoàng Mai", sceneCount: 4, lat: 19.2618, lng: 105.6492, csdlUids: [] },
    { id: "VR-NA-PHUNHUAN", type: "krpano-cubemap", tourPath: "vnpt-na2/5/phunhuan", title: "Đình Phú Nhuận & Nhà thờ họ Hoàng Trần", commune: "Đô Lương", sceneCount: 4, lat: 18.9025, lng: 105.3125, csdlUids: [] },
    { id: "VR-NA-LUONGSON", type: "krpano-cubemap", tourPath: "vnpt-na2/5/luongson", title: "Đình Lương Sơn — Dấu ấn Xô Viết Nghệ Tĩnh 1930–1931", commune: "Đô Lương", sceneCount: 4, lat: 18.8856, lng: 105.3318, csdlUids: ["CSDL-2-187"] },
    { id: "VR-NA-CAYSANH", type: "krpano-cubemap", tourPath: "vnpt-na2/5/caysanh", title: "Cây Sanh Di sản trên 1.000 năm tuổi", commune: "Đô Lương", sceneCount: 4, lat: 18.8912, lng: 105.3084, csdlUids: [] },
    { id: "VR-NA-DINHTRUPHAP", type: "krpano-cubemap", tourPath: "vnpt-na2/6/dinhtruphap", title: "Di tích Đình Trụ Pháp", commune: "Nghệ An", sceneCount: 4, lat: 18.9234, lng: 105.3621, csdlUids: ["CSDL-2-312"] },
    { id: "VR-NA-HOTUNGMAU", type: "krpano-cubemap", tourPath: "vnpt-na2/7/hotungmau", title: "Nhà thờ và Mộ đồng chí Hồ Tùng Mậu", commune: "Quỳnh Lưu", sceneCount: 9, lat: 19.1645, lng: 105.6412, csdlUids: [] },
    { id: "VR-NA-BIENDIENHAI", type: "krpano-cubemap", tourPath: "vnpt-na2/9/biendienhai", title: "Bãi biển Diễn Hải", commune: "Diễn Châu", sceneCount: 4, lat: 18.9845, lng: 105.6295, csdlUids: [] }
  ];

  let catalogTours = [...FALLBACK_TOURS];
  let byUidMap = {};
  let localPanosMap = {};

  function rebuildLookup() {
    byUidMap = {};
    catalogTours.forEach((t) => {
      (t.csdlUids || []).forEach((uid) => {
        byUidMap[uid] = t;
      });
    });
  }
  rebuildLookup();

  const MIN_DEEP_HFOV = 5;    // Zoom cận cảnh cực sâu ~19x (từ 95° xuống 5°)
  const MAX_WIDE_HFOV = 125;  // Góc siêu rộng 0.76x
  const REF_BASE_HFOV = 95;
  const VIEWED_CUSTOM_STORAGE_KEY = "NGHE_AN_VR360_VIEWED_CUSTOM_V1";

  const viewedCustomSet = (() => {
    try {
      const raw = localStorage.getItem(VIEWED_CUSTOM_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  })();

  function persistViewedCustomSet() {
    try {
      localStorage.setItem(VIEWED_CUSTOM_STORAGE_KEY, JSON.stringify(Array.from(viewedCustomSet)));
    } catch (_) {}
  }

  function isCustomSceneUnviewed(tourPath, sceneObj) {
    if (!sceneObj || !sceneObj.isCustom) return false;
    return !viewedCustomSet.has(`sc::${tourPath}::${sceneObj.name}`);
  }

  function isCustomHotspotUnviewed(tourPath, hs, targetObj) {
    if (!hs || !hs.isCustom) return false;
    if (String(hs.id || "").endsWith("_ret")) return false;
    if (targetObj && targetObj.isCustom) {
      return isCustomSceneUnviewed(tourPath, targetObj);
    }
    return Boolean(hs.id && !viewedCustomSet.has(`hs::${tourPath}::${hs.id}`));
  }

  function markCustomViewed(tourPath, sceneName, hotspotId) {
    let changed = false;
    if (tourPath && sceneName) {
      const sk = `sc::${tourPath}::${sceneName}`;
      if (!viewedCustomSet.has(sk)) {
        viewedCustomSet.add(sk);
        changed = true;
      }
      document.querySelectorAll(".vr-scene-thumb").forEach((el) => {
        if (el.getAttribute("data-scene-name") === sceneName) {
          el.classList.remove("is-unviewed");
          el.querySelector(".vr-scene-custom-pill")?.remove();
        }
      });
    }
    if (tourPath && hotspotId) {
      const hk = `hs::${tourPath}::${hotspotId}`;
      if (!viewedCustomSet.has(hk)) {
        viewedCustomSet.add(hk);
        changed = true;
      }
    }
    if (changed) persistViewedCustomSet();
  }

  let cachedMaxCubeTexSize = 0;
  function getMaxWebGlCubeSize() {
    if (cachedMaxCubeTexSize > 0) return cachedMaxCubeTexSize;
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl");
      cachedMaxCubeTexSize = (gl && gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE)) || 4096;
    } catch (_) {
      cachedMaxCubeTexSize = 4096;
    }
    return cachedMaxCubeTexSize;
  }

  const MAX_HD_SCENE_CACHE = 14;

  const studioState = {
    currentItem: null,
    currentTour: null,
    activeMode: "vr360",
    pannellumViewer: null,
    slotViewers: { A: null, B: null },
    activeSlot: "A",
    swapCleanupTimer: null,
    loadingPillTimer: null,
    idlePrefetchTimer: null,
    pendingPortalMotion: false,
    activeBlobUrls: [],
    hdCubeCache: new Map(),
    hdCubePromises: new Map(),
    parsedTourData: null,
    activeSceneName: null,
    activeSceneObj: null,
    activeTourPath: null,
    activeSceneIsUhd: false,
    upgradingUhd: false,
    uhdCubeCache: {},
    zoomPollRaf: null,
    autoRotate: true,
    slideIndex: 0,
    slideTimer: null,
    svHeading: 0,
    loadToken: 0,
    speaking: false,
    dimTimer: null,
    hoveringHud: false,
    placingSpotMode: false,
    pendingSpot: null,
    creatorTab: "new-scene",
    selectedUploadFile: null,
    selectedPreviewBlobUrl: null,
    lang: "vi"
  };

  const I18N_UI = {
    vi: { linked: "Cảnh liên kết:", addSpot: "Thêm điểm 360°", autoRotate: "Tự xoay", voice: "Thuyết minh", close: "Đóng" },
    en: { linked: "Linked scenes:", addSpot: "Add 360° spot", autoRotate: "Auto-rotate", voice: "Audio guide", close: "Close" },
    lo: { linked: "ສາກເຊື່ອມຕໍ່:", addSpot: "ເພີ່ມຈຸດ 360°", autoRotate: "ໝຸນອັດຕະໂນມັດ", voice: "ຄຳບັນຍາຍ", close: "ປິດ" }
  };

  function applyStudioLanguage(lang) {
    const l = ["vi", "en", "lo"].includes(String(lang || "").toLowerCase()) ? String(lang).toLowerCase() : "vi";
    studioState.lang = l;
    const dict = I18N_UI[l] || I18N_UI.vi;
    const kicker = document.querySelector("#vrLinkedNavBar .vr-linked-kicker");
    if (kicker) kicker.textContent = dict.linked;
    if (!studioState.placingSpotMode) {
      const addLbl = document.getElementById("vrBtnAddSpotLabel");
      if (addLbl) addLbl.textContent = dict.addSpot;
    }
    const rotSpan = document.querySelector("#vrBtnAutoRotate span");
    if (rotSpan) rotSpan.textContent = dict.autoRotate;
    const voiceSpan = document.querySelector("#vrBtnVoice span");
    if (voiceSpan) voiceSpan.textContent = dict.voice;
    const closeSpan = document.querySelector("#vrBtnCloseStudio span");
    if (closeSpan) closeSpan.textContent = dict.close;
  }

  function esc(val) {
    return String(val === null || val === undefined ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function csdlImg(url) {
    if (!url) return "";
    if (
      window.location &&
      window.location.protocol.startsWith("http") &&
      url.startsWith("https://csdlvhttdl.nghean.gov.vn/uploads/")
    ) {
      return "/api/map/image?path=" + encodeURIComponent(url.slice("https://csdlvhttdl.nghean.gov.vn".length));
    }
    return url;
  }

  function resolveSceneThumbSrc(tourKey, pathOrUrl) {
    if (!pathOrUrl) return "";
    const s = String(pathOrUrl);
    if (s.startsWith("/") || /^https?:\/\//i.test(s) || s.startsWith("blob:") || s.startsWith("data:")) {
      return s;
    }
    return `/api/vr360-asset?tour=${encodeURIComponent(tourKey)}&path=${encodeURIComponent(s)}`;
  }

  function applyCatalogPayload(json) {
    if (!json) return;
    if (Array.isArray(json.tours) && json.tours.length) catalogTours = json.tours;
    if (json.localPanos && typeof json.localPanos === "object") localPanosMap = json.localPanos;
    rebuildLookup();
    if (typeof window.__onVr360CatalogUpdated === "function") {
      try {
        window.__onVr360CatalogUpdated();
      } catch (_) {}
    }
  }

  async function syncCatalogFromServer() {
    try {
      const res = await fetch("/api/vr360-catalog");
      if (!res.ok) return null;
      const json = await res.json();
      if (json.ok) {
        applyCatalogPayload(json);
      }
      return json;
    } catch (_) {
      return null;
    }
  }

  function getTourForItem(item) {
    if (!item) return null;
    if (byUidMap[item.uid]) return byUidMap[item.uid];
    if (localPanosMap[item.uid]) {
      return {
        id: `LOCAL-${item.uid}`,
        type: "custom-tour",
        tourPath: `custom/${item.uid}`,
        equirectUrl: localPanosMap[item.uid],
        title: item.name,
        commune: item.tenXaPhuong || item.district,
        sceneCount: 1,
        csdlUids: [item.uid]
      };
    }
    if (item.linkedDestinationId === "NA-T1-001") return catalogTours[0];
    return null;
  }

  function resolveEditableTourInfo() {
    const item = studioState.currentItem;
    const tour = studioState.currentTour;
    if (tour && tour.tourPath) {
      return {
        tourKey: tour.tourPath,
        tourMeta: {
          title: tour.title || (item && item.name) || "",
          commune: tour.commune || (item && (item.tenXaPhuong || item.district)) || "Nghệ An",
          csdlUid: (item && item.uid) || (tour.csdlUids && tour.csdlUids[0]) || "",
          lat: Number.isFinite(Number(item && item.lat)) ? Number(item.lat) : tour.lat,
          lng: Number.isFinite(Number(item && item.lng)) ? Number(item.lng) : tour.lng
        }
      };
    }
    const rawUid = String((item && (item.uid || item.id)) || "POI-CUSTOM")
      .replace(/[^a-z0-9_-]/gi, "-")
      .replace(/^-+|-+$/g, "");
    return {
      tourKey: `custom/${rawUid || "POI-CUSTOM"}`,
      tourMeta: {
        title: (item && item.name) || "Điểm tham quan 360°",
        commune: (item && (item.tenXaPhuong || item.district)) || "Nghệ An",
        csdlUid: (item && item.uid) || rawUid,
        lat: item && Number.isFinite(Number(item.lat)) ? Number(item.lat) : null,
        lng: item && Number.isFinite(Number(item.lng)) ? Number(item.lng) : null
      }
    };
  }

  function setDimmedRunningState(dimmed) {
    const shell = document.getElementById("vrStudioShell");
    if (!shell) return;
    if (studioState.placingSpotMode) {
      shell.classList.remove("is-vr-running");
      return;
    }
    if (dimmed && !studioState.hoveringHud) {
      shell.classList.add("is-vr-running");
    } else {
      shell.classList.remove("is-vr-running");
    }
  }

  function scheduleRunningDim(delayMs = 1350) {
    if (studioState.dimTimer) clearTimeout(studioState.dimTimer);
    setDimmedRunningState(false);
    studioState.dimTimer = setTimeout(() => {
      if (studioState.activeMode === "vr360" || studioState.activeMode === "kenburns") {
        setDimmedRunningState(true);
      }
    }, delayMs);
  }

  function ensurePannellumDualSlots() {
    const wrap = document.getElementById("vrPannellumContainer");
    if (!wrap) return { slotA: null, slotB: null };
    let slotA = document.getElementById("vrPannellumSlotA");
    let slotB = document.getElementById("vrPannellumSlotB");
    if (!slotA || !slotB) {
      wrap.innerHTML = `
        <div id="vrPannellumSlotA" class="vr-pnlm-slot is-active"></div>
        <div id="vrPannellumSlotB" class="vr-pnlm-slot"></div>
      `;
      slotA = document.getElementById("vrPannellumSlotA");
      slotB = document.getElementById("vrPannellumSlotB");
      studioState.activeSlot = "A";
    }
    return { slotA, slotB };
  }

  function destroyViewerSafe(v) {
    if (!v) return;
    try {
      v.destroy();
    } catch (_) {}
  }

  function settlePendingSlotTransitionImmediately() {
    if (studioState.swapCleanupTimer) {
      clearTimeout(studioState.swapCleanupTimer);
      studioState.swapCleanupTimer = null;
    }
    const { slotA, slotB } = ensurePannellumDualSlots();
    const curKey = studioState.activeSlot === "B" ? "B" : "A";
    const otherKey = curKey === "A" ? "B" : "A";
    const curEl = curKey === "A" ? slotA : slotB;
    const otherEl = otherKey === "A" ? slotA : slotB;

    if (studioState.slotViewers[otherKey] && studioState.slotViewers[otherKey] !== studioState.pannellumViewer) {
      destroyViewerSafe(studioState.slotViewers[otherKey]);
      studioState.slotViewers[otherKey] = null;
    }
    if (otherEl) {
      otherEl.className = "vr-pnlm-slot";
      otherEl.innerHTML = "";
    }
    if (curEl) {
      curEl.className = studioState.pannellumViewer ? "vr-pnlm-slot is-active" : "vr-pnlm-slot";
    }
  }

  function cleanupPannellumAndBlobs() {
    if (studioState.zoomPollRaf) {
      cancelAnimationFrame(studioState.zoomPollRaf);
      studioState.zoomPollRaf = null;
    }
    if (studioState.swapCleanupTimer) {
      clearTimeout(studioState.swapCleanupTimer);
      studioState.swapCleanupTimer = null;
    }
    if (studioState.loadingPillTimer) {
      clearTimeout(studioState.loadingPillTimer);
      studioState.loadingPillTimer = null;
    }
    if (studioState.idlePrefetchTimer) {
      clearTimeout(studioState.idlePrefetchTimer);
      studioState.idlePrefetchTimer = null;
    }
    destroyViewerSafe(studioState.slotViewers.A);
    destroyViewerSafe(studioState.slotViewers.B);
    if (
      studioState.pannellumViewer &&
      studioState.pannellumViewer !== studioState.slotViewers.A &&
      studioState.pannellumViewer !== studioState.slotViewers.B
    ) {
      destroyViewerSafe(studioState.pannellumViewer);
    }
    studioState.slotViewers = { A: null, B: null };
    studioState.pannellumViewer = null;
    studioState.activeSlot = "A";
    studioState.pendingPortalMotion = false;

    const slotA = document.getElementById("vrPannellumSlotA");
    const slotB = document.getElementById("vrPannellumSlotB");
    if (slotA) {
      slotA.className = "vr-pnlm-slot is-active";
      slotA.innerHTML = "";
    }
    if (slotB) {
      slotB.className = "vr-pnlm-slot";
      slotB.innerHTML = "";
    }

    studioState.hdCubeCache.clear();
    studioState.hdCubePromises.clear();
    studioState.uhdCubeCache = {};
    studioState.upgradingUhd = false;
    studioState.activeBlobUrls.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch (_) {}
    });
    studioState.activeBlobUrls = [];
    if (studioState.slideTimer) {
      clearInterval(studioState.slideTimer);
      studioState.slideTimer = null;
    }
    if (studioState.dimTimer) {
      clearTimeout(studioState.dimTimer);
      studioState.dimTimer = null;
    }
    const zHud = document.getElementById("vrZoomHud");
    if (zHud) zHud.style.display = "none";
  }

  function ensureStudioModal() {
    let modal = document.getElementById("vr360InteractiveModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "vr360InteractiveModal";
    modal.className = "vr-studio-backdrop";
    modal.innerHTML = `
      <div class="vr-studio-shell" id="vrStudioShell" role="dialog" aria-modal="true">
        <div class="vr-studio-topbar" data-hud-zone="1">
          <div class="vr-studio-brand">
            <span class="vr-studio-badge" id="vrStudioBadge">
              <i class="ph-fill ph-panorama"></i>
              <span>VR360 WebGL</span>
            </span>
            <div class="vr-studio-titles">
              <h3 id="vr360ModalTitle">Không gian Tham quan Thực tế</h3>
              <p id="vrStudioSubtitle">Tỉnh Nghệ An</p>
            </div>
          </div>

          <div class="vr-mode-tabs" id="vrStudioModeTabs"></div>

          <div class="vr-studio-actions">
            <button type="button" class="vr-tool-btn add-spot" id="vrBtnAddSpotMode" title="Thêm địa điểm / điểm nối / điểm thông tin ngay trên ảnh 360°">
              <i class="ph-fill ph-map-pin-plus"></i>
              <span id="vrBtnAddSpotLabel">Thêm điểm 360°</span>
            </button>
            <button type="button" class="vr-tool-btn" id="vrBtnEditScene" title="Chỉnh sửa tên, thuyết minh, góc mở đầu hoặc thay ảnh cảnh hiện tại">
              <i class="ph-fill ph-pencil-simple"></i>
              <span>Sửa cảnh</span>
            </button>
            <button type="button" class="vr-tool-btn" id="vrBtnRestoreTour" style="display:none;border-color:rgba(251,191,36,0.45);color:#fde68a" title="Khôi phục lại các cảnh/điểm nối gốc đã ẩn hoặc chỉnh sửa">
              <i class="ph ph-arrow-counter-clockwise"></i>
              <span>Khôi phục gốc</span>
            </button>
            <button type="button" class="vr-tool-btn" id="vrBtnShareApi" title="Lấy đường dẫn REST API & mã nhúng 360° cho thành viên trong nhóm">
              <i class="ph ph-code"></i>
              <span>API / Nhúng</span>
            </button>
            <button type="button" class="vr-tool-btn active" id="vrBtnAutoRotate" title="Bật / Tắt tự động xoay không gian 360°">
              <i class="ph-fill ph-arrows-clockwise"></i>
              <span>Tự xoay</span>
            </button>
            <label class="vr-tool-btn" title="Xem nhanh tệp ảnh Panorama 360° (.jpg) trên máy tính">
              <i class="ph ph-eye"></i>
              <span>Xem thử tệp</span>
              <input type="file" id="vrCustomFileInput" accept="image/*" style="display:none" />
            </label>
            <button type="button" class="vr-tool-btn" id="vrBtnVoice" title="Đọc thuyết minh tự động">
              <i class="ph-fill ph-speaker-high"></i>
              <span>Thuyết minh</span>
            </button>
            <button type="button" class="vr-tool-btn close" id="vrBtnCloseStudio">
              <i class="ph ph-x"></i>
              <span>Đóng</span>
            </button>
          </div>
        </div>

        <div class="vr-studio-stage" id="vrStudioStage">
          <div class="vr-loading-pill" id="vrLoadingPill">
            <i class="fa-solid fa-circle-notch fa-spin"></i>
            <span id="vrLoadingText">Đang ghép không gian 360° độ phân giải cao...</span>
          </div>

          <!-- Thanh hướng dẫn chế độ bấm chọn vị trí trên ảnh 360° -->
          <div class="vr-place-spot-banner" id="vrPlaceSpotBanner" data-hud-zone="1">
            <i class="ph-fill ph-crosshair lead-ic"></i>
            <span>Xoay tìm hướng rồi <strong>bấm trực tiếp lên ảnh 360°</strong> nơi muốn gắn điểm chuyển cảnh mới</span>
            <button type="button" class="vr-banner-mini-btn primary" id="vrBtnPickCenterSpot">
              <i class="ph-fill ph-plus-circle"></i>
              <span>Đặt tại tâm ngắm</span>
            </button>
            <button type="button" class="vr-banner-mini-btn" id="vrBtnCancelPlaceSpot">
              <span>Xong / Hủy</span>
            </button>
          </div>

          <div class="vr-center-reticle" id="vrCenterReticle" aria-hidden="true"></div>

          <div id="vrPannellumContainer" style="display:none">
            <div id="vrPannellumSlotA" class="vr-pnlm-slot is-active"></div>
            <div id="vrPannellumSlotB" class="vr-pnlm-slot"></div>
          </div>

          <!-- Dải nút bấm chuyển nhanh tới các cảnh liên kết trực tiếp (tự mờ khi VR360 chạy) -->
          <div class="vr-linked-nav-bar" id="vrLinkedNavBar" data-hud-zone="1" style="display:none">
            <button type="button" class="vr-linked-step-btn" id="vrBtnPrevScene" title="Cảnh trước">
              <i class="ph ph-caret-left"></i>
            </button>
            <span class="vr-linked-kicker">Cảnh liên kết:</span>
            <div class="vr-linked-chips" id="vrLinkedChips"></div>
            <button type="button" class="vr-linked-step-btn" id="vrBtnNextScene" title="Cảnh kế tiếp">
              <i class="ph ph-caret-right"></i>
            </button>
          </div>

          <!-- Cụm điều khiển Phóng đại sâu (Zoom quang học 0.8x -> 19x & tự động lấy nét Ultra-HD) -->
          <div class="vr-zoom-hud" id="vrZoomHud" data-hud-zone="1">
            <button type="button" class="vr-zoom-step-btn" id="vrBtnZoomOut" title="Thu nhỏ góc nhìn">
              <i class="ph ph-minus"></i>
            </button>
            <input type="range" class="vr-zoom-slider" id="vrZoomSlider" min="0" max="100" step="1" value="12" aria-label="Thanh trượt phóng đại ảnh 360 độ" />
            <button type="button" class="vr-zoom-step-btn" id="vrBtnZoomIn" title="Phóng to sâu vào chi tiết">
              <i class="ph ph-plus"></i>
            </button>
            <button type="button" class="vr-zoom-readout-btn" id="vrBtnZoomReset" title="Bấm để chuyển nhanh 1x / 4x / 10x">
              1.0x
            </button>
          </div>

          <div class="vr-scene-dock" id="vrSceneDock" data-hud-zone="1" style="display:none">
            <div class="vr-scene-strip" id="vrSceneStrip"></div>
          </div>

          <div id="vrIframeStage" style="display:none">
            <iframe id="vr360ModalIframe" src="about:blank" style="width:100%;height:100%;border:none;background:#050507" allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer; autoplay"></iframe>
            <div class="vr-sv-hud" id="vrStreetViewHud" style="display:none"></div>
          </div>

          <div id="vrSlideshowStage" style="display:none"></div>

          <!-- Hộp thoại Thêm Cảnh 360° Mới / Gắn Điểm Chuyển Cảnh -->
          <div class="vr-spot-creator-backdrop" id="vrSpotCreatorBackdrop" data-hud-zone="1">
            <div class="vr-spot-creator-card" role="dialog" aria-modal="true" aria-labelledby="vrCreatorHeading">
              <div class="vr-creator-head">
                <div>
                  <h4 id="vrCreatorHeading">Thêm điểm chuyển đến ảnh 360° mới</h4>
                  <div class="vr-creator-coord" id="vrCreatorCoordBadge">Hướng 0° • Cao độ 0°</div>
                </div>
                <button type="button" class="vr-linked-step-btn" id="vrBtnCloseCreator" title="Đóng">
                  <i class="ph ph-x"></i>
                </button>
              </div>

              <div class="vr-creator-tabs" id="vrCreatorTabsWrap">
                <button type="button" class="vr-creator-tab active" data-creator-tab="new-scene">
                  <i class="ph-fill ph-panorama"></i>
                  <span>Tải ảnh 360° mới</span>
                </button>
                <button type="button" class="vr-creator-tab" data-creator-tab="existing-scene" id="vrTabExistingScene">
                  <i class="ph-fill ph-git-branch"></i>
                  <span>Nối cảnh đã có</span>
                </button>
                <button type="button" class="vr-creator-tab" data-creator-tab="info-spot" id="vrTabInfoSpot">
                  <i class="ph-fill ph-info"></i>
                  <span>Ghim thông tin</span>
                </button>
              </div>

              <div id="vrCreatorPaneNew">
                <div class="vr-creator-field">
                  <label for="vrInputNewLabel">Tên địa điểm / góc nhìn 360° mới *</label>
                  <input type="text" id="vrInputNewLabel" class="vr-creator-input" placeholder="VD: Nhà trưng bày bổ sung, Khuôn viên phía Đông, Hậu cung..." />
                </div>

                <div class="vr-creator-field">
                  <label>Ảnh Panorama 360° tỷ lệ 2:1 (.jpg, .png, .webp) *</label>
                  <div class="vr-creator-dropzone" id="vrCreatorDropzone">
                    <i class="ph-fill ph-cloud-arrow-up" style="font-size:24px;color:#34d399;display:block;margin-bottom:4px"></i>
                    <div style="font-size:12.5px;font-weight:700;color:#ffffff">Bấm chọn hoặc kéo-thả ảnh 360° từ máy tính</div>
                    <div style="font-size:11px;color:#a1a1aa;margin-top:2px">Hỗ trợ ảnh chụp từ Flycam 360°, Insta360, Ricoh Theta, điện thoại (tối đa 45MB)</div>
                    <input type="file" id="vrInputNewPanoFile" accept="image/jpeg,image/png,image/webp" style="display:none" />
                    <div class="vr-creator-preview" id="vrCreatorFilePreview">
                      <img id="vrCreatorPreviewImg" src="" alt="Xem trước ảnh 360°" />
                      <span id="vrCreatorPreviewName"></span>
                    </div>
                  </div>
                </div>

                <div class="vr-creator-field">
                  <label for="vrInputNewPanoUrl">Hoặc dán đường dẫn URL ảnh 360° có sẵn (nếu không tải tệp)</label>
                  <input type="url" id="vrInputNewPanoUrl" class="vr-creator-input" placeholder="https://.../anh-panorama-360.jpg" />
                </div>

                <div class="vr-creator-field">
                  <label for="vrInputNewDesc">Thuyết minh ngắn cho góc nhìn mới (tùy chọn)</label>
                  <textarea id="vrInputNewDesc" class="vr-creator-textarea" rows="2" placeholder="Nội dung giới thiệu sẽ được đọc tự động khi du khách bấm nút Thuyết minh..."></textarea>
                </div>

                <div class="vr-creator-checks" id="vrCreatorNewChecks">
                  <label class="vr-creator-check" id="vrWrapCheckReturn">
                    <input type="checkbox" id="vrChkCreateReturn" checked />
                    <span>Tự động tạo nút <strong>"Quay lại cảnh trước"</strong> bên trong ảnh 360° mới</span>
                  </label>
                  <label class="vr-creator-check">
                    <input type="checkbox" id="vrChkJumpAfterSave" />
                    <span>Chuyển ngay vào không gian ảnh 360° mới sau khi lưu</span>
                  </label>
                </div>
              </div>

              <div id="vrCreatorPaneExisting" style="display:none">
                <div class="vr-creator-field">
                  <label for="vrSelectExistingScene">Chọn cảnh 360° đích trong cùng khu du lịch *</label>
                  <select id="vrSelectExistingScene" class="vr-creator-select"></select>
                </div>
                <div class="vr-creator-field">
                  <label for="vrInputExistingLabel">Nhãn hiển thị trên nút chuyển cảnh</label>
                  <input type="text" id="vrInputExistingLabel" class="vr-creator-input" placeholder="Tự động lấy theo tên cảnh đích nếu để trống..." />
                </div>
              </div>

              <div id="vrCreatorPaneInfo" style="display:none">
                <div class="vr-creator-field">
                  <label for="vrInputInfoTitle">Tiêu đề điểm thông tin / hiện vật *</label>
                  <input type="text" id="vrInputInfoTitle" class="vr-creator-input" placeholder="VD: Khung cửi dệt vải, Bộ phản gỗ, Bia tưởng niệm..." />
                </div>
                <div class="vr-creator-field">
                  <label for="vrInputInfoBody">Nội dung giới thiệu / thuyết minh chi tiết</label>
                  <textarea id="vrInputInfoBody" class="vr-creator-textarea" rows="3" placeholder="Nội dung hiển thị và đọc thuyết minh khi du khách bấm vào điểm thông tin..."></textarea>
                </div>
                <div class="vr-creator-field">
                  <label for="vrInputInfoImgUrl">Ảnh minh họa hiện vật / tư liệu (tùy chọn)</label>
                  <div style="display:flex;gap:6px">
                    <input type="text" id="vrInputInfoImgUrl" class="vr-creator-input" placeholder="Dán URL ảnh hoặc bấm Tải ảnh..." />
                    <label class="vr-tool-btn" style="flex-shrink:0;cursor:pointer">
                      <i class="ph ph-upload-simple"></i>
                      <span>Tải ảnh</span>
                      <input type="file" id="vrInputInfoImgFile" accept="image/jpeg,image/png,image/webp" style="display:none" />
                    </label>
                  </div>
                </div>
              </div>

              <div class="vr-creator-error" id="vrCreatorErrorBox"></div>

              <div class="vr-creator-actions">
                <button type="button" class="vr-tool-btn" id="vrBtnCancelCreator">Hủy</button>
                <button type="button" class="vr-tool-btn add-spot" id="vrBtnSubmitCreator" style="background:var(--primary-accent);color:#fff;border-color:#6ee7b7">
                  <i class="ph-fill ph-check-circle"></i>
                  <span id="vrBtnSubmitCreatorText">Lưu &amp; gắn điểm 360°</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Hộp thoại Chỉnh sửa Cảnh 360° & Điểm nối / Điểm thông tin -->
          <div class="vr-spot-creator-backdrop" id="vrEditItemBackdrop" data-hud-zone="1">
            <div class="vr-spot-creator-card" role="dialog" aria-modal="true" aria-labelledby="vrEditHeading">
              <div class="vr-creator-head">
                <div>
                  <h4 id="vrEditHeading">Chỉnh sửa cảnh 360°</h4>
                  <div class="vr-creator-coord" id="vrEditSubBadge">Cập nhật thông tin trực tiếp</div>
                </div>
                <button type="button" class="vr-linked-step-btn" id="vrBtnCloseEdit" title="Đóng">
                  <i class="ph ph-x"></i>
                </button>
              </div>

              <!-- Pane 1: Chỉnh sửa Cảnh 360° -->
              <div id="vrEditPaneScene">
                <div class="vr-creator-field">
                  <label for="vrEditSceneLabel">Tên cảnh / địa điểm 360° (Tiếng Việt) *</label>
                  <input type="text" id="vrEditSceneLabel" class="vr-creator-input" />
                </div>
                <div class="vr-creator-field">
                  <label for="vrEditSceneLabelEn">Tên Tiếng Anh (tùy chọn)</label>
                  <input type="text" id="vrEditSceneLabelEn" class="vr-creator-input" placeholder="English scene title (optional)..." />
                </div>
                <div class="vr-creator-field">
                  <label for="vrEditSceneDesc">Nội dung thuyết minh của cảnh</label>
                  <textarea id="vrEditSceneDesc" class="vr-creator-textarea" rows="3" placeholder="Nội dung thuyết minh cho góc nhìn này..."></textarea>
                </div>
                <div class="vr-creator-field">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px">
                    <label style="margin:0">Góc nhìn mở đầu mặc định (Hướng / Nghiêng / Độ rộng)</label>
                    <button type="button" class="vr-banner-mini-btn primary" id="vrBtnGrabCurrentView">
                      <i class="ph-fill ph-crosshair"></i>
                      <span>Lấy góc đang nhìn</span>
                    </button>
                  </div>
                  <div class="vr-creator-grid-3">
                    <input type="number" step="0.5" id="vrEditSceneYaw" class="vr-creator-input" placeholder="Yaw (°)" title="Hướng ngang (-180 đến 180)" />
                    <input type="number" step="0.5" id="vrEditScenePitch" class="vr-creator-input" placeholder="Pitch (°)" title="Độ nghiêng (-90 đến 90)" />
                    <input type="number" step="1" min="20" max="125" id="vrEditSceneFov" class="vr-creator-input" placeholder="HFOV (°)" title="Độ rộng góc nhìn (20 đến 125)" />
                  </div>
                </div>
                <div class="vr-creator-field">
                  <label for="vrEditScenePanoUrl">Thay ảnh Panorama 360° khác (để trống nếu giữ nguyên ảnh hiện tại)</label>
                  <div style="display:flex;gap:6px">
                    <input type="text" id="vrEditScenePanoUrl" class="vr-creator-input" placeholder="Giữ nguyên ảnh hiện tại hoặc dán URL / tải tệp mới..." />
                    <label class="vr-tool-btn" style="flex-shrink:0;cursor:pointer">
                      <i class="ph ph-upload-simple"></i>
                      <span>Đổi ảnh</span>
                      <input type="file" id="vrEditScenePanoFile" accept="image/jpeg,image/png,image/webp" style="display:none" />
                    </label>
                  </div>
                </div>
                <div class="vr-creator-checks">
                  <label class="vr-creator-check">
                    <input type="checkbox" id="vrChkSetDefaultScene" />
                    <span>Đặt cảnh này làm <strong>cảnh mở đầu mặc định</strong> khi du khách mở Tour</span>
                  </label>
                </div>
              </div>

              <!-- Pane 2: Chỉnh sửa Điểm nối / Điểm thông tin -->
              <div id="vrEditPaneHotspot" style="display:none">
                <div id="vrEditHsNavFields">
                  <div class="vr-creator-field">
                    <label for="vrEditHsTargetScene">Cảnh 360° đích *</label>
                    <select id="vrEditHsTargetScene" class="vr-creator-select"></select>
                  </div>
                  <div class="vr-creator-field">
                    <label for="vrEditHsLabel">Nhãn hiển thị trên nút mũi tên</label>
                    <input type="text" id="vrEditHsLabel" class="vr-creator-input" />
                  </div>
                </div>

                <div id="vrEditHsInfoFields" style="display:none">
                  <div class="vr-creator-field">
                    <label for="vrEditHsInfoTitle">Tiêu đề điểm thông tin *</label>
                    <input type="text" id="vrEditHsInfoTitle" class="vr-creator-input" />
                  </div>
                  <div class="vr-creator-field">
                    <label for="vrEditHsInfoBody">Nội dung thuyết minh</label>
                    <textarea id="vrEditHsInfoBody" class="vr-creator-textarea" rows="3"></textarea>
                  </div>
                  <div class="vr-creator-field">
                    <label for="vrEditHsInfoImg">Ảnh minh họa (URL)</label>
                    <input type="text" id="vrEditHsInfoImg" class="vr-creator-input" placeholder="https://... hoặc /vr360-assets/..." />
                  </div>
                </div>

                <div class="vr-creator-field">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px">
                    <label style="margin:0">Vị trí gắn trên không gian 360° (Hướng ath / Cao độ atv)</label>
                    <button type="button" class="vr-banner-mini-btn primary" id="vrBtnGrabHotspotCenter">
                      <i class="ph-fill ph-crosshair"></i>
                      <span>Dời về tâm màn hình</span>
                    </button>
                  </div>
                  <div class="vr-creator-grid-2">
                    <input type="number" step="0.5" id="vrEditHsAth" class="vr-creator-input" placeholder="Hướng ath (°)" />
                    <input type="number" step="0.5" id="vrEditHsAtv" class="vr-creator-input" placeholder="Cao độ atv (°)" />
                  </div>
                </div>
              </div>

              <div class="vr-creator-error" id="vrEditErrorBox"></div>

              <div class="vr-creator-actions" style="justify-content:space-between;flex-wrap:wrap">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="vr-tool-btn close" id="vrBtnDeleteInEdit" title="Xóa hoặc ẩn mục này">
                    <i class="ph ph-trash"></i>
                    <span id="vrBtnDeleteInEditText">Xóa</span>
                  </button>
                  <button type="button" class="vr-tool-btn" id="vrBtnResetSceneInEdit" style="display:none;color:#fde68a;border-color:rgba(251,191,36,0.45)">
                    <i class="ph ph-arrow-counter-clockwise"></i>
                    <span>Khôi phục gốc</span>
                  </button>
                </div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="vr-tool-btn" id="vrBtnCancelEdit">Hủy</button>
                  <button type="button" class="vr-tool-btn add-spot" id="vrBtnSubmitEdit" style="background:var(--primary-accent);color:#fff;border-color:#6ee7b7">
                    <i class="ph-fill ph-floppy-disk"></i>
                    <span id="vrBtnSubmitEditText">Lưu thay đổi</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Hộp thoại Xem Điểm Thông Tin / Hiện Vật 3D -->
          <div class="vr-spot-creator-backdrop" id="vrInfoSpotBackdrop" data-hud-zone="1">
            <div class="vr-spot-creator-card" style="max-width:480px" role="dialog" aria-modal="true">
              <div class="vr-creator-head">
                <div>
                  <div class="vr-creator-coord" style="margin-top:0;margin-bottom:6px;color:#7dd3fc;border-color:rgba(56,189,248,0.4);background:rgba(14,165,233,0.16)">
                    <i class="ph-fill ph-info"></i> THÔNG TIN ĐIỂM ĐẾN / HIỆN VẬT
                  </div>
                  <h4 id="vrInfoSpotModalTitle">Thông tin chi tiết</h4>
                </div>
                <button type="button" class="vr-linked-step-btn" id="vrBtnCloseInfoSpot" title="Đóng">
                  <i class="ph ph-x"></i>
                </button>
              </div>
              <img id="vrInfoSpotModalImg" class="vr-info-spot-photo" src="" alt="" style="display:none" />
              <div id="vrInfoSpotModalBody" style="font-size:13px;line-height:1.68;color:#e4e4e7;white-space:pre-line;margin-bottom:16px"></div>
              <div class="vr-creator-actions" style="justify-content:space-between">
                <button type="button" class="vr-tool-btn" id="vrBtnSpeakInfoSpot">
                  <i class="ph-fill ph-speaker-high"></i>
                  <span>Đọc thuyết minh</span>
                </button>
                <button type="button" class="vr-tool-btn add-spot" id="vrBtnDoneInfoSpot" style="background:var(--primary-accent);color:#fff;border-color:#6ee7b7">
                  <span>Đã hiểu</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Hộp thoại Chia sẻ REST API & Mã Nhúng cho Nhóm -->
          <div class="vr-spot-creator-backdrop" id="vrApiShareBackdrop" data-hud-zone="1">
            <div class="vr-spot-creator-card" style="max-width:580px" role="dialog" aria-modal="true">
              <div class="vr-creator-head">
                <div>
                  <h4>API &amp; Mã nhúng Tham quan 360° cho Nhóm</h4>
                  <div class="vr-creator-coord" id="vrApiShareSub">REST JSON • CORS (*) • Iframe &amp; JS SDK</div>
                </div>
                <button type="button" class="vr-linked-step-btn" id="vrBtnCloseApiShare" title="Đóng">
                  <i class="ph ph-x"></i>
                </button>
              </div>
              <div class="vr-creator-field">
                <label>1. Endpoint lấy JSON chi tiết cảnh 360° &amp; điểm nối (GET)</label>
                <div style="display:flex;gap:6px">
                  <input type="text" id="vrShareJsonApiInput" class="vr-creator-input" readonly style="font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#6ee7b7" />
                  <button type="button" class="vr-tool-btn" data-copy-input="vrShareJsonApiInput">Chép</button>
                </div>
              </div>
              <div class="vr-creator-field">
                <label>2. Link nhúng trực tiếp cảnh đang xem (Iframe / WebView)</label>
                <div style="display:flex;gap:6px">
                  <input type="text" id="vrShareEmbedUrlInput" class="vr-creator-input" readonly style="font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#7dd3fc" />
                  <button type="button" class="vr-tool-btn" data-copy-input="vrShareEmbedUrlInput">Chép</button>
                </div>
              </div>
              <div class="vr-creator-field">
                <label>3. Đoạn mã nhúng nhanh cho Frontend / Mobile trong nhóm</label>
                <textarea id="vrShareSnippetArea" class="vr-creator-textarea" rows="4" readonly style="font-family:'JetBrains Mono',monospace;font-size:11px;color:#fde68a"></textarea>
              </div>
              <div class="vr-creator-actions" style="justify-content:space-between;flex-wrap:wrap">
                <a href="vr360-api-tai-lieu.html" target="_blank" rel="noopener" class="vr-tool-btn add-spot">
                  <i class="ph-fill ph-book-open-text"></i>
                  <span>Mở Tài liệu API đầy đủ</span>
                </a>
                <button type="button" class="vr-tool-btn" data-copy-input="vrShareSnippetArea">
                  <i class="ph ph-copy"></i>
                  <span>Sao chép mã nhúng</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const shell = document.getElementById("vrStudioShell");
    const stage = document.getElementById("vrStudioStage");

    // Cơ chế làm mờ thông minh khi VR360 đang xoay hoặc người dùng kéo xoay
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("[data-hud-zone]") || e.target.closest(".vr-portal-hotspot")) return;
      shell.classList.add("is-vr-dragging", "is-vr-running");
    });

    window.addEventListener("pointerup", () => {
      if (!shell.classList.contains("is-vr-dragging")) return;
      shell.classList.remove("is-vr-dragging");
      scheduleRunningDim(studioState.autoRotate ? 900 : 2200);
    });

    stage.addEventListener(
      "wheel",
      () => {
        if (studioState.activeMode === "vr360") {
          setDimmedRunningState(true);
          if (studioState.dimTimer) clearTimeout(studioState.dimTimer);
          studioState.dimTimer = setTimeout(() => {
            if (!studioState.autoRotate) setDimmedRunningState(false);
          }, 1400);
        }
      },
      { passive: true }
    );

    stage.addEventListener("pointermove", (e) => {
      if (shell.classList.contains("is-vr-dragging")) return;
      const onControl = Boolean(
        e.target.closest("[data-hud-zone]") ||
          e.target.closest(".vr-portal-hotspot") ||
          e.target.closest(".pnlm-controls-container")
      );
      studioState.hoveringHud = onControl;
      if (onControl) {
        if (studioState.dimTimer) clearTimeout(studioState.dimTimer);
        setDimmedRunningState(false);
      } else {
        scheduleRunningDim(studioState.autoRotate ? 1300 : 2500);
      }
    });

    modal.querySelectorAll("[data-hud-zone]").forEach((zone) => {
      zone.addEventListener("mouseenter", () => {
        studioState.hoveringHud = true;
        setDimmedRunningState(false);
      });
      zone.addEventListener("mouseleave", () => {
        studioState.hoveringHud = false;
        scheduleRunningDim(studioState.autoRotate ? 950 : 2200);
      });
    });

    document.getElementById("vrBtnCloseStudio").onclick = closeStudio;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeStudio();
    });

    document.getElementById("vrBtnAutoRotate").addEventListener("click", () => {
      studioState.autoRotate = !studioState.autoRotate;
      document.getElementById("vrBtnAutoRotate").classList.toggle("active", studioState.autoRotate);
      if (studioState.pannellumViewer) {
        if (studioState.autoRotate) {
          studioState.pannellumViewer.startAutoRotate(-1.8);
          scheduleRunningDim(800);
        } else {
          studioState.pannellumViewer.stopAutoRotate();
          setDimmedRunningState(false);
        }
      }
    });

    document.getElementById("vrBtnPrevScene").addEventListener("click", () => stepAdjacentScene(-1));
    document.getElementById("vrBtnNextScene").addEventListener("click", () => stepAdjacentScene(1));

    document.getElementById("vrCustomFileInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const objUrl = URL.createObjectURL(file);
      studioState.activeBlobUrls.push(objUrl);
      renderEquirectPannellum(objUrl, `Ảnh 360° từ máy: ${file.name}`);
      e.target.value = "";
    });

    document.getElementById("vrBtnVoice").addEventListener("click", toggleNarration);

    document.getElementById("vrBtnShareApi").addEventListener("click", openApiShareModal);
    document.getElementById("vrBtnCloseApiShare").addEventListener("click", () => {
      document.getElementById("vrApiShareBackdrop")?.classList.remove("open");
    });
    modal.querySelectorAll("[data-copy-input]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetEl = document.getElementById(btn.getAttribute("data-copy-input"));
        if (!targetEl) return;
        navigator.clipboard?.writeText(targetEl.value);
        const orig = btn.innerHTML;
        btn.textContent = "Đã chép!";
        setTimeout(() => {
          btn.innerHTML = orig;
        }, 1300);
      });
    });

    window.addEventListener("message", (ev) => {
      if (!ev.data || ev.data.target !== "nghean-vr360") return;
      const act = ev.data.action;
      if (act === "loadScene" && (ev.data.sceneName || ev.data.scene) && studioState.parsedTourData) {
        const scKey = String(ev.data.sceneName || ev.data.scene).toLowerCase();
        const found = (studioState.parsedTourData.scenes || []).find(
          (s) => String(s.name || "").toLowerCase() === scKey || String(s.id || "").toLowerCase() === scKey
        );
        if (found && studioState.activeTourPath && found.name !== studioState.activeSceneName) {
          navigateToLinkedScene(studioState.activeTourPath, found, null);
        }
      } else if (act === "prefetchScene" && (ev.data.sceneName || ev.data.scene) && studioState.parsedTourData) {
        const scKey = String(ev.data.sceneName || ev.data.scene).toLowerCase();
        const found = (studioState.parsedTourData.scenes || []).find(
          (s) => String(s.name || "").toLowerCase() === scKey || String(s.id || "").toLowerCase() === scKey
        );
        if (found && studioState.activeTourPath) {
          prepareSceneHdCubemap(studioState.activeTourPath, found).catch(() => {});
        }
      } else if (act === "setPlacingSpotMode" && studioState.pannellumViewer) {
        setPlacingSpotMode(Boolean(ev.data.enabled));
      } else if (act === "openEditSceneDialog") {
        openEditSceneDialog(ev.data.sceneName || studioState.activeSceneName);
      } else if (act === "deleteScene") {
        const targetScName = ev.data.sceneName || studioState.activeSceneName;
        const scObj = (studioState.parsedTourData?.scenes || []).find((s) => s.name === targetScName);
        if (scObj) {
          deleteCustomItemFromTour({
            sceneName: scObj.name,
            labelText: scObj.label,
            isCustom: Boolean(scObj.isCustom)
          });
        }
      } else if (act === "restoreTourDefaults") {
        restoreTourDefaultsAction("");
      } else if (act === "setZoom" && studioState.pannellumViewer) {
        const hfov = Math.max(MIN_DEEP_HFOV, Math.min(MAX_WIDE_HFOV, Number(ev.data.hfov) || REF_BASE_HFOV));
        studioState.pannellumViewer.setHfov(hfov, 240);
        syncZoomHudFromHfov(hfov);
      } else if (act === "setAutoRotate") {
        studioState.autoRotate = Boolean(ev.data.enabled);
        document.getElementById("vrBtnAutoRotate")?.classList.toggle("active", studioState.autoRotate);
        if (studioState.pannellumViewer) {
          if (studioState.autoRotate) {
            studioState.pannellumViewer.startAutoRotate(-1.8);
            scheduleRunningDim(800);
          } else {
            studioState.pannellumViewer.stopAutoRotate();
            setDimmedRunningState(false);
          }
        }
      } else if (act === "setGyroscope" && studioState.pannellumViewer) {
        try {
          if (ev.data.enabled && typeof studioState.pannellumViewer.startOrientation === "function") {
            studioState.pannellumViewer.startOrientation();
          } else if (!ev.data.enabled && typeof studioState.pannellumViewer.stopOrientation === "function") {
            studioState.pannellumViewer.stopOrientation();
          }
        } catch (_) {}
      } else if (act === "setLanguage") {
        applyStudioLanguage(ev.data.lang);
      }
    });

    // ==================== GẮN ĐIỂM CHUYỂN CẢNH & THÊM ẢNH 360° TRỰC TIẾP ====================
    let pnlmDownX = 0;
    let pnlmDownY = 0;
    const pnlmEl = document.getElementById("vrPannellumContainer");

    pnlmEl.addEventListener("pointerdown", (e) => {
      pnlmDownX = e.clientX;
      pnlmDownY = e.clientY;
    });

    pnlmEl.addEventListener("pointerup", (e) => {
      if (!studioState.placingSpotMode || !studioState.pannellumViewer) return;
      if (
        e.target.closest(".vr-portal-hotspot") ||
        e.target.closest(".pnlm-controls-container") ||
        e.target.closest(".pnlm-compass")
      ) {
        return;
      }
      const moved = Math.hypot(e.clientX - pnlmDownX, e.clientY - pnlmDownY);
      if (moved > 6) return;

      let pitch = studioState.pannellumViewer.getPitch ? studioState.pannellumViewer.getPitch() : 0;
      let yaw = studioState.pannellumViewer.getYaw ? studioState.pannellumViewer.getYaw() : 0;
      if (typeof studioState.pannellumViewer.mouseEventToCoords === "function") {
        const coords = studioState.pannellumViewer.mouseEventToCoords(e);
        if (Array.isArray(coords) && Number.isFinite(coords[0]) && Number.isFinite(coords[1])) {
          pitch = coords[0];
          yaw = coords[1];
        }
      }
      openSpotCreatorDialog({
        ath: Number(yaw.toFixed(2)),
        atv: Number((-pitch).toFixed(2)),
        isFirstScene: false
      });
    });

    // Lăn chuột phóng đại mượt theo thang logarit (0.8x -> 19x) không bị khựng ở mức zoom sâu
    pnlmEl.addEventListener(
      "wheel",
      (e) => {
        if (!studioState.pannellumViewer || typeof studioState.pannellumViewer.getHfov !== "function") return;
        e.preventDefault();
        e.stopPropagation();
        const curHfov = studioState.pannellumViewer.getHfov();
        const factor = e.deltaY < 0 ? 0.85 : 1.176;
        const nextHfov = Math.max(MIN_DEEP_HFOV, Math.min(MAX_WIDE_HFOV, curHfov * factor));
        studioState.pannellumViewer.setHfov(nextHfov, 120);
        syncZoomHudFromHfov(nextHfov);
        maybeTriggerUltraHdUpgrade(nextHfov);
      },
      { passive: false, capture: true }
    );

    document.getElementById("vrBtnZoomIn").addEventListener("click", () => {
      if (!studioState.pannellumViewer) return;
      const next = Math.max(MIN_DEEP_HFOV, studioState.pannellumViewer.getHfov() * 0.72);
      studioState.pannellumViewer.setHfov(next, 240);
      syncZoomHudFromHfov(next);
      maybeTriggerUltraHdUpgrade(next);
    });

    document.getElementById("vrBtnZoomOut").addEventListener("click", () => {
      if (!studioState.pannellumViewer) return;
      const next = Math.min(MAX_WIDE_HFOV, studioState.pannellumViewer.getHfov() * 1.38);
      studioState.pannellumViewer.setHfov(next, 240);
      syncZoomHudFromHfov(next);
    });

    document.getElementById("vrZoomSlider").addEventListener("input", (e) => {
      if (!studioState.pannellumViewer) return;
      const ratio = Number(e.target.value) / 100;
      const nextHfov = MAX_WIDE_HFOV * Math.pow(MIN_DEEP_HFOV / MAX_WIDE_HFOV, ratio);
      studioState.pannellumViewer.setHfov(nextHfov, false);
      syncZoomHudFromHfov(nextHfov, true);
      maybeTriggerUltraHdUpgrade(nextHfov);
    });

    document.getElementById("vrBtnZoomReset").addEventListener("click", () => {
      if (!studioState.pannellumViewer) return;
      const curZoom = REF_BASE_HFOV / studioState.pannellumViewer.getHfov();
      let targetHfov = REF_BASE_HFOV;
      if (curZoom < 2.2) targetHfov = REF_BASE_HFOV / 4;       // 4.0x
      else if (curZoom < 6.5) targetHfov = REF_BASE_HFOV / 10; // 10.0x
      else targetHfov = REF_BASE_HFOV;                         // Reset về 1.0x
      studioState.pannellumViewer.setHfov(targetHfov, 320);
      syncZoomHudFromHfov(targetHfov);
      maybeTriggerUltraHdUpgrade(targetHfov);
    });

    document.getElementById("vrBtnAddSpotMode").addEventListener("click", () => {
      if (studioState.activeMode === "vr360" && studioState.pannellumViewer && studioState.activeSceneName) {
        setPlacingSpotMode(!studioState.placingSpotMode);
        return;
      }
      if (studioState.currentTour && studioState.activeMode !== "vr360") {
        activateMode("vr360").then(() => {
          setPlacingSpotMode(true);
        });
        return;
      }
      // Địa điểm chưa có bất kỳ cảnh 360° nào -> mở hộp thoại khởi tạo cảnh 360° đầu tiên
      openSpotCreatorDialog({ ath: 0, atv: 0, isFirstScene: true });
    });

    document.getElementById("vrBtnPickCenterSpot").addEventListener("click", () => {
      if (!studioState.pannellumViewer) return;
      const pitch = studioState.pannellumViewer.getPitch ? studioState.pannellumViewer.getPitch() : 0;
      const yaw = studioState.pannellumViewer.getYaw ? studioState.pannellumViewer.getYaw() : 0;
      openSpotCreatorDialog({
        ath: Number(yaw.toFixed(2)),
        atv: Number((-pitch).toFixed(2)),
        isFirstScene: false
      });
    });

    document.getElementById("vrBtnCancelPlaceSpot").addEventListener("click", () => setPlacingSpotMode(false));
    document.getElementById("vrBtnCloseCreator").addEventListener("click", closeSpotCreatorDialog);
    document.getElementById("vrBtnCancelCreator").addEventListener("click", closeSpotCreatorDialog);

    modal.querySelectorAll("[data-creator-tab]").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        switchCreatorTab(tabBtn.getAttribute("data-creator-tab"));
      });
    });

    const dropzone = document.getElementById("vrCreatorDropzone");
    const fileInp = document.getElementById("vrInputNewPanoFile");
    dropzone.addEventListener("click", () => fileInp.click());
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleCreatorFileSelected(f);
    });
    fileInp.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handleCreatorFileSelected(f);
    });

    document.getElementById("vrSelectExistingScene").addEventListener("change", (e) => {
      const allScenes = (studioState.parsedTourData && studioState.parsedTourData.scenes) || [];
      const found = allScenes.find((s) => s.name === e.target.value);
      const lblInput = document.getElementById("vrInputExistingLabel");
      if (found && lblInput) lblInput.placeholder = `Mặc định: ${found.label}`;
    });

    document.getElementById("vrBtnEditScene").addEventListener("click", () => {
      if (studioState.activeMode === "vr360" && studioState.activeSceneName) {
        openEditSceneDialog(studioState.activeSceneName);
      } else {
        openSpotCreatorDialog({ ath: 0, atv: 0, isFirstScene: true });
      }
    });

    document.getElementById("vrBtnRestoreTour").addEventListener("click", () => {
      restoreTourDefaultsAction("");
    });

    document.getElementById("vrBtnCloseEdit").addEventListener("click", closeEditItemDialog);
    document.getElementById("vrBtnCancelEdit").addEventListener("click", closeEditItemDialog);
    document.getElementById("vrBtnSubmitEdit").addEventListener("click", submitEditItemForm);

    document.getElementById("vrBtnGrabCurrentView").addEventListener("click", () => {
      if (!studioState.pannellumViewer) return;
      const yaw = studioState.pannellumViewer.getYaw ? studioState.pannellumViewer.getYaw() : 0;
      const pitch = studioState.pannellumViewer.getPitch ? studioState.pannellumViewer.getPitch() : 0;
      const hfov = studioState.pannellumViewer.getHfov ? studioState.pannellumViewer.getHfov() : REF_BASE_HFOV;
      document.getElementById("vrEditSceneYaw").value = yaw.toFixed(1);
      document.getElementById("vrEditScenePitch").value = (-pitch).toFixed(1);
      document.getElementById("vrEditSceneFov").value = Math.round(hfov);
    });

    document.getElementById("vrBtnGrabHotspotCenter").addEventListener("click", () => {
      if (!studioState.pannellumViewer) return;
      const yaw = studioState.pannellumViewer.getYaw ? studioState.pannellumViewer.getYaw() : 0;
      const pitch = studioState.pannellumViewer.getPitch ? studioState.pannellumViewer.getPitch() : 0;
      document.getElementById("vrEditHsAth").value = yaw.toFixed(2);
      document.getElementById("vrEditHsAtv").value = (-pitch).toFixed(2);
    });

    document.getElementById("vrEditScenePanoFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const errBox = document.getElementById("vrEditErrorBox");
      const urlInput = document.getElementById("vrEditScenePanoUrl");
      try {
        errBox.style.display = "none";
        urlInput.value = "Đang tải tệp ảnh lên máy chủ...";
        const upRes = await fetch(`/api/vr360-custom/upload?name=${encodeURIComponent(f.name)}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": f.type || "application/octet-stream" },
          body: f
        });
        const upJson = await upRes.json();
        if (!upRes.ok || !upJson.ok) throw new Error(upJson.error || "Không tải được ảnh lên máy chủ.");
        urlInput.value = upJson.url;
      } catch (err) {
        urlInput.value = "";
        errBox.textContent = err.message;
        errBox.style.display = "block";
      } finally {
        e.target.value = "";
      }
    });

    document.getElementById("vrInputInfoImgFile").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const errBox = document.getElementById("vrCreatorErrorBox");
      const urlInput = document.getElementById("vrInputInfoImgUrl");
      try {
        errBox.style.display = "none";
        urlInput.value = "Đang tải ảnh minh họa...";
        const upRes = await fetch(`/api/vr360-custom/upload?name=${encodeURIComponent(f.name)}`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": f.type || "application/octet-stream" },
          body: f
        });
        const upJson = await upRes.json();
        if (!upRes.ok || !upJson.ok) throw new Error(upJson.error || "Không tải được ảnh minh họa.");
        urlInput.value = upJson.url;
      } catch (err) {
        urlInput.value = "";
        errBox.textContent = err.message;
        errBox.style.display = "block";
      } finally {
        e.target.value = "";
      }
    });

    document.getElementById("vrBtnDeleteInEdit").addEventListener("click", () => {
      const ctx = studioState.editingContext;
      if (!ctx) return;
      closeEditItemDialog();
      if (ctx.target === "scene") {
        deleteCustomItemFromTour({
          sceneName: ctx.sceneName,
          labelText: ctx.label,
          isCustom: ctx.isCustom
        });
      } else if (ctx.target === "hotspot") {
        deleteCustomItemFromTour({
          hotspotId: ctx.hotspotId,
          labelText: ctx.label,
          isCustom: ctx.isCustom
        });
      }
    });

    document.getElementById("vrBtnResetSceneInEdit").addEventListener("click", () => {
      const ctx = studioState.editingContext;
      if (!ctx || ctx.target !== "scene") return;
      closeEditItemDialog();
      restoreTourDefaultsAction(ctx.sceneName);
    });

    document.getElementById("vrBtnCloseInfoSpot").addEventListener("click", closeInfoSpotModal);
    document.getElementById("vrBtnDoneInfoSpot").addEventListener("click", closeInfoSpotModal);
    document.getElementById("vrBtnSpeakInfoSpot").addEventListener("click", () => {
      if (!("speechSynthesis" in window)) return;
      const title = document.getElementById("vrInfoSpotModalTitle")?.textContent || "";
      const body = document.getElementById("vrInfoSpotModalBody")?.textContent || "";
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(`${title}. ${body}`);
      utter.lang = "vi-VN";
      window.speechSynthesis.speak(utter);
    });

    document.getElementById("vrBtnSubmitCreator").addEventListener("click", submitSpotCreatorForm);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const infoM = document.getElementById("vrInfoSpotBackdrop");
        if (infoM && infoM.classList.contains("open")) {
          closeInfoSpotModal();
          return;
        }
        const editM = document.getElementById("vrEditItemBackdrop");
        if (editM && editM.classList.contains("open")) {
          closeEditItemDialog();
          return;
        }
        const creator = document.getElementById("vrSpotCreatorBackdrop");
        if (creator && creator.classList.contains("open")) {
          closeSpotCreatorDialog();
          return;
        }
        if (studioState.placingSpotMode) {
          setPlacingSpotMode(false);
        }
      }
    });

    // Tự động kiểm tra quyền Admin trên server để ẩn nút Thêm/Sửa/Xóa với khách vãng lai
    syncStudioAdminPermission();

    return modal;
  }

  function setPlacingSpotMode(enabled) {
    studioState.placingSpotMode = Boolean(enabled);
    const shell = document.getElementById("vrStudioShell");
    const btn = document.getElementById("vrBtnAddSpotMode");
    const lbl = document.getElementById("vrBtnAddSpotLabel");
    if (shell) shell.classList.toggle("is-placing-spot", studioState.placingSpotMode);
    if (btn) btn.classList.toggle("active", studioState.placingSpotMode);
    if (lbl) lbl.textContent = studioState.placingSpotMode ? "Đang chọn vị trí..." : "Thêm điểm 360°";

    if (studioState.placingSpotMode) {
      setDimmedRunningState(false);
      if (studioState.pannellumViewer && studioState.pannellumViewer.stopAutoRotate) {
        studioState.pannellumViewer.stopAutoRotate();
      }
    } else if (studioState.autoRotate && studioState.pannellumViewer && studioState.pannellumViewer.startAutoRotate) {
      studioState.pannellumViewer.startAutoRotate(-1.8);
      scheduleRunningDim(1000);
    }
  }

  function handleCreatorFileSelected(file) {
    studioState.selectedUploadFile = file;
    if (studioState.selectedPreviewBlobUrl) {
      try {
        URL.revokeObjectURL(studioState.selectedPreviewBlobUrl);
      } catch (_) {}
    }
    const previewUrl = URL.createObjectURL(file);
    studioState.selectedPreviewBlobUrl = previewUrl;
    const prevWrap = document.getElementById("vrCreatorFilePreview");
    const prevImg = document.getElementById("vrCreatorPreviewImg");
    const prevName = document.getElementById("vrCreatorPreviewName");
    if (prevImg) prevImg.src = previewUrl;
    if (prevName) prevName.textContent = `${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
    if (prevWrap) prevWrap.style.display = "block";

    const labelInp = document.getElementById("vrInputNewLabel");
    if (labelInp && !labelInp.value.trim()) {
      labelInp.value = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    }
  }

  async function syncStudioAdminPermission() {
    const qs = new URLSearchParams(window.location.search);
    const explicit = qs.get("readonly");
    if (explicit === "1" || explicit === "true") {
      document.body.classList.add("is-vr-readonly");
      return;
    }
    if (explicit === "0" || explicit === "false") return;
    try {
      const r = await fetch("/api/v1/vr360/auth-status", { credentials: "include" });
      const j = await r.json();
      if (j && j.ok && j.canEditStudio === false) {
        document.body.classList.add("is-vr-readonly");
      } else if (j && j.ok && j.canEditStudio === true) {
        document.body.classList.remove("is-vr-readonly");
      }
    } catch (_) {}
  }

  function notifyParentCreatorDialog(open) {
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          { source: "nghean-vr360", event: "creatorDialogChanged", open: Boolean(open) },
          "*"
        );
      } catch (_) {}
    }
  }

  function notifyParentTourUpdated() {
    const td = studioState.parsedTourData;
    const tour = studioState.currentTour;
    if (!td) return;
    const restoreBtn = document.getElementById("vrBtnRestoreTour");
    if (restoreBtn) {
      restoreBtn.style.display = td.hasAdminCustomizations ? "inline-flex" : "none";
    }
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          {
            source: "nghean-vr360",
            event: "tourUpdated",
            tourId: (tour && tour.id) || td.tourPath,
            tourKey: td.tourPath,
            title: td.title || (tour && tour.title) || "",
            defaultScene: td.defaultScene || (td.scenes && td.scenes[0] && td.scenes[0].name) || "",
            hasAdminCustomizations: Boolean(td.hasAdminCustomizations),
            hiddenSceneCount: Number(td.hiddenSceneCount) || 0,
            hiddenHotspotCount: Number(td.hiddenHotspotCount) || 0,
            scenes: (td.scenes || []).map((s, idx) => ({
              index: idx + 1,
              id: s.name,
              name: s.name,
              label: s.label,
              labelEn: s.labelEn || "",
              description: s.description || "",
              isCustom: Boolean(s.isCustom),
              isModified: Boolean(s.isModified),
              thumbnailUrl: resolveSceneThumbSrc(td.tourPath, s.thumbUrl || s.thumbPath)
            }))
          },
          "*"
        );
      } catch (_) {}
    }
  }

  function switchCreatorTab(tabName) {
    studioState.creatorTab =
      tabName === "existing-scene"
        ? "existing-scene"
        : tabName === "info-spot"
          ? "info-spot"
          : "new-scene";
    document.querySelectorAll("[data-creator-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-creator-tab") === studioState.creatorTab);
    });
    document.getElementById("vrCreatorPaneNew").style.display = studioState.creatorTab === "new-scene" ? "block" : "none";
    document.getElementById("vrCreatorPaneExisting").style.display =
      studioState.creatorTab === "existing-scene" ? "block" : "none";
    document.getElementById("vrCreatorPaneInfo").style.display =
      studioState.creatorTab === "info-spot" ? "block" : "none";
    document.getElementById("vrCreatorErrorBox").style.display = "none";
  }

  function openSpotCreatorDialog({ ath, atv, isFirstScene }) {
    const allScenes = (studioState.parsedTourData && studioState.parsedTourData.scenes) || [];
    const curScene = allScenes.find((s) => s.name === studioState.activeSceneName) || null;
    studioState.pendingSpot = {
      ath: Number(ath) || 0,
      atv: Number(atv) || 0,
      isFirstScene: Boolean(isFirstScene || !curScene),
      fromScene: curScene ? curScene.name : "",
      fromSceneLabel: curScene ? curScene.label : ""
    };

    studioState.selectedUploadFile = null;
    document.getElementById("vrInputNewPanoFile").value = "";
    document.getElementById("vrCreatorFilePreview").style.display = "none";
    document.getElementById("vrInputNewLabel").value = "";
    document.getElementById("vrInputNewPanoUrl").value = "";
    document.getElementById("vrInputNewDesc").value = "";
    document.getElementById("vrInputExistingLabel").value = "";
    document.getElementById("vrInputInfoTitle").value = "";
    document.getElementById("vrInputInfoBody").value = "";
    document.getElementById("vrInputInfoImgUrl").value = "";
    document.getElementById("vrCreatorErrorBox").style.display = "none";

    const heading = document.getElementById("vrCreatorHeading");
    const badge = document.getElementById("vrCreatorCoordBadge");
    const tabsWrap = document.getElementById("vrCreatorTabsWrap");
    const wrapReturn = document.getElementById("vrWrapCheckReturn");

    if (studioState.pendingSpot.isFirstScene) {
      heading.textContent = "Khởi tạo ảnh Panorama 360° đầu tiên cho địa điểm";
      badge.textContent = `Địa điểm: ${(studioState.currentItem && studioState.currentItem.name) || "Nghệ An"}`;
      tabsWrap.style.display = "none";
      wrapReturn.style.display = "none";
      switchCreatorTab("new-scene");
    } else {
      heading.textContent = "Thêm điểm 360° / điểm thông tin tại vị trí vừa chọn";
      badge.textContent = `Từ "${curScene.label}" • Hướng ${studioState.pendingSpot.ath}° • Độ nghiêng ${(-studioState.pendingSpot.atv).toFixed(1)}°`;
      wrapReturn.style.display = "flex";
      tabsWrap.style.display = "grid";

      const otherScenes = allScenes.filter((s) => s.name !== curScene.name);
      const sel = document.getElementById("vrSelectExistingScene");
      const tabExist = document.getElementById("vrTabExistingScene");
      if (otherScenes.length > 0) {
        tabExist.style.display = "inline-flex";
        tabExist.disabled = false;
        sel.innerHTML = otherScenes
          .map((s) => `<option value="${esc(s.name)}">${esc(s.label)}${s.isCustom ? " [Ảnh bổ sung]" : ""}</option>`)
          .join("");
        document.getElementById("vrInputExistingLabel").placeholder = `Mặc định: ${otherScenes[0].label}`;
      } else {
        tabExist.style.display = "none";
      }
      switchCreatorTab("new-scene");
    }

    document.getElementById("vrSpotCreatorBackdrop").classList.add("open");
    notifyParentCreatorDialog(true);
    setTimeout(() => document.getElementById("vrInputNewLabel")?.focus(), 60);
  }

  function closeSpotCreatorDialog() {
    document.getElementById("vrSpotCreatorBackdrop")?.classList.remove("open");
    notifyParentCreatorDialog(false);
  }

  function openInfoSpotModal(hs) {
    if (!hs) return;
    document.getElementById("vrInfoSpotModalTitle").textContent = hs.infoTitle || hs.targetLabel || "Thông tin chi tiết";
    document.getElementById("vrInfoSpotModalBody").textContent =
      hs.infoBody || "Điểm thông tin thuyết minh trực quan trong không gian thực tế ảo 360°.";
    const imgEl = document.getElementById("vrInfoSpotModalImg");
    if (hs.infoImageUrl) {
      imgEl.src = hs.infoImageUrl;
      imgEl.style.display = "block";
    } else {
      imgEl.removeAttribute("src");
      imgEl.style.display = "none";
    }
    document.getElementById("vrInfoSpotBackdrop")?.classList.add("open");
    notifyParentCreatorDialog(true);
  }

  function closeInfoSpotModal() {
    window.speechSynthesis?.cancel();
    document.getElementById("vrInfoSpotBackdrop")?.classList.remove("open");
    notifyParentCreatorDialog(false);
  }

  function openEditSceneDialog(sceneName) {
    const allScenes = (studioState.parsedTourData && studioState.parsedTourData.scenes) || [];
    const sc = allScenes.find((s) => s.name === sceneName || s.id === sceneName) || studioState.activeSceneObj;
    if (!sc) return;

    studioState.editingContext = {
      target: "scene",
      sceneName: sc.name,
      label: sc.label,
      isCustom: Boolean(sc.isCustom),
      isModified: Boolean(sc.isModified)
    };

    document.getElementById("vrEditHeading").textContent = `Chỉnh sửa cảnh: ${sc.label}`;
    document.getElementById("vrEditSubBadge").textContent = sc.isCustom
      ? `Cảnh bổ sung (${sc.name})`
      : `Cảnh gốc trong Tour (${sc.name})`;
    document.getElementById("vrEditPaneScene").style.display = "block";
    document.getElementById("vrEditPaneHotspot").style.display = "none";
    document.getElementById("vrEditErrorBox").style.display = "none";

    document.getElementById("vrEditSceneLabel").value = sc.label || "";
    document.getElementById("vrEditSceneLabelEn").value = sc.labelEn || "";
    document.getElementById("vrEditSceneDesc").value = sc.description || "";
    document.getElementById("vrEditSceneYaw").value = Number((sc.view && sc.view.hlookat) || 0).toFixed(1);
    document.getElementById("vrEditScenePitch").value = Number((sc.view && sc.view.vlookat) || 0).toFixed(1);
    document.getElementById("vrEditSceneFov").value = Math.round(Number((sc.view && sc.view.fov) || REF_BASE_HFOV));
    document.getElementById("vrEditScenePanoUrl").value = "";
    document.getElementById("vrChkSetDefaultScene").checked =
      Boolean(studioState.parsedTourData && studioState.parsedTourData.defaultScene === sc.name);

    document.getElementById("vrBtnDeleteInEditText").textContent = sc.isCustom ? "Xóa cảnh này" : "Ẩn cảnh này";
    const resetBtn = document.getElementById("vrBtnResetSceneInEdit");
    resetBtn.style.display = !sc.isCustom && sc.isModified ? "inline-flex" : "none";

    document.getElementById("vrEditItemBackdrop").classList.add("open");
    notifyParentCreatorDialog(true);
    setTimeout(() => document.getElementById("vrEditSceneLabel")?.focus(), 50);
  }

  function openEditHotspotDialog(hs) {
    if (!hs || !hs.id) return;
    const allScenes = (studioState.parsedTourData && studioState.parsedTourData.scenes) || [];
    const isInfo = (hs.hotspotType || "scene") === "info";

    studioState.editingContext = {
      target: "hotspot",
      hotspotId: hs.id,
      hotspotType: isInfo ? "info" : "scene",
      label: hs.targetLabel || hs.infoTitle || "",
      isCustom: Boolean(hs.isCustom)
    };

    document.getElementById("vrEditHeading").textContent = isInfo
      ? "Chỉnh sửa điểm thông tin 3D"
      : "Chỉnh sửa điểm chuyển cảnh 3D";
    document.getElementById("vrEditSubBadge").textContent = `Hướng ${Number(hs.ath || 0).toFixed(1)}° • Cao độ ${Number(hs.atv || 0).toFixed(1)}°`;
    document.getElementById("vrEditPaneScene").style.display = "none";
    document.getElementById("vrEditPaneHotspot").style.display = "block";
    document.getElementById("vrEditErrorBox").style.display = "none";

    document.getElementById("vrEditHsNavFields").style.display = isInfo ? "none" : "block";
    document.getElementById("vrEditHsInfoFields").style.display = isInfo ? "block" : "none";

    if (isInfo) {
      document.getElementById("vrEditHsInfoTitle").value = hs.infoTitle || hs.targetLabel || "";
      document.getElementById("vrEditHsInfoBody").value = hs.infoBody || "";
      document.getElementById("vrEditHsInfoImg").value = hs.infoImageUrl || "";
    } else {
      const otherScenes = allScenes.filter((s) => s.name !== studioState.activeSceneName);
      const sel = document.getElementById("vrEditHsTargetScene");
      sel.innerHTML = otherScenes
        .map((s) => `<option value="${esc(s.name)}">${esc(s.label)}</option>`)
        .join("");
      if (hs.targetScene) sel.value = hs.targetScene;
      document.getElementById("vrEditHsLabel").value = hs.targetLabel || "";
    }

    document.getElementById("vrEditHsAth").value = Number(hs.ath || 0).toFixed(2);
    document.getElementById("vrEditHsAtv").value = Number(hs.atv || 0).toFixed(2);

    document.getElementById("vrBtnDeleteInEditText").textContent = hs.isCustom ? "Xóa điểm này" : "Ẩn điểm này";
    document.getElementById("vrBtnResetSceneInEdit").style.display = "none";

    document.getElementById("vrEditItemBackdrop").classList.add("open");
    notifyParentCreatorDialog(true);
  }

  function closeEditItemDialog() {
    studioState.editingContext = null;
    document.getElementById("vrEditItemBackdrop")?.classList.remove("open");
    notifyParentCreatorDialog(false);
  }

  async function submitEditItemForm() {
    const ctx = studioState.editingContext;
    if (!ctx) return;
    const { tourKey } = resolveEditableTourInfo();
    const errBox = document.getElementById("vrEditErrorBox");
    const submitBtn = document.getElementById("vrBtnSubmitEdit");
    const submitTxt = document.getElementById("vrBtnSubmitEditText");
    errBox.style.display = "none";

    try {
      submitBtn.disabled = true;
      submitTxt.textContent = "Đang lưu...";
      let payload;

      if (ctx.target === "scene") {
        const label = document.getElementById("vrEditSceneLabel").value.trim();
        if (!label) throw new Error("Tên cảnh 360° không được để trống.");
        const newPano = document.getElementById("vrEditScenePanoUrl").value.trim();
        payload = {
          target: "scene",
          tourKey,
          sceneName: ctx.sceneName,
          label,
          labelEn: document.getElementById("vrEditSceneLabelEn").value.trim(),
          description: document.getElementById("vrEditSceneDesc").value.trim(),
          view: {
            hlookat: parseFloat(document.getElementById("vrEditSceneYaw").value) || 0,
            vlookat: parseFloat(document.getElementById("vrEditScenePitch").value) || 0,
            fov: parseFloat(document.getElementById("vrEditSceneFov").value) || REF_BASE_HFOV
          },
          setAsDefaultScene: document.getElementById("vrChkSetDefaultScene").checked
        };
        if (newPano && !newPano.startsWith("Đang tải")) {
          payload.panoramaUrl = newPano;
          // Xóa cache cubemap cũ của cảnh nếu thay ảnh mới
          studioState.hdCubeCache.delete(`${tourKey}::${ctx.sceneName}`);
        }
      } else {
        const ath = parseFloat(document.getElementById("vrEditHsAth").value) || 0;
        const atv = parseFloat(document.getElementById("vrEditHsAtv").value) || 0;
        if (ctx.hotspotType === "info") {
          const infoTitle = document.getElementById("vrEditHsInfoTitle").value.trim();
          if (!infoTitle) throw new Error("Tiêu đề điểm thông tin không được để trống.");
          payload = {
            target: "hotspot",
            tourKey,
            hotspotId: ctx.hotspotId,
            infoTitle,
            infoBody: document.getElementById("vrEditHsInfoBody").value.trim(),
            infoImageUrl: document.getElementById("vrEditHsInfoImg").value.trim(),
            ath,
            atv
          };
        } else {
          payload = {
            target: "hotspot",
            tourKey,
            hotspotId: ctx.hotspotId,
            targetScene: document.getElementById("vrEditHsTargetScene").value,
            targetLabel: document.getElementById("vrEditHsLabel").value.trim(),
            ath,
            atv
          };
        }
      }

      const res = await fetch("/api/vr360-custom/item", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không lưu được thay đổi.");

      if (json.catalog) applyCatalogPayload(json.catalog);
      studioState.parsedTourData = json.tourData;
      const scenes = (json.tourData && json.tourData.scenes) || [];
      refreshTopModeTabsCount(scenes.length);
      notifyParentTourUpdated();

      closeEditItemDialog();
      const targetName = ctx.target === "scene" ? ctx.sceneName : studioState.activeSceneName;
      const keepScene = scenes.find((s) => s.name === targetName) || scenes[0];
      renderSceneFilmstripDock(tourKey, scenes, keepScene.name);
      if (keepScene) {
        const curLook =
          ctx.target === "hotspot" && studioState.pannellumViewer
            ? { yaw: payload.ath, pitch: -payload.atv }
            : null;
        await loadKrpanoSceneIntoPannellum(tourKey, keepScene, curLook);
      }
    } catch (err) {
      errBox.textContent = err.message || "Có lỗi xảy ra khi lưu.";
      errBox.style.display = "block";
    } finally {
      submitBtn.disabled = false;
      submitTxt.textContent = "Lưu thay đổi";
    }
  }

  async function restoreTourDefaultsAction(optionalSceneName = "") {
    const { tourKey } = resolveEditableTourInfo();
    if (!tourKey) return;
    const msg = optionalSceneName
      ? "Khôi phục cảnh này về tên, mô tả và góc nhìn gốc ban đầu?"
      : "Khôi phục toàn bộ các cảnh gốc & điểm nối gốc đã bị ẩn hoặc chỉnh sửa trong Tour này? (Các ảnh bổ sung bạn tải thêm vẫn được giữ nguyên)";
    if (!window.confirm(msg)) return;

    try {
      const qs = new URLSearchParams({ tourKey, restoreDefaults: "1" });
      if (optionalSceneName) qs.set("sceneName", optionalSceneName);
      const res = await fetch(`/api/vr360-custom/item?${qs.toString()}`, {
        method: "DELETE",
        credentials: "include"
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không khôi phục được dữ liệu gốc.");

      if (json.catalog) applyCatalogPayload(json.catalog);
      studioState.parsedTourData = json.tourData;
      const scenes = (json.tourData && json.tourData.scenes) || [];
      refreshTopModeTabsCount(scenes.length);
      notifyParentTourUpdated();

      const keepScene = scenes.find((s) => s.name === (optionalSceneName || studioState.activeSceneName)) || scenes[0];
      renderSceneFilmstripDock(tourKey, scenes, keepScene.name);
      if (keepScene) await loadKrpanoSceneIntoPannellum(tourKey, keepScene);
    } catch (err) {
      window.alert(err.message);
    }
  }

  async function submitSpotCreatorForm() {
    const errBox = document.getElementById("vrCreatorErrorBox");
    const submitBtn = document.getElementById("vrBtnSubmitCreator");
    const submitTxt = document.getElementById("vrBtnSubmitCreatorText");
    errBox.style.display = "none";

    const pending = studioState.pendingSpot || { ath: 0, atv: 0, isFirstScene: true, fromScene: "" };
    const { tourKey, tourMeta } = resolveEditableTourInfo();
    const mode = pending.isFirstScene ? "new-scene" : studioState.creatorTab;

    try {
      submitBtn.disabled = true;
      let panoramaUrl = "";
      let payload;

      if (mode === "new-scene") {
        const label = document.getElementById("vrInputNewLabel").value.trim();
        if (!label) throw new Error("Vui lòng nhập tên địa điểm / góc nhìn 360° mới.");

        const typedUrl = document.getElementById("vrInputNewPanoUrl").value.trim();
        if (studioState.selectedUploadFile) {
          submitTxt.textContent = "Đang tải ảnh 360° lên máy chủ...";
          const upRes = await fetch(
            `/api/vr360-custom/upload?name=${encodeURIComponent(studioState.selectedUploadFile.name)}`,
            {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": studioState.selectedUploadFile.type || "application/octet-stream" },
              body: studioState.selectedUploadFile
            }
          );
          const upJson = await upRes.json();
          if (!upRes.ok || !upJson.ok) throw new Error(upJson.error || "Không tải được tệp ảnh 360° lên máy chủ.");
          panoramaUrl = upJson.url;
        } else if (typedUrl) {
          panoramaUrl = typedUrl;
        } else {
          throw new Error("Vui lòng chọn tệp ảnh Panorama 360° (.jpg/.png/.webp) hoặc dán URL ảnh 360°.");
        }

        payload = {
          tourKey,
          tourMeta,
          mode: "new-scene",
          fromScene: pending.fromScene,
          fromSceneLabel: pending.fromSceneLabel,
          ath: pending.ath,
          atv: pending.atv,
          label,
          description: document.getElementById("vrInputNewDesc").value.trim(),
          panoramaUrl,
          createReturnHotspot: !pending.isFirstScene && document.getElementById("vrChkCreateReturn").checked
        };
      } else if (mode === "info-spot") {
        const infoTitle = document.getElementById("vrInputInfoTitle").value.trim();
        if (!infoTitle) throw new Error("Vui lòng nhập tiêu đề điểm thông tin / hiện vật.");
        const infoImgRaw = document.getElementById("vrInputInfoImgUrl").value.trim();
        payload = {
          tourKey,
          tourMeta,
          mode: "info-spot",
          fromScene: pending.fromScene,
          ath: pending.ath,
          atv: pending.atv,
          infoTitle,
          infoBody: document.getElementById("vrInputInfoBody").value.trim(),
          infoImageUrl: infoImgRaw.startsWith("Đang tải") ? "" : infoImgRaw
        };
      } else {
        const targetScene = document.getElementById("vrSelectExistingScene").value;
        const customLbl = document.getElementById("vrInputExistingLabel").value.trim();
        payload = {
          tourKey,
          tourMeta,
          mode: "existing-scene",
          fromScene: pending.fromScene,
          ath: pending.ath,
          atv: pending.atv,
          targetScene,
          label: customLbl
        };
      }

      submitTxt.textContent = "Đang lưu cấu hình...";
      const saveRes = await fetch("/api/vr360-custom/scene", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok || !saveJson.ok) {
        throw new Error(saveJson.error || "Không lưu được điểm nối 360°.");
      }

      if (saveJson.catalog) applyCatalogPayload(saveJson.catalog);
      const updatedTourObj =
        catalogTours.find((t) => t.tourPath === tourKey) || {
          id: `VR-CUSTOM-${tourKey}`,
          type: "custom-tour",
          tourPath: tourKey,
          title: tourMeta.title,
          commune: tourMeta.commune,
          sceneCount: saveJson.tourData.sceneCount
        };
      studioState.currentTour = updatedTourObj;
      studioState.parsedTourData = saveJson.tourData;

      closeSpotCreatorDialog();
      setPlacingSpotMode(false);
      refreshTopModeTabsCount(saveJson.tourData.sceneCount);
      notifyParentTourUpdated();

      const jumpImmediately =
        pending.isFirstScene || (mode === "new-scene" && document.getElementById("vrChkJumpAfterSave").checked);
      const targetSceneName =
        jumpImmediately && saveJson.scene
          ? saveJson.scene.name
          : pending.fromScene || (saveJson.scene && saveJson.scene.name);
      const lookOverride =
        !jumpImmediately && pending.fromScene
          ? { yaw: pending.ath, pitch: -pending.atv }
          : null;

      if (studioState.activeMode !== "vr360") {
        await activateMode("vr360", targetSceneName);
      } else {
        renderSceneFilmstripDock(tourKey, saveJson.tourData.scenes, targetSceneName);
        const targetObj =
          saveJson.tourData.scenes.find((s) => s.name === targetSceneName) || saveJson.tourData.scenes[0];
        if (targetObj) await loadKrpanoSceneIntoPannellum(tourKey, targetObj, lookOverride);
      }
    } catch (err) {
      errBox.textContent = err.message || "Có lỗi xảy ra.";
      errBox.style.display = "block";
    } finally {
      submitBtn.disabled = false;
      submitTxt.textContent = "Lưu & gắn điểm 360°";
    }
  }

  async function deleteCustomItemFromTour({ sceneName, hotspotId, labelText, isCustom }) {
    const { tourKey } = resolveEditableTourInfo();
    if (!tourKey) return;
    let msg;
    if (sceneName) {
      msg = isCustom
        ? `Xóa vĩnh viễn ảnh 360° bổ sung "${labelText || sceneName}" cùng các điểm nối liên quan?`
        : `Ẩn cảnh "${labelText || sceneName}" khỏi Tour này?\n(Bạn luôn có thể bấm "Khôi phục gốc" để hiện lại bất kỳ lúc nào)`;
    } else {
      msg = isCustom
        ? `Xóa điểm "${labelText || ""}" khỏi ảnh 360° này?`
        : `Ẩn điểm nối "${labelText || ""}" khỏi ảnh 360° này?\n(Có thể khôi phục lại bất kỳ lúc nào)`;
    }
    if (!window.confirm(msg)) return;

    try {
      const qs = new URLSearchParams({ tourKey });
      if (sceneName) qs.set("sceneName", sceneName);
      if (hotspotId) qs.set("hotspotId", hotspotId);
      const res = await fetch(`/api/vr360-custom/item?${qs.toString()}`, {
        method: "DELETE",
        credentials: "include"
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không thể xóa/ẩn mục này.");

      if (json.catalog) applyCatalogPayload(json.catalog);
      studioState.parsedTourData = json.tourData;
      const scenes = (json.tourData && json.tourData.scenes) || [];
      refreshTopModeTabsCount(scenes.length);
      notifyParentTourUpdated();

      if (!scenes.length) {
        studioState.currentTour = null;
        setPlacingSpotMode(false);
        activateMode("kenburns");
        return;
      }
      const keepScene =
        scenes.find((s) => s.name === studioState.activeSceneName) || scenes[0];
      renderSceneFilmstripDock(tourKey, scenes, keepScene.name);
      await loadKrpanoSceneIntoPannellum(tourKey, keepScene);
    } catch (err) {
      window.alert(err.message);
    }
  }

  function refreshTopModeTabsCount(sceneCount) {
    const tabsEl = document.getElementById("vrStudioModeTabs");
    if (!tabsEl) return;
    let vrBtn = tabsEl.querySelector('[data-vr-mode="vr360"]');
    if (sceneCount > 0) {
      if (!vrBtn) {
        vrBtn = document.createElement("button");
        vrBtn.type = "button";
        vrBtn.className = "vr-mode-tab";
        vrBtn.setAttribute("data-vr-mode", "vr360");
        vrBtn.addEventListener("click", () => activateMode("vr360"));
        tabsEl.prepend(vrBtn);
      }
      vrBtn.innerHTML = `<i class="ph-fill ph-panorama"></i><span>Tour 360° (${sceneCount} cảnh)</span>`;
    } else if (vrBtn) {
      vrBtn.remove();
    }
    tabsEl.querySelectorAll(".vr-mode-tab").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-vr-mode") === studioState.activeMode);
    });
  }

  function renderSceneFilmstripDock(tourPath, scenes, activeName) {
    const stripEl = document.getElementById("vrSceneStrip");
    const dockEl = document.getElementById("vrSceneDock");
    if (!stripEl || !dockEl) return;
    dockEl.style.display = scenes.length > 0 ? "flex" : "none";
    const defaultScName = studioState.parsedTourData?.defaultScene || "";
    stripEl.innerHTML = scenes
      .map((sc, idx) => {
        const thumbSrc = resolveSceneThumbSrc(tourPath, sc.thumbUrl || sc.thumbPath);
        const unviewed = isCustomSceneUnviewed(tourPath, sc) && sc.name !== activeName;
        const isDefault = defaultScName && sc.name === defaultScName;
        return `
          <div class="vr-scene-thumb ${sc.isCustom ? "is-custom" : ""} ${unviewed ? "is-unviewed" : ""} ${sc.name === activeName ? "active" : ""}" data-scene-name="${esc(sc.name)}" role="button" tabindex="0">
            ${
              unviewed
                ? `<span class="vr-scene-custom-pill">Mới</span>`
                : sc.isModified && !sc.isCustom
                  ? `<span class="vr-scene-custom-pill is-edited">Đã sửa</span>`
                  : isDefault && idx > 0
                    ? `<span class="vr-scene-custom-pill">Mặc định</span>`
                    : ""
            }
            <div class="vr-scene-admin-actions">
              <button type="button" class="vr-scene-edit-btn" data-edit-scene="${esc(sc.name)}" title="Chỉnh sửa cảnh này"><i class="ph-fill ph-pencil-simple"></i></button>
              <button type="button" class="vr-scene-del-btn" data-del-scene="${esc(sc.name)}" data-del-label="${esc(sc.label)}" data-del-custom="${sc.isCustom ? "1" : "0"}" title="${sc.isCustom ? "Xóa cảnh bổ sung này" : "Ẩn cảnh này khỏi Tour"}"><i class="ph ph-x"></i></button>
            </div>
            ${thumbSrc ? `<img src="${esc(thumbSrc)}" alt="${esc(sc.label)}" loading="lazy" />` : `<div style="height:62px;background:#27272a"></div>`}
            <span>${idx + 1}. ${esc(sc.label)}</span>
          </div>
        `;
      })
      .join("");

    stripEl.querySelectorAll(".vr-scene-thumb").forEach((card) => {
      let hoverTimer = null;
      card.addEventListener("pointerenter", () => {
        if (hoverTimer) clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          const scName = card.getAttribute("data-scene-name");
          const found = (studioState.parsedTourData?.scenes || scenes).find((s) => s.name === scName);
          if (found) prepareSceneHdCubemap(tourPath, found).catch(() => {});
        }, 120);
      });
      card.addEventListener("pointerleave", () => {
        if (hoverTimer) {
          clearTimeout(hoverTimer);
          hoverTimer = null;
        }
      });
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-del-scene]") || e.target.closest("[data-edit-scene]")) return;
        const scName = card.getAttribute("data-scene-name");
        const found = (studioState.parsedTourData?.scenes || scenes).find((s) => s.name === scName);
        if (found) {
          if (found.name === studioState.activeSceneName) return;
          navigateToLinkedScene(tourPath, found, null);
        }
      });
    });

    stripEl.querySelectorAll("[data-edit-scene]").forEach((editBtn) => {
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openEditSceneDialog(editBtn.getAttribute("data-edit-scene"));
      });
    });

    stripEl.querySelectorAll("[data-del-scene]").forEach((delBtn) => {
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteCustomItemFromTour({
          sceneName: delBtn.getAttribute("data-del-scene"),
          labelText: delBtn.getAttribute("data-del-label"),
          isCustom: delBtn.getAttribute("data-del-custom") === "1"
        });
      });
    });
  }

  function stepAdjacentScene(delta) {
    const scenes = studioState.parsedTourData?.scenes || [];
    if (scenes.length < 2 || !studioState.currentTour) return;
    const curIdx = Math.max(0, scenes.findIndex((s) => s.name === studioState.activeSceneName));
    const nextScene = scenes[(curIdx + delta + scenes.length) % scenes.length];
    if (nextScene) navigateToLinkedScene(studioState.currentTour.tourPath, nextScene, null);
  }

  function normalizeAngle180(deg) {
    return ((((Number(deg) || 0) + 180) % 360) + 360) % 360 - 180;
  }

  function navigateToLinkedScene(tourPath, targetSceneObj, hotspotHint) {
    if (!targetSceneObj) return;

    // Nạp trước song song ngay lập tức từ mili-giây 0 (không chờ xong hiệu ứng quay mới tải!)
    prepareSceneHdCubemap(tourPath, targetSceneObj).catch(() => {});

    // Tự suy ra hướng đi tới cảnh đích nếu người dùng bấm từ dải thumbnail hoặc nút Trước/Sau
    let effectiveHint = hotspotHint;
    if (!effectiveHint && studioState.activeSceneObj) {
      const curHs = (studioState.activeSceneObj.hotspots || []).find(
        (h) => h.targetScene === targetSceneObj.name
      );
      if (curHs && Number.isFinite(Number(curHs.ath))) {
        effectiveHint = { ath: Number(curHs.ath), atv: Number(curHs.atv) || 0 };
      }
    }

    const walkStartMs = performance.now();
    if (studioState.pannellumViewer) {
      try {
        settlePendingSlotTransitionImmediately();
        if (studioState.pannellumViewer.stopAutoRotate) {
          studioState.pannellumViewer.stopAutoRotate();
        }
        const curSlotEl = document.getElementById(
          studioState.activeSlot === "B" ? "vrPannellumSlotB" : "vrPannellumSlotA"
        );
        if (curSlotEl) {
          curSlotEl.className = "vr-pnlm-slot is-leaving-forward";
        }
        studioState.pendingPortalMotion = true;

        const curHfov = studioState.pannellumViewer.getHfov ? studioState.pannellumViewer.getHfov() : 90;
        if (effectiveHint && Number.isFinite(Number(effectiveHint.ath))) {
          const targetPitch = -Math.max(-62, Math.min(62, Number(effectiveHint.atv) || 0));
          const targetYaw = normalizeAngle180(effectiveHint.ath);
          studioState.pannellumViewer.lookAt(
            targetPitch,
            targetYaw,
            Math.max(40, curHfov * 0.62),
            520
          );
        } else if (studioState.pannellumViewer.setHfov) {
          studioState.pannellumViewer.setHfov(Math.max(46, curHfov * 0.74), 460);
        }
      } catch (_) {}
    }

    loadKrpanoSceneIntoPannellum(tourPath, targetSceneObj, null, { walkStartMs });
  }

  function renderLinkedNavBar(tourPath, sceneObj) {
    const barEl = document.getElementById("vrLinkedNavBar");
    const chipsEl = document.getElementById("vrLinkedChips");
    const allScenes = studioState.parsedTourData?.scenes || [];
    if (!barEl || !chipsEl || allScenes.length <= 1) {
      if (barEl) barEl.style.display = "none";
      return;
    }

    // Ưu tiên danh sách linkedScenes từ server; nếu bộ đệm cũ chưa có thì suy ra từ hotspots / cảnh kế tiếp
    let links = Array.isArray(sceneObj.linkedScenes) && sceneObj.linkedScenes.length ? sceneObj.linkedScenes : [];
    if (!links.length) {
      const seen = new Set();
      (sceneObj.hotspots || []).forEach((h) => {
        if (!seen.has(h.targetScene)) {
          seen.add(h.targetScene);
          const tObj = allScenes.find((s) => s.name === h.targetScene);
          if (tObj) {
            links.push({
              targetScene: tObj.name,
              targetLabel: tObj.label,
              targetThumbPath: tObj.thumbPath,
              ath: h.ath,
              atv: h.atv
            });
          }
        }
      });
      if (!links.length) {
        const curIdx = Math.max(0, allScenes.findIndex((s) => s.name === sceneObj.name));
        const nextObj = allScenes[(curIdx + 1) % allScenes.length];
        links.push({
          targetScene: nextObj.name,
          targetLabel: nextObj.label,
          targetThumbPath: nextObj.thumbPath,
          ath: sceneObj.view?.hlookat || 0,
          atv: 10
        });
      }
    }

    chipsEl.innerHTML = links
      .map((lk) => {
        const thumbSrc = resolveSceneThumbSrc(tourPath, lk.targetThumbPath);
        return `
          <button type="button" class="vr-linked-chip" data-link-scene="${esc(lk.targetScene)}" data-ath="${lk.ath || 0}" data-atv="${lk.atv || 0}">
            ${thumbSrc ? `<img src="${esc(thumbSrc)}" alt="" loading="lazy" />` : `<i class="ph-fill ph-navigation-arrow"></i>`}
            <span>${esc(lk.targetLabel)}</span>
            <i class="ph ph-arrow-up-right"></i>
          </button>
        `;
      })
      .join("");

    chipsEl.querySelectorAll(".vr-linked-chip").forEach((btn) => {
      btn.addEventListener("pointerenter", () => {
        const scName = btn.getAttribute("data-link-scene");
        const targetObj = allScenes.find((s) => s.name === scName);
        if (targetObj) prepareSceneHdCubemap(tourPath, targetObj).catch(() => {});
      });
      btn.addEventListener("click", () => {
        const scName = btn.getAttribute("data-link-scene");
        const targetObj = allScenes.find((s) => s.name === scName);
        if (targetObj) {
          navigateToLinkedScene(tourPath, targetObj, {
            ath: parseFloat(btn.getAttribute("data-ath")),
            atv: parseFloat(btn.getAttribute("data-atv"))
          });
        }
      });
    });

    barEl.style.display = "flex";
  }

  function closeStudio() {
    const modal = document.getElementById("vr360InteractiveModal");
    if (modal) modal.classList.remove("open");
    setPlacingSpotMode(false);
    closeSpotCreatorDialog();
    document.getElementById("vrStudioShell")?.classList.remove("is-vr-running", "is-vr-dragging", "is-placing-spot");
    const iframe = document.getElementById("vr360ModalIframe");
    if (iframe) iframe.src = "about:blank";
    window.speechSynthesis?.cancel();
    studioState.speaking = false;
    document.getElementById("vrBtnVoice")?.classList.remove("active");
    cleanupPannellumAndBlobs();
  }

  function toggleNarration() {
    if (!("speechSynthesis" in window)) return;
    const btn = document.getElementById("vrBtnVoice");
    if (studioState.speaking) {
      window.speechSynthesis.cancel();
      studioState.speaking = false;
      btn?.classList.remove("active");
      return;
    }
    const item = studioState.currentItem;
    const tour = studioState.currentTour;
    const activeSc = (studioState.parsedTourData?.scenes || []).find((s) => s.name === studioState.activeSceneName);
    const title = (activeSc && activeSc.isCustom && activeSc.label) || (item && item.name) || (tour && tour.title) || "";
    const loc = (item && (item.tenXaPhuong || item.district)) || (tour && tour.commune) || "tỉnh Nghệ An";
    const desc =
      (activeSc && activeSc.description) ||
      (item && item.description) ||
      `Chào mừng quý khách tham quan không gian thực tế ảo 360 độ tại ${title}, thuộc ${loc}.`;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${title}, tại ${loc}. ${desc}`);
    utter.lang = "vi-VN";
    utter.onend = () => {
      studioState.speaking = false;
      btn?.classList.remove("active");
    };
    studioState.speaking = true;
    btn?.classList.add("active");
    window.speechSynthesis.speak(utter);
  }

  // Ghép các mảnh tile Krpano (f, r, b, l, u, d) lên Canvas thành 6 mặt Cubemap liền mạch 100%
  function buildTilePath(pattern, face, level, row1, col1) {
    return pattern
      .replace(/%s/g, face)
      .replace(/%l/g, String(level))
      .replace(/%0v/g, String(row1).padStart(2, "0"))
      .replace(/%0h/g, String(col1).padStart(2, "0"))
      .replace(/%v/g, String(row1))
      .replace(/%h/g, String(col1));
  }

  function loadImageCrossOrigin(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function stitchCubemapFaceBlobUrl(tourPath, cubeMeta, face, level, faceSize) {
    const tileSize = cubeMeta.tileSize || 512;
    const cols = Math.ceil(faceSize / tileSize);
    const rows = Math.ceil(faceSize / tileSize);
    const canvas = document.createElement("canvas");
    canvas.width = faceSize;
    canvas.height = faceSize;
    const ctx = canvas.getContext("2d");

    const tasks = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const rel = buildTilePath(cubeMeta.pattern, face, level, r + 1, c + 1);
        const url = `/api/vr360-asset?tour=${encodeURIComponent(tourPath)}&path=${encodeURIComponent(rel)}`;
        tasks.push(
          loadImageCrossOrigin(url).then((img) => {
            ctx.drawImage(img, c * tileSize, r * tileSize);
          })
        );
      }
    }
    await Promise.all(tasks);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          const bUrl = URL.createObjectURL(blob);
          studioState.activeBlobUrls.push(bUrl);
          resolve(bUrl);
        },
        "image/jpeg",
        0.92
      );
    });
  }

  function syncZoomHudFromHfov(hfov, skipSlider = false) {
    const clamped = Math.max(MIN_DEEP_HFOV, Math.min(MAX_WIDE_HFOV, Number(hfov) || REF_BASE_HFOV));
    const zoomX = REF_BASE_HFOV / clamped;
    const readout = document.getElementById("vrBtnZoomReset");
    if (readout) {
      readout.textContent = `${zoomX >= 10 ? zoomX.toFixed(0) : zoomX.toFixed(1)}x`;
    }
    if (!skipSlider) {
      const slider = document.getElementById("vrZoomSlider");
      if (slider) {
        const ratio = Math.log(clamped / MAX_WIDE_HFOV) / Math.log(MIN_DEEP_HFOV / MAX_WIDE_HFOV);
        slider.value = String(Math.round(Math.max(0, Math.min(100, ratio * 100))));
      }
    }
  }

  function startZoomHudWatcher() {
    if (studioState.zoomPollRaf) cancelAnimationFrame(studioState.zoomPollRaf);
    let lastHfov = -1;
    const loop = () => {
      if (studioState.pannellumViewer && typeof studioState.pannellumViewer.getHfov === "function") {
        const cur = studioState.pannellumViewer.getHfov();
        if (Math.abs(cur - lastHfov) > 0.15) {
          lastHfov = cur;
          syncZoomHudFromHfov(cur);
          maybeTriggerUltraHdUpgrade(cur);
        }
      }
      studioState.zoomPollRaf = requestAnimationFrame(loop);
    };
    studioState.zoomPollRaf = requestAnimationFrame(loop);
  }

  function rememberHdCubeFaces(cacheKey, urls) {
    if (studioState.hdCubeCache.has(cacheKey)) {
      studioState.hdCubeCache.delete(cacheKey);
    }
    studioState.hdCubeCache.set(cacheKey, urls);
    const activeKey = `${studioState.activeTourPath}::${studioState.activeSceneName}`;
    while (studioState.hdCubeCache.size > MAX_HD_SCENE_CACHE && studioState.hdCubeCache.size > 1) {
      const oldestKey = studioState.hdCubeCache.keys().next().value;
      if (oldestKey === activeKey) {
        const activeUrls = studioState.hdCubeCache.get(oldestKey);
        studioState.hdCubeCache.delete(oldestKey);
        studioState.hdCubeCache.set(oldestKey, activeUrls);
        continue;
      }
      const evicted = studioState.hdCubeCache.get(oldestKey) || [];
      studioState.hdCubeCache.delete(oldestKey);
      evicted.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch (_) {}
      });
    }
  }

  function prepareSceneHdCubemap(tourPath, sceneObj) {
    if (!tourPath || !sceneObj) return Promise.resolve(null);
    const isEquirect = sceneObj.sceneType === "equirect" || Boolean(sceneObj.panoramaUrl);
    if (isEquirect) {
      return loadImageCrossOrigin(sceneObj.panoramaUrl)
        .then(() => null)
        .catch(() => null);
    }
    if (!sceneObj.cube) return Promise.resolve(null);

    const uhdKey = `${tourPath}::${sceneObj.name}::uhd`;
    if (studioState.uhdCubeCache[uhdKey]) {
      return Promise.resolve({ urls: studioState.uhdCubeCache[uhdKey], isUhd: true });
    }

    const hdKey = `${tourPath}::${sceneObj.name}`;
    if (studioState.hdCubeCache.has(hdKey)) {
      const cached = studioState.hdCubeCache.get(hdKey);
      // Cập nhật thứ tự LRU
      rememberHdCubeFaces(hdKey, cached);
      return Promise.resolve({ urls: cached, isUhd: false });
    }

    if (studioState.hdCubePromises.has(hdKey)) {
      return studioState.hdCubePromises.get(hdKey);
    }

    const faces = ["f", "r", "b", "l", "u", "d"];
    const level = sceneObj.cube.hdLevel || 1;
    const faceSize = sceneObj.cube.hdFaceSize || sceneObj.cube.previewFaceSize || 640;

    const p = Promise.all(
      faces.map((f) => stitchCubemapFaceBlobUrl(tourPath, sceneObj.cube, f, level, faceSize))
    )
      .then((urls) => {
        rememberHdCubeFaces(hdKey, urls);
        return { urls, isUhd: false };
      })
      .finally(() => {
        studioState.hdCubePromises.delete(hdKey);
      });

    studioState.hdCubePromises.set(hdKey, p);
    return p;
  }

  function scheduleLinkedScenesPrefetch(tourPath, sceneObj, expectedToken) {
    if (studioState.idlePrefetchTimer) {
      clearTimeout(studioState.idlePrefetchTimer);
      studioState.idlePrefetchTimer = null;
    }
    studioState.idlePrefetchTimer = setTimeout(async () => {
      if (expectedToken !== studioState.loadToken || studioState.activeTourPath !== tourPath) return;
      const allScenes = studioState.parsedTourData?.scenes || [];
      const candidates = (sceneObj.linkedScenes || []).slice(0, 3);
      for (const lk of candidates) {
        if (expectedToken !== studioState.loadToken) return;
        const tgt = allScenes.find((s) => s.name === lk.targetScene);
        if (tgt) {
          try {
            await prepareSceneHdCubemap(tourPath, tgt);
          } catch (_) {}
        }
      }
    }, 680);
  }

  function waitForPannellumFirstFrame(viewer, timeoutMs = 650) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        requestAnimationFrame(() => resolve());
      };
      const timer = setTimeout(finish, timeoutMs);
      try {
        if (viewer && typeof viewer.on === "function") {
          viewer.on("load", () => {
            clearTimeout(timer);
            finish();
          });
        } else {
          clearTimeout(timer);
          finish();
        }
      } catch (_) {
        clearTimeout(timer);
        finish();
      }
    });
  }

  function buildSceneHotspotsForPannellum(tourPath, sceneObj) {
    const allScenes = studioState.parsedTourData?.scenes || [];
    return (sceneObj.hotspots || []).map((hs) => {
      const isInfo = (hs.hotspotType || "scene") === "info";
      const isAerial = !isInfo && (hs.atv || 0) < -8;
      const targetObj = isInfo ? null : allScenes.find((s) => s.name === hs.targetScene);
      const thumbPath = isInfo
        ? hs.infoImageUrl || ""
        : hs.targetThumbPath || (targetObj && (targetObj.thumbUrl || targetObj.thumbPath)) || "";
      const thumbUrl = resolveSceneThumbSrc(tourPath, thumbPath);
      const showNewTag = isCustomHotspotUnviewed(tourPath, hs, targetObj);
      const iconClass = isInfo ? "ph-info" : isAerial ? "ph-airplane-tilt" : "ph-navigation-arrow";
      return {
        pitch: -Math.max(-68, Math.min(68, hs.atv || 0)),
        yaw: hs.ath || 0,
        type: "custom",
        createTooltipFunc: (div) => {
          div.classList.add("vr-portal-hotspot");
          if (hs.isCustom) div.classList.add("is-custom");
          div.innerHTML = `
            <div class="vr-portal-inner ${isInfo ? "is-info-spot" : isAerial ? "is-aerial" : ""} ${hs.isCustom ? "is-custom" : ""} ${showNewTag ? "is-unviewed" : ""}">
              ${thumbUrl ? `<div class="vr-portal-preview"><img src="${esc(thumbUrl)}" alt="" loading="lazy" /></div>` : ""}
              <span class="vr-portal-icon"><i class="ph-fill ${iconClass}"></i></span>
              <span class="vr-portal-text">${esc(hs.targetLabel || hs.infoTitle)}</span>
              ${showNewTag ? `<span class="vr-portal-custom-tag">Mới</span>` : ""}
              ${
                hs.id
                  ? `<span class="vr-portal-admin-actions">
                       <button type="button" class="vr-portal-edit-btn" title="Sửa điểm này"><i class="ph-fill ph-pencil-simple"></i></button>
                       <button type="button" class="vr-portal-del-btn" title="${hs.isCustom ? "Xóa điểm này" : "Ẩn điểm nối này"}"><i class="ph ph-x"></i></button>
                     </span>`
                  : ""
              }
            </div>
          `;
          div.addEventListener("pointerenter", () => {
            if (targetObj) prepareSceneHdCubemap(tourPath, targetObj).catch(() => {});
          });
          const editBtn = div.querySelector(".vr-portal-edit-btn");
          if (editBtn) {
            editBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              openEditHotspotDialog(hs);
            });
          }
          const delBtn = div.querySelector(".vr-portal-del-btn");
          if (delBtn) {
            delBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              deleteCustomItemFromTour({
                hotspotId: hs.id,
                labelText: hs.targetLabel || hs.infoTitle,
                isCustom: Boolean(hs.isCustom)
              });
            });
          }
        },
        clickHandlerFunc: (ev) => {
          if (
            ev &&
            ev.target &&
            ev.target.closest &&
            (ev.target.closest(".vr-portal-del-btn") || ev.target.closest(".vr-portal-edit-btn"))
          ) {
            return;
          }
          if (isInfo) {
            markCustomViewed(tourPath, null, hs.id);
            openInfoSpotModal(hs);
            return;
          }
          const innerEl = ev && ev.target && ev.target.closest && ev.target.closest(".vr-portal-inner");
          if (innerEl) innerEl.classList.add("is-launching");
          markCustomViewed(tourPath, targetObj ? targetObj.name : null, hs.id);
          if (targetObj) navigateToLinkedScene(tourPath, targetObj, hs);
        }
      };
    });
  }

  async function maybeTriggerUltraHdUpgrade(currentHfov) {
    if (studioState.activeSceneIsUhd || studioState.upgradingUhd) return;
    if (currentHfov > 46) return;
    const sc = studioState.activeSceneObj;
    const tourPath = studioState.activeTourPath;
    if (!sc || !sc.cube || !tourPath) return;

    const hdLevel = sc.cube.hdLevel || 1;
    const uhdLevel = sc.cube.uhdLevel || hdLevel;
    const uhdFaceSize = sc.cube.uhdFaceSize || 0;
    if (uhdLevel <= hdLevel || uhdFaceSize > getMaxWebGlCubeSize()) return;

    studioState.upgradingUhd = true;
    const targetSceneName = sc.name;
    const expectedToken = studioState.loadToken;

    try {
      const cacheKey = `${tourPath}::${sc.name}::uhd`;
      let uhdUrls = studioState.uhdCubeCache[cacheKey];
      if (!uhdUrls) {
        const faces = ["f", "r", "b", "l", "u", "d"];
        uhdUrls = await Promise.all(
          faces.map((f) => stitchCubemapFaceBlobUrl(tourPath, sc.cube, f, uhdLevel, uhdFaceSize))
        );
        studioState.uhdCubeCache[cacheKey] = uhdUrls;
      }

      if (
        expectedToken !== studioState.loadToken ||
        studioState.activeSceneName !== targetSceneName ||
        !studioState.pannellumViewer
      ) {
        return;
      }

      settlePendingSlotTransitionImmediately();
      const { slotA, slotB } = ensurePannellumDualSlots();
      const prevKey = studioState.activeSlot === "B" ? "B" : "A";
      const nextKey = prevKey === "A" ? "B" : "A";
      const prevEl = prevKey === "A" ? slotA : slotB;
      const nextEl = nextKey === "A" ? slotA : slotB;
      const prevViewer = studioState.pannellumViewer;

      const keepPitch = prevViewer.getPitch();
      const keepYaw = prevViewer.getYaw();
      const keepHfov = prevViewer.getHfov();

      nextEl.innerHTML = "";
      nextEl.className = "vr-pnlm-slot is-entering-prepare is-flat-swap";

      const uhdViewer = window.pannellum.viewer(nextEl.id, {
        type: "cubemap",
        cubeMap: uhdUrls,
        autoLoad: true,
        mouseZoom: false,
        autoRotate: studioState.autoRotate && !studioState.placingSpotMode ? -1.8 : 0,
        compass: true,
        showControls: true,
        yaw: keepYaw,
        pitch: keepPitch,
        hfov: keepHfov,
        minHfov: MIN_DEEP_HFOV,
        maxHfov: MAX_WIDE_HFOV,
        hotSpots: buildSceneHotspotsForPannellum(tourPath, sc)
      });
      if (uhdViewer.setHfovBounds) {
        uhdViewer.setHfovBounds([MIN_DEEP_HFOV, MAX_WIDE_HFOV]);
      }

      await waitForPannellumFirstFrame(uhdViewer, 550);
      if (expectedToken !== studioState.loadToken || studioState.activeSceneName !== targetSceneName) {
        destroyViewerSafe(uhdViewer);
        nextEl.className = "vr-pnlm-slot";
        nextEl.innerHTML = "";
        return;
      }

      // Đồng bộ lại chính xác góc nhìn ngay khoảnh khắc hoán đổi lớp Ultra-HD
      try {
        uhdViewer.lookAt(prevViewer.getPitch(), prevViewer.getYaw(), prevViewer.getHfov(), false);
      } catch (_) {}

      studioState.slotViewers[nextKey] = uhdViewer;
      studioState.pannellumViewer = uhdViewer;
      studioState.activeSlot = nextKey;
      studioState.activeSceneIsUhd = true;

      if (prevEl) prevEl.className = "vr-pnlm-slot is-leaving-flat";
      void nextEl.offsetWidth;
      nextEl.className = "vr-pnlm-slot is-entering-active is-flat-swap";

      studioState.swapCleanupTimer = setTimeout(() => {
        studioState.swapCleanupTimer = null;
        destroyViewerSafe(prevViewer);
        if (studioState.slotViewers[prevKey] === prevViewer) {
          studioState.slotViewers[prevKey] = null;
        }
        if (prevEl) {
          prevEl.className = "vr-pnlm-slot";
          prevEl.innerHTML = "";
        }
        if (studioState.activeSlot === nextKey) {
          nextEl.className = "vr-pnlm-slot is-active";
        }
      }, 300);
    } catch (_) {
      // Giữ nguyên mức phân giải hiện tại nếu mạng gián đoạn
    } finally {
      studioState.upgradingUhd = false;
    }
  }

  async function loadKrpanoSceneIntoPannellum(tourPath, sceneObj, lookOverride = null, transitionOpts = null) {
    const token = ++studioState.loadToken;
    const hadPreviousViewer = Boolean(studioState.pannellumViewer);
    if (!studioState.pendingPortalMotion) {
      settlePendingSlotTransitionImmediately();
    }
    studioState.pendingPortalMotion = false;

    studioState.activeSceneName = sceneObj.name;
    studioState.activeSceneObj = sceneObj;
    studioState.activeTourPath = tourPath;
    studioState.activeSceneIsUhd = false;
    studioState.upgradingUhd = false;

    if (sceneObj.isCustom) {
      markCustomViewed(tourPath, sceneObj.name, null);
    }

    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          {
            source: "nghean-vr360",
            event: "sceneChanged",
            tourKey: tourPath,
            sceneName: sceneObj.name,
            label: sceneObj.label
          },
          "*"
        );
      } catch (_) {}
    }

    // Chỉ hiện thông báo tải nếu đường truyền chậm quá 380ms (khi chuyển cảnh nhanh/đã cache sẽ mượt 100% không nháy chữ)
    const loadingEl = document.getElementById("vrLoadingPill");
    const loadingTxt = document.getElementById("vrLoadingText");
    if (studioState.loadingPillTimer) {
      clearTimeout(studioState.loadingPillTimer);
      studioState.loadingPillTimer = null;
    }
    if (!hadPreviousViewer) {
      if (loadingEl) loadingEl.classList.add("show");
      if (loadingTxt) loadingTxt.textContent = `Đang dựng cảnh 360°: ${sceneObj.label}...`;
    } else {
      studioState.loadingPillTimer = setTimeout(() => {
        if (token === studioState.loadToken && loadingEl) {
          if (loadingTxt) loadingTxt.textContent = `Đang di chuyển tới: ${sceneObj.label}...`;
          loadingEl.classList.add("show");
        }
      }, 380);
    }

    document.querySelectorAll(".vr-scene-thumb").forEach((btn) => {
      const active = btn.getAttribute("data-scene-name") === sceneObj.name;
      btn.classList.toggle("active", active);
      if (active) btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });

    renderLinkedNavBar(tourPath, sceneObj);

    try {
      const isEquirectScene = sceneObj.sceneType === "equirect" || Boolean(sceneObj.panoramaUrl);
      const prepared = await prepareSceneHdCubemap(tourPath, sceneObj);
      if (token !== studioState.loadToken) return;

      const cubeUrls = prepared && prepared.urls ? prepared.urls : null;
      if (prepared && prepared.isUhd) {
        studioState.activeSceneIsUhd = true;
      }

      const { slotA, slotB } = ensurePannellumDualSlots();
      const prevKey = studioState.activeSlot === "B" ? "B" : "A";
      const nextKey = hadPreviousViewer ? (prevKey === "A" ? "B" : "A") : "A";
      const prevEl = prevKey === "A" ? slotA : slotB;
      const nextEl = nextKey === "A" ? slotA : slotB;
      const prevViewer = studioState.pannellumViewer;

      if (studioState.slotViewers[nextKey] && studioState.slotViewers[nextKey] !== prevViewer) {
        destroyViewerSafe(studioState.slotViewers[nextKey]);
        studioState.slotViewers[nextKey] = null;
      }

      nextEl.innerHTML = "";
      nextEl.className = "vr-pnlm-slot is-entering-prepare";

      const hotSpots = buildSceneHotspotsForPannellum(tourPath, sceneObj);
      const startHfov = (sceneObj.view && sceneObj.view.fov) || REF_BASE_HFOV;
      const entryHfov = hadPreviousViewer
        ? Math.min(MAX_WIDE_HFOV, startHfov + 12)
        : startHfov;

      const startYaw =
        lookOverride && Number.isFinite(lookOverride.yaw)
          ? lookOverride.yaw
          : (sceneObj.view && sceneObj.view.hlookat) || 0;
      const startPitch =
        lookOverride && Number.isFinite(lookOverride.pitch)
          ? lookOverride.pitch
          : -Math.max(-42, Math.min(42, (sceneObj.view && sceneObj.view.vlookat) || 0));

      const viewerCfg = {
        autoLoad: true,
        mouseZoom: false,
        autoRotate: 0, // Bật lại mượt mà sau khi hiệu ứng đáp xuống hoàn tất
        compass: true,
        showControls: true,
        yaw: startYaw,
        pitch: startPitch,
        hfov: entryHfov,
        minHfov: MIN_DEEP_HFOV,
        maxHfov: MAX_WIDE_HFOV,
        hotSpots
      };

      if (isEquirectScene) {
        viewerCfg.type = "equirectangular";
        viewerCfg.panorama = sceneObj.panoramaUrl;
      } else {
        viewerCfg.type = "cubemap";
        viewerCfg.cubeMap = cubeUrls;
      }

      const nextViewer = window.pannellum.viewer(nextEl.id, viewerCfg);
      if (nextViewer.setHfovBounds) {
        nextViewer.setHfovBounds([MIN_DEEP_HFOV, MAX_WIDE_HFOV]);
      }

      // Chờ khung hình WebGL đầu tiên sẵn sàng VÀ đảm bảo bước tiến vào cổng nối đủ nhịp mượt (~230ms)
      const minWalkElapsed =
        hadPreviousViewer && transitionOpts && transitionOpts.walkStartMs
          ? Math.max(0, 230 - (performance.now() - transitionOpts.walkStartMs))
          : 0;

      await Promise.all([
        waitForPannellumFirstFrame(nextViewer, 650),
        minWalkElapsed > 0 ? new Promise((r) => setTimeout(r, minWalkElapsed)) : Promise.resolve()
      ]);

      if (token !== studioState.loadToken) {
        destroyViewerSafe(nextViewer);
        nextEl.className = "vr-pnlm-slot";
        nextEl.innerHTML = "";
        return;
      }

      if (studioState.loadingPillTimer) {
        clearTimeout(studioState.loadingPillTimer);
        studioState.loadingPillTimer = null;
      }
      if (loadingEl) loadingEl.classList.remove("show");

      studioState.slotViewers[nextKey] = nextViewer;
      studioState.pannellumViewer = nextViewer;
      studioState.activeSlot = nextKey;

      if (hadPreviousViewer && prevEl && prevEl !== nextEl && !prevEl.classList.contains("is-leaving-forward")) {
        prevEl.className = "vr-pnlm-slot is-leaving-forward";
      }

      // Kích hoạt hòa trộn mượt 2 lớp WebGL + hiệu ứng lướt đáp nhẹ vào điểm đứng mới
      void nextEl.offsetWidth;
      nextEl.className = "vr-pnlm-slot is-entering-active";
      if (hadPreviousViewer && entryHfov !== startHfov && nextViewer.setHfov) {
        try {
          nextViewer.setHfov(startHfov, 620);
        } catch (_) {}
      }

      const zHud = document.getElementById("vrZoomHud");
      if (zHud) zHud.style.display = "flex";
      syncZoomHudFromHfov(startHfov);
      startZoomHudWatcher();

      if (studioState.swapCleanupTimer) clearTimeout(studioState.swapCleanupTimer);
      studioState.swapCleanupTimer = setTimeout(() => {
        studioState.swapCleanupTimer = null;
        if (prevViewer && prevViewer !== nextViewer) {
          destroyViewerSafe(prevViewer);
        }
        if (prevKey !== nextKey) {
          if (studioState.slotViewers[prevKey] === prevViewer) {
            studioState.slotViewers[prevKey] = null;
          }
          if (prevEl) {
            prevEl.className = "vr-pnlm-slot";
            prevEl.innerHTML = "";
          }
        }
        if (token === studioState.loadToken) {
          nextEl.className = "vr-pnlm-slot is-active";
          if (studioState.autoRotate && !studioState.placingSpotMode && nextViewer.startAutoRotate) {
            try {
              nextViewer.startAutoRotate(-1.8);
            } catch (_) {}
          }
        }
      }, 640);

      scheduleLinkedScenesPrefetch(tourPath, sceneObj, token);

      if (!studioState.placingSpotMode) {
        scheduleRunningDim(studioState.autoRotate ? 1400 : 2600);
      }
    } catch (_) {
      if (!String(tourPath).startsWith("custom/")) {
        const extUrl = `https://vr3d.com.vn/${tourPath}/`;
        showIframeStage(extUrl, false);
      }
    } finally {
      if (studioState.loadingPillTimer && token === studioState.loadToken) {
        clearTimeout(studioState.loadingPillTimer);
        studioState.loadingPillTimer = null;
      }
      if (token === studioState.loadToken && loadingEl) {
        loadingEl.classList.remove("show");
      }
    }
  }

  function renderEquirectPannellum(imgUrl, subtitleText) {
    cleanupPannellumAndBlobs();
    document.getElementById("vrPannellumContainer").style.display = "block";
    document.getElementById("vrLinkedNavBar").style.display = "none";
    document.getElementById("vrSceneDock").style.display = "none";
    document.getElementById("vrIframeStage").style.display = "none";
    document.getElementById("vrSlideshowStage").style.display = "none";
    document.getElementById("vrLoadingPill").classList.remove("show");
    document.getElementById("vrStudioBadge").innerHTML = `<i class="ph-fill ph-panorama"></i><span>Ảnh Cầu 360°</span>`;
    if (subtitleText) document.getElementById("vrStudioSubtitle").textContent = subtitleText;

    const { slotA } = ensurePannellumDualSlots();
    if (slotA) slotA.className = "vr-pnlm-slot is-active";

    studioState.activeSceneObj = null;
    studioState.activeSceneIsUhd = false;
    studioState.activeSlot = "A";
    const viewer = window.pannellum.viewer("vrPannellumSlotA", {
      type: "equirectangular",
      panorama: imgUrl,
      autoLoad: true,
      mouseZoom: false,
      autoRotate: studioState.autoRotate ? -1.8 : 0,
      compass: true,
      showControls: true,
      hfov: REF_BASE_HFOV,
      minHfov: MIN_DEEP_HFOV,
      maxHfov: MAX_WIDE_HFOV
    });
    if (viewer.setHfovBounds) {
      viewer.setHfovBounds([MIN_DEEP_HFOV, MAX_WIDE_HFOV]);
    }
    studioState.slotViewers.A = viewer;
    studioState.pannellumViewer = viewer;

    const zHud = document.getElementById("vrZoomHud");
    if (zHud) zHud.style.display = "flex";
    syncZoomHudFromHfov(REF_BASE_HFOV);
    startZoomHudWatcher();
    scheduleRunningDim(1200);
  }

  function showIframeStage(url, isStreetView = false) {
    cleanupPannellumAndBlobs();
    setDimmedRunningState(false);
    document.getElementById("vrPannellumContainer").style.display = "none";
    document.getElementById("vrLinkedNavBar").style.display = "none";
    document.getElementById("vrSceneDock").style.display = "none";
    document.getElementById("vrSlideshowStage").style.display = "none";
    document.getElementById("vrLoadingPill").classList.remove("show");
    const stage = document.getElementById("vrIframeStage");
    stage.style.display = "block";
    document.getElementById("vr360ModalIframe").src = url;
    document.getElementById("vrStreetViewHud").style.display = isStreetView ? "flex" : "none";
  }

  async function activateMode(mode, initialSceneName) {
    studioState.activeMode = mode;
    if (mode !== "vr360") setPlacingSpotMode(false);
    document.querySelectorAll(".vr-mode-tab").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-vr-mode") === mode);
    });

    const item = studioState.currentItem;
    const tour = studioState.currentTour;
    const autoBtn = document.getElementById("vrBtnAutoRotate");
    if (autoBtn) autoBtn.style.display = mode === "vr360" ? "inline-flex" : "none";

    if (mode === "vr360" && tour) {
      document.getElementById("vrStudioBadge").innerHTML = `<i class="ph-fill ph-panorama"></i><span>Engine 360° Nội bộ</span>`;

      cleanupPannellumAndBlobs();
      document.getElementById("vrPannellumContainer").style.display = "block";
      document.getElementById("vrIframeStage").style.display = "none";
      document.getElementById("vrSlideshowStage").style.display = "none";

      const loadingEl = document.getElementById("vrLoadingPill");
      loadingEl.classList.add("show");
      document.getElementById("vrLoadingText").textContent = "Đang kết nối dữ liệu cảnh 360° thực tế...";

      try {
        const res = await fetch(`/api/vr360-tour?tour=${encodeURIComponent(tour.tourPath)}`);
        const json = await res.json();
        if (!res.ok || !json.ok || !json.data || !json.data.scenes.length) {
          throw new Error(json.error || "Không có danh sách cảnh");
        }
        studioState.parsedTourData = json.data;
        const scenes = json.data.scenes;
        refreshTopModeTabsCount(scenes.length);
        const restoreBtn = document.getElementById("vrBtnRestoreTour");
        if (restoreBtn) {
          restoreBtn.style.display = json.data.hasAdminCustomizations ? "inline-flex" : "none";
        }

        if (window.parent && window.parent !== window) {
          try {
            window.parent.postMessage(
              {
                source: "nghean-vr360",
                event: "tourLoaded",
                tourId: tour.id || tour.tourPath,
                tourKey: tour.tourPath,
                title: (item && item.name) || tour.title || json.data.title,
                defaultScene: json.data.defaultScene || (scenes[0] && scenes[0].name) || "",
                hasAdminCustomizations: Boolean(json.data.hasAdminCustomizations),
                lat: (item && item.lat) ?? tour.lat ?? null,
                lng: (item && item.lng) ?? tour.lng ?? null,
                scenes: scenes.map((s, idx) => ({
                  index: idx + 1,
                  id: s.name,
                  name: s.name,
                  label: s.label,
                  isCustom: Boolean(s.isCustom),
                  isModified: Boolean(s.isModified),
                  thumbnailUrl: resolveSceneThumbSrc(tour.tourPath, s.thumbUrl || s.thumbPath)
                }))
              },
              "*"
            );
          } catch (_) {}
        }

        const lowerInit = initialSceneName ? String(initialSceneName).toLowerCase() : "";
        const lowerDefault = json.data.defaultScene ? String(json.data.defaultScene).toLowerCase() : "";
        const startScene =
          (lowerInit &&
            scenes.find(
              (s) =>
                String(s.name || "").toLowerCase() === lowerInit ||
                String(s.id || "").toLowerCase() === lowerInit
            )) ||
          (lowerDefault &&
            scenes.find(
              (s) =>
                String(s.name || "").toLowerCase() === lowerDefault ||
                String(s.id || "").toLowerCase() === lowerDefault
            )) ||
          scenes[0];
        renderSceneFilmstripDock(tour.tourPath, scenes, startScene.name);
        await loadKrpanoSceneIntoPannellum(tour.tourPath, startScene);
      } catch (_) {
        if (tour.equirectUrl) {
          renderEquirectPannellum(tour.equirectUrl, `${tour.commune || "Nghệ An"} • Ảnh 360° nội bộ`);
        } else if (tour.tourPath && !tour.tourPath.startsWith("custom/")) {
          showIframeStage(`https://vr3d.com.vn/${tour.tourPath}/`, false);
        }
      }
      return;
    }

    if (mode === "streetview" && item && item.coordValid) {
      document.getElementById("vrStudioBadge").innerHTML = `<i class="ph-fill ph-street-view"></i><span>Street View GPS</span>`;
      const lat = item.lat.toFixed(6);
      const lng = item.lng.toFixed(6);
      const earthUrl = `https://earth.google.com/web/@${lat},${lng},45a,450d,35y,0h,60t,0r`;

      const svUrl = `https://maps.google.com/maps?layer=c&cbll=${lat},${lng}&cbp=12,${studioState.svHeading},0,0,0&output=svembed`;
      showIframeStage(svUrl, true);

      const hud = document.getElementById("vrStreetViewHud");
      hud.innerHTML = `
        <span><i class="ph-fill ph-map-pin" style="color:#34d399"></i> Tọa độ thực: <strong>${lat}°N, ${lng}°E</strong></span>
        <button type="button" class="vr-tool-btn" data-sv-h="0">Hướng Bắc</button>
        <button type="button" class="vr-tool-btn" data-sv-h="90">Hướng Đông</button>
        <button type="button" class="vr-tool-btn" data-sv-h="180">Hướng Nam</button>
        <button type="button" class="vr-tool-btn" data-sv-h="270">Hướng Tây</button>
        <a href="${earthUrl}" target="_blank" rel="noopener" class="vr-tool-btn active">
          <i class="ph-fill ph-globe-hemisphere-east"></i> Xem 3D Google Earth
        </a>
      `;
      hud.querySelectorAll("[data-sv-h]").forEach((b) => {
        b.addEventListener("click", () => {
          studioState.svHeading = Number(b.getAttribute("data-sv-h")) || 0;
          document.getElementById("vr360ModalIframe").src =
            `https://maps.google.com/maps?layer=c&cbll=${lat},${lng}&cbp=12,${studioState.svHeading},0,0,0&output=svembed`;
        });
      });
      return;
    }

    // Mode 3: Trình chiếu Không gian Chiều sâu Ken Burns từ bộ ảnh thật CSDL VHTTDL (hoạt động cho 100% 403 điểm)
    cleanupPannellumAndBlobs();
    document.getElementById("vrStudioBadge").innerHTML = `<i class="ph-fill ph-film-strip"></i><span>Trình chiếu Tư liệu Thật</span>`;
    document.getElementById("vrPannellumContainer").style.display = "none";
    document.getElementById("vrLinkedNavBar").style.display = "none";
    document.getElementById("vrSceneDock").style.display = "none";
    document.getElementById("vrIframeStage").style.display = "none";
    document.getElementById("vrLoadingPill").classList.remove("show");

    const stage = document.getElementById("vrSlideshowStage");
    stage.style.display = "block";

    const rawPhotos = [];
    if (item) {
      if (Array.isArray(item.files) && item.files.length) {
        item.files.forEach((f) => {
          if (f && f.url) rawPhotos.push({ url: csdlImg(f.url), name: f.name || item.name });
        });
      }
      if (!rawPhotos.length && item.thumbnailUrl) {
        rawPhotos.push({ url: csdlImg(item.thumbnailUrl), name: item.name });
      }
    }
    studioState.slideIndex = 0;

    const renderSlide = (idx) => {
      if (!rawPhotos.length) {
        stage.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:#a1a1aa">Địa điểm chưa có ảnh tư liệu trên CSDL VHTTDL.</div>`;
        return;
      }
      studioState.slideIndex = (idx + rawPhotos.length) % rawPhotos.length;
      const cur = rawPhotos[studioState.slideIndex];
      stage.innerHTML = `
        <div class="vr-kenburns-viewport">
          <div class="vr-kenburns-bg" style="background-image:url('${esc(cur.url)}')"></div>
          <img class="vr-kenburns-img" src="${esc(cur.url)}" alt="${esc(cur.name)}" />
        </div>
        <div class="vr-story-overlay" data-hud-zone="1">
          <h4>${esc(item ? item.categoryLabel : "Tư liệu chính thức")} • Ảnh ${studioState.slideIndex + 1}/${rawPhotos.length}</h4>
          <p>${esc((item && item.description) || "Tư liệu hình ảnh thực tế trích xuất từ Hệ thống Cơ sở dữ liệu Văn hóa, Thể thao và Du lịch tỉnh Nghệ An.")}</p>
          <div class="vr-diy-hint">
            Địa điểm chưa đủ ảnh 360°? Bạn có thể khởi tạo hoặc bổ sung ngay không gian Panorama 360° thực tế cho địa điểm này:
            <div>
              <button type="button" class="vr-diy-add-btn" id="vrBtnStartFirst360">
                <i class="ph-fill ph-map-pin-plus"></i>
                <span>Thêm ảnh Panorama 360° bổ sung</span>
              </button>
            </div>
          </div>
        </div>
        ${
          rawPhotos.length > 1
            ? `<div class="vr-scene-dock" data-hud-zone="1" style="display:flex">
                 <div class="vr-scene-strip">
                   ${rawPhotos
                     .map(
                       (p, pIdx) => `
                     <button type="button" class="vr-scene-thumb ${pIdx === studioState.slideIndex ? "active" : ""}" data-slide-idx="${pIdx}">
                       <img src="${esc(p.url)}" alt="" loading="lazy" />
                       <span>Ảnh ${pIdx + 1}</span>
                     </button>
                   `
                     )
                     .join("")}
                 </div>
               </div>`
            : ""
        }
      `;
      stage.querySelector("#vrBtnStartFirst360")?.addEventListener("click", () => {
        if (studioState.currentTour) {
          activateMode("vr360").then(() => setPlacingSpotMode(true));
        } else {
          openSpotCreatorDialog({ ath: 0, atv: 0, isFirstScene: true });
        }
      });
      stage.querySelectorAll("[data-slide-idx]").forEach((b) => {
        b.addEventListener("click", () => {
          if (studioState.slideTimer) clearInterval(studioState.slideTimer);
          renderSlide(Number(b.getAttribute("data-slide-idx")) || 0);
        });
      });
    };

    renderSlide(0);
    scheduleRunningDim(2200);
    if (rawPhotos.length > 1) {
      studioState.slideTimer = setInterval(() => {
        renderSlide(studioState.slideIndex + 1);
      }, 8500);
    }
  }

  function openApiShareModal() {
    const origin = window.location.origin;
    const item = studioState.currentItem;
    const tour = studioState.currentTour;
    const sceneName = studioState.activeSceneName || "";

    let apiUrl = `${origin}/api/v1/vr360/tours`;
    let embedUrl = `${origin}/vr360-nhung.html`;

    if (tour && tour.id && !String(tour.id).startsWith("LOCAL-")) {
      apiUrl = `${origin}/api/v1/vr360/tours/${encodeURIComponent(tour.id)}`;
      embedUrl = `${origin}/vr360-nhung.html?id=${encodeURIComponent(tour.id)}${sceneName ? `&scene=${encodeURIComponent(sceneName)}` : ""}`;
    } else if (tour && tour.tourPath) {
      apiUrl = `${origin}/api/v1/vr360/tours/detail?tour=${encodeURIComponent(tour.tourPath)}`;
      embedUrl = `${origin}/vr360-nhung.html?tour=${encodeURIComponent(tour.tourPath)}${sceneName ? `&scene=${encodeURIComponent(sceneName)}` : ""}`;
    } else if (item && item.uid) {
      apiUrl = `${origin}/api/v1/vr360/places/${encodeURIComponent(item.uid)}`;
      embedUrl = `${origin}/vr360-nhung.html?uid=${encodeURIComponent(item.uid)}`;
    }

    document.getElementById("vrShareJsonApiInput").value = apiUrl;
    document.getElementById("vrShareEmbedUrlInput").value = embedUrl;
    document.getElementById("vrShareSnippetArea").value =
      `<iframe src="${embedUrl}" width="100%" height="560" style="border:0;border-radius:16px" allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer; autoplay"></iframe>`;
    document.getElementById("vrApiShareBackdrop").classList.add("open");
  }

  function openForItem(item, preferredMode, preferredSceneName) {
    if (!item) return;
    const modal = ensureStudioModal();
    const tour = getTourForItem(item);
    studioState.currentItem = item;
    studioState.currentTour = tour;
    studioState.svHeading = 0;

    document.getElementById("vr360ModalTitle").textContent = item.name;
    document.getElementById("vrStudioSubtitle").textContent = `${item.tenXaPhuong || item.district || "Nghệ An"} • ${item.categoryLabel || "CSDL VHTTDL"}`;

    const tabs = [];
    if (tour) {
      tabs.push({ id: "vr360", icon: "ph-panorama", label: `Tour 360° (${tour.sceneCount || 1} cảnh)` });
    }
    if (item.coordValid) {
      tabs.push({ id: "streetview", icon: "ph-street-view", label: "Thực địa Street View 360°" });
    }
    tabs.push({
      id: "kenburns",
      icon: "ph-film-strip",
      label: `Trình chiếu Tư liệu (${(item.files && item.files.length) || 1} ảnh)`
    });

    const tabsEl = document.getElementById("vrStudioModeTabs");
    tabsEl.innerHTML = tabs
      .map(
        (t) => `
        <button type="button" class="vr-mode-tab" data-vr-mode="${t.id}">
          <i class="ph-fill ${t.icon}"></i>
          <span>${esc(t.label)}</span>
        </button>
      `
      )
      .join("");

    tabsEl.querySelectorAll(".vr-mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => activateMode(btn.getAttribute("data-vr-mode")));
    });

    const initialMode =
      preferredMode && tabs.some((t) => t.id === preferredMode)
        ? preferredMode
        : tour
          ? "vr360"
          : "kenburns";

    modal.classList.add("open");
    activateMode(initialMode, preferredSceneName);
  }

  function openStandaloneTour(tourObj, preferredSceneName) {
    if (!tourObj) return;
    const modal = ensureStudioModal();
    studioState.currentItem = {
      uid: (tourObj.csdlUids && tourObj.csdlUids[0]) || tourObj.id,
      name: tourObj.title,
      tenXaPhuong: tourObj.commune,
      district: tourObj.commune,
      categoryLabel: "Không gian VR360 Thực tế",
      lat: tourObj.lat,
      lng: tourObj.lng,
      coordValid: Number.isFinite(tourObj.lat) && Number.isFinite(tourObj.lng),
      files: []
    };
    studioState.currentTour = tourObj;

    document.getElementById("vr360ModalTitle").textContent = tourObj.title;
    document.getElementById("vrStudioSubtitle").textContent = `${tourObj.commune} • ${tourObj.sceneCount} cảnh Panorama 360° thực tế`;

    const tabsEl = document.getElementById("vrStudioModeTabs");
    tabsEl.innerHTML = `
      <button type="button" class="vr-mode-tab active" data-vr-mode="vr360">
        <i class="ph-fill ph-panorama"></i>
        <span>Tour 360° (${tourObj.sceneCount} cảnh)</span>
      </button>
      <button type="button" class="vr-mode-tab" data-vr-mode="streetview">
        <i class="ph-fill ph-street-view"></i>
        <span>Thực địa Street View</span>
      </button>
    `;
    tabsEl.querySelectorAll(".vr-mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => activateMode(btn.getAttribute("data-vr-mode")));
    });

    modal.classList.add("open");
    activateMode("vr360", preferredSceneName);
  }

  function setAutoRotatePreference(enabled) {
    studioState.autoRotate = Boolean(enabled);
    const btn = document.getElementById("vrBtnAutoRotate");
    if (btn) btn.classList.toggle("active", studioState.autoRotate);
  }

  function openDirectUrl(url, title) {
    if (!url) return;
    const modal = ensureStudioModal();
    studioState.currentItem = { name: title || "Không gian 3D / 360° VR", district: "Nghệ An" };
    studioState.currentTour = null;
    document.getElementById("vr360ModalTitle").textContent = title || "Không gian Di sản Số 3D / 360° VR";
    document.getElementById("vrStudioSubtitle").textContent = "Trình xem trực tiếp 3D / Matterport / Panorama";
    document.getElementById("vrStudioBadge").innerHTML = `<i class="ph-fill ph-cube"></i><span>3D / VR360</span>`;
    document.getElementById("vrStudioModeTabs").innerHTML = "";
    document.getElementById("vrBtnAutoRotate").style.display = "none";
    modal.classList.add("open");
    showIframeStage(url, false);
  }

  function openGalleryModal(onSelectTourOnMap) {
    let dirModal = document.getElementById("vr360DirectoryModal");
    if (!dirModal) {
      dirModal = document.createElement("div");
      dirModal.id = "vr360DirectoryModal";
      dirModal.className = "vr-studio-backdrop";
      dirModal.innerHTML = `
        <div class="vr-studio-shell" style="max-width:1160px;height:85vh">
          <div class="vr-studio-topbar">
            <div class="vr-studio-brand">
              <span class="vr-studio-badge"><i class="ph-fill ph-panorama"></i><span>${catalogTours.length} TOUR THẬT</span></span>
              <div class="vr-studio-titles">
                <h3>Thư viện Không gian Thực tế ảo VR360 Tỉnh Nghệ An</h3>
                <p>Toàn bộ các điểm di tích, danh thắng đã số hóa Panorama 360° đa cảnh thực tế — chạy trực tiếp trên Engine WebGL nội bộ</p>
              </div>
            </div>
            <button type="button" class="vr-tool-btn close" id="btnCloseVrDirectory">
              <i class="ph ph-x"></i><span>Đóng</span>
            </button>
          </div>
          <div class="vr-directory-grid" id="vrDirectoryGrid"></div>
        </div>
      `;
      document.body.appendChild(dirModal);
      document.getElementById("btnCloseVrDirectory").onclick = () => dirModal.classList.remove("open");
      dirModal.addEventListener("click", (e) => {
        if (e.target === dirModal) dirModal.classList.remove("open");
      });
    }

    const grid = document.getElementById("vrDirectoryGrid");
    grid.innerHTML = catalogTours
      .map(
        (t, idx) => `
        <div class="vr-dir-card" data-tour-id="${esc(t.id)}">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span style="font-family:'JetBrains Mono',monospace;font-size:10px;color:#6ee7b7;background:rgba(5,150,105,0.2);padding:2px 7px;border-radius:999px">#${idx + 1} • ${t.sceneCount} cảnh 360°</span>
              ${t.csdlUids && t.csdlUids.length ? `<span style="font-size:10px;color:#fde68a">Đã khớp CSDL</span>` : ""}
            </div>
            <h4>${esc(t.title)}</h4>
          </div>
          <div class="vr-dir-meta">
            <span><i class="ph-fill ph-map-pin" style="color:#34d399"></i> ${esc(t.commune)}</span>
            <span style="color:#6ee7b7;font-weight:600">Bước vào 360° →</span>
          </div>
        </div>
      `
      )
      .join("");

    grid.querySelectorAll(".vr-dir-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-tour-id");
        const tour = catalogTours.find((x) => x.id === id);
        if (!tour) return;
        dirModal.classList.remove("open");
        if (typeof onSelectTourOnMap === "function") {
          onSelectTourOnMap(tour);
        }
        openStandaloneTour(tour);
      });
    });

    dirModal.classList.add("open");
  }

  function openResolvedSourceWebData(resolved, options = {}) {
    if (!resolved || !resolved.target) return;
    const modal = ensureStudioModal();
    if (options.lang || resolved.lang) applyStudioLanguage(options.lang || resolved.lang);

    const t = resolved.target;
    const safeTitle =
      t.title ||
      (t.i18n && t.i18n.title && t.i18n.title.vi) ||
      t.maThucThe ||
      `${t.targetType || "destination"}-${t.targetId || ""}`;
    const safeCommune =
      t.commune || (t.i18n && t.i18n.commune && t.i18n.commune.vi) || "Nghệ An";
    const safeCategory =
      t.categoryLabel || (t.i18n && t.i18n.categoryLabel && t.i18n.categoryLabel.vi) || "";
    const safeDesc =
      t.description || (t.i18n && t.i18n.description && t.i18n.description.vi) || "";

    const photos = (resolved.archivalMedia && resolved.archivalMedia.photos) || [];
    const item = {
      uid: t.csdlUid || t.maThucThe || `${t.targetType}-${t.targetId}`,
      name: safeTitle,
      tenXaPhuong: safeCommune,
      district: safeCommune,
      categoryLabel: safeCategory,
      description: safeDesc,
      lat: t.lat,
      lng: t.lng,
      coordValid: Boolean(t.coordValid),
      files: photos.map((p) => ({ name: p.name || safeTitle, url: p.url }))
    };
    studioState.currentItem = item;

    if (resolved.resolvedMode === "single-360" && Array.isArray(resolved.singlePanoramas360) && resolved.singlePanoramas360.length > 0) {
      const firstPano = resolved.singlePanoramas360[0];
      const panoLabel = firstPano.title || firstPano.tieu_de || safeTitle;
      studioState.currentTour = null;
      document.getElementById("vr360ModalTitle").textContent = safeTitle;
      document.getElementById("vrStudioSubtitle").textContent = `${safeCommune} • ${safeCategory || "Panorama 360°"}`;
      document.getElementById("vrStudioModeTabs").innerHTML = "";
      modal.classList.add("open");
      renderEquirectPannellum(firstPano.duong_dan_file, `${safeCommune} • ${panoLabel}`);
      if (window.parent && window.parent !== window) {
        try {
          window.parent.postMessage(
            {
              source: "nghean-vr360",
              event: "tourLoaded",
              tourId: `MEDIA-${firstPano.id}`,
              title: t.title,
              lat: t.lat,
              lng: t.lng,
              scenes: [{ index: 1, name: String(firstPano.id), label: panoLabel }]
            },
            "*"
          );
        } catch (_) {}
      }
      return;
    }

    if (resolved.vr360Tour) {
      const tr = resolved.vr360Tour;
      const trSafeTitle =
        tr.title || (tr.i18n && tr.i18n.title && tr.i18n.title.vi) || safeTitle;
      const trSafeCommune =
        tr.commune || (tr.i18n && tr.i18n.commune && tr.i18n.commune.vi) || safeCommune;
      const tourObj =
        catalogTours.find((x) => x.id === tr.id || x.tourPath === tr.tourKey) || {
          id: tr.id,
          type: tr.type,
          tourPath: tr.tourKey,
          title: trSafeTitle,
          commune: trSafeCommune,
          lat: tr.lat,
          lng: tr.lng,
          sceneCount: tr.sceneCount,
          csdlUids: tr.csdlUids || []
        };
      studioState.currentTour = tourObj;
      const startScene =
        options.scene || resolved.requestedScene || resolved.defaultScene || tr.defaultScene || "";
      openForItem(item, options.mode || "vr360", startScene);
      return;
    }

    openForItem(item, options.mode || (t.coordValid ? "streetview" : "kenburns"), options.scene);
  }

  window.NGHE_AN_VR360_STUDIO = {
    syncCatalogFromServer,
    getTourForItem,
    getAllTours: () => catalogTours,
    setAutoRotatePreference,
    applyStudioLanguage,
    openResolvedSourceWebData,
    openForItem,
    openStandaloneTour,
    openDirectUrl,
    openGalleryModal
  };
})();
