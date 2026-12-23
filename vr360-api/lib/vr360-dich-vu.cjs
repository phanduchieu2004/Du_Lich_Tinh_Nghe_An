/**
 * Dịch vụ tích hợp Không gian Tham quan Thực tế ảo 360° (VR360) tỉnh Nghệ An
 * - Danh mục 32 Tour VR360 thực tế đã xác minh HTTP 200 (Khu di tích Kim Liên + Hệ thống số hóa di sản Nghệ An)
 * - Bộ phân tích cú pháp động `tour.xml` + `chi-muc.html` sang cấu trúc WebGL Cubemap đa độ phân giải
 * - Proxy đệm (In-Memory LRU Cache) cho ảnh tile 360° phục vụ WebGL Canvas cùng nguồn (Same-Origin CORP)
 * - Tự động nhận diện ảnh Equirectangular 360° (.jpg/.webp/.png) do người dùng bổ sung vào `assets/vr360/`
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const VR3D_ORIGIN = "https://vr3d.com.vn";
const STARGLOBAL_KL_XML_ORIGIN = "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien";
const STARGLOBAL_KL_S3_PREFIX = "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/";
const ALLOWED_TOUR_RE = /^vnpt-na2?\/\d+\/[a-z0-9_-]+$/i;
const ALLOWED_CUSTOM_TOUR_RE = /^custom\/[a-z0-9_-]+$/i;

function isValidTourKey(tourKey) {
  const clean = String(tourKey || "").replace(/^\/+|\/+$/g, "");
  return ALLOWED_TOUR_RE.test(clean) || ALLOWED_CUSTOM_TOUR_RE.test(clean);
}

// 32 Tour VR360 thực tế tại Nghệ An (đã kiểm tra 200 OK & đối khớp chính xác UID CSDL VHTTDL)
const VERIFIED_NGHE_AN_TOURS = [
  {
    id: "VR-NA-KIMLIEN",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/10/langsen",
    title: "Khu di tích Quốc gia đặc biệt Kim Liên & Làng Sen",
    commune: "Xã Kim Liên",
    sceneCount: 179,
    defaultScene: "scene_flycam-view_(1)",
    defaultSceneByUid: {
      "CSDL-2-42": "scene_flycam-view_(1)",
      "CSDL-1-177": "scene_flycam-view_(1)",
      "CSDL-2-657": "scene_san-van-dong-cay-da-den-sen-view_(1)"
    },
    lat: 18.674505,
    lng: 105.553513,
    csdlUids: ["CSDL-2-42", "CSDL-1-177", "CSDL-2-657"],
    extraTargetLinks: [
      {
        targetType: "destination",
        targetId: "42",
        maThucThe: "NA-DD-01-Z01",
        name: "Khu vực Quê Nội - Làng Sen",
        defaultScene: "scene_06_nha_cu_pho_bang_Nguyen_Sinh_Sac_va_cu_Vuong_Thuc_Quy"
      },
      {
        targetType: "destination",
        targetId: "43",
        maThucThe: "NA-DD-01-Z02",
        name: "Khu vực Quê Ngoại - Hoàng Trù",
        defaultScene: "scene_02_khu_vuc_loi_vao"
      },
      {
        targetType: "destination",
        targetId: "45",
        maThucThe: "NA-DD-01-Z04",
        name: "Nhà tưởng niệm Chủ tịch Hồ Chí Minh",
        defaultScene: "scene_nha-tuong-niem-ho-chi-minh-view_(1)"
      },
      {
        targetType: "destination",
        targetId: "46",
        maThucThe: "NA-DD-01-Z01-S01",
        name: "Nhà cụ Phó Bảng Nguyễn Sinh Sắc",
        defaultScene: "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)"
      },
      {
        targetType: "destination",
        targetId: "47",
        maThucThe: "NA-DD-01-Z01-S02",
        name: "Khu vực Giếng Cốc",
        defaultScene: "scene_gieng-coc-view_(1)"
      },
      {
        targetType: "destination",
        targetId: "48",
        maThucThe: "NA-DD-01-Z01-S03",
        name: "Khu vực Ao Sen",
        defaultScene: "scene_ho-sen-view_(1)"
      }
    ]
  },
  {
    id: "VR-NA-HOANGTHILOAN",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/7/hoangthiloan",
    title: "Khu mộ Bà Hoàng Thị Loan",
    commune: "Xã Kim Liên",
    sceneCount: 7,
    lat: 18.6754,
    lng: 105.5249,
    csdlUids: [],
    extraTargetLinks: [
      { targetType: "destination", targetId: "44", maThucThe: "NA-DD-01-Z03", name: "Khu mộ Bà Hoàng Thị Loan" }
    ]
  },
  {
    id: "VR-NA-CHUNGSON",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/9/denchungson",
    title: "Đền Chung Sơn — Đền thờ Gia tiên Chủ tịch Hồ Chí Minh",
    commune: "Xã Kim Liên",
    sceneCount: 8,
    lat: 18.6682,
    lng: 105.5562,
    csdlUids: ["CSDL-2-704"]
  },
  {
    id: "VR-NA-CHUADAITUE",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/1/chuadaitue",
    title: "Chùa Đại Tuệ",
    commune: "Xã Đại Huệ",
    sceneCount: 10,
    lat: 18.7294,
    lng: 105.5297,
    csdlUids: ["CSDL-1-164"]
  },
  {
    id: "VR-NA-TRUONGBON",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/3/truongbon",
    title: "Khu di tích lịch sử Quốc gia Truông Bồn",
    commune: "Xã Bạch Hà",
    sceneCount: 12,
    lat: 18.8842,
    lng: 105.4178,
    csdlUids: ["CSDL-1-142", "CSDL-2-142"]
  },
  {
    id: "VR-NA-QTHCM",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/5/qthcm",
    title: "Quảng trường Hồ Chí Minh và Tượng đài Bác Hồ",
    commune: "Phường Trường Vinh",
    sceneCount: 6,
    lat: 18.6733,
    lng: 105.6923,
    csdlUids: ["CSDL-1-123", "CSDL-2-162"]
  },
  {
    id: "VR-NA-BAOTANGXOVIET",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/8/baotangxoviet",
    title: "Bảo tàng Nghệ An – Xô Viết Nghệ Tĩnh",
    commune: "Phường Thành Vinh",
    sceneCount: 12,
    lat: 18.6695,
    lng: 105.6708,
    csdlUids: ["CSDL-1-149"],
    extraTargetLinks: [
      { targetType: "destination", targetId: "1199", maThucThe: "BTNA-XVNT-001", name: "Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh" }
    ]
  },
  {
    id: "VR-NA-THANHCOVINH",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/9/thanhcovinh",
    title: "Di tích Quốc gia Thành cổ Vinh",
    commune: "Phường Thành Vinh",
    sceneCount: 4,
    lat: 18.6711,
    lng: 105.6699,
    csdlUids: ["CSDL-2-141"]
  },
  {
    id: "VR-NA-PHODIBOVINH",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/8/phodibo",
    title: "Phố đi bộ Thành phố Vinh",
    commune: "Phường Trường Vinh",
    sceneCount: 4,
    lat: 18.6725,
    lng: 105.6888,
    csdlUids: []
  },
  {
    id: "VR-NA-LEHONGPHONG",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/3/lehongphong",
    title: "Khu lưu niệm Tổng Bí thư Lê Hồng Phong",
    commune: "Xã Hưng Nguyên Nam",
    sceneCount: 5,
    lat: 18.6368,
    lng: 105.6184,
    csdlUids: ["CSDL-1-159", "CSDL-2-53"]
  },
  {
    id: "VR-NA-NGUYENTRUONGTO",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/3/nguyentruongto",
    title: "Khu mộ Danh nhân Nguyễn Trường Tộ",
    commune: "Xã Hưng Nguyên",
    sceneCount: 4,
    lat: 18.6512,
    lng: 105.6295,
    csdlUids: []
  },
  {
    id: "VR-NA-CUALO",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/8/cualo",
    title: "Không gian Biển Cửa Lò & Quảng trường Bình Minh",
    commune: "Phường Cửa Lò",
    sceneCount: 4,
    lat: 18.8025,
    lng: 105.7269,
    csdlUids: ["CSDL-4-42", "CSDL-3-25"]
  },
  {
    id: "VR-NA-LANCHAU",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/8/lanchau",
    title: "Đảo Lan Châu – Đảo Ngư – Chùa Song Ngư",
    commune: "Phường Cửa Lò",
    sceneCount: 11,
    lat: 18.8208,
    lng: 105.7242,
    csdlUids: ["CSDL-2-349"]
  },
  {
    id: "VR-NA-DENBACHMA",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/3/denbachma",
    title: "Di tích Quốc gia Đền Bạch Mã",
    commune: "Xã Kim Bảng",
    sceneCount: 6,
    lat: 18.7819,
    lng: 105.2895,
    csdlUids: ["CSDL-2-308"]
  },
  {
    id: "VR-NA-HANGTHAMOM",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/4/hangthamom",
    title: "Di tích khảo cổ Hang Thẩm Ồm",
    commune: "Xã Châu Tiến",
    sceneCount: 4,
    lat: 19.5742,
    lng: 105.0865,
    csdlUids: ["CSDL-2-143"]
  },
  {
    id: "VR-NA-HOATIEN",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/1/hoatien",
    title: "Làng du lịch cộng đồng Bản Hoa Tiến",
    commune: "Xã Châu Tiến",
    sceneCount: 8,
    lat: 19.5326,
    lng: 105.1182,
    csdlUids: ["CSDL-1-155"]
  },
  {
    id: "VR-NA-BANNUA",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/4/bannua",
    title: "Du lịch cộng đồng Bản Nưa & Suối nước Mọc",
    commune: "Xã Con Cuông",
    sceneCount: 8,
    lat: 19.0485,
    lng: 104.8524,
    csdlUids: ["CSDL-1-166"]
  },
  {
    id: "VR-NA-DUOCLIEU",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/6/duoclieu",
    title: "Khu trải nghiệm Dược liệu Pù Mát",
    commune: "Xã Con Cuông",
    sceneCount: 4,
    lat: 19.0412,
    lng: 104.8891,
    csdlUids: ["CSDL-1-148"]
  },
  {
    id: "VR-NA-HONMAT",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/1/honmat",
    title: "Khu du lịch sinh thái Hòn Mát",
    commune: "Xã Nghĩa Lộc",
    sceneCount: 6,
    lat: 19.3082,
    lng: 105.3821,
    csdlUids: ["CSDL-1-158"]
  },
  {
    id: "VR-NA-DOIHOAXUAN",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/1/doihoaxuan",
    title: "Đồi Hoa Xuân",
    commune: "Nghĩa Đàn",
    sceneCount: 4,
    lat: 19.3425,
    lng: 105.4125,
    csdlUids: []
  },
  {
    id: "VR-NA-BAOTANGVANHOA",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/1/baotangvanhoa",
    title: "Bảo tàng Văn hóa các Dân tộc miền Tây Nghệ An",
    commune: "Quỳ Hợp",
    sceneCount: 9,
    lat: 19.3238,
    lng: 105.1835,
    csdlUids: []
  },
  {
    id: "VR-NA-DENQUYLINH",
    type: "krpano-cubemap",
    tourPath: "vnpt-na/9/denquylinh",
    title: "Di tích lịch sử Đền Quy Lĩnh",
    commune: "Nghệ An",
    sceneCount: 6,
    lat: 18.8942,
    lng: 105.5921,
    csdlUids: ["CSDL-2-469"]
  },
  {
    id: "VR-NA-DENPHUONGCUONG",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/2/denphuongcuong",
    title: "Di tích Đền Phượng Cương",
    commune: "Nghệ An",
    sceneCount: 4,
    lat: 18.8615,
    lng: 105.6542,
    csdlUids: ["CSDL-2-205"]
  },
  {
    id: "VR-NA-PHUNGCHIKIEN",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/2/phungchikien",
    title: "Khu lưu niệm đồng chí Phùng Chí Kiên",
    commune: "Diễn Châu",
    sceneCount: 7,
    lat: 18.9952,
    lng: 105.5812,
    csdlUids: []
  },
  {
    id: "VR-NA-DENTHUONG",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/3/denthuong",
    title: "Di tích Đền Thượng",
    commune: "Xã Hợp Minh",
    sceneCount: 6,
    lat: 18.9624,
    lng: 105.4812,
    csdlUids: ["CSDL-2-316"]
  },
  {
    id: "VR-NA-VUCMAU",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/4/vucmau",
    title: "Danh thắng Hồ Vực Mấu",
    commune: "Hoàng Mai",
    sceneCount: 4,
    lat: 19.2618,
    lng: 105.6492,
    csdlUids: []
  },
  {
    id: "VR-NA-PHUNHUAN",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/5/phunhuan",
    title: "Đình Phú Nhuận & Nhà thờ họ Hoàng Trần",
    commune: "Đô Lương",
    sceneCount: 4,
    lat: 18.9025,
    lng: 105.3125,
    csdlUids: []
  },
  {
    id: "VR-NA-LUONGSON",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/5/luongson",
    title: "Đình Lương Sơn — Dấu ấn Xô Viết Nghệ Tĩnh 1930–1931",
    commune: "Đô Lương",
    sceneCount: 4,
    lat: 18.8856,
    lng: 105.3318,
    csdlUids: ["CSDL-2-187"]
  },
  {
    id: "VR-NA-CAYSANH",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/5/caysanh",
    title: "Cây Sanh Di sản trên 1.000 năm tuổi",
    commune: "Đô Lương",
    sceneCount: 4,
    lat: 18.8912,
    lng: 105.3084,
    csdlUids: []
  },
  {
    id: "VR-NA-DINHTRUPHAP",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/6/dinhtruphap",
    title: "Di tích Đình Trụ Pháp",
    commune: "Nghệ An",
    sceneCount: 4,
    lat: 18.9234,
    lng: 105.3621,
    csdlUids: ["CSDL-2-312"]
  },
  {
    id: "VR-NA-HOTUNGMAU",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/7/hotungmau",
    title: "Nhà thờ và Mộ đồng chí Hồ Tùng Mậu",
    commune: "Quỳnh Lưu",
    sceneCount: 9,
    lat: 19.1645,
    lng: 105.6412,
    csdlUids: []
  },
  {
    id: "VR-NA-BIENDIENHAI",
    type: "krpano-cubemap",
    tourPath: "vnpt-na2/9/biendienhai",
    title: "Bãi biển Diễn Hải",
    commune: "Diễn Châu",
    sceneCount: 4,
    lat: 18.9845,
    lng: 105.6295,
    csdlUids: []
  }
];

const parsedTourCache = new Map();
const inFlightTourParses = new Map();
const tileBufferCache = new Map();
const inFlightTileFetches = new Map();
const MAX_TILE_CACHE = 900;
const VR360_DISK_CACHE_DIR = path.resolve(__dirname, "..", "..", "database", "media", "vr360-tiles-cache");
let vr360DiskCacheDirReady = false;

function getTileDiskCachePath(cacheKey, assetRelPath) {
  const hash = crypto.createHash("sha256").update(cacheKey).digest("hex").slice(0, 28);
  const ext = path.extname(assetRelPath).toLowerCase() || ".jpg";
  return path.join(VR360_DISK_CACHE_DIR, `${hash}${ext}`);
}

function mimeFromExt(assetRelPath) {
  const ext = path.extname(assetRelPath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

function rememberTile(key, entry) {
  if (tileBufferCache.size >= MAX_TILE_CACHE) {
    const oldest = tileBufferCache.keys().next().value;
    tileBufferCache.delete(oldest);
  }
  tileBufferCache.set(key, entry);
}

function getAttr(tagStr, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*["']([^"']*)["']`, "i");
  const m = tagStr.match(re);
  return m ? m[1] : "";
}

function cleanSceneTitle(raw, idx) {
  if (!raw) return `Góc nhìn ${idx + 1}`;
  const stripped = raw.replace(/^\d+[_-]*/, "").trim();
  return stripped || `Góc nhìn ${idx + 1}`;
}

let cachedKimLienLocalMeta = null;
function loadKimLienLocalMeta(rootDir) {
  if (cachedKimLienLocalMeta) return cachedKimLienLocalMeta;
  const meta = { byLowerKey: new Map(), hotspotsByLowerKey: new Map() };
  try {
    const baseDir = rootDir || path.resolve(__dirname, "..");
    const klMetaPath = path.join(baseDir, "data", "kim-lien-vr360-canh-mo-ta.json");
    if (fs.existsSync(klMetaPath)) {
      const parsed = JSON.parse(fs.readFileSync(klMetaPath, "utf8"));
      (parsed.scenes || []).forEach((s) => {
        const k = String(s.key || s.id || "").trim().toLowerCase();
        if (!k) return;
        meta.byLowerKey.set(k, {
          titleVi: s.title ? String(s.title).trim() : null,
          titleEn: s.titleEn ? String(s.titleEn).trim() : null
        });
      });
      Object.entries(parsed.hotspotsByScene || {}).forEach(([scKey, list]) => {
        if (Array.isArray(list)) {
          meta.hotspotsByLowerKey.set(String(scKey).trim().toLowerCase(), list);
        }
      });
    }
  } catch (_) {}
  cachedKimLienLocalMeta = meta;
  return meta;
}

function parseKrpanoScenesFromXml(xml, { menuTitleByScene, stripS3Prefix = false, klMeta = null, startIdx = 0 }) {
  const out = [];
  const sceneRegex = /<scene\b([^>]*)>([\s\S]*?)<\/scene>/gi;
  let scMatch;
  let idx = startIdx;
  while ((scMatch = sceneRegex.exec(xml)) !== null) {
    const attrs = scMatch[1];
    const body = scMatch[2];
    const name = getAttr(attrs, "name");
    const rawTitle = getAttr(attrs, "title");
    let thumbUrl = getAttr(attrs, "thumburl");
    if (stripS3Prefix && thumbUrl.startsWith(STARGLOBAL_KL_S3_PREFIX)) {
      thumbUrl = "sg/" + thumbUrl.slice(STARGLOBAL_KL_S3_PREFIX.length);
    }

    const viewTag = (body.match(/<view\b[^>]*>/i) || [""])[0];
    const hlookat = normalizeYaw(parseFloat(getAttr(viewTag, "hlookat")) || 0);
    const vlookat = clampPitch(parseFloat(getAttr(viewTag, "vlookat")) || 0);
    const fov = parseFloat(getAttr(viewTag, "fov")) || 95;

    const cubeMatches = [...body.matchAll(/<cube\b[^>]*>/gi)].map((m) => m[0]);
    const cubeTag = cubeMatches.find((t) => /\bmultires\s*=/i.test(t)) || cubeMatches[0] || "";
    let cubeUrlPattern = getAttr(cubeTag, "url");
    if (stripS3Prefix && cubeUrlPattern.startsWith(STARGLOBAL_KL_S3_PREFIX)) {
      cubeUrlPattern = "sg/" + cubeUrlPattern.slice(STARGLOBAL_KL_S3_PREFIX.length);
    }
    const multiresStr = getAttr(cubeTag, "multires");
    const nums = multiresStr
      .split(",")
      .map((n) => parseInt(n.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);

    const tileSize = nums[0] || 512;
    const levelSizes = nums.slice(1);
    let chosenLevelIdx = 0;
    for (let i = 0; i < levelSizes.length; i++) {
      if (levelSizes[i] <= 2048) chosenLevelIdx = i;
    }
    let uhdLevelIdx = chosenLevelIdx;
    for (let i = chosenLevelIdx; i < levelSizes.length; i++) {
      if (levelSizes[i] <= 3600) uhdLevelIdx = i;
    }

    const hotspots = [];
    const hsRegex = /<hotspot\b([^>]*)>/gi;
    let hsMatch;
    while ((hsMatch = hsRegex.exec(body)) !== null) {
      const hsAttrs = hsMatch[1];
      const onclick = getAttr(hsAttrs, "onclick");
      const linkedAttr = getAttr(hsAttrs, "linkedscene");
      const targetMatch = onclick.match(/loadscene\(\s*['"]?([a-z0-9_()+-]+)['"]?/i);
      const targetScene = (targetMatch && targetMatch[1]) || linkedAttr || "";
      if (targetScene) {
        const ath = normalizeYaw(parseFloat(getAttr(hsAttrs, "ath")) || 0);
        const atv = clampPitch(parseFloat(getAttr(hsAttrs, "atv")) || 0);
        hotspots.push({
          targetScene,
          ath,
          atv
        });
      }
    }

    if (klMeta && hotspots.length === 0 && name) {
      const extHs = klMeta.hotspotsByLowerKey.get(name.toLowerCase()) || [];
      extHs.forEach((h) => {
        const tgt = h.targetKey || h.target || "";
        if (tgt) {
          hotspots.push({
            targetScene: tgt,
            targetLabel: h.label || "",
            targetLabelEn: h.labelEn || null,
            ath: normalizeYaw(h.ath),
            atv: clampPitch(h.atv)
          });
        }
      });
    }

    if (name && cubeUrlPattern && levelSizes.length > 0) {
      const localMeta = klMeta ? klMeta.byLowerKey.get(name.toLowerCase()) : null;
      const labelVi =
        (menuTitleByScene && menuTitleByScene.get(name)) ||
        (localMeta && localMeta.titleVi) ||
        cleanSceneTitle(rawTitle, idx);
      const labelEn = (localMeta && localMeta.titleEn) || null;

      out.push({
        name,
        label: labelVi,
        labelEn,
        labelLo: null,
        thumbPath: thumbUrl || null,
        view: {
          hlookat,
          vlookat,
          fov: Math.min(115, Math.max(65, fov))
        },
        cube: {
          pattern: cubeUrlPattern,
          tileSize,
          levels: levelSizes,
          previewLevel: 1,
          hdLevel: chosenLevelIdx + 1,
          hdFaceSize: levelSizes[chosenLevelIdx],
          uhdLevel: uhdLevelIdx + 1,
          uhdFaceSize: levelSizes[uhdLevelIdx],
          previewFaceSize: levelSizes[0]
        },
        hotspots
      });
      idx += 1;
    }
  }
  return out;
}

async function fetchAndParseVr3dTour(tourPath, rootDir) {
  const cleanTour = String(tourPath || "").replace(/^\/+|\/+$/g, "");
  if (!ALLOWED_TOUR_RE.test(cleanTour)) {
    throw new Error("Đường dẫn tour VR360 không hợp lệ.");
  }
  if (parsedTourCache.has(cleanTour)) {
    return parsedTourCache.get(cleanTour);
  }
  if (inFlightTourParses.has(cleanTour)) {
    return inFlightTourParses.get(cleanTour);
  }

  const parsePromise = (async () => {
  const ua = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
  };

  const [htmlRes, xmlRes] = await Promise.all([
    fetch(`${VR3D_ORIGIN}/${cleanTour}/index.html`, { headers: ua, signal: AbortSignal.timeout(9000) }).catch(() => ({ ok: false })),
    fetch(`${VR3D_ORIGIN}/${cleanTour}/tour.xml`, { headers: ua, signal: AbortSignal.timeout(9000) })
  ]);

  if (!xmlRes.ok) {
    throw new Error(`Không tải được cấu hình 360° (HTTP ${xmlRes.status}).`);
  }

  const html = htmlRes.ok ? await htmlRes.text() : "";
  const xml = await xmlRes.text();

  const pageTitle = ((html.match(/<title>([^<]+)<\/title>/i) || [])[1] || cleanTour)
    .replace(/^Virtual\s*tour\s*360\s*/i, "")
    .trim();

  // Trích xuất tên cảnh Tiếng Việt từ menu trong chi-muc.html
  const menuTitleByScene = new Map();
  const liRegex = /<li[^>]*data-scene=["']([^"']+)["'][^>]*>([\s\S]*?)<\/li>/gi;
  let liMatch;
  while ((liMatch = liRegex.exec(html)) !== null) {
    const scName = liMatch[1].trim();
    const scLabel = liMatch[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (scName && scLabel) menuTitleByScene.set(scName, scLabel);
  }

  const scenes = [];
  const seenLowerNames = new Set();
  const appendUnique = (arr) => {
    arr.forEach((sc) => {
      const k = sc.name.toLowerCase();
      if (!seenLowerNames.has(k)) {
        seenLowerNames.add(k);
        scenes.push(sc);
      }
    });
  };

  // Riêng Khu di tích Quốc gia đặc biệt Kim Liên: gộp trọn bộ cảnh các phân khu (Nhà cụ Phó Bảng, Giếng Cốc, Ao Sen, Nhà tưởng niệm...) + Đình Làng Sen
  if (cleanTour.toLowerCase() === "vnpt-na/10/langsen") {
    try {
      const klMeta = loadKimLienLocalMeta(rootDir);
      const [gd2Res, upRes] = await Promise.all([
        fetch(`${STARGLOBAL_KL_XML_ORIGIN}/tour_xml/tour_gd2.xml`, { headers: ua, signal: AbortSignal.timeout(9000) }),
        fetch(`${STARGLOBAL_KL_XML_ORIGIN}/upload/tour.xml`, { headers: ua, signal: AbortSignal.timeout(9000) })
      ]);
      if (gd2Res.ok) {
        const gd2Xml = await gd2Res.text();
        appendUnique(
          parseKrpanoScenesFromXml(gd2Xml, {
            menuTitleByScene: null,
            stripS3Prefix: true,
            klMeta,
            startIdx: scenes.length
          })
        );
      }
      if (upRes.ok) {
        const upXml = await upRes.text();
        appendUnique(
          parseKrpanoScenesFromXml(upXml, {
            menuTitleByScene: null,
            stripS3Prefix: true,
            klMeta,
            startIdx: scenes.length
          })
        );
      }
    } catch (_) {}
  }

  appendUnique(
    parseKrpanoScenesFromXml(xml, {
      menuTitleByScene,
      stripS3Prefix: false,
      klMeta: null,
      startIdx: scenes.length
    })
  );

  // Gắn tên Tiếng Việt, ảnh thu nhỏ của cảnh đích & danh sách cảnh liên kết trực tiếp
  const sceneByLower = new Map(scenes.map((s) => [s.name.toLowerCase(), s]));
  scenes.forEach((s, i) => {
    s.hotspots = s.hotspots
      .map((h) => {
        const targetObj = sceneByLower.get(String(h.targetScene || "").toLowerCase());
        if (!targetObj || targetObj.name === s.name) return null;
        return {
          ...h,
          targetScene: targetObj.name,
          ath: normalizeYaw(h.ath),
          atv: clampPitch(h.atv),
          targetLabel: h.targetLabel || targetObj.label || targetObj.name,
          targetLabelEn: h.targetLabelEn || targetObj.labelEn || null,
          targetThumbPath: targetObj.thumbPath || null
        };
      })
      .filter(Boolean);

    const seenTargets = new Set();
    const linkedScenes = [];
    s.hotspots.forEach((h) => {
      if (!seenTargets.has(h.targetScene)) {
        seenTargets.add(h.targetScene);
        linkedScenes.push({
          targetScene: h.targetScene,
          targetLabel: h.targetLabel,
          targetLabelEn: h.targetLabelEn || null,
          targetThumbPath: h.targetThumbPath,
          ath: h.ath,
          atv: h.atv
        });
      }
    });

    // Nếu một cảnh cuối chưa gắn hotspot trong XML, tự động nối sang cảnh liền kề trong cùng tour
    if (linkedScenes.length === 0 && scenes.length > 1) {
      const nextSc = scenes[(i + 1) % scenes.length];
      linkedScenes.push({
        targetScene: nextSc.name,
        targetLabel: nextSc.label,
        targetLabelEn: nextSc.labelEn || null,
        targetThumbPath: nextSc.thumbPath,
        ath: normalizeYaw(s.view.hlookat || 0),
        atv: 12
      });
      if (scenes.length > 2) {
        const prevSc = scenes[(i - 1 + scenes.length) % scenes.length];
        linkedScenes.push({
          targetScene: prevSc.name,
          targetLabel: prevSc.label,
          targetLabelEn: prevSc.labelEn || null,
          targetThumbPath: prevSc.thumbPath,
          ath: normalizeYaw((s.view.hlookat || 0) + 180),
          atv: 12
        });
      }
    }
    s.linkedScenes = linkedScenes;
  });

  const payload = {
    tourPath: cleanTour,
    title: cleanTour.toLowerCase() === "vnpt-na/10/langsen" ? "Khu di tích Quốc gia đặc biệt Kim Liên & Làng Sen" : pageTitle,
    externalTourUrl: `${VR3D_ORIGIN}/${cleanTour}/`,
    sceneCount: scenes.length,
    scenes
  };

  parsedTourCache.set(cleanTour, payload);
  return payload;
  })();

  inFlightTourParses.set(cleanTour, parsePromise);
  try {
    return await parsePromise;
  } finally {
    inFlightTourParses.delete(cleanTour);
  }
}

async function fetchVr3dAsset(tourPath, assetRelPath) {
  const cleanTour = String(tourPath || "").replace(/^\/+|\/+$/g, "");
  const cleanAsset = String(assetRelPath || "").replace(/^\/+/, "");
  if (!ALLOWED_TOUR_RE.test(cleanTour)) {
    throw new Error("Tour không nằm trong danh sách cho phép.");
  }

  const isStarGlobalKimLienAsset =
    cleanTour.toLowerCase() === "vnpt-na/10/langsen" &&
    /^sg\/(?:gd2|upload)\/panos\/[a-z0-9._()/-]+\.(?:jpg|jpeg|png|webp)$/i.test(cleanAsset) &&
    !cleanAsset.includes("..");

  const isVr3dPanoAsset =
    /^panos\/[a-z0-9._/-]+\.(?:jpg|jpeg|png|webp)$/i.test(cleanAsset) && !cleanAsset.includes("..");

  if (!isStarGlobalKimLienAsset && !isVr3dPanoAsset) {
    throw new Error("Đường dẫn ảnh panorama không hợp lệ.");
  }

  const cacheKey = `${cleanTour}::${cleanAsset}`;
  if (tileBufferCache.has(cacheKey)) {
    return tileBufferCache.get(cacheKey);
  }

  const diskCachePath = getTileDiskCachePath(cacheKey, cleanAsset);
  if (process.env.NODE_ENV !== "test" && !process.env.VITEST) {
    try {
      const diskBuf = await fs.promises.readFile(diskCachePath);
      if (diskBuf && diskBuf.length > 0) {
        const diskEntry = { buf: diskBuf, contentType: mimeFromExt(cleanAsset) };
        rememberTile(cacheKey, diskEntry);
        return diskEntry;
      }
    } catch (_) {}
  }

  if (inFlightTileFetches.has(cacheKey)) {
    return inFlightTileFetches.get(cacheKey);
  }

  const fetchPromise = (async () => {
    const remoteUrl = isStarGlobalKimLienAsset
      ? `${STARGLOBAL_KL_S3_PREFIX}${cleanAsset.slice(3)}`
      : `${VR3D_ORIGIN}/${cleanTour}/${cleanAsset}`;

    const headers = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
    };
    if (isStarGlobalKimLienAsset) {
      headers.Referer = "https://sanpham.starglobal3d.com/";
      headers.Origin = "https://sanpham.starglobal3d.com";
    }

    const resp = await fetch(remoteUrl, {
      headers,
      signal: AbortSignal.timeout(9000)
    });

    if (!resp.ok) {
      const err = new Error(`Upstream HTTP ${resp.status}`);
      err.statusCode = resp.status;
      throw err;
    }

    const buf = Buffer.from(await resp.arrayBuffer());
    const contentType = resp.headers.get("content-type") || mimeFromExt(cleanAsset);
    const entry = { buf, contentType };
    rememberTile(cacheKey, entry);

    if (process.env.NODE_ENV !== "test" && !process.env.VITEST) {
      try {
        if (!vr360DiskCacheDirReady) {
          await fs.promises.mkdir(VR360_DISK_CACHE_DIR, { recursive: true });
          vr360DiskCacheDirReady = true;
        }
        await fs.promises.writeFile(diskCachePath, buf);
      } catch (_) {}
    }

    return entry;
  })();

  inFlightTileFetches.set(cacheKey, fetchPromise);
  try {
    return await fetchPromise;
  } finally {
    inFlightTileFetches.delete(cacheKey);
  }
}

function listLocalPanoFiles(rootDir) {
  const dir = path.join(rootDir, "assets", "vr360");
  const result = {};
  try {
    if (!fs.existsSync(dir)) return result;
    const files = fs.readdirSync(dir);
    files.forEach((f) => {
      const fullPath = path.join(dir, f);
      if (!fs.statSync(fullPath).isFile()) return;
      const ext = path.extname(f).toLowerCase();
      if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
        const base = path.basename(f, ext);
        result[base] = `/vr360-assets/vr360/${encodeURIComponent(f)}`;
      }
    });
  } catch (_) {}
  return result;
}

function getExtensionsFilePath(rootDir) {
  return path.join(rootDir, "data", "vr360-tu-chinh-mo-rong.json");
}

function loadCustomExtensions(rootDir) {
  const filePath = getExtensionsFilePath(rootDir);
  try {
    if (!fs.existsSync(filePath)) {
      return { updatedAt: null, tours: {} };
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!parsed || typeof parsed !== "object") return { updatedAt: null, tours: {} };
    if (!parsed.tours || typeof parsed.tours !== "object") parsed.tours = {};
    return parsed;
  } catch (_) {
    return { updatedAt: null, tours: {} };
  }
}

function saveCustomExtensions(rootDir, store) {
  const dataDir = path.join(rootDir, "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  store.updatedAt = new Date().toISOString();
  const filePath = getExtensionsFilePath(rootDir);
  fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf8");
  return store;
}

function detectImageExtension(buf, fallbackName) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return ".png";
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return ".webp";
  }
  const ext = path.extname(String(fallbackName || "")).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) return ext === ".jpeg" ? ".jpg" : ext;
  return null;
}

function saveUploadedPanoImage(rootDir, originalName, buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 64) {
    throw new Error("Tệp ảnh 360° trống hoặc không hợp lệ.");
  }
  if (buffer.length > 45 * 1024 * 1024) {
    throw new Error("Dung lượng ảnh vượt quá giới hạn 45MB.");
  }
  const ext = detectImageExtension(buffer, originalName);
  if (!ext) {
    throw new Error("Chỉ hỗ trợ định dạng ảnh Panorama 360° (.jpg, .png, .webp).");
  }

  const customDir = path.join(rootDir, "assets", "vr360", "custom");
  if (!fs.existsSync(customDir)) fs.mkdirSync(customDir, { recursive: true });

  const rawStem = path.basename(String(originalName || "pano360"), path.extname(String(originalName || "")));
  const safeStem = rawStem
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42)
    .toLowerCase() || "pano360";

  const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const fileName = `${safeStem}-${uniqueSuffix}${ext}`;
  const outPath = path.join(customDir, fileName);
  fs.writeFileSync(outPath, buffer);

  return {
    fileName,
    url: `/vr360-assets/vr360/custom/${encodeURIComponent(fileName)}`,
    sizeBytes: buffer.length
  };
}

function cloneSceneForMerge(sc) {
  const sName = sc.name || sc.id || "scene";
  return {
    ...sc,
    sceneType: sc.sceneType || (sc.panoramaUrl ? "equirect" : "cubemap"),
    view: { ...(sc.view || { hlookat: 0, vlookat: 0, fov: 95 }) },
    cube: sc.cube ? { ...sc.cube, levels: [...(sc.cube.levels || [])] } : null,
    hotspots: (sc.hotspots || []).map((h, idx) => ({
      ...h,
      id: h.id || `bhs_${sName}__${h.targetScene || "spot"}__${idx}`,
      fromScene: h.fromScene || sName,
      hotspotType: h.hotspotType || "scene"
    }))
  };
}

function ensureTourExtensionEntry(store, cleanTour) {
  if (!store.tours[cleanTour]) {
    store.tours[cleanTour] = {
      tourKey: cleanTour,
      title: "",
      commune: "",
      csdlUid: "",
      lat: null,
      lng: null,
      defaultScene: "",
      customScenes: [],
      customHotspots: [],
      sceneOverrides: {},
      hotspotOverrides: {},
      hiddenScenes: [],
      hiddenHotspots: []
    };
  }
  const entry = store.tours[cleanTour];
  if (!Array.isArray(entry.customScenes)) entry.customScenes = [];
  if (!Array.isArray(entry.customHotspots)) entry.customHotspots = [];
  if (!entry.sceneOverrides || typeof entry.sceneOverrides !== "object") entry.sceneOverrides = {};
  if (!entry.hotspotOverrides || typeof entry.hotspotOverrides !== "object") entry.hotspotOverrides = {};
  if (!Array.isArray(entry.hiddenScenes)) entry.hiddenScenes = [];
  if (!Array.isArray(entry.hiddenHotspots)) entry.hiddenHotspots = [];
  if (typeof entry.defaultScene !== "string") entry.defaultScene = "";
  return entry;
}

function isTourExtensionEmpty(entry) {
  if (!entry) return true;
  return (
    (!entry.customScenes || entry.customScenes.length === 0) &&
    (!entry.customHotspots || entry.customHotspots.length === 0) &&
    (!entry.sceneOverrides || Object.keys(entry.sceneOverrides).length === 0) &&
    (!entry.hotspotOverrides || Object.keys(entry.hotspotOverrides).length === 0) &&
    (!entry.hiddenScenes || entry.hiddenScenes.length === 0) &&
    (!entry.hiddenHotspots || entry.hiddenHotspots.length === 0) &&
    !entry.defaultScene
  );
}

function rebuildSceneLinksAndLabels(scenes) {
  const sceneByName = new Map(scenes.map((s) => [s.name, s]));

  scenes.forEach((s, i) => {
    s.hotspots = (s.hotspots || []).filter((h) => {
      if ((h.hotspotType || "scene") === "info") return true;
      return sceneByName.has(h.targetScene) && h.targetScene !== s.name;
    });
    s.hotspots.forEach((h) => {
      if ((h.hotspotType || "scene") === "info") {
        h.targetLabel = h.targetLabel || h.infoTitle || "Thông tin điểm đến";
        return;
      }
      const targetObj = sceneByName.get(h.targetScene);
      if (!h.targetLabel || (!h.isCustom && !h.isModified)) {
        h.targetLabel =
          ((h.isCustom || h.isModified) && h.targetLabel) ||
          (targetObj && targetObj.label) ||
          h.targetScene;
      }
      if (!h.targetLabelEn && targetObj && targetObj.labelEn) {
        h.targetLabelEn = targetObj.labelEn;
      }
      h.targetThumbPath = (targetObj && (targetObj.thumbUrl || targetObj.thumbPath)) || null;
    });

    const seenTargets = new Set();
    const linkedScenes = [];
    s.hotspots.forEach((h) => {
      if ((h.hotspotType || "scene") === "info") return;
      if (!seenTargets.has(h.targetScene)) {
        seenTargets.add(h.targetScene);
        linkedScenes.push({
          id: h.id || null,
          isCustom: Boolean(h.isCustom),
          isModified: Boolean(h.isModified),
          targetScene: h.targetScene,
          targetLabel: h.targetLabel,
          targetLabelEn: h.targetLabelEn || null,
          targetThumbPath: h.targetThumbPath,
          ath: normalizeYaw(h.ath),
          atv: clampPitch(h.atv)
        });
      }
    });

    if (linkedScenes.length === 0 && scenes.length > 1) {
      const nextSc = scenes[(i + 1) % scenes.length];
      linkedScenes.push({
        targetScene: nextSc.name,
        targetLabel: nextSc.label,
        targetLabelEn: nextSc.labelEn || null,
        targetThumbPath: nextSc.thumbUrl || nextSc.thumbPath || null,
        ath: normalizeYaw((s.view && s.view.hlookat) || 0),
        atv: 12
      });
      if (scenes.length > 2) {
        const prevSc = scenes[(i - 1 + scenes.length) % scenes.length];
        linkedScenes.push({
          targetScene: prevSc.name,
          targetLabel: prevSc.label,
          targetLabelEn: prevSc.labelEn || null,
          targetThumbPath: prevSc.thumbUrl || prevSc.thumbPath || null,
          ath: normalizeYaw(((s.view && s.view.hlookat) || 0) + 180),
          atv: 12
        });
      }
    }
    s.linkedScenes = linkedScenes;
  });

  return scenes;
}

function mergeTourWithCustomExtensions(baseTourPayload, tourExt) {
  const hiddenScenesSet = new Set((tourExt && Array.isArray(tourExt.hiddenScenes)) ? tourExt.hiddenScenes : []);
  const hiddenHotspotsSet = new Set((tourExt && Array.isArray(tourExt.hiddenHotspots)) ? tourExt.hiddenHotspots : []);
  const sceneOverrides = (tourExt && tourExt.sceneOverrides && typeof tourExt.sceneOverrides === "object")
    ? tourExt.sceneOverrides
    : {};
  const hotspotOverrides = (tourExt && tourExt.hotspotOverrides && typeof tourExt.hotspotOverrides === "object")
    ? tourExt.hotspotOverrides
    : {};

  const rawBaseScenes = (baseTourPayload.scenes || []).map(cloneSceneForMerge);
  const customScenes = (tourExt && Array.isArray(tourExt.customScenes)) ? tourExt.customScenes : [];
  const customHotspots = (tourExt && Array.isArray(tourExt.customHotspots)) ? tourExt.customHotspots : [];

  let scenes = rawBaseScenes.filter((s) => !hiddenScenesSet.has(s.name));
  // An toàn: nếu không có customScene nào và tất cả cảnh gốc đều bị ẩn nhầm, giữ lại cảnh đầu tiên để tour không rỗng
  if (scenes.length === 0 && customScenes.length === 0 && rawBaseScenes.length > 0) {
    scenes = [rawBaseScenes[0]];
  }

  customScenes.forEach((cs) => {
    if (!cs || !cs.name || !cs.panoramaUrl) return;
    if (scenes.some((s) => s.name === cs.name)) return;
    scenes.push({
      id: cs.id || cs.name,
      name: cs.name,
      label: cs.label || "Góc nhìn 360° bổ sung",
      labelEn: cs.labelEn || "",
      labelLo: cs.labelLo || "",
      description: cs.description || "",
      sceneType: "equirect",
      isCustom: true,
      panoramaUrl: cs.panoramaUrl,
      thumbUrl: cs.thumbUrl || cs.panoramaUrl,
      thumbPath: cs.thumbUrl || cs.panoramaUrl,
      view: {
        hlookat: Number(cs.view && cs.view.hlookat) || 0,
        vlookat: Number(cs.view && cs.view.vlookat) || 0,
        fov: Number(cs.view && cs.view.fov) || 95
      },
      cube: null,
      hotspots: [],
      createdAt: cs.createdAt || null,
      updatedAt: cs.updatedAt || null
    });
  });

  // Áp dụng ghi đè thông tin cảnh (cho phép sửa tên, mô tả, ảnh thay thế, góc nhìn mở đầu của cả cảnh gốc)
  scenes.forEach((s) => {
    const ov = sceneOverrides[s.name];
    if (ov && typeof ov === "object") {
      if (typeof ov.label === "string" && ov.label.trim()) s.label = ov.label.trim();
      if (typeof ov.labelEn === "string") s.labelEn = ov.labelEn.trim();
      if (typeof ov.labelLo === "string") s.labelLo = ov.labelLo.trim();
      if (typeof ov.description === "string") s.description = ov.description.trim();
      if (typeof ov.panoramaUrl === "string" && ov.panoramaUrl.trim()) {
        s.sceneType = "equirect";
        s.panoramaUrl = ov.panoramaUrl.trim();
        s.thumbUrl = (ov.thumbUrl && ov.thumbUrl.trim()) || s.panoramaUrl;
        s.thumbPath = s.thumbUrl;
        s.cube = null;
      }
      if (ov.view && typeof ov.view === "object") {
        s.view = {
          hlookat: Number.isFinite(Number(ov.view.hlookat)) ? normalizeYaw(ov.view.hlookat) : (s.view && s.view.hlookat) || 0,
          vlookat: Number.isFinite(Number(ov.view.vlookat)) ? clampPitch(ov.view.vlookat) : (s.view && s.view.vlookat) || 0,
          fov: Number.isFinite(Number(ov.view.fov))
            ? Math.max(5, Math.min(125, Number(ov.view.fov)))
            : (s.view && s.view.fov) || 95
        };
      }
      s.isModified = true;
    }

    // Lọc bỏ các điểm nối gốc đã bị Admin ẩn/xóa & áp dụng chỉnh sửa trên điểm nối gốc
    s.hotspots = (s.hotspots || [])
      .filter((h) => !hiddenHotspotsSet.has(h.id))
      .map((h) => {
        const hov = hotspotOverrides[h.id];
        if (!hov || typeof hov !== "object") return h;
        const nextH = { ...h, isModified: true };
        if (typeof hov.targetScene === "string" && hov.targetScene.trim()) {
          nextH.targetScene = hov.targetScene.trim();
        }
        if (typeof hov.targetLabel === "string" && hov.targetLabel.trim()) {
          nextH.targetLabel = hov.targetLabel.trim();
        }
        if (typeof hov.targetLabelEn === "string") {
          nextH.targetLabelEn = hov.targetLabelEn.trim();
        }
        if (typeof hov.infoTitle === "string") nextH.infoTitle = hov.infoTitle.trim();
        if (typeof hov.infoBody === "string") nextH.infoBody = hov.infoBody.trim();
        if (typeof hov.infoImageUrl === "string") nextH.infoImageUrl = hov.infoImageUrl.trim();
        if (Number.isFinite(Number(hov.ath))) nextH.ath = normalizeYaw(hov.ath);
        if (Number.isFinite(Number(hov.atv))) nextH.atv = clampPitch(hov.atv);
        return nextH;
      });
  });

  const byName = new Map(scenes.map((s) => [s.name, s]));
  customHotspots.forEach((ch) => {
    if (!ch || !ch.fromScene) return;
    const fromSc = byName.get(ch.fromScene);
    if (!fromSc) return;
    const hsType = ch.hotspotType === "info" ? "info" : "scene";
    if (hsType === "info") {
      fromSc.hotspots.push({
        id: ch.id,
        hotspotType: "info",
        fromScene: ch.fromScene,
        targetScene: "",
        targetLabel: ch.targetLabel || ch.infoTitle || "Thông tin thuyết minh",
        infoTitle: ch.infoTitle || ch.targetLabel || "Thông tin thuyết minh",
        infoBody: ch.infoBody || "",
        infoImageUrl: ch.infoImageUrl || "",
        ath: normalizeYaw(ch.ath),
        atv: clampPitch(ch.atv),
        isCustom: true,
        createdAt: ch.createdAt || null,
        updatedAt: ch.updatedAt || null
      });
      return;
    }
    if (!ch.targetScene) return;
    const toSc = byName.get(ch.targetScene);
    if (!toSc || fromSc.name === toSc.name) return;
    fromSc.hotspots.push({
      id: ch.id,
      hotspotType: "scene",
      fromScene: ch.fromScene,
      targetScene: ch.targetScene,
      targetLabel: ch.targetLabel || toSc.label,
      targetLabelEn: ch.targetLabelEn || "",
      ath: normalizeYaw(ch.ath),
      atv: clampPitch(ch.atv),
      isCustom: true,
      createdAt: ch.createdAt || null,
      updatedAt: ch.updatedAt || null
    });
  });

  rebuildSceneLinksAndLabels(scenes);

  const preferredDefault =
    (tourExt && tourExt.defaultScene && byName.has(tourExt.defaultScene) && tourExt.defaultScene) ||
    (baseTourPayload.defaultScene && byName.has(baseTourPayload.defaultScene) && baseTourPayload.defaultScene) ||
    (scenes[0] && scenes[0].name) ||
    null;

  const hiddenSceneCount = hiddenScenesSet.size;
  const hiddenHotspotCount = hiddenHotspotsSet.size;
  const modifiedSceneCount = Object.keys(sceneOverrides).length;
  const modifiedHotspotCount = Object.keys(hotspotOverrides).length;

  return {
    ...baseTourPayload,
    title: (tourExt && tourExt.title) || baseTourPayload.title,
    commune: (tourExt && tourExt.commune) || baseTourPayload.commune,
    defaultScene: preferredDefault,
    sceneCount: scenes.length,
    customSceneCount: customScenes.length,
    customHotspotCount: customHotspots.length,
    hiddenSceneCount,
    hiddenHotspotCount,
    modifiedSceneCount,
    modifiedHotspotCount,
    hasAdminCustomizations: Boolean(
      customScenes.length ||
        customHotspots.length ||
        hiddenSceneCount ||
        hiddenHotspotCount ||
        modifiedSceneCount ||
        modifiedHotspotCount ||
        (tourExt && tourExt.defaultScene)
    ),
    scenes
  };
}

async function getTourPayload(rootDir, tourPath) {
  const cleanTour = String(tourPath || "").replace(/^\/+|\/+$/g, "");
  if (!isValidTourKey(cleanTour)) {
    throw new Error("Đường dẫn tour VR360 không hợp lệ.");
  }

  const store = loadCustomExtensions(rootDir);
  const tourExt = store.tours[cleanTour] || null;

  if (ALLOWED_CUSTOM_TOUR_RE.test(cleanTour)) {
    const uid = cleanTour.slice("custom/".length);
    const localPanos = listLocalPanoFiles(rootDir);
    const baseScenes = [];
    if (localPanos[uid]) {
      baseScenes.push({
        name: "scene_local_root",
        label: (tourExt && tourExt.title) ? `${tourExt.title} — Toàn cảnh` : "Góc nhìn 360° chính",
        sceneType: "equirect",
        isCustom: false,
        panoramaUrl: localPanos[uid],
        thumbUrl: localPanos[uid],
        thumbPath: localPanos[uid],
        view: { hlookat: 0, vlookat: 0, fov: 95 },
        cube: null,
        hotspots: []
      });
    }
    const basePayload = {
      tourPath: cleanTour,
      title: (tourExt && tourExt.title) || `Không gian 360° (${uid})`,
      commune: (tourExt && tourExt.commune) || "Nghệ An",
      externalTourUrl: null,
      isCustomTour: true,
      sceneCount: baseScenes.length,
      scenes: baseScenes
    };
    return mergeTourWithCustomExtensions(basePayload, tourExt);
  }

  let baseTour;
  try {
    baseTour = await fetchAndParseVr3dTour(cleanTour, rootDir);
  } catch (err) {
    if (tourExt && Array.isArray(tourExt.customScenes) && tourExt.customScenes.length > 0) {
      baseTour = {
        tourPath: cleanTour,
        title: tourExt.title || cleanTour,
        externalTourUrl: `${VR3D_ORIGIN}/${cleanTour}/`,
        sceneCount: 0,
        scenes: []
      };
    } else {
      throw err;
    }
  }
  return mergeTourWithCustomExtensions(baseTour, tourExt);
}

async function addCustomSceneOrHotspot(rootDir, payload) {
  const cleanTour = String(payload && payload.tourKey ? payload.tourKey : "").replace(/^\/+|\/+$/g, "");
  if (!isValidTourKey(cleanTour)) {
    throw new Error("Mã tour VR360 không hợp lệ.");
  }

  const store = loadCustomExtensions(rootDir);
  const entry = ensureTourExtensionEntry(store, cleanTour);
  const meta = (payload && payload.tourMeta) || {};
  if (meta.title && !entry.title) entry.title = String(meta.title).trim();
  if (meta.commune && !entry.commune) entry.commune = String(meta.commune).trim();
  if (meta.csdlUid) entry.csdlUid = String(meta.csdlUid).trim();
  if (Number.isFinite(Number(meta.lat))) entry.lat = Number(meta.lat);
  if (Number.isFinite(Number(meta.lng))) entry.lng = Number(meta.lng);

  const nowIso = new Date().toISOString();
  const stamp = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const rawMode = String((payload && payload.mode) || "new-scene");
  const mode =
    rawMode === "existing-scene"
      ? "existing-scene"
      : rawMode === "info-spot"
        ? "info-spot"
        : "new-scene";
  const fromScene = String(payload.fromScene || "").trim();
  const ath = normalizeYaw(payload.ath);
  const atv = clampPitch(Number.isFinite(Number(payload.atv)) ? Number(payload.atv) : 8);

  let createdScene = null;
  let createdHotspot = null;

  if (mode === "new-scene") {
    const label = String(payload.label || "").trim();
    const panoramaUrl = String(payload.panoramaUrl || "").trim();
    if (!label) {
      throw new Error("Vui lòng nhập tên địa điểm / góc nhìn 360° mới.");
    }
    if (
      !panoramaUrl ||
      !(
        panoramaUrl.startsWith("/assets/vr360/") ||
        panoramaUrl.startsWith("/vr360-assets/vr360/") ||
        /^https?:\/\//i.test(panoramaUrl)
      )
    ) {
      throw new Error("Đường dẫn ảnh Panorama 360° không hợp lệ. Hãy tải ảnh lên hoặc nhập URL hợp lệ.");
    }

    createdScene = {
      id: `csc_${stamp}`,
      name: `scene_custom_${stamp}`,
      label,
      labelEn: String(payload.labelEn || "").trim(),
      labelLo: String(payload.labelLo || "").trim(),
      description: String(payload.description || "").trim(),
      sceneType: "equirect",
      isCustom: true,
      panoramaUrl,
      thumbUrl: panoramaUrl,
      view: {
        hlookat: normalizeYaw(payload.initialYaw),
        vlookat: clampPitch(payload.initialPitch),
        fov: 95
      },
      createdAt: nowIso
    };
    entry.customScenes.push(createdScene);
    if (payload.setAsDefaultScene) {
      entry.defaultScene = createdScene.name;
    }

    if (fromScene) {
      createdHotspot = {
        id: `chs_${stamp}_fwd`,
        hotspotType: "scene",
        fromScene,
        targetScene: createdScene.name,
        targetLabel: label,
        ath,
        atv,
        isCustom: true,
        createdAt: nowIso
      };
      entry.customHotspots.push(createdHotspot);

      if (payload.createReturnHotspot !== false) {
        const backLabel = String(payload.returnLabel || "").trim() ||
          `Quay lại: ${String(payload.fromSceneLabel || fromScene).trim()}`;
        entry.customHotspots.push({
          id: `chs_${stamp}_ret`,
          hotspotType: "scene",
          fromScene: createdScene.name,
          targetScene: fromScene,
          targetLabel: backLabel,
          ath: 180,
          atv: 10,
          isCustom: true,
          createdAt: nowIso
        });
      }
    }
  } else if (mode === "info-spot") {
    if (!fromScene) {
      throw new Error("Cần đứng tại một cảnh 360° để gắn điểm thông tin.");
    }
    const infoTitle = String(payload.infoTitle || payload.label || "").trim();
    if (!infoTitle) {
      throw new Error("Vui lòng nhập tiêu đề điểm thông tin / hiện vật.");
    }
    createdHotspot = {
      id: `chi_${stamp}`,
      hotspotType: "info",
      fromScene,
      targetScene: "",
      targetLabel: infoTitle,
      infoTitle,
      infoBody: String(payload.infoBody || payload.description || "").trim(),
      infoImageUrl: String(payload.infoImageUrl || "").trim(),
      ath,
      atv,
      isCustom: true,
      createdAt: nowIso
    };
    entry.customHotspots.push(createdHotspot);
  } else {
    const targetScene = String(payload.targetScene || "").trim();
    if (!fromScene || !targetScene || fromScene === targetScene) {
      throw new Error("Vui lòng chọn cảnh đích hợp lệ khác với cảnh hiện tại.");
    }
    createdHotspot = {
      id: `chs_${stamp}`,
      hotspotType: "scene",
      fromScene,
      targetScene,
      targetLabel: String(payload.label || "").trim(),
      ath,
      atv,
      isCustom: true,
      createdAt: nowIso
    };
    entry.customHotspots.push(createdHotspot);
  }

  saveCustomExtensions(rootDir, store);
  const tourData = await getTourPayload(rootDir, cleanTour);
  const catalog = await buildVr360CatalogPayload(rootDir);
  return { scene: createdScene, hotspot: createdHotspot, tourData, catalog };
}

async function updateVr360Item(rootDir, payload) {
  const cleanTour = String(payload && payload.tourKey ? payload.tourKey : "").replace(/^\/+|\/+$/g, "");
  if (!isValidTourKey(cleanTour)) {
    throw new Error("Mã tour VR360 không hợp lệ.");
  }

  const target = String((payload && payload.target) || (payload && payload.hotspotId ? "hotspot" : "scene"));
  const store = loadCustomExtensions(rootDir);
  const entry = ensureTourExtensionEntry(store, cleanTour);
  const nowIso = new Date().toISOString();

  if (target === "tour") {
    if (typeof payload.title === "string") entry.title = payload.title.trim();
    if (typeof payload.commune === "string") entry.commune = payload.commune.trim();
    if (typeof payload.defaultScene === "string") entry.defaultScene = payload.defaultScene.trim();
  } else if (target === "hotspot") {
    const hotspotId = String(payload.hotspotId || "").trim();
    if (!hotspotId) throw new Error("Thiếu mã điểm nối (hotspotId) cần chỉnh sửa.");

    const customHs = entry.customHotspots.find((h) => h.id === hotspotId);
    if (customHs) {
      if ((customHs.hotspotType || "scene") === "info") {
        const nextTitle = typeof payload.infoTitle === "string"
          ? payload.infoTitle.trim()
          : typeof payload.label === "string"
            ? payload.label.trim()
            : customHs.infoTitle;
        if (!nextTitle) throw new Error("Tiêu đề điểm thông tin không được để trống.");
        customHs.infoTitle = nextTitle;
        customHs.targetLabel = nextTitle;
        if (typeof payload.infoBody === "string" || typeof payload.description === "string") {
          customHs.infoBody = String(payload.infoBody ?? payload.description ?? "").trim();
        }
        if (typeof payload.infoImageUrl === "string") {
          customHs.infoImageUrl = payload.infoImageUrl.trim();
        }
      } else {
        if (typeof payload.targetScene === "string" && payload.targetScene.trim()) {
          if (payload.targetScene.trim() === customHs.fromScene) {
            throw new Error("Cảnh đích phải khác với cảnh xuất phát.");
          }
          customHs.targetScene = payload.targetScene.trim();
        }
        if (typeof payload.label === "string" || typeof payload.targetLabel === "string") {
          customHs.targetLabel = String(payload.label ?? payload.targetLabel ?? "").trim();
        }
      }
      if (Number.isFinite(Number(payload.ath))) customHs.ath = normalizeYaw(payload.ath);
      if (Number.isFinite(Number(payload.atv))) customHs.atv = clampPitch(payload.atv);
      customHs.updatedAt = nowIso;
    } else {
      // Ghi đè thông tin điểm nối gốc
      const curOv = entry.hotspotOverrides[hotspotId] || {};
      if (typeof payload.targetScene === "string" && payload.targetScene.trim()) {
        curOv.targetScene = payload.targetScene.trim();
      }
      if (typeof payload.label === "string" || typeof payload.targetLabel === "string") {
        curOv.targetLabel = String(payload.label ?? payload.targetLabel ?? "").trim();
      }
      if (Number.isFinite(Number(payload.ath))) curOv.ath = normalizeYaw(payload.ath);
      if (Number.isFinite(Number(payload.atv))) curOv.atv = clampPitch(payload.atv);
      curOv.updatedAt = nowIso;
      entry.hotspotOverrides[hotspotId] = curOv;
    }
  } else {
    const sceneName = String(payload.sceneName || "").trim();
    if (!sceneName) throw new Error("Thiếu mã cảnh (sceneName) cần chỉnh sửa.");

    const validatePano = (u) => {
      if (!u) return "";
      const s = String(u).trim();
      if (
        !(
          s.startsWith("/assets/vr360/") ||
          s.startsWith("/vr360-assets/vr360/") ||
          /^https?:\/\//i.test(s)
        )
      ) {
        throw new Error("Đường dẫn ảnh Panorama 360° không hợp lệ.");
      }
      return s;
    };

    const customSc = entry.customScenes.find((s) => s.name === sceneName || s.id === sceneName);
    if (customSc) {
      if (typeof payload.label === "string") {
        if (!payload.label.trim()) throw new Error("Tên cảnh 360° không được để trống.");
        customSc.label = payload.label.trim();
      }
      if (typeof payload.labelEn === "string") customSc.labelEn = payload.labelEn.trim();
      if (typeof payload.labelLo === "string") customSc.labelLo = payload.labelLo.trim();
      if (typeof payload.description === "string") customSc.description = payload.description.trim();
      if (payload.panoramaUrl) {
        const validPano = validatePano(payload.panoramaUrl);
        customSc.panoramaUrl = validPano;
        customSc.thumbUrl = validPano;
      }
      if (payload.view && typeof payload.view === "object") {
        customSc.view = {
          hlookat: Number.isFinite(Number(payload.view.hlookat))
            ? normalizeYaw(payload.view.hlookat)
            : (customSc.view && customSc.view.hlookat) || 0,
          vlookat: Number.isFinite(Number(payload.view.vlookat))
            ? clampPitch(payload.view.vlookat)
            : (customSc.view && customSc.view.vlookat) || 0,
          fov: Number.isFinite(Number(payload.view.fov))
            ? Math.max(5, Math.min(125, Number(payload.view.fov)))
            : (customSc.view && customSc.view.fov) || 95
        };
      }
      customSc.updatedAt = nowIso;
    } else {
      // Ghi đè thông tin cảnh gốc
      const curOv = entry.sceneOverrides[sceneName] || {};
      if (typeof payload.label === "string") {
        if (!payload.label.trim()) throw new Error("Tên cảnh 360° không được để trống.");
        curOv.label = payload.label.trim();
      }
      if (typeof payload.labelEn === "string") curOv.labelEn = payload.labelEn.trim();
      if (typeof payload.labelLo === "string") curOv.labelLo = payload.labelLo.trim();
      if (typeof payload.description === "string") curOv.description = payload.description.trim();
      if (payload.panoramaUrl) {
        const validPano = validatePano(payload.panoramaUrl);
        curOv.panoramaUrl = validPano;
        curOv.thumbUrl = validPano;
      }
      if (payload.view && typeof payload.view === "object") {
        const prevView = curOv.view || {};
        curOv.view = {
          ...prevView,
          ...(Number.isFinite(Number(payload.view.hlookat)) ? { hlookat: normalizeYaw(payload.view.hlookat) } : {}),
          ...(Number.isFinite(Number(payload.view.vlookat)) ? { vlookat: clampPitch(payload.view.vlookat) } : {}),
          ...(Number.isFinite(Number(payload.view.fov))
            ? { fov: Math.max(5, Math.min(125, Number(payload.view.fov))) }
            : {})
        };
      }
      curOv.updatedAt = nowIso;
      entry.sceneOverrides[sceneName] = curOv;
    }

    if (payload.setAsDefaultScene === true) {
      entry.defaultScene = sceneName;
    } else if (payload.setAsDefaultScene === false && entry.defaultScene === sceneName) {
      entry.defaultScene = "";
    }
  }

  if (isTourExtensionEmpty(entry)) {
    delete store.tours[cleanTour];
  }
  saveCustomExtensions(rootDir, store);
  const tourData = await getTourPayload(rootDir, cleanTour);
  const catalog = await buildVr360CatalogPayload(rootDir);
  return { tourData, catalog };
}

async function deleteCustomVr360Item(rootDir, { tourKey, sceneName, hotspotId, restoreDefaults }) {
  const cleanTour = String(tourKey || "").replace(/^\/+|\/+$/g, "");
  if (!isValidTourKey(cleanTour)) {
    throw new Error("Mã tour VR360 không hợp lệ.");
  }
  const store = loadCustomExtensions(rootDir);
  const isRestore = restoreDefaults === true || restoreDefaults === "1" || restoreDefaults === "true";

  if (!store.tours[cleanTour] && !sceneName && !hotspotId) {
    const tourData = await getTourPayload(rootDir, cleanTour);
    return { tourData, catalog: await buildVr360CatalogPayload(rootDir) };
  }

  const entry = ensureTourExtensionEntry(store, cleanTour);
  const orphanUrls = [];

  if (isRestore) {
    if (sceneName) {
      delete entry.sceneOverrides[sceneName];
      entry.hiddenScenes = entry.hiddenScenes.filter((n) => n !== sceneName);
    } else if (hotspotId) {
      delete entry.hotspotOverrides[hotspotId];
      entry.hiddenHotspots = entry.hiddenHotspots.filter((id) => id !== hotspotId);
    } else {
      entry.sceneOverrides = {};
      entry.hotspotOverrides = {};
      entry.hiddenScenes = [];
      entry.hiddenHotspots = [];
      entry.defaultScene = "";
    }
  } else {
    if (sceneName) {
      const removedScenes = entry.customScenes.filter((s) => s.name === sceneName || s.id === sceneName);
      if (removedScenes.length > 0) {
        removedScenes.forEach((rs) => {
          if (
            rs.panoramaUrl &&
            (String(rs.panoramaUrl).startsWith("/assets/vr360/custom/") ||
              String(rs.panoramaUrl).startsWith("/vr360-assets/vr360/custom/"))
          ) {
            orphanUrls.push(rs.panoramaUrl);
          }
        });
        entry.customScenes = entry.customScenes.filter((s) => s.name !== sceneName && s.id !== sceneName);
      } else {
        // Cảnh gốc: kiểm tra không cho ẩn cảnh cuối cùng còn lại của tour
        const currentTourPayload = await getTourPayload(rootDir, cleanTour);
        const remainingCount = (currentTourPayload.scenes || []).filter((s) => s.name !== sceneName).length;
        if (remainingCount < 1) {
          throw new Error("Không thể xóa cảnh cuối cùng của tour. Vui lòng giữ lại ít nhất 1 cảnh hoặc thêm cảnh mới trước.");
        }
        if (!entry.hiddenScenes.includes(sceneName)) {
          entry.hiddenScenes.push(sceneName);
        }
        delete entry.sceneOverrides[sceneName];
      }

      if (entry.defaultScene === sceneName) {
        entry.defaultScene = "";
      }
      const removedNames = new Set([sceneName, ...removedScenes.map((s) => s.name)]);
      entry.customHotspots = entry.customHotspots.filter(
        (h) => !removedNames.has(h.fromScene) && !removedNames.has(h.targetScene)
      );
    }

    if (hotspotId) {
      const hadCustomHs = entry.customHotspots.some((h) => h.id === hotspotId);
      if (hadCustomHs) {
        entry.customHotspots = entry.customHotspots.filter((h) => h.id !== hotspotId);
      } else {
        if (!entry.hiddenHotspots.includes(hotspotId)) {
          entry.hiddenHotspots.push(hotspotId);
        }
        delete entry.hotspotOverrides[hotspotId];
      }
    }
  }

  if (isTourExtensionEmpty(entry)) {
    delete store.tours[cleanTour];
  }

  saveCustomExtensions(rootDir, store);

  // Tự động xóa tệp ảnh vật lý trong assets/vr360/custom/ nếu không còn cảnh nào tham chiếu
  if (orphanUrls.length > 0) {
    const stillUsed = new Set();
    Object.values(store.tours || {}).forEach((t) => {
      (t.customScenes || []).forEach((s) => {
        if (s && s.panoramaUrl) stillUsed.add(s.panoramaUrl);
      });
      Object.values((t && t.sceneOverrides) || {}).forEach((ov) => {
        if (ov && ov.panoramaUrl) stillUsed.add(ov.panoramaUrl);
      });
    });
    orphanUrls.forEach((u) => {
      if (stillUsed.has(u)) return;
      const url = String(u);
      const prefix = url.startsWith("/vr360-assets/vr360/custom/")
        ? "/vr360-assets/vr360/custom/"
        : "/assets/vr360/custom/";
      const relName = decodeURIComponent(url.slice(prefix.length));
      if (!relName || relName.includes("..") || relName.includes("/") || relName.includes("\\")) return;
      const diskPath = path.join(rootDir, "assets", "vr360", "custom", relName);
      try {
        if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
      } catch (_) {}
    });
  }
  const tourData = await getTourPayload(rootDir, cleanTour);
  const catalog = await buildVr360CatalogPayload(rootDir);
  return { tourData, catalog };
}

// =========================================================================
// TRUY VẤN TRỰC TIẾP CSDL THẬT `du_lich_na` TRÊN POSTGRESQL (+ DỰ PHÒNG TỰ ĐỌC LẠI JSON THEO MTIME/TTL)
// =========================================================================
function normalizeYaw(deg) {
  const n = ((((Number(deg) || 0) + 180) % 360) + 360) % 360 - 180;
  return Number(n.toFixed(3));
}

function clampPitch(deg) {
  const c = Math.max(-90, Math.min(90, Number(deg) || 0));
  return Number(c.toFixed(3));
}

function normalizeCapDo(rawCapDo) {
  const s = String(rawCapDo || "").trim().toLowerCase();
  if (s === "zone" || s === "sub-zone" || s === "point") return s;
  return "point";
}

function cleanNonEmptyText(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

// Quy ước đa ngôn ngữ của web nguồn du_lich:
// - lang = 'vi' -> trả nội dung tiếng Việt, untranslatedFields = []
// - lang = 'en' | 'lo' -> nếu chưa có bản dịch thật thì trả null và ghi tên trường vào untranslatedFields (không lấy tiếng Việt thay)
function pickStrictLocalizedText(i18nMap, lang, fieldName, untranslatedFields) {
  const vi = cleanNonEmptyText(i18nMap && i18nMap.vi);
  const en = cleanNonEmptyText(i18nMap && i18nMap.en);
  const lo = cleanNonEmptyText(i18nMap && i18nMap.lo);
  const l = ["vi", "en", "lo"].includes(String(lang || "vi").toLowerCase())
    ? String(lang).toLowerCase()
    : "vi";

  if (l === "vi") {
    return vi;
  }
  const translated = l === "en" ? en : lo;
  if (translated !== null) {
    return translated;
  }
  if ((vi !== null || fieldName === "title" || fieldName === "label") && Array.isArray(untranslatedFields)) {
    if (!untranslatedFields.includes(fieldName)) {
      untranslatedFields.push(fieldName);
    }
  }
  return null;
}

function normalizeVnText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeTargetType(rawType) {
  const s = String(rawType || "").trim().toLowerCase();
  if (!s) return "";
  if (s === "destination" || s === "thuc_the_diem_den" || s === "diem-den" || s === "diem_den") return "destination";
  if (s === "festival" || s === "vhttdl_le_hoi" || s === "le-hoi" || s === "le_hoi") return "festival";
  if (s === "cultural-event" || s === "cultural_event" || s === "vhttdl_su_kien_van_hoa" || s === "event" || s === "su-kien") {
    return "cultural-event";
  }
  if (s === "artifact" || s === "hien_vat" || s === "hien-vat") return "artifact";
  return s;
}

function targetTypeToDbTable(targetType) {
  if (targetType === "festival") return "vhttdl_le_hoi";
  if (targetType === "cultural-event") return "vhttdl_su_kien_van_hoa";
  if (targetType === "artifact") return "hien_vat";
  return "thuc_the_diem_den";
}

function csdlUidToMaThucThe(uid) {
  const m = String(uid || "").trim().match(/^CSDL-([1-4])-(\d+)$/i);
  if (!m) return null;
  const cat = Number(m[1]);
  const num = m[2];
  if (cat === 1) return { targetType: "destination", maThucThe: `API-VHTTDL-DL-${num}`, num };
  if (cat === 2) return { targetType: "destination", maThucThe: `API-VHTTDL-DS-${num}`, num };
  if (cat === 3) return { targetType: "festival", maThucThe: `API-VHTTDL-LH-${num}`, targetId: num, num };
  if (cat === 4) return { targetType: "cultural-event", maThucThe: `API-VHTTDL-SK-${num}`, targetId: num, num };
  return null;
}

function maThucTheToCsdlUid(code) {
  const m = String(code || "").trim().match(/^API-VHTTDL-(DL|DS|LH|SK)-(\d+)$/i);
  if (!m) return null;
  const kind = m[1].toUpperCase();
  const num = m[2];
  if (kind === "DL") return `CSDL-1-${num}`;
  if (kind === "DS") return `CSDL-2-${num}`;
  if (kind === "LH") return `CSDL-3-${num}`;
  if (kind === "SK") return `CSDL-4-${num}`;
  return null;
}

function resolvePsqlConnectionForDuLichNa(rootDir) {
  let fileCfg = {};
  try {
    const cfgPath = path.join(rootDir || path.resolve(__dirname, ".."), "db-config.json");
    if (fs.existsSync(cfgPath)) {
      fileCfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")) || {};
    }
  } catch (_) {}

  let psqlBin = fileCfg.psqlPath;
  if (!psqlBin || !fs.existsSync(psqlBin)) {
    const commonPaths = [
      "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe",
      "C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe",
      "C:\\Program Files\\PostgreSQL\\16\\bin\\psql.exe",
      "C:\\Program Files\\PostgreSQL\\15\\bin\\psql.exe"
    ];
    psqlBin = commonPaths.find((p) => fs.existsSync(p)) || "psql";
  }

  return {
    psqlBin,
    host: process.env.DB_HOST || fileCfg.host || "localhost",
    port: Number(process.env.DB_PORT || fileCfg.port || 5432),
    user: process.env.DB_USERNAME || process.env.PGUSER || fileCfg.user || "postgres",
    password:
      process.env.DB_PASSWORD !== undefined
        ? process.env.DB_PASSWORD
        : process.env.PGPASSWORD !== undefined
          ? process.env.PGPASSWORD
          : fileCfg.password || "",
    database: process.env.DB_DATABASE || "du_lich_na",
    schema: /^[a-z0-9_]+$/i.test(String(process.env.TEST_DB_SCHEMA || "public"))
      ? String(process.env.TEST_DB_SCHEMA || "public")
      : "public"
  };
}

function queryDuLichNaPostgresEntities(rootDir) {
  const conn = resolvePsqlConnectionForDuLichNa(rootDir);
  const sch = conn.schema;
  const sql = `
    SELECT json_build_object(
      'destinations', COALESCE((
        SELECT json_agg(json_build_object(
          'id', id,
          'ma_thuc_the', ma_thuc_the,
          'ma_cha', ma_cha,
          'cap_do', cap_do,
          'loai_thuc_the', loai_thuc_the,
          'loai_thuc_the_en', loai_thuc_the_en,
          'loai_thuc_the_lo', loai_thuc_the_lo,
          'ten_tieng_viet', ten_tieng_viet,
          'ten_tieng_anh', ten_tieng_anh,
          'ten_tieng_lao', ten_tieng_lao,
          'dia_chi_hien_hanh', dia_chi_hien_hanh,
          'dia_chi_hien_hanh_en', dia_chi_hien_hanh_en,
          'dia_chi_hien_hanh_lo', dia_chi_hien_hanh_lo,
          'mo_ta_chung', COALESCE(NULLIF(btrim(mo_ta_chung), ''), NULLIF(btrim(mo_ta_chi_tiet), '')),
          'mo_ta_chung_en', COALESCE(NULLIF(btrim(mo_ta_chung_en), ''), NULLIF(btrim(mo_ta_chi_tiet_en), '')),
          'mo_ta_chung_lo', COALESCE(NULLIF(btrim(mo_ta_chung_lo), ''), NULLIF(btrim(mo_ta_chi_tiet_lo), '')),
          'vi_do', vi_do,
          'kinh_do', kinh_do,
          'has_panorama_360', has_panorama_360
        ) ORDER BY id)
        FROM ${sch}.thuc_the_diem_den
        WHERE COALESCE(trang_thai, TRUE) = TRUE
      ), '[]'::json),
      'festivals', COALESCE((
        SELECT json_agg(json_build_object(
          'id', id,
          'code', COALESCE(NULLIF(btrim(ma_thuc_the_nguon), ''), 'API-VHTTDL-LH-' || id),
          'ten_le_hoi', ten_le_hoi,
          'ten_le_hoi_en', ten_le_hoi_en,
          'ten_le_hoi_lo', ten_le_hoi_lo,
          'ten_xa_phuong', ten_xa_phuong,
          'ten_xa_phuong_en', ten_xa_phuong_en,
          'ten_xa_phuong_lo', ten_xa_phuong_lo,
          'dia_diem', COALESCE(NULLIF(btrim(dia_diem), ''), ten_xa_phuong),
          'dia_diem_en', COALESCE(NULLIF(btrim(dia_diem_en), ''), ten_xa_phuong_en),
          'dia_diem_lo', COALESCE(NULLIF(btrim(dia_diem_lo), ''), ten_xa_phuong_lo),
          'noi_dung_chinh', noi_dung_chinh,
          'noi_dung_chinh_en', noi_dung_chinh_en,
          'noi_dung_chinh_lo', noi_dung_chinh_lo,
          'vi_do', vi_do,
          'kinh_do', kinh_do
        ) ORDER BY id)
        FROM ${sch}.vhttdl_le_hoi
        WHERE COALESCE(trang_thai, TRUE) = TRUE
      ), '[]'::json),
      'cultural_events', COALESCE((
        SELECT json_agg(json_build_object(
          'id', id,
          'code', 'API-VHTTDL-SK-' || id,
          'ten_su_kien', ten_su_kien,
          'ten_su_kien_en', ten_su_kien_en,
          'ten_su_kien_lo', ten_su_kien_lo,
          'ten_xa_phuong', ten_xa_phuong,
          'ten_xa_phuong_en', ten_xa_phuong_en,
          'ten_xa_phuong_lo', ten_xa_phuong_lo,
          'dia_diem', COALESCE(NULLIF(btrim(dia_diem), ''), ten_xa_phuong),
          'dia_diem_en', COALESCE(NULLIF(btrim(dia_diem_en), ''), ten_xa_phuong_en),
          'dia_diem_lo', COALESCE(NULLIF(btrim(dia_diem_lo), ''), ten_xa_phuong_lo),
          'noi_dung', noi_dung,
          'noi_dung_en', noi_dung_en,
          'noi_dung_lo', noi_dung_lo,
          'vi_do', vi_do,
          'kinh_do', kinh_do
        ) ORDER BY id)
        FROM ${sch}.vhttdl_su_kien_van_hoa
      ), '[]'::json),
      'artifacts', COALESCE((
        SELECT json_agg(json_build_object(
          'id', id,
          'ma_hien_vat', ma_hien_vat,
          'ma_thuc_the', ma_thuc_the,
          'loai_hien_vat', loai_hien_vat,
          'loai_hien_vat_en', loai_hien_vat_en,
          'loai_hien_vat_lo', loai_hien_vat_lo,
          'ten_hien_vat', ten_hien_vat,
          'ten_hien_vat_en', COALESCE(NULLIF(btrim(ten_hien_vat_en), ''), NULLIF(btrim(ten_tieng_anh), '')),
          'ten_hien_vat_lo', COALESCE(NULLIF(btrim(ten_hien_vat_lo), ''), NULLIF(btrim(ten_tieng_lao), '')),
          'vi_tri_dat_de', vi_tri_dat_de,
          'vi_tri_dat_de_en', vi_tri_dat_de_en,
          'vi_tri_dat_de_lo', vi_tri_dat_de_lo,
          'gia_tri_lich_su', COALESCE(NULLIF(btrim(gia_tri_lich_su), ''), NULLIF(btrim(cau_chuyen_lich_su), '')),
          'gia_tri_lich_su_en', COALESCE(NULLIF(btrim(gia_tri_lich_su_en), ''), NULLIF(btrim(cau_chuyen_lich_su_en), '')),
          'gia_tri_lich_su_lo', COALESCE(NULLIF(btrim(gia_tri_lich_su_lo), ''), NULLIF(btrim(cau_chuyen_lich_su_lo), '')),
          'vi_do', vi_do,
          'kinh_do', kinh_do
        ) ORDER BY id)
        FROM ${sch}.hien_vat
      ), '[]'::json),
      'media_360', COALESCE((
        SELECT json_agg(json_build_object(
          'id', id,
          'ma_thuc_the', ma_thuc_the,
          'doi_tuong_loai', doi_tuong_loai,
          'tieu_de', tieu_de,
          'tieu_de_en', tieu_de_en,
          'tieu_de_lo', tieu_de_lo,
          'mo_ta', mo_ta,
          'mo_ta_en', mo_ta_en,
          'mo_ta_lo', mo_ta_lo,
          'duong_dan_file', duong_dan_file,
          'thumbnail', thumbnail,
          'vi_do', vi_do,
          'kinh_do', kinh_do
        ) ORDER BY thu_tu_hien_thi NULLS LAST, id)
        FROM ${sch}.media
        WHERE anh_360 = TRUE AND COALESCE(trang_thai, TRUE) = TRUE
      ), '[]'::json),
      'media_360_hotspots', COALESCE((
        SELECT json_agg(json_build_object(
          'id', id,
          'source_media_id', source_media_id,
          'target_media_id', target_media_id,
          'yaw', yaw,
          'pitch', pitch,
          'tieu_de', tieu_de,
          'thu_tu_hien_thi', thu_tu_hien_thi
        ) ORDER BY thu_tu_hien_thi NULLS LAST, id)
        FROM ${sch}.media_360_hotspots
      ), '[]'::json)
    )::text;
  `;

  return new Promise((resolve, reject) => {
    const args = [
      "-h", String(conn.host),
      "-p", String(conn.port),
      "-U", String(conn.user),
      "-d", String(conn.database),
      "-v", "ON_ERROR_STOP=1",
      "-t", "-A", "-q"
    ];
    const env = {
      ...process.env,
      PGPASSWORD: String(conn.password || ""),
      PGCLIENTENCODING: "UTF8"
    };
    const child = spawn(conn.psqlBin, args, { env });
    let stdout = "";
    let stderr = "";
    const killTimer = setTimeout(() => {
      try {
        child.kill();
      } catch (_) {}
      reject(new Error("Timeout querying du_lich_na"));
    }, 6000);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (err) => {
      clearTimeout(killTimer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(killTimer);
      if (code !== 0) {
        return reject(new Error(stderr.trim() || `psql exited with code ${code}`));
      }
      try {
        resolve(JSON.parse(stdout.trim()));
      } catch (parseErr) {
        reject(parseErr);
      }
    });

    child.stdin.write("SET client_encoding = 'UTF8';\n" + sql + "\n", "utf8");
    child.stdin.end();
  });
}

function buildDuLichIndexFromEntities(entitiesObj, sourceLabel = "postgresql:du_lich_na") {
  const idx = {
    loaded: Boolean(entitiesObj),
    source: sourceLabel,
    loadedAt: new Date().toISOString(),
    byTypeAndId: new Map(),
    byMaThucThe: new Map(),
    byNormTitle: new Map(),
    media360ByTypeAndId: new Map(),
    media360ById: new Map(),
    allEntities: [],
    allMedia360: []
  };
  if (!entitiesObj) return idx;

  const registerEntity = (norm) => {
    idx.allEntities.push(norm);
    idx.byTypeAndId.set(`${norm.targetType}:${norm.targetId}`, norm);
    if (norm.maThucThe) idx.byMaThucThe.set(String(norm.maThucThe).toUpperCase(), norm);
    [norm.titleVi, norm.titleEn, norm.titleLo].filter(Boolean).forEach((t) => {
      const k = normalizeVnText(t);
      if (k && !idx.byNormTitle.has(k)) idx.byNormTitle.set(k, norm);
    });
  };

  (entitiesObj.destinations || []).forEach((d) => {
    registerEntity({
      targetType: "destination",
      dbTable: "thuc_the_diem_den",
      targetId: String(d.id),
      maThucThe: d.ma_thuc_the || null,
      parentCode: d.ma_cha || null,
      level: normalizeCapDo(d.cap_do),
      categoryLabelVi: cleanNonEmptyText(d.loai_thuc_the) || "Điểm đến du lịch",
      categoryLabelEn: cleanNonEmptyText(d.loai_thuc_the_en),
      categoryLabelLo: cleanNonEmptyText(d.loai_thuc_the_lo),
      csdlUid: maThucTheToCsdlUid(d.ma_thuc_the),
      titleVi: cleanNonEmptyText(d.ten_tieng_viet) || "",
      titleEn: cleanNonEmptyText(d.ten_tieng_anh),
      titleLo: cleanNonEmptyText(d.ten_tieng_lao),
      communeVi: null,
      communeEn: null,
      communeLo: null,
      addressVi: cleanNonEmptyText(d.dia_chi_hien_hanh),
      addressEn: cleanNonEmptyText(d.dia_chi_hien_hanh_en),
      addressLo: cleanNonEmptyText(d.dia_chi_hien_hanh_lo),
      descriptionVi: cleanNonEmptyText(d.mo_ta_chung),
      descriptionEn: cleanNonEmptyText(d.mo_ta_chung_en),
      descriptionLo: cleanNonEmptyText(d.mo_ta_chung_lo),
      lat: Number.isFinite(Number(d.vi_do)) && d.vi_do !== null ? Number(d.vi_do) : null,
      lng: Number.isFinite(Number(d.kinh_do)) && d.kinh_do !== null ? Number(d.kinh_do) : null,
      hasPanorama360InDb: Boolean(d.has_panorama_360)
    });
  });

  (entitiesObj.festivals || []).forEach((f) => {
    registerEntity({
      targetType: "festival",
      dbTable: "vhttdl_le_hoi",
      targetId: String(f.id),
      maThucThe: f.code || `API-VHTTDL-LH-${f.id}`,
      level: "point",
      csdlUid: maThucTheToCsdlUid(f.code) || `CSDL-3-${f.id}`,
      categoryLabelVi: "Lễ hội truyền thống",
      categoryLabelEn: null,
      categoryLabelLo: null,
      titleVi: cleanNonEmptyText(f.ten_le_hoi) || "",
      titleEn: cleanNonEmptyText(f.ten_le_hoi_en),
      titleLo: cleanNonEmptyText(f.ten_le_hoi_lo),
      communeVi: cleanNonEmptyText(f.ten_xa_phuong),
      communeEn: cleanNonEmptyText(f.ten_xa_phuong_en),
      communeLo: cleanNonEmptyText(f.ten_xa_phuong_lo),
      addressVi: cleanNonEmptyText(f.dia_diem),
      addressEn: cleanNonEmptyText(f.dia_diem_en),
      addressLo: cleanNonEmptyText(f.dia_diem_lo),
      descriptionVi: cleanNonEmptyText(f.noi_dung_chinh),
      descriptionEn: cleanNonEmptyText(f.noi_dung_chinh_en),
      descriptionLo: cleanNonEmptyText(f.noi_dung_chinh_lo),
      lat: Number.isFinite(Number(f.vi_do)) && f.vi_do !== null ? Number(f.vi_do) : null,
      lng: Number.isFinite(Number(f.kinh_do)) && f.kinh_do !== null ? Number(f.kinh_do) : null
    });
  });

  (entitiesObj.cultural_events || []).forEach((ev) => {
    registerEntity({
      targetType: "cultural-event",
      dbTable: "vhttdl_su_kien_van_hoa",
      targetId: String(ev.id),
      maThucThe: ev.code || `API-VHTTDL-SK-${ev.id}`,
      level: "point",
      csdlUid: maThucTheToCsdlUid(ev.code) || `CSDL-4-${ev.id}`,
      categoryLabelVi: "Sự kiện văn hóa",
      categoryLabelEn: null,
      categoryLabelLo: null,
      titleVi: cleanNonEmptyText(ev.ten_su_kien) || "",
      titleEn: cleanNonEmptyText(ev.ten_su_kien_en),
      titleLo: cleanNonEmptyText(ev.ten_su_kien_lo),
      communeVi: cleanNonEmptyText(ev.ten_xa_phuong),
      communeEn: cleanNonEmptyText(ev.ten_xa_phuong_en),
      communeLo: cleanNonEmptyText(ev.ten_xa_phuong_lo),
      addressVi: cleanNonEmptyText(ev.dia_diem),
      addressEn: cleanNonEmptyText(ev.dia_diem_en),
      addressLo: cleanNonEmptyText(ev.dia_diem_lo),
      descriptionVi: cleanNonEmptyText(ev.noi_dung),
      descriptionEn: cleanNonEmptyText(ev.noi_dung_en),
      descriptionLo: cleanNonEmptyText(ev.noi_dung_lo),
      lat: Number.isFinite(Number(ev.vi_do)) && ev.vi_do !== null ? Number(ev.vi_do) : null,
      lng: Number.isFinite(Number(ev.kinh_do)) && ev.kinh_do !== null ? Number(ev.kinh_do) : null
    });
  });

  (entitiesObj.artifacts || []).forEach((ar) => {
    registerEntity({
      targetType: "artifact",
      dbTable: "hien_vat",
      targetId: String(ar.id),
      maThucThe: ar.ma_hien_vat || null,
      parentCode: ar.ma_thuc_the || null,
      level: "point",
      csdlUid: null,
      categoryLabelVi: cleanNonEmptyText(ar.loai_hien_vat) || "Hiện vật di sản",
      categoryLabelEn: cleanNonEmptyText(ar.loai_hien_vat_en),
      categoryLabelLo: cleanNonEmptyText(ar.loai_hien_vat_lo),
      titleVi: cleanNonEmptyText(ar.ten_hien_vat) || "",
      titleEn: cleanNonEmptyText(ar.ten_hien_vat_en),
      titleLo: cleanNonEmptyText(ar.ten_hien_vat_lo),
      communeVi: null,
      communeEn: null,
      communeLo: null,
      addressVi: cleanNonEmptyText(ar.vi_tri_dat_de),
      addressEn: cleanNonEmptyText(ar.vi_tri_dat_de_en),
      addressLo: cleanNonEmptyText(ar.vi_tri_dat_de_lo),
      descriptionVi: cleanNonEmptyText(ar.gia_tri_lich_su),
      descriptionEn: cleanNonEmptyText(ar.gia_tri_lich_su_en),
      descriptionLo: cleanNonEmptyText(ar.gia_tri_lich_su_lo),
      lat: Number.isFinite(Number(ar.vi_do)) && ar.vi_do !== null ? Number(ar.vi_do) : null,
      lng: Number.isFinite(Number(ar.kinh_do)) && ar.kinh_do !== null ? Number(ar.kinh_do) : null
    });
  });

  const rawHotspotsBySource = new Map();
  (entitiesObj.media_360_hotspots || []).forEach((hs) => {
    const srcKey = String(hs.source_media_id);
    if (!rawHotspotsBySource.has(srcKey)) rawHotspotsBySource.set(srcKey, []);
    rawHotspotsBySource.get(srcKey).push(hs);
  });

  (entitiesObj.media_360 || []).forEach((m) => {
    const tType = normalizeTargetType(m.doi_tuong_loai) || "destination";
    const tId = String(m.ma_thuc_the || "").trim();
    const rawFile = String(m.duong_dan_file || "");
    const driveMatch = rawFile.match(/\/api\/media\/drive\/([a-zA-Z0-9_-]+)/);
    const driveId = driveMatch ? driveMatch[1] : null;
    const publicImgPath = `/api/public/panoramas/360/${m.id}/image`;
    const item = {
      id: Number(m.id),
      target_id: tId,
      target_type: tType,
      doi_tuong_loai: m.doi_tuong_loai,
      tieu_de: cleanNonEmptyText(m.tieu_de) || "",
      tieu_de_en: cleanNonEmptyText(m.tieu_de_en),
      tieu_de_lo: cleanNonEmptyText(m.tieu_de_lo),
      mo_ta: cleanNonEmptyText(m.mo_ta) || "",
      mo_ta_en: cleanNonEmptyText(m.mo_ta_en),
      mo_ta_lo: cleanNonEmptyText(m.mo_ta_lo),
      duong_dan_file: publicImgPath,
      raw_drive_path: rawFile || null,
      driveFileId: driveId,
      thumbnail: publicImgPath,
      vi_do: m.vi_do !== null && m.vi_do !== undefined ? String(m.vi_do) : null,
      kinh_do: m.kinh_do !== null && m.kinh_do !== undefined ? String(m.kinh_do) : null,
      hotspots: []
    };
    idx.allMedia360.push(item);
    idx.media360ById.set(String(m.id), item);
    const key = `${tType}:${tId}`;
    if (!idx.media360ByTypeAndId.has(key)) idx.media360ByTypeAndId.set(key, []);
    idx.media360ByTypeAndId.get(key).push(item);
  });

  // Nối media_360_hotspots trực tiếp từ CSDL (chuẩn hóa yaw [-180,180] / pitch [-90,90])
  idx.allMedia360.forEach((item) => {
    const hsRows = rawHotspotsBySource.get(String(item.id)) || [];
    item.hotspots = hsRows.map((h) => {
      const tgt = idx.media360ById.get(String(h.target_media_id));
      return {
        id: Number(h.id),
        targetId: Number(h.target_media_id),
        targetTitle: cleanNonEmptyText(h.tieu_de) || (tgt && tgt.tieu_de) || null,
        yaw: normalizeYaw(h.yaw),
        pitch: clampPitch(h.pitch)
      };
    });
  });

  return idx;
}

let cachedJsonFallback = { mtimeMs: -1, loadedAtMs: 0, idx: null };
const JSON_FALLBACK_TTL_MS = 60 * 1000;

function loadDuLichNaDatasetIndex(rootDir) {
  const candidates = [
    path.join(rootDir, "du-lich-na-vr360-tap-du-lieu.json"),
    path.join(rootDir, "data", "du-lich-na-vr360-tap-du-lieu.json")
  ];
  let chosenPath = null;
  let currentMtime = -1;
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        chosenPath = p;
        currentMtime = fs.statSync(p).mtimeMs;
        break;
      }
    } catch (_) {}
  }

  const now = Date.now();
  if (
    cachedJsonFallback.idx &&
    cachedJsonFallback.mtimeMs === currentMtime &&
    now - cachedJsonFallback.loadedAtMs < JSON_FALLBACK_TTL_MS
  ) {
    return cachedJsonFallback.idx;
  }

  let rawObj = null;
  if (chosenPath) {
    try {
      rawObj = JSON.parse(fs.readFileSync(chosenPath, "utf8"));
    } catch (_) {}
  }
  const idx = buildDuLichIndexFromEntities(rawObj && rawObj.entities, "json-fallback");
  cachedJsonFallback = { mtimeMs: currentMtime, loadedAtMs: now, idx };
  return idx;
}

let inFlightLiveDbPromise = null;
let cachedLiveDbIndex = { loadedAtMs: 0, rootDir: null, idx: null };
const LIVE_DB_INDEX_TTL_MS = 60 * 1000;

async function loadDuLichNaLiveIndex(rootDir) {
  const now = Date.now();
  if (
    cachedLiveDbIndex.idx &&
    cachedLiveDbIndex.rootDir === rootDir &&
    now - cachedLiveDbIndex.loadedAtMs < LIVE_DB_INDEX_TTL_MS
  ) {
    return cachedLiveDbIndex.idx;
  }
  if (inFlightLiveDbPromise) return inFlightLiveDbPromise;
  inFlightLiveDbPromise = (async () => {
    try {
      const entities = await queryDuLichNaPostgresEntities(rootDir);
      const idx = buildDuLichIndexFromEntities(entities, "postgresql:du_lich_na");
      cachedLiveDbIndex = { loadedAtMs: Date.now(), rootDir, idx };
      return idx;
    } catch (_) {
      const fallback = loadDuLichNaDatasetIndex(rootDir);
      cachedLiveDbIndex = { loadedAtMs: Date.now(), rootDir, idx: fallback };
      return fallback;
    } finally {
      inFlightLiveDbPromise = null;
    }
  })();
  return inFlightLiveDbPromise;
}

function buildTargetLinksForTour(tour, duLichIdx) {
  const links = [];
  const seen = new Set();

  const pushLink = (lk) => {
    const key = `${lk.targetType || ""}:${lk.targetId || ""}:${lk.maThucThe || ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push(lk);
  };

  (tour.csdlUids || []).forEach((uid) => {
    const conv = csdlUidToMaThucThe(uid);
    if (!conv) return;
    const uidDefaultScene =
      (tour.defaultSceneByUid && tour.defaultSceneByUid[uid]) || tour.defaultScene || null;
    let ent = duLichIdx.byMaThucThe.get(conv.maThucThe.toUpperCase());
    if (!ent && conv.targetId) {
      ent = duLichIdx.byTypeAndId.get(`${conv.targetType}:${conv.targetId}`);
    }
    if (ent) {
      pushLink({
        uid,
        targetType: ent.targetType,
        dbTable: ent.dbTable,
        targetId: ent.targetId,
        maThucThe: ent.maThucThe,
        level: ent.level || "point",
        name: ent.titleVi,
        nameEn: ent.titleEn || null,
        nameLo: ent.titleLo || null,
        defaultScene: uidDefaultScene
      });
    } else {
      pushLink({
        uid,
        targetType: conv.targetType,
        dbTable: targetTypeToDbTable(conv.targetType),
        targetId: conv.targetId || null,
        maThucThe: conv.maThucThe,
        level: "point",
        name: tour.title,
        nameEn: null,
        nameLo: null,
        defaultScene: uidDefaultScene
      });
    }
  });

  (tour.extraTargetLinks || []).forEach((x) => {
    const ent =
      (x.targetType && x.targetId && duLichIdx.byTypeAndId.get(`${x.targetType}:${x.targetId}`)) ||
      (x.maThucThe && duLichIdx.byMaThucThe.get(String(x.maThucThe).toUpperCase()));
    pushLink({
      uid: (ent && ent.csdlUid) || x.uid || null,
      targetType: (ent && ent.targetType) || x.targetType || "destination",
      dbTable: (ent && ent.dbTable) || targetTypeToDbTable(x.targetType || "destination"),
      targetId: String((ent && ent.targetId) || x.targetId || ""),
      maThucThe: (ent && ent.maThucThe) || x.maThucThe || null,
      level: (ent && ent.level) || "point",
      name: (ent && ent.titleVi) || x.name || tour.title,
      nameEn: (ent && ent.titleEn) || null,
      nameLo: (ent && ent.titleLo) || null,
      defaultScene: x.defaultScene || tour.defaultScene || null
    });
  });

  // Tự động nhận diện các điểm vừa được seed vào thuc_the_diem_den với ma_thuc_the = tour.id (VD: VR-NA-PHODIBOVINH)
  if (tour.id) {
    const seededEnt = duLichIdx.byMaThucThe.get(String(tour.id).toUpperCase());
    if (seededEnt) {
      pushLink({
        uid: seededEnt.csdlUid || null,
        targetType: seededEnt.targetType,
        dbTable: seededEnt.dbTable,
        targetId: String(seededEnt.targetId),
        maThucThe: seededEnt.maThucThe,
        level: seededEnt.level || "point",
        name: seededEnt.titleVi || tour.title,
        nameEn: seededEnt.titleEn || null,
        nameLo: seededEnt.titleLo || null,
        defaultScene: tour.defaultScene || null
      });
    }
  }

  return links;
}

async function buildVr360CatalogPayload(rootDir, preloadedDuLichIdx = null) {
  const store = loadCustomExtensions(rootDir);
  const localPanos = listLocalPanoFiles(rootDir);
  const duLichIdx = preloadedDuLichIdx || (await loadDuLichNaLiveIndex(rootDir));

  const tours = VERIFIED_NGHE_AN_TOURS.map((t) => {
    const ext = store.tours[t.tourPath];
    const extraCount = ext && Array.isArray(ext.customScenes) ? ext.customScenes.length : 0;
    const hiddenCount = ext && Array.isArray(ext.hiddenScenes) ? ext.hiddenScenes.length : 0;
    const effTitle = (ext && ext.title) || t.title;
    const effCommune = (ext && ext.commune) || t.commune;
    const effDefaultScene = (ext && ext.defaultScene) || t.defaultScene || null;
    const targetLinks = buildTargetLinksForTour({ ...t, title: effTitle, defaultScene: effDefaultScene }, duLichIdx);
    return {
      ...t,
      title: effTitle,
      commune: effCommune,
      defaultScene: effDefaultScene,
      sceneCount: Math.max(1, (t.sceneCount || 0) + extraCount - hiddenCount),
      customSceneCount: extraCount,
      hiddenSceneCount: hiddenCount,
      targetLinks,
      primaryTarget: targetLinks[0] || {
        targetType: "destination",
        targetId: null,
        maThucThe: t.id,
        level: "point",
        name: effTitle,
        nameEn: null,
        nameLo: null,
        defaultScene: effDefaultScene
      }
    };
  });

  Object.values(store.tours).forEach((ext) => {
    if (!ext || !ALLOWED_CUSTOM_TOUR_RE.test(ext.tourKey || "")) return;
    const uid = ext.tourKey.slice("custom/".length);
    const baseLocalCount = localPanos[uid] ? 1 : 0;
    const extraCount = Array.isArray(ext.customScenes) ? ext.customScenes.length : 0;
    const totalScenes = baseLocalCount + extraCount;
    if (totalScenes <= 0) return;
    const customTour = {
      id: `VR-CUSTOM-${uid}`,
      type: "custom-tour",
      tourPath: ext.tourKey,
      title: ext.title || `Không gian 360° (${uid})`,
      commune: ext.commune || "Nghệ An",
      sceneCount: totalScenes,
      customSceneCount: extraCount,
      lat: Number.isFinite(Number(ext.lat)) ? Number(ext.lat) : null,
      lng: Number.isFinite(Number(ext.lng)) ? Number(ext.lng) : null,
      csdlUids: ext.csdlUid ? [ext.csdlUid] : [uid]
    };
    // Nếu custom tour có dạng custom/destination-4300 -> nối trực tiếp với bản ghi live trong du_lich_na
    const customEntityMatch = uid.match(/^(destination|festival|cultural-event|artifact)-(\d+)$/i);
    if (customEntityMatch) {
      customTour.extraTargetLinks = [
        {
          targetType: customEntityMatch[1].toLowerCase(),
          targetId: customEntityMatch[2]
        }
      ];
    }
    customTour.targetLinks = buildTargetLinksForTour(customTour, duLichIdx);
    customTour.primaryTarget = customTour.targetLinks[0] || null;
    tours.push(customTour);
  });

  const byCsdlUid = {};
  const byTargetKey = {};
  const byTargetLinkMeta = {};
  const byMaThucThe = {};
  const byMaThucTheLinkMeta = {};

  tours.forEach((t) => {
    (t.csdlUids || []).forEach((uid) => {
      byCsdlUid[uid] = t;
    });
    byMaThucThe[String(t.id).toUpperCase()] = t;
    (t.targetLinks || []).forEach((lk) => {
      if (lk.targetType && lk.targetId !== null && lk.targetId !== undefined && lk.targetId !== "") {
        const tk = `${lk.targetType}:${lk.targetId}`;
        byTargetKey[tk] = t;
        byTargetLinkMeta[tk] = lk;
      }
      if (lk.maThucThe) {
        const mk = String(lk.maThucThe).toUpperCase();
        byMaThucThe[mk] = t;
        byMaThucTheLinkMeta[mk] = lk;
      }
      if (lk.uid) {
        byCsdlUid[lk.uid] = t;
      }
    });
  });

  return {
    dataSource: duLichIdx.source,
    tours,
    byCsdlUid,
    byTargetKey,
    byTargetLinkMeta,
    byMaThucThe,
    byMaThucTheLinkMeta,
    localPanos
  };
}

let cachedCsdlRecords = null;
function loadCsdlRecordsCache(rootDir) {
  if (cachedCsdlRecords) return cachedCsdlRecords;
  try {
    const p = path.join(rootDir, "data", "csdl-vhttdl-nghe-an.json");
    if (!fs.existsSync(p)) return [];
    const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
    cachedCsdlRecords = Array.isArray(parsed && parsed.records) ? parsed.records : [];
    return cachedCsdlRecords;
  } catch (_) {
    return [];
  }
}

function toAssetUrl(baseUrl, tourKey, pathOrUrl) {
  const prefix = String(baseUrl || "");
  if (!pathOrUrl) return null;
  const s = String(pathOrUrl);
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith("/")) return `${prefix}${s}`;
  return `${prefix}/api/v1/vr360/assets?tour=${encodeURIComponent(tourKey)}&path=${encodeURIComponent(s)}`;
}

async function resolveTourByIdentifier(rootDir, rawIdentifier, optionalTargetType = "", preloadedCatalog = null) {
  const clean = decodeURIComponent(String(rawIdentifier || "")).trim().replace(/^\/+|\/+$/g, "");
  if (!clean) return null;
  const catalog = preloadedCatalog || (await buildVr360CatalogPayload(rootDir));
  const normType = normalizeTargetType(optionalTargetType);

  if (normType && catalog.byTargetKey[`${normType}:${clean}`]) {
    const t = catalog.byTargetKey[`${normType}:${clean}`];
    return {
      tourInfo: t,
      tourKey: t.tourPath,
      matchedLink: catalog.byTargetLinkMeta[`${normType}:${clean}`] || null
    };
  }

  const byId = catalog.tours.find((t) => String(t.id).toLowerCase() === clean.toLowerCase());
  if (byId) return { tourInfo: byId, tourKey: byId.tourPath, matchedLink: null };

  const byPath = catalog.tours.find((t) => String(t.tourPath).toLowerCase() === clean.toLowerCase());
  if (byPath) return { tourInfo: byPath, tourKey: byPath.tourPath, matchedLink: null };

  if (catalog.byMaThucThe[clean.toUpperCase()]) {
    const t = catalog.byMaThucThe[clean.toUpperCase()];
    return {
      tourInfo: t,
      tourKey: t.tourPath,
      matchedLink: catalog.byMaThucTheLinkMeta[clean.toUpperCase()] || null
    };
  }

  if (catalog.byCsdlUid[clean]) {
    const t = catalog.byCsdlUid[clean];
    return { tourInfo: t, tourKey: t.tourPath, matchedLink: null };
  }

  if (/^\d+$/.test(clean)) {
    for (const tp of ["destination", "festival", "cultural-event", "artifact"]) {
      if (catalog.byTargetKey[`${tp}:${clean}`]) {
        const t = catalog.byTargetKey[`${tp}:${clean}`];
        return {
          tourInfo: t,
          tourKey: t.tourPath,
          matchedLink: catalog.byTargetLinkMeta[`${tp}:${clean}`] || null
        };
      }
    }
  }

  if (isValidTourKey(clean)) {
    return {
      tourInfo: {
        id: `VR-${clean.replace(/[^a-z0-9]+/gi, "-").toUpperCase()}`,
        type: clean.startsWith("custom/") ? "custom-tour" : "krpano-cubemap",
        tourPath: clean,
        title: clean,
        commune: "Nghệ An",
        csdlUids: [],
        targetLinks: []
      },
      tourKey: clean,
      matchedLink: null
    };
  }
  return null;
}

function formatPublicTourSummary(baseUrl, t, lang = "vi", overrideDefaultScene = null) {
  if (!t) return null;
  const prefix = String(baseUrl || "");
  const normLang = ["vi", "en", "lo"].includes(String(lang || "vi").toLowerCase())
    ? String(lang).toLowerCase()
    : "vi";
  const encId = encodeURIComponent(t.id || t.tourPath);
  const encTour = encodeURIComponent(t.tourPath);
  const primary = (t.targetLinks && t.targetLinks[0]) || t.primaryTarget || null;

  // Tìm bản dịch của chính thực thể chính của tour (không lấy nhầm tên phân khu con khác cấp)
  const sameSiteTranslatedLink = (t.targetLinks || []).find(
    (lk) =>
      (lk.level === "point" || !lk.defaultScene || lk.targetId === (primary && primary.targetId)) &&
      (lk.nameEn || lk.nameLo)
  );
  const i18nTitle = {
    vi: cleanNonEmptyText(t.title),
    en: cleanNonEmptyText((primary && primary.nameEn) || (sameSiteTranslatedLink && sameSiteTranslatedLink.nameEn)),
    lo: cleanNonEmptyText((primary && primary.nameLo) || (sameSiteTranslatedLink && sameSiteTranslatedLink.nameLo))
  };
  const i18nCommune = {
    vi: cleanNonEmptyText(t.commune) || "Nghệ An",
    en: null,
    lo: null
  };

  const untranslatedFields = [];
  const localizedTitle = pickStrictLocalizedText(i18nTitle, normLang, "title", untranslatedFields);
  const localizedCommune = pickStrictLocalizedText(i18nCommune, normLang, "commune", untranslatedFields);
  const defaultScene =
    overrideDefaultScene || (primary && primary.defaultScene) || t.defaultScene || null;

  const embedParams = new URLSearchParams();
  if (primary && primary.targetType && primary.targetId) {
    embedParams.set("targetType", primary.targetType);
    embedParams.set("targetId", String(primary.targetId));
  } else {
    embedParams.set("id", t.id || t.tourPath);
  }
  if (overrideDefaultScene) embedParams.set("scene", overrideDefaultScene);
  if (normLang !== "vi") embedParams.set("lang", normLang);

  return {
    id: t.id,
    tourKey: t.tourPath,
    type: t.type,
    title: localizedTitle,
    commune: localizedCommune,
    i18n: {
      title: i18nTitle,
      commune: i18nCommune
    },
    untranslatedFields,
    defaultScene,
    lat: Number.isFinite(Number(t.lat)) ? Number(t.lat) : null,
    lng: Number.isFinite(Number(t.lng)) ? Number(t.lng) : null,
    csdlUids: Array.isArray(t.csdlUids) ? t.csdlUids : [],
    primaryTarget: primary,
    targetLinks: Array.isArray(t.targetLinks) ? t.targetLinks : [],
    sceneCount: Number(t.sceneCount) || 0,
    customSceneCount: Number(t.customSceneCount) || 0,
    links: {
      detailApi: `${prefix}/api/v1/vr360/tours/${encId}`,
      detailByKeyApi: `${prefix}/api/v1/vr360/tours/detail?tour=${encTour}`,
      resolveApi:
        primary && primary.targetType && primary.targetId
          ? `${prefix}/api/v1/vr360/resolve?targetType=${encodeURIComponent(primary.targetType)}&targetId=${encodeURIComponent(primary.targetId)}`
          : `${prefix}/api/v1/vr360/resolve?maThucThe=${encId}`,
      embedViewer: `${prefix}/vr360-nhung.html?${embedParams.toString()}`
    }
  };
}

const SCENE_SCOPE_STOP_WORDS = new Set([
  "ba",
  "biet",
  "chu",
  "cu",
  "dac",
  "di",
  "diem",
  "gia",
  "khu",
  "nha",
  "ong",
  "quan",
  "quoc",
  "tham",
  "tich",
  "vuc"
]);

function normalizeSceneScopeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function filterPublicTourDetailForTarget(detail, targetType, targetId, targetTitle = "") {
  if (!detail || !Array.isArray(detail.scenes)) return detail;

  const links = Array.isArray(detail.targetLinks) ? detail.targetLinks : [];
  const normalizedType = normalizeTargetType(targetType);
  const cleanTargetId = String(targetId || "").trim();
  const targetLink = cleanTargetId
    ? links.find((link) =>
        (!normalizedType || normalizeTargetType(link.targetType) === normalizedType) &&
        String(link.targetId || "").trim() === cleanTargetId
      )
    : links.find((link) =>
        normalizeSceneScopeText(link.name) === normalizeSceneScopeText(targetTitle)
      );

  if (!targetLink) {
    throw new Error("Tour VR360 không được liên kết với điểm du lịch này.");
  }
  if (links.length <= 1) return detail;

  const defaultScene = String(targetLink.defaultScene || "");
  const defaultSceneFamily = defaultScene.replace(/\(\d+\)$/, "");
  const familyScenes = defaultSceneFamily
    ? detail.scenes.filter((scene) =>
        [scene.id, scene.name].some((value) =>
          String(value || "").startsWith(defaultSceneFamily)
        )
      )
    : [];
  const targetTerms = normalizeSceneScopeText(targetLink.name || targetTitle)
    .split(" ")
    .filter((term) => term.length >= 3 && !SCENE_SCOPE_STOP_WORDS.has(term));
  const namedScenes = targetTerms.length >= 2
    ? detail.scenes.filter((scene) => {
        const sceneText = normalizeSceneScopeText([
          scene.label,
          scene.name,
          scene.i18n && scene.i18n.label && scene.i18n.label.vi
        ].filter(Boolean).join(" "));
        return targetTerms.every((term) => sceneText.includes(term));
      })
    : [];
  let scopedScenes = detail.scenes.filter((scene) =>
    familyScenes.includes(scene) || namedScenes.includes(scene)
  );

  if (!scopedScenes.length && defaultScene) {
    scopedScenes = detail.scenes.filter((scene) =>
      String(scene.id || scene.name || "") === defaultScene
    );
  }
  if (!scopedScenes.length) {
    throw new Error("Không tìm thấy ảnh VR360 thuộc điểm du lịch này.");
  }

  const scopedSceneIds = new Set(scopedScenes.flatMap((scene) => [
    String(scene.id || ""),
    String(scene.name || "")
  ]));
  const scenes = scopedScenes.map((scene) => ({
    ...scene,
    hotspots: Array.isArray(scene.hotspots)
      ? scene.hotspots.filter((hotspot) =>
          !hotspot.targetScene || scopedSceneIds.has(String(hotspot.targetScene))
        )
      : scene.hotspots
  }));
  const preferredDefaultScene = defaultScene && scopedSceneIds.has(defaultScene)
    ? defaultScene
    : String(scenes[0].id || scenes[0].name);

  return {
    ...detail,
    defaultScene: preferredDefaultScene,
    sceneCount: scenes.length,
    scenes
  };
}

function formatPublicTourDetail(baseUrl, rawTourData, tourInfo, lang = "vi", overrideDefaultScene = null) {
  const prefix = String(baseUrl || "");
  const normLang = ["vi", "en", "lo"].includes(String(lang || "vi").toLowerCase())
    ? String(lang).toLowerCase()
    : "vi";
  const tourKey = rawTourData.tourPath;
  const firstSceneName = (rawTourData.scenes && rawTourData.scenes[0] && rawTourData.scenes[0].name) || null;
  const effectiveDefaultScene =
    overrideDefaultScene || rawTourData.defaultScene || (tourInfo && tourInfo.defaultScene) || firstSceneName || null;

  const summary = formatPublicTourSummary(
    prefix,
    {
      ...(tourInfo || {}),
      tourPath: tourKey,
      title: (tourInfo && tourInfo.title) || rawTourData.title,
      sceneCount: rawTourData.sceneCount,
      customSceneCount: rawTourData.customSceneCount
    },
    normLang,
    effectiveDefaultScene
  );

  let anySceneLabelUntranslated = false;
  const scenes = (rawTourData.scenes || []).map((sc, idx) => {
    const isEquirect = sc.sceneType === "equirect" || Boolean(sc.panoramaUrl);
    const thumbUrl = toAssetUrl(prefix, tourKey, sc.thumbUrl || sc.thumbPath);
    const viewYaw = normalizeYaw(sc.view && sc.view.hlookat);
    const viewPitch = clampPitch(-Number((sc.view && sc.view.vlookat) || 0));

    const scUntranslated = [];
    const scLabelI18n = {
      vi: cleanNonEmptyText(sc.label),
      en: cleanNonEmptyText(sc.labelEn),
      lo: cleanNonEmptyText(sc.labelLo)
    };
    const scDescI18n = {
      vi: cleanNonEmptyText(sc.description),
      en: cleanNonEmptyText(sc.descriptionEn),
      lo: cleanNonEmptyText(sc.descriptionLo)
    };
    const localizedLabel = pickStrictLocalizedText(scLabelI18n, normLang, "label", scUntranslated);
    const localizedDesc = pickStrictLocalizedText(scDescI18n, normLang, "description", scUntranslated);
    if (scUntranslated.includes("label")) anySceneLabelUntranslated = true;

    return {
      index: idx + 1,
      id: sc.id || sc.name,
      name: sc.name,
      label: localizedLabel,
      description: normLang === "vi" ? localizedDesc || "" : localizedDesc,
      i18n: {
        label: scLabelI18n
      },
      untranslatedFields: scUntranslated,
      sceneType: isEquirect ? "equirect" : "cubemap",
      isCustom: Boolean(sc.isCustom),
      isModified: Boolean(sc.isModified),
      thumbnailUrl: thumbUrl,
      panoramaUrl: isEquirect ? toAssetUrl(prefix, tourKey, sc.panoramaUrl) : null,
      cube: !isEquirect && sc.cube
        ? {
            ...sc.cube,
            tileProxyBaseUrl: `${prefix}/api/v1/vr360/assets?tour=${encodeURIComponent(tourKey)}&path=`
          }
        : null,
      view: {
        yaw: viewYaw,
        pitch: viewPitch,
        hfov: Number(sc.view && sc.view.fov) || 95,
        minHfov: 5,
        maxHfov: 125
      },
      embedSceneUrl: `${prefix}/vr360-nhung.html?tour=${encodeURIComponent(tourKey)}&scene=${encodeURIComponent(sc.name)}${normLang !== "vi" ? `&lang=${encodeURIComponent(normLang)}` : ""}`,
      hotspots: (sc.hotspots || []).map((h) => ({
        id: h.id || null,
        hotspotType: h.hotspotType || "scene",
        targetScene: h.targetScene || "",
        targetLabel: pickStrictLocalizedText(
          { vi: h.targetLabel, en: h.targetLabelEn || null, lo: null },
          normLang,
          "targetLabel",
          null
        ),
        infoTitle: h.infoTitle || null,
        infoBody: h.infoBody || null,
        infoImageUrl: h.infoImageUrl ? toAssetUrl(prefix, tourKey, h.infoImageUrl) : null,
        i18n: {
          targetLabel: {
            vi: cleanNonEmptyText(h.targetLabel),
            en: cleanNonEmptyText(h.targetLabelEn),
            lo: null
          }
        },
        yaw: normalizeYaw(h.ath),
        pitch: clampPitch(-Number(h.atv || 0)),
        ath: normalizeYaw(h.ath),
        atv: clampPitch(h.atv),
        isCustom: Boolean(h.isCustom),
        isModified: Boolean(h.isModified),
        targetThumbnailUrl: toAssetUrl(prefix, tourKey, h.targetThumbPath)
      })),
      linkedScenes: (sc.linkedScenes || []).map((lk) => ({
        targetScene: lk.targetScene,
        targetLabel: pickStrictLocalizedText(
          { vi: lk.targetLabel, en: lk.targetLabelEn || null, lo: null },
          normLang,
          "targetLabel",
          null
        ),
        i18n: {
          targetLabel: {
            vi: cleanNonEmptyText(lk.targetLabel),
            en: cleanNonEmptyText(lk.targetLabelEn),
            lo: null
          }
        },
        yaw: normalizeYaw(lk.ath),
        pitch: clampPitch(-Number(lk.atv || 0)),
        targetThumbnailUrl: toAssetUrl(prefix, tourKey, lk.targetThumbPath)
      }))
    };
  });

  if (anySceneLabelUntranslated && !summary.untranslatedFields.includes("scenes[].label")) {
    summary.untranslatedFields.push("scenes[].label");
  }

  return {
    ...summary,
    defaultScene: effectiveDefaultScene,
    hiddenSceneCount: Number(rawTourData.hiddenSceneCount) || 0,
    hiddenHotspotCount: Number(rawTourData.hiddenHotspotCount) || 0,
    modifiedSceneCount: Number(rawTourData.modifiedSceneCount) || 0,
    modifiedHotspotCount: Number(rawTourData.modifiedHotspotCount) || 0,
    hasAdminCustomizations: Boolean(rawTourData.hasAdminCustomizations),
    viewerCapabilities: {
      minHfov: 5,
      maxHfov: 125,
      maxOpticalZoom: "19x",
      supportsCustomSceneUpload: true,
      supportsTwoWayHotspots: true,
      supportedLanguages: ["vi", "en", "lo"]
    },
    scenes
  };
}

function toProxiedCsdlImg(baseUrl, rawUrl) {
  const prefix = String(baseUrl || "");
  if (!rawUrl) return null;
  const s = String(rawUrl);
  const csdlHost = "https://csdlvhttdl.nghean.gov.vn";
  if (s.startsWith(csdlHost + "/uploads/")) {
    return `${prefix}/api/map/image?path=${encodeURIComponent(s.slice(csdlHost.length))}`;
  }
  return s.startsWith("/") ? `${prefix}${s}` : s;
}

async function resolveForSourceWeb(rootDir, baseUrl, query = {}) {
  const prefix = String(baseUrl || "");
  const lang = ["vi", "en", "lo"].includes(String(query.lang || "").toLowerCase())
    ? String(query.lang).toLowerCase()
    : "vi";
  const targetType = normalizeTargetType(query.targetType);
  const targetId = String(query.targetId || "").trim();
  const targetTitle = String(query.targetTitle || "").trim();
  const maThucThe = String(query.maThucThe || query.code || "").trim();
  const csdlUidParam = String(query.csdlUid || query.uid || "").trim();
  const tourIdOrKey = String(query.id || query.tour || "").trim();
  const requestedScene = String(query.scene || "").trim();

  // Luôn truy vấn dữ liệu trực tiếp từ CSDL thật `du_lich_na`
  const duLichIdx = await loadDuLichNaLiveIndex(rootDir);
  const catalog = await buildVr360CatalogPayload(rootDir, duLichIdx);
  const csdlRecords = loadCsdlRecordsCache(rootDir);

  let matchedEntity = null;
  let matchedTour = null;
  let matchedLink = null;

  // 1. Tra theo (targetType, targetId) chuẩn của du_lich_na
  if (targetType && targetId) {
    matchedEntity = duLichIdx.byTypeAndId.get(`${targetType}:${targetId}`) || null;
    matchedTour = catalog.byTargetKey[`${targetType}:${targetId}`] || null;
    matchedLink = catalog.byTargetLinkMeta[`${targetType}:${targetId}`] || null;

    // Nếu bản ghi vừa được seed hoặc thêm mới trong DB với ma_thuc_the khớp mã tour (VD: VR-NA-PHODIBOVINH)
    if (!matchedTour && matchedEntity && matchedEntity.maThucThe) {
      const mk = String(matchedEntity.maThucThe).toUpperCase();
      matchedTour = catalog.byMaThucThe[mk] || null;
      matchedLink = matchedLink || catalog.byMaThucTheLinkMeta[mk] || null;
    }
    if (!matchedTour && matchedEntity && matchedEntity.csdlUid) {
      matchedTour = catalog.byCsdlUid[matchedEntity.csdlUid] || null;
    }

    // Nếu là hiện vật hoặc phân khu con thuộc phân khu/quần thể có Tour (VD: artifact id=17 thuộc NA-DD-01-Z01-S01)
    if (!matchedTour && matchedEntity && matchedEntity.parentCode) {
      const parentMk = String(matchedEntity.parentCode).toUpperCase();
      matchedTour = catalog.byMaThucThe[parentMk] || null;
      matchedLink = matchedLink || catalog.byMaThucTheLinkMeta[parentMk] || null;
      if (!matchedTour) {
        const parentEnt = duLichIdx.byMaThucThe.get(parentMk);
        if (parentEnt) {
          const ptk = `${parentEnt.targetType}:${parentEnt.targetId}`;
          matchedTour = catalog.byTargetKey[ptk] || null;
          matchedLink = matchedLink || catalog.byTargetLinkMeta[ptk] || null;
        }
      }
    }
  }

  // 2. Tra theo maThucThe / csdlUid / tourIdOrKey
  if (!matchedEntity && maThucThe) {
    matchedEntity = duLichIdx.byMaThucThe.get(maThucThe.toUpperCase()) || null;
  }
  if (!matchedTour && maThucThe) {
    const mk = maThucThe.toUpperCase();
    matchedTour = catalog.byMaThucThe[mk] || null;
    matchedLink = matchedLink || catalog.byMaThucTheLinkMeta[mk] || null;
  }
  if (!matchedEntity && csdlUidParam) {
    const conv = csdlUidToMaThucThe(csdlUidParam);
    if (conv) {
      matchedEntity =
        duLichIdx.byMaThucThe.get(conv.maThucThe.toUpperCase()) ||
        (conv.targetId ? duLichIdx.byTypeAndId.get(`${conv.targetType}:${conv.targetId}`) : null);
    }
  }
  if (!matchedTour && csdlUidParam) {
    matchedTour = catalog.byCsdlUid[csdlUidParam] || null;
  }
  if (!matchedTour && tourIdOrKey) {
    const resTour = await resolveTourByIdentifier(rootDir, tourIdOrKey, targetType, catalog);
    if (resTour) {
      matchedTour = resTour.tourInfo;
      matchedLink = matchedLink || resTour.matchedLink || null;
    }
  }

  // 3. Dự phòng tra theo targetTitle (chỉ khi người gọi không truyền targetId cụ thể)
  if (!targetId && !matchedEntity && !matchedTour && targetTitle) {
    const normQ = normalizeVnText(targetTitle);
    if (normQ) {
      matchedEntity = duLichIdx.byNormTitle.get(normQ) || null;
      if (!matchedEntity) {
        matchedEntity =
          duLichIdx.allEntities.find((e) => {
            const en = normalizeVnText(e.titleVi);
            return en && (en.includes(normQ) || normQ.includes(en));
          }) || null;
      }
      if (matchedEntity) {
        const tk = `${matchedEntity.targetType}:${matchedEntity.targetId}`;
        matchedTour =
          catalog.byTargetKey[tk] ||
          (matchedEntity.maThucThe && catalog.byMaThucThe[matchedEntity.maThucThe.toUpperCase()]) ||
          null;
        matchedLink =
          catalog.byTargetLinkMeta[tk] ||
          (matchedEntity.maThucThe && catalog.byMaThucTheLinkMeta[matchedEntity.maThucThe.toUpperCase()]) ||
          null;
      }
      if (!matchedTour) {
        matchedTour =
          catalog.tours.find((t) => {
            const tn = normalizeVnText(t.title);
            return tn && (tn.includes(normQ) || normQ.includes(tn));
          }) || null;
      }
    }
  }

  // Kiểm tra custom tour dạng custom/<targetType>-<targetId> hoặc custom/<csdlUid>
  const resolvedType = (matchedEntity && matchedEntity.targetType) || targetType || "destination";
  const resolvedId = (matchedEntity && matchedEntity.targetId) || (matchedTour && targetId) || null;
  const resolvedCsdlUid =
    (matchedEntity && matchedEntity.csdlUid) ||
    csdlUidParam ||
    (matchedTour && matchedTour.csdlUids && matchedTour.csdlUids[0]) ||
    null;

  if (!matchedTour && (matchedEntity || csdlUidParam)) {
    const checkId = (matchedEntity && matchedEntity.targetId) || targetId || null;
    const customCandidates = [
      checkId ? `custom/${resolvedType}-${checkId}` : null,
      resolvedCsdlUid ? `custom/${resolvedCsdlUid}` : null
    ].filter(Boolean);
    for (const ck of customCandidates) {
      const foundCustom = catalog.tours.find((t) => t.tourPath.toLowerCase() === ck.toLowerCase());
      if (foundCustom) {
        matchedTour = foundCustom;
        break;
      }
    }
  }

  // Tra ảnh 360° đơn trực tiếp từ bảng public.media (anh_360 = true)
  const singleMediaList = [];
  const effectiveLookupId = (matchedEntity && matchedEntity.targetId) || targetId || null;
  if (effectiveLookupId) {
    const mList = duLichIdx.media360ByTypeAndId.get(`${resolvedType}:${effectiveLookupId}`) || [];
    mList.forEach((m) => singleMediaList.push(m));
  }
  if (requestedScene && /^\d+$/.test(requestedScene) && duLichIdx.media360ById.has(requestedScene)) {
    const byMediaId = duLichIdx.media360ById.get(requestedScene);
    if (!singleMediaList.some((x) => x.id === byMediaId.id)) {
      singleMediaList.unshift(byMediaId);
    }
  }

  // Chỉ tra hồ sơ CSDL gốc nếu không truyền một targetId không tồn tại trong DB
  const csdlRec =
    resolvedCsdlUid && (!targetId || matchedEntity || matchedTour || singleMediaList.length > 0)
      ? csdlRecords.find((r) => String(r.uid).toLowerCase() === String(resolvedCsdlUid).toLowerCase())
      : null;

  if (!matchedEntity && !matchedTour && singleMediaList.length === 0 && !csdlRec) {
    return null;
  }

  const latRaw =
    (matchedEntity && matchedEntity.lat) ??
    (csdlRec && Number.isFinite(Number(csdlRec.lat)) ? Number(csdlRec.lat) : null) ??
    (matchedTour && Number.isFinite(Number(matchedTour.lat)) ? Number(matchedTour.lat) : null);
  const lngRaw =
    (matchedEntity && matchedEntity.lng) ??
    (csdlRec && Number.isFinite(Number(csdlRec.lng)) ? Number(csdlRec.lng) : null) ??
    (matchedTour && Number.isFinite(Number(matchedTour.lng)) ? Number(matchedTour.lng) : null);
  const coordValid = Number.isFinite(latRaw) && Number.isFinite(lngRaw) && latRaw !== 0 && lngRaw !== 0;

  // Xác định cảnh mở mặc định đúng theo phân khu (VD: targetId=46 Nhà cụ Phó Bảng, 47 Giếng Cốc, 48 Ao Sen, 45 Nhà tưởng niệm...)
  const linkDefaultScene =
    (matchedLink && matchedLink.defaultScene) || (matchedTour && matchedTour.defaultScene) || null;
  const preferredStartScene = requestedScene || linkDefaultScene || null;

  let tourDetail = null;
  if (matchedTour) {
    if (query.summaryOnly === "1" || query.summaryOnly === "true") {
      tourDetail = formatPublicTourSummary(prefix, matchedTour, lang, preferredStartScene);
    } else {
      const rawTour = await getTourPayload(rootDir, matchedTour.tourPath);
      tourDetail = formatPublicTourDetail(prefix, rawTour, matchedTour, lang, preferredStartScene);
    }
  }

  const effectiveDefaultScene =
    preferredStartScene || (tourDetail && tourDetail.defaultScene) || null;

  // Chuẩn hóa đa ngôn ngữ theo đúng quy ước của web nguồn: thiếu bản dịch trả null + liệt kê vào untranslatedFields
  const i18nTitle = {
    vi:
      cleanNonEmptyText(matchedEntity && matchedEntity.titleVi) ||
      cleanNonEmptyText(csdlRec && csdlRec.name) ||
      cleanNonEmptyText(matchedTour && matchedTour.title) ||
      cleanNonEmptyText(singleMediaList[0] && singleMediaList[0].tieu_de) ||
      cleanNonEmptyText(targetTitle),
    en:
      cleanNonEmptyText(matchedEntity && matchedEntity.titleEn) ||
      cleanNonEmptyText(singleMediaList[0] && singleMediaList[0].tieu_de_en),
    lo:
      cleanNonEmptyText(matchedEntity && matchedEntity.titleLo) ||
      cleanNonEmptyText(singleMediaList[0] && singleMediaList[0].tieu_de_lo)
  };
  const i18nCategory = {
    vi:
      cleanNonEmptyText(matchedEntity && matchedEntity.categoryLabelVi) ||
      cleanNonEmptyText(csdlRec && csdlRec.categoryLabel) ||
      "Điểm tham quan Nghệ An",
    en: cleanNonEmptyText(matchedEntity && matchedEntity.categoryLabelEn),
    lo: cleanNonEmptyText(matchedEntity && matchedEntity.categoryLabelLo)
  };
  const i18nCommune = {
    vi:
      cleanNonEmptyText(matchedEntity && matchedEntity.communeVi) ||
      cleanNonEmptyText(csdlRec && (csdlRec.tenXaPhuong || csdlRec.district)) ||
      cleanNonEmptyText(matchedTour && matchedTour.commune) ||
      "Nghệ An",
    en: cleanNonEmptyText(matchedEntity && matchedEntity.communeEn),
    lo: cleanNonEmptyText(matchedEntity && matchedEntity.communeLo)
  };
  const i18nAddress = {
    vi:
      cleanNonEmptyText(matchedEntity && matchedEntity.addressVi) ||
      cleanNonEmptyText(csdlRec && csdlRec.address),
    en: cleanNonEmptyText(matchedEntity && matchedEntity.addressEn),
    lo: cleanNonEmptyText(matchedEntity && matchedEntity.addressLo)
  };
  const i18nDescription = {
    vi:
      cleanNonEmptyText(matchedEntity && matchedEntity.descriptionVi) ||
      cleanNonEmptyText(csdlRec && csdlRec.description) ||
      cleanNonEmptyText(singleMediaList[0] && singleMediaList[0].mo_ta),
    en:
      cleanNonEmptyText(matchedEntity && matchedEntity.descriptionEn) ||
      cleanNonEmptyText(singleMediaList[0] && singleMediaList[0].mo_ta_en),
    lo:
      cleanNonEmptyText(matchedEntity && matchedEntity.descriptionLo) ||
      cleanNonEmptyText(singleMediaList[0] && singleMediaList[0].mo_ta_lo)
  };

  const targetUntranslatedFields = [];
  const displayTitle = pickStrictLocalizedText(i18nTitle, lang, "title", targetUntranslatedFields);
  const displayCategory = pickStrictLocalizedText(i18nCategory, lang, "categoryLabel", targetUntranslatedFields);
  const displayCommune = pickStrictLocalizedText(i18nCommune, lang, "commune", targetUntranslatedFields);
  const displayAddress = pickStrictLocalizedText(i18nAddress, lang, "address", targetUntranslatedFields);
  const displayDescription = pickStrictLocalizedText(i18nDescription, lang, "description", targetUntranslatedFields);

  const formattedSingles = singleMediaList.map((m) => {
    const mediaUntranslated = [];
    const localizedMediaTitle = pickStrictLocalizedText(
      { vi: m.tieu_de, en: m.tieu_de_en, lo: m.tieu_de_lo },
      lang,
      "tieu_de",
      mediaUntranslated
    );
    const localizedMediaDesc = pickStrictLocalizedText(
      { vi: m.mo_ta, en: m.mo_ta_en, lo: m.mo_ta_lo },
      lang,
      "mo_ta",
      mediaUntranslated
    );
    return {
      ...m,
      title: localizedMediaTitle,
      description: localizedMediaDesc,
      untranslatedFields: mediaUntranslated,
      duong_dan_file: `${prefix}${m.duong_dan_file}`,
      thumbnail: `${prefix}${m.thumbnail}`,
      object_title: displayTitle,
      vi_do: m.vi_do || (coordValid ? latRaw.toFixed(7) : null),
      kinh_do: m.kinh_do || (coordValid ? lngRaw.toFixed(7) : null),
      hotspots: Array.isArray(m.hotspots) ? m.hotspots : []
    };
  });

  const archivalPhotos = csdlRec && Array.isArray(csdlRec.files)
    ? csdlRec.files
        .filter((f) => f && f.url)
        .map((f) => ({
          name: lang === "vi" ? f.name || i18nTitle.vi : displayTitle,
          url: toProxiedCsdlImg(prefix, f.url),
          originalUrl: f.url
        }))
    : [];
  if (!archivalPhotos.length && csdlRec && csdlRec.thumbnailUrl) {
    archivalPhotos.push({
      name: lang === "vi" ? i18nTitle.vi : displayTitle,
      url: toProxiedCsdlImg(prefix, csdlRec.thumbnailUrl),
      originalUrl: csdlRec.thumbnailUrl
    });
  }

  // Nếu là hiện vật (artifact) chỉ có ảnh 360° đơn của riêng hiện vật, ưu tiên single-360 trước tour quần thể cha
  const preferSingleArtifactPano =
    resolvedType === "artifact" && formattedSingles.length > 0 && (!requestedScene || /^\d+$/.test(requestedScene));

  const resolvedMode = preferSingleArtifactPano
    ? "single-360"
    : tourDetail
      ? "vr360-tour"
      : formattedSingles.length > 0
        ? "single-360"
        : coordValid
          ? "streetview"
          : "archival";

  const finalTargetId = (matchedEntity && matchedEntity.targetId) || resolvedId || null;
  const embedQs = new URLSearchParams();
  if (finalTargetId) {
    embedQs.set("targetType", resolvedType);
    embedQs.set("targetId", String(finalTargetId));
  } else if (matchedTour) {
    embedQs.set("id", matchedTour.id);
  } else if (resolvedCsdlUid) {
    embedQs.set("uid", resolvedCsdlUid);
  }
  if (requestedScene) {
    embedQs.set("scene", requestedScene);
  } else if (matchedLink && matchedLink.defaultScene) {
    embedQs.set("scene", matchedLink.defaultScene);
  }
  if (lang !== "vi") embedQs.set("lang", lang);

  const topUntranslatedFields = [...targetUntranslatedFields];
  if (tourDetail && Array.isArray(tourDetail.untranslatedFields)) {
    tourDetail.untranslatedFields.forEach((f) => {
      const prefixed = f === "title" || f === "commune" ? `vr360Tour.${f}` : f;
      if (!topUntranslatedFields.includes(prefixed)) topUntranslatedFields.push(prefixed);
    });
  }

  return {
    lang,
    dataSource: duLichIdx.source,
    untranslatedFields: topUntranslatedFields,
    target: {
      targetType: resolvedType,
      dbTable: (matchedEntity && matchedEntity.dbTable) || targetTypeToDbTable(resolvedType),
      targetId: finalTargetId,
      maThucThe: (matchedEntity && matchedEntity.maThucThe) || maThucThe || (matchedTour && matchedTour.id) || null,
      level: (matchedEntity && matchedEntity.level) || "point",
      csdlUid: resolvedCsdlUid,
      title: displayTitle,
      categoryLabel: displayCategory,
      commune: displayCommune,
      address: lang === "vi" ? displayAddress || "" : displayAddress,
      description: lang === "vi" ? displayDescription || "" : displayDescription,
      i18n: {
        title: i18nTitle,
        categoryLabel: i18nCategory,
        commune: i18nCommune,
        address: i18nAddress,
        description: i18nDescription
      },
      untranslatedFields: targetUntranslatedFields,
      lat: coordValid ? latRaw : null,
      lng: coordValid ? lngRaw : null,
      coordValid
    },
    hasVr360: Boolean(tourDetail || formattedSingles.length > 0),
    hasVr360Tour: Boolean(tourDetail),
    resolvedMode,
    defaultScene: resolvedMode === "vr360-tour" ? effectiveDefaultScene : null,
    requestedScene: requestedScene || null,
    embedUrl: `${prefix}/vr360-nhung.html?${embedQs.toString()}`,
    vr360Tour: tourDetail,
    singlePanoramas360: formattedSingles,
    customAuthoring: {
      suggestedTourKey: matchedTour
        ? matchedTour.tourPath
        : finalTargetId
          ? `custom/${resolvedType}-${finalTargetId}`
          : `custom/${resolvedCsdlUid || "POI"}`,
      uploadApi: `${prefix}/api/v1/vr360/scenes/upload`,
      addSceneApi: `${prefix}/api/v1/vr360/scenes`
    },
    streetView: {
      available: coordValid,
      embedUrl: coordValid
        ? `https://maps.google.com/maps?layer=c&cbll=${latRaw.toFixed(6)},${lngRaw.toFixed(6)}&cbp=12,0,0,0,0&output=svembed`
        : null,
      googleEarth3dUrl: coordValid
        ? `https://earth.google.com/web/@${latRaw.toFixed(6)},${lngRaw.toFixed(6)},45a,450d,35y,0h,60t,0r`
        : null
    },
    archivalMedia: {
      count: archivalPhotos.length,
      thumbnailUrl: archivalPhotos[0] ? archivalPhotos[0].url : null,
      photos: archivalPhotos
    }
  };
}

async function buildPlaceVr360Package(rootDir, baseUrl, rawUid, fallbackQuery = {}) {
  const uid = decodeURIComponent(String(rawUid || "")).trim();
  const prefix = String(baseUrl || "");
  const lang = ["vi", "en", "lo"].includes(String(fallbackQuery.lang || "").toLowerCase())
    ? String(fallbackQuery.lang).toLowerCase()
    : "vi";
  const records = loadCsdlRecordsCache(rootDir);
  const duLichIdx = await loadDuLichNaLiveIndex(rootDir);
  const catalog = await buildVr360CatalogPayload(rootDir, duLichIdx);

  const normType = normalizeTargetType(fallbackQuery.targetType) || "destination";
  const dlEntity =
    duLichIdx.byTypeAndId.get(`${normType}:${uid}`) ||
    duLichIdx.byMaThucThe.get(uid.toUpperCase()) ||
    null;

  const effectiveCsdlUid = (dlEntity && dlEntity.csdlUid) || uid;
  const rec = records.find(
    (r) =>
      String(r.uid).toLowerCase() === String(effectiveCsdlUid).toLowerCase() ||
      String(r.id) === uid ||
      (uid === "NA-T1-001" && r.uid === "CSDL-2-42")
  );

  const matchedLink =
    (dlEntity && catalog.byTargetLinkMeta[`${dlEntity.targetType}:${dlEntity.targetId}`]) ||
    catalog.byMaThucTheLinkMeta[uid.toUpperCase()] ||
    null;

  const matchedTour =
    (dlEntity && catalog.byTargetKey[`${dlEntity.targetType}:${dlEntity.targetId}`]) ||
    (dlEntity && dlEntity.maThucThe && catalog.byMaThucThe[dlEntity.maThucThe.toUpperCase()]) ||
    (rec && catalog.byCsdlUid[rec.uid]) ||
    catalog.byCsdlUid[effectiveCsdlUid] ||
    catalog.byMaThucThe[uid.toUpperCase()] ||
    (uid === "NA-T1-001" ? catalog.tours[0] : null) ||
    null;

  if (!dlEntity && !rec && !matchedTour && !Number.isFinite(Number(fallbackQuery.lat))) {
    return null;
  }

  const lat =
    (dlEntity && dlEntity.lat) ??
    (rec && Number.isFinite(Number(rec.lat)) ? Number(rec.lat) : null) ??
    (matchedTour && Number.isFinite(Number(matchedTour.lat)) ? Number(matchedTour.lat) : null) ??
    Number(fallbackQuery.lat);
  const lng =
    (dlEntity && dlEntity.lng) ??
    (rec && Number.isFinite(Number(rec.lng)) ? Number(rec.lng) : null) ??
    (matchedTour && Number.isFinite(Number(matchedTour.lng)) ? Number(matchedTour.lng) : null) ??
    Number(fallbackQuery.lng);
  const coordValid = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;

  const resolvedUid = (rec && rec.uid) || (dlEntity && dlEntity.maThucThe) || uid || "CUSTOM";
  const i18nTitle = {
    vi:
      cleanNonEmptyText(dlEntity && dlEntity.titleVi) ||
      cleanNonEmptyText(rec && rec.name) ||
      cleanNonEmptyText(matchedTour && matchedTour.title) ||
      cleanNonEmptyText(fallbackQuery.name) ||
      resolvedUid,
    en: cleanNonEmptyText(dlEntity && dlEntity.titleEn),
    lo: cleanNonEmptyText(dlEntity && dlEntity.titleLo)
  };
  const untranslatedFields = [];
  const localizedName = pickStrictLocalizedText(i18nTitle, lang, "name", untranslatedFields);

  const archivalFiles = rec && Array.isArray(rec.files)
    ? rec.files
        .filter((f) => f && f.url)
        .map((f) => ({
          name: lang === "vi" ? f.name || rec.name : localizedName,
          url: toProxiedCsdlImg(prefix, f.url),
          originalUrl: f.url
        }))
    : [];
  if (!archivalFiles.length && rec && rec.thumbnailUrl) {
    archivalFiles.push({
      name: lang === "vi" ? rec.name : localizedName,
      url: toProxiedCsdlImg(prefix, rec.thumbnailUrl),
      originalUrl: rec.thumbnailUrl
    });
  }

  const defaultScene = (matchedLink && matchedLink.defaultScene) || (matchedTour && matchedTour.defaultScene) || null;

  return {
    lang,
    dataSource: duLichIdx.source,
    untranslatedFields,
    place: {
      uid: resolvedUid,
      targetType: (dlEntity && dlEntity.targetType) || normType,
      targetId: (dlEntity && dlEntity.targetId) || null,
      maThucThe: (dlEntity && dlEntity.maThucThe) || null,
      level: (dlEntity && dlEntity.level) || "point",
      name: localizedName,
      i18n: { title: i18nTitle },
      untranslatedFields,
      categoryLabel: pickStrictLocalizedText(
        {
          vi: (dlEntity && dlEntity.categoryLabelVi) || (rec && rec.categoryLabel) || "Điểm tham quan Nghệ An",
          en: dlEntity && dlEntity.categoryLabelEn,
          lo: dlEntity && dlEntity.categoryLabelLo
        },
        lang,
        "categoryLabel",
        untranslatedFields
      ),
      commune: pickStrictLocalizedText(
        {
          vi: (rec && (rec.tenXaPhuong || rec.district)) || (matchedTour && matchedTour.commune) || "Nghệ An",
          en: dlEntity && dlEntity.communeEn,
          lo: dlEntity && dlEntity.communeLo
        },
        lang,
        "commune",
        untranslatedFields
      ),
      address: pickStrictLocalizedText(
        {
          vi: (dlEntity && dlEntity.addressVi) || (rec && rec.address) || null,
          en: dlEntity && dlEntity.addressEn,
          lo: dlEntity && dlEntity.addressLo
        },
        lang,
        "address",
        untranslatedFields
      ),
      description: pickStrictLocalizedText(
        {
          vi: (dlEntity && dlEntity.descriptionVi) || (rec && rec.description) || null,
          en: dlEntity && dlEntity.descriptionEn,
          lo: dlEntity && dlEntity.descriptionLo
        },
        lang,
        "description",
        untranslatedFields
      ),
      lat: coordValid ? lat : null,
      lng: coordValid ? lng : null,
      coordValid
    },
    hasVr360Tour: Boolean(matchedTour),
    defaultScene,
    recommendedMode: matchedTour ? "vr360" : coordValid ? "streetview" : "kenburns",
    embedUrl:
      dlEntity && dlEntity.targetId
        ? `${prefix}/vr360-nhung.html?targetType=${encodeURIComponent(dlEntity.targetType)}&targetId=${encodeURIComponent(dlEntity.targetId)}${defaultScene ? `&scene=${encodeURIComponent(defaultScene)}` : ""}`
        : `${prefix}/vr360-nhung.html?uid=${encodeURIComponent(resolvedUid)}`,
    vr360Tour: matchedTour ? formatPublicTourSummary(prefix, matchedTour, lang, defaultScene) : null,
    customAuthoring: {
      suggestedTourKey: matchedTour ? matchedTour.tourPath : `custom/${resolvedUid}`,
      uploadApi: `${prefix}/api/v1/vr360/scenes/upload`,
      addSceneApi: `${prefix}/api/v1/vr360/scenes`
    },
    streetView: {
      available: coordValid,
      embedUrl: coordValid
        ? `https://maps.google.com/maps?layer=c&cbll=${lat.toFixed(6)},${lng.toFixed(6)}&cbp=12,0,0,0,0&output=svembed`
        : null,
      googleEarth3dUrl: coordValid
        ? `https://earth.google.com/web/@${lat.toFixed(6)},${lng.toFixed(6)},45a,450d,35y,0h,60t,0r`
        : null
    },
    archivalMedia: {
      count: archivalFiles.length,
      thumbnailUrl: archivalFiles[0] ? archivalFiles[0].url : null,
      photos: archivalFiles
    }
  };
}

async function generateMissingPlacesSeedSql(rootDir) {
  const catalog = await buildVr360CatalogPayload(rootDir);
  const sqlEsc = (s) => "'" + String(s || "").replace(/'/g, "''") + "'";

  // Luôn xuất idempotent cho toàn bộ 10 tour chưa có mã CSDL-* / extraTargetLinks gốc
  // (kể cả khi đã chạy seed lần 1, chạy lại vẫn cập nhật cap_do = 'point' và giữ nguyên id)
  const seedableTours = VERIFIED_NGHE_AN_TOURS.filter(
    (t) => (!t.csdlUids || t.csdlUids.length === 0) && (!t.extraTargetLinks || t.extraTargetLinks.length === 0)
  );
  const matchedDestIds = [];
  catalog.tours.forEach((t) => {
    (t.targetLinks || []).forEach((lk) => {
      if (lk.targetType === "destination" && lk.targetId && /^\d+$/.test(String(lk.targetId))) {
        matchedDestIds.push(Number(lk.targetId));
      }
    });
  });

  const valuesSql = seedableTours
    .map((t) => {
      const lat = Number.isFinite(Number(t.lat)) ? Number(t.lat).toFixed(6) : "NULL";
      const lng = Number.isFinite(Number(t.lng)) ? Number(t.lng).toFixed(6) : "NULL";
      const addr = `${t.commune || "Nghệ An"}, tỉnh Nghệ An`;
      return `  (${sqlEsc(t.id)}, 'point', 'Điểm tham quan VR360', ${sqlEsc(t.title)}, ${sqlEsc(addr)}, ${lat}, ${lng}, TRUE, TRUE)`;
    })
    .join(",\n");

  const uniqueDestIds = Array.from(new Set(matchedDestIds)).sort((a, b) => a - b);

  return [
    "-- ============================================================================",
    "-- BỘ CÂU LỆNH SQL ĐỒNG BỘ 32 TOUR VR360 VÀO CSDL WEB NGUỒN `du_lich_na`",
    "-- Chuẩn cap_do = 'point' tương thích phuong-tien-dich-vu.ts & quan-tri-xac-thuc-dich-vu.ts",
    "-- Chạy trực tiếp trên database `du_lich_na` (an toàn, idempotent 100%)",
    "-- ============================================================================",
    "BEGIN;",
    "",
    "-- 1. Bổ sung / đồng bộ 10 địa danh có Tour VR360 thực tế vào thuc_the_diem_den (cap_do = 'point')",
    seedableTours.length
      ? `INSERT INTO public.thuc_the_diem_den (\n  ma_thuc_the, cap_do, loai_thuc_the, ten_tieng_viet, dia_chi_hien_hanh, vi_do, kinh_do, has_panorama_360, trang_thai\n) VALUES\n${valuesSql}\nON CONFLICT (ma_thuc_the) DO UPDATE SET\n  cap_do = CASE\n    WHEN public.thuc_the_diem_den.cap_do IN ('zone', 'sub-zone', 'point') THEN public.thuc_the_diem_den.cap_do\n    ELSE 'point'\n  END,\n  has_panorama_360 = TRUE,\n  trang_thai = TRUE,\n  vi_do = COALESCE(public.thuc_the_diem_den.vi_do, EXCLUDED.vi_do),\n  kinh_do = COALESCE(public.thuc_the_diem_den.kinh_do, EXCLUDED.kinh_do);`
      : "-- Tất cả các tour đã có bản ghi tương ứng.",
    "",
    "-- 2. Bật cờ has_panorama_360 = TRUE cho toàn bộ các điểm đến & phân khu đã đối khớp Tour VR360",
    uniqueDestIds.length
      ? `UPDATE public.thuc_the_diem_den\nSET has_panorama_360 = TRUE\nWHERE id IN (${uniqueDestIds.join(", ")});`
      : "",
    "",
    "COMMIT;",
    ""
  ].join("\n");
}

function exportCustomExtensionsBundle(rootDir, baseUrl) {
  const prefix = String(baseUrl || "");
  const store = loadCustomExtensions(rootDir);
  const toursOut = {};
  Object.entries(store.tours || {}).forEach(([k, entry]) => {
    toursOut[k] = {
      ...entry,
      customScenes: (entry.customScenes || []).map((sc) => ({
        ...sc,
        panoramaUrl: sc.panoramaUrl,
        resolvedPanoramaUrl: sc.panoramaUrl && sc.panoramaUrl.startsWith("/") ? `${prefix}${sc.panoramaUrl}` : sc.panoramaUrl
      }))
    };
  });
  return {
    schemaVersion: "1.3",
    exportedAt: new Date().toISOString(),
    sourceOrigin: prefix || null,
    tourCount: Object.keys(toursOut).length,
    tours: toursOut
  };
}

async function importCustomExtensionsBundle(rootDir, bundlePayload) {
  if (!bundlePayload || typeof bundlePayload !== "object" || typeof bundlePayload.tours !== "object") {
    throw new Error("Gói dữ liệu đồng bộ VR360 không hợp lệ (thiếu trường tours).");
  }
  const store = loadCustomExtensions(rootDir);
  let importedScenes = 0;
  let importedHotspots = 0;

  Object.entries(bundlePayload.tours).forEach(([tourKey, incoming]) => {
    if (!isValidTourKey(tourKey) || !incoming) return;
    if (!store.tours[tourKey]) {
      store.tours[tourKey] = {
        tourKey,
        title: incoming.title || "",
        commune: incoming.commune || "",
        csdlUid: incoming.csdlUid || "",
        lat: incoming.lat ?? null,
        lng: incoming.lng ?? null,
        customScenes: [],
        customHotspots: []
      };
    }
    const target = store.tours[tourKey];
    const existingSceneNames = new Set((target.customScenes || []).map((s) => s.name));
    const existingHsIds = new Set((target.customHotspots || []).map((h) => h.id));

    (incoming.customScenes || []).forEach((sc) => {
      if (!sc || !sc.name || existingSceneNames.has(sc.name)) return;
      const panoUrl = sc.panoramaUrl && sc.panoramaUrl.startsWith("/") && bundlePayload.sourceOrigin
        ? `${bundlePayload.sourceOrigin}${sc.panoramaUrl}`
        : sc.panoramaUrl || sc.resolvedPanoramaUrl || sc.absolutePanoramaUrl;
      if (!panoUrl) return;
      target.customScenes.push({
        ...sc,
        panoramaUrl: panoUrl,
        thumbUrl: panoUrl
      });
      existingSceneNames.add(sc.name);
      importedScenes += 1;
    });

    (incoming.customHotspots || []).forEach((hs) => {
      if (!hs || !hs.id || existingHsIds.has(hs.id)) return;
      target.customHotspots.push({
        ...hs,
        ath: normalizeYaw(hs.ath),
        atv: clampPitch(hs.atv)
      });
      existingHsIds.add(hs.id);
      importedHotspots += 1;
    });
  });

  saveCustomExtensions(rootDir, store);
  return {
    importedScenes,
    importedHotspots,
    catalog: await buildVr360CatalogPayload(rootDir)
  };
}

function buildVr360OpenApiSpec(baseUrl) {
  return {
    openapi: "3.0.3",
    info: {
      title: "Nghệ An Smart Heritage & Tourism — VR360 Spatial API (Live PostgreSQL du_lich_na)",
      version: "1.3.0",
      description:
        "REST API & SDK đọc trực tiếp CSDL PostgreSQL du_lich_na, hỗ trợ targetType + targetId + targetTitle + defaultScene phân khu Kim Liên, quy ước i18n null + untranslatedFields, seed cap_do='point' và bật sẵn xác thực cookie admin_session."
    },
    servers: [{ url: baseUrl || "/", description: "VR360 API Server" }],
    paths: {
      "/api/v1/vr360/resolve": {
        get: {
          summary: "Endpoint chính cho Web Nguồn: truy vấn trực tiếp CSDL du_lich_na theo targetType + targetId",
          parameters: [
            { name: "targetType", in: "query", schema: { type: "string", enum: ["destination", "festival", "cultural-event", "artifact"] } },
            { name: "targetId", in: "query", schema: { type: "string" }, example: "46" },
            { name: "targetTitle", in: "query", schema: { type: "string" }, example: "Khu di tích lịch sử Truông Bồn" },
            { name: "scene", in: "query", schema: { type: "string" }, example: "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)" },
            { name: "lang", in: "query", schema: { type: "string", enum: ["vi", "en", "lo"] }, example: "vi" }
          ],
          responses: { "200": { description: "Gói dữ liệu Tour 360° (kèm defaultScene) / Ảnh 360° đơn / Street View / Tư liệu" } }
        }
      },
      "/api/v1/vr360/tours": {
        get: {
          summary: "Danh sách 32+ Tour VR360 (đối khớp trực tiếp CSDL du_lich_na theo targetType, targetId, maThucThe, csdlUid, q, lang)",
          responses: { "200": { description: "Danh sách tour kèm targetLinks live từ du_lich_na" } }
        }
      },
      "/api/v1/vr360/tours/{idOrKey}": {
        get: {
          summary: "Chi tiết cảnh 360°; có thể giới hạn theo targetType + targetId để chỉ trả ảnh của một điểm",
          parameters: [
            { name: "targetType", in: "query", schema: { type: "string", enum: ["destination", "festival", "cultural-event", "artifact"] } },
            { name: "targetId", in: "query", schema: { type: "string" }, example: "46" },
            { name: "targetTitle", in: "query", schema: { type: "string" } },
            { name: "lang", in: "query", schema: { type: "string", enum: ["vi", "en", "lo"] }, example: "vi" }
          ],
          responses: { "200": { description: "Chi tiết cấu trúc cảnh 360°" } }
        }
      },
      "/api/v1/vr360/seed-missing-places.sql": {
        get: {
          summary: "Xuất script SQL bổ sung 10 điểm đến VR360 (cap_do='point') và bật cờ has_panorama_360 trong du_lich_na",
          responses: { "200": { description: "Tệp SQL UTF-8 sẵn sàng thực thi" } }
        }
      },
      "/api/v1/vr360/auth-status": {
        get: {
          summary: "Kiểm tra phiên đăng nhập Admin từ cookie admin_session (SHA-256) trên CSDL du_lich_na (mặc định bật bảo vệ ghi/xóa)",
          responses: { "200": { description: "Trạng thái quyền chỉnh sửa Studio 360°" } }
        }
      }
    }
  };
}

module.exports = {
  VERIFIED_NGHE_AN_TOURS,
  isValidTourKey,
  normalizeYaw,
  clampPitch,
  normalizeCapDo,
  normalizeTargetType,
  loadDuLichNaDatasetIndex,
  loadDuLichNaLiveIndex,
  fetchAndParseVr3dTour,
  getTourPayload,
  fetchVr3dAsset,
  saveUploadedPanoImage,
  addCustomSceneOrHotspot,
  updateVr360Item,
  deleteCustomVr360Item,
  buildVr360CatalogPayload,
  resolveTourByIdentifier,
  formatPublicTourSummary,
  formatPublicTourDetail,
  filterPublicTourDetailForTarget,
  resolveForSourceWeb,
  buildPlaceVr360Package,
  generateMissingPlacesSeedSql,
  exportCustomExtensionsBundle,
  importCustomExtensionsBundle,
  buildVr360OpenApiSpec
};
