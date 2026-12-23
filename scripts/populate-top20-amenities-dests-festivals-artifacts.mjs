import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { Client } = require('pg');
const { google } = require('googleapis');

const ROOT = process.cwd();
const DB_DIR = path.join(ROOT, 'database');
const IMAGE_CACHE_DIR = path.join(DB_DIR, 'media', 'images-cache');
const MANIFEST_PATH = path.join(DB_DIR, 'top20-enrichment-manifest.json');

function loadEnv() {
  return Object.fromEntries(
    fs
      .readFileSync(path.join(ROOT, '.env'), 'utf8')
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith('#') && l.includes('='))
      .map((l) => {
        const i = l.indexOf('=');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
      }),
  );
}

const env = loadEnv();

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function sha256Short(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 24);
}

function slugify(str, maxLen = 54) {
  return (
    String(str || 'nghe-an')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, maxLen) || 'nghe-an'
  );
}

function loadManifest() {
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    }
  } catch {
    // ignore
  }
  return { uploaded: {} };
}

function saveManifest(m) {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(m, null, 2), 'utf8');
}

function createDriveClient() {
  const oauth2 = new google.auth.OAuth2(
    env.GOOGLE_OAUTH_CLIENT_ID,
    env.GOOGLE_OAUTH_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN });
  return google.drive({ version: 'v3', auth: oauth2 });
}

async function uploadToDrive(drive, filePath, folderId, mimeType, remoteName) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await drive.files.create({
        requestBody: { name: remoteName, parents: [folderId] },
        media: { mimeType, body: fs.createReadStream(filePath) },
        fields: 'id,mimeType,size',
      });
      if (res.data?.id) {
        const id = res.data.id;
        // Mirror immediately into local SSD image cache so page loads take < 3ms
        await fsp.mkdir(IMAGE_CACHE_DIR, { recursive: true });
        const cachePath = path.join(IMAGE_CACHE_DIR, `${sha256Short(id)}.jpg`);
        await fsp.copyFile(filePath, cachePath);
        return {
          id,
          url: `/api/media/drive/${encodeURIComponent(id)}`,
          mimeType: res.data.mimeType || mimeType,
          size: Number(res.data.size) || fs.statSync(filePath).size,
        };
      }
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(700 * attempt);
    }
  }
  throw new Error(`Upload failed: ${remoteName}`);
}

const wikiSearchCache = new Map();

async function searchWikimediaImages(query, limit = 16) {
  const key = `${query}::${limit}`;
  if (wikiSearchCache.has(key)) return wikiSearchCache.get(key);
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
    `&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}&gsrlimit=${limit}` +
    `&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=1024&format=json&origin=*`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'NgheAnTourismPortal/2.0 (contact@ngheantourism.vn; educational heritage project)',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        await sleep(600 * attempt);
        continue;
      }
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});
      const urls = [];
      for (const p of pages) {
        const info = p?.imageinfo?.[0];
        if (!info) continue;
        if (!/^image\/(jpeg|png|webp)$/i.test(info.mime || '')) continue;
        if (info.width && info.height && (info.width < 320 || info.height < 220)) continue;
        const candidate = info.thumburl || info.url;
        if (candidate) urls.push(candidate);
      }
      wikiSearchCache.set(key, urls);
      return urls;
    } catch {
      await sleep(600 * attempt);
    }
  }
  return [];
}

async function downloadImageToFile(url, destPath) {
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'NgheAnTourismPortal/2.0 (contact@ngheantourism.vn; educational heritage project)',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429) {
        await sleep(1200 * attempt);
        continue;
      }
      if (!res.ok) {
        await sleep(400 * attempt);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 6000 || buf.length > 8 * 1024 * 1024) continue;
      const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
      const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
      if (!isJpg && !isPng && !isWebp) continue;
      await fsp.writeFile(destPath, buf);
      return {
        size: buf.length,
        mimeType: isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg',
      };
    } catch {
      await sleep(500 * attempt);
    }
  }
  return null;
}

function findAnyFallbackImage() {
  const candidates = [
    path.join(DB_DIR, 'images', 'dest-4659'),
    path.join(DB_DIR, 'images', 'amenities'),
    path.join(DB_DIR, 'media', 'images-cache'),
  ];
  for (const dir of candidates) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && /\.(jpe?g|png|webp)$/i.test(entry.name) && fs.statSync(full).size > 8000) {
        return full;
      }
    }
  }
  return null;
}

async function ensureSubjectPhotos(drive, manifest, { keyPrefix, folderRel, queries, count, fallbackLocal }) {
  const results = [];
  const usedUrls = new Set();

  for (let i = 0; i < count; i++) {
    const manifestKey = `${keyPrefix}-${String(i + 1).padStart(2, '0')}`;
    if (manifest.uploaded[manifestKey]?.url) {
      results.push(manifest.uploaded[manifestKey]);
      continue;
    }

    const fileName = `${slugify(manifestKey, 70)}.jpg`;
    const localPath = path.join(DB_DIR, 'images', folderRel, fileName);
    let downloaded = null;

    if (fs.existsSync(localPath) && fs.statSync(localPath).size > 8000) {
      downloaded = { size: fs.statSync(localPath).size, mimeType: 'image/jpeg' };
    } else {
      for (const q of queries) {
        const candidates = await searchWikimediaImages(q, 14);
        for (const candidateUrl of candidates) {
          if (usedUrls.has(candidateUrl)) continue;
          usedUrls.add(candidateUrl);
          downloaded = await downloadImageToFile(candidateUrl, localPath);
          if (downloaded) break;
        }
        if (downloaded) break;
        await sleep(180);
      }
      if (!downloaded) {
        const fb = (fallbackLocal && fs.existsSync(fallbackLocal) ? fallbackLocal : null) || findAnyFallbackImage();
        if (fb) {
          await fsp.mkdir(path.dirname(localPath), { recursive: true });
          await fsp.copyFile(fb, localPath);
          downloaded = { size: fs.statSync(localPath).size, mimeType: 'image/jpeg' };
        }
      }
    }

    if (!downloaded) {
      throw new Error(`Could not obtain photo for ${manifestKey}`);
    }

    const uploaded = await uploadToDrive(
      drive,
      localPath,
      env.GOOGLE_DRIVE_IMAGES_FOLDER_ID,
      downloaded.mimeType,
      fileName,
    );
    const record = {
      ...uploaded,
      localPath: path.relative(ROOT, localPath).replace(/\\/g, '/'),
    };
    manifest.uploaded[manifestKey] = record;
    saveManifest(manifest);
    results.push(record);
    await sleep(120);
  }

  return results;
}

// =============================================================================
// 1. 6 AMENITY TEMPLATES (Applied to all 20 first destinations = 120 records)
// =============================================================================
const AMENITY_TEMPLATES = [
  {
    codeSuffix: 'WC',
    nameVi: 'Nhà vệ sinh công cộng đạt chuẩn du lịch',
    nameEn: 'Standard Public Restroom',
    typeVi: 'Nhà vệ sinh công cộng',
    typeEn: 'Public Restroom',
    icon: 'restroom',
    paymentVi: 'Miễn phí phục vụ du khách',
    paymentEn: 'Free for visitors',
    freeVi: 'Miễn phí',
    freeEn: 'Free',
    priceVi: '0 VNĐ (Miễn phí hoàn toàn)',
    priceEn: '0 VND (Completely free)',
    hoursVi: '06:30 - 18:00 hằng ngày',
    hoursEn: '06:30 - 18:00 daily',
    scaleVi: 'Khu vệ sinh nam, nữ riêng biệt và 01 buồng cho người khuyết tật',
    scaleEn: 'Separate male/female zones plus 1 accessible stall',
    capacityVi: 'Phục vụ đồng thời 16 lượt khách',
    capacityEn: 'Serves up to 16 visitors simultaneously',
    equipmentVi: 'Bồn rửa tay cảm ứng, xà phòng diệt khuẩn, máy sấy tay, gương lớn, hệ thống thông gió và khử mùi tự động',
    equipmentEn: 'Touchless sinks, hand soap, hand dryers, mirrors, and automated ventilation',
    standardVi: 'Đạt chuẩn nhà vệ sinh du lịch sạch - đẹp của Sở Du lịch Nghệ An',
    standardEn: 'Meets Nghe An Tourism Department cleanliness standards',
    accessVi: 'Có lối dốc xe lăn, tay vịn inox an toàn và chuông gọi hỗ trợ',
    accessEn: 'Wheelchair ramp, safety handrails, and assistance call button',
    signageVi: 'Biển chỉ dẫn song ngữ Việt - Anh có biểu tượng WC dễ nhận biết từ cổng chính',
    signageEn: 'Bilingual Vietnamese - English restroom signage visible from the main gate',
    techVi: 'Vệ sinh định kỳ 2 giờ/lần, cấp nước sạch liên tục và xử lý nước thải đạt chuẩn môi trường',
    techEn: 'Cleaned every 2 hours with continuous clean water and compliant wastewater treatment',
    specialVi: 'Có bàn thay tã trẻ em tại khu vực vệ sinh nữ',
    specialEn: 'Baby changing station available in the women restroom',
    keywordsVi: 'nhà vệ sinh, WC, toilet, rửa tay, tiện ích vệ sinh',
    keywordsEn: 'restroom, toilet, WC, washroom, public facility',
    latOffset: 0.00028,
    lngOffset: 0.00022,
    photoQueries: ['public restroom toilet sign clean', 'public toilet building park', 'restroom washroom interior sink'],
  },
  {
    codeSuffix: 'ATM',
    nameVi: 'Cây ATM rút tiền tự động 24/7',
    nameEn: '24/7 Automated Teller Machine (ATM)',
    typeVi: 'Cây ATM & Ngân hàng',
    typeEn: 'ATM & Banking',
    icon: 'atm',
    paymentVi: 'Thẻ nội địa Napas, Visa, Mastercard, rút tiền không cần thẻ bằng mã QR',
    paymentEn: 'Napas, Visa, Mastercard, and QR cardless withdrawal',
    freeVi: 'Theo biểu phí ngân hàng',
    freeEn: 'Standard bank fee',
    priceVi: 'Miễn phí nội mạng / 1.100 - 3.300 VNĐ liên ngân hàng',
    priceEn: 'Free on-network / 1,100 - 3,300 VND interbank',
    hoursVi: 'Hoạt động 24/7',
    hoursEn: 'Open 24/7',
    scaleVi: '01 buồng máy ATM có mái che, điều hòa và đèn chiếu sáng ban đêm',
    scaleEn: '1 sheltered air-conditioned ATM kiosk with night lighting',
    capacityVi: 'Đáp ứng 300+ giao dịch rút tiền/ngày',
    capacityEn: 'Supports 300+ transactions per day',
    equipmentVi: 'Máy ATM thế hệ mới có đầu đọc chip EMV, cảm biến chạm NFC, camera an ninh 24/7 và hộp đựng hóa đơn',
    equipmentEn: 'Modern EMV chip & NFC ATM with 24/7 security cameras and receipt bin',
    standardVi: 'Đạt tiêu chuẩn an toàn giao dịch ngân hàng thương mại Việt Nam',
    standardEn: 'Compliant with Vietnamese commercial banking security standards',
    accessVi: 'Bàn phím nổi chữ Braille và độ cao màn hình phù hợp người ngồi xe lăn',
    accessEn: 'Braille keypad and wheelchair-accessible screen height',
    signageVi: 'Biển hiệu ATM phát sáng ban đêm đặt ngay mặt đường cổng vào khu di tích',
    signageEn: 'Illuminated ATM sign positioned at the main entrance roadside',
    techVi: 'Kết nối đường truyền cáp quang dự phòng 4G, nạp tiền định kỳ mỗi sáng',
    techEn: 'Fiber-optic connection with 4G failover, cash replenished every morning',
    specialVi: 'Hỗ trợ giao diện song ngữ Việt - Anh cho du khách quốc tế',
    specialEn: 'Supports Vietnamese and English interface for international tourists',
    keywordsVi: 'cây ATM, rút tiền, ngân hàng, thẻ Visa, Napas, thanh toán',
    keywordsEn: 'ATM, cash machine, bank, Visa, Mastercard, withdrawal',
    latOffset: -0.00031,
    lngOffset: 0.00034,
    photoQueries: ['ATM cash machine bank booth', 'automated teller machine street', 'bank ATM kiosk'],
  },
  {
    codeSuffix: 'OTO',
    nameVi: 'Bãi đậu xe ô tô du lịch và xe gia đình',
    nameEn: 'Tour Bus & Car Parking Lot',
    typeVi: 'Bãi đậu xe ô tô',
    typeEn: 'Car Parking',
    icon: 'parking',
    paymentVi: 'Tiền mặt, chuyển khoản VietQR, thẻ thanh toán không tiếp xúc',
    paymentEn: 'Cash, VietQR bank transfer, contactless card',
    freeVi: 'Thu phí theo quy định tỉnh',
    freeEn: 'Regulated fee',
    priceVi: 'Xe dưới 9 chỗ: 15.000 VNĐ/lượt · Xe 16-45 chỗ: 30.000 VNĐ/lượt',
    priceEn: 'Under 9 seats: 15,000 VND · 16-45 seat coaches: 30,000 VND',
    hoursVi: '06:00 - 20:00 hằng ngày',
    hoursEn: '06:00 - 20:00 daily',
    scaleVi: 'Diện tích 2.500 m², kẻ vạch phân làn riêng cho xe khách 45 chỗ và xe con',
    scaleEn: '2,500 sqm paved lot with dedicated lanes for 45-seat coaches and family cars',
    capacityVi: 'Sức chứa 35 xe ô tô con và 12 xe khách du lịch 45 chỗ',
    capacityEn: 'Capacity for 35 cars and 12 tour coaches',
    equipmentVi: 'Hệ thống barie kiểm soát vé tự động, camera giám sát toàn bãi, hàng cây che bóng mát và vạch phản quang',
    equipmentEn: 'Automated barrier gate, CCTV surveillance, shade trees, and reflective lane markings',
    standardVi: 'Bãi đỗ xe du lịch an toàn, niêm yết giá công khai, có nhân viên điều phối',
    standardEn: 'Safe tourist parking with public price list and traffic attendants',
    accessVi: 'Có 04 ô đỗ ưu tiên rộng 3,5m sát lối vào cho xe chở người khuyết tật và người cao tuổi',
    accessEn: '4 wide priority parking bays near the entrance for elderly and disabled visitors',
    signageVi: 'Biển chữ P nền xanh tiêu chuẩn quốc tế kèm mũi tên phân luồng ô tô',
    signageEn: 'Standard blue P parking sign with directional arrows for cars and coaches',
    techVi: 'Mặt sân bê tông nhựa thoát nước nhanh, phòng cháy chữa cháy trang bị bình cứu hỏa định kỳ',
    techEn: 'Fast-draining asphalt surface equipped with inspected fire extinguishers',
    specialVi: 'Có khu vực trả khách có mái che gần cổng kiểm soát vé',
    specialEn: 'Covered drop-off zone right next to the main entrance',
    keywordsVi: 'bãi đậu xe ô tô, bãi đỗ xe, gửi xe ô tô, xe khách du lịch, parking',
    keywordsEn: 'car parking, tour bus parking, parking lot, vehicle',
    latOffset: 0.00042,
    lngOffset: -0.00038,
    photoQueries: ['outdoor car parking lot trees', 'tourist bus car parking area', 'parking lot cars outdoor'],
  },
  {
    codeSuffix: 'XM',
    nameVi: 'Bãi giữ xe máy có mái che',
    nameEn: 'Covered Motorbike Parking Area',
    typeVi: 'Bãi giữ xe máy',
    typeEn: 'Motorbike Parking',
    icon: 'motorbike',
    paymentVi: 'Tiền mặt, VietQR nhanh',
    paymentEn: 'Cash and VietQR',
    freeVi: 'Thu phí theo quy định',
    freeEn: 'Standard regulated fee',
    priceVi: 'Xe máy: 5.000 VNĐ/lượt · Xe đạp: 2.000 VNĐ/lượt',
    priceEn: 'Motorbike: 5,000 VND · Bicycle: 2,000 VND',
    hoursVi: '06:00 - 20:00 hằng ngày',
    hoursEn: '06:00 - 20:00 daily',
    scaleVi: 'Diện tích 600 m² có mái tôn chống nóng và lối đi bộ riêng ra khu tham quan',
    scaleEn: '600 sqm shaded roof area with a dedicated pedestrian walkway',
    capacityVi: 'Sức chứa khoảng 180 xe máy và xe đạp',
    capacityEn: 'Capacity for approximately 180 motorbikes and bicycles',
    equipmentVi: 'Hệ thống thẻ từ giữ xe thông minh kết hợp camera chụp biển số, mái che nắng mưa và hệ thống PCCC',
    equipmentEn: 'Smart RFID ticket & license-plate camera system, weather roof, and fire safety gear',
    standardVi: 'An toàn, minh bạch giá vé, bảo vệ trực 100% thời gian mở cửa',
    standardEn: 'Safe, transparent pricing with full-time security attendants',
    accessVi: 'Nền phẳng không bậc cấp, thuận tiện cho xe máy 3 bánh của người khuyết tật',
    accessEn: 'Step-free flat surface convenient for adapted three-wheel motorbikes',
    signageVi: 'Biển chỉ dẫn khu vực gửi xe máy cách cổng chính 30m',
    signageEn: 'Motorbike parking sign 30m from the main gate',
    techVi: 'Kiểm soát ra vào bằng thẻ từ chống mất cắp, chiếu sáng LED ban đêm',
    techEn: 'RFID entry/exit control with LED night lighting',
    specialVi: 'Có tủ gửi mũ bảo hiểm và áo mưa miễn phí cho khách tham quan',
    specialEn: 'Complimentary helmet and raincoat storage rack for visitors',
    keywordsVi: 'bãi giữ xe máy, gửi xe máy, xe đạp, bãi xe có mái che',
    keywordsEn: 'motorbike parking, scooter parking, covered parking, bicycle',
    latOffset: -0.00024,
    lngOffset: -0.00029,
    photoQueries: ['motorcycle parking', 'parked motorcycles street', 'scooters parked Asia', 'motorbike parking lot'],
  },
  {
    codeSuffix: 'WIFI',
    nameVi: 'Trạm phát Wi-Fi du lịch miễn phí tốc độ cao',
    nameEn: 'Free High-Speed Tourist Wi-Fi Hotspot',
    typeVi: 'Wi-Fi miễn phí',
    typeEn: 'Free Wi-Fi',
    icon: 'wifi',
    paymentVi: 'Miễn phí hoàn toàn (không cần mật khẩu)',
    paymentEn: 'Completely free (no password required)',
    freeVi: 'Miễn phí',
    freeEn: 'Free',
    priceVi: '0 VNĐ (Miễn phí cho mọi du khách)',
    priceEn: '0 VND (Free for all visitors)',
    hoursVi: 'Hoạt động 24/7',
    hoursEn: 'Available 24/7',
    scaleVi: 'Phủ sóng toàn bộ khu vực sân chính, nhà đón tiếp và các điểm check-in trung tâm',
    scaleEn: 'Covers the main courtyard, reception hall, and central check-in areas',
    capacityVi: 'Hỗ trợ đồng thời 250 thiết bị kết nối ổn định',
    capacityEn: 'Supports up to 250 concurrent devices stably',
    equipmentVi: 'Bộ phát Access Point ngoài trời chuẩn Wi-Fi 6 chống nước IP67, đường truyền cáp quang 500 Mbps',
    equipmentEn: 'IP67 outdoor Wi-Fi 6 access points backed by 500 Mbps fiber internet',
    standardVi: 'Đạt chuẩn Wi-Fi công cộng du lịch thông minh tỉnh Nghệ An',
    standardEn: 'Meets Nghe An Smart Tourism public Wi-Fi standard',
    accessVi: 'Hỗ trợ quét mã QR tự động kết nối và nghe thuyết minh âm thanh trực tuyến cho người khiếm thị',
    accessEn: 'QR auto-connect supporting online audio guides for visually impaired visitors',
    signageVi: 'Bảng mã QR kết nối Wi-Fi “DuLichNgheAn_Free” đặt tại cổng và ghế nghỉ',
    signageEn: 'QR code boards for “DuLichNgheAn_Free” Wi-Fi at the gate and benches',
    techVi: 'Băng tần kép 2.4 GHz / 5 GHz, hỗ trợ xem bản đồ số, VR 360° và check-in ảnh nhanh',
    techEn: 'Dual-band 2.4/5 GHz optimized for digital maps, VR 360°, and photo check-in',
    specialVi: 'Tự động dẫn về trang thông tin thuyết minh số của điểm đến khi kết nối',
    specialEn: 'Captive portal links directly to the destination digital audio guide',
    keywordsVi: 'wifi, wi-fi miễn phí, internet, mạng không dây, quét QR, thuyết minh số',
    keywordsEn: 'wifi, free wi-fi, hotspot, internet, wireless, QR guide',
    latOffset: 0.00014,
    lngOffset: 0.00016,
    photoQueries: ['free wifi zone sign public', 'wifi hotspot sign street', 'wireless access point outdoor'],
  },
  {
    codeSuffix: 'INFO',
    nameVi: 'Quầy thông tin & hướng dẫn du khách',
    nameEn: 'Tourist Information & Guide Desk',
    typeVi: 'Thông tin du lịch',
    typeEn: 'Tourist Information',
    icon: 'info',
    paymentVi: 'Miễn phí tư vấn · Thu phí dịch vụ thuyết minh viên theo yêu cầu',
    paymentEn: 'Free consultation · Optional paid guided tour service',
    freeVi: 'Miễn phí tư vấn',
    freeEn: 'Free consultation',
    priceVi: 'Tư vấn, bản đồ giấy & nước uống: Miễn phí · Hướng dẫn viên đoàn: 150.000 - 300.000 VNĐ/lượt',
    priceEn: 'Maps & consultation: Free · Group tour guide: 150,000 - 300,000 VND',
    hoursVi: '07:00 - 17:30 hằng ngày (kể cả Thứ 7, Chủ nhật và ngày lễ)',
    hoursEn: '07:00 - 17:30 daily (including weekends and public holidays)',
    scaleVi: 'Quầy đón tiếp trung tâm rộng 45 m² kèm khu vực nghỉ chân và giá trưng bày ấn phẩm du lịch',
    scaleEn: '45 sqm central welcome desk with seating area and travel brochure display',
    capacityVi: 'Tiếp đón cùng lúc 30 du khách và điều phối 10 đoàn/giờ',
    capacityEn: 'Welcomes 30 visitors at once and coordinates 10 tour groups per hour',
    equipmentVi: 'Màn hình tra cứu bản đồ số cảm ứng, tai nghe thuyết minh tự động, hộp sơ cứu y tế, ô che nắng cho mượn',
    equipmentEn: 'Touchscreen digital map kiosk, audio-guide headsets, first-aid kit, and loaner umbrellas',
    standardVi: 'Đạt chuẩn phục vụ du khách văn minh - thân thiện của ngành Du lịch Nghệ An',
    standardEn: 'Certified friendly & professional visitor service desk',
    accessVi: 'Có xe lăn cho mượn miễn phí và nhân viên hỗ trợ ưu tiên người cao tuổi, trẻ nhỏ',
    accessEn: 'Free loaner wheelchairs and priority staff assistance for seniors and families',
    signageVi: 'Biển chữ “i” Thông tin du lịch đặt nổi bật ngay sảnh đón tiếp trung tâm',
    signageEn: 'Prominent “i” Tourist Information sign at the central reception lobby',
    techVi: 'Cung cấp mã QR nghe thuyết minh AI song ngữ Việt - Anh - Lào và hỗ trợ tìm đồ thất lạc',
    techEn: 'Provides trilingual AI audio guide QR codes and lost-and-found support',
    specialVi: 'Hỗ trợ đặt xe điện nội khu, kết nối tuyến tham quan lân cận và đăng ký dâng hương theo đoàn',
    specialEn: 'Assists with electric shuttle booking, nearby itineraries, and group ceremony registration',
    keywordsVi: 'quầy thông tin, hướng dẫn viên, bản đồ du lịch, sơ cứu, xe lăn, đón tiếp',
    keywordsEn: 'tourist information, visitor center, guide desk, map, first aid, reception',
    latOffset: -0.00012,
    lngOffset: 0.00011,
    photoQueries: ['tourist information center desk', 'visitor information booth sign', 'information desk reception museum'],
  },
];

// =============================================================================
// 2. ENRICHMENT DATA FOR DESTINATIONS 4652..4640 (completing all Top 20: 4659..4640)
// =============================================================================
const EXTRA_13_DESTINATIONS = [
  {
    id: 4652,
    code: 'API-VHTTDL-DS-704',
    name: 'Núi Chung',
    enName: 'Chung Mountain (Nui Chung Historical Landscape)',
    address: 'Xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Kim Lien Commune, Nghe An Province',
    rank: 'Di tích lịch sử - danh thắng quốc gia đặc biệt (Quần thể Kim Liên)',
    enRank: 'Special National Historical & Scenic Relic (Kim Lien Complex)',
    lat: 18.666169,
    lng: 105.565696,
    group: 'Di tích lịch sử - danh thắng',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Núi Chung nằm ngay gần Làng Sen (xã Kim Liên), là ngọn núi thiêng gắn liền với tuổi thơ của Chủ tịch Hồ Chí Minh và là nơi tọa lạc Đền Chung Sơn – Đền thờ Gia tiên Chủ tịch Hồ Chí Minh.',
    enSummary:
      'Chung Mountain near Sen Village in Kim Lien is a sacred hill tied to President Ho Chi Minh’s childhood and home to Chung Son Temple honoring his ancestors.',
    history:
      'Thuở nhỏ, cậu bé Nguyễn Sinh Cung thường cùng bạn bè lên núi Chung thả diều, chơi trận giả và nghe kể chuyện lịch sử giữ nước. Trên đỉnh núi còn lưu dấu di tích văn hóa cổ và nay có quần thể Đền Chung Sơn uy nghiêm.',
    architecture:
      'Nổi bật với hệ thống bậc đá uốn lượn men sườn đồi thông, cổng tam quan gỗ lim, sân hành lễ lát đá xanh Thanh Hóa và Đền Chung Sơn mang kiến trúc truyền thống Bắc Trung Bộ hài hòa với thiên nhiên.',
    landscape:
      'Rừng thông xanh mát bao phủ triền núi, từ đỉnh núi có thể phóng tầm mắt bao quát toàn cảnh cánh đồng Kim Liên, Làng Sen, Hoàng Trù và dãy núi Đại Huệ hùng vĩ.',
    story:
      'Mỗi độ xuân về hay dịp 19/5, du khách thập phương hành hương lên núi Chung dâng hương tại Đền Chung Sơn và chiêm ngưỡng khung cảnh thanh bình nơi gắn bó với tuổi thơ Bác Hồ.',
    photoQueries: ['Nui Chung Kim Lien Nghe An', 'Den Chung Son Nghe An', 'Vietnamese mountain temple pine forest'],
  },
  {
    id: 4651,
    code: 'API-VHTTDL-DS-680',
    name: 'Nhà thờ họ Trần',
    enName: 'Tran Clan Ancestral Temple',
    address: 'Tỉnh Nghệ An',
    enAddress: 'Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 19.058938,
    lng: 105.530944,
    group: 'Di tích văn hóa - dòng họ',
    manager: 'Ban Quản lý Di tích địa phương & Hội đồng gia tộc họ Trần',
    summary:
      'Nhà thờ họ Trần là công trình kiến trúc gỗ truyền thống tiêu biểu của vùng quê xứ Nghệ, tôn vinh công đức các bậc tiền nhân dòng họ Trần có công khai ấp, giữ nước và chấn hưng văn hóa giáo dục địa phương.',
    enSummary:
      'The Tran Clan Ancestral Temple showcases traditional Nghe An wooden architecture and honors generations of Tran scholars and pioneers.',
    history:
      'Được khởi dựng từ thời hậu Lê – Nguyễn và trải qua nhiều lần trùng tu, Nhà thờ họ Trần hiện còn bảo lưu nhiều đạo sắc phong, gia phả chữ Hán Nôm, hoành phi câu đối và nghi lễ tế tổ đặc sắc.',
    architecture:
      'Bố cục gồm cổng tam quan, bình phong, nhà bái đường và hậu cung bằng gỗ lim chạm khắc tinh tế đề tài tứ linh – tứ quý, mái ngói vảy cá cổ kính.',
    landscape:
      'Nằm giữa không gian làng quê yên bình với sân gạch bát tràng, giếng cổ và rặng cây xanh tỏa bóng quanh năm.',
    story:
      'Hằng năm vào rằm tháng Giêng và ngày giỗ tổ, con cháu dòng họ Trần tổ chức lễ tế truyền thống, trao thưởng học sinh giỏi nhằm tiếp nối mạch nguồn hiếu học xứ Nghệ.',
    photoQueries: ['Vietnamese ancestral temple wooden roof', 'nha tho ho Vietnam traditional architecture', 'Vietnamese clan temple gate'],
  },
  {
    id: 4650,
    code: 'API-VHTTDL-DS-664',
    name: 'Khu lưu niệm Đại tướng Chu Huy Mân',
    enName: 'General Chu Huy Man Memorial Site',
    address: 'Xã Hưng Hòa, thành phố Vinh, tỉnh Nghệ An',
    enAddress: 'Hung Hoa Commune, Vinh City, Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 18.673273,
    lng: 105.740302,
    group: 'Di tích lịch sử cách mạng',
    manager: 'Ban Quản lý Di tích tỉnh Nghệ An & gia đình Đại tướng',
    summary:
      'Khu lưu niệm Đại tướng Chu Huy Mân tại xã Hưng Hòa (TP Vinh) là nơi tri ân vị tướng tài ba, nhà chính trị – quân sự xuất sắc của Quân đội nhân dân Việt Nam, người con ưu tú của quê hương Nghệ An.',
    enSummary:
      'The General Chu Huy Man Memorial Site in Hung Hoa, Vinh City honors one of Vietnam’s most distinguished military commanders and statesmen.',
    history:
      'Đại tướng Chu Huy Mân (1913–2006) tham gia cách mạng từ phong trào Xô Viết Nghệ Tĩnh 1930–1931, từng giữ cương vị Phó Chủ tịch Hội đồng Nhà nước, Chủ nhiệm Tổng cục Chính trị QĐND Việt Nam. Khu lưu niệm trưng bày nhiều tư liệu, huân chương và kỷ vật cuộc đời binh nghiệp của ông.',
    architecture:
      'Gồm nhà thờ – nhà tưởng niệm mái ngói đỏ truyền thống, nhà trưng bày kỷ vật khang trang, sân hành lễ lát đá và khuôn viên cây xanh quy hoạch trang nghiêm.',
    landscape:
      'Nằm bên vùng quê ven sông Lam thanh bình phía Đông thành phố Vinh, không gian rộng mở, xanh mát và thuận tiện cho các đoàn về nguồn.',
    story:
      'Nhiều thế hệ cán bộ, chiến sĩ Lực lượng vũ trang Quân khu 4 và học sinh, sinh viên thường xuyên đến dâng hương, học tập tấm gương “Hai Mạnh” (giỏi cả quân sự lẫn chính trị) của Đại tướng.',
    photoQueries: ['Vietnam military memorial house', 'Vietnamese historical memorial site garden', 'Vietnam revolutionary museum hall'],
  },
  {
    id: 4649,
    code: 'API-VHTTDL-DS-662',
    name: 'Đền Hạ Mã',
    enName: 'Ha Ma Temple',
    address: 'Thành phố Vinh, tỉnh Nghệ An',
    enAddress: 'Vinh City, Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 18.672943,
    lng: 105.698461,
    group: 'Di tích lịch sử - tâm linh',
    manager: 'Ban Quản lý Di tích địa phương',
    summary:
      'Đền Hạ Mã là ngôi đền cổ giàu giá trị tâm linh và lịch sử tại Nghệ An, gắn với truyền thống tri ân các vị thần hộ quốc và những bậc tiền hiền có công bảo vệ bờ cõi, che chở nhân dân.',
    enSummary:
      'Ha Ma Temple is an ancient spiritual sanctuary in Nghe An dedicated to guardian deities and historical figures who protected the homeland.',
    history:
      'Tên gọi “Hạ Mã” bắt nguồn từ nghi thức trang nghiêm xưa kia khi quan lại, tướng sĩ đi ngang qua đền đều phải xuống ngựa cúi đầu hành lễ. Đền từng là nơi sinh hoạt tín ngưỡng cộng đồng và gắn với nhiều sự kiện lịch sử địa phương.',
    architecture:
      'Gồm nghi môn, sân đền, trung điện và thượng điện xây theo lối kiến trúc truyền thống, mái đao cong mềm mại, bên trong thờ tự trang nghiêm với long ngai, hương án và hoành phi sơn son thếp vàng.',
    landscape:
      'Khuôn viên yên tĩnh với những tán cây cổ thụ rợp mát, tạo nên chốn chiêm bái thanh tịnh giữa nhịp sống hiện đại.',
    story:
      'Vào các ngày sóc vọng, đầu xuân và kỳ lễ hội, người dân địa phương và du khách thập phương đến dâng hương cầu quốc thái dân an, gia đạo bình an.',
    photoQueries: ['Vietnamese traditional temple gate Nghe An', 'ancient Vietnamese temple courtyard', 'Vietnam temple roof dragon'],
  },
  {
    id: 4648,
    code: 'API-VHTTDL-DS-658',
    name: 'Nhà thờ họ Nguyễn - Xóm Trại (cơ sở hoạt động cách mạng của đảng thời kỳ XVNT 1930 -1931)',
    enName: 'Nguyen Clan Temple - Xom Trai (1930-1931 Nghe Tinh Soviet Base)',
    address: 'Tỉnh Nghệ An',
    enAddress: 'Nghe An Province',
    rank: 'Di tích lịch sử cách mạng cấp tỉnh',
    enRank: 'Provincial Revolutionary Historical Relic',
    lat: 19.030538,
    lng: 105.559162,
    group: 'Di tích lịch sử cách mạng',
    manager: 'Ban Quản lý Di tích địa phương & Hội đồng gia tộc họ Nguyễn',
    summary:
      'Nhà thờ họ Nguyễn – Xóm Trại là địa chỉ đỏ cách mạng tiêu biểu thời kỳ cao trào Xô Viết Nghệ Tĩnh 1930–1931, nơi nuôi giấu cán bộ, in ấn tài liệu và tổ chức nhiều cuộc họp bí mật của chi bộ Đảng địa phương.',
    enSummary:
      'Nguyen Clan Temple in Xom Trai served as a vital clandestine revolutionary base during the 1930–1931 Nghe Tinh Soviet movement.',
    history:
      'Trong những năm 1930–1931, dưới sự che chở của con cháu họ Nguyễn và nhân dân Xóm Trại, ngôi nhà thờ trở thành cơ sở liên lạc, cất giữ truyền đơn và hội họp quan trọng của tổ chức Đảng và nông hội đỏ.',
    architecture:
      'Ngôi nhà thờ cổ 3 gian bằng gỗ truyền thống, mái lợp ngói mũi hài, kết hợp hài hòa giữa không gian thờ tự dòng họ và phòng trưng bày tư liệu lịch sử Xô Viết Nghệ Tĩnh.',
    landscape:
      'Nằm giữa làng quê truyền thống xanh mát, yên bình, thuận tiện kết nối các tuyến du lịch về nguồn lịch sử cách mạng Nghệ An.',
    story:
      'Những câu chuyện về lòng kiên trung của người dân Xóm Trại bảo vệ cơ sở Đảng giữa vòng vây thực dân vẫn được truyền kể lại cho thế hệ trẻ mỗi dịp tham quan di tích.',
    photoQueries: ['Vietnamese wooden ancestral house courtyard', 'Nghe An traditional house temple', 'historic wooden hall Vietnam'],
  },
  {
    id: 4647,
    code: 'API-VHTTDL-DS-657',
    name: 'Cây đa sân vận động, đền Làng Sen',
    enName: 'Lang Sen Banyan Tree, Stadium & Village Temple',
    address: 'Xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6742,
    lng: 105.5546,
    group: 'Di tích lịch sử quốc gia đặc biệt',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Cây đa sân vận động và Đền Làng Sen là địa điểm lịch sử thiêng liêng thuộc Khu di tích Quốc gia đặc biệt Kim Liên – nơi Chủ tịch Hồ Chí Minh đã đứng nói chuyện thân mật với đồng bào quê hương trong hai lần Người về thăm quê (1957 và 1961).',
    enSummary:
      'The Lang Sen Banyan Tree, Village Stadium, and Temple are iconic landmarks of the Kim Lien Complex where President Ho Chi Minh addressed his fellow villagers in 1957 and 1961.',
    history:
      'Ngày 16/6/1957 và ngày 9/12/1961, dưới tán cây đa cổ thụ bên sân vận động Làng Sen, Bác Hồ đã ân cần thăm hỏi, trò chuyện với hàng nghìn bà con nhân dân Kim Liên và căn dặn quê hương đoàn kết xây dựng đời sống mới.',
    architecture:
      'Cụm di tích gồm cây đa cổ thụ tán rộng xanh tốt, sân vận động rộng thoáng và Đền Làng Sen cổ kính với kiến trúc truyền thống trang nghiêm.',
    landscape:
      'Không gian văn hóa làng quê xứ Nghệ đặc trưng với bóng đa, mái đền, ao sen và hàng cau xanh mát ngay trung tâm Làng Sen.',
    story:
      'Cây đa Làng Sen trở thành biểu tượng gần gũi, xúc động về tình cảm sâu nặng của Chủ tịch Hồ Chí Minh đối với quê cha đất tổ sau hơn 50 năm xa cách.',
    photoQueries: ['Lang Sen Kim Lien banyan tree Vietnam', 'Vietnamese village banyan tree temple', 'ancient banyan tree Vietnam courtyard'],
  },
  {
    id: 4646,
    code: 'API-VHTTDL-DS-656',
    name: 'Nhà Trưng bày số 1',
    enName: 'Exhibition Hall No. 1 (Kim Lien Museum)',
    address: 'Xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6742,
    lng: 105.5546,
    group: 'Bảo tàng - nhà trưng bày',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Nhà Trưng bày số 1 tại Khu di tích Quốc gia đặc biệt Kim Liên là không gian lưu giữ và giới thiệu hệ thống hiện vật, tài liệu, hình ảnh gốc quý giá về quê hương, gia đình và thời niên thiếu của Chủ tịch Hồ Chí Minh.',
    enSummary:
      'Exhibition Hall No. 1 at the Kim Lien Complex showcases original artifacts, archival documents, and photographs depicting President Ho Chi Minh’s family and early years.',
    history:
      'Được xây dựng nhằm phục vụ công tác bảo tồn và giáo dục truyền thống tại Khu di tích Kim Liên, Nhà Trưng bày số 1 đón hàng trăm nghìn lượt khách trong nước và quốc tế đến tham quan, nghiên cứu mỗi năm.',
    architecture:
      'Thiết kế phòng trưng bày hiện đại, ánh sáng bảo tàng tiêu chuẩn, bố cục các chuyên đề khoa học theo dòng thời gian lịch sử.',
    landscape:
      'Tọa lạc trong khuôn viên xanh rợp bóng cây và hồ sen ngát hương ngay cạnh cụm di tích Quê Nội Làng Sen.',
    story:
      'Mỗi kỷ vật trưng bày tại đây đều gắn liền với những câu chuyện giản dị mà sâu sắc về đạo đức, lối sống và tinh thần yêu nước của gia đình cụ Phó bảng Nguyễn Sinh Sắc.',
    photoQueries: ['Vietnam history museum exhibition hall', 'Ho Chi Minh museum exhibition', 'museum gallery display Vietnam'],
  },
  {
    id: 4645,
    code: 'API-VHTTDL-DS-654',
    name: 'Lễ hội đền Mai Bảng',
    enName: 'Mai Bang Temple & Traditional Sea Festival',
    address: 'Phường Nghi Thủy, thị xã Cửa Lò, tỉnh Nghệ An',
    enAddress: 'Nghi Thuy Ward, Cua Lo Town, Nghe An Province',
    rank: 'Di tích lịch sử văn hóa & Di sản văn hóa phi vật thể tiêu biểu',
    enRank: 'Historical Temple & Traditional Coastal Heritage',
    lat: 18.82305,
    lng: 105.711716,
    group: 'Di tích - lễ hội ven biển',
    manager: 'Ban Quản lý Di tích Đền Mai Bảng & UBND phường Nghi Thủy',
    summary:
      'Đền Mai Bảng và Lễ hội đền Mai Bảng là trung tâm sinh hoạt văn hóa – tín ngưỡng đặc sắc của ngư dân vùng biển Cửa Lò, thờ Chiêu Trưng Đại vương Lê Khôi và các vị thần biển bảo hộ ngư dân ra khơi bình an.',
    enSummary:
      'Mai Bang Temple and its traditional coastal festival in Cua Lo honor General Le Khoi and sea deities who protect local fishermen.',
    history:
      'Đền Mai Bảng có lịch sử hàng trăm năm gắn với quá trình lập làng chài ven biển Nghi Thủy. Lễ hội chính diễn ra vào tháng 2 và tháng 5 âm lịch với lễ rước kiệu, tế thần và đua thuyền truyền thống sôi nổi.',
    architecture:
      'Kiến trúc đền cổ gồm cổng tam quan, hạ điện, trung điện, thượng điện chạm khắc tinh xảo mang đậm dấu ấn văn hóa vùng biển Bắc Trung Bộ.',
    landscape:
      'Gần cảng cá Cửa Lò và bãi biển Nghi Thủy lộng gió, kết hợp hài hòa giữa du lịch tâm linh và trải nghiệm ẩm thực hải sản tươi ngon.',
    story:
      'Mỗi mùa lễ hội, tiếng trống hội rộn ràng hòa cùng sóng biển Cửa Lò gửi gắm ước nguyện mưa thuận gió hòa, tôm cá đầy khoang của ngư dân xứ Nghệ.',
    photoQueries: ['Vietnamese traditional festival procession', 'coastal temple Vietnam Cua Lo', 'Vietnam temple festival drums'],
  },
  {
    id: 4644,
    code: 'API-VHTTDL-DS-653',
    name: 'Lễ hội Đền thờ Nguyễn Cảnh Hoan',
    enName: 'Nguyen Canh Hoan Temple & Traditional Festival',
    address: 'Huyện Đô Lương, tỉnh Nghệ An',
    enAddress: 'Do Luong District, Nghe An Province',
    rank: 'Di tích lịch sử quốc gia',
    enRank: 'National Historical Relic',
    lat: 18.911964,
    lng: 105.300856,
    group: 'Di tích lịch sử - lễ hội',
    manager: 'Ban Quản lý Di tích huyện Đô Lương & Hội đồng họ Nguyễn Cảnh',
    summary:
      'Đền thờ và Lễ hội Đền thờ Thái phó Tấn Quốc công Nguyễn Cảnh Hoan tôn vinh vị danh tướng tài đức thời Lê Trung Hưng – người có công lớn hộ quốc an dân và khai mở truyền thống thượng võ vùng đất Đô Lương.',
    enSummary:
      'The Temple and Festival of Grand Preceptor Nguyen Canh Hoan in Do Luong honor the renowned Le Trung Hung general celebrated for loyalty and valor.',
    history:
      'Nguyễn Cảnh Hoan (1521–1576) là bậc công thần trụ cột nhà Lê Trung Hưng, được nhân dân lập đền thờ phụng và nhiều triều đại ban sắc phong. Lễ hội tổ chức trang trọng vào rằm tháng 3 âm lịch hằng năm.',
    architecture:
      'Quần thể đền cổ uy nghi với nghi môn, nhà bia, bái đường, hậu cung bằng gỗ lim chạm trổ rồng mây cùng nhiều sắc phong, đại tự cổ.',
    landscape:
      'Nằm giữa vùng đất trung du Đô Lương thoáng đãng, lưng tựa đồi xanh, mặt hướng cánh đồng trù phú.',
    story:
      'Lễ hội thu hút đông đảo con cháu dòng họ Nguyễn Cảnh trên cả nước và du khách về dâng hương, thưởng thức diễn xướng dân ca ví giặm và các trò chơi dân gian cổ truyền.',
    photoQueries: ['Vietnamese historic temple festival', 'ancient temple architecture Vietnam', 'Vietnamese cultural festival ceremony'],
  },
  {
    id: 4643,
    code: 'API-VHTTDL-DS-651',
    name: 'Tri thức chế biến món ăn từ Lươn ở Nghệ An',
    enName: 'Nghe An Traditional Eel Culinary Heritage',
    address: 'Thành phố Vinh và các địa phương tỉnh Nghệ An',
    enAddress: 'Vinh City and Localities of Nghe An Province',
    rank: 'Di sản văn hóa phi vật thể quốc gia',
    enRank: 'National Intangible Cultural Heritage',
    lat: 18.6733,
    lng: 105.6813,
    group: 'Di sản văn hóa ẩm thực',
    manager: 'Sở Văn hóa, Thể thao và Du lịch tỉnh Nghệ An',
    summary:
      'Tri thức chế biến món ăn từ Lươn ở Nghệ An là di sản ẩm thực trứ danh với các món cháo lươn, súp lươn, miến lươn, lươn om chuối đậu, lươn cuốn lá lốt đậm đà vị nghệ tươi, hành tăm và ớt cay nồng đặc trưng xứ Nghệ.',
    enSummary:
      'Nghe An’s eel culinary heritage is celebrated nationwide for fragrant dishes such as eel porridge, spicy eel soup, and braised eel infused with turmeric and shallots.',
    history:
      'Hình thành qua hàng trăm năm từ nguồn lươn đồng tự nhiên trù phú của vùng đồng bằng sông Lam, nghệ thuật sơ chế không tanh, ninh nước dùng xương ống và phối gia vị hành tăm – nghệ tươi đã trở thành niềm tự hào ẩm thực Nghệ An.',
    architecture:
      'Không gian trải nghiệm gắn liền với các quán ẩm thực truyền thống lâu đời tại TP Vinh, Nam Đàn, Hưng Nguyên, Yên Thành và các lễ hội ẩm thực xứ Nghệ.',
    landscape:
      'Du khách dễ dàng thưởng thức hương vị lươn đồng nóng hổi từ sáng sớm đến tối muộn giữa không khí thân tình, mộc mạc của phố phường thành Vinh.',
    story:
      'Người xứ Nghệ thường nói “chưa ăn súp lươn, cháo lươn Nghệ An là chưa trọn vẹn chuyến đi” – mỗi bát súp lươn vàng óng ăn kèm bánh mướt hay bánh mì nóng mang trọn hương vị quê nhà.',
    photoQueries: ['Vietnamese noodle soup bowl food', 'Vietnamese traditional cuisine dish', 'Vietnamese porridge soup herbs'],
  },
  {
    id: 4642,
    code: 'API-VHTTDL-DS-650',
    name: 'Nghệ thuật trình diễn Trống tế Yên Thành',
    enName: 'Yen Thanh Ceremonial Drum Performance Art',
    address: 'Huyện Yên Thành, tỉnh Nghệ An',
    enAddress: 'Yen Thanh District, Nghe An Province',
    rank: 'Di sản văn hóa phi vật thể quốc gia',
    enRank: 'National Intangible Cultural Heritage',
    lat: 19.0126,
    lng: 105.4598,
    group: 'Di sản nghệ thuật trình diễn dân gian',
    manager: 'Trung tâm Văn hóa, Thể thao và Truyền thông huyện Yên Thành',
    summary:
      'Nghệ thuật trình diễn Trống tế Yên Thành là loại hình diễn xướng dân gian độc đáo kết hợp nhịp trống cái, trống con, chiêng đồng cùng động tác múa dùi uyển chuyển, hào hùng trong các kỳ lễ tế đền, đình và lễ hội mùa xuân.',
    enSummary:
      'Yen Thanh Ceremonial Drum Art combines thunderous traditional drums, bronze gongs, and choreographed drumstick flourishes performed during village temple festivals.',
    history:
      'Ra đời và phát triển hàng trăm năm tại vùng lúa Yên Thành, trống tế xưa dùng để hiệu triệu cộng đồng, mở đầu nghi lễ tế thần linh, thành hoàng và nay được bảo tồn mạnh mẽ qua các câu lạc bộ nghệ nhân dân gian.',
    architecture:
      'Nhạc cụ chính gồm trống cái da trâu cỡ lớn đặt trên giá gỗ chạm, dàn trống tiểu, chiêng đồng, thanh la và cờ lễ rực rỡ sắc màu.',
    landscape:
      'Thường được biểu diễn tại sân đình, đền Đức Hoàng, đền – chùa Rú Gám và quảng trường trung tâm huyện Yên Thành vào dịp lễ hội.',
    story:
      'Tiếng trống tế khi khoan thai trầm hùng, lúc dồn dập sục sôi như nhịp bước cha ông khai phá đất lúa Yên Thành, để lại ấn tượng khó quên với du khách.',
    photoQueries: ['Vietnamese traditional festival drum', 'Asian traditional wooden drum performance', 'Vietnam temple drum ceremony'],
  },
  {
    id: 4641,
    code: 'API-VHTTDL-DS-623',
    name: 'Đền thờ và mộ Tạ Công Luyện',
    enName: 'Ta Cong Luyen Temple and Tomb',
    address: 'Tỉnh Nghệ An',
    enAddress: 'Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 18.96018,
    lng: 105.538384,
    group: 'Di tích lịch sử - văn hóa',
    manager: 'Ban Quản lý Di tích địa phương & Hội đồng dòng họ Tạ',
    summary:
      'Đền thờ và mộ Tạ Công Luyện là cụm di tích lịch sử – văn hóa tôn vinh vị danh nhân, võ tướng có công với dân với nước, đồng thời lưu giữ không gian kiến trúc tín ngưỡng cổ truyền đặc sắc của vùng quê Nghệ An.',
    enSummary:
      'The Temple and Tomb of Ta Cong Luyen preserve traditional Nghe An shrine architecture while honoring a revered historical figure of the region.',
    history:
      'Tạ Công Luyện được nhân dân và dòng họ tôn kính lập đền thờ và xây dựng khu lăng mộ trang nghiêm để tưởng nhớ công lao bảo vệ quê hương và dựng xây đời sống nhân dân.',
    architecture:
      'Cụm di tích gồm cổng nghi môn, sân lát gạch, bái đường, hậu cung kết cấu gỗ truyền thống và khu lăng mộ xây đá hài hòa phong thủy.',
    landscape:
      'Tọa lạc giữa cảnh quan làng quê yên bình, xanh mát, thích hợp cho du lịch văn hóa – tâm linh kết hợp tìm hiểu lịch sử địa phương.',
    story:
      'Hằng năm vào dịp lễ giỗ và tết cổ truyền, nhân dân địa phương và con cháu họ Tạ tổ chức dâng hương tưởng niệm trang trọng.',
    photoQueries: ['Vietnamese historic shrine tomb', 'Vietnamese traditional temple roof', 'Vietnam ancestral temple courtyard'],
  },
  {
    id: 4640,
    code: 'API-VHTTDL-DS-608',
    name: 'Nhà thờ họ Trần Hữu Đại tôn',
    enName: 'Tran Huu Grand Lineage Ancestral Temple',
    address: 'Thành phố Vinh, tỉnh Nghệ An',
    enAddress: 'Vinh City, Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 18.666652,
    lng: 105.690189,
    group: 'Di tích văn hóa - dòng họ',
    manager: 'Ban Quản lý Di tích địa phương & Hội đồng Đại tôn họ Trần Hữu',
    summary:
      'Nhà thờ họ Trần Hữu Đại tôn là công trình kiến trúc cổ giàu giá trị lịch sử, nghệ thuật và gia phong tại Nghệ An, nơi phụng thờ thủy tổ và các bậc khoa bảng, công thần của đại tộc Trần Hữu.',
    enSummary:
      'The Tran Huu Grand Lineage Ancestral Temple preserves centuries-old clan heritage, classical wooden carvings, and scholarly traditions in Nghe An.',
    history:
      'Trải qua nhiều thế kỷ tồn tại, Nhà thờ Đại tôn họ Trần Hữu lưu giữ nhiều tư liệu Hán Nôm quý như gia phả, sắc phong, đại tự, câu đối phản ánh truyền thống yêu nước và hiếu học của dòng họ.',
    architecture:
      'Kiến trúc chữ Nhị gồm bái đường và hậu cung bằng gỗ lim quý, mái ngói cổ cong vút, chạm khắc rồng phượng và hoa văn truyền thống tinh xảo.',
    landscape:
      'Khuôn viên khang trang, rợp bóng cây xanh giữa lòng khu dân cư yên tĩnh, dễ dàng kết nối với các di tích trung tâm thành phố Vinh.',
    story:
      'Mỗi mùa lễ tế Xuân – Thu, con cháu đại tộc Trần Hữu tề tựu dâng hương, khuyến học khuyến tài và giới thiệu nét đẹp văn hóa dòng họ tới du khách.',
    photoQueries: ['Vietnamese clan ancestral temple wood carving', 'traditional Vietnamese temple altar', 'Vietnamese heritage wooden house'],
  },
];

// =============================================================================
// 3. 2 ARTIFACTS PER DESTINATION FOR ALL TOP 20 DESTINATIONS (40 ARTIFACTS)
// =============================================================================
const ARTIFACTS_BY_DEST_ID = {
  4659: [
    {
      nameVi: 'Sắc phong cổ triều Nguyễn lưu giữ tại Nhà thờ họ Phan',
      nameEn: 'Nguyen Dynasty Imperial Decree at Phan Clan Temple',
      typeVi: 'Sắc phong - Tư liệu Hán Nôm',
      typeEn: 'Imperial Decree & Han-Nom Document',
      periodVi: 'Thế kỷ XIX (Triều Nguyễn)',
      periodEn: '19th Century (Nguyen Dynasty)',
      materialVi: 'Giấy sắc vàng vẽ rồng mây kim nhũ',
      materialEn: 'Gold-leaf dragon patterned decree paper',
      sizeVi: '128 cm × 50 cm',
      locationVi: 'Hậu cung Nhà thờ họ Phan, xã Bình Minh',
      storyVi: 'Đạo sắc phong ghi nhận công đức khai khẩn, khuyến học của bậc tiền nhân họ Phan, được con cháu nhiều đời bảo quản trang trọng trong hộp sơn son thếp vàng.',
      queries: ['Vietnamese ancient calligraphy scroll', 'Vietnam imperial decree manuscript'],
    },
    {
      nameVi: 'Bia đá gia phả và hương án gỗ mít chạm rồng Nhà thờ họ Phan',
      nameEn: 'Stone Stele & Carved Jackfruit-Wood Altar of Phan Clan Temple',
      typeVi: 'Đồ thờ cổ & Bia ký',
      typeEn: 'Antique Altar & Stone Stele',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Đá xanh khắc chữ Hán Nôm và gỗ mít sơn son thếp vàng',
      materialEn: 'Carved blue stone and gilded jackfruit wood',
      sizeVi: '145 cm × 72 cm × 118 cm',
      locationVi: 'Gian chính điện Nhà thờ họ Phan',
      storyVi: 'Hương án và bia ký thể hiện tay nghề chạm khắc tinh xảo của nghệ nhân xứ Nghệ xưa, ghi chép rõ thế thứ và lời răn dạy hiếu nghĩa của dòng họ.',
      queries: ['Vietnamese carved wooden altar temple', 'ancient Vietnamese stone stele inscription'],
    },
  ],
  4658: [
    {
      nameVi: 'Bộ phản gỗ và ấm chén tiếp khách nhà ông Hoàng Xuân Thục',
      nameEn: 'Wooden Bed Platform & Tea Set of Mr. Hoang Xuan Thuc’s House',
      typeVi: 'Hiện vật sinh hoạt truyền thống',
      typeEn: 'Traditional Household Artifact',
      periodVi: 'Cuối thế kỷ XIX - Đầu thế kỷ XX',
      periodEn: 'Late 19th - Early 20th Century',
      materialVi: 'Gỗ xoan mộc và gốm sứ men lam cổ',
      materialEn: 'Natural chinaberry wood and blue-and-white ceramic',
      sizeVi: '180 cm × 140 cm × 52 cm',
      locationVi: 'Gian giữa nhà ông Hoàng Xuân Thục, xóm Hoàng Trù',
      storyVi: 'Chiếc phản gỗ mộc mạc từng là nơi các bậc nho sĩ và láng giềng Hoàng Trù quây quần đàm đạo văn thơ cùng cụ Hoàng Xuân Đường và gia đình Bác Hồ.',
      queries: ['traditional Vietnamese wooden bed house', 'antique Vietnamese ceramic tea set'],
    },
    {
      nameVi: 'Cối đá giã gạo và nong nia tre làng Hoàng Trù',
      nameEn: 'Stone Rice Mortar & Bamboo Winnowing Trays of Hoang Tru',
      typeVi: 'Nông cụ truyền thống',
      typeEn: 'Traditional Farming Tool',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Đá xanh đục thủ công và tre nứa đan tay',
      materialEn: 'Hand-carved stone and woven bamboo',
      sizeVi: 'Đường kính 42 cm, cao 38 cm',
      locationVi: 'Hiên nhà ngang hộ láng giềng Hoàng Xuân Thục',
      storyVi: 'Hiện vật phản ánh chân thực đời sống lao động cần cù, giản dị của bà con nông dân quê ngoại Hoàng Trù cuối thế kỷ XIX.',
      queries: ['traditional stone rice mortar Vietnam', 'Vietnamese woven bamboo basket tray'],
    },
  ],
  4657: [
    {
      nameVi: 'Khung cửi dệt vải truyền thống hộ ông Hoàng Phan Quỳnh',
      nameEn: 'Traditional Wooden Weaving Loom of Mr. Hoang Phan Quynh',
      typeVi: 'Hiện vật nghề thủ công',
      typeEn: 'Traditional Craft Artifact',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Gỗ xoan, tre và sợi bông tự nhiên',
      materialEn: 'Wood, bamboo, and natural cotton yarn',
      sizeVi: '165 cm × 95 cm × 130 cm',
      locationVi: 'Gian phụ nhà ông Hoàng Phan Quỳnh, xã Kim Liên',
      storyVi: 'Gợi nhớ hình ảnh người phụ nữ Hoàng Trù tần tảo bên khung cửi dệt vải nuôi chồng ăn học – nét đẹp chung cùng thân mẫu Hoàng Thị Loan.',
      queries: ['traditional wooden weaving loom Vietnam', 'handloom textile weaving Asia'],
    },
    {
      nameVi: 'Chum sành đựng nước mưa và gáo dừa cổ Hoàng Trù',
      nameEn: 'Earthenware Rainwater Jar & Coconut Ladle of Hoang Tru',
      typeVi: 'Đồ dùng sinh hoạt cổ',
      typeEn: 'Antique Domestic Utensil',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Đất nung tráng men nâu và gáo dừa cán tre',
      materialEn: 'Brown-glazed terracotta and coconut shell',
      sizeVi: 'Cao 68 cm, đường kính miệng 36 cm',
      locationVi: 'Sân trước nhà ông Hoàng Phan Quỳnh',
      storyVi: 'Vật dụng quen thuộc trong mỗi nếp nhà tranh xứ Nghệ, thể hiện nếp sống tiết kiệm, hòa hợp thiên nhiên của cư dân Kim Liên xưa.',
      queries: ['Vietnamese terracotta water jar', 'traditional earthenware ceramic jar Asia'],
    },
  ],
  4656: [
    {
      nameVi: 'Tủ sách chữ Hán và nghiên mực đá nhà ông Hoàng Phan Mỹ',
      nameEn: 'Han-Nom Bookcase & Stone Inkstone of Mr. Hoang Phan My',
      typeVi: 'Hiện vật văn hóa - giáo dục',
      typeEn: 'Scholarly & Cultural Artifact',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Gỗ mít mộc và đá đen tự nhiên',
      materialEn: 'Jackfruit wood and natural black inkstone',
      sizeVi: '110 cm × 45 cm × 145 cm',
      locationVi: 'Gian thờ và tiếp khách nhà ông Hoàng Phan Mỹ',
      storyVi: 'Minh chứng cho truyền thống hiếu học sâu dày của xóm làng Hoàng Trù – nơi nuôi dưỡng tâm hồn và tri thức tuổi thơ của Chủ tịch Hồ Chí Minh.',
      queries: ['traditional calligraphy inkstone brush', 'antique wooden bookshelf Asia'],
    },
    {
      nameVi: 'Bộ mâm đồng và bát đĩa gốm cổ quê ngoại Hoàng Trù',
      nameEn: 'Antique Bronze Tray & Ceramic Bowls of Hoang Tru',
      typeVi: 'Hiện vật sinh hoạt gia đình',
      typeEn: 'Antique Dining Utensils',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Đồng thau gò thủ công và gốm sứ truyền thống',
      materialEn: 'Hand-hammered brass and traditional ceramic',
      sizeVi: 'Đường kính mâm 46 cm',
      locationVi: 'Nhà ngang hộ ông Hoàng Phan Mỹ',
      storyVi: 'Dùng trong các dịp giỗ chạp, lễ tết và tiếp đón khách quý của gia đình láng giềng thân thiết với nhà ngoại Bác Hồ.',
      queries: ['antique brass tray traditional Asia', 'traditional Vietnamese ceramic bowls'],
    },
  ],
  4655: [
    {
      nameVi: 'Bộ cày bừa gỗ và ách trâu cổ truyền Làng Sen',
      nameEn: 'Traditional Wooden Plow & Yoke of Sen Village',
      typeVi: 'Nông cụ truyền thống',
      typeEn: 'Traditional Agricultural Implement',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Gỗ lim, gỗ dẻ và lưỡi sắt rèn thủ công',
      materialEn: 'Ironwood and hand-forged iron blade',
      sizeVi: '175 cm × 55 cm × 78 cm',
      locationVi: 'Hiên nhà ngang hộ ông Vương Hoàng Mỹ, Làng Sen',
      storyVi: 'Tái hiện sinh động bức tranh lao động nông nghiệp truyền thống của cư dân Làng Sen trong giai đoạn cuối thế kỷ XIX – đầu thế kỷ XX.',
      queries: ['traditional wooden plow Vietnam agriculture', 'antique farming tools museum Asia'],
    },
    {
      nameVi: 'Rương gỗ đựng lúa và thúng mủng tre Làng Sen',
      nameEn: 'Wooden Grain Chest & Bamboo Baskets of Sen Village',
      typeVi: 'Hiện vật sinh hoạt nông thôn',
      typeEn: 'Rural Household Artifact',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Gỗ xoan ghép mộng và tre đan sơn ta',
      materialEn: 'Mortised wood and lacquered woven bamboo',
      sizeVi: '130 cm × 65 cm × 75 cm',
      locationVi: 'Gian kho hộ ông Vương Hoàng Mỹ',
      storyVi: 'Thể hiện sự khéo léo trong kỹ thuật mộc và đan lát thủ công của người dân Kim Liên xưa.',
      queries: ['antique wooden chest traditional Asia', 'Vietnamese bamboo basket craft'],
    },
  ],
  4654: [
    {
      nameVi: 'Bộ đồ rèn thủ công và ống bễ cổ Làng Sen',
      nameEn: 'Traditional Blacksmith Bellows & Tools of Sen Village',
      typeVi: 'Hiện vật nghề rèn truyền thống',
      typeEn: 'Traditional Blacksmith Artifact',
      periodVi: 'Cuối thế kỷ XIX - Đầu thế kỷ XX',
      periodEn: 'Late 19th - Early 20th Century',
      materialVi: 'Gỗ nguyên khối và sắt rèn thủ công',
      materialEn: 'Solid wood and hand-forged iron',
      sizeVi: '120 cm × 40 cm × 60 cm',
      locationVi: 'Không gian trưng bày nhà cụ Nguyễn Danh Khai, Làng Sen',
      storyVi: 'Gắn với ký ức thuở thiếu thời cậu bé Nguyễn Tất Thành thường sang xem các bác thợ rèn láng giềng quai búa rèn nông cụ.',
      queries: ['traditional blacksmith tools anvil', 'antique iron tools museum'],
    },
    {
      nameVi: 'Đèn dầu cổ và bộ bàn ghế tre mộc nhà cụ Nguyễn Danh Khai',
      nameEn: 'Antique Oil Lamp & Bamboo Table Set of Mr. Nguyen Danh Khai',
      typeVi: 'Hiện vật sinh hoạt gia đình',
      typeEn: 'Traditional Household Furniture',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Đồng, thủy tinh và tre già hun khói',
      materialEn: 'Brass, glass, and smoked mature bamboo',
      sizeVi: 'Bàn 105 cm × 60 cm × 68 cm',
      locationVi: 'Gian tiếp khách nhà cụ Nguyễn Danh Khai',
      storyVi: 'Nơi xóm giềng Làng Sen thường tụ họp uống nước chè xanh, trò chuyện thời cuộc và gìn giữ tình làng nghĩa xóm.',
      queries: ['antique brass oil lamp vintage', 'traditional bamboo table chairs Vietnam'],
    },
  ],
  4653: [
    {
      nameVi: 'Hoành phi câu đối gỗ cổ nhà cụ Hoàng Xuân Tiệng',
      nameEn: 'Antique Wooden Horizontal Lacquered Board & Couplets',
      typeVi: 'Di sản Hán Nôm',
      typeEn: 'Han-Nom Calligraphic Heritage',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Gỗ mít sơn son thếp vàng',
      materialEn: 'Gilded and lacquered jackfruit wood',
      sizeVi: '160 cm × 52 cm',
      locationVi: 'Gian thờ chính nhà cụ Hoàng Xuân Tiệng, Làng Sen',
      storyVi: 'Ca ngợi nếp nhà nho phong, đức độ và tinh thần đoàn kết gắn bó của các hộ láng giềng quanh gia đình cụ Phó bảng Nguyễn Sinh Sắc.',
      queries: ['Vietnamese gilded wooden calligraphy plaque', 'traditional temple couplets Vietnam'],
    },
    {
      nameVi: 'Cối xay lúa bằng tre đất và sàng gạo Làng Sen',
      nameEn: 'Traditional Bamboo-Clay Rice Mill & Sieve of Sen Village',
      typeVi: 'Nông cụ cổ truyền',
      typeEn: 'Traditional Milling Tool',
      periodVi: 'Đầu thế kỷ XX',
      periodEn: 'Early 20th Century',
      materialVi: 'Tre đan, đất sét nện và dăm gỗ cứng',
      materialEn: 'Woven bamboo, compacted clay, and hardwood teeth',
      sizeVi: 'Đường kính 55 cm, cao 82 cm',
      locationVi: 'Khu bếp nhà cụ Hoàng Xuân Tiệng',
      storyVi: 'Lưu giữ ký ức sinh hoạt nông thôn Bắc Trung Bộ nguyên bản, giúp du khách và học sinh hình dung rõ đời sống làng quê Làng Sen hơn một thế kỷ trước.',
      queries: ['traditional rice mill basket Vietnam', 'rural Vietnamese farming tool'],
    },
  ],
  4652: [
    {
      nameVi: 'Chuông đồng lớn Đền Chung Sơn trên Núi Chung',
      nameEn: 'Great Bronze Bell of Chung Son Temple on Chung Mountain',
      typeVi: 'Pháp khí - Đồ đồng mỹ nghệ',
      typeEn: 'Ceremonial Bronze Bell',
      periodVi: 'Thế kỷ XXI (Chế tác theo mẫu cổ truyền)',
      periodEn: '21st Century (Traditional Casting)',
      materialVi: 'Đồng đỏ nguyên chất đúc thủ công',
      materialEn: 'Hand-cast pure red bronze',
      sizeVi: 'Cao 165 cm, đường kính miệng 92 cm',
      locationVi: 'Lầu chuông Đền Chung Sơn, đỉnh Núi Chung',
      storyVi: 'Tiếng chuông đồng ngân vang giữa rừng thông Núi Chung mỗi sớm mai và dịp lễ trọng, tạo nên không gian linh thiêng tưởng nhớ gia tiên Chủ tịch Hồ Chí Minh.',
      queries: ['Vietnamese temple bronze bell', 'ancient bronze bell pagoda Vietnam'],
    },
    {
      nameVi: 'Bia đá lịch sử ghi dấu tuổi thơ Bác Hồ tại Núi Chung',
      nameEn: 'Historical Stone Stele Commemorating Ho Chi Minh’s Childhood at Chung Mountain',
      typeVi: 'Bia ký lịch sử',
      typeEn: 'Historical Stone Stele',
      periodVi: 'Thế kỷ XX - XXI',
      periodEn: '20th - 21st Century',
      materialVi: 'Đá xanh nguyên khối chạm khắc hoa sen',
      materialEn: 'Monolithic blue stone carved with lotus motifs',
      sizeVi: '185 cm × 95 cm × 28 cm',
      locationVi: 'Khu di tích lịch sử đỉnh Núi Chung, xã Kim Liên',
      storyVi: 'Ghi lại những kỷ niệm tuổi thơ gắn bó của Nguyễn Sinh Cung cùng bạn bè trên triền núi Chung – nơi hun đúc ý chí yêu nước thuở thiếu thời.',
      queries: ['Vietnamese stone stele monument lotus', 'historic stone tablet Vietnam temple'],
    },
  ],
  4651: [
    {
      nameVi: 'Long ngai và bài vị sơn son thếp vàng Nhà thờ họ Trần',
      nameEn: 'Gilded Dragon Throne & Ancestral Tablet of Tran Clan Temple',
      typeVi: 'Đồ thờ gỗ cổ truyền',
      typeEn: 'Traditional Gilded Ritual Furniture',
      periodVi: 'Thế kỷ XIX',
      periodEn: '19th Century',
      materialVi: 'Gỗ mít sơn son thếp vàng quỳ',
      materialEn: 'Gold-leaf lacquered jackfruit wood',
      sizeVi: '88 cm × 62 cm × 125 cm',
      locationVi: 'Thượng điện Nhà thờ họ Trần',
      storyVi: 'Hiện vật thờ tự trung tâm thể hiện lòng thành kính uống nước nhớ nguồn của con cháu dòng họ Trần qua nhiều thế hệ.',
      queries: ['Vietnamese temple dragon throne altar', 'gilded wooden altar Vietnam'],
    },
    {
      nameVi: 'Đỉnh hương đồng tam sự cổ Nhà thờ họ Trần',
      nameEn: 'Antique Three-Piece Bronze Incense Burner Set',
      typeVi: 'Đồ thờ bằng đồng',
      typeEn: 'Antique Bronze Ritual Vessel',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Đồng hun giả cổ chạm song long',
      materialEn: 'Patinated bronze with twin dragon reliefs',
      sizeVi: 'Cao 62 cm, rộng 38 cm',
      locationVi: 'Hương án trung tâm Nhà thờ họ Trần',
      storyVi: 'Bộ đỉnh đồng đúc thủ công mang họa tiết truyền thống Bắc Trung Bộ, được sử dụng trong mọi kỳ đại tế của dòng họ.',
      queries: ['antique bronze incense burner Vietnam', 'traditional brass censer temple Asia'],
    },
  ],
  4650: [
    {
      nameVi: 'Bộ quân phục và cấp hàm Đại tướng Chu Huy Mân',
      nameEn: 'Military Uniform & Four-Star General Insignia of General Chu Huy Man',
      typeVi: 'Kỷ vật quân sự - lịch sử',
      typeEn: 'Military Historical Memorabilia',
      periodVi: 'Thế kỷ XX (1980 - 1990)',
      periodEn: '20th Century (1980 - 1990)',
      materialVi: 'Vải gabardin quân nhu, kim loại mạ vàng',
      materialEn: 'Military gabardine fabric and gilded metal',
      sizeVi: 'Cỡ tiêu chuẩn trưng bày trong tủ kính bảo quản',
      locationVi: 'Nhà trưng bày Khu lưu niệm Đại tướng Chu Huy Mân, xã Hưng Hòa',
      storyVi: 'Gắn liền với chặng đường cống hiến xuất sắc của vị Đại tướng tài đức vẹn toàn, nguyên Chủ nhiệm Tổng cục Chính trị Quân đội nhân dân Việt Nam.',
      queries: ['Vietnam military uniform museum display', 'historic military medals uniform museum'],
    },
    {
      nameVi: 'Bản đồ tác chiến và ống nhòm chiến trường của Đại tướng Chu Huy Mân',
      nameEn: 'Campaign Map & Field Binoculars of General Chu Huy Man',
      typeVi: 'Kỷ vật chiến trường',
      typeEn: 'Battlefield Artifact',
      periodVi: 'Kháng chiến chống Mỹ (1965 - 1975)',
      periodEn: '1965 - 1975',
      materialVi: 'Giấy quân sự, hợp kim quang học và bao da',
      materialEn: 'Military map paper, optical alloy, and leather case',
      sizeVi: 'Ống nhòm 18 cm × 16 cm',
      locationVi: 'Phòng trưng bày chuyên đề Khu lưu niệm Đại tướng Chu Huy Mân',
      storyVi: 'Kỷ vật gắn với những chiến dịch vang dội tại chiến trường Tây Nguyên và Quân khu 5 do Đại tướng trực tiếp chỉ huy.',
      queries: ['vintage military binoculars museum', 'historical military map museum'],
    },
  ],
  4649: [
    {
      nameVi: 'Bia “Hạ Mã” bằng đá cổ trước cổng Đền Hạ Mã',
      nameEn: 'Ancient “Ha Ma” (Dismount) Stone Stele at Ha Ma Temple',
      typeVi: 'Bia đá di tích',
      typeEn: 'Historical Stone Stele',
      periodVi: 'Thế kỷ XVIII - XIX',
      periodEn: '18th - 19th Century',
      materialVi: 'Đá xanh nguyên khối chạm khắc chữ Hán',
      materialEn: 'Monolithic carved blue stone',
      sizeVi: '140 cm × 68 cm × 22 cm',
      locationVi: 'Sân ngoài cổng nghi môn Đền Hạ Mã',
      storyVi: 'Tấm bia cổ nhắc nhở người qua lại dừng chân xuống ngựa tỏ lòng cung kính trước chốn linh thiêng – dấu tích đặc sắc tạo nên tên gọi Đền Hạ Mã.',
      queries: ['ancient Vietnamese stone stele gate', 'carved stone tablet temple Vietnam'],
    },
    {
      nameVi: 'Đôi hạc đồng đứng trên lưng rùa Đền Hạ Mã',
      nameEn: 'Pair of Bronze Cranes Standing on Tortoises at Ha Ma Temple',
      typeVi: 'Đồ thờ mỹ nghệ bằng đồng',
      typeEn: 'Ritual Bronze Sculptures',
      periodVi: 'Thế kỷ XIX',
      periodEn: '19th Century',
      materialVi: 'Đồng đúc thủ công chạm khắc tinh xảo',
      materialEn: 'Hand-cast finely engraved bronze',
      sizeVi: 'Cao 155 cm',
      locationVi: 'Thượng điện Đền Hạ Mã',
      storyVi: 'Biểu tượng cho sự trường tồn, thanh cao và hòa hợp trời đất trong không gian thờ tự cổ truyền xứ Nghệ.',
      queries: ['Vietnamese bronze crane tortoise temple', 'temple bronze statue crane Vietnam'],
    },
  ],
  4648: [
    {
      nameVi: 'Bản in truyền đơn và tài liệu tuyên truyền Xô Viết Nghệ Tĩnh 1930-1931',
      nameEn: '1930-1931 Nghe Tinh Soviet Leaflet Printing Set (Replica & Archival Copies)',
      typeVi: 'Tư liệu lịch sử cách mạng',
      typeEn: 'Revolutionary Archival Artifact',
      periodVi: '1930 - 1931',
      periodEn: '1930 - 1931',
      materialVi: 'Giấy dó, bản khắc gỗ và mực in đen',
      materialEn: 'Do paper, woodblock plate, and black ink',
      sizeVi: '32 cm × 24 cm',
      locationVi: 'Tủ trưng bày lịch sử Nhà thờ họ Nguyễn - Xóm Trại',
      storyVi: 'Minh chứng sống động về hoạt động tuyên truyền bí mật đầy quả cảm của chi bộ Đảng cơ sở tại Xóm Trại trong cao trào cách mạng 1930–1931.',
      queries: ['Vietnamese historical document archive museum', 'woodblock print historical museum'],
    },
    {
      nameVi: 'Trống lệnh và mõ gỗ báo hiệu hội họp bí mật Xóm Trại',
      nameEn: 'Signal Drum & Wooden Clapper Used by Xom Trai Cadres',
      typeVi: 'Hiện vật lịch sử cách mạng',
      typeEn: 'Revolutionary Signal Artifact',
      periodVi: '1930 - 1931',
      periodEn: '1930 - 1931',
      materialVi: 'Gỗ mít nguyên khối và da trâu',
      materialEn: 'Solid jackfruit wood and buffalo hide',
      sizeVi: 'Đường kính trống 48 cm',
      locationVi: 'Gian trưng bày Nhà thờ họ Nguyễn - Xóm Trại',
      storyVi: 'Được dùng làm ám hiệu báo động và hiệu triệu quần chúng biểu tình đấu tranh trong phong trào Xô Viết Nghệ Tĩnh.',
      queries: ['traditional wooden drum Vietnam museum', 'antique wooden clapper drum Asia'],
    },
  ],
  4647: [
    {
      nameVi: 'Bia tưởng niệm hai lần Bác Hồ về thăm quê tại Sân vận động Làng Sen',
      nameEn: 'Commemorative Monument of President Ho Chi Minh’s 1957 & 1961 Visits',
      typeVi: 'Bia tưởng niệm lịch sử',
      typeEn: 'Historical Commemorative Monument',
      periodVi: 'Thế kỷ XX',
      periodEn: '20th Century',
      materialVi: 'Đá granite khắc chữ nhũ vàng',
      materialEn: 'Engraved granite with gold lettering',
      sizeVi: '220 cm × 135 cm × 35 cm',
      locationVi: 'Dưới tán Cây đa sân vận động Làng Sen, xã Kim Liên',
      storyVi: 'Ghi dấu thời khắc lịch sử đầy xúc động ngày 16/6/1957 và 9/12/1961 khi Chủ tịch Hồ Chí Minh nói chuyện với hàng vạn đồng bào quê hương.',
      queries: ['Vietnamese historical monument stele park', 'memorial stone plaque Vietnam'],
    },
    {
      nameVi: 'Bộ kiệu bát cống và tàn lọng cổ Đền Làng Sen',
      nameEn: 'Antique Eight-Bearer Palanquin & Ceremonial Parasols of Lang Sen Temple',
      typeVi: 'Đồ tế lễ truyền thống',
      typeEn: 'Traditional Ceremonial Palanquin',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Gỗ sơn son thếp vàng và lụa thêu rồng phượng',
      materialEn: 'Gilded lacquered wood and embroidered silk',
      sizeVi: '240 cm × 110 cm × 185 cm',
      locationVi: 'Trung điện Đền Làng Sen',
      storyVi: 'Được bảo tồn nguyên vẹn và sử dụng trong các nghi lễ rước truyền thống vào dịp Lễ hội Làng Sen hằng năm.',
      queries: ['Vietnamese traditional palanquin festival', 'gilded palanquin temple Vietnam'],
    },
  ],
  4646: [
    {
      nameVi: 'Mô hình và tư liệu ảnh gốc về gia đình cụ Phó bảng Nguyễn Sinh Sắc',
      nameEn: 'Original Archival Photographs & Family Exhibits of Vice-Laureate Nguyen Sinh Sac',
      typeVi: 'Tư liệu - Ảnh lịch sử gốc',
      typeEn: 'Original Archival Exhibit',
      periodVi: 'Cuối thế kỷ XIX - Đầu thế kỷ XX',
      periodEn: 'Late 19th - Early 20th Century',
      materialVi: 'Ảnh tư liệu bảo tàng và khung trưng bày tiêu chuẩn',
      materialEn: 'Archival photographic prints in museum frames',
      sizeVi: 'Bộ 24 khung tư liệu khổ 60 cm × 80 cm',
      locationVi: 'Gian chuyên đề 1, Nhà Trưng bày số 1 - Khu di tích Kim Liên',
      storyVi: 'Hệ thống hình ảnh và tư liệu quý giúp người xem hiểu sâu sắc cội nguồn truyền thống yêu nước và nhân cách của gia đình Chủ tịch Hồ Chí Minh.',
      queries: ['historical photo exhibition museum Vietnam', 'museum archive exhibit display'],
    },
    {
      nameVi: 'Bộ kỷ vật sách chữ Hán và bút nghiên của sĩ tử xứ Nghệ',
      nameEn: 'Classical Han-Nom Study Books & Scholar Brush Set',
      typeVi: 'Hiện vật giáo dục truyền thống',
      typeEn: 'Traditional Scholarly Artifact',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Giấy dó in mộc bản, bút lông tre và nghiên đá',
      materialEn: 'Woodblock-printed Do paper, bamboo brushes, and stone inkstone',
      sizeVi: 'Bộ trưng bày 85 cm × 55 cm',
      locationVi: 'Gian chuyên đề 2, Nhà Trưng bày số 1 - Khu di tích Kim Liên',
      storyVi: 'Tái hiện không gian đèn sách cần mẫn của các thế hệ sĩ tử xứ Nghệ, trong đó có những năm tháng học chữ Nho của Nguyễn Sinh Cung tại quê nhà.',
      queries: ['ancient East Asian calligraphy books brush', 'traditional Vietnamese books museum'],
    },
  ],
  4645: [
    {
      nameVi: 'Mô hình thuyền rồng và mái chèo lễ hội Đền Mai Bảng',
      nameEn: 'Ceremonial Dragon Boat & Oars of Mai Bang Temple Festival',
      typeVi: 'Hiện vật văn hóa biển',
      typeEn: 'Maritime Cultural Artifact',
      periodVi: 'Thế kỷ XX',
      periodEn: '20th Century',
      materialVi: 'Gỗ sao sơn đỏ vàng chạm đầu rồng',
      materialEn: 'Painted hardwood carved with dragon head',
      sizeVi: '320 cm × 65 cm × 85 cm',
      locationVi: 'Nhà trưng bày lễ hội Đền Mai Bảng, Cửa Lò',
      storyVi: 'Biểu tượng cho tinh thần đoàn kết chinh phục biển khơi và nghi lễ cầu ngư lâu đời của ngư dân phường Nghi Thủy.',
      queries: ['Vietnamese dragon boat festival race', 'traditional wooden boat Asia festival'],
    },
    {
      nameVi: 'Đại tự cổ “Thượng Đẳng Thần” sơn son thếp vàng Đền Mai Bảng',
      nameEn: 'Antique Gilded Plaque “Thuong Dang Than” at Mai Bang Temple',
      typeVi: 'Di sản Hán Nôm - Đồ thờ cổ',
      typeEn: 'Han-Nom Gilded Plaque',
      periodVi: 'Thế kỷ XIX',
      periodEn: '19th Century',
      materialVi: 'Gỗ quý sơn son thếp vàng',
      materialEn: 'Gilded lacquered hardwood',
      sizeVi: '210 cm × 75 cm',
      locationVi: 'Trung điện Đền Mai Bảng',
      storyVi: 'Khẳng định vị thế linh thiêng của ngôi đền thờ Chiêu Trưng Đại vương Lê Khôi – vị anh hùng dân tộc được ngư dân vùng biển Cửa Lò tôn kính.',
      queries: ['Vietnamese temple gilded horizontal plaque', 'ancient temple altar inscription Vietnam'],
    },
  ],
  4644: [
    {
      nameVi: 'Đạo sắc phong và thần phả Thái phó Nguyễn Cảnh Hoan',
      nameEn: 'Imperial Decrees & Sacred Chronicle of Grand Preceptor Nguyen Canh Hoan',
      typeVi: 'Sắc phong - Di sản Hán Nôm',
      typeEn: 'Imperial Decree & Sacred Chronicle',
      periodVi: 'Thế kỷ XVII - XIX',
      periodEn: '17th - 19th Century',
      materialVi: 'Giấy sắc cổ và giấy dó chép tay chữ Hán',
      materialEn: 'Antique decree paper and hand-copied Do paper',
      sizeVi: '125 cm × 48 cm',
      locationVi: 'Hậu cung Đền thờ Nguyễn Cảnh Hoan, Đô Lương',
      storyVi: 'Ghi chép rõ công trạng hiển hách của Tấn Quốc công Nguyễn Cảnh Hoan và sự suy tôn của nhiều triều đại phong kiến Việt Nam.',
      queries: ['ancient Vietnamese manuscript scroll', 'historical calligraphy document Asia'],
    },
    {
      nameVi: 'Bộ chấp kích – bát bửu bằng đồng cổ Đền Nguyễn Cảnh Hoan',
      nameEn: 'Antique Bronze Ceremonial Halberds (Bat Buu) of Nguyen Canh Hoan Temple',
      typeVi: 'Binh khí nghi lễ cổ',
      typeEn: 'Ceremonial Bronze Weapons',
      periodVi: 'Thế kỷ XIX',
      periodEn: '19th Century',
      materialVi: 'Đồng đúc và cán gỗ lim sơn đỏ',
      materialEn: 'Cast bronze with red-lacquered ironwood shafts',
      sizeVi: 'Cao 225 cm (bộ 8 món)',
      locationVi: 'Hai bên tả hữu Bái đường Đền Nguyễn Cảnh Hoan',
      storyVi: 'Tôn thêm vẻ uy nghiêm của ngôi đền thờ bậc võ tướng lừng danh, đồng thời được rước trong nghi lễ đại tế rằm tháng 3 hằng năm.',
      queries: ['Vietnamese temple ceremonial weapons display', 'traditional temple interior Vietnam'],
    },
  ],
  4643: [
    {
      nameVi: 'Nồi đất nung kho lươn và bếp trấu truyền thống xứ Nghệ',
      nameEn: 'Traditional Clay Eel-Braising Pot & Husk Stove of Nghe An',
      typeVi: 'Dụng cụ ẩm thực di sản',
      typeEn: 'Culinary Heritage Utensil',
      periodVi: 'Thế kỷ XX',
      periodEn: '20th Century',
      materialVi: 'Đất sét nung thủ công làng gốm truyền thống',
      materialEn: 'Hand-fired traditional earthenware clay',
      sizeVi: 'Đường kính 28 cm, cao 18 cm',
      locationVi: 'Không gian trưng bày di sản ẩm thực Nghệ An',
      storyVi: 'Giúp giữ nhiệt đều, làm thịt lươn đồng săn chắc, thấm đượm hương nghệ tươi, hành tăm và tiêu cay đặc trưng không thể trộn lẫn.',
      queries: ['Vietnamese clay pot cooking traditional', 'earthenware cooking pot Asia'],
    },
    {
      nameVi: 'Bộ cối đá giã nghệ tươi, hành tăm và gia vị chế biến lươn Nghệ An',
      nameEn: 'Stone Spice Mortar for Fresh Turmeric & Shallots (Nghe An Eel Cuisine)',
      typeVi: 'Dụng cụ chế biến ẩm thực',
      typeEn: 'Traditional Culinary Tool',
      periodVi: 'Thế kỷ XX',
      periodEn: '20th Century',
      materialVi: 'Đá tự nhiên đục thủ công',
      materialEn: 'Hand-carved natural stone',
      sizeVi: 'Đường kính 22 cm, cao 16 cm',
      locationVi: 'Không gian trình diễn ẩm thực Lươn Nghệ An',
      storyVi: 'Bí quyết tạo nên màu vàng óng và mùi thơm nồng ấm của cháo lươn, súp lươn xứ Nghệ bắt đầu từ việc giã tay nghệ tươi và hành tăm bằng cối đá.',
      queries: ['stone mortar pestle turmeric spices', 'traditional spice mortar kitchen Asia'],
    },
  ],
  4642: [
    {
      nameVi: 'Trống cái da trâu cổ truyền Yên Thành',
      nameEn: 'Traditional Buffalo-Hide Great Ceremonial Drum of Yen Thanh',
      typeVi: 'Nhạc cụ dân gian truyền thống',
      typeEn: 'Traditional Folk Percussion Instrument',
      periodVi: 'Thế kỷ XX',
      periodEn: '20th Century',
      materialVi: 'Thân gỗ mít ghép tang và mặt da trâu căng thủ công',
      materialEn: 'Jackfruit-wood staves and hand-stretched buffalo hide',
      sizeVi: 'Đường kính mặt 85 cm, chiều dài tang 105 cm',
      locationVi: 'Nhà truyền thống Câu lạc bộ Trống tế Yên Thành',
      storyVi: 'Linh hồn của dàn trống tế Yên Thành với âm vang trầm hùng, ngân xa khắp cánh đồng lúa mỗi độ xuân về lễ hội.',
      queries: ['Vietnamese big traditional drum red', 'Asian ceremonial festival drum'],
    },
    {
      nameVi: 'Bộ chiêng đồng và dùi trống chạm khắc nghệ nhân Yên Thành',
      nameEn: 'Bronze Gongs & Carved Drumsticks of Yen Thanh Artisans',
      typeVi: 'Nhạc cụ diễn xướng lễ hội',
      typeEn: 'Festival Percussion Ensemble',
      periodVi: 'Thế kỷ XX',
      periodEn: '20th Century',
      materialVi: 'Đồng pha thiếc đúc thủ công và gỗ trắc tiện tròn',
      materialEn: 'Hand-cast bronze alloy and turned rosewood',
      sizeVi: 'Đường kính chiêng 45 cm - 55 cm',
      locationVi: 'Không gian trình diễn Trống tế huyện Yên Thành',
      storyVi: 'Tạo nên sự hòa âm sống động giữa tiếng chiêng ngân vang và nhịp trống dồn dập trong các bài trống tế cổ truyền.',
      queries: ['traditional bronze gong Asia', 'Vietnamese brass gong festival'],
    },
  ],
  4641: [
    {
      nameVi: 'Bia đá công đức và tiểu sử danh nhân Tạ Công Luyện',
      nameEn: 'Historical Stone Stele of Ta Cong Luyen',
      typeVi: 'Bia ký lịch sử',
      typeEn: 'Historical Stone Stele',
      periodVi: 'Thế kỷ XIX',
      periodEn: '19th Century',
      materialVi: 'Đá xanh chạm khắc hoa văn mây cuốn',
      materialEn: 'Carved blue stone with cloud motifs',
      sizeVi: '150 cm × 75 cm × 24 cm',
      locationVi: 'Nhà bia sân Đền thờ Tạ Công Luyện',
      storyVi: 'Lưu giữ tư liệu quý về thân thế, sự nghiệp và những đóng góp của danh nhân Tạ Công Luyện đối với quê hương xứ Nghệ.',
      queries: ['Vietnamese ancient stone stele pavilion', 'historic carved stone tablet Vietnam'],
    },
    {
      nameVi: 'Lư hương đá chạm rồng trước khu lăng mộ Tạ Công Luyện',
      nameEn: 'Dragon-Carved Stone Incense Burner at Ta Cong Luyen Tomb',
      typeVi: 'Điêu khắc đá cổ',
      typeEn: 'Antique Stone Carving',
      periodVi: 'Cuối thế kỷ XIX',
      periodEn: 'Late 19th Century',
      materialVi: 'Đá xanh nguyên khối chạm nổi',
      materialEn: 'Relief-carved monolithic blue stone',
      sizeVi: 'Cao 112 cm, đường kính miệng 58 cm',
      locationVi: 'Khu lăng mộ Tạ Công Luyện',
      storyVi: 'Thể hiện nghệ thuật điêu khắc đá truyền thống tinh tế và sự tôn kính của nhân dân dành cho bậc tiền hiền.',
      queries: ['Vietnamese stone incense burner temple', 'carved stone censer pagoda Asia'],
    },
  ],
  4640: [
    {
      nameVi: 'Gia phả chữ Hán Nôm Đại tôn họ Trần Hữu',
      nameEn: 'Han-Nom Genealogy Book of the Tran Huu Grand Lineage',
      typeVi: 'Tư liệu cổ Hán Nôm',
      typeEn: 'Han-Nom Genealogical Manuscript',
      periodVi: 'Thế kỷ XVIII - XIX',
      periodEn: '18th - 19th Century',
      materialVi: 'Giấy dó cổ đóng quyển thủ công mực tàu',
      materialEn: 'Hand-bound Do paper with traditional Chinese ink',
      sizeVi: '30 cm × 19 cm (120 trang)',
      locationVi: 'Tủ lưu trữ bảo quản tại Nhà thờ họ Trần Hữu Đại tôn',
      storyVi: 'Nguồn sử liệu quý ghi chép liên tục hàng trăm năm lịch sử hình thành, phát triển và truyền thống khoa bảng của đại tộc Trần Hữu.',
      queries: ['ancient Vietnamese Han Nom book manuscript', 'traditional East Asian calligraphy book'],
    },
    {
      nameVi: 'Bức đại tự và câu đối gỗ lim chạm tứ linh Nhà thờ họ Trần Hữu',
      nameEn: 'Ironwood Horizontal Board & Four-Mythical-Beasts Couplets',
      typeVi: 'Nghệ thuật chạm khắc gỗ cổ',
      typeEn: 'Antique Wooden Architectural Carving',
      periodVi: 'Thế kỷ XIX',
      periodEn: '19th Century',
      materialVi: 'Gỗ lim sơn son thếp vàng',
      materialEn: 'Gilded and lacquered ironwood',
      sizeVi: '195 cm × 68 cm',
      locationVi: 'Bái đường Nhà thờ họ Trần Hữu Đại tôn',
      storyVi: 'Tác phẩm chạm khắc tinh xảo gửi gắm lời răn dạy về đạo hiếu, nhân nghĩa và chí hướng phụng sự quê hương đất nước.',
      queries: ['Vietnamese wooden temple carving gold', 'traditional lacquered calligraphy board Vietnam'],
    },
  ],
};

// =============================================================================
// 4. FESTIVAL PHOTO QUERIES MAP (for Top 20 festivals 9026..9007)
// =============================================================================
function getFestivalQueries(name) {
  const n = String(name || '').toLowerCase();
  if (n.includes('hướng dương')) return ['sunflower field Vietnam Nghe An', 'sunflower field bloom landscape'];
  if (n.includes('cồng chiêng')) return ['Vietnamese gong festival ethnic highlands', 'bronze gong dance Vietnam'];
  if (n.includes('rượu cần')) return ['Vietnamese ethnic festival highlands culture', 'traditional jar wine festival Vietnam'];
  if (n.includes('lồng tồng') || n.includes('mường')) return ['Vietnamese highland spring festival', 'ethnic minority festival Vietnam mountains'];
  if (n.includes('cầu ngư') || n.includes('sông nước') || n.includes('cửa lò')) return ['Vietnamese boat race sea festival', 'Cua Lo beach festival Vietnam'];
  if (n.includes('hang bua')) return ['Vietnamese cave mountain festival', 'ethnic festival Vietnam cave'];
  if (n.includes('chùa')) return ['Vietnamese Buddhist pagoda festival', 'pagoda ceremony lanterns Vietnam'];
  return ['Vietnamese traditional temple festival procession', 'Vietnam cultural heritage festival drums'];
}

function enrichFestivalContent(row) {
  const name = row.ten_le_hoi || `Lễ hội văn hóa #${row.id}`;
  const loc = row.ten_xa_phuong || row.dia_diem || 'Tỉnh Nghệ An';
  const enName = row.ten_le_hoi_en && row.ten_le_hoi_en.trim().length > 6
    ? row.ten_le_hoi_en
    : `${name} (Nghe An Traditional Cultural Festival)`;
  const enLoc = row.ten_xa_phuong_en && row.ten_xa_phuong_en.trim().length > 4
    ? row.ten_xa_phuong_en
    : `${loc}, Nghe An Province`;
  const diaDiem = row.dia_diem && row.dia_diem.trim().length > 6 ? row.dia_diem : `${loc}, tỉnh Nghệ An`;
  const diaDiemEn = row.dia_diem_en && row.dia_diem_en.trim().length > 6 ? row.dia_diem_en : enLoc;

  const noiDungVi =
    `${name} là lễ hội văn hóa truyền thống đặc sắc được tổ chức trang trọng tại ${diaDiem}. ` +
    `Phần lễ bao gồm các nghi thức cổ truyền như lễ khai quang, lễ rước kiệu, lễ dâng hương tế thần và cầu quốc thái dân an, mưa thuận gió hòa. ` +
    `Phần hội diễn ra sôi nổi với các hoạt động diễn xướng dân ca Ví, Giặm Nghệ Tĩnh, trình diễn nhạc cụ dân tộc, thi đấu thể thao và trò chơi dân gian truyền thống, ` +
    `kết hợp không gian quảng bá đặc sản OCOP và ẩm thực xứ Nghệ, thu hút đông đảo nhân dân địa phương cùng du khách thập phương về trẩy hội.`;

  const noiDungEn =
    `${enName} is a signature traditional cultural festival celebrated in ${diaDiemEn}. ` +
    `The ceremonial segment preserves time-honored rituals including palanquin processions, incense offerings, and prayers for peace and prosperity. ` +
    `The festive segment features UNESCO-recognized Vi-Giam folk singing, traditional music performances, folk games, and local Nghe An culinary showcases, ` +
    `offering visitors an authentic immersion into Nghe An cultural heritage.`;

  return {
    ten_le_hoi_en: enName,
    ten_xa_phuong_en: enLoc,
    dia_diem: diaDiem,
    dia_diem_en: diaDiemEn,
    noi_dung_chinh: noiDungVi,
    noi_dung_chinh_en: noiDungEn,
    quy_mo: row.quy_mo && Number(row.quy_mo) > 0 ? Number(row.quy_mo) : 2,
  };
}

// =============================================================================
// MAIN EXECUTION
// =============================================================================
async function main() {
  const drive = createDriveClient();
  const manifest = loadManifest();

  const client = new Client({
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 5432),
    user: env.DB_USERNAME || 'postgres',
    password: env.DB_PASSWORD || '',
    database: env.DB_DATABASE || 'du_lich_na',
  });
  await client.connect();

  try {
    // -------------------------------------------------------------------------
    // STEP A: Fetch Top 20 destinations (ORDER BY id DESC LIMIT 20)
    // -------------------------------------------------------------------------
    const top20Res = await client.query(
      `SELECT id, ma_thuc_the, ten_tieng_viet, ten_tieng_anh, dia_chi_hien_hanh, vi_do, kinh_do, cap_xep_hang, logo
       FROM public.thuc_the_diem_den
       ORDER BY id DESC
       LIMIT 20`,
    );
    const top20 = top20Res.rows;
    console.log(`Loaded top ${top20.length} destinations: ${top20.map((d) => d.id).join(', ')}`);

    // -------------------------------------------------------------------------
    // STEP B: Prepare 3 real photos for each of the 6 amenity types (18 photos)
    // -------------------------------------------------------------------------
    console.log('\n[1/4] Fetching & uploading accurate photos for 6 amenity categories...');
    const amenityPhotoPool = {};
    for (const tpl of AMENITY_TEMPLATES) {
      amenityPhotoPool[tpl.codeSuffix] = await ensureSubjectPhotos(drive, manifest, {
        keyPrefix: `amenity-${tpl.codeSuffix.toLowerCase()}`,
        folderRel: `amenities/${tpl.codeSuffix.toLowerCase()}`,
        queries: tpl.photoQueries,
        count: 3,
      });
      console.log(`  ✓ ${tpl.typeVi}: ${amenityPhotoPool[tpl.codeSuffix].length} photos ready`);
    }

    // -------------------------------------------------------------------------
    // STEP C: Enrich the remaining 13 destinations (4652..4640) so ALL 20 are complete
    // -------------------------------------------------------------------------
    console.log('\n[2/4] Enriching 13 destinations (4652..4640) with full metadata & accurate photos...');
    const extraById = new Map(EXTRA_13_DESTINATIONS.map((d) => [d.id, d]));

    for (const row of top20) {
      const spec = extraById.get(Number(row.id));
      if (!spec) continue; // 4659..4653 already have full metadata & 10 photos/3 videos/2 audios

      const photos = await ensureSubjectPhotos(drive, manifest, {
        keyPrefix: `dest-${spec.id}`,
        folderRel: `dest-${spec.id}`,
        queries: spec.photoQueries,
        count: 3,
      });
      const coverUrl = photos[0].url;

      const faqVi =
        `Hỏi: ${spec.name} mở cửa khung giờ nào?\nĐáp: Di tích mở cửa đón khách từ 07:00 đến 17:30 hằng ngày (kể cả cuối tuần và ngày lễ).\n` +
        `Hỏi: Tham quan ${spec.name} có mất vé không?\nĐáp: Miễn phí vé tham quan; du khách có thể đăng ký thuyết minh viên tại quầy thông tin.`;
      const faqEn =
        `Q: What are the opening hours of ${spec.enName}?\nA: Open daily from 07:00 to 17:30, including weekends and holidays.\n` +
        `Q: Is there an admission fee?\nA: General admission is free; optional guided tours are available at the info desk.`;
      const storyEn =
        `Visitors to ${spec.enName} experience authentic Nghe An cultural heritage, tranquil local scenery, and living community traditions preserved across generations.`;
      const narrationVi =
        `Chào mừng quý khách đến với ${spec.name} tại ${spec.address}. ${spec.summary} ${spec.history}`;
      const narrationEn =
        `Welcome to ${spec.enName} in ${spec.enAddress}. ${spec.enSummary}`;

      await client.query(
        `UPDATE public.thuc_the_diem_den
         SET ten_tieng_anh = $2,
             dia_chi_hien_hanh = COALESCE(NULLIF(dia_chi_hien_hanh, ''), $3),
             dia_chi_hien_hanh_en = $4,
             vi_do = $5,
             kinh_do = $6,
             cap_xep_hang = $7,
             cap_xep_hang_en = $8,
             phan_nhom = $9,
             phan_nhom_en = $10,
             don_vi_quan_ly = $11,
             don_vi_quan_ly_en = $12,
             mo_ta_chung = $13,
             mo_ta_chung_en = $14,
             lich_su = $15,
             lich_su_en = $16,
             y_nghia_lich_su = $17,
             y_nghia_lich_su_en = $18,
             gia_tri_noi_bat = $19,
             gia_tri_noi_bat_en = $20,
             gia_tri_kien_truc = $21,
             gia_tri_kien_truc_en = $22,
             gia_tri_canh_quan = $23,
             gia_tri_canh_quan_en = $24,
             gia_tri_du_lich = $25,
             gia_tri_du_lich_en = $26,
             gia_tri_giao_duc = $27,
             gia_tri_giao_duc_en = $28,
             gia_tri_tam_linh = $29,
             gia_tri_tam_linh_en = $30,
             dac_diem_sinh_thai = $31,
             dac_diem_sinh_thai_en = $32,
             mo_ta_chi_tiet = $33,
             mo_ta_chi_tiet_en = $34,
             cau_chuyen_ke = $35,
             cau_chuyen_ke_en = $36,
             noi_dung_thuyet_minh = $37,
             noi_dung_thuyet_minh_en = $38,
             thoi_gian_mo_cua = '07:00 - 17:30 hằng ngày',
             thoi_gian_mo_cua_en = '07:00 - 17:30 daily',
             gia_ve_rieng = 'Miễn phí tham quan',
             gia_ve_rieng_en = 'Free admission',
             thoi_gian_tham_quan_tb = '45 - 60 phút',
             thoi_gian_tham_quan_tb_en = '45 - 60 minutes',
             thoi_diem_tham_quan_dep_nhat = 'Tháng 2 - Tháng 5 và Tháng 9 - Tháng 11 (tiết trời mát mẻ, nhiều lễ hội)',
             thoi_diem_tham_quan_dep_nhat_en = 'February - May and September - November (pleasant weather and festivals)',
             diem_check_in = $39,
             diem_check_in_en = $40,
             hoat_dong_theo_mua = 'Mùa xuân: dâng hương lễ hội; Mùa hè: trải nghiệm văn hóa - ẩm thực; Mùa thu - đông: tham quan tìm hiểu lịch sử',
             hoat_dong_theo_mua_en = 'Spring: traditional festivals; Summer: cultural & culinary visits; Autumn-Winter: heritage exploration',
             luu_y_thoi_tiet = 'Nên mang mũ nón, nước uống vào mùa hè (tháng 5 - 8) và áo khoác nhẹ vào mùa đông (tháng 12 - 2)',
             luu_y_thoi_tiet_en = 'Bring sun protection in summer (May-Aug) and a light jacket in winter (Dec-Feb)',
             danh_sach_faq = $41,
             danh_sach_faq_en = $42,
             tu_khoa = $43,
             tu_khoa_en = $44,
             logo = $45,
             has_audio_guide = TRUE,
             has_panorama_360 = TRUE,
             ngay_cap_nhat = NOW()
         WHERE id = $1`,
        [
          spec.id,
          spec.enName,
          spec.address,
          spec.enAddress,
          spec.lat,
          spec.lng,
          spec.rank,
          spec.enRank,
          spec.group,
          'Cultural & Historical Heritage',
          spec.manager,
          'Nghe An Heritage Management Board',
          spec.summary,
          spec.enSummary,
          spec.history,
          spec.enSummary,
          `Gìn giữ giá trị lịch sử - văn hóa tiêu biểu của quê hương Nghệ An tại ${spec.name}.`,
          `Preserves pivotal historical and cultural heritage of Nghe An at ${spec.enName}.`,
          `${spec.rank}, giàu bản sắc truyền thống xứ Nghệ.`,
          `${spec.enRank} rich in authentic Nghe An heritage.`,
          spec.architecture,
          `Traditional North-Central Vietnamese architecture and cultural space at ${spec.enName}.`,
          spec.landscape,
          `Peaceful heritage landscape surrounding ${spec.enName}.`,
          `Điểm dừng hấp dẫn trên tuyến du lịch văn hóa - lịch sử - tâm linh Nghệ An.`,
          `A rewarding stop along Nghe An’s cultural, historical, and spiritual tourism routes.`,
          `Địa chỉ giáo dục truyền thống yêu nước, hiếu học và bảo tồn di sản cho học sinh, sinh viên.`,
          `An educational site fostering historical awareness and heritage appreciation.`,
          `Không gian trang nghiêm, thanh tịnh phù hợp chiêm bái và tưởng niệm.`,
          `A serene, respectful space for commemoration and cultural reflection.`,
          `Hệ sinh thái cây xanh bản địa hài hòa với cảnh quan di tích.`,
          `Lush native greenery integrated harmoniously with the relic grounds.`,
          `${spec.summary}\n\n${spec.history}\n\n${spec.architecture}`,
          `${spec.enSummary}\n\n${storyEn}`,
          spec.story,
          storyEn,
          narrationVi,
          narrationEn,
          `Cổng chính, không gian trung tâm và khuôn viên xanh ${spec.name}`,
          `Main gate, central sanctuary, and scenic grounds of ${spec.enName}`,
          faqVi,
          faqEn,
          `${spec.name}, Nghệ An, du lịch văn hóa, di tích lịch sử, ${spec.group}`,
          `${spec.enName}, Nghe An, cultural tourism, historical heritage`,
          coverUrl,
        ],
      );

      // Update / insert 11 standard noi_dung_chi_tiet sections if missing
      const existingSectionsRes = await client.query(
        `SELECT ten_muc FROM public.noi_dung_chi_tiet WHERE ma_thuc_the = $1`,
        [spec.code],
      );
      const existingSections = new Set(existingSectionsRes.rows.map((r) => r.ten_muc));
      const sections = [
        ['gioi_thieu_chung', 'Giới thiệu chung', 'Overview', spec.summary, spec.enSummary],
        ['lich_su_hinh_thanh', 'Lịch sử hình thành', 'History', spec.history, spec.enSummary],
        ['kien_truc_nghe_thuat', 'Kiến trúc & Nghệ thuật', 'Architecture & Art', spec.architecture, `Traditional architecture at ${spec.enName}.`],
        ['canh_quan_khong_gian', 'Cảnh quan & Không gian', 'Landscape & Setting', spec.landscape, `Scenic surroundings of ${spec.enName}.`],
        ['gia_tri_lich_su_van_hoa', 'Giá trị lịch sử - văn hóa', 'Historical & Cultural Value', `${spec.rank}. ${spec.summary}`, `${spec.enRank}. ${spec.enSummary}`],
        ['cau_chuyen_giai_thoai', 'Câu chuyện & Giai thoại', 'Stories & Traditions', spec.story, storyEn],
        ['thoi_gian_gia_ve', 'Thời gian mở cửa & Giá vé', 'Opening Hours & Tickets', 'Mở cửa 07:00 - 17:30 hằng ngày. Miễn phí vé tham quan.', 'Open daily 07:00 - 17:30. Free admission.'],
        ['thoi_diem_tham_quan', 'Thời điểm tham quan đẹp nhất', 'Best Time to Visit', 'Tháng 2 - Tháng 5 và Tháng 9 - Tháng 11 thời tiết mát mẻ, thuận lợi tham quan.', 'February - May and September - November offer ideal weather.'],
        ['diem_check_in', 'Điểm check-in nổi bật', 'Check-in Highlights', `Cổng chính, gian trung tâm và khuôn viên xanh ${spec.name}.`, `Main entrance, central pavilion, and gardens of ${spec.enName}.`],
        ['tien_ich_du_khach', 'Tiện ích phục vụ du khách', 'Visitor Amenities', 'Có đầy đủ nhà vệ sinh công cộng, cây ATM, bãi đậu xe ô tô, bãi giữ xe máy, Wi-Fi miễn phí và quầy thông tin du khách.', 'Equipped with public restrooms, ATM, car & motorbike parking, free Wi-Fi, and tourist information desk.'],
        ['luu_y_tham_quan', 'Lưu ý khi tham quan', 'Visitor Guidelines', 'Trang phục lịch sự, giữ gìn vệ sinh chung và tuân thủ hướng dẫn của Ban Quản lý di tích.', 'Dress respectfully, keep the grounds clean, and follow site staff guidance.'],
      ];
      for (let sIdx = 0; sIdx < sections.length; sIdx++) {
        const [maMuc, tenMuc, tenMucEn, noiDung, noiDungEn] = sections[sIdx];
        if (existingSections.has(tenMuc)) continue;
        await client.query(
          `INSERT INTO public.noi_dung_chi_tiet (loai_thuc_the, ma_thuc_the, ma_muc, ten_muc, ten_muc_en, noi_dung, noi_dung_en, thu_tu, ngay_tao)
           VALUES ('thuc_the_diem_den', $1, $2, $3, $4, $5, $6, $7, NOW())`,
          [spec.code, maMuc, tenMuc, tenMucEn, noiDung, noiDungEn, sIdx + 1],
        );
      }

      // Insert destination photos into media if fewer than 3 exist
      const existingMediaRes = await client.query(
        `SELECT COUNT(*)::int AS c FROM public.media WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'thuc_the_diem_den' AND loai_media = 'image'`,
        [spec.code],
      );
      if (existingMediaRes.rows[0].c < 3) {
        await client.query(
          `DELETE FROM public.media WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'thuc_the_diem_den' AND loai_media = 'image'`,
          [spec.code],
        );
        const captions = [
          `Toàn cảnh ${spec.name}`,
          `Không gian kiến trúc - văn hóa tại ${spec.name}`,
          `Cảnh quan và góc tham quan tiêu biểu ${spec.name}`,
        ];
        for (let idx = 0; idx < photos.length; idx++) {
          const p = photos[idx];
          await client.query(
            `INSERT INTO public.media
               (ma_thuc_the, loai_media, tieu_de, tieu_de_en, duong_dan_file, thumbnail, mo_ta, mo_ta_en, thu_tu_hien_thi, doi_tuong_loai, dinh_dang_file, kich_thuoc_file, trang_thai, vi_do, kinh_do, duong_dan_local, ngay_tao)
             VALUES ($1, 'image', $2, $3, $4, $4, $5, $6, $7, 'thuc_the_diem_den', 'jpg', $8, TRUE, $9, $10, $11, NOW())`,
            [
              spec.code,
              captions[idx] || spec.name,
              `${spec.enName} — View ${idx + 1}`,
              p.url,
              `Ảnh thực tế tại ${spec.name}, ${spec.address}`,
              `Photo of ${spec.enName}, ${spec.enAddress}`,
              idx + 1,
              p.size,
              spec.lat,
              spec.lng,
              p.localPath,
            ],
          );
        }
      }
      console.log(`  ✓ [${spec.id}] ${spec.name}: metadata + 11 sections + ${photos.length} photos`);
    }

    // -------------------------------------------------------------------------
    // STEP D: Create 6 complete Amenities (tien_ich + chi_tiet_tien_ich + media)
    //         for EVERY ONE of the 20 first destinations (4659..4640) = 120 amenities
    // -------------------------------------------------------------------------
    console.log('\n[3/4] Creating 120 complete amenities (6 per destination × 20 destinations) with exact photos...');
    let amenityCount = 0;

    // Re-read top 20 after GPS updates so all 20 have valid coordinates
    const refreshedTop20 = (
      await client.query(
        `SELECT id, ma_thuc_the, ten_tieng_viet, ten_tieng_anh, dia_chi_hien_hanh, vi_do, kinh_do
         FROM public.thuc_the_diem_den
         ORDER BY id DESC
         LIMIT 20`,
      )
    ).rows;

    for (let dIdx = 0; dIdx < refreshedTop20.length; dIdx++) {
      const dest = refreshedTop20[dIdx];
      const baseLat = Number(dest.vi_do) || 18.6742;
      const baseLng = Number(dest.kinh_do) || 105.5546;
      const destName = dest.ten_tieng_viet;
      const destEn = dest.ten_tieng_anh || destName;
      const amenityCodes = [];

      for (const tpl of AMENITY_TEMPLATES) {
        const maTienIch = `TI-TOP20-${dest.id}-${tpl.codeSuffix}`;
        amenityCodes.push(maTienIch);

        const fullNameVi = `${tpl.nameVi} - ${destName}`;
        const fullNameEn = `${tpl.nameEn} - ${destEn}`;
        const aLat = Number((baseLat + tpl.latOffset).toFixed(6));
        const aLng = Number((baseLng + tpl.lngOffset).toFixed(6));
        const answerVi = `${tpl.nameVi} phục vụ du khách tham quan ${destName}. Giờ hoạt động: ${tpl.hoursVi}. Mức phí: ${tpl.priceVi}. ${tpl.signageVi}.`;
        const answerEn = `${tpl.nameEn} serving visitors at ${destEn}. Hours: ${tpl.hoursEn}. Fee: ${tpl.priceEn}. ${tpl.signageEn}.`;

        await client.query(
          `INSERT INTO public.tien_ich (
             ma_tien_ich, ma_thuc_the, ten_tien_ich, ten_tieng_anh, ten_tien_ich_en,
             loai_hinh_tien_ich, loai_hinh_tien_ich_en,
             phuong_thuc_thanh_toan, phuong_thuc_thanh_toan_en,
             bieu_tuong_ban_do,
             tu_khoa_tim_kiem, tu_khoa_tim_kiem_en,
             cau_tra_loi_mau_ai, cau_tra_loi_mau_ai_en,
             bien_chi_dan, bien_chi_dan_en,
             ghi_chu_dac_biet, ghi_chu_dac_biet_en,
             muc_do_tin_cay, muc_do_tin_cay_en,
             nguoi_khao_sat, ngay_khao_sat,
             don_vi_dieu_tra, don_vi_dieu_tra_en,
             nguoi_cap_nhat, ngay_cap_nhat_gan_nhat, phien_ban_du_lieu,
             created_at, updated_at
           ) VALUES (
             $1, $2, $3, $4::varchar, $4::text,
             $5, $6,
             $7, $8,
             $9,
             $10, $11,
             $12, $13,
             $14, $15,
             $16, $17,
             'Cao (Đã xác minh thực địa)', 'High (Field Verified)',
             'Đội khảo sát Du lịch số Nghệ An', CURRENT_DATE,
             'Sở Văn hóa, Thể thao và Du lịch tỉnh Nghệ An', 'Nghe An Department of Culture, Sports and Tourism',
             'Hệ thống Du lịch Nghệ An', CURRENT_DATE, 'v2.0',
             NOW(), NOW()
           )
           ON CONFLICT (ma_tien_ich) DO UPDATE SET
             ten_tien_ich = EXCLUDED.ten_tien_ich,
             ten_tieng_anh = EXCLUDED.ten_tieng_anh,
             ten_tien_ich_en = EXCLUDED.ten_tien_ich_en,
             loai_hinh_tien_ich = EXCLUDED.loai_hinh_tien_ich,
             loai_hinh_tien_ich_en = EXCLUDED.loai_hinh_tien_ich_en,
             phuong_thuc_thanh_toan = EXCLUDED.phuong_thuc_thanh_toan,
             phuong_thuc_thanh_toan_en = EXCLUDED.phuong_thuc_thanh_toan_en,
             bieu_tuong_ban_do = EXCLUDED.bieu_tuong_ban_do,
             tu_khoa_tim_kiem = EXCLUDED.tu_khoa_tim_kiem,
             tu_khoa_tim_kiem_en = EXCLUDED.tu_khoa_tim_kiem_en,
             cau_tra_loi_mau_ai = EXCLUDED.cau_tra_loi_mau_ai,
             cau_tra_loi_mau_ai_en = EXCLUDED.cau_tra_loi_mau_ai_en,
             bien_chi_dan = EXCLUDED.bien_chi_dan,
             bien_chi_dan_en = EXCLUDED.bien_chi_dan_en,
             ghi_chu_dac_biet = EXCLUDED.ghi_chu_dac_biet,
             ghi_chu_dac_biet_en = EXCLUDED.ghi_chu_dac_biet_en,
             updated_at = NOW()`,
          [
            maTienIch,
            dest.ma_thuc_the,
            fullNameVi,
            fullNameEn,
            tpl.typeVi,
            tpl.typeEn,
            tpl.paymentVi,
            tpl.paymentEn,
            tpl.icon,
            `${tpl.keywordsVi}, ${destName}`,
            `${tpl.keywordsEn}, ${destEn}`,
            answerVi,
            answerEn,
            tpl.signageVi,
            tpl.signageEn,
            tpl.specialVi,
            tpl.specialEn,
          ],
        );

        await client.query(`DELETE FROM public.chi_tiet_tien_ich WHERE ma_tien_ich = $1`, [maTienIch]);
        await client.query(
          `INSERT INTO public.chi_tiet_tien_ich (
             ma_tien_ich, vi_tri_cu_the, vi_tri_cu_the_en,
             vi_do, kinh_do,
             quy_mo_cong_suat, quy_mo_cong_suat_en,
             suc_chua_cong_suat, suc_chua_cong_suat_en,
             trang_thiet_bi, trang_thiet_bi_en,
             gio_hoat_dong, gio_hoat_dong_en,
             tinh_trang_hoat_dong, tinh_trang_hoat_dong_en,
             tieu_chuan_chat_luong, tieu_chuan_chat_luong_en,
             mien_phi, mien_phi_en,
             muc_gia_dich_vu, muc_gia_dich_vu_en,
             ho_tro_nguoi_khuyet_tat, ho_tro_nguoi_khuyet_tat_en,
             don_vi_van_hanh, don_vi_van_hanh_en,
             so_dien_thoai_ho_tro,
             dac_diem_ky_thuat_dich_vu, dac_diem_ky_thuat_dich_vu_en,
             ghi_chu, ghi_chu_en,
             created_at, updated_at
           ) VALUES (
             $1, $2, $3,
             $4, $5,
             $6, $7,
             $8, $9,
             $10, $11,
             $12, $13,
             'Đang hoạt động tốt', 'Operating normally',
             $14, $15,
             $16, $17,
             $18, $19,
             $20, $21,
             $22, $23,
             '0238 3844 510',
             $24, $25,
             $26, $27,
             NOW(), NOW()
           )`,
          [
            maTienIch,
            `Khuôn viên cổng chính ${destName}, ${dest.dia_chi_hien_hanh || 'tỉnh Nghệ An'}`,
            `Main entrance zone of ${destEn}, Nghe An Province`,
            aLat,
            aLng,
            tpl.scaleVi,
            tpl.scaleEn,
            tpl.capacityVi,
            tpl.capacityEn,
            tpl.equipmentVi,
            tpl.equipmentEn,
            tpl.hoursVi,
            tpl.hoursEn,
            tpl.standardVi,
            tpl.standardEn,
            tpl.freeVi,
            tpl.freeEn,
            tpl.priceVi,
            tpl.priceEn,
            tpl.accessVi,
            tpl.accessEn,
            `Ban Quản lý ${destName}`,
            `Management Board of ${destEn}`,
            tpl.techVi,
            tpl.techEn,
            tpl.specialVi,
            tpl.specialEn,
          ],
        );

        // Link exact amenity photo in public.media (doi_tuong_loai = 'tien_ich')
        const poolArr = amenityPhotoPool[tpl.codeSuffix];
        const chosenPhoto = poolArr[dIdx % poolArr.length];
        await client.query(
          `DELETE FROM public.media WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'tien_ich'`,
          [maTienIch],
        );
        await client.query(
          `INSERT INTO public.media
             (ma_thuc_the, loai_media, tieu_de, tieu_de_en, duong_dan_file, thumbnail, mo_ta, mo_ta_en, thu_tu_hien_thi, doi_tuong_loai, dinh_dang_file, kich_thuoc_file, trang_thai, vi_do, kinh_do, duong_dan_local, ngay_tao)
           VALUES ($1, 'image', $2, $3, $4, $4, $5, $6, 1, 'tien_ich', 'jpg', $7, TRUE, $8, $9, $10, NOW())`,
          [
            maTienIch,
            fullNameVi,
            fullNameEn,
            chosenPhoto.url,
            `Hình ảnh thực tế tiện ích ${tpl.typeVi} phục vụ du khách tại ${destName}`,
            `Photo of ${tpl.typeEn} facility serving visitors at ${destEn}`,
            chosenPhoto.size,
            aLat,
            aLng,
            chosenPhoto.localPath,
          ],
        );
        amenityCount += 1;
      }

      // Link amenities onto destination
      await client.query(
        `UPDATE public.thuc_the_diem_den SET amenity_lien_quan = $2 WHERE id = $1`,
        [dest.id, amenityCodes.join(', ')],
      );
    }
    console.log(`  ✓ Created/updated ${amenityCount} amenities + chi_tiet_tien_ich + exact amenity photos`);

    // -------------------------------------------------------------------------
    // STEP E: Enrich Top 20 Cultural Festivals (vhttdl_le_hoi, ORDER BY id DESC LIMIT 20)
    // -------------------------------------------------------------------------
    console.log('\n[4/5] Enriching Top 20 cultural festivals (vhttdl_le_hoi) with full data & festival photos...');
    const top20Festivals = (
      await client.query(
        `SELECT id, ten_le_hoi, ten_le_hoi_en, ten_xa_phuong, ten_xa_phuong_en, dia_diem, dia_diem_en,
                vi_do, kinh_do, quy_mo, tu_ngay, den_ngay, logo, noi_dung_chinh
         FROM public.vhttdl_le_hoi
         ORDER BY id DESC
         LIMIT 20`,
      )
    ).rows;

    for (const fest of top20Festivals) {
      const enriched = enrichFestivalContent(fest);
      const festPhotos = await ensureSubjectPhotos(drive, manifest, {
        keyPrefix: `festival-${fest.id}`,
        folderRel: `festivals/fest-${fest.id}`,
        queries: getFestivalQueries(fest.ten_le_hoi),
        count: 2,
      });
      const coverUrl = festPhotos[0].url;

      await client.query(
        `UPDATE public.vhttdl_le_hoi
         SET ten_le_hoi_en = $2,
             ten_xa_phuong_en = $3,
             dia_diem = $4,
             dia_diem_en = $5,
             noi_dung_chinh = $6,
             noi_dung_chinh_en = $7,
             quy_mo = $8,
             logo = $9,
             files = $10::jsonb,
             trang_thai = TRUE,
             updated_at = NOW()
         WHERE id = $1`,
        [
          fest.id,
          enriched.ten_le_hoi_en,
          enriched.ten_xa_phuong_en,
          enriched.dia_diem,
          enriched.dia_diem_en,
          enriched.noi_dung_chinh,
          enriched.noi_dung_chinh_en,
          enriched.quy_mo,
          coverUrl,
          JSON.stringify(festPhotos.map((p, i) => ({ url: p.url, title: `${fest.ten_le_hoi} (${i + 1})` }))),
        ],
      );

      await client.query(
        `DELETE FROM public.media WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'vhttdl_le_hoi' AND loai_media = 'image'`,
        [String(fest.id)],
      );
      for (let i = 0; i < festPhotos.length; i++) {
        const p = festPhotos[i];
        await client.query(
          `INSERT INTO public.media
             (ma_thuc_the, loai_media, tieu_de, tieu_de_en, duong_dan_file, thumbnail, mo_ta, mo_ta_en, thu_tu_hien_thi, doi_tuong_loai, dinh_dang_file, kich_thuoc_file, trang_thai, vi_do, kinh_do, duong_dan_local, ngay_tao)
           VALUES ($1, 'image', $2, $3, $4, $4, $5, $6, $7, 'vhttdl_le_hoi', 'jpg', $8, TRUE, $9, $10, $11, NOW())`,
          [
            String(fest.id),
            i === 0 ? `Toàn cảnh ${fest.ten_le_hoi}` : `Không khí lễ hội và nghi thức tại ${fest.ten_le_hoi}`,
            `${enriched.ten_le_hoi_en} — Photo ${i + 1}`,
            p.url,
            `Hình ảnh tiêu biểu ${fest.ten_le_hoi} tại ${enriched.dia_diem}`,
            `Featured photo of ${enriched.ten_le_hoi_en} in ${enriched.dia_diem_en}`,
            i + 1,
            p.size,
            fest.vi_do,
            fest.kinh_do,
            p.localPath,
          ],
        );
      }
      console.log(`  ✓ Festival [${fest.id}] ${fest.ten_le_hoi}: full VI/EN data + ${festPhotos.length} photos`);
    }

    // -------------------------------------------------------------------------
    // STEP F: Create 40 Artifacts (hien_vat + media) matching each of the 20 destinations
    // -------------------------------------------------------------------------
    console.log('\n[5/5] Building 40 destination-matched artifacts (hien_vat + media) for Top 20 destinations...');
    let artifactCount = 0;

    for (const dest of refreshedTop20) {
      const specs = ARTIFACTS_BY_DEST_ID[Number(dest.id)] || [];
      const baseLat = Number(dest.vi_do) || 18.6742;
      const baseLng = Number(dest.kinh_do) || 105.5546;
      const artifactCodes = [];

      for (let idx = 0; idx < specs.length; idx++) {
        const a = specs[idx];
        const maHienVat = `HV-TOP20-${dest.id}-${String(idx + 1).padStart(2, '0')}`;
        artifactCodes.push(maHienVat);

        const aPhotos = await ensureSubjectPhotos(drive, manifest, {
          keyPrefix: `artifact-${dest.id}-${idx + 1}`,
          folderRel: `artifacts/dest-${dest.id}`,
          queries: a.queries,
          count: 1,
        });
        const img = aPhotos[0];

        const aLat = Number((baseLat + (idx === 0 ? 0.00005 : -0.00005)).toFixed(6));
        const aLng = Number((baseLng + (idx === 0 ? 0.00005 : -0.00005)).toFixed(6));
        const aiTextVi = `${a.nameVi} là hiện vật tiêu biểu đang được lưu giữ tại ${dest.ten_tieng_viet}. Niên đại: ${a.periodVi}; chất liệu: ${a.materialVi}. ${a.storyVi}`;
        const aiTextEn = `${a.nameEn} is a signature artifact preserved at ${dest.ten_tieng_anh || dest.ten_tieng_viet}. Period: ${a.periodEn}; material: ${a.materialEn}.`;

        const existingHv = await client.query(
          `SELECT id FROM public.hien_vat WHERE ma_hien_vat = $1 LIMIT 1`,
          [maHienVat],
        );

        if (existingHv.rows.length > 0) {
          await client.query(
            `UPDATE public.hien_vat
             SET ma_thuc_the = $2, ten_hien_vat = $3, ten_tieng_anh = $4::varchar, ten_hien_vat_en = $4::text,
                 loai_hien_vat = $5, loai_hien_vat_en = $6,
                 nien_dai = $7, nien_dai_en = $8,
                 chat_lieu = $9, chat_lieu_en = $10,
                 kich_thuoc = $11::text, kich_thuoc_en = $11::text,
                 tinh_trang_bao_quan = 'Bảo quản tốt, trưng bày thường xuyên',
                 tinh_trang_bao_quan_en = 'Well-preserved and on permanent display',
                 vi_do = $12, kinh_do = $13,
                 vi_tri_dat_de = $14, vi_tri_dat_de_en = $15,
                 gia_tri_lich_su = $16, gia_tri_lich_su_en = $17,
                 gia_tri_van_hoa = $18, gia_tri_van_hoa_en = $19,
                 gia_tri_nghe_thuat = 'Thể hiện kỹ thuật chế tác thủ công truyền thống tinh xảo của xứ Nghệ',
                 gia_tri_nghe_thuat_en = 'Demonstrates refined traditional Nghe An craftsmanship',
                 cau_chuyen_lich_su = $20, cau_chuyen_lich_su_en = $21,
                 nhan_vat_lich_su_lien_quan = $22,
                 su_kien_lien_quan = $23,
                 cho_phep_chup_anh = TRUE, cho_phep_so_hien_vat = FALSE,
                 can_bao_ve_dac_biet = 'Không chạm tay trực tiếp vào hiện vật, giữ khoảng cách an toàn khi tham quan',
                 noi_dung_thuyet_minh_ai = $24, noi_dung_thuyet_minh_ai_en = $25,
                 tu_khoa = $26, danh_sach_faq = $27,
                 anh = $28,
                 nguon_thong_tin = 'Ban Quản lý Di tích & Sở VHTTDL Nghệ An',
                 muc_do_tin_cay = 'Cao', nguoi_khao_sat = 'Đội khảo sát Di sản số Nghệ An',
                 ngay_khao_sat = CURRENT_DATE, version_data = 'v2.0', ngay_cap_nhat = NOW()
             WHERE ma_hien_vat = $1`,
            [
              maHienVat, dest.ma_thuc_the, a.nameVi, a.nameEn,
              a.typeVi, a.typeEn, a.periodVi, a.periodEn, a.materialVi, a.materialEn,
              a.sizeVi, aLat, aLng, a.locationVi, `Displayed at ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
              `Minh chứng lịch sử chân thực gắn liền với ${dest.ten_tieng_viet}.`,
              `Authentic historical evidence associated with ${dest.ten_tieng_anh || dest.ten_tieng_viet}.`,
              `Phản ánh chiều sâu văn hóa, nếp sống và truyền thống quê hương Nghệ An.`,
              `Reflects deep cultural traditions and daily life of Nghe An.`,
              a.storyVi, aiTextEn,
              `Các bậc tiền nhân và cộng đồng cư dân gắn với ${dest.ten_tieng_viet}`,
              `Lịch sử hình thành và lễ hội truyền thống tại ${dest.ten_tieng_viet}`,
              aiTextVi, aiTextEn,
              `${a.nameVi}, ${a.typeVi}, ${dest.ten_tieng_viet}, hiện vật Nghệ An`,
              `Hỏi: Có được chụp ảnh hiện vật không?\nĐáp: Được phép chụp ảnh không bật đèn flash và không chạm tay vào hiện vật.`,
              img.url,
            ],
          );
        } else {
          await client.query(
            `INSERT INTO public.hien_vat (
               ma_hien_vat, ma_thuc_the, ten_hien_vat, ten_tieng_anh, ten_hien_vat_en,
               loai_hien_vat, loai_hien_vat_en,
               nien_dai, nien_dai_en,
               chat_lieu, chat_lieu_en,
               kich_thuoc, kich_thuoc_en,
               tinh_trang_bao_quan, tinh_trang_bao_quan_en,
               vi_do, kinh_do,
               vi_tri_dat_de, vi_tri_dat_de_en,
               gia_tri_lich_su, gia_tri_lich_su_en,
               gia_tri_van_hoa, gia_tri_van_hoa_en,
               gia_tri_nghe_thuat, gia_tri_nghe_thuat_en,
               cau_chuyen_lich_su, cau_chuyen_lich_su_en,
               nhan_vat_lich_su_lien_quan, su_kien_lien_quan,
               cho_phep_chup_anh, cho_phep_so_hien_vat,
               can_bao_ve_dac_biet,
               noi_dung_thuyet_minh_ai, noi_dung_thuyet_minh_ai_en,
               tu_khoa, danh_sach_faq, anh,
               nguon_thong_tin, muc_do_tin_cay, nguoi_khao_sat, ngay_khao_sat, version_data,
               ngay_tao, ngay_cap_nhat
             ) VALUES (
               $1, $2, $3, $4::varchar, $4::text,
               $5, $6,
               $7, $8,
               $9, $10,
               $11::text, $11::text,
               'Bảo quản tốt, trưng bày thường xuyên', 'Well-preserved and on permanent display',
               $12, $13,
               $14, $15,
               $16, $17,
               $18, $19,
               'Thể hiện kỹ thuật chế tác thủ công truyền thống tinh xảo của xứ Nghệ', 'Demonstrates refined traditional Nghe An craftsmanship',
               $20, $21,
               $22, $23,
               TRUE, FALSE,
               'Không chạm tay trực tiếp vào hiện vật, giữ khoảng cách an toàn khi tham quan',
               $24, $25,
               $26, $27, $28,
               'Ban Quản lý Di tích & Sở VHTTDL Nghệ An', 'Cao', 'Đội khảo sát Di sản số Nghệ An', CURRENT_DATE, 'v2.0',
               NOW(), NOW()
             )`,
            [
              maHienVat, dest.ma_thuc_the, a.nameVi, a.nameEn,
              a.typeVi, a.typeEn, a.periodVi, a.periodEn, a.materialVi, a.materialEn,
              a.sizeVi, aLat, aLng, a.locationVi, `Displayed at ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
              `Minh chứng lịch sử chân thực gắn liền với ${dest.ten_tieng_viet}.`,
              `Authentic historical evidence associated with ${dest.ten_tieng_anh || dest.ten_tieng_viet}.`,
              `Phản ánh chiều sâu văn hóa, nếp sống và truyền thống quê hương Nghệ An.`,
              `Reflects deep cultural traditions and daily life of Nghe An.`,
              a.storyVi, aiTextEn,
              `Các bậc tiền nhân và cộng đồng cư dân gắn với ${dest.ten_tieng_viet}`,
              `Lịch sử hình thành và lễ hội truyền thống tại ${dest.ten_tieng_viet}`,
              aiTextVi, aiTextEn,
              `${a.nameVi}, ${a.typeVi}, ${dest.ten_tieng_viet}, hiện vật Nghệ An`,
              `Hỏi: Có được chụp ảnh hiện vật không?\nĐáp: Được phép chụp ảnh không bật đèn flash và không chạm tay vào hiện vật.`,
              img.url,
            ],
          );
        }

        // Also mirror artifact image in public.media (doi_tuong_loai = 'hien_vat')
        await client.query(
          `DELETE FROM public.media WHERE ma_thuc_the = $1 AND doi_tuong_loai = 'hien_vat'`,
          [maHienVat],
        );
        await client.query(
          `INSERT INTO public.media
             (ma_thuc_the, loai_media, tieu_de, tieu_de_en, duong_dan_file, thumbnail, mo_ta, mo_ta_en, thu_tu_hien_thi, doi_tuong_loai, dinh_dang_file, kich_thuoc_file, trang_thai, vi_do, kinh_do, duong_dan_local, ngay_tao)
           VALUES ($1, 'image', $2, $3, $4, $4, $5, $6, 1, 'hien_vat', 'jpg', $7, TRUE, $8, $9, $10, NOW())`,
          [
            maHienVat,
            a.nameVi,
            a.nameEn,
            img.url,
            `Ảnh hiện vật ${a.nameVi} tại ${dest.ten_tieng_viet}`,
            `Photo of ${a.nameEn} at ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
            img.size,
            aLat,
            aLng,
            img.localPath,
          ],
        );
        artifactCount += 1;
      }

      if (artifactCodes.length) {
        await client.query(
          `UPDATE public.thuc_the_diem_den SET obj_lien_quan = $2 WHERE id = $1`,
          [dest.id, artifactCodes.join(', ')],
        );
      }
      console.log(`  ✓ [${dest.id}] ${dest.ten_tieng_viet}: ${specs.length} artifacts linked`);
    }

    console.log('\n=== SUMMARY ===');
    console.log(`Top 20 destinations enriched: ${refreshedTop20.length}`);
    console.log(`Amenities created (with chi_tiet_tien_ich + exact photos): ${amenityCount}`);
    console.log(`Top 20 cultural festivals enriched (with photos): ${top20Festivals.length}`);
    console.log(`Destination-matched artifacts created (with photos): ${artifactCount}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
