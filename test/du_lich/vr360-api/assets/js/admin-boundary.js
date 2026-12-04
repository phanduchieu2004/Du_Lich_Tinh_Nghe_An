/**
 * ============================================================================
 * TAB 5 ADMIN — RANH GIỚI KHU VỰC THEO ĐƯỜNG GIAO THÔNG THẬT (POSTGIS)
 * - Cách A: lấy khuôn viên/ranh giới thực tế trên OpenStreetMap (OSM API v0.6)
 * - Cách B: tải các đoạn đường thật quanh khu vực -> chọn các đường bao
 *           (hoặc để PostGIS tự động dò ô đường kín quanh điểm mồi)
 *           -> PostGIS ST_Node + ST_Polygonize ghép thành vùng kín chính xác
 * ============================================================================
 */
(function () {
  'use strict';

  let map = null;
  let roadsLayer = null;
  let previewLayer = null;
  let currentLayer = null;
  let seedMarker = null;
  let seedMode = false;

  let destinations = [];
  let roadPolylines = {}; // osmId -> { line, way }
  let selectedIds = new Set();
  let pending = null; // { ring, source, osmRef, osmIds, roadNames }

  const $ = (id) => document.getElementById(id);

  function setStatus(html, isError) {
    const el = $('bndStatus');
    el.style.color = isError ? '#be123c' : '#334155';
    el.innerHTML = html;
  }

  function currentPoi() {
    return destinations.find((d) => d.id === $('bndPoiSelect').value);
  }

  // Gọi API chính thức của OpenStreetMap v0.6 (nhanh <1s, trả về đầy đủ node/way/relation trong bbox)
  async function fetchOsmMapBbox(lat, lng, radiusMeters) {
    const dLat = Math.min(Math.max(radiusMeters / 111320, 0.003), 0.022);
    const dLng = Math.min(Math.max(radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180)), 0.003), 0.022);
    const bbox = `${(lng - dLng).toFixed(5)},${(lat - dLat).toFixed(5)},${(lng + dLng).toFixed(5)},${(lat + dLat).toFixed(5)}`;
    try {
      const res = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bbox}`, {
        headers: { Accept: 'application/json' }
      });
      if (res.ok) return res.json();
    } catch (_) {
      // Fallback qua proxy server
    }
    const proxyRes = await fetch(`/api/osm/bbox?bbox=${encodeURIComponent(bbox)}`);
    if (!proxyRes.ok) throw new Error(`Không tải được dữ liệu OSM (HTTP ${proxyRes.status})`);
    return proxyRes.json();
  }

  // Chuyển danh sách elements từ OSM v0.6 map.json sang bảng tra node + geometry cho way/relation
  function hydrateOsmElements(data) {
    const nodes = {};
    const waysById = {};
    const elements = data.elements || [];
    for (const el of elements) {
      if (el.type === 'node') nodes[el.id] = { lat: el.lat, lon: el.lon };
    }
    for (const el of elements) {
      if (el.type === 'way' && Array.isArray(el.nodes)) {
        el.geometry = el.nodes.map((nid) => nodes[nid]).filter(Boolean);
        waysById[el.id] = el;
      }
    }
    for (const el of elements) {
      if (el.type === 'relation' && Array.isArray(el.members)) {
        for (const m of el.members) {
          if (m.type === 'way' && waysById[m.ref] && waysById[m.ref].geometry) {
            m.geometry = waysById[m.ref].geometry;
          }
        }
      }
    }
    return elements;
  }

  // ---------------------------------------------------------------------------
  // Dữ liệu điểm đến (lấy từ server để biết ranh giới hiện tại là thật hay ước lượng)
  // ---------------------------------------------------------------------------
  async function loadDestinations() {
    try {
      const res = await fetch('/api/gis-data');
      const json = await res.json();
      if (json.ok) destinations = json.data.destinations || [];
    } catch (_) {
      destinations = (window.NGHE_AN_GIS_DATA && window.NGHE_AN_GIS_DATA.destinations) || [];
    }
    const sel = $('bndPoiSelect');
    const prev = sel.value;
    sel.innerHTML = destinations
      .map((d) => {
        const tag = d.boundarySource && d.boundarySource !== 'ESTIMATED' ? `✅ thật (${d.boundarySource})` : '⚠️ ước lượng';
        return `<option value="${d.id}">${d.name} — ${tag}</option>`;
      })
      .join('');
    if (prev && destinations.some((d) => d.id === prev)) sel.value = prev;
    else if (destinations.some((d) => d.id === 'NA-T1-010')) sel.value = 'NA-T1-010';
  }

  function showCurrentBoundary() {
    const poi = currentPoi();
    currentLayer.clearLayers();
    previewLayer.clearLayers();
    roadsLayer.clearLayers();
    roadPolylines = {};
    selectedIds.clear();
    pending = null;
    $('bndBtnSave').disabled = true;
    $('bndAreaList').innerHTML = '';
    if (seedMarker) {
      map.removeLayer(seedMarker);
      seedMarker = null;
    }
    if (!poi) return;

    const isReal = poi.boundarySource && poi.boundarySource !== 'ESTIMATED';
    L.marker([poi.lat, poi.lng]).bindTooltip(poi.name).addTo(currentLayer);
    if (Array.isArray(poi.boundaryPolygon) && poi.boundaryPolygon.length >= 3) {
      const poly = L.polygon(poi.boundaryPolygon, {
        color: isReal ? '#0284c7' : '#94a3b8',
        weight: isReal ? 3 : 2,
        dashArray: isReal ? null : '6,6',
        fillOpacity: isReal ? 0.15 : 0.05
      })
        .bindTooltip(
          isReal
            ? `Ranh giới thật hiện tại (${poi.boundarySource}${poi.boundaryRoads && poi.boundaryRoads.length ? ': ' + poi.boundaryRoads.join(', ') : ''})`
            : 'Ranh giới ƯỚC LƯỢNG (chưa xác minh)'
        )
        .addTo(currentLayer);
      map.fitBounds(poly.getBounds(), { padding: [30, 30], maxZoom: 17 });
    } else {
      map.setView([poi.lat, poi.lng], 16);
    }
    setStatus(
      isReal
        ? `<strong>${poi.name}</strong> đã có ranh giới thật trong PostGIS (<code>${poi.boundarySource}</code>${poi.boundaryRoads && poi.boundaryRoads.length ? ' — giới hạn bởi: ' + poi.boundaryRoads.join(', ') : ''}). Bạn có thể tạo lại và lưu đè.`
        : `<strong>${poi.name}</strong> đang dùng ranh giới <strong>ước lượng</strong> (nét đứt xám). Hãy dùng Cách A hoặc Cách B để thay bằng ranh giới thật.`
    );
  }

  // ---------------------------------------------------------------------------
  // CÁCH A: Tìm khuôn viên / ranh giới có sẵn trên OSM
  // ---------------------------------------------------------------------------
  function joinSegmentsToRings(segments) {
    const segs = segments.map((s) => s.slice());
    const rings = [];
    const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
    while (segs.length) {
      let ring = segs.shift();
      let grown = true;
      while (!same(ring[0], ring[ring.length - 1]) && grown) {
        grown = false;
        for (let i = 0; i < segs.length; i++) {
          const s = segs[i];
          const end = ring[ring.length - 1];
          if (same(end, s[0])) ring = ring.concat(s.slice(1));
          else if (same(end, s[s.length - 1])) ring = ring.concat(s.slice().reverse().slice(1));
          else continue;
          segs.splice(i, 1);
          grown = true;
          break;
        }
      }
      if (ring.length >= 4 && same(ring[0], ring[ring.length - 1])) rings.push(ring);
    }
    return rings;
  }

  function ringAreaHa(ring) {
    const R = 6378137;
    let a = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [la1, lo1] = ring[i];
      const [la2, lo2] = ring[i + 1];
      a += (((lo2 - lo1) * Math.PI) / 180) * (2 + Math.sin((la1 * Math.PI) / 180) + Math.sin((la2 * Math.PI) / 180));
    }
    return Math.abs((a * R * R) / 2) / 10000;
  }

  function elementToRing(el) {
    if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length >= 4) {
      const pts = el.geometry.map((p) => [p.lat, p.lon]);
      return joinSegmentsToRings([pts])[0] || null;
    }
    if (el.type === 'relation' && Array.isArray(el.members)) {
      const outers = el.members
        .filter((m) => m.type === 'way' && (m.role === 'outer' || m.role === '') && Array.isArray(m.geometry))
        .map((m) => m.geometry.map((p) => [p.lat, p.lon]));
      const rings = joinSegmentsToRings(outers);
      rings.sort((a, b) => ringAreaHa(b) - ringAreaHa(a));
      return rings[0] || null;
    }
    return null;
  }

  async function findOsmAreas() {
    const poi = currentPoi();
    if (!poi) return;
    const btn = $('bndBtnFindArea');
    btn.disabled = true;
    setStatus('<i class="fa-solid fa-spinner fa-spin"></i> Đang tìm khuôn viên quanh điểm đến trên OpenStreetMap...');
    try {
      const radius = Number($('bndRadius').value) || 700;
      const raw = await fetchOsmMapBbox(poi.lat, poi.lng, radius);
      const elements = hydrateOsmElements(raw);
      const candidates = elements
        .filter(
          (el) =>
            el.tags &&
            !el.tags.highway &&
            !el.tags.waterway &&
            !el.tags.railway &&
            !el.tags.boundary &&
            (el.tags.name || el.tags.amenity || el.tags.historic || el.tags.tourism || el.tags.leisure || el.tags.landuse)
        )
        .map((el) => {
          const ring = elementToRing(el);
          return ring ? { el, ring, areaHa: ringAreaHa(ring) } : null;
        })
        .filter((c) => c && c.areaHa > 0.05 && c.areaHa < 5000)
        .sort((a, b) => {
          const aNamed = a.el.tags.name ? 0 : 1;
          const bNamed = b.el.tags.name ? 0 : 1;
          if (aNamed !== bNamed) return aNamed - bNamed;
          return b.areaHa - a.areaHa;
        });

      if (!candidates.length) {
        setStatus('Không tìm thấy khuôn viên nào được vẽ sẵn trên OSM quanh điểm này. Hãy dùng <strong>Cách B – Ghép từ đường thật</strong>.', true);
        return;
      }
      $('bndAreaList').innerHTML =
        `<div style="font-size:12px;font-weight:700;margin-bottom:6px">Tìm thấy ${candidates.length} khuôn viên/vùng trên OSM — bấm để xem trước:</div>` +
        candidates
          .slice(0, 18)
          .map((c, i) => {
            const t = c.el.tags;
            const kind = t.amenity || t.historic || t.tourism || t.leisure || t.landuse || t.building || 'area';
            return `<button type="button" class="btn" data-idx="${i}" style="margin:0 6px 6px 0;font-size:12px">
              <strong>${t.name || '(vùng không tên)'}</strong>&nbsp;<span style="color:#64748b">${kind} • ${c.areaHa.toFixed(2)} ha • ${c.el.type}/${c.el.id}</span></button>`;
          })
          .join('');
      $('bndAreaList').querySelectorAll('button[data-idx]').forEach((b) => {
        b.addEventListener('click', () => {
          const c = candidates[Number(b.dataset.idx)];
          showPreview(c.ring.map(([la, ln]) => [la, ln]), {
            source: 'OSM_AREA',
            osmRef: `${c.el.type}/${c.el.id} (${c.el.tags.name || ''})`,
            osmIds: [],
            roadNames: [],
            label: `Khuôn viên OSM: ${c.el.tags.name || c.el.id} — ${c.areaHa.toFixed(2)} ha`
          });
        });
      });
      setStatus(`Chọn một vùng trong danh sách bên dưới để xem trước, kiểm tra khớp với bản đồ rồi bấm <strong>Lưu ranh giới vào PostGIS</strong>.`);
    } catch (e) {
      setStatus('Lỗi khi gọi OpenStreetMap: ' + e.message, true);
    } finally {
      btn.disabled = false;
    }
  }

  // ---------------------------------------------------------------------------
  // CÁCH B: Tải đường thật, chọn đường bao (hoặc tự động), ghép bằng PostGIS
  // ---------------------------------------------------------------------------
  function styleRoad(id) {
    const r = roadPolylines[id];
    if (!r) return;
    const on = selectedIds.has(Number(id));
    r.line.setStyle({ color: on ? '#e11d48' : '#2563eb', weight: on ? 7 : 4, opacity: on ? 0.95 : 0.6 });
  }

  function renderWaysOnMap(ways) {
    roadsLayer.clearLayers();
    roadPolylines = {};
    selectedIds.clear();
    ways.forEach((w) => {
      const osmId = Number(w.osmId);
      const line = L.polyline(
        w.coords.map(([lng, lat]) => [lat, lng]),
        { color: '#2563eb', weight: 4, opacity: 0.6 }
      )
        .bindTooltip(`${w.name || '(đường nội bộ/nhánh)'} • ${w.highway || 'road'} • way/${osmId}`, { sticky: true })
        .addTo(roadsLayer);
      line.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        if (selectedIds.has(osmId)) selectedIds.delete(osmId);
        else selectedIds.add(osmId);
        styleRoad(osmId);
        updateSelectionStatus();
      });
      roadPolylines[osmId] = { line, way: w };
    });
  }

  async function loadRoads() {
    const poi = currentPoi();
    if (!poi) return;
    const radius = Number($('bndRadius').value) || 700;
    const includeService = $('bndIncludeService').checked;
    const excludedSet = new Set(
      includeService
        ? ['footway', 'steps', 'path', 'cycleway', 'corridor', 'proposed', 'construction', 'bridleway', 'platform', 'elevator']
        : ['footway', 'steps', 'path', 'cycleway', 'corridor', 'proposed', 'construction', 'bridleway', 'platform', 'elevator', 'service', 'track']
    );
    const btn = $('bndBtnLoadRoads');
    btn.disabled = true;
    setStatus(`<i class="fa-solid fa-spinner fa-spin"></i> Đang tải các tuyến đường thật trong bán kính ${radius} m...`);
    try {
      let ways = [];
      try {
        const raw = await fetchOsmMapBbox(poi.lat, poi.lng, radius);
        const elements = hydrateOsmElements(raw);
        ways = elements
          .filter(
            (el) =>
              el.type === 'way' &&
              el.tags &&
              el.tags.highway &&
              !excludedSet.has(el.tags.highway) &&
              Array.isArray(el.geometry) &&
              el.geometry.length >= 2
          )
          .map((el) => ({
            osmId: Number(el.id),
            name: el.tags.name || el.tags['name:vi'] || null,
            highway: el.tags.highway,
            coords: el.geometry.map((p) => [p.lon, p.lat])
          }));

        if (ways.length > 0) {
          await fetch('/api/roads/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ways })
          });
        }
      } catch (_) {
        // Nếu mất mạng, lấy trực tiếp từ bảng gis_road_segments đã lưu trong PostGIS
      }

      if (!ways.length) {
        const dbRes = await fetch(
          `/api/roads/around?lat=${poi.lat}&lng=${poi.lng}&radius=${radius}&includeService=${includeService ? '1' : '0'}`
        ).then((r) => r.json());
        if (dbRes.ok && Array.isArray(dbRes.ways)) ways = dbRes.ways;
      }

      if (!ways.length) {
        setStatus('Không tìm thấy đoạn đường nào trong bán kính này. Hãy tăng bán kính tải đường.', true);
        return;
      }

      renderWaysOnMap(ways);
      setStatus(
        `Đã tải <strong>${ways.length}</strong> đoạn đường thật vào PostGIS.<br/>` +
          `• <strong>Cách nhanh</strong>: bấm ngay <em>"3. Ghép vùng từ đường đã chọn"</em> để PostGIS tự động tìm ô đường kín bao quanh điểm đến.<br/>` +
          `• <strong>Cách chọn tay</strong>: click các tuyến đường bao quanh trên bản đồ (chuyển màu đỏ) rồi bấm <em>"3. Ghép vùng"</em>.`
      );
    } catch (e) {
      setStatus('Lỗi tải đường: ' + e.message, true);
    } finally {
      btn.disabled = false;
    }
  }

  function updateSelectionStatus() {
    const names = Array.from(selectedIds)
      .map((id) => (roadPolylines[id] && roadPolylines[id].way.name) || `way/${id}`);
    const uniq = Array.from(new Set(names));
    setStatus(
      `Đã chọn <strong>${selectedIds.size}</strong> đoạn đường: ${uniq.join(', ') || '— (để trống nếu muốn tự động dò ô đường kín)'}`
    );
  }

  async function compose() {
    const poi = currentPoi();
    if (!poi) return;
    if (selectedIds.size === 1) {
      setStatus('Hãy chọn ít nhất 2 đoạn đường bao quanh, hoặc bấm "Bỏ chọn" để PostGIS tự động dò ô đường kín từ toàn bộ đường đã tải.', true);
      return;
    }
    const seed = seedMarker ? seedMarker.getLatLng() : { lat: poi.lat, lng: poi.lng };
    const radius = Number($('bndRadius').value) || 900;
    setStatus('<i class="fa-solid fa-spinner fa-spin"></i> PostGIS đang cắt nút giao (ST_Node) và ghép các đoạn đường thành vùng kín (ST_Polygonize)...');
    try {
      const r = await fetch('/api/boundaries/compose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          osmIds: Array.from(selectedIds),
          seed: { lat: seed.lat, lng: seed.lng },
          radius
        })
      }).then((x) => x.json());
      if (!r.ok) {
        setStatus(r.error, true);
        return;
      }

      // Tô đỏ các đoạn đường tạo nên chu vi của vùng vừa ghép
      const usedIds = Array.isArray(r.boundaryOsmIds) && r.boundaryOsmIds.length ? r.boundaryOsmIds.map(Number) : Array.from(selectedIds);
      if (selectedIds.size === 0 && usedIds.length > 0) {
        usedIds.forEach((id) => {
          if (roadPolylines[id]) {
            selectedIds.add(id);
            styleRoad(id);
          }
        });
      }

      showPreview(r.ring, {
        source: 'ROADS',
        osmRef: null,
        osmIds: usedIds,
        roadNames: r.roadNames,
        label: `Vùng ghép từ đường giao thông thật — ${r.areaHa} ha`
      });
      let msg = `Đã ghép thành công vùng <strong>${r.areaHa} ha</strong> (từ ${r.faceCount} ô đường khép kín), giới hạn bởi: <strong>${(r.roadNames || []).join(', ') || 'các tuyến đường bao nội khu'}</strong>.`;
      if (!r.seedInside) {
        msg += `<br/><span style="color:#b45309">⚠️ Điểm mồi nằm sát mép ngoài — đã chọn ô đường gần nhất. Bạn có thể bấm "2. Đặt điểm bên trong" để chọn ô đường khác.</span>`;
      }
      setStatus(msg + '<br/>Nếu khớp thực tế, bấm <strong>Lưu ranh giới vào PostGIS</strong>.');
    } catch (e) {
      setStatus('Lỗi ghép vùng: ' + e.message, true);
    }
  }

  function showPreview(ring, meta) {
    previewLayer.clearLayers();
    const poly = L.polygon(ring, { color: '#16a34a', weight: 3, fillColor: '#22c55e', fillOpacity: 0.25 })
      .bindTooltip(meta.label, { sticky: true })
      .addTo(previewLayer);
    map.fitBounds(poly.getBounds(), { padding: [30, 30], maxZoom: 18 });
    pending = { ring, ...meta };
    $('bndBtnSave').disabled = false;
  }

  async function save() {
    const poi = currentPoi();
    if (!poi || !pending) return;
    const btn = $('bndBtnSave');
    btn.disabled = true;
    try {
      const r = await fetch('/api/boundaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          poiId: poi.id,
          ring: pending.ring,
          source: pending.source,
          osmRef: pending.osmRef,
          osmIds: pending.osmIds,
          roadNames: pending.roadNames,
          replaceZones: $('bndReplaceZones').checked
        })
      }).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      await loadDestinations();
      showCurrentBoundary();
      setStatus(`✅ ${r.message} Diện tích thực tế: <strong>${r.areaHa} ha</strong>. Mở trang Bản đồ du khách để kiểm tra ngay!`);
    } catch (e) {
      setStatus('Lỗi lưu ranh giới: ' + e.message, true);
      btn.disabled = false;
    }
  }

  async function removeReal() {
    const poi = currentPoi();
    if (!poi) return;
    if (!confirm(`Xóa ranh giới thật đã lưu của "${poi.name}" trong PostGIS?`)) return;
    await fetch(`/api/boundaries?poiId=${encodeURIComponent(poi.id)}`, { method: 'DELETE' });
    await loadDestinations();
    showCurrentBoundary();
  }

  // ---------------------------------------------------------------------------
  // KHỞI TẠO
  // ---------------------------------------------------------------------------
  async function initOnce() {
    if (map) {
      setTimeout(() => map.invalidateSize(), 150);
      return;
    }
    map = L.map('bndMap', { center: [18.6598, 105.6955], zoom: 16 });
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: '&copy; Esri World Imagery'
    });
    L.control.layers({ 'Bản đồ đường': osm, 'Ảnh vệ tinh': sat }).addTo(map);

    currentLayer = L.layerGroup().addTo(map);
    roadsLayer = L.layerGroup().addTo(map);
    previewLayer = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      if (!seedMode) return;
      seedMode = false;
      $('bndBtnSeed').style.background = '';
      if (seedMarker) seedMarker.setLatLng(e.latlng);
      else
        seedMarker = L.circleMarker(e.latlng, { radius: 8, color: '#e11d48', fillColor: '#fff', fillOpacity: 1, weight: 3 })
          .bindTooltip('Điểm mồi (bên trong khu vực)')
          .addTo(map);
      updateSelectionStatus();
    });

    $('bndPoiSelect').addEventListener('change', showCurrentBoundary);
    $('bndBtnFindArea').addEventListener('click', findOsmAreas);
    $('bndBtnLoadRoads').addEventListener('click', loadRoads);
    $('bndBtnSeed').addEventListener('click', () => {
      seedMode = true;
      $('bndBtnSeed').style.background = '#fde047';
      setStatus('Click vào <strong>bên trong khu vực</strong> cần khoanh vùng trên bản đồ.');
    });
    $('bndBtnCompose').addEventListener('click', compose);
    $('bndBtnClearSel').addEventListener('click', () => {
      const ids = Array.from(selectedIds);
      selectedIds.clear();
      ids.forEach(styleRoad);
      previewLayer.clearLayers();
      pending = null;
      $('bndBtnSave').disabled = true;
      updateSelectionStatus();
    });
    $('bndBtnSave').addEventListener('click', save);
    $('bndBtnDelete').addEventListener('click', removeReal);

    await loadDestinations();
    showCurrentBoundary();
    setTimeout(() => map.invalidateSize(), 150);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const navBtn = document.querySelector('.nav-item[data-pane="paneBoundary"]');
    if (navBtn) navBtn.addEventListener('click', initOnce);
  });
})();
