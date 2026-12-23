/**
 * ============================================================================
 * TRANG QUẢN TRỊ DỮ LIỆU (ADMIN PORTAL) — BẢN ĐỒ SỐ DU LỊCH NGHỆ AN
 * Quản lý Thêm / Sửa / Xóa Điểm đến, Địa danh thành phần, Dịch vụ tiện ích
 * và Đồng bộ trực tiếp với CSDL PostgreSQL 18 (`nghe_an_smart_map`)
 * Tích hợp Bản đồ số Leaflet: Chấm tọa độ GPS & Vẽ Đa giác bám mép đường thực tế
 * ============================================================================
 */

(function () {
  'use strict';

  // 1. KIỂM TRA PHÂN QUYỀN ADMIN
  try {
    const rawUser = localStorage.getItem('NGHE_AN_MAP_USER');
    if (rawUser) {
      const userObj = JSON.parse(rawUser);
      if (userObj && userObj.role && userObj.role !== 'ADMIN') {
        alert('Tài khoản Khách du lịch không có quyền truy cập Trang Quản trị Dữ liệu (Admin). Hệ thống sẽ chuyển về Bản đồ Du lịch.');
        window.location.href = 'chi-muc.html';
        return;
      }
    }
  } catch (e) {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }

  let GIS = window.NGHE_AN_GIS_DATA;
  let isPostgresOnline = false;

  // Trạng thái bản đồ tương tác trong Admin
  let adminDrawMap = null;
  let adminOsmLayer = null;
  let adminSatLayer = null;
  let adminCenterMarker = null;
  let adminPolygon = null;
  let adminVertexMarkersLayer = null;
  let activeDrawMode = 'NONE'; // 'NONE' | 'PICK_CENTER' | 'DRAW_POLYGON'
  let drawnVertices = [];

  const CATEGORY_NAMES = {
    DI_TICH: 'Di tích & Danh thắng',
    LE_HOI: 'Lễ hội truyền thống',
    LANG_NGHE: 'Làng nghề truyền thống',
    NGHE_THUAT: 'Nghệ thuật dân gian',
    SINH_THAI: 'Sinh thái & Biển đảo',
    CONG_DONG: 'Du lịch Cộng đồng'
  };

  const SERVICE_NAMES = {
    KHACH_SAN: 'Khách sạn / Lưu trú',
    NHA_HANG: 'Nhà hàng / Ẩm thực',
    TRAM_Y_TE: 'Bệnh viện / Y tế',
    ATM: 'ATM / Ngân hàng',
    TRAM_XANG: 'Trạm xăng / Sạc điện',
    DAC_SAN: 'Mua sắm Đặc sản'
  };

  function showToast(msg, isError) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.style.display = 'block';
    toast.style.background = isError ? '#e11d48' : '#0f172a';
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-triangle-exclamation' : 'fa-circle-check'}" style="margin-right:6px"></i> ${msg}`;
    clearTimeout(window.__adminToastTimer);
    window.__adminToastTimer = setTimeout(() => {
      toast.style.display = 'none';
    }, 3500);
  }

  function saveLocalBackup() {
    try {
      localStorage.setItem('NGHE_AN_MAP_CUSTOM_DATA', JSON.stringify({
        destinations: GIS.destinations,
        auxiliaryServices: GIS.auxiliaryServices
      }));
    } catch (e) {
      console.warn('Không thể lưu dự phòng vào localStorage:', e);
    }
  }

  function loadLocalBackupIfNeeded() {
    try {
      const raw = localStorage.getItem('NGHE_AN_MAP_CUSTOM_DATA');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const kl = (parsed.destinations || []).find((d) => d.id === 'NA-T1-001');
      const kl03 = (kl?.subLandmarks || []).find((s) => s.code === 'KL_03');
      if (
        !kl ||
        Math.abs(Number(kl.lat) - 18.674738) > 0.0005 ||
        !kl03 ||
        String(kl03.lat) !== '18.67612235321699'
      ) {
        localStorage.removeItem('NGHE_AN_MAP_CUSTOM_DATA');
        return;
      }
      if (parsed && Array.isArray(parsed.destinations) && parsed.destinations.length > 0) {
        GIS.destinations = parsed.destinations;
      }
      if (parsed && Array.isArray(parsed.auxiliaryServices) && parsed.auxiliaryServices.length > 0) {
        GIS.auxiliaryServices = parsed.auxiliaryServices;
      }
    } catch (e) {
      console.warn(e);
    }
  }

  // 2. ĐỒNG BỘ DỮ LIỆU TỪ POSTGRESQL
  async function syncFromPostgres() {
    const badge = document.getElementById('pgAdminBadge');
    const alertBox = document.getElementById('adminPgStatusAlert');
    try {
      const statusRes = await fetch('/api/db-status');
      const statusData = await statusRes.json();

      if (statusData && statusData.config) {
        const hostEl = document.getElementById('pgHost');
        const portEl = document.getElementById('pgPort');
        const userEl = document.getElementById('pgUser');
        const dbEl = document.getElementById('pgDb');
        if (hostEl && statusData.config.host) hostEl.value = statusData.config.host;
        if (portEl && statusData.config.port) portEl.value = statusData.config.port;
        if (userEl && statusData.config.user) userEl.value = statusData.config.user;
        if (dbEl && statusData.config.database) dbEl.value = statusData.config.database;
      }

      if (statusData && statusData.ok && statusData.connected) {
        const dataRes = await fetch('/api/gis-data');
        const dataJson = await dataRes.json();
        if (dataJson && dataJson.ok && dataJson.data) {
          isPostgresOnline = true;
          GIS = dataJson.data;
          window.NGHE_AN_GIS_DATA = GIS;
          saveLocalBackup();

          const destCount = (statusData.counts && statusData.counts.gis_destinations) || (GIS.destinations || []).length;
          if (badge) {
            badge.style.background = 'rgba(16,185,129,0.2)';
            badge.style.color = '#34d399';
            badge.style.borderColor = 'rgba(16,185,129,0.45)';
            badge.innerHTML = `<i class="fa-solid fa-circle-check"></i> PostgreSQL Online (${destCount} điểm đến)`;
          }
          if (alertBox) {
            const c = statusData.counts || {};
            alertBox.style.background = '#ecfdf5';
            alertBox.style.borderColor = '#a7f3d0';
            alertBox.style.color = '#065f46';
            alertBox.innerHTML = `<strong><i class="fa-solid fa-circle-check"></i> Đã kết nối CSDL PostgreSQL + PostGIS:</strong> Database <code>${statusData.config.database}</code> tại <code>${statusData.config.host}:${statusData.config.port}</code> đang hoạt động (${c.gis_destinations || 20} quần thể điểm đến, ${c.gis_sub_landmarks || 68} địa danh con, <code>kim_lien_pois</code>: ${c.kim_lien_pois || 11} POI chuẩn v3.0, <code>kim_lien_routes</code>: ${c.kim_lien_routes || 4} tuyến lộ trình).`;
          }
          renderAllAdminViews();
          return;
        }
      }

      isPostgresOnline = false;
      loadLocalBackupIfNeeded();
      if (badge) {
        badge.style.background = 'rgba(245,158,11,0.2)';
        badge.style.color = '#fbbf24';
        badge.style.borderColor = 'rgba(245,158,11,0.4)';
        badge.innerHTML = `<i class="fa-solid fa-plug-circle-exclamation"></i> Chế độ Lưu cục bộ`;
      }
      if (alertBox) {
        alertBox.style.background = '#fffbeb';
        alertBox.style.borderColor = '#fde68a';
        alertBox.style.color = '#92400e';
        alertBox.innerHTML = `<strong><i class="fa-solid fa-circle-info"></i> Trạng thái:</strong> ${statusData.error || 'Chưa kết nối PostgreSQL'}. Dữ liệu chỉnh sửa vẫn được lưu đồng bộ cho trang Bản đồ Du khách.`;
      }
    } catch (err) {
      isPostgresOnline = false;
      loadLocalBackupIfNeeded();
      if (badge) {
        badge.style.background = 'rgba(245,158,11,0.2)';
        badge.style.color = '#fbbf24';
        badge.innerHTML = `<i class="fa-solid fa-database"></i> Đồng bộ Trình duyệt`;
      }
      if (alertBox) {
        alertBox.innerHTML = `Đang chạy chế độ đồng bộ trực tiếp trên trình duyệt (Để kết nối trực tiếp PostgreSQL, hãy mở qua địa chỉ <code>http://localhost:3000/admin.html</code>).`;
      }
    }
    renderAllAdminViews();
  }

  // 3. CẬP NHẬT THỐNG KÊ TỔNG QUAN
  function updateSummaryStats() {
    const dests = GIS.destinations || [];
    let totalZones = 0;
    let totalSubLandmarks = 0;
    dests.forEach(d => {
      const zones = d.subZones || d.sub_zones || [];
      const subs = d.subLandmarks || d.sub_landmarks || [];
      totalZones += zones.length;
      totalSubLandmarks += subs.length;
    });
    const services = GIS.auxiliaryServices || GIS.auxiliary_services || [];
    const trans = GIS.transportNodes || GIS.transport_nodes || [];
    const totalServices = services.length + trans.length;

    document.getElementById('statCountDestinations').textContent = dests.length;
    document.getElementById('statCountSubZones').textContent = totalZones;
    document.getElementById('statCountSubLandmarks').textContent = totalSubLandmarks;
    document.getElementById('statCountServices').textContent = totalServices;
  }

  // 4. BẢN ĐỒ TƯƠNG TÁC ĐỊNH VỊ GPS & VẼ ĐA GIÁC BÁM MÉP ĐƯỜNG
  function computePolygonAreaHa(coords) {
    if (!Array.isArray(coords) || coords.length < 3) return 0;
    const radius = 6378137;
    let area = 0;
    for (let i = 0; i < coords.length; i++) {
      const j = (i + 1) % coords.length;
      const lat1 = (coords[i][0] * Math.PI) / 180;
      const lat2 = (coords[j][0] * Math.PI) / 180;
      const lon1 = (coords[i][1] * Math.PI) / 180;
      const lon2 = (coords[j][1] * Math.PI) / 180;
      area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
    }
    area = Math.abs((area * radius * radius) / 2.0);
    return (area / 10000).toFixed(1); // ha
  }

  function initAdminDrawMap() {
    const mapEl = document.getElementById('adminDrawMap');
    if (!mapEl || adminDrawMap) return;

    adminDrawMap = L.map('adminDrawMap', {
      center: [18.6584, 105.6953], // Mặc định TP. Vinh
      zoom: 14,
      zoomControl: true
    });

    adminOsmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(adminDrawMap);

    adminSatLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, attribution: '&copy; Esri World Imagery' }
    );

    adminVertexMarkersLayer = L.layerGroup().addTo(adminDrawMap);

    // Chuyển lớp bản đồ
    document.getElementById('btnAdminLayerOsm')?.addEventListener('click', () => {
      if (adminDrawMap.hasLayer(adminSatLayer)) adminDrawMap.removeLayer(adminSatLayer);
      adminOsmLayer.addTo(adminDrawMap);
    });

    document.getElementById('btnAdminLayerSat')?.addEventListener('click', () => {
      if (adminDrawMap.hasLayer(adminOsmLayer)) adminDrawMap.removeLayer(adminOsmLayer);
      adminSatLayer.addTo(adminDrawMap);
    });

    // Bắt sự kiện Click trên bản đồ
    adminDrawMap.on('click', (e) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));

      if (activeDrawMode === 'PICK_CENTER') {
        document.getElementById('destLatInput').value = lat;
        document.getElementById('destLngInput').value = lng;
        placeAdminCenterMarker(lat, lng);
        setDrawMode('NONE');
        showToast(`Đã lấy tọa độ tâm: ${lat}°N, ${lng}°E`);
      } else if (activeDrawMode === 'DRAW_POLYGON') {
        drawnVertices.push([lat, lng]);
        updateAdminPolyView();
      }
    });

    // Các nút điều khiển vẽ
    document.getElementById('btnAdminPickCenter')?.addEventListener('click', () => {
      setDrawMode(activeDrawMode === 'PICK_CENTER' ? 'NONE' : 'PICK_CENTER');
    });

    document.getElementById('btnAdminStartDrawPoly')?.addEventListener('click', () => {
      setDrawMode(activeDrawMode === 'DRAW_POLYGON' ? 'NONE' : 'DRAW_POLYGON');
    });

    document.getElementById('btnAdminUndoPoly')?.addEventListener('click', () => {
      if (drawnVertices.length > 0) {
        drawnVertices.pop();
        updateAdminPolyView();
        showToast('Đã xóa đỉnh vừa vẽ!');
      }
    });

    document.getElementById('btnAdminClearPoly')?.addEventListener('click', () => {
      drawnVertices = [];
      updateAdminPolyView();
      document.getElementById('destBoundaryJsonInput').value = '';
      showToast('Đã xóa toàn bộ đa giác vẽ lại!');
    });

    // Lấy ranh giới tự động từ OpenStreetMap (OSM)
    document.getElementById('btnAdminFetchOsmPoly')?.addEventListener('click', fetchOsmBoundaryPolygon);
  }

  function setDrawMode(mode) {
    activeDrawMode = mode;
    const btnPick = document.getElementById('btnAdminPickCenter');
    const btnDraw = document.getElementById('btnAdminStartDrawPoly');
    const statusEl = document.getElementById('adminPolyStatus');

    if (btnPick) btnPick.style.background = mode === 'PICK_CENTER' ? '#fde047' : '#ffffff';
    if (btnDraw) btnDraw.style.background = mode === 'DRAW_POLYGON' ? '#fda4af' : '#e0f2fe';

    if (statusEl) {
      if (mode === 'PICK_CENTER') {
        statusEl.innerHTML = `<strong style="color:#d97706"><i class="fa-solid fa-crosshairs"></i> Chế độ Chấm tâm:</strong> Click vào cổng hoặc trung tâm điểm đến trên bản đồ.`;
      } else if (mode === 'DRAW_POLYGON') {
        statusEl.innerHTML = `<strong style="color:#e11d48"><i class="fa-solid fa-pen-nib"></i> Chế độ Vẽ ranh giới:</strong> Click từng điểm dọc theo mép các tuyến đường bao quanh để tạo đa giác khép kín.`;
      } else {
        statusEl.innerHTML = `Sẵn sàng. Click bản đồ để vẽ ranh giới hoặc bấm 'Lấy ranh giới OSM tự động'.`;
      }
    }
  }

  function placeAdminCenterMarker(lat, lng) {
    if (!adminDrawMap) return;
    if (adminCenterMarker) {
      adminCenterMarker.setLatLng([lat, lng]);
    } else {
      adminCenterMarker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'admin-center-pin',
          html: `<div style="background:#e11d48;width:24px;height:24px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px"><i class="fa-solid fa-landmark"></i></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        })
      }).addTo(adminDrawMap);
    }
    adminDrawMap.panTo([lat, lng]);
  }

  function updateAdminPolyView() {
    if (!adminDrawMap) return;
    adminVertexMarkersLayer.clearLayers();
    if (adminPolygon) {
      adminDrawMap.removeLayer(adminPolygon);
      adminPolygon = null;
    }

    const countEl = document.getElementById('adminPolyVertexCount');
    if (countEl) countEl.textContent = drawnVertices.length;

    if (drawnVertices.length >= 2) {
      adminPolygon = L.polygon(drawnVertices, {
        color: '#e11d48',
        weight: 3,
        dashArray: '6, 6',
        fillColor: '#fda4af',
        fillOpacity: 0.25
      }).addTo(adminDrawMap);

      const areaHa = computePolygonAreaHa(drawnVertices);
      adminPolygon.bindTooltip(`Ranh giới đã vẽ: ~${areaHa} ha (${drawnVertices.length} đỉnh)`, { sticky: true });

      const areaInput = document.getElementById('destAreaInput');
      if (areaInput && (!areaInput.value || areaInput.value === '35 ha')) {
        areaInput.value = `${areaHa} ha`;
      }
    }

    // Hiển thị các chấm đỉnh trên đa giác
    drawnVertices.forEach((pt, idx) => {
      L.circleMarker(pt, {
        radius: 5,
        color: '#be123c',
        weight: 2,
        fillColor: '#ffffff',
        fillOpacity: 1
      })
        .bindTooltip(`Đỉnh #${idx + 1}`)
        .addTo(adminVertexMarkersLayer);
    });

    document.getElementById('destBoundaryJsonInput').value =
      drawnVertices.length >= 3 ? JSON.stringify(drawnVertices) : '';
  }

  // Tự động tìm nạp ranh giới đa giác từ OpenStreetMap Nominatim API
  async function fetchOsmBoundaryPolygon() {
    const name = document.getElementById('destNameInput').value.trim();
    const district = document.getElementById('destDistrictInput').value.trim() || 'Nghệ An';
    if (!name) {
      alert('Vui lòng nhập "Tên điểm đến" trước khi lấy ranh giới từ OpenStreetMap.');
      return;
    }

    const btn = document.getElementById('btnAdminFetchOsmPoly');
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang tìm trên OSM...`;

    try {
      const q = `${name}, ${district}, Nghệ An, Vietnam`;
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&polygon_geojson=1&limit=1`;
      const res = await fetch(url);
      const data = await res.json();

      if (data && data.length > 0 && data[0].geojson) {
        const geojson = data[0].geojson;
        let coords = [];
        if (geojson.type === 'Polygon') {
          coords = geojson.coordinates[0].map(pt => [pt[1], pt[0]]);
        } else if (geojson.type === 'MultiPolygon') {
          coords = geojson.coordinates[0][0].map(pt => [pt[1], pt[0]]);
        }

        if (coords.length >= 3) {
          drawnVertices = coords;
          updateAdminPolyView();
          if (adminPolygon) adminDrawMap.fitBounds(adminPolygon.getBounds());
          showToast(`Đã nạp đa giác ranh giới từ OpenStreetMap (${coords.length} đỉnh)!`);
          return;
        }
      }

      showToast('Không tìm thấy đường bao tự động trên OSM. Hãy click bản đồ để vẽ mép đường!', true);
    } catch (e) {
      showToast('Không thể kết nối dịch vụ OpenStreetMap. Hãy click bản đồ để vẽ mép đường!', true);
    } finally {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-down"></i> Lấy ranh giới OSM tự động`;
    }
  }

  // 5. TAB 1: QUẢN LÝ QUẦN THỂ ĐIỂM ĐẾN (THÊM / SỬA / XÓA)
  function renderDestinationsTable(keyword) {
    const tbody = document.getElementById('adminDestTableBody');
    if (!tbody) return;
    const kw = (keyword || '').trim().toLowerCase();

    const list = (GIS.destinations || []).filter(d => {
      if (!kw) return true;
      return (
        String(d.id || '').toLowerCase().includes(kw) ||
        String(d.name || '').toLowerCase().includes(kw) ||
        String(d.district || '').toLowerCase().includes(kw)
      );
    });

    tbody.innerHTML = list.map(d => {
      const subs = d.subLandmarks || d.sub_landmarks || [];
      const zones = d.subZones || d.sub_zones || [];
      const areaText = d.areaHa || d.area_scale || '35 ha';
      return `
        <tr>
          <td><code style="font-weight:700;color:#0284c7">${d.id}</code></td>
          <td>
            <div style="font-weight:700;color:#0f172a">${d.name}</div>
            <div style="font-size:11.5px;color:#64748b">${d.address || ''} — Quy mô: ${areaText}</div>
          </td>
          <td><span class="tag-pill" style="background:#e0f2fe;color:#0369a1">${CATEGORY_NAMES[d.category] || d.categoryLabel || d.category}</span></td>
          <td>${d.district || ''}</td>
          <td><code style="font-size:12px">${Number(d.lat).toFixed(4)}°N, ${Number(d.lng).toFixed(4)}°E</code></td>
          <td>
            <span class="tag-pill" style="background:#fef3c7;color:#b45309">${zones.length} phân khu / ${subs.length} điểm con</span>
          </td>
          <td>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn" style="padding:5px 9px;font-size:11.5px" onclick="window.adminEditDestination('${d.id}')">
                <i class="fa-solid fa-pen" style="color:#0284c7"></i> Sửa
              </button>
              <button type="button" class="btn" style="padding:5px 9px;font-size:11.5px" onclick="window.adminOpenSubLandmarks('${d.id}')">
                <i class="fa-solid fa-draw-polygon" style="color:#d97706"></i> Điểm con (${subs.length})
              </button>
              <button type="button" class="btn btn-danger" style="padding:5px 9px;font-size:11.5px" onclick="window.adminDeleteDestination('${d.id}')">
                <i class="fa-solid fa-trash"></i> Xóa
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function resetDestForm() {
    document.getElementById('destEditMode').value = 'CREATE';
    document.getElementById('destFormTitle').textContent = 'Thêm mới Quần thể Điểm đến vào Bản đồ số';
    const idInput = document.getElementById('destIdInput');
    idInput.readOnly = false;
    idInput.style.background = '#ffffff';
    idInput.value = `NA-T1-0${(GIS.destinations || []).length + 1}`;
    document.getElementById('destNameInput').value = '';
    document.getElementById('destNameEnInput').value = '';
    document.getElementById('destCategoryInput').value = 'DI_TICH';
    document.getElementById('destRouteInput').value = 'ROUTE_01';
    document.getElementById('destDistrictInput').value = '';
    document.getElementById('destLatInput').value = '';
    document.getElementById('destLngInput').value = '';
    document.getElementById('destAreaInput').value = '14 ha';
    document.getElementById('destAddressInput').value = '';
    document.getElementById('destHoursInput').value = '07:00 - 17:30';
    document.getElementById('destPriceInput').value = 'Miễn phí';
    document.getElementById('destTangibleInput').value = '';
    document.getElementById('destStoryInput').value = '';

    drawnVertices = [];
    updateAdminPolyView();
    document.getElementById('destBoundaryJsonInput').value = '';
    if (adminCenterMarker && adminDrawMap) {
      adminDrawMap.removeLayer(adminCenterMarker);
      adminCenterMarker = null;
    }
  }

  window.adminEditDestination = function (poiId) {
    const d = (GIS.destinations || []).find(item => item.id === poiId);
    if (!d) return;

    document.getElementById('destEditMode').value = 'UPDATE';
    document.getElementById('destFormTitle').textContent = `Đang chỉnh sửa Điểm đến: ${d.name} (${d.id})`;
    const idInput = document.getElementById('destIdInput');
    idInput.value = d.id;
    idInput.readOnly = true;
    idInput.style.background = '#f1f5f9';

    document.getElementById('destNameInput').value = d.name || '';
    document.getElementById('destNameEnInput').value = d.nameEn || d.name_en || '';
    document.getElementById('destCategoryInput').value = d.category || 'DI_TICH';
    document.getElementById('destRouteInput').value = d.routeId || d.route_id || 'ROUTE_01';
    document.getElementById('destDistrictInput').value = d.district || '';
    document.getElementById('destLatInput').value = d.lat;
    document.getElementById('destLngInput').value = d.lng;
    document.getElementById('destAreaInput').value = d.areaHa || d.area_scale || '35 ha';
    document.getElementById('destAddressInput').value = d.address || '';
    document.getElementById('destHoursInput').value = d.openingHours || d.opening_hours || '';
    document.getElementById('destPriceInput').value = d.ticketPrice || d.ticket_price || '';
    document.getElementById('destTangibleInput').value = d.tangibleValue || (d.heritage_values && d.heritage_values.tangible) || '';
    document.getElementById('destStoryInput').value = d.historicalStory || (d.heritage_values && d.heritage_values.historical_story) || '';

    // Nạp đa giác ranh giới và vị trí tâm lên bản đồ tương tác Admin
    if (adminDrawMap) {
      placeAdminCenterMarker(d.lat, d.lng);
      if (Array.isArray(d.boundaryPolygon) && d.boundaryPolygon.length >= 3) {
        drawnVertices = [...d.boundaryPolygon];
        updateAdminPolyView();
        if (adminPolygon) adminDrawMap.fitBounds(adminPolygon.getBounds(), { padding: [20, 20] });
      } else {
        drawnVertices = [];
        updateAdminPolyView();
        adminDrawMap.setView([d.lat, d.lng], 15);
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Đã nạp dữ liệu "${d.name}" lên biểu mẫu chỉnh sửa!`);
  };

  window.adminDeleteDestination = async function (poiId) {
    const d = (GIS.destinations || []).find(item => item.id === poiId);
    if (!d) return;
    if (!confirm(`Bạn có chắc chắn muốn xóa điểm đến "${d.name}" (${d.id}) khỏi Cơ sở dữ liệu không?`)) {
      return;
    }

    if (isPostgresOnline) {
      try {
        const res = await fetch(`/api/destinations?id=${encodeURIComponent(poiId)}`, { method: 'DELETE' });
        const json = await res.json();
        if (!json.ok) {
          showToast(json.error || 'Lỗi xóa trên PostgreSQL', true);
          return;
        }
        await syncFromPostgres();
        showToast(`Đã xóa điểm đến "${d.name}" khỏi PostgreSQL!`);
        return;
      } catch (e) {
        console.warn(e);
      }
    }

    GIS.destinations = (GIS.destinations || []).filter(item => item.id !== poiId);
    saveLocalBackup();
    renderAllAdminViews();
    showToast(`Đã xóa điểm đến "${d.name}" thành công!`);
  };

  // 6. TAB 2: QUẢN LÝ ĐỊA DANH THÀNH PHẦN TRONG KHU DI TÍCH (`gis_sub_landmarks`)
  function populateParentPoiSelect() {
    const select = document.getElementById('adminSelectParentPoi');
    if (!select) return;
    const currentVal = select.value;
    select.innerHTML = (GIS.destinations || []).map(d => {
      const subs = d.subLandmarks || d.sub_landmarks || [];
      return `<option value="${d.id}">${d.name} (${subs.length} địa danh thành phần)</option>`;
    }).join('');
    if (currentVal && (GIS.destinations || []).some(d => d.id === currentVal)) {
      select.value = currentVal;
    }
  }

  function renderSubLandmarksTable() {
    const select = document.getElementById('adminSelectParentPoi');
    const tbody = document.getElementById('adminSubLandmarkTableBody');
    if (!select || !tbody) return;

    const poi = (GIS.destinations || []).find(d => d.id === select.value);
    if (!poi) {
      tbody.innerHTML = '';
      return;
    }

    const subs = poi.subLandmarks || poi.sub_landmarks || [];
    if (subs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px">Khu di tích này hiện chưa có địa danh thành phần nào. Hãy thêm mới bằng biểu mẫu bên trên!</td></tr>`;
      return;
    }

    tbody.innerHTML = subs.map((s, idx) => {
      const code = s.code || s.id;
      const desc = s.description || s.desc || '';
      const zone = s.zoneName || s.zone || 'Phân khu chính';
      return `
        <tr>
          <td><strong>#${s.order || idx + 1}</strong></td>
          <td><code style="font-weight:700;color:#e11d48">${code}</code></td>
          <td>
            <div style="font-weight:700;color:#0f172a">${s.name}</div>
            <div style="font-size:12px;color:#475569">${desc}</div>
          </td>
          <td><span class="tag-pill" style="background:#fef3c7;color:#b45309">${zone}</span></td>
          <td><code style="font-size:12px">${s.lat}, ${s.lng}</code></td>
          <td style="font-size:12px;color:#334155">${s.artifacts || '—'}</td>
          <td>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn" style="padding:5px 9px;font-size:11.5px" onclick="window.adminEditSubLandmark('${poi.id}', '${code}')">
                <i class="fa-solid fa-pen" style="color:#0284c7"></i> Sửa
              </button>
              <button type="button" class="btn btn-danger" style="padding:5px 9px;font-size:11.5px" onclick="window.adminDeleteSubLandmark('${poi.id}', '${code}')">
                <i class="fa-solid fa-trash"></i> Xóa
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function resetSubLandmarkForm() {
    const select = document.getElementById('adminSelectParentPoi');
    const poi = (GIS.destinations || []).find(d => d.id === (select && select.value));
    const subs = (poi && (poi.subLandmarks || poi.sub_landmarks)) || [];
    const zones = (poi && (poi.subZones || poi.sub_zones)) || [];
    const nextIdx = subs.length + 1;

    document.getElementById('subEditMode').value = 'CREATE';
    const codeInput = document.getElementById('subCodeInput');
    codeInput.readOnly = false;
    codeInput.style.background = '#ffffff';
    codeInput.value = `${poi ? poi.id : 'SUB'}-${nextIdx < 10 ? '0' + nextIdx : nextIdx}`;
    document.getElementById('subOrderInput').value = nextIdx;
    document.getElementById('subNameInput').value = '';
    document.getElementById('subZoneNameInput').value = (zones[0] && zones[0].name) || 'Phân khu trung tâm';
    document.getElementById('subLatInput').value = poi ? (Number(poi.lat) + 0.0005).toFixed(5) : '';
    document.getElementById('subLngInput').value = poi ? (Number(poi.lng) + 0.0005).toFixed(5) : '';
    document.getElementById('subDescInput').value = '';
    document.getElementById('subArtifactsInput').value = '';
  }

  window.adminOpenSubLandmarks = function (poiId) {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.pane === 'paneSubLandmarks');
    });
    document.querySelectorAll('.admin-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === 'paneSubLandmarks');
    });
    const select = document.getElementById('adminSelectParentPoi');
    if (select) {
      select.value = poiId;
      renderSubLandmarksTable();
      resetSubLandmarkForm();
    }
  };

  window.adminEditSubLandmark = function (poiId, subCode) {
    const poi = (GIS.destinations || []).find(d => d.id === poiId);
    if (!poi) return;
    const subs = poi.subLandmarks || poi.sub_landmarks || [];
    const sub = subs.find(s => (s.code || s.id) === subCode);
    if (!sub) return;

    document.getElementById('subEditMode').value = 'UPDATE';
    const codeInput = document.getElementById('subCodeInput');
    codeInput.value = sub.code || sub.id;
    codeInput.readOnly = true;
    codeInput.style.background = '#f1f5f9';

    document.getElementById('subOrderInput').value = sub.order || subs.indexOf(sub) + 1;
    document.getElementById('subNameInput').value = sub.name || '';
    document.getElementById('subZoneNameInput').value = sub.zoneName || sub.zone || '';
    document.getElementById('subLatInput').value = sub.lat;
    document.getElementById('subLngInput').value = sub.lng;
    document.getElementById('subDescInput').value = sub.description || sub.desc || '';
    document.getElementById('subArtifactsInput').value = sub.artifacts || '';
    showToast(`Đang chỉnh sửa địa danh con "${sub.name}"`);
  };

  window.adminDeleteSubLandmark = async function (poiId, subCode) {
    const poi = (GIS.destinations || []).find(d => d.id === poiId);
    if (!poi) return;
    const subs = poi.subLandmarks || poi.sub_landmarks || [];
    const sub = subs.find(s => (s.code || s.id) === subCode);
    if (!sub) return;

    if (!confirm(`Xóa địa danh thành phần "${sub.name}" (${subCode}) khỏi "${poi.name}"?`)) return;

    if (isPostgresOnline) {
      try {
        const res = await fetch(`/api/sub-landmarks?code=${encodeURIComponent(subCode)}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.ok) {
          await syncFromPostgres();
          document.getElementById('adminSelectParentPoi').value = poiId;
          renderSubLandmarksTable();
          showToast(`Đã xóa địa danh "${sub.name}" khỏi PostgreSQL!`);
          return;
        }
      } catch (e) {
        console.warn(e);
      }
    }

    poi.subLandmarks = subs.filter(s => (s.code || s.id) !== subCode);
    saveLocalBackup();
    renderAllAdminViews();
    document.getElementById('adminSelectParentPoi').value = poiId;
    renderSubLandmarksTable();
    showToast(`Đã xóa địa danh "${sub.name}"!`);
  };

  // 7. TAB 3: QUẢN LÝ DỊCH VỤ TIỆN ÍCH (`gis_auxiliary_services`)
  function renderServicesTable() {
    const tbody = document.getElementById('adminServiceTableBody');
    if (!tbody) return;
    const services = GIS.auxiliaryServices || GIS.auxiliary_services || [];

    tbody.innerHTML = services.map(s => `
      <tr>
        <td><code style="font-weight:700;color:#059669">${s.id}</code></td>
        <td><strong>${s.name}</strong></td>
        <td><span class="tag-pill" style="background:#dcfce7;color:#15803d">${SERVICE_NAMES[s.category] || s.categoryLabel || s.category}</span></td>
        <td>${s.address || ''} (${s.district || ''})</td>
        <td><code style="font-size:12px">${Number(s.lat).toFixed(4)}°N, ${Number(s.lng).toFixed(4)}°E</code></td>
        <td>
          <button type="button" class="btn btn-danger" style="padding:5px 9px;font-size:11.5px" onclick="window.adminDeleteService('${s.id}')">
            <i class="fa-solid fa-trash"></i> Xóa
          </button>
        </td>
      </tr>
    `).join('');
  }

  window.adminDeleteService = async function (svcId) {
    const services = GIS.auxiliaryServices || GIS.auxiliary_services || [];
    const svc = services.find(s => s.id === svcId);
    if (!svc) return;
    if (!confirm(`Xóa cơ sở dịch vụ "${svc.name}" (${svc.id})?`)) return;

    if (isPostgresOnline) {
      try {
        const res = await fetch(`/api/services?id=${encodeURIComponent(svcId)}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.ok) {
          await syncFromPostgres();
          showToast(`Đã xóa dịch vụ "${svc.name}" khỏi PostgreSQL!`);
          return;
        }
      } catch (e) {
        console.warn(e);
      }
    }

    GIS.auxiliaryServices = services.filter(s => s.id !== svcId);
    saveLocalBackup();
    renderAllAdminViews();
    showToast(`Đã xóa dịch vụ "${svc.name}"!`);
  };

  function renderAllAdminViews() {
    updateSummaryStats();
    const searchEl = document.getElementById('adminSearchDest');
    renderDestinationsTable(searchEl ? searchEl.value : '');
    populateParentPoiSelect();
    renderSubLandmarksTable();
    renderServicesTable();
  }

  // 8. SỰ KIỆN TRÊN TRANG QUẢN TRỊ ADMIN
  document.addEventListener('DOMContentLoaded', () => {
    // Khởi tạo bản đồ tương tác trong Admin
    initAdminDrawMap();

    // Chuyển tab sidebar
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.pane;
        document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.admin-pane').forEach(p => p.classList.toggle('active', p.id === target));
        if (target === 'paneDestinations' && adminDrawMap) {
          setTimeout(() => adminDrawMap.invalidateSize(), 200);
        }
      });
    });

    // Tìm kiếm điểm đến
    const searchInput = document.getElementById('adminSearchDest');
    if (searchInput) {
      searchInput.addEventListener('input', () => renderDestinationsTable(searchInput.value));
    }

    // Nút làm mới form Điểm đến
    const btnResetDest = document.getElementById('btnResetDestForm');
    if (btnResetDest) {
      btnResetDest.addEventListener('click', resetDestForm);
    }

    // Submit form Thêm / Sửa Điểm đến
    const destForm = document.getElementById('destCrudForm');
    if (destForm) {
      destForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const mode = document.getElementById('destEditMode').value;
        const id = document.getElementById('destIdInput').value.trim();
        const name = document.getElementById('destNameInput').value.trim();
        const nameEn = document.getElementById('destNameEnInput').value.trim() || name;
        const category = document.getElementById('destCategoryInput').value;
        const routeId = document.getElementById('destRouteInput').value;
        const district = document.getElementById('destDistrictInput').value.trim();
        const lat = parseFloat(document.getElementById('destLatInput').value);
        const lng = parseFloat(document.getElementById('destLngInput').value);
        const areaHa = document.getElementById('destAreaInput').value.trim() || '14 ha';
        const address = document.getElementById('destAddressInput').value.trim() || district;
        const openingHours = document.getElementById('destHoursInput').value.trim() || '07:00 - 17:30';
        const ticketPrice = document.getElementById('destPriceInput').value.trim() || 'Miễn phí';
        const tangibleValue = document.getElementById('destTangibleInput').value.trim() || 'Đang cập nhật kiến trúc cảnh quan.';
        const historicalStory = document.getElementById('destStoryInput').value.trim() || `Điểm đến du lịch tiêu biểu tại ${district}, tỉnh Nghệ An.`;

        // Lấy đa giác đã vẽ hoặc tạo đa giác bám sát
        let boundaryPolygon = null;
        const rawPoly = document.getElementById('destBoundaryJsonInput').value;
        if (rawPoly) {
          try {
            const parsed = JSON.parse(rawPoly);
            if (Array.isArray(parsed) && parsed.length >= 3) {
              boundaryPolygon = parsed;
            }
          } catch (_) {}
        }

        if (!boundaryPolygon) {
          // Tạo đa giác hình bát giác bám sát hơn hình chữ nhật
          boundaryPolygon = [
            [Number((lat + 0.0035).toFixed(5)), Number((lng - 0.0020).toFixed(5))],
            [Number((lat + 0.0035).toFixed(5)), Number((lng + 0.0020).toFixed(5))],
            [Number((lat + 0.0015).toFixed(5)), Number((lng + 0.0040).toFixed(5))],
            [Number((lat - 0.0020).toFixed(5)), Number((lng + 0.0040).toFixed(5))],
            [Number((lat - 0.0035).toFixed(5)), Number((lng + 0.0015).toFixed(5))],
            [Number((lat - 0.0035).toFixed(5)), Number((lng - 0.0020).toFixed(5))],
            [Number((lat - 0.0015).toFixed(5)), Number((lng - 0.0040).toFixed(5))],
            [Number((lat + 0.0020).toFixed(5)), Number((lng - 0.0040).toFixed(5))]
          ];
        }

        const payload = {
          id, name, nameEn, category, routeId, district, lat, lng,
          areaHa, address, openingHours, ticketPrice, tangibleValue,
          intangibleValue: historicalStory,
          historicalStory,
          boundaryPolygon
        };

        if (isPostgresOnline) {
          try {
            const res = await fetch('/api/destinations', {
              method: mode === 'UPDATE' ? 'PUT' : 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            const json = await res.json();
            if (!json.ok) {
              showToast(json.error || 'Lỗi lưu dữ liệu PostgreSQL', true);
              return;
            }
            await syncFromPostgres();
            resetDestForm();
            showToast(`Đã lưu điểm đến "${name}" vào CSDL PostgreSQL!`);
            return;
          } catch (err) {
            console.warn(err);
          }
        }

        // Fallback lưu đồng bộ trình duyệt
        const existingIdx = (GIS.destinations || []).findIndex(d => d.id === id);

        if (existingIdx >= 0) {
          const old = GIS.destinations[existingIdx];
          GIS.destinations[existingIdx] = {
            ...old,
            name, nameEn, category,
            categoryLabel: CATEGORY_NAMES[category] || category,
            routeId, district, lat, lng,
            areaHa, address, openingHours, ticketPrice,
            tangibleValue, historicalStory,
            boundaryPolygon
          };
        } else {
          GIS.destinations.push({
            id,
            name,
            nameEn,
            category,
            categoryLabel: CATEGORY_NAMES[category] || category,
            routeId,
            district,
            address,
            lat,
            lng,
            areaHa,
            openingHours,
            ticketPrice,
            tangibleValue,
            intangibleValue: historicalStory,
            historicalStory,
            rating: 4.8,
            boundaryPolygon,
            subZones: [
              {
                zoneId: `${id}-Z1`,
                name: `Phân khu trung tâm: ${name}`,
                color: '#0284c7',
                area: areaHa,
                description: tangibleValue,
                polygon: boundaryPolygon
              }
            ],
            subLandmarks: [],
            tags: [name, district]
          });
        }

        saveLocalBackup();
        renderAllAdminViews();
        resetDestForm();
        showToast(`Đã lưu điểm đến "${name}" với ranh giới bám đường thực tế!`);
      });
    }

    // Thay đổi Khu di tích ở Tab 2
    const parentSelect = document.getElementById('adminSelectParentPoi');
    if (parentSelect) {
      parentSelect.addEventListener('change', () => {
        renderSubLandmarksTable();
        resetSubLandmarkForm();
      });
    }

    const btnResetSub = document.getElementById('btnResetSubForm');
    if (btnResetSub) {
      btnResetSub.addEventListener('click', resetSubLandmarkForm);
    }

    // Submit form Thêm / Sửa Địa danh con trong khu di tích
    const subForm = document.getElementById('subLandmarkForm');
    if (subForm) {
      subForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const poiId = document.getElementById('adminSelectParentPoi').value;
        const mode = document.getElementById('subEditMode').value;
        const code = document.getElementById('subCodeInput').value.trim();
        const order = parseInt(document.getElementById('subOrderInput').value, 10) || 1;
        const name = document.getElementById('subNameInput').value.trim();
        const zoneName = document.getElementById('subZoneNameInput').value.trim();
        const lat = parseFloat(document.getElementById('subLatInput').value);
        const lng = parseFloat(document.getElementById('subLngInput').value);
        const description = document.getElementById('subDescInput').value.trim();
        const artifacts = document.getElementById('subArtifactsInput').value.trim();

        if (isPostgresOnline) {
          try {
            const res = await fetch('/api/sub-landmarks', {
              method: mode === 'UPDATE' ? 'PUT' : 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                code, poiId, order, name, zoneName, lat, lng, description, artifacts
              })
            });
            const json = await res.json();
            if (!json.ok) {
              showToast(json.error || 'Lỗi lưu địa danh con vào PostgreSQL', true);
              return;
            }
            await syncFromPostgres();
            document.getElementById('adminSelectParentPoi').value = poiId;
            renderSubLandmarksTable();
            resetSubLandmarkForm();
            showToast(`Đã lưu địa danh thành phần "${name}" vào PostgreSQL!`);
            return;
          } catch (err) {
            console.warn(err);
          }
        }

        const poi = (GIS.destinations || []).find(d => d.id === poiId);
        if (!poi) return;
        if (!Array.isArray(poi.subLandmarks)) poi.subLandmarks = [];

        const existingIdx = poi.subLandmarks.findIndex(s => (s.code || s.id) === code);
        const newSub = {
          code,
          order,
          name,
          zoneName,
          lat,
          lng,
          icon: 'fa-landmark',
          color: '#dc2626',
          description,
          artifacts
        };

        if (existingIdx >= 0) {
          poi.subLandmarks[existingIdx] = newSub;
        } else {
          poi.subLandmarks.push(newSub);
        }

        saveLocalBackup();
        renderAllAdminViews();
        document.getElementById('adminSelectParentPoi').value = poiId;
        renderSubLandmarksTable();
        resetSubLandmarkForm();
        showToast(`Đã lưu địa danh con "${name}" vào ${poi.name}!`);
      });
    }

    // Submit form Thêm Dịch vụ tiện ích
    const svcForm = document.getElementById('serviceCrudForm');
    if (svcForm) {
      svcForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('svcIdInput').value.trim();
        const name = document.getElementById('svcNameInput').value.trim();
        const category = document.getElementById('svcCategoryInput').value;
        const address = document.getElementById('svcAddressInput').value.trim();
        const district = document.getElementById('svcDistrictInput').value.trim();
        const lat = parseFloat(document.getElementById('svcLatInput').value);
        const lng = parseFloat(document.getElementById('svcLngInput').value);

        if (isPostgresOnline) {
          try {
            const res = await fetch('/api/services', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id,
                name,
                category,
                categoryLabel: SERVICE_NAMES[category] || category,
                address,
                district,
                lat,
                lng
              })
            });
            const json = await res.json();
            if (json.ok) {
              await syncFromPostgres();
              svcForm.reset();
              showToast(`Đã thêm dịch vụ "${name}" vào PostgreSQL!`);
              return;
            }
          } catch (err) {
            console.warn(err);
          }
        }

        if (!Array.isArray(GIS.auxiliaryServices)) GIS.auxiliaryServices = [];
        GIS.auxiliaryServices.push({
          id,
          name,
          category,
          categoryLabel: SERVICE_NAMES[category] || category,
          district,
          address,
          lat,
          lng,
          phone: 'Đang cập nhật',
          priceRange: 'Theo niêm yết',
          rating: 4.7
        });

        saveLocalBackup();
        renderAllAdminViews();
        svcForm.reset();
        showToast(`Đã thêm cơ sở dịch vụ "${name}"!`);
      });
    }

    // Nút Khởi tạo / Nạp lại CSDL PostgreSQL
    const btnInitPg = document.getElementById('btnAdminInitPostgres');
    if (btnInitPg) {
      btnInitPg.addEventListener('click', async () => {
        const host = document.getElementById('pgHost').value.trim() || 'localhost';
        const port = parseInt(document.getElementById('pgPort').value, 10) || 5432;
        const user = document.getElementById('pgUser').value.trim() || 'postgres';
        const password = document.getElementById('pgPass').value;
        const database = document.getElementById('pgDb').value.trim() || 'nghe_an_smart_map';

        btnInitPg.disabled = true;
        btnInitPg.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang tạo & nạp 8 bảng vào PostgreSQL...`;

        try {
          const res = await fetch('/api/db-init', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ host, port, user, password, database })
          });
          const json = await res.json();
          if (json.ok) {
            localStorage.removeItem('NGHE_AN_MAP_CUSTOM_DATA');
            await syncFromPostgres();
            showToast(json.message || 'Đã khởi tạo và nạp CSDL PostgreSQL thành công!');
          } else {
            showToast(json.error || 'Không thể khởi tạo CSDL PostgreSQL', true);
          }
        } catch (err) {
          showToast('Hãy mở qua địa chỉ http://localhost:3000/admin.html để kết nối PostgreSQL', true);
        } finally {
          btnInitPg.disabled = false;
          btnInitPg.innerHTML = `<i class="fa-solid fa-bolt"></i> Khởi tạo / Nạp lại CSDL gốc vào PostgreSQL`;
        }
      });
    }

    const btnCheckPg = document.getElementById('btnAdminCheckPostgres');
    if (btnCheckPg) {
      btnCheckPg.addEventListener('click', () => {
        syncFromPostgres();
        showToast('Đã kiểm tra lại kết nối PostgreSQL!');
      });
    }

    // Xuất GeoJSON
    const btnExport = document.getElementById('btnAdminExportGeoJson');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        const features = (GIS.destinations || []).map(d => ({
          type: 'Feature',
          properties: {
            id: d.id,
            name: d.name,
            category: d.category,
            district: d.district,
            areaHa: d.areaHa || d.area_scale,
            subLandmarksCount: (d.subLandmarks || d.sub_landmarks || []).length
          },
          geometry: {
            type: Array.isArray(d.boundaryPolygon) && d.boundaryPolygon.length >= 3 ? 'Polygon' : 'Point',
            coordinates: Array.isArray(d.boundaryPolygon) && d.boundaryPolygon.length >= 3
              ? [d.boundaryPolygon.map(pt => [pt[1], pt[0]])]
              : [Number(d.lng), Number(d.lat)]
          }
        }));
        const geojson = {
          type: 'FeatureCollection',
          name: 'nghe_an_smart_tourism_gis',
          features
        };
        const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/geo+json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'nghe_an_gis_export.geojson';
        a.click();
        URL.revokeObjectURL(url);
        showToast('Đã xuất tệp nghe_an_gis_export.geojson!');
      });
    }

    // Khởi chạy lần đầu
    syncFromPostgres().then(() => {
      resetDestForm();
      resetSubLandmarkForm();
    });
  });
})();
