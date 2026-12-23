/**
 * BẢN ĐỒ SỐ DU LỊCH NGHỆ AN (SMART TOURISM MAP)
 * Bao gồm 4 chức năng chính:
 *  1. Khám phá & Quản lý lớp bản đồ (Khoanh vùng khu di tích & hiển thị các địa danh bên trong)
 *  2. Chỉ đường & Lộ trình Tour du lịch
 *  3. Tìm kiếm tiện ích quanh đây (Khách sạn, Nhà hàng, ATM, Trạm xăng, Y tế)
 *  4. Bản đồ nhiệt & Thống kê không gian du lịch
 */

(function () {
  let DATA = window.NGHE_AN_GIS_DATA;
  let CSDL_DATA = window.CSDL_VHTTDL_DATA || { metadata: {}, xaPhuongList: [], records: [] };
  let exploreItems = [];
  let map;
  let baseTileLayers = {};
  let currentBaseMap = "google-hybrid";

  const CSDL_CAT_STYLE = {
    1: { key: "DIEM_DU_LICH", label: "Điểm du lịch", shortLabel: "Du lịch", color: "#059669", icon: "fa-location-dot" },
    2: { key: "DI_SAN", label: "Di sản văn hóa", shortLabel: "Di sản", color: "#b45309", icon: "fa-landmark" },
    3: { key: "LE_HOI", label: "Lễ hội truyền thống", shortLabel: "Lễ hội", color: "#9333ea", icon: "fa-masks-theater" },
    4: { key: "SU_KIEN", label: "Sự kiện văn hóa", shortLabel: "Sự kiện", color: "#1d4ed8", icon: "fa-calendar-days" }
  };

  function createCsdlClusterIcon(phanLoai, count) {
    const size = count >= 100 ? 44 : count >= 20 ? 38 : 34;
    return L.divIcon({
      className: "csdl-cluster-wrap",
      html: `<div class="csdl-cluster-bubble cat-${phanLoai}" style="width:${size}px;height:${size}px">
               <span class="csdl-cluster-count">${count}</span>
             </div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
  }

  function createClusterLayer(phanLoai) {
    if (typeof L.markerClusterGroup === "function") {
      return L.markerClusterGroup({
        animate: true,
        animateAddingMarkers: true,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        maxClusterRadius: 95,
        disableClusteringAtZoom: 16,
        chunkedLoading: true,
        iconCreateFunction: (cluster) => createCsdlClusterIcon(phanLoai, cluster.getChildCount())
      });
    }
    return L.layerGroup();
  }

  // Các lớp bản đồ (CSDL VHTTDL Clusters + Các lớp dữ liệu thực tế)
  const mapLayerGroups = {
    DIEM_DU_LICH: createClusterLayer(1),
    DI_SAN: createClusterLayer(2),
    LE_HOI: createClusterLayer(3),
    SU_KIEN: createClusterLayer(4),
    ROUTING_PATH: L.layerGroup(),
    COMPLEX_ZONING: L.layerGroup(),
    SOVEREIGNTY: L.layerGroup()
  };

  let subLandmarkMarkersByCode = {};

  // Trạng thái ứng dụng
  const state = {
    searchQuery: "",
    selectedDistrict: "ALL",
    selectedCategory: "ALL",
    onlyFeatured: false,
    onlyVr360: false,
    listLimit: 20,
    selectedPoiId: null,
    selectedExploreUid: null,
    activeZonedPoiId: null,
    manualZonedPoiId: null,
    infoCardPinned: false,
    infoCardHideTimer: null,
    customRouteStart: null,
    pickingRouteStartMode: false,
    layerVisibility: {
      DIEM_DU_LICH: true,
      DI_SAN: true,
      LE_HOI: true,
      SU_KIEN: true
    },
    masterMapOverlay: null
  };

  // Màu sắc & biểu tượng cho từng nhóm điểm đến
  const CATEGORY_STYLE = {
    DI_TICH: { color: "#d97706", icon: "fa-landmark", label: "Di sản / Di tích" },
    LE_HOI: { color: "#c026d3", icon: "fa-masks-theater", label: "Lễ hội truyền thống" },
    LANG_NGHE: { color: "#059669", icon: "fa-hammer", label: "Làng nghề truyền thống" },
    NGHE_THUAT: { color: "#059669", icon: "fa-music", label: "Nghệ thuật dân gian" },
    SINH_THAI: { color: "#059669", icon: "fa-tree", label: "Điểm du lịch" },
    CONG_DONG: { color: "#059669", icon: "fa-house-chimney-window", label: "Điểm du lịch" }
  };

  document.addEventListener("DOMContentLoaded", () => {
    initUserRoleUI();
    loadCustomLocalDataIfAny();
    buildUnifiedExploreCatalog();
    initMap();
    initControlsAndFilters();
    renderAllLayers();
    renderSidebarPoiList();
    initRoutingModule();
    renderSpatialAnalytics();
    syncDataFromPostgresBackend();
    window.__onVr360CatalogUpdated = () => {
      const tours = window.NGHE_AN_VR360_STUDIO ? window.NGHE_AN_VR360_STUDIO.getAllTours() : [];
      const galBtnSpan = document.querySelector("#btnOpenVr360Gallery span");
      if (galBtnSpan && tours.length) {
        galBtnSpan.textContent = `${tours.length} Tour VR360`;
      }
      renderAllLayers();
      renderSidebarPoiList();
    };
    if (window.NGHE_AN_VR360_STUDIO) {
      window.NGHE_AN_VR360_STUDIO.syncCatalogFromServer().then(() => {
        window.__onVr360CatalogUpdated();
      });
    }
  });

  function buildUnifiedExploreCatalog() {
    const dests = (DATA && DATA.destinations) || [];
    const destById = new Map(dests.map((d) => [d.id, d]));
    const items = [];

    const csdlRecords = (CSDL_DATA && Array.isArray(CSDL_DATA.records) && CSDL_DATA.records) || [];
    csdlRecords.forEach((rec) => {
      const candidatePoi = rec.linkedDestinationId ? destById.get(rec.linkedDestinationId) || null : null;
      // Chỉ giữ liên kết quần thể khi ranh giới/dữ liệu đã xác minh thực tế (không giữ dữ liệu ước lượng)
      const linkedPoi =
        candidatePoi && (candidatePoi.id === "NA-T1-001" || (candidatePoi.boundarySource && candidatePoi.boundarySource !== "ESTIMATED"))
          ? candidatePoi
          : null;
      const catMeta = CSDL_CAT_STYLE[rec.phanLoai] || CSDL_CAT_STYLE[1];
      items.push({
        uid: rec.uid,
        source: "csdl",
        phanLoai: rec.phanLoai,
        csdlCat: rec.categoryKey || catMeta.key,
        categoryLabel: rec.categoryLabel || catMeta.label,
        name: rec.title,
        district: rec.tenXaPhuong || rec.district || "Tỉnh Nghệ An",
        tenXaPhuong: rec.tenXaPhuong || null,
        address: rec.address || rec.tenXaPhuong || "Tỉnh Nghệ An",
        description: rec.description || "",
        lat: rec.lat,
        lng: rec.lng,
        coordValid: Boolean(rec.coordValid && Number.isFinite(rec.lat) && Number.isFinite(rec.lng)),
        coordSource: rec.coordSource || null,
        coordNote: rec.coordNote || null,
        coordIssue: rec.coordIssue || null,
        isNoiBat: Boolean(rec.isNoiBat),
        tuNgay: rec.tuNgay || null,
        denNgay: rec.denNgay || null,
        tenLoai: rec.tenLoai || null,
        tenTrangThai: rec.tenTrangThai || null,
        donViQuanLy: rec.donViQuanLy || null,
        thumbnailUrl: rec.thumbnailUrl || null,
        files: Array.isArray(rec.files) ? rec.files : [],
        linkedDestinationId: linkedPoi ? linkedPoi.id : null,
        linkedPoi
      });
    });

    items.sort((a, b) => {
      if (Number(b.isNoiBat) !== Number(a.isNoiBat)) return Number(b.isNoiBat) - Number(a.isNoiBat);
      if (Boolean(b.linkedPoi) !== Boolean(a.linkedPoi)) return Number(Boolean(b.linkedPoi)) - Number(Boolean(a.linkedPoi));
      if (Number(b.coordValid) !== Number(a.coordValid)) return Number(b.coordValid) - Number(a.coordValid);
      return a.name.localeCompare(b.name, "vi");
    });

    exploreItems = items;
    populateDistrictFilterOptions();
    return exploreItems;
  }

  function populateDistrictFilterOptions() {
    const distSel = document.getElementById("filterDistrictSelect");
    if (!distSel) return;
    const prev = state.selectedDistrict;
    const values = Array.from(
      new Set(exploreItems.map((it) => it.tenXaPhuong || it.district).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "vi"));
    distSel.innerHTML =
      `<option value="ALL">Tất cả Xã / Phường (${values.length})</option>` +
      values.map((d) => `<option value="${d}">${d}</option>`).join("");
    distSel.value = values.includes(prev) ? prev : "ALL";
  }

  function initUserRoleUI() {
    try {
      const raw = localStorage.getItem("NGHE_AN_MAP_USER");
      const user = raw ? JSON.parse(raw) : { username: "dukhach", fullName: "Khách du lịch", role: "TOURIST" };
      const lbl = document.getElementById("currentUserLabel");
      const adminBtn = document.getElementById("btnGoToAdminPage");
      if (lbl) {
        lbl.textContent = user.role === "ADMIN" ? "Quản trị" : "Du khách";
      }
      if (adminBtn) {
        adminBtn.style.display = user.role === "ADMIN" ? "inline-flex" : "none";
      }
    } catch (_) {}
  }

  function loadCustomLocalDataIfAny() {
    try {
      const saved = localStorage.getItem("NGHE_AN_MAP_CUSTOM_DATA");
      if (saved) {
        const parsed = JSON.parse(saved);
        const kl = (parsed.destinations || []).find((d) => d.id === "NA-T1-001");
        const kl03 = (kl?.subLandmarks || []).find((s) => s.code === "KL_03");
        if (
          !kl ||
          Math.abs(Number(kl.lat) - 18.674738) > 0.0005 ||
          !kl03 ||
          String(kl03.lat) !== "18.67612235321699" ||
          (kl.subLandmarks || []).length < 19
        ) {
          localStorage.removeItem("NGHE_AN_MAP_CUSTOM_DATA");
          return;
        }
        if (parsed && Array.isArray(parsed.destinations) && parsed.destinations.length > 0) {
          DATA.destinations = parsed.destinations;
        }
      }
    } catch (_) {}
  }

  // Tự động đồng bộ dữ liệu từ Server PostgreSQL (nếu đang chạy qua node server.js)
  async function syncDataFromPostgresBackend() {
    try {
      const res = await fetch("/api/gis-data");
      if (!res.ok) throw new Error("Chưa kết nối DB");
      const json = await res.json();
      if (json.ok && json.data && Array.isArray(json.data.destinations)) {
        const staticDestById = {};
        (window.NGHE_AN_GIS_DATA?.destinations || []).forEach((d) => (staticDestById[d.id] = d));
        json.data.destinations.forEach((d) => {
          const st = staticDestById[d.id];
          if (st) {
            if (!d.digitalResources && st.digitalResources) d.digitalResources = st.digitalResources;
            if (!d.siteFootprints && st.siteFootprints) d.siteFootprints = st.siteFootprints;
            if (!d.tourRoutes && st.tourRoutes) d.tourRoutes = st.tourRoutes;
            if (!d.bbox && st.bbox) d.bbox = st.bbox;
            if (!d.mapCenter && st.mapCenter) d.mapCenter = st.mapCenter;
            if (d.id === "NA-T1-001") {
              if ((d.subLandmarks || []).length < (st.subLandmarks || []).length) {
                d.subLandmarks = st.subLandmarks;
              }
              if ((d.subZones || []).length < (st.subZones || []).length) {
                d.subZones = st.subZones;
              }
              if (st.tourRoutes && st.tourRoutes.length > 0) {
                d.tourRoutes = st.tourRoutes;
              }
              const kl03 = (d.subLandmarks || []).find((s) => s.code === "KL_03");
              if (kl03) {
                kl03.lat = 18.67612235321699;
                kl03.lng = 105.55401472640733;
              }
            }
          }
        });
        DATA = json.data;
        window.NGHE_AN_GIS_DATA = DATA;
        try {
          const csdlRes = await fetch("/api/csdl-vhttdl");
          if (csdlRes.ok) {
            const csdlJson = await csdlRes.json();
            if (csdlJson.ok && csdlJson.data && Array.isArray(csdlJson.data.records)) {
              CSDL_DATA = csdlJson.data;
              window.CSDL_VHTTDL_DATA = CSDL_DATA;
            }
          }
        } catch (_) {}
        buildUnifiedExploreCatalog();
        renderAllLayers();
        renderSidebarPoiList();
        initRoutingModule();
        renderSpatialAnalytics();
        if (state.activeZonedPoiId) {
          const zonedPoi = (DATA.destinations || []).find((p) => p.id === state.activeZonedPoiId);
          if (zonedPoi) renderComplexZoning(zonedPoi, false);
        }
        return true;
      }
    } catch (_) {}
    return false;
  }

  function fitProvinceOverview(animate = false) {
    if (!map) return;
    const sidebarEl = document.querySelector(".gis-sidebar");
    const drawerEl = document.getElementById("poiDetailDrawer");
    const isDesktop = window.innerWidth > 768;
    const sidebarOpen = Boolean(isDesktop && sidebarEl && !sidebarEl.classList.contains("collapsed"));
    const drawerOpen = Boolean(isDesktop && drawerEl && drawerEl.classList.contains("open"));

    const leftPad = sidebarOpen ? Math.round(sidebarEl.getBoundingClientRect().width + 32) : 28;
    const rightPad = drawerOpen ? Math.round(drawerEl.getBoundingClientRect().width + 32) : 28;

    map.fitBounds(
      [
        [18.33, 103.85],
        [19.99, 105.98]
      ],
      {
        paddingTopLeft: [leftPad, 62],
        paddingBottomRight: [rightPad, 56],
        maxZoom: 10,
        animate
      }
    );
  }

  // =========================================================================
  // 1. KHỞI TẠO BẢN ĐỒ SỐ (LEAFLET + CLUSTER PHONG CÁCH CSDL VHTTDL NGHỆ AN)
  // =========================================================================
  function initMap() {
    const mapCfg = (CSDL_DATA && CSDL_DATA.metadata && CSDL_DATA.metadata.mapConfig) || {};
    const center = mapCfg.center || [18.88, 105.05];
    const defaultZoom = mapCfg.defaultZoom || 9;
    const minZoom = Math.min(mapCfg.minZoom || 8, 8);
    const maxZoom = mapCfg.maxZoom || 19;
    const maxBounds = [
      [17.65, 102.25],
      [20.65, 107.15]
    ];

    map = L.map("gisMap", {
      center,
      zoom: defaultZoom,
      minZoom,
      maxZoom,
      maxBounds,
      maxBoundsViscosity: 0.85,
      zoomControl: false,
      zoomAnimation: true,
      markerZoomAnimation: true
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ imperial: false, position: "bottomright" }).addTo(map);

    requestAnimationFrame(() => {
      map.invalidateSize();
      fitProvinceOverview(false);
    });
    window.addEventListener("resize", () => {
      if (map) map.invalidateSize();
    });

    baseTileLayers["google-hybrid"] = L.tileLayer(
      "https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}",
      {
        subdomains: ["mt0", "mt1", "mt2", "mt3"],
        maxZoom: 20,
        attribution: "&copy; Google Satellite Hybrid | CSDL VHTTDL Nghệ An"
      }
    );

    baseTileLayers["google-streets"] = L.tileLayer(
      "https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
      {
        subdomains: ["mt0", "mt1", "mt2", "mt3"],
        maxZoom: 20,
        attribution: "&copy; Google Streets | Bản đồ số Nghệ An"
      }
    );

    baseTileLayers["google-terrain"] = L.tileLayer(
      "https://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}",
      {
        subdomains: ["mt0", "mt1", "mt2", "mt3"],
        maxZoom: 20,
        attribution: "&copy; Google Terrain | Địa hình Nghệ An"
      }
    );

    baseTileLayers.osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap | Bản đồ số Du lịch Nghệ An"
    });

    baseTileLayers["google-hybrid"].addTo(map);

    // Mặc định hiển thị 4 lớp phân cụm CSDL VHTTDL (gọn gàng, chi tiết nội khu chỉ hiện khi zoom >= 15)
    mapLayerGroups.DIEM_DU_LICH.addTo(map);
    mapLayerGroups.DI_SAN.addTo(map);
    mapLayerGroups.LE_HOI.addTo(map);
    mapLayerGroups.SU_KIEN.addTo(map);
    mapLayerGroups.ROUTING_PATH.addTo(map);
    mapLayerGroups.COMPLEX_ZONING.addTo(map);
    mapLayerGroups.SOVEREIGNTY.addTo(map);

    // Đánh dấu chủ quyền Biển Đông theo CSDL VHTTDL
    [
      { name: "Quần đảo Hoàng Sa", sub: "TP. Đà Nẵng (Việt Nam)", lat: 16.5, lng: 112.0 },
      { name: "Quần đảo Trường Sa", sub: "Tỉnh Khánh Hòa (Việt Nam)", lat: 10.5, lng: 114.5 }
    ].forEach((island) => {
      L.marker([island.lat, island.lng], {
        interactive: false,
        icon: L.divIcon({
          className: "",
          html: `<div class="sovereignty-marker"><strong><i class="fa-solid fa-star" style="font-size:9px"></i> ${island.name}</strong><span>${island.sub}</span></div>`,
          iconSize: [150, 38],
          iconAnchor: [75, 19]
        })
      }).addTo(mapLayerGroups.SOVEREIGNTY);
    });

    map.on("mousemove", (e) => {
      const lat = e.latlng.lat.toFixed(5);
      const lng = e.latlng.lng.toFixed(5);
      const el = document.getElementById("coordReadoutText");
      if (el) {
        el.textContent = `${lat}°N, ${lng}°E`;
      }
    });

    map.on("zoomend moveend", applyZoomLevelOfDetail);

    const cardEl = document.getElementById("csdlInfoCard");
    if (cardEl) {
      cardEl.addEventListener("mouseenter", () => {
        if (state.infoCardHideTimer) {
          clearTimeout(state.infoCardHideTimer);
          state.infoCardHideTimer = null;
        }
      });
      cardEl.addEventListener("mouseleave", () => {
        if (!state.infoCardPinned) {
          scheduleHideCsdlInfoCard(220);
        }
      });
    }

    map.on("click", (e) => {
      if (state.pickingRouteStartMode) {
        state.pickingRouteStartMode = false;
        const pickBtn = document.getElementById("btnPickRouteStart");
        if (pickBtn) pickBtn.classList.remove("active");
        state.customRouteStart = {
          id: "CUSTOM_MAP",
          name: `Điểm đã chọn (${e.latlng.lat.toFixed(4)}°N, ${e.latlng.lng.toFixed(4)}°E)`,
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
          district: "Bản đồ"
        };
        const startSel = document.getElementById("routeStartSelect");
        if (startSel) {
          hydrateSelectOption(startSel, "CUSTOM_MAP", `[Bản đồ] ${state.customRouteStart.name}`);
          startSel.value = "CUSTOM_MAP";
        }
        return;
      }
      hideCsdlInfoCard(true);
    });
  }

  function applyZoomLevelOfDetail() {
    if (!map) return;
    const z = map.getZoom();
    const badgeEl = document.getElementById("zoomLodBadge");
    const textEl = document.getElementById("zoomLodText");
    if (badgeEl && textEl) {
      badgeEl.classList.remove("tier-mid", "tier-detail");
      if (z >= 15) {
        badgeEl.classList.add("tier-detail");
        badgeEl.textContent = `Z${z}`;
        textEl.textContent = "Cận cảnh • Ranh giới thực tế";
      } else if (z >= 13) {
        badgeEl.classList.add("tier-mid");
        badgeEl.textContent = `Z${z}`;
        textEl.textContent = "Tách cụm chi tiết";
      } else {
        badgeEl.textContent = `Z${z}`;
        textEl.textContent = "Phân cụm tổng quan";
      }
    }

    // Tự động hiển thị sơ đồ chi tiết thực tế (Kim Liên OSM/StarGlobal) khi phóng to >= 15 và tự thu gọn khi < 14
    if (!state.manualZonedPoiId) {
      const mapEl = document.getElementById("gisMap");
      if (mapEl) mapEl.classList.toggle("lod-layer-visible", z >= 13);

      if (z >= 15) {
        const viewCenter = map.getCenter();
        const candidate = (DATA.destinations || []).find((poi) => {
          const isVerified = poi.id === "NA-T1-001" || (poi.boundarySource && poi.boundarySource !== "ESTIMATED");
          if (!isVerified) return false;
          if (!((poi.subLandmarks || []).length > 0 || (poi.siteFootprints || []).length > 0)) return false;
          if (poi.bbox && poi.bbox.length === 4) {
            const [minLng, minLat, maxLng, maxLat] = poi.bbox;
            if (
              viewCenter.lat >= minLat - 0.01 &&
              viewCenter.lat <= maxLat + 0.01 &&
              viewCenter.lng >= minLng - 0.01 &&
              viewCenter.lng <= maxLng + 0.01
            ) {
              return true;
            }
          }
          return haversineKm(viewCenter.lat, viewCenter.lng, poi.lat, poi.lng) <= 2.2;
        });
        if (candidate && state.activeZonedPoiId !== candidate.id) {
          renderComplexZoning(candidate, false);
        }
      } else if (z < 14 && state.activeZonedPoiId) {
        clearComplexZoning();
      }
    }
  }

  function createCsdlPinIcon(item) {
    const cat = CSDL_CAT_STYLE[item.phanLoai] || CSDL_CAT_STYLE[1];
    const featuredClass = item.isNoiBat ? "is-featured" : "";
    const vrTour = window.NGHE_AN_VR360_STUDIO ? window.NGHE_AN_VR360_STUDIO.getTourForItem(item) : null;
    const vrClass = vrTour ? "has-vr360" : "";
    const starHtml = item.isNoiBat ? `<span class="csdl-pin-star"><i class="fa-solid fa-star" style="font-size:7px"></i></span>` : "";
    return L.divIcon({
      className: "csdl-pin-wrap",
      html: `<div class="csdl-pin cat-${item.phanLoai} ${featuredClass} ${vrClass}">
               <span class="csdl-pin-inner"><i class="fa-solid ${cat.icon}"></i></span>
               ${starHtml}
             </div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -30]
    });
  }

  function createPinIcon(color, faIcon) {
    return L.divIcon({
      className: "custom-gis-marker",
      html: `<div class="gis-pin" style="background:${color}"><i class="fa-solid ${faIcon}"></i></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -32]
    });
  }

  function createServiceIcon(color, faIcon) {
    return L.divIcon({
      className: "custom-service-marker",
      html: `<div class="gis-pin-service" style="background:${color}"><i class="fa-solid ${faIcon}"></i></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14]
    });
  }

  // =========================================================================
  // 2. KHÁM PHÁ ĐIỂM ĐẾN, PHÂN CỤM CSDL VHTTDL & KHOANH VÙNG PHÂN KHU
  // =========================================================================
  function getFilteredExploreItems() {
    const q = state.searchQuery.trim().toLowerCase();
    return exploreItems.filter((item) => {
      const poi = item.linkedPoi;
      const matchSubLandmarks = poi
        ? (poi.subLandmarks || []).some(
            (sl) =>
              sl.name.toLowerCase().includes(q) ||
              (sl.zoneName && sl.zoneName.toLowerCase().includes(q))
          ) ||
          (poi.subZones || []).some((sz) => sz.name.toLowerCase().includes(q))
        : false;

      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.district && item.district.toLowerCase().includes(q)) ||
        (item.address && item.address.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (poi && poi.name && poi.name.toLowerCase().includes(q)) ||
        (poi && Array.isArray(poi.tags) && poi.tags.some((t) => toLowerSafe(t).includes(q))) ||
        matchSubLandmarks;

      const districtMatchVal = item.tenXaPhuong || item.district;
      const matchDistrict = state.selectedDistrict === "ALL" || districtMatchVal === state.selectedDistrict;
      const matchCategory =
        state.selectedCategory === "ALL" || item.csdlCat === state.selectedCategory;
      const matchFeatured = !state.onlyFeatured || item.isNoiBat;
      const hasVr = Boolean(
        (window.NGHE_AN_VR360_STUDIO && window.NGHE_AN_VR360_STUDIO.getTourForItem(item)) || item.linkedPoi
      );
      const matchVr360 = !state.onlyVr360 || hasVr;

      return matchQuery && matchDistrict && matchCategory && matchFeatured && matchVr360;
    });
  }

  function toLowerSafe(v) {
    return String(v || "").toLowerCase();
  }

  function getFilteredDestinations() {
    return getFilteredExploreItems()
      .map((it) => it.linkedPoi)
      .filter(Boolean);
  }

  // Khoanh vùng chỉ áp dụng cho ranh giới đã xác minh thực tế (OSM / Đường thật / Kim Liên 27 điểm)
  function renderComplexZoning(poi, fitBounds = true) {
    if (!poi) return;
    const isRealBoundary =
      (poi.boundarySource && poi.boundarySource !== "ESTIMATED") || poi.id === "NA-T1-001";
    if (!isRealBoundary) {
      clearComplexZoning();
      return;
    }

    mapLayerGroups.COMPLEX_ZONING.clearLayers();
    subLandmarkMarkersByCode = {};
    state.activeZonedPoiId = poi.id;

    // 1. Vẽ ranh giới khoanh vùng thực tế (nhãn chỉ hiện khi di chuột)
    let outerBounds = null;
    if (poi.boundaryPolygon && poi.boundaryPolygon.length >= 3) {
      const outerPoly = L.polygon(poi.boundaryPolygon, {
        color: "#e11d48",
        weight: 3,
        fillColor: "#ffe4e6",
        fillOpacity: 0.14
      }).addTo(mapLayerGroups.COMPLEX_ZONING);

      const sourceNote =
        poi.boundarySource === "ROADS" || poi.id === "NA-T1-001"
          ? `Ranh giới theo đường thực tế: ${(poi.boundaryRoads || ["Quốc lộ 46", "Đường liên xã Hoàng Trù – Làng Sen"]).join(", ")}`
          : "Ranh giới theo dữ liệu OpenStreetMap";
      outerPoly.bindTooltip(
        `<strong>Ranh giới: ${poi.name}</strong><br/><em>${sourceNote}</em>`,
        { sticky: true, permanent: false }
      );
      outerBounds = outerPoly.getBounds();
    }

    // 2. Vẽ các Phân khu bên trong (nhãn chỉ hiện khi di chuột vào)
    if (poi.subZones && poi.subZones.length > 0) {
      poi.subZones.forEach((zone) => {
        const zPoly = L.polygon(zone.polygon, {
          color: zone.color || "#dc2626",
          weight: 2.5,
          fillColor: zone.color || "#dc2626",
          fillOpacity: 0.22
        }).addTo(mapLayerGroups.COMPLEX_ZONING);

        if (outerBounds) {
          outerBounds.extend(zPoly.getBounds());
        } else {
          outerBounds = zPoly.getBounds();
        }

        zPoly.bindTooltip(
          `<span><i class="fa-solid fa-draw-polygon"></i> ${zone.name} (${zone.area})</span>`,
          {
            permanent: false,
            sticky: true,
            direction: "center",
            className: "zone-polygon-label"
          }
        );

        zPoly.bindPopup(`
          <div style="min-width:230px">
            <div style="font-size:11px;font-weight:800;color:${zone.color};text-transform:uppercase">Phân khu (${zone.area})</div>
            <div style="font-size:13.5px;font-weight:700;margin:4px 0">${zone.name}</div>
            <div style="font-size:12px;color:#334155;line-height:1.45">${zone.description}</div>
          </div>
        `);
      });
    }

    // 2B. Vẽ các hạng mục kiến trúc, khuôn viên nhà di tích & hồ sen chi tiết theo Sơ đồ tham quan (siteFootprints)
    if (Array.isArray(poi.siteFootprints) && poi.siteFootprints.length > 0) {
      const fpCategoryLabel = {
        relic_compound: "Khuôn viên vườn di tích gốc",
        heritage_building: "Công trình / Nhà di tích",
        lotus_pond: "Hồ sen / Ao cá cảnh quan",
        parking: "Bãi đỗ xe đón tiếp"
      };
      poi.siteFootprints.forEach((fp) => {
        if (!Array.isArray(fp.polygon) || fp.polygon.length < 3) return;
        const isCompound = fp.category === "relic_compound";
        const isPond = fp.category === "lotus_pond";
        const fpPoly = L.polygon(fp.polygon, {
          color: fp.color || "#b91c1c",
          weight: isCompound ? 2 : 1.8,
          dashArray: isCompound ? "5, 4" : null,
          fillColor: fp.fillColor || fp.color || "#ef4444",
          fillOpacity: fp.fillOpacity !== undefined ? fp.fillOpacity : isPond ? 0.55 : 0.65
        }).addTo(mapLayerGroups.COMPLEX_ZONING);

        fpPoly.bindTooltip(
          `<strong>${fp.name}</strong><br/><em>${fpCategoryLabel[fp.category] || "Hạng mục Sơ đồ tham quan"}${fp.landmarkCode ? ` • Mã: ${fp.landmarkCode}` : ""}</em>`,
          { sticky: true }
        );

        fpPoly.bindPopup(`
          <div style="min-width:225px">
            <div style="font-size:10.5px;font-weight:800;color:${fp.color || "#b91c1c"};text-transform:uppercase">
              ${fpCategoryLabel[fp.category] || "Hạng mục Sơ đồ tham quan"} ${fp.landmarkCode ? `(${fp.landmarkCode})` : ""}
            </div>
            <div style="font-size:13px;font-weight:700;margin:4px 0;color:#0f172a">${fp.name}</div>
            ${fp.landmarkCode ? `<button type="button" onclick="window.__focusSubLandmark('${poi.id}', '${fp.landmarkCode}')" style="margin-top:6px;width:100%;padding:5px 8px;border:none;border-radius:5px;background:#dc2626;color:#fff;font-size:11.5px;font-weight:600;cursor:pointer"><i class="fa-solid fa-location-crosshairs"></i> Xem thuyết minh điểm ${fp.landmarkCode}</button>` : ""}
          </div>
        `);
      });
    }

    // 3. Vẽ các tuyến lộ trình tham quan chuẩn hóa bám sát đường thực tế (RT_01 -> RT_04 cho Kim Liên v3.0 hoặc internalRoute)
    if (Array.isArray(poi.tourRoutes) && poi.tourRoutes.length > 0) {
      poi.tourRoutes.forEach((rt) => {
        if (!Array.isArray(rt.coordinates) || rt.coordinates.length < 2) return;
        const rtLine = L.polyline(rt.coordinates, {
          color: rt.color || "#d97706",
          weight: rt.route_id === "RT_02" ? 3.5 : 4.5,
          dashArray: rt.route_id === "RT_02" ? "5, 6" : null,
          lineCap: "round",
          lineJoin: "round",
          opacity: 0.92
        }).addTo(mapLayerGroups.COMPLEX_ZONING);

        rtLine.bindTooltip(
          `<strong>[${rt.route_id}] ${rt.route_name}</strong><br/>Khoảng cách: ~${rt.distance_km} km • ${rt.transport_mode}<br/><em>${rt.road_axis}</em>`,
          { sticky: true }
        );
        rtLine.bindPopup(`
          <div style="min-width:240px">
            <div style="font-size:11px;font-weight:800;color:${rt.color || "#d97706"};text-transform:uppercase">Tuyến tham quan ${rt.route_id} (~${rt.distance_km} km)</div>
            <div style="font-size:13.5px;font-weight:700;margin:4px 0">${rt.route_name}</div>
            <div style="font-size:12px;color:#334155;margin-bottom:4px"><i class="fa-solid fa-van-shuttle"></i> <strong>Phương tiện:</strong> ${rt.transport_mode}</div>
            <div style="font-size:11.5px;color:#475569;line-height:1.4"><i class="fa-solid fa-road"></i> <strong>Trục đường:</strong> ${rt.road_axis}</div>
          </div>
        `);
      });
    } else if (poi.internalRoute && poi.internalRoute.length >= 2) {
      L.polyline(poi.internalRoute, {
        color: "#f59e0b",
        weight: 3.8,
        dashArray: "6, 6",
        lineCap: "round",
        lineJoin: "round",
        opacity: 0.92
      })
        .bindTooltip("Tuyến đường tham quan / xe điện nội khu (bám theo đường thực tế)", { sticky: true })
        .addTo(mapLayerGroups.COMPLEX_ZONING);
    }

    // 4. Hiển thị tất cả các Địa danh thành phần bên trong khu vực
    if (poi.subLandmarks && poi.subLandmarks.length > 0) {
      poi.subLandmarks.forEach((sl) => {
        if (outerBounds) {
          outerBounds.extend([sl.lat, sl.lng]);
        }

        // Vòng tròn bán kính sai số (accuracy_m) chuẩn GIS v3.0
        if (sl.accuracyM) {
          L.circle([sl.lat, sl.lng], {
            radius: Number(sl.accuracyM),
            color: sl.color || "#dc2626",
            weight: 1,
            dashArray: "3, 3",
            fillColor: sl.color || "#dc2626",
            fillOpacity: 0.12
          }).addTo(mapLayerGroups.COMPLEX_ZONING);
        }

        const icon = L.divIcon({
          className: "sub-landmark-custom-icon",
          html: `
            <div class="sub-landmark-pin-wrap">
              <div class="sub-landmark-pin" style="background:${sl.color || "#dc2626"}">
                <i class="fa-solid ${sl.icon || "fa-landmark"}"></i>
              </div>
              <span class="sub-landmark-num">${sl.order}</span>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -16]
        });

        const m = L.marker([sl.lat, sl.lng], { icon, zIndexOffset: 900 }).addTo(
          mapLayerGroups.COMPLEX_ZONING
        );

        // Chỉ hiện nhãn tên khi di chuột vào điểm di tích (không gắn chữ cố định đè lên bản đồ)
        m.bindTooltip(
          `<strong>${sl.code ? `[${sl.code}] ` : `${sl.order}. `}${sl.name}</strong><br/><span style="font-size:11px">${sl.zoneName}</span>`,
          {
            permanent: false,
            direction: "top",
            offset: [0, -18],
            className: "sub-landmark-permanent-label"
          }
        );

        const thumbHtml = sl.thumbnailUrl
          ? `<div style="margin:6px 0;border-radius:6px;overflow:hidden;border:1px solid #e2e8f0">
               <img src="${sl.thumbnailUrl}" alt="${sl.name}" style="width:100%;height:125px;object-fit:cover;display:block" loading="lazy" onerror="this.parentElement.style.display='none'"/>
             </div>`
          : "";

        const metaBadgesHtml = sl.plusCode
          ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;font-size:10.5px">
               <span style="background:#e0f2fe;color:#0369a1;padding:2px 6px;border-radius:4px;font-weight:700"><i class="fa-solid fa-hashtag"></i> ${sl.code}</span>
               <span style="background:#f1f5f9;color:#334155;padding:2px 6px;border-radius:4px"><i class="fa-solid fa-compass"></i> Plus Code: ${sl.plusCode}</span>
               <span style="background:#ecfdf5;color:#047857;padding:2px 6px;border-radius:4px">±${sl.accuracyM || 10}m</span>
               ${sl.visitDurationMin ? `<span style="background:#fef3c7;color:#b45309;padding:2px 6px;border-radius:4px"><i class="fa-regular fa-clock"></i> ~${sl.visitDurationMin} phút</span>` : ""}
               <span style="background:#dcfce7;color:#15803d;padding:2px 6px;border-radius:4px;font-weight:700"><i class="fa-solid fa-ticket"></i> ${sl.entranceFee || "Miễn phí"}</span>
             </div>`
          : "";

        const hoursHtml = sl.openingHoursSummer
          ? `<div style="font-size:11px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;padding:5px 7px;border-radius:5px;margin-bottom:6px">
               <div><i class="fa-solid fa-sun" style="color:#eab308"></i> <strong>Mùa hè:</strong> ${sl.openingHoursSummer}</div>
               ${sl.openingHoursWinter && sl.openingHoursWinter !== sl.openingHoursSummer ? `<div><i class="fa-solid fa-snowflake" style="color:#0284c7"></i> <strong>Mùa đông:</strong> ${sl.openingHoursWinter}</div>` : ""}
             </div>`
          : "";

        const isMp3Audio = sl.audioGuideUrl && /\.mp3(\?|$)/i.test(sl.audioGuideUrl);
        const audioPlayerHtml = isMp3Audio
          ? `<div style="margin:6px 0;padding:8px 10px;background:#f4f5f6;border:1px solid rgba(24,24,27,0.08);border-radius:10px">
               <div style="font-size:11px;font-weight:700;color:#065f46;margin-bottom:5px">
                 <i class="fa-solid fa-headphones"></i> Thuyết minh giọng đọc chuẩn (StarGlobal 3D)
               </div>
               <div style="font-size:10.5px;color:#3f3f46;margin-bottom:2px"><span class="lang-tag">VI</span> Giọng Nữ Tiếng Việt:</div>
               <audio controls preload="none" style="width:100%;height:28px" src="${sl.audioGuideUrl}"></audio>
               ${
                 sl.audioGuideNamViUrl
                   ? `<div style="font-size:10.5px;color:#3f3f46;margin-top:5px"><span class="lang-tag">VI</span> Giọng Nam Tiếng Việt:</div>
                      <audio controls preload="none" style="width:100%;height:28px;margin-top:2px" src="${sl.audioGuideNamViUrl}"></audio>`
                   : ""
               }
               ${
                 sl.audioGuideEnUrl
                   ? `<div style="font-size:10.5px;color:#3f3f46;margin-top:5px"><span class="lang-tag">EN</span> English Audio Guide:</div>
                      <audio controls preload="none" style="width:100%;height:28px;margin-top:2px" src="${sl.audioGuideEnUrl}"></audio>`
                   : ""
               }
             </div>`
          : "";

        const extraScenesHtml =
          Array.isArray(sl.extraScenes360) && sl.extraScenes360.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">
                 ${sl.extraScenes360
                   .map((sc) => {
                     const scUrl =
                       sc.url ||
                       `https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=${encodeURIComponent(sc.scene)}`;
                     return `<button type="button" onclick="window.__openVr360Modal('${scUrl.replace(/'/g, "\\'")}', '${(sc.title || sl.name).replace(/'/g, "\\'")}')"
                                     style="padding:3px 8px;font-size:10.5px;font-weight:600;background:#ecfdf5;color:#065f46;border:1px solid rgba(5,150,105,0.25);border-radius:999px;cursor:pointer">
                               <i class="fa-solid fa-camera-rotate"></i> ${sc.title}
                             </button>`;
                   })
                   .join("")}
               </div>`
            : "";

        const vr360BtnHtml = sl.vr360Url
          ? `<button type="button" onclick="window.__openVr360Modal('${sl.vr360Url.replace(/'/g, "\\'")}', '${sl.name.replace(/'/g, "\\'")}')"
                     style="width:100%;padding:8px 12px;margin-bottom:6px;border:none;border-radius:9px;background:#065f46;color:#fff;font-weight:700;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
               <i class="fa-solid fa-vr-cardboard"></i> Mở Không gian 360° VR tại điểm này
             </button>
             ${extraScenesHtml}`
          : "";

        const fullArticleHtml = sl.fullArticleVn
          ? `<details style="margin-bottom:7px;background:#f4f5f6;border:1px solid rgba(24,24,27,0.08);border-radius:10px;padding:7px 10px">
               <summary style="font-size:11px;font-weight:700;color:#09090b;cursor:pointer">
                 <i class="fa-solid fa-book-open" style="color:#059669"></i> Toàn văn thuyết minh (${sl.infoGroupTitleVn || sl.name})
               </summary>
               <div style="max-height:175px;overflow-y:auto;margin-top:6px;font-size:11.5px;color:#3f3f46;line-height:1.55;white-space:pre-line;padding-right:4px">
                 ${sl.fullArticleVn}
                 ${
                   sl.fullArticleEn
                     ? `<hr style="border:none;border-top:1px solid rgba(24,24,27,0.08);margin:8px 0"/>
                        <div style="font-weight:700;color:#09090b;margin-bottom:3px"><span class="lang-tag">EN</span> ${sl.infoGroupTitleEn || "English Historical Information"}:</div>
                        <div style="color:#52525b;font-size:11px">${sl.fullArticleEn}</div>`
                     : ""
                 }
               </div>
             </details>`
          : "";

        const models3dHtml =
          Array.isArray(sl.models3d) && sl.models3d.length > 0
            ? `<div style="margin-bottom:7px;padding:6px 8px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:6px">
                 <div style="font-size:10.5px;font-weight:800;color:#6d28d9;margin-bottom:4px">
                   <i class="fa-solid fa-cube"></i> Hiện vật 3D & Không gian Matterport (${sl.models3d.length}):
                 </div>
                 <div style="display:flex;flex-wrap:wrap;gap:4px">
                   ${sl.models3d
                     .map(
                       (md) =>
                         `<button type="button" onclick="window.__openVr360Modal('${md.embedUrl.replace(/'/g, "\\'")}', 'Mô hình 3D: ${(md.nameVn || "Hiện vật").replace(/'/g, "\\'")}')"
                                  style="padding:3px 7px;font-size:10.5px;font-weight:700;background:#fff;color:#6d28d9;border:1px solid #c4b5fd;border-radius:4px;cursor:pointer">
                            <i class="fa-solid fa-cubes"></i> ${md.nameVn || "Hiện vật 3D"}
                          </button>`
                     )
                     .join("")}
                 </div>
               </div>`
            : "";

        const linksHtml =
          sl.officialUrl || (!isMp3Audio && sl.audioGuideUrl) || sl.rulesUrl
            ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px">
                 ${sl.officialUrl ? `<a href="${sl.officialUrl}" target="_blank" rel="noopener" style="flex:1;text-align:center;padding:5px 7px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:5px;font-size:11px;font-weight:700;text-decoration:none"><i class="fa-solid fa-up-right-from-square"></i> Trang chính thức</a>` : ""}
                 ${!isMp3Audio && sl.audioGuideUrl ? `<a href="${sl.audioGuideUrl}" target="_blank" rel="noopener" style="flex:1;text-align:center;padding:5px 7px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;border-radius:5px;font-size:11px;font-weight:700;text-decoration:none"><i class="fa-solid fa-headphones"></i> Audio Guide</a>` : ""}
                 ${sl.rulesUrl ? `<a href="${sl.rulesUrl}" target="_blank" rel="noopener" style="width:100%;text-align:center;padding:4px 7px;background:#fffbeb;color:#b45309;border:1px solid #fde68a;border-radius:5px;font-size:11px;font-weight:600;text-decoration:none"><i class="fa-solid fa-clipboard-list"></i> Nội quy tham quan</a>` : ""}
               </div>`
            : "";

        m.bindPopup(`
          <div style="min-width:295px;max-width:355px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <span style="font-size:10.5px;font-weight:800;background:#fef3c7;color:#b45309;padding:2px 7px;border-radius:4px">
                Điểm số ${sl.order} • ${sl.zoneName}
              </span>
              ${sl.commune ? `<span style="font-size:10px;color:#64748b">${sl.commune}</span>` : ""}
            </div>
            <div style="font-size:14px;font-weight:800;color:#0f172a;margin-bottom:4px">${sl.name}</div>
            <div style="font-size:11.5px;color:#0369a1;font-family:monospace;margin-bottom:5px">
              <i class="fa-solid fa-location-dot"></i> Tọa độ: ${sl.lat}, ${sl.lng}
            </div>
            ${metaBadgesHtml}
            ${thumbHtml}
            ${vr360BtnHtml}
            ${models3dHtml}
            ${audioPlayerHtml}
            <div style="font-size:12px;color:#334155;line-height:1.45;margin-bottom:6px">
              ${sl.description}
            </div>
            ${fullArticleHtml}
            ${hoursHtml}
            <div style="font-size:11.5px;background:#f8fafc;border:1px solid #e2e8f0;padding:6px 8px;border-radius:6px;margin-bottom:8px">
              <strong>Thông tin & Hiện vật:</strong> ${sl.artifacts}
            </div>
            ${linksHtml}
            <button type="button" onclick="window.__speakSubLandmark('${poi.id}', '${sl.code}')" style="width:100%;padding:6px 10px;border:none;border-radius:6px;background:#0284c7;color:#fff;font-weight:600;font-size:12px;cursor:pointer">
              <i class="fa-solid fa-volume-high"></i> Nghe thuyết minh tự động (TTS)
            </button>
          </div>
        `);

        subLandmarkMarkersByCode[sl.code] = m;
      });
    }

    // Căn chỉnh vùng khi người dùng chọn xem chi tiết quần thể thực tế (không bật thanh banner khoanh vùng)
    if (fitBounds && outerBounds) {
      if (poi.id === "NA-T1-001") {
        map.fitBounds(
          [
            [18.6728, 105.5520],
            [18.6782, 105.5705]
          ],
          { padding: [35, 35], maxZoom: 16 }
        );
      } else {
        map.fitBounds(outerBounds, { padding: [45, 45], maxZoom: 15 });
      }
    }
  }

  function clearComplexZoning() {
    mapLayerGroups.COMPLEX_ZONING.clearLayers();
    subLandmarkMarkersByCode = {};
    state.activeZonedPoiId = null;
    if (state.masterMapOverlay) {
      map.removeLayer(state.masterMapOverlay);
      state.masterMapOverlay = null;
    }
    if (state.starGlobalOverlay) {
      map.removeLayer(state.starGlobalOverlay);
      state.starGlobalOverlay = null;
    }
  }

  window.__quickZoneComplex = function (poiId) {
    const poi = DATA.destinations.find((d) => d.id === poiId);
    if (!poi) return;
    state.manualZonedPoiId = poi.id;
    const kw = poiId === "NA-T1-001" ? "Khu di tích Kim Liên" : poi.name;
    document.getElementById("searchPoiInput").value = kw;
    document.getElementById("btnClearSearch")?.classList.add("visible");
    state.searchQuery = kw;
    applyFiltersAndRefresh();
    const matchedExplore = exploreItems.find((it) => it.linkedDestinationId === poi.id);
    if (matchedExplore) {
      openExploreItemDrawer(matchedExplore.uid, true);
    } else {
      openPoiDetailDrawer(poi.id, true);
    }
  };

  window.__focusSubLandmark = function (poiId, subCode) {
    const poi = DATA.destinations.find((d) => d.id === poiId);
    if (!poi) return;
    if (state.activeZonedPoiId !== poiId) {
      renderComplexZoning(poi, false);
    }
    const sl = (poi.subLandmarks || []).find((x) => x.code === subCode);
    if (!sl) return;
    map.flyTo([sl.lat, sl.lng], 17, { duration: 0.7 });
    const marker = subLandmarkMarkersByCode[subCode];
    if (marker) {
      setTimeout(() => marker.openPopup(), 450);
    }
  };

  window.__focusSubZone = function (poiId, zoneId) {
    const poi = DATA.destinations.find((d) => d.id === poiId);
    if (!poi) return;
    if (state.activeZonedPoiId !== poiId) {
      renderComplexZoning(poi, false);
    }
    const z = (poi.subZones || []).find((x) => x.zoneId === zoneId);
    if (z && z.polygon) {
      map.fitBounds(L.latLngBounds(z.polygon), { padding: [45, 45], maxZoom: 17 });
    }
  };

  window.__focusKimLienRoute = function (poiId, routeId) {
    const poi = DATA.destinations.find((d) => d.id === poiId);
    if (!poi) return;
    if (state.activeZonedPoiId !== poiId) {
      renderComplexZoning(poi, false);
    }
    const rt = (poi.tourRoutes || []).find((r) => r.route_id === routeId);
    if (rt && Array.isArray(rt.coordinates) && rt.coordinates.length >= 2) {
      map.fitBounds(L.latLngBounds(rt.coordinates), { padding: [55, 55], maxZoom: 16 });
    }
  };

  window.__toggleMasterMapOverlay = function (poiId) {
    const poi = DATA.destinations.find((d) => d.id === poiId);
    if (!poi) return;
    const overlayCfg = poi.starGlobal3D?.groundOverlay || poi.digitalResources?.groundOverlay;
    const imgUrl =
      overlayCfg?.imageUrl ||
      poi.digitalResources?.masterMapImageUrl ||
      "https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/map-kim-lien.png";
    const bounds = overlayCfg?.bounds ||
      poi.bbox || [
        [18.671969, 105.552202],
        [18.677976, 105.558176]
      ];
    if (state.masterMapOverlay) {
      map.removeLayer(state.masterMapOverlay);
      state.masterMapOverlay = null;
      return;
    }
    state.masterMapOverlay = L.imageOverlay(imgUrl, bounds, { opacity: 0.82, interactive: true }).addTo(map);
    map.fitBounds(bounds, { padding: [25, 25] });
  };

  window.__openVr360Modal = function (url, title) {
    if (!url) return;
    if (window.NGHE_AN_VR360_STUDIO) {
      window.NGHE_AN_VR360_STUDIO.openDirectUrl(url, title);
    }
  };

  window.__openKimLienNative360 = function (sceneName) {
    const studio = window.NGHE_AN_VR360_STUDIO;
    if (!studio) return;
    const klTour = studio.getAllTours().find((t) => t.id === "VR-NA-KIMLIEN");
    if (klTour) {
      studio.openStandaloneTour(klTour, sceneName || "scene_flycam-view_(1)");
    }
  };

  window.__speakSubLandmark = function (poiId, subCode) {
    const poi = DATA.destinations.find((d) => d.id === poiId);
    const sl = (poi?.subLandmarks || []).find((x) => x.code === subCode);
    if (!sl || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `Địa danh số ${sl.order}: ${sl.name}, thuộc ${sl.zoneName}. ${sl.description} Hiện vật tiêu biểu gồm: ${sl.artifacts}`
    );
    utter.lang = "vi-VN";
    window.speechSynthesis.speak(utter);
  };

  function escHtml(val) {
    return String(val === null || val === undefined ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateRange(tuNgay, denNgay) {
    if (!tuNgay) return "";
    const fmt = (d) => {
      const dt = new Date(d);
      if (Number.isNaN(dt.getTime())) return String(d).slice(0, 10);
      return dt.toLocaleDateString("vi-VN");
    };
    return denNgay && denNgay !== tuNgay ? `${fmt(tuNgay)} – ${fmt(denNgay)}` : fmt(tuNgay);
  }

  function hideCsdlInfoCard(force = false) {
    if (state.infoCardHideTimer) {
      clearTimeout(state.infoCardHideTimer);
      state.infoCardHideTimer = null;
    }
    if (force) state.infoCardPinned = false;
    const card = document.getElementById("csdlInfoCard");
    if (card) card.classList.remove("open");
  }

  function scheduleHideCsdlInfoCard(delayMs = 380) {
    if (state.infoCardPinned) return;
    if (state.infoCardHideTimer) clearTimeout(state.infoCardHideTimer);
    state.infoCardHideTimer = setTimeout(() => {
      const card = document.getElementById("csdlInfoCard");
      if (card && !state.infoCardPinned) card.classList.remove("open");
    }, delayMs);
  }

  function csdlImgSrc(url) {
    if (!url) return "";
    if (
      typeof window !== "undefined" &&
      window.location &&
      window.location.protocol.startsWith("http") &&
      url.startsWith("https://csdlvhttdl.nghean.gov.vn/uploads/")
    ) {
      return "/api/csdl-image?path=" + encodeURIComponent(url.slice("https://csdlvhttdl.nghean.gov.vn".length));
    }
    return url;
  }

  function setDrawerHeroCover(rawUrl) {
    const heroEl = document.getElementById("drawerHeroCover");
    if (!heroEl) return;
    const resolved = csdlImgSrc(rawUrl || "");
    if (resolved) {
      heroEl.style.backgroundImage = `url("${resolved.replace(/"/g, '\\"')}")`;
      heroEl.classList.add("has-photo");
    } else {
      heroEl.style.backgroundImage = "";
      heroEl.classList.remove("has-photo");
    }
  }

  function showCsdlInfoCard(item, opts = {}) {
    const card = document.getElementById("csdlInfoCard");
    if (!card || !item) return;
    if (state.infoCardHideTimer) {
      clearTimeout(state.infoCardHideTimer);
      state.infoCardHideTimer = null;
    }
    if (typeof opts.pinned === "boolean") {
      state.infoCardPinned = opts.pinned;
    }

    const cat = CSDL_CAT_STYLE[item.phanLoai] || CSDL_CAT_STYLE[1];
    const dateStr = formatDateRange(item.tuNgay, item.denNgay);
    const resolvedThumb = csdlImgSrc(item.thumbnailUrl);
    const thumbHtml = resolvedThumb
      ? `<img src="${escHtml(resolvedThumb)}" alt="${escHtml(item.name)}" loading="lazy" onerror="this.style.display='none'" />`
      : `<div class="csdl-card-thumb-empty"><i class="fa-solid ${cat.icon}"></i></div>`;

    const vrTour = window.NGHE_AN_VR360_STUDIO ? window.NGHE_AN_VR360_STUDIO.getTourForItem(item) : null;
    const hasDetail = Boolean(
      item.linkedPoi ||
        vrTour ||
        (item.files && item.files.length > 1) ||
        (item.description && item.description.length > 160) ||
        item.donViQuanLy
    );

    const tagsHtml = [
      item.tenLoai ? `<span class="csdl-info-tag">${escHtml(item.tenLoai)}</span>` : "",
      item.tenTrangThai ? `<span class="csdl-info-tag">${escHtml(item.tenTrangThai)}</span>` : "",
      dateStr ? `<span class="csdl-info-tag"><i class="fa-regular fa-calendar"></i> ${escHtml(dateStr)}</span>` : "",
      vrTour
        ? `<span class="csdl-info-tag highlight"><i class="fa-solid fa-vr-cardboard"></i> VR360 (${vrTour.sceneCount || 1} cảnh)</span>`
        : item.linkedPoi && (item.linkedPoi.subLandmarks || []).length > 0
          ? `<span class="csdl-info-tag highlight"><i class="fa-solid fa-vr-cardboard"></i> ${(item.linkedPoi.subLandmarks || []).length} điểm &amp; VR360</span>`
          : ""
    ]
      .filter(Boolean)
      .join("");

    card.innerHTML = `
      <div class="csdl-card-top">
        <div class="csdl-card-thumb">${thumbHtml}</div>
        <div class="csdl-card-head">
          <span class="csdl-info-cat-badge" style="background:${cat.color}">
            <i class="fa-solid ${cat.icon}"></i> ${escHtml(item.categoryLabel)}${item.isNoiBat ? ' <i class="fa-solid fa-star" style="font-size:9px"></i>' : ""}
          </span>
          <div class="csdl-info-title">${escHtml(item.name)}</div>
          <div class="csdl-info-loc">
            <i class="fa-solid fa-location-dot" style="color:${cat.color}"></i>
            <span>${escHtml(item.tenXaPhuong || item.district)}</span>
          </div>
        </div>
        <button type="button" class="csdl-info-close" id="btnCloseCsdlInfoCard" title="Đóng" aria-label="Đóng">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div class="csdl-info-divider"></div>
      <div class="csdl-info-desc">${escHtml(item.description || item.address || "Điểm dữ liệu văn hóa, di sản và du lịch chính thức tỉnh Nghệ An.")}</div>
      ${tagsHtml ? `<div class="csdl-info-tags">${tagsHtml}</div>` : ""}
      <div class="csdl-info-actions">
        <button type="button" class="csdl-info-btn primary" id="btnCardVrVisit">
          <i class="fa-solid fa-vr-cardboard"></i> ${vrTour ? "Tham quan 360°" : "Tham quan ảo"}
        </button>
        ${
          item.coordValid
            ? `<button type="button" class="csdl-info-btn" id="btnCardRoute">
                 <i class="fa-solid fa-diamond-turn-right"></i> Chỉ đường
               </button>`
            : ""
        }
        ${
          hasDetail
            ? `<button type="button" class="csdl-info-btn" id="btnCardDetail" style="flex:0 0 auto;padding:0 12px" title="Xem hồ sơ chi tiết">
                 <i class="fa-solid fa-arrow-up-right-from-square"></i>
               </button>`
            : ""
        }
      </div>
    `;
    card.classList.add("open");

    document.getElementById("btnCloseCsdlInfoCard").onclick = () => hideCsdlInfoCard(true);
    const btnVr = document.getElementById("btnCardVrVisit");
    if (btnVr) btnVr.onclick = () => window.NGHE_AN_VR360_STUDIO?.openForItem(item);
    const btnRoute = document.getElementById("btnCardRoute");
    if (btnRoute) btnRoute.onclick = () => routeToExploreItem(item);
    const btnDetail = document.getElementById("btnCardDetail");
    if (btnDetail) btnDetail.onclick = () => openExploreItemDrawer(item.uid, true);
  }

  function hydrateSelectOption(sel, id, label) {
    if (!sel || !id) return;
    const existing = Array.from(sel.options).find((opt) => opt.value === id);
    if (existing) {
      existing.textContent = label;
      return;
    }
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = label;
    sel.appendChild(opt);
  }

  function routeToExploreItem(item) {
    if (!item || !item.coordValid) return;
    switchModuleTab("tabRouting");
    const endSel = document.getElementById("routeEndSelect");
    hydrateSelectOption(endSel, item.uid, `${item.name} (${item.tenXaPhuong || item.district})`);
    endSel.value = item.uid;
    calculateOptimalRoute();
  }

  function openExploreItemDrawer(uid, flyTo = true) {
    const item = exploreItems.find((it) => it.uid === uid);
    if (!item) {
      openPoiDetailDrawer(uid, flyTo);
      return;
    }

    state.selectedExploreUid = item.uid;
    hideCsdlInfoCard(true);
    if (item.linkedPoi) {
      openPoiDetailDrawer(item.linkedPoi.id, flyTo, item);
      return;
    }

    state.selectedPoiId = null;
    clearComplexZoning();
    renderSidebarPoiList();

    if (flyTo && item.coordValid) {
      map.flyTo([item.lat, item.lng], Math.max(map.getZoom(), 15), { duration: 0.75 });
    }

    const cat = CSDL_CAT_STYLE[item.phanLoai] || CSDL_CAT_STYLE[1];
    const dateStr = formatDateRange(item.tuNgay, item.denNgay);
    setDrawerHeroCover(item.thumbnailUrl || (item.files && item.files[0] && item.files[0].url) || "");
    document.getElementById("drawerPoiId").textContent = item.tenXaPhuong || item.district || "CSDL VHTTDL";
    const routeBadgeEl = document.getElementById("drawerRouteBadge");
    routeBadgeEl.textContent = `${item.categoryLabel}${item.isNoiBat ? " • Tiêu biểu" : ""}`;
    routeBadgeEl.style.background = cat.color;
    document.getElementById("drawerTitle").textContent = item.name;
    document.getElementById("drawerSubtitle").textContent = item.address || "CSDL Văn hóa, Thể thao & Du lịch Nghệ An";

    const galleryHtml =
      item.files && item.files.length > 0
        ? `<div class="survey-block">
             <div class="survey-block-title">
               <i class="fa-regular fa-images"></i>
               <span>Hình ảnh tư liệu (${item.files.length})</span>
             </div>
             <div class="survey-block-content">
               <div class="drawer-gallery-grid">
                 ${item.files
                   .slice(0, 6)
                   .map(
                     (f) =>
                       `<a class="drawer-gallery-item" href="${escHtml(csdlImgSrc(f.url))}" target="_blank" rel="noopener">
                          <img src="${escHtml(csdlImgSrc(f.url))}" alt="${escHtml(f.name || item.name)}" loading="lazy" />
                        </a>`
                   )
                   .join("")}
               </div>
             </div>
           </div>`
        : "";

    const bodyEl = document.getElementById("drawerBodyContent");
    bodyEl.innerHTML = `
      ${galleryHtml}
      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-book-open"></i>
          <span>Giới thiệu &amp; Giá trị</span>
        </div>
        <div class="survey-block-content">
          <div style="white-space:pre-line">
            ${escHtml(item.description || "Chưa có mô tả chi tiết trên Cổng CSDL VHTTDL Nghệ An.")}
          </div>
        </div>
      </div>

      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-circle-info"></i>
          <span>Hồ sơ Dữ liệu Chính thức</span>
        </div>
        <div class="survey-block-content">
          <div class="info-kv"><span class="k">Phân loại</span><span class="v">${escHtml(item.categoryLabel)}${item.tenLoai ? ` (${escHtml(item.tenLoai)})` : ""}</span></div>
          <div class="info-kv"><span class="k">Xã / Phường</span><span class="v">${escHtml(item.tenXaPhuong || item.district)}</span></div>
          <div class="info-kv"><span class="k">Địa chỉ</span><span class="v">${escHtml(item.address || "—")}</span></div>
          ${item.tenTrangThai ? `<div class="info-kv"><span class="k">Trạng thái</span><span class="v">${escHtml(item.tenTrangThai)}</span></div>` : ""}
          ${dateStr ? `<div class="info-kv"><span class="k">Thời gian</span><span class="v">${escHtml(dateStr)}</span></div>` : ""}
          ${item.donViQuanLy ? `<div class="info-kv"><span class="k">Đơn vị quản lý</span><span class="v">${escHtml(item.donViQuanLy)}</span></div>` : ""}
          <div class="info-kv"><span class="k">Tọa độ API</span><span class="v" style="font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#065f46">${item.coordValid ? `${item.lat.toFixed(5)}°N, ${item.lng.toFixed(5)}°E` : "Chưa gắn tọa độ"}${item.coordNote ? ` <em style="color:#71717a;font-family:'Be Vietnam Pro',sans-serif">(${escHtml(item.coordNote)})</em>` : ""}</span></div>
          <div class="info-kv"><span class="k">Nguồn gốc</span><span class="v"><a href="https://csdlvhttdl.nghean.gov.vn/ban-do" target="_blank" rel="noopener">csdlvhttdl.nghean.gov.vn</a></span></div>
        </div>
      </div>
    `;

    document.getElementById("poiDetailDrawer").classList.add("open");

    const vrTour = window.NGHE_AN_VR360_STUDIO ? window.NGHE_AN_VR360_STUDIO.getTourForItem(item) : null;
    const btnVr = document.getElementById("btnDrawerVrVisit");
    const lblVr = document.getElementById("drawerVrBtnLabel");
    if (lblVr) lblVr.textContent = vrTour ? `Tham quan 360°` : "Tham quan ảo";
    if (btnVr) btnVr.onclick = () => window.NGHE_AN_VR360_STUDIO?.openForItem(item);

    const btnRoute = document.getElementById("btnDrawerRouteTo");
    btnRoute.disabled = !item.coordValid;
    btnRoute.onclick = () => routeToExploreItem(item);
    document.getElementById("btnDrawerAudio").onclick = () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(`${item.name}, tại ${item.tenXaPhuong || item.district}. ${item.description || ""}`);
        u.lang = "vi-VN";
        window.speechSynthesis.speak(u);
      }
    };
  }

  function renderAllLayers() {
    mapLayerGroups.DIEM_DU_LICH.clearLayers();
    mapLayerGroups.DI_SAN.clearLayers();
    mapLayerGroups.LE_HOI.clearLayers();
    mapLayerGroups.SU_KIEN.clearLayers();

    const filteredItems = getFilteredExploreItems();

    const buckets = {
      DIEM_DU_LICH: [],
      DI_SAN: [],
      LE_HOI: [],
      SU_KIEN: []
    };
    const counts = {
      DIEM_DU_LICH: 0,
      DI_SAN: 0,
      LE_HOI: 0,
      SU_KIEN: 0
    };

    filteredItems.forEach((item) => {
      counts[item.csdlCat] = (counts[item.csdlCat] || 0) + 1;
      if (!item.coordValid) return;

      const marker = L.marker([item.lat, item.lng], {
        icon: createCsdlPinIcon(item)
      });

      // Di chuột vào ghim sẽ mở ngay khung thông tin đầy đủ (không hiện tooltip chồng lên)
      marker.on("mouseover", () => {
        showCsdlInfoCard(item, { pinned: false });
      });

      marker.on("mouseout", () => {
        scheduleHideCsdlInfoCard(400);
      });

      marker.on("click", () => {
        document.getElementById("poiDetailDrawer")?.classList.remove("open");
        showCsdlInfoCard(item, { pinned: true });
        if (item.linkedPoi) {
          map.flyTo([item.lat, item.lng], Math.max(map.getZoom(), 15), { duration: 0.65 });
        }
      });

      if (buckets[item.csdlCat]) {
        buckets[item.csdlCat].push(marker);
      }
    });

    Object.keys(buckets).forEach((key) => {
      const grp = mapLayerGroups[key];
      const list = buckets[key];
      if (!grp || !list.length) return;
      if (typeof grp.addLayers === "function") {
        grp.addLayers(list);
      } else {
        list.forEach((m) => grp.addLayer(m));
      }
    });

    document.querySelectorAll("[data-layer-toggle]").forEach((btn) => {
      const layerKey = btn.getAttribute("data-layer-toggle");
      const baseLabel = btn.getAttribute("data-label") || "";
      const c = counts[layerKey] || 0;
      const onOff = state.layerVisibility[layerKey] !== false ? "Đang bật" : "Đã ẩn";
      btn.setAttribute("data-tooltip", `${baseLabel} (${c}) • ${onOff}`);
    });

    applyZoomLevelOfDetail();
  }

  // Render danh sách Điểm đến ở cột bên trái (tải cuộn mượt từng phần cho 400+ địa điểm)
  function renderSidebarPoiList() {
    const listEl = document.getElementById("poiListContainer");
    const filtered = getFilteredExploreItems();
    const mappedCount = filtered.filter((x) => x.coordValid).length;
    document.getElementById("filteredPoiCountBadge").textContent = `${filtered.length} (${mappedCount} GPS)`;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;padding:28px 16px;color:#71717a;font-size:12.5px;background:#fff;border-radius:14px;border:1px solid rgba(24,24,27,0.08)">Không tìm thấy địa danh phù hợp với bộ lọc hiện tại.</div>`;
      return;
    }

    const visibleSlice = filtered.slice(0, state.listLimit);
    const remaining = filtered.length - visibleSlice.length;

    listEl.innerHTML =
      visibleSlice
        .map((item) => {
          const cat = CSDL_CAT_STYLE[item.phanLoai] || CSDL_CAT_STYLE[1];
          const poi = item.linkedPoi;
          const vrTour = window.NGHE_AN_VR360_STUDIO ? window.NGHE_AN_VR360_STUDIO.getTourForItem(item) : null;
          const isSelected = state.selectedExploreUid === item.uid || (poi && state.selectedPoiId === poi.id) ? "selected" : "";
          const subCount = poi ? (poi.subLandmarks || []).length : 0;
          const zoneCount = poi ? (poi.subZones || []).length : 0;

          const showInlineSubs = poi && (isSelected || filtered.length === 1);
          const inlineSubsHtml = showInlineSubs
            ? `
              <div class="inline-subs-box">
                <div class="inline-subs-heading">
                  <i class="fa-solid fa-draw-polygon"></i>
                  <span>Địa danh thành phần (${subCount} điểm)</span>
                </div>
                <div>
                  ${(poi.subLandmarks || [])
                    .slice(0, 6)
                    .map(
                      (sl) => `
                    <div class="inline-sub-row" onclick="event.stopPropagation(); window.__focusSubLandmark('${poi.id}', '${sl.code}')">
                      <span><strong style="color:${sl.color || "#065f46"}">${sl.order}.</strong> ${escHtml(sl.name)}</span>
                      <span style="font-size:10px;color:#71717a;white-space:nowrap">${escHtml(sl.zoneName)}</span>
                    </div>
                  `
                    )
                    .join("")}
                  ${subCount > 6 ? `<div style="font-size:11px;color:#065f46;font-weight:600;text-align:center;padding-top:4px">Xem trọn bộ ${subCount} điểm trong ngăn chi tiết</div>` : ""}
                </div>
              </div>
            `
            : "";

          const resolvedThumb = csdlImgSrc(item.thumbnailUrl);
          const thumbHtml = resolvedThumb
            ? `<img class="poi-card-thumb" src="${escHtml(resolvedThumb)}" alt="" loading="lazy" onerror="this.style.display='none'" />`
            : `<div class="poi-card-thumb-fallback" style="background:${cat.color}"><i class="fa-solid ${cat.icon}"></i></div>`;

          return `
            <div class="poi-item ${isSelected}" data-explore-uid="${escHtml(item.uid)}">
              <div class="poi-card-row">
                ${thumbHtml}
                <div class="poi-card-body">
                  <div class="poi-item-header">
                    <div class="poi-name">${escHtml(item.name)}</div>
                    ${item.isNoiBat ? `<span class="poi-featured-star"><i class="fa-solid fa-star"></i> Tiêu biểu</span>` : ""}
                  </div>
                  <div class="poi-meta">
                    <span><i class="fa-solid fa-location-dot" style="color:${cat.color}"></i> ${escHtml(item.district)}</span>
                    ${poi ? `<span style="color:#065f46;font-weight:600">${zoneCount} phân khu • ${subCount} điểm</span>` : ""}
                  </div>
                  <div class="poi-badges">
                    <span class="mini-badge tone-cat-${item.phanLoai || 1}">${escHtml(item.categoryLabel)}</span>
                    ${item.tenLoai ? `<span class="mini-badge">${escHtml(item.tenLoai)}</span>` : ""}
                    ${!item.coordValid ? `<span class="mini-badge tone-muted">Chưa gắn GPS</span>` : ""}
                    ${vrTour ? `<span class="mini-badge tone-vr"><i class="fa-solid fa-vr-cardboard"></i> VR360 (${vrTour.sceneCount || 1} cảnh)</span>` : poi ? `<span class="mini-badge tone-vr"><i class="fa-solid fa-vr-cardboard"></i> 3D / VR360</span>` : ""}
                  </div>
                </div>
              </div>
              ${inlineSubsHtml}
            </div>
          `;
        })
        .join("") +
      (remaining > 0
        ? `<button type="button" class="load-more-btn" id="btnLoadMorePois">
             <i class="fa-solid fa-angles-down"></i> Hiển thị thêm 20 điểm (còn ${remaining})
           </button>`
        : "");

    listEl.querySelectorAll(".poi-item").forEach((el) => {
      el.addEventListener("click", () => {
        const uid = el.getAttribute("data-explore-uid");
        openExploreItemDrawer(uid, true);
      });
    });

    const loadMoreBtn = document.getElementById("btnLoadMorePois");
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        state.listLimit += 20;
        renderSidebarPoiList();
      });
    }
  }

  function applyFiltersAndRefresh() {
    state.listLimit = 20;
    renderAllLayers();
    renderSidebarPoiList();

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = getFilteredExploreItems();
    if (q.length >= 3 && filtered.length === 1 && filtered[0].linkedPoi) {
      const targetPoi = filtered[0].linkedPoi;
      state.selectedPoiId = targetPoi.id;
      state.manualZonedPoiId = targetPoi.id;
      renderComplexZoning(targetPoi, true);
    }
  }

  // =========================================================================
  // 3. NGĂN THÔNG TIN CHI TIẾT ĐIỂM ĐẾN & BẢN ĐỒ PHÂN KHU NỘI KHU
  // =========================================================================
  function openPoiDetailDrawer(poiId, flyTo = true, csdlItem = null) {
    const poi = DATA.destinations.find((p) => p.id === poiId);
    if (!poi) return;

    hideCsdlInfoCard();
    state.selectedPoiId = poiId;
    state.manualZonedPoiId = poiId;
    if (csdlItem) {
      state.selectedExploreUid = csdlItem.uid;
    } else {
      const linked = exploreItems.find((it) => it.linkedDestinationId === poiId);
      if (linked) {
        state.selectedExploreUid = linked.uid;
      }
    }
    renderSidebarPoiList();

    // Tự động khoanh vùng toàn bộ Khu di tích (Polygon) và hiển thị các địa danh bên trong trên bản đồ
    renderComplexZoning(poi, flyTo);

    const resolvedExplore = csdlItem || exploreItems.find((it) => it.linkedDestinationId === poiId) || null;
    const coverCandidate =
      (resolvedExplore && (resolvedExplore.thumbnailUrl || (resolvedExplore.files && resolvedExplore.files[0] && resolvedExplore.files[0].url))) ||
      (poi.subLandmarks && poi.subLandmarks.find((x) => x.thumbnailUrl)?.thumbnailUrl) ||
      "";
    setDrawerHeroCover(coverCandidate);

    document.getElementById("drawerPoiId").textContent = (resolvedExplore && (resolvedExplore.tenXaPhuong || resolvedExplore.district)) || poi.district;
    const routeBadgeEl = document.getElementById("drawerRouteBadge");
    routeBadgeEl.textContent = resolvedExplore
      ? `${resolvedExplore.categoryLabel}${resolvedExplore.tenLoai ? ` • ${resolvedExplore.tenLoai}` : ""}`
      : poi.categoryLabel;
    routeBadgeEl.style.background = resolvedExplore && CSDL_CAT_STYLE[resolvedExplore.phanLoai]
      ? CSDL_CAT_STYLE[resolvedExplore.phanLoai].color
      : "#065f46";
    document.getElementById("drawerTitle").textContent = (resolvedExplore && resolvedExplore.name) || poi.name;
    document.getElementById("drawerSubtitle").textContent = (resolvedExplore && resolvedExplore.address) || poi.commune || poi.district;

    const subZonesHtml = (poi.subZones || [])
      .map(
        (z) => `
        <button type="button" class="subzone-card-btn" onclick="window.__focusSubZone('${poi.id}', '${z.zoneId}')"
                style="border-left-color:${z.color || "#065f46"}">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#09090b">
            <span><i class="fa-solid fa-draw-polygon" style="color:${z.color || "#065f46"}"></i> ${z.name}</span>
            <span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#065f46">${z.area}</span>
          </div>
          <div style="font-size:11.5px;color:#52525b;margin-top:3px">${z.description}</div>
        </button>
      `
      )
      .join("");

    const subLandmarksHtml = (poi.subLandmarks || [])
      .map(
        (sl) => `
        <div class="sub-landmark-item" style="border-left-color:${sl.color || "#065f46"}" onclick="window.__focusSubLandmark('${poi.id}', '${sl.code}')">
          <div class="sub-landmark-top">
            <div class="sub-landmark-title">
              <span style="display:inline-block;background:${sl.color || "#065f46"};color:#fff;border-radius:999px;padding:1px 7px;font-size:10px;margin-right:4px">${sl.code || `#${sl.order}`}</span>
              ${sl.name}
            </div>
            <span class="sub-landmark-zone-tag">${sl.zoneName}</span>
          </div>
          ${
            sl.plusCode
              ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:5px 0;font-size:10.5px">
                   <span class="mini-badge"><i class="fa-solid fa-compass"></i> ${sl.plusCode}</span>
                   <span class="mini-badge tone-cat-1">±${sl.accuracyM || 10}m</span>
                   ${sl.visitDurationMin ? `<span class="mini-badge"><i class="fa-regular fa-clock"></i> ~${sl.visitDurationMin} phút</span>` : ""}
                   ${sl.scene360 ? `<span class="mini-badge tone-vr"><i class="fa-solid fa-vr-cardboard"></i> 360° VR</span>` : ""}
                   ${Array.isArray(sl.models3d) && sl.models3d.length > 0 ? `<span class="mini-badge"><i class="fa-solid fa-cube"></i> ${sl.models3d.length} 3D</span>` : ""}
                 </div>`
              : ""
          }
          <div class="sub-landmark-desc">${sl.description}</div>
          <div style="font-size:11px;color:#71717a;margin-top:6px;display:flex;justify-content:space-between;align-items:center;gap:6px">
            <span style="font-family:'JetBrains Mono',monospace"><i class="fa-solid fa-location-dot" style="color:#059669"></i> ${sl.lat}, ${sl.lng}</span>
            <div style="display:flex;gap:6px;align-items:center">
              ${
                sl.vr360Url
                  ? `<button type="button" onclick="event.stopPropagation();window.__openVr360Modal('${sl.vr360Url}', '${(sl.name || "").replace(/'/g, "\\'")}')" style="background:#065f46;color:#fff;border:none;border-radius:999px;padding:3px 9px;font-size:10px;font-weight:600;cursor:pointer"><i class="fa-solid fa-vr-cardboard"></i> Xem 360°</button>`
                  : ""
              }
              <span style="font-weight:600;color:#065f46"><i class="fa-solid fa-magnifying-glass-location"></i> Phóng tới</span>
            </div>
          </div>
        </div>
      `
      )
      .join("");

    const tourRoutesHtml =
      Array.isArray(poi.tourRoutes) && poi.tourRoutes.length > 0
        ? `
      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-route"></i>
          <span>Tuyến tham quan nội khu (${poi.tourRoutes.length} tuyến)</span>
        </div>
        <div class="survey-block-content">
          ${poi.tourRoutes
            .map(
              (rt) => `
            <div class="subzone-card-btn" onclick="window.__focusKimLienRoute('${poi.id}', '${rt.route_id}')"
                 style="border-left-color:${rt.color || "#b45309"}">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:#09090b">
                <span>[${rt.route_id}] ${rt.route_name}</span>
                <span class="mini-badge tone-cat-2">~${rt.distance_km} km</span>
              </div>
              <div style="font-size:11.5px;color:#3f3f46;margin-top:3px"><i class="fa-solid fa-van-shuttle"></i> ${rt.transport_mode}</div>
              <div style="font-size:11px;color:#71717a;margin-top:2px"><i class="fa-solid fa-road"></i> ${rt.road_axis}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `
        : "";

    const starGlobalHtml = poi.starGlobal3D
      ? `
      <div class="vr-showcase-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:12.5px;font-weight:700;color:#ffffff">
            <i class="fa-solid fa-vr-cardboard" style="color:#34d399"></i> Không gian Di sản Số 3D (${poi.starGlobal3D.totalScenes360 || 185} cảnh)
          </div>
          <span style="font-size:9.5px;background:rgba(52,211,153,0.18);color:#6ee7b7;padding:2px 7px;border-radius:999px;font-weight:700">LIVE 3D</span>
        </div>
        <div style="font-size:11.5px;color:#a1a1aa;margin-bottom:10px;line-height:1.5">
          185 cảnh Panorama 360°, 22 tọa độ thực địa, 2 Nhà trưng bày Matterport 3D, 10 hiện vật quét 3D &amp; 15 chương thuyết minh song ngữ.
        </div>
        <button type="button" class="vr-btn-primary" onclick="window.__openKimLienNative360 && window.__openKimLienNative360()">
          <i class="fa-solid fa-helicopter"></i> Mở Tour 360° Toàn cảnh Flycam (179 cảnh)
        </button>
        ${
          Array.isArray(poi.starGlobal3D.models3D) && poi.starGlobal3D.models3D.length > 0
            ? `<div style="font-size:11px;font-weight:600;color:#d4d4d8;margin:8px 0 5px">Không gian Matterport &amp; Hiện vật 3D:</div>
               <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px">
                 ${poi.starGlobal3D.models3D
                   .filter((m, idx, arr) => arr.findIndex((x) => x.itemId === m.itemId) === idx)
                   .map((m) => {
                     const mUrl = m.embedUrl || m.url || "";
                     const mTitle = m.nameVn || m.title || "Mô hình 3D";
                     return `<button type="button" onclick="window.__openVr360Modal('${mUrl.replace(/'/g, "\\'")}', '${mTitle.replace(/'/g, "\\'")}')" style="padding:4px 9px;background:rgba(255,255,255,0.08);color:#f4f4f5;border:1px solid rgba(255,255,255,0.14);border-radius:999px;font-size:10.5px;font-weight:600;cursor:pointer"><i class="fa-solid fa-cube" style="color:#34d399"></i> ${mTitle}</button>`;
                   })
                   .join("")}
               </div>`
            : ""
        }
        ${
          Array.isArray(poi.starGlobal3D.infoGroups) && poi.starGlobal3D.infoGroups.length > 0
            ? `<details style="margin-top:6px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:8px 10px">
                 <summary style="font-size:11.5px;font-weight:600;color:#f4f4f5;cursor:pointer">
                   <i class="fa-solid fa-headphones" style="color:#34d399"></i> ${poi.starGlobal3D.infoGroups.length} Chương Thuyết minh Tự động (VI / EN)
                 </summary>
                 <div style="max-height:250px;overflow-y:auto;margin-top:8px;display:flex;flex-direction:column;gap:6px">
                   ${poi.starGlobal3D.infoGroups
                     .map((ig) => {
                       const igTitle = ig.nameVn || ig.title || "Điểm thuyết minh";
                       const igAudio = ig.audioNuVi || ig.audioViNuUrl || "";
                       return `
                     <div style="padding:8px 9px;border:1px solid rgba(255,255,255,0.08);border-radius:8px;background:rgba(255,255,255,0.04)">
                       <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:600;color:#ffffff;margin-bottom:4px;gap:6px">
                         <span>${ig.order ? `${ig.order}. ` : ""}${igTitle}</span>
                         ${
                           ig.scene360
                             ? `<button type="button" onclick="window.__openVr360Modal('https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=${ig.scene360}', '${igTitle.replace(/'/g, "\\'")}')" style="background:#059669;color:#fff;border:none;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:600;cursor:pointer;white-space:nowrap">360°</button>`
                             : ""
                         }
                       </div>
                       ${
                         igAudio
                           ? `<audio controls preload="none" style="width:100%;height:28px;margin-bottom:3px"><source src="${igAudio}" type="audio/mpeg"></audio>`
                           : ""
                       }
                       ${
                         ig.summaryVn
                           ? `<details style="font-size:11px;color:#d4d4d8;margin-top:3px">
                                <summary style="cursor:pointer;color:#6ee7b7;font-weight:600"><i class="fa-solid fa-book-open"></i> Đọc nội dung thuyết minh</summary>
                                <div style="margin-top:5px;white-space:pre-line;line-height:1.5;background:rgba(0,0,0,0.35);padding:7px 8px;border-radius:6px">${ig.summaryVn}</div>
                              </details>`
                           : ""
                       }
                     </div>`;
                     })
                     .join("")}
                 </div>
               </details>`
            : ""
        }
      </div>
    `
      : "";

    const digitalResHtml = poi.digitalResources
      ? `
      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-globe"></i>
          <span>Tài nguyên Số &amp; Tư liệu 3D</span>
        </div>
        <div class="survey-block-content">
          <button type="button" onclick="window.__toggleMasterMapOverlay('${poi.id}')"
                  style="width:100%;padding:9px 12px;margin-bottom:10px;border:1px solid rgba(5,150,105,0.3);border-radius:10px;background:#ecfdf5;color:#065f46;font-weight:600;font-size:12px;cursor:pointer">
            <i class="fa-solid fa-layer-group"></i> Bật / Tắt Bản đồ Vẽ Làng Sen (Ground Overlay)
          </button>
          ${starGlobalHtml}
          ${(poi.digitalResources.items || [])
            .map(
              (item) => `
            <div style="padding:9px 10px;border:1px solid rgba(24,24,27,0.08);border-radius:10px;background:#f4f5f6;margin-bottom:6px">
              <div style="font-size:12px;font-weight:700;color:#09090b">${item.category}</div>
              <div style="font-size:11px;color:#52525b;margin:2px 0 6px">${item.description}</div>
              <div style="display:flex;flex-wrap:wrap;gap:5px">
                ${(item.links || [])
                  .map(
                    (lnk) =>
                      `<a href="${lnk.url}" target="_blank" rel="noopener" style="font-size:11px;font-weight:600;background:#fff;color:#065f46;border:1px solid rgba(24,24,27,0.1);padding:3px 9px;border-radius:999px;text-decoration:none"><i class="fa-solid fa-up-right-from-square"></i> ${lnk.label}</a>`
                  )
                  .join("")}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `
      : "";

    const bodyEl = document.getElementById("drawerBodyContent");
    bodyEl.innerHTML = `
      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-draw-polygon"></i>
          <span>Sơ đồ Phân khu &amp; ${(poi.subLandmarks || []).length} Địa danh thành phần</span>
        </div>
        <div class="survey-block-content">
          <div style="font-size:12px;margin-bottom:10px;color:#3f3f46">
            <strong>Quy mô bảo vệ:</strong> ${poi.areaHa || "Quần thể di tích"}
          </div>
          <div style="font-size:11.5px;font-weight:700;color:#09090b;margin-bottom:6px">
            Các phân khu chính:
          </div>
          <div style="margin-bottom:12px">
            ${subZonesHtml}
          </div>
          <div style="font-size:11.5px;font-weight:700;color:#09090b;margin-bottom:7px">
            Điểm tham quan trong quần thể (${(poi.subLandmarks || []).length}):
          </div>
          <div class="sub-landmark-list">
            ${subLandmarksHtml}
          </div>
        </div>
      </div>

      ${tourRoutesHtml}
      ${digitalResHtml}

      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-book-open"></i>
          <span>Giá trị Văn hóa – Lịch sử</span>
        </div>
        <div class="survey-block-content">
          <div style="margin-bottom:10px">
            <strong style="color:#09090b">Kiến trúc &amp; Cảnh quan:</strong>
            <p style="margin-top:3px">${poi.tangibleValue}</p>
          </div>
          <div style="margin-bottom:10px">
            <strong style="color:#09090b">Di sản văn hóa phi vật thể:</strong>
            <p style="margin-top:3px">${poi.intangibleValue}</p>
          </div>
          <div>
            <strong style="color:#09090b">Câu chuyện lịch sử:</strong>
            <div class="story-quote">${poi.historicalStory}</div>
          </div>
        </div>
      </div>

      <!-- MỤC 3: THUỘC TÍNH DỮ LIỆU XÁC THỰC -->
      <div class="survey-block">
        <div class="survey-block-title">
          <i class="fa-solid fa-circle-info" style="color:#059669"></i>
          Thông tin Hành chính & Nguồn CSDL VHTTDL
        </div>
        <div class="survey-block-content">
          ${(() => {
            const realCsdl = csdlItem || exploreItems.find((it) => it.linkedDestinationId === poi.id);
            const addr = (realCsdl && realCsdl.address) || `${poi.address}, ${poi.commune}, ${poi.district}`;
            const unit = (realCsdl && (realCsdl.tenXaPhuong || realCsdl.district)) || poi.commune || poi.district;
            const latVal = realCsdl && realCsdl.coordValid ? realCsdl.lat : poi.lat;
            const lngVal = realCsdl && realCsdl.coordValid ? realCsdl.lng : poi.lng;
            return `
              <div class="info-kv"><span class="k">Đơn vị hành chính:</span><span class="v">${escHtml(unit)}</span></div>
              <div class="info-kv"><span class="k">Địa chỉ ghi nhận:</span><span class="v">${escHtml(addr)}</span></div>
              <div class="info-kv"><span class="k">Tọa độ bản đồ:</span><span class="v" style="font-family:monospace;color:#047857">${latVal.toFixed(5)}°N, ${lngVal.toFixed(5)}°E</span></div>
              ${realCsdl && realCsdl.tenLoai ? `<div class="info-kv"><span class="k">Phân loại CSDL:</span><span class="v">${escHtml(realCsdl.tenLoai)}</span></div>` : ""}
              ${realCsdl && realCsdl.tenTrangThai ? `<div class="info-kv"><span class="k">Trạng thái:</span><span class="v">${escHtml(realCsdl.tenTrangThai)}</span></div>` : ""}
              ${realCsdl && realCsdl.donViQuanLy ? `<div class="info-kv"><span class="k">Đơn vị quản lý:</span><span class="v">${escHtml(realCsdl.donViQuanLy)}</span></div>` : ""}
              ${poi.id === "NA-T1-001" && poi.openingHours ? `<div class="info-kv"><span class="k">Giờ mở cửa:</span><span class="v">${escHtml(poi.openingHours)}</span></div>` : ""}
              ${poi.id === "NA-T1-001" && poi.website ? `<div class="info-kv"><span class="k">Trang chính thức:</span><span class="v"><a href="${escHtml(poi.website)}" target="_blank" rel="noopener">${escHtml(poi.website)}</a></span></div>` : ""}
              <div class="info-kv"><span class="k">Nguồn dữ liệu:</span><span class="v"><a href="https://csdlvhttdl.nghean.gov.vn/ban-do" target="_blank" rel="noopener">csdlvhttdl.nghean.gov.vn/ban-do</a></span></div>
            `;
          })()}
        </div>
      </div>
    `;

    document.getElementById("poiDetailDrawer").classList.add("open");

    const btnVr = document.getElementById("btnDrawerVrVisit");
    const lblVr = document.getElementById("drawerVrBtnLabel");
    if (lblVr) lblVr.textContent = "Tham quan 360°";
    if (btnVr) {
      btnVr.onclick = () => {
        const realCsdl = csdlItem || exploreItems.find((it) => it.linkedDestinationId === poi.id);
        if (realCsdl && window.NGHE_AN_VR360_STUDIO) {
          window.NGHE_AN_VR360_STUDIO.openForItem(realCsdl, "vr360");
        } else if (poi.starGlobal3D) {
          window.__openVr360Modal(
            poi.starGlobal3D.defaultStartUrl || "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_flycam-view_(1)",
            poi.name
          );
        }
      };
    }

    document.getElementById("btnDrawerRouteTo").onclick = () => {
      const realCsdl = csdlItem || exploreItems.find((it) => it.linkedDestinationId === poi.id && it.coordValid);
      if (realCsdl) {
        routeToExploreItem(realCsdl);
        return;
      }
      switchModuleTab("tabRouting");
      const endSel = document.getElementById("routeEndSelect");
      hydrateSelectOption(endSel, poi.id, `${poi.name} (${poi.district})`);
      endSel.value = poi.id;
      calculateOptimalRoute();
    };

    document.getElementById("btnDrawerAudio").onclick = () => {
      speakPoiStory(poi);
    };
  }

  function speakPoiStory(poi) {
    if (!("speechSynthesis" in window)) {
      alert("Trình duyệt của bạn không hỗ trợ phát giọng nói TTS.");
      return;
    }
    window.speechSynthesis.cancel();
    const text = `Chào mừng quý khách đến với ${poi.name}, thuộc ${poi.district}, tỉnh Nghệ An. ${poi.tangibleValue || ""} ${poi.historicalStory || ""}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "vi-VN";
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  }

  // =========================================================================
  // 4. CHỈ ĐƯỜNG ĐƯỜNG BỘ THỰC TẾ (OSRM LIVE ROUTING)
  // =========================================================================
  function initRoutingModule() {
    const startSel = document.getElementById("routeStartSelect");
    const endSel = document.getElementById("routeEndSelect");
    if (!startSel || !endSel) return;

    const prevStart = startSel.value;
    const prevEnd = endSel.value;
    const mapped = exploreItems.filter((it) => it.coordValid);

    const groupsHtml = [1, 2, 3, 4]
      .map((catId) => {
        const meta = CSDL_CAT_STYLE[catId];
        const rows = mapped.filter((it) => it.phanLoai === catId);
        if (!rows.length) return "";
        const opts = rows
          .map(
            (it) =>
              `<option value="${escHtml(it.uid)}">${escHtml(it.name)} (${escHtml(it.tenXaPhuong || it.district)})</option>`
          )
          .join("");
        return `<optgroup label="${escHtml(meta.label)} (${rows.length} điểm GPS)">${opts}</optgroup>`;
      })
      .join("");

    const customOptHtml = state.customRouteStart
      ? `<option value="${escHtml(state.customRouteStart.id)}">[Tùy chọn] ${escHtml(state.customRouteStart.name)}</option>`
      : "";

    startSel.innerHTML = customOptHtml + groupsHtml;
    endSel.innerHTML = groupsHtml;

    const defaultEnd =
      mapped.find((it) => it.linkedDestinationId === "NA-T1-001") ||
      mapped[1] ||
      mapped[0];
    const defaultStart =
      mapped.find((it) => it.uid !== (defaultEnd && defaultEnd.uid) && /Bảo tàng|Quang Trung|Thành cổ|Quảng trường/i.test(it.name)) ||
      mapped.find((it) => it.uid !== (defaultEnd && defaultEnd.uid)) ||
      mapped[0];

    if (prevStart && Array.from(startSel.options).some((o) => o.value === prevStart)) {
      startSel.value = prevStart;
    } else if (defaultStart) {
      startSel.value = defaultStart.uid;
    }

    if (prevEnd && Array.from(endSel.options).some((o) => o.value === prevEnd)) {
      endSel.value = prevEnd;
    } else if (defaultEnd) {
      endSel.value = defaultEnd.uid;
    }

    if (startSel.dataset.bound === "1") return;
    startSel.dataset.bound = "1";

    document.getElementById("btnCalculateRoute")?.addEventListener("click", calculateOptimalRoute);
    document.getElementById("btnClearRoute")?.addEventListener("click", () => {
      mapLayerGroups.ROUTING_PATH.clearLayers();
      const box = document.getElementById("routingResultContainer");
      if (box) box.style.display = "none";
    });

    document.getElementById("btnUseGpsRouteStart")?.addEventListener("click", () => {
      if (!("geolocation" in navigator)) {
        alert("Trình duyệt không hỗ trợ định vị GPS.");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          state.customRouteStart = {
            id: "CUSTOM_GPS",
            name: `Vị trí GPS của bạn (${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E)`,
            lat,
            lng,
            district: "GPS thiết bị"
          };
          hydrateSelectOption(startSel, "CUSTOM_GPS", `[GPS] ${state.customRouteStart.name}`);
          startSel.value = "CUSTOM_GPS";
        },
        () => {
          alert("Không lấy được tọa độ GPS từ trình duyệt. Vui lòng chọn một điểm trên bản đồ hoặc chọn trong danh sách.");
        },
        { timeout: 8000 }
      );
    });

    const pickBtn = document.getElementById("btnPickRouteStart");
    pickBtn?.addEventListener("click", () => {
      state.pickingRouteStartMode = !state.pickingRouteStartMode;
      pickBtn.classList.toggle("active", state.pickingRouteStartMode);
    });
  }

  function findNodeById(id) {
    if (
      state.customRouteStart &&
      (id === "CUSTOM_GPS" || id === "CUSTOM_MAP") &&
      state.customRouteStart.id === id
    ) {
      return state.customRouteStart;
    }
    const csdl = exploreItems.find((it) => it.uid === id && it.coordValid);
    if (csdl) {
      return {
        id: csdl.uid,
        name: csdl.name,
        lat: csdl.lat,
        lng: csdl.lng,
        district: csdl.tenXaPhuong || csdl.district
      };
    }
    const linked = exploreItems.find((it) => it.linkedDestinationId === id && it.coordValid);
    if (linked) {
      return {
        id: linked.uid,
        name: linked.name,
        lat: linked.lat,
        lng: linked.lng,
        district: linked.tenXaPhuong || linked.district
      };
    }
    const verifiedPoi = DATA.destinations.find(
      (d) => d.id === id && (d.id === "NA-T1-001" || (d.boundarySource && d.boundarySource !== "ESTIMATED"))
    );
    if (!verifiedPoi) return null;
    return {
      id: verifiedPoi.id,
      name: verifiedPoi.name,
      lat: verifiedPoi.lat,
      lng: verifiedPoi.lng,
      district: verifiedPoi.district
    };
  }

  async function calculateOptimalRoute() {
    const startId = document.getElementById("routeStartSelect")?.value;
    const endId = document.getElementById("routeEndSelect")?.value;
    const startNode = findNodeById(startId);
    const endNode = findNodeById(endId);

    if (!startNode || !endNode) return;
    if (startId === endId) {
      alert("Điểm xuất phát và Điểm đến trùng nhau. Vui lòng chọn 2 điểm khác nhau!");
      return;
    }

    mapLayerGroups.ROUTING_PATH.clearLayers();
    const resBox = document.getElementById("routingResultContainer");
    const stepsEl = document.getElementById("routingStepsList");
    const distEl = document.getElementById("metricDistance");
    const durEl = document.getElementById("metricDuration");
    const latEl = document.getElementById("metricLatency");

    let routeCoords = [];
    let distanceKm = 0;
    let durationMin = 0;
    let steps = [];
    let latencyMs = 0;
    let errorMsg = "";

    const t0 = performance.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const url = `https://router.project-osrm.org/route/v1/driving/${startNode.lng},${startNode.lat};${endNode.lng},${endNode.lat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      latencyMs = Math.round(performance.now() - t0);
      const json = await res.json();

      if (json.code === "Ok" && json.routes && json.routes.length > 0) {
        const r = json.routes[0];
        routeCoords = r.geometry.coordinates.map((c) => [c[1], c[0]]);
        distanceKm = r.distance / 1000;
        durationMin = Math.round(r.duration / 60);
        steps = (r.legs[0]?.steps || []).slice(0, 10).map((s, idx) => ({
          label: s.name ? `Đi theo ${s.name}` : `Chặng di chuyển ${idx + 1}`,
          dist: `${(s.distance / 1000).toFixed(1)} km`
        }));
      } else {
        errorMsg = "Máy chủ OSRM không tìm thấy tuyến đường bộ phù hợp giữa hai điểm này.";
      }
    } catch (_) {
      latencyMs = Math.round(performance.now() - t0);
      errorMsg = "Không kết nối được dịch vụ định tuyến đường bộ thực tế (OSRM). Vui lòng thử lại khi có mạng.";
    }

    if (routeCoords.length === 0) {
      if (resBox) resBox.style.display = "block";
      if (distEl) distEl.textContent = "—";
      if (durEl) durEl.textContent = "—";
      if (latEl) latEl.textContent = "Lỗi OSRM";
      if (stepsEl) {
        stepsEl.innerHTML = `<div class="step-item is-error">${escHtml(errorMsg)}</div>`;
      }
      return;
    }

    const routeLine = L.polyline(routeCoords, {
      color: "#059669",
      weight: 5,
      opacity: 0.92
    }).addTo(mapLayerGroups.ROUTING_PATH);

    L.circleMarker([startNode.lat, startNode.lng], {
      radius: 8,
      fillColor: "#059669",
      color: "#ffffff",
      weight: 3,
      fillOpacity: 1
    })
      .bindTooltip(`Xuất phát: ${startNode.name}`, { permanent: false, direction: "top" })
      .addTo(mapLayerGroups.ROUTING_PATH);

    L.circleMarker([endNode.lat, endNode.lng], {
      radius: 8,
      fillColor: "#dc2626",
      color: "#ffffff",
      weight: 3,
      fillOpacity: 1
    })
      .bindTooltip(`Đích đến: ${endNode.name}`, { permanent: false, direction: "top" })
      .addTo(mapLayerGroups.ROUTING_PATH);

    map.fitBounds(routeLine.getBounds(), { padding: [60, 60] });

    if (resBox) resBox.style.display = "block";
    if (distEl) distEl.textContent = `${distanceKm.toFixed(1)} km`;
    if (durEl) durEl.textContent = `${durationMin} phút`;
    if (latEl) latEl.textContent = `${latencyMs} ms`;

    if (stepsEl) {
      stepsEl.innerHTML = steps
        .map(
          (st, i) => `
          <div class="step-item">
            <span><strong>${i + 1}.</strong> ${escHtml(st.label)}</span>
            <span class="step-dist">${escHtml(st.dist)}</span>
          </div>
        `
        )
        .join("");
    }
  }

  window.__openPoi = function (id) {
    openExploreItemDrawer(id, true);
  };

  window.__filterByCommune = function (communeName) {
    const distSel = document.getElementById("filterDistrictSelect");
    if (distSel && Array.from(distSel.options).some((o) => o.value === communeName)) {
      distSel.value = communeName;
      distSel.dispatchEvent(new Event("change"));
      switchModuleTab("tabLayers");
      const pts = exploreItems.filter(
        (it) => it.coordValid && (it.tenXaPhuong === communeName || it.district === communeName)
      );
      if (pts.length > 0 && map) {
        const bounds = L.latLngBounds(pts.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
      }
    }
  };

  // =========================================================================
  // 5. THỐNG KÊ DỮ LIỆU THỰC CSDL VHTTDL NGHỆ AN
  // =========================================================================
  function renderSpatialAnalytics() {
    const allItems = exploreItems;
    const total = allItems.length || 1;
    const mappedCount = allItems.filter((it) => it.coordValid).length;
    const communeSet = new Set(
      allItems.map((it) => it.tenXaPhuong || it.district).filter((n) => n && n !== "Tỉnh Nghệ An")
    );

    const kpiTotalEl = document.getElementById("analyticsKpiTotal");
    const kpiGpsEl = document.getElementById("analyticsKpiGps");
    const kpiCommunesEl = document.getElementById("analyticsKpiCommunes");
    if (kpiTotalEl) kpiTotalEl.textContent = String(allItems.length);
    if (kpiGpsEl) kpiGpsEl.textContent = String(mappedCount);
    if (kpiCommunesEl) kpiCommunesEl.textContent = String(communeSet.size);

    const catEl = document.getElementById("analyticsCategoryBars");
    if (catEl) {
      catEl.innerHTML = [1, 2, 3, 4]
        .map((catId) => {
          const meta = CSDL_CAT_STYLE[catId];
          const rows = allItems.filter((it) => it.phanLoai === catId);
          const count = rows.length;
          const gpsCount = rows.filter((it) => it.coordValid).length;
          const pct = Math.round((count / total) * 100);
          return `
            <div class="stat-bar-row">
              <div class="stat-bar-label">
                <span>${escHtml(meta.label)}</span>
                <span>${count} (${gpsCount} GPS • ${pct}%)</span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${Math.max(pct, 2)}%;background:${meta.color}"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    const typeEl = document.getElementById("analyticsHeritageBreakdown");
    if (typeEl) {
      const gpsPct = Math.round((mappedCount / total) * 100);
      const gpsRow = `
        <div class="stat-bar-row gps-highlight">
          <div class="stat-bar-label">
            <span><strong>Tỷ lệ tọa độ GPS xác thực</strong></span>
            <span><strong>${mappedCount}/${allItems.length} (${gpsPct}%)</strong></span>
          </div>
          <div class="stat-bar-track">
            <div class="stat-bar-fill" style="width:${gpsPct}%;background:#059669"></div>
          </div>
        </div>
      `;

      const byType = new Map();
      allItems.forEach((it) => {
        const key = it.tenLoai || "Chưa gắn loại hình chi tiết";
        byType.set(key, (byType.get(key) || 0) + 1);
      });
      const sortedTypes = Array.from(byType.entries()).sort((a, b) => b[1] - a[1]);
      const topTypes = sortedTypes.slice(0, 7);
      const otherCount = sortedTypes.slice(7).reduce((sum, [, c]) => sum + c, 0);
      if (otherCount > 0) topTypes.push(["Nhóm loại hình khác", otherCount]);

      const typeColors = ["#b45309", "#059669", "#1d4ed8", "#7c3aed", "#9333ea", "#0f766e", "#52525b", "#71717a"];
      const typesHtml = topTypes
        .map(([label, count], idx) => {
          const pct = Math.round((count / total) * 100);
          return `
            <div class="stat-bar-row">
              <div class="stat-bar-label">
                <span>${escHtml(label)}</span>
                <span>${count} (${pct}%)</span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${Math.max(pct, 2)}%;background:${typeColors[idx % typeColors.length]}"></div>
              </div>
            </div>
          `;
        })
        .join("");

      typeEl.innerHTML = gpsRow + typesHtml;
    }

    const communeEl = document.getElementById("analyticsTopCommunes");
    if (communeEl) {
      const byCommune = new Map();
      allItems.forEach((it) => {
        const name = it.tenXaPhuong || it.district;
        if (!name || name === "Tỉnh Nghệ An") return;
        const cur = byCommune.get(name) || { name, total: 0, tourism: 0, heritage: 0, gps: 0 };
        cur.total += 1;
        if (it.phanLoai === 1) cur.tourism += 1;
        if (it.phanLoai === 2) cur.heritage += 1;
        if (it.coordValid) cur.gps += 1;
        byCommune.set(name, cur);
      });

      const topCommunes = Array.from(byCommune.values())
        .sort((a, b) => b.total - a.total || b.gps - a.gps || a.name.localeCompare(b.name, "vi"))
        .slice(0, 10);

      communeEl.innerHTML = topCommunes
        .map(
          (c, idx) => `
          <div class="poi-item" onclick="window.__filterByCommune('${c.name.replace(/'/g, "\\'")}')">
            <div class="poi-item-header">
              <div class="poi-name">#${idx + 1}. ${escHtml(c.name)}</div>
              <span class="mini-badge tone-cat-1">${c.total} hồ sơ</span>
            </div>
            <div class="poi-meta" style="margin-bottom:0">
              <span>${c.tourism} du lịch</span>
              <span>• ${c.heritage} di sản</span>
              <span>• ${c.gps} có GPS</span>
            </div>
          </div>
        `
        )
        .join("");
    }
  }

  // =========================================================================
  // 7. SỰ KIỆN GIAO DIỆN & ĐIỀU KHIỂN
  // =========================================================================
  function switchModuleTab(tabId) {
    document.querySelectorAll(".module-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-target") === tabId);
    });
    document.querySelectorAll(".module-content").forEach((pane) => {
      pane.classList.toggle("active", pane.id === tabId);
    });
  }

  function syncCategoryUi(catVal) {
    state.selectedCategory = catVal || "ALL";
    const sel = document.getElementById("filterCategorySelect");
    if (sel) sel.value = state.selectedCategory;
    document.querySelectorAll("[data-cat-chip]").forEach((chip) => {
      chip.classList.toggle("active", chip.getAttribute("data-cat-chip") === state.selectedCategory);
    });
  }

  function initControlsAndFilters() {
    document.querySelectorAll(".module-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchModuleTab(btn.getAttribute("data-target"));
      });
    });

    populateDistrictFilterOptions();
    const distSel = document.getElementById("filterDistrictSelect");

    const searchInputEl = document.getElementById("searchPoiInput");
    const clearSearchBtn = document.getElementById("btnClearSearch");
    const syncClearBtn = () => {
      if (clearSearchBtn) clearSearchBtn.classList.toggle("visible", Boolean(searchInputEl.value.trim()));
    };
    searchInputEl.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      syncClearBtn();
      if (!state.searchQuery.trim()) {
        state.manualZonedPoiId = null;
        clearComplexZoning();
      }
      applyFiltersAndRefresh();
    });
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener("click", () => {
        searchInputEl.value = "";
        state.searchQuery = "";
        state.manualZonedPoiId = null;
        syncClearBtn();
        clearComplexZoning();
        applyFiltersAndRefresh();
        searchInputEl.focus();
      });
    }

    const sidebarToggleBtn = document.getElementById("btnToggleSidebar");
    const sidebarEl = document.querySelector(".gis-sidebar");
    if (sidebarToggleBtn && sidebarEl) {
      sidebarToggleBtn.addEventListener("click", () => {
        const collapsed = sidebarEl.classList.toggle("collapsed");
        sidebarToggleBtn.classList.toggle("is-collapsed", collapsed);
        document.body.classList.toggle("sidebar-collapsed", collapsed);
        setTimeout(() => {
          if (map) map.invalidateSize({ animate: true });
        }, 360);
      });
    }

    searchInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const filtered = getFilteredExploreItems();
        if (filtered.length > 0) {
          openExploreItemDrawer(filtered[0].uid, true);
        }
      }
    });

    distSel.addEventListener("change", (e) => {
      state.selectedDistrict = e.target.value;
      applyFiltersAndRefresh();
    });

    document.getElementById("filterCategorySelect").addEventListener("change", (e) => {
      syncCategoryUi(e.target.value);
      applyFiltersAndRefresh();
    });

    document.querySelectorAll("[data-cat-chip]").forEach((chip) => {
      chip.addEventListener("click", () => {
        syncCategoryUi(chip.getAttribute("data-cat-chip") || "ALL");
        applyFiltersAndRefresh();
      });
    });

    // 4 nút tròn bật/tắt nhanh lớp bản đồ (Điểm du lịch / Di sản / Lễ hội / Sự kiện) kiểu CSDL VHTTDL
    document.querySelectorAll("[data-layer-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-layer-toggle");
        const group = mapLayerGroups[key];
        if (!group) return;
        const nextVisible = !(state.layerVisibility[key] !== false);
        state.layerVisibility[key] = nextVisible;
        btn.classList.toggle("active", nextVisible);
        if (nextVisible) {
          map.addLayer(group);
        } else {
          map.removeLayer(group);
        }
        const baseLabel = btn.getAttribute("data-label") || "";
        const curCount = (btn.getAttribute("data-tooltip") || "").match(/\((\d+)\)/)?.[1] || "";
        btn.setAttribute("data-tooltip", `${baseLabel}${curCount ? ` (${curCount})` : ""} • ${nextVisible ? "Đang bật" : "Đã ẩn"}`);
      });
    });

    document.getElementById("chkOnlyFeatured")?.addEventListener("change", (e) => {
      state.onlyFeatured = Boolean(e.target.checked);
      applyFiltersAndRefresh();
    });

    document.getElementById("chkOnlyVr360")?.addEventListener("change", (e) => {
      state.onlyVr360 = Boolean(e.target.checked);
      applyFiltersAndRefresh();
    });

    document.getElementById("btnOpenVr360Gallery")?.addEventListener("click", () => {
      window.NGHE_AN_VR360_STUDIO?.openGalleryModal((tour) => {
        if (Number.isFinite(tour.lat) && Number.isFinite(tour.lng) && map) {
          map.flyTo([tour.lat, tour.lng], 15, { duration: 0.8 });
        }
      });
    });

    const basemapMenuBtn = document.getElementById("btnToggleBasemapMenu");
    const basemapPopover = document.getElementById("csdlBasemapPopover");
    if (basemapMenuBtn && basemapPopover) {
      basemapMenuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        basemapPopover.classList.toggle("open");
      });
      basemapPopover.addEventListener("click", (e) => e.stopPropagation());
      document.addEventListener("click", () => {
        basemapPopover.classList.remove("open");
      });
    }

    document.querySelectorAll(".csdl-basemap-opt").forEach((chip) => {
      chip.addEventListener("click", () => {
        const bm = chip.getAttribute("data-basemap");
        if (bm === currentBaseMap || !baseTileLayers[bm]) return;
        map.removeLayer(baseTileLayers[currentBaseMap]);
        baseTileLayers[bm].addTo(map);
        currentBaseMap = bm;
        document.querySelectorAll(".csdl-basemap-opt").forEach((c) => {
          c.classList.toggle("active", c.getAttribute("data-basemap") === bm);
        });
      });
    });

    document.getElementById("btnResetMapView").addEventListener("click", () => {
      state.manualZonedPoiId = null;
      clearComplexZoning();
      hideCsdlInfoCard(true);
      document.getElementById("poiDetailDrawer").classList.remove("open");
      document.body.classList.remove("drawer-open");
      fitProvinceOverview(true);
    });

    document.getElementById("btnCloseDrawer").addEventListener("click", () => {
      document.getElementById("poiDetailDrawer").classList.remove("open");
      document.body.classList.remove("drawer-open");
      window.speechSynthesis?.cancel();
    });

    const syncBtn = document.getElementById("btnSyncCsdlApi");
    if (syncBtn) {
      syncBtn.addEventListener("click", async () => {
        const icon = syncBtn.querySelector("i");
        const label = syncBtn.querySelector("span");
        syncBtn.disabled = true;
        if (icon) icon.classList.add("fa-spin");
        if (label) label.textContent = "Đang tải...";
        try {
          const syncRes = await fetch("/api/csdl-vhttdl/sync", { method: "POST" });
          const syncJson = await syncRes.json();
          if (!syncRes.ok || !syncJson.ok) {
            throw new Error(syncJson.error || `HTTP ${syncRes.status}`);
          }
          const getRes = await fetch("/api/csdl-vhttdl");
          const getJson = await getRes.json();
          if (getJson.ok && getJson.data) {
            CSDL_DATA = getJson.data;
            window.CSDL_VHTTDL_DATA = CSDL_DATA;
            buildUnifiedExploreCatalog();
            initRoutingModule();
            renderAllLayers();
            renderSidebarPoiList();
            renderSpatialAnalytics();
          }
          if (label) {
            label.textContent = `${syncJson.stats?.total || exploreItems.length} điểm`;
          }
          setTimeout(() => {
            if (label) label.textContent = "Đồng bộ";
          }, 3000);
        } catch (err) {
          alert("Không thể đồng bộ live API (cần chạy qua node server.js & có internet): " + err.message);
          if (label) label.textContent = "Đồng bộ";
        } finally {
          syncBtn.disabled = false;
          if (icon) icon.classList.remove("fa-spin");
        }
      });
    }
  }
})();
