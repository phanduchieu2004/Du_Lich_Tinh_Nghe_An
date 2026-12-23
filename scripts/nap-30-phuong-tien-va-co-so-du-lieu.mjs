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
const MANIFEST_PATH = path.join(DB_DIR, 'tu-dong-du-lieu-mau-ban-khai.json');
const USER_AGENT = 'NgheAnTourismSeedBot/1.0 (https://localhost; du-lich-nghe-an)';

function loadEnv() {
  return Object.fromEntries(
    fs
      .readFileSync(path.join(ROOT, '.env'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const idx = line.indexOf('=');
        return [
          line.slice(0, idx).trim(),
          line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, ''),
        ];
      }),
  );
}

const env = loadEnv();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sha256Short(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 24);
}

function loadManifest() {
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    }
  } catch {
    // ignore corrupt manifest
  }
  return { downloaded: {}, uploaded: {} };
}

function saveManifest(manifest) {
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
}

async function fetchJson(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(800 * attempt);
        continue;
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      await sleep(600 * attempt);
    }
  }
  return null;
}

async function downloadFile(url, destPath, { minBytes = 2000, maxBytes = 8 * 1024 * 1024 } = {}) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size >= minBytes) {
    return fs.statSync(destPath).size;
  }
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
        signal: AbortSignal.timeout(35000),
      });
      if (res.status === 429 || res.status >= 500) {
        await sleep(1000 * attempt);
        continue;
      }
      if (!res.ok) return 0;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < minBytes || buf.length > maxBytes) return 0;
      await fsp.writeFile(destPath, buf);
      return buf.length;
    } catch {
      await sleep(700 * attempt);
    }
  }
  return 0;
}

async function listWikimediaCategoryFiles(categoryTitle, { limit = 50, thumbWidth = 1280, mediaKind = 'image', maxBytes = 6 * 1024 * 1024 } = {}) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'categorymembers',
    gcmtitle: categoryTitle,
    gcmtype: 'file',
    gcmlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    format: 'json',
  });
  if (mediaKind === 'image' && thumbWidth) {
    params.set('iiurlwidth', String(thumbWidth));
  }
  const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  const pages = Object.values(data?.query?.pages || {});
  const out = [];
  for (const p of pages) {
    const info = p?.imageinfo?.[0];
    if (!info || !info.mime) continue;
    if (mediaKind === 'image') {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(info.mime)) continue;
      const url = info.thumburl || info.url;
      if (!url) continue;
      out.push({ title: p.title, url, mime: 'image/jpeg', ext: '.jpg', size: info.size || 0 });
    } else if (mediaKind === 'video') {
      if (!['video/webm', 'video/mp4', 'video/ogg'].includes(info.mime)) continue;
      if (info.size && info.size > maxBytes) continue;
      if (!info.url) continue;
      const ext = info.mime === 'video/mp4' ? '.mp4' : '.webm';
      out.push({ title: p.title, url: info.url, mime: info.mime, ext, size: info.size || 0 });
    }
  }
  return out;
}

async function listLocalFallbackImages() {
  const dir = path.join(DB_DIR, 'images');
  const results = [];
  function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.name === 'auto-seed') continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) {
        const size = fs.statSync(full).size;
        if (size > 8000 && size < 4 * 1024 * 1024) results.push(full);
      }
    }
  }
  walk(dir);
  return results;
}

function listLocalFallback360() {
  const dir = path.join(DB_DIR, 'images360');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => /\.(jpe?g|png)$/i.test(n))
    .map((n) => path.join(dir, n));
}

function listLocalFallbackVideos() {
  const dirs = [path.join(DB_DIR, 'video'), path.join(DB_DIR, 'phuong-tien', 'video')];
  const out = [];
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const n of fs.readdirSync(d)) {
      const full = path.join(d, n);
      if (fs.statSync(full).isFile() && /\.(mp4|webm|mov)$/i.test(n)) {
        out.push(full);
      }
    }
  }
  return out;
}

async function generateVietnameseTtsMp3(sentences, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 5000) {
    return fs.statSync(destPath).size;
  }
  await fsp.mkdir(path.dirname(destPath), { recursive: true });
  const chunks = [];
  for (const text of sentences) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${encodeURIComponent(text.slice(0, 195))}`;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
          signal: AbortSignal.timeout(15000),
        });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 1000) {
            chunks.push(buf);
            break;
          }
        }
      } catch {
        await sleep(400 * attempt);
      }
    }
    await sleep(180);
  }
  if (!chunks.length) return 0;
  const combined = Buffer.concat(chunks);
  await fsp.writeFile(destPath, combined);
  return combined.length;
}

function buildValidPdfBuffer(title, subtitle, bodyLines) {
  const stripAccents = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[()\\]/g, ' ')
      .replace(/[^\x20-\x7E]/g, ' ');
  const lines = [
    'DU LICH NGHE AN - CAM NANG DIEN TU',
    '====================================================',
    stripAccents(title),
    stripAccents(subtitle),
    '----------------------------------------------------',
    ...bodyLines.map(stripAccents),
  ];
  let stream = 'BT\n/F1 14 Tf\n50 770 Td\n';
  lines.forEach((line, idx) => {
    if (idx === 1) stream += '/F1 10 Tf\n';
    if (idx === 2) stream += '/F1 13 Tf\n';
    if (idx === 3) stream += '/F1 11 Tf\n';
    stream += `(${line.slice(0, 88)}) Tj\n0 -20 Td\n`;
  });
  stream += 'ET\n';

  const objects = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
  );
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  );
  objects.push(
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`,
  );

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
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
        requestBody: {
          name: remoteName,
          parents: [folderId],
        },
        media: {
          mimeType,
          body: fs.createReadStream(filePath),
        },
        fields: 'id,mimeType,size',
      });
      if (res.data?.id) {
        return {
          id: res.data.id,
          url: `/api/media/drive/${encodeURIComponent(res.data.id)}`,
          mimeType: res.data.mimeType || mimeType,
          size: Number(res.data.size) || fs.statSync(filePath).size,
        };
      }
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(1000 * attempt);
    }
  }
  throw new Error(`Upload failed for ${remoteName}`);
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current], current);
    }
  });
  await Promise.all(runners);
  return results;
}

// ======================= CURATED NGHE AN DATASETS =======================

const FIGURES_DATA = [
  ['DN-PHAN-BOI-CHAU', 'Phan Bội Châu', 'Phan Văn San', 'Sào Nam', 'Phan Boi Chau', 'Nhà yêu nước', 'Chí sĩ cách mạng tiền bối', 'Cận đại', 'Nam Đàn, Nghệ An'],
  ['DN-NGUYEN-TRUONG-TO', 'Nguyễn Trường Tộ', 'Nguyễn Trường Tộ', 'Bùi Dị', 'Nguyen Truong To', 'Nhà cải cách', 'Nhà tư tưởng canh tân', 'Triều Nguyễn', 'Hưng Nguyên, Nghệ An'],
  ['DN-MAI-HAC-DE', 'Mai Hắc Đế', 'Mai Thúc Loan', 'Mai Hắc Đế', 'Emperor Mai Hac De', 'Anh hùng dân tộc', 'Hoàng đế nước Vạn An', 'Thế kỷ VIII', 'Nam Đàn, Nghệ An'],
  ['DN-NGUYEN-XI', 'Nguyễn Xí', 'Nguyễn Xí', 'Cương Quốc Công', 'Nguyen Xi', 'Khai quốc công thần', 'Thái sư Cương Quốc Công', 'Lê sơ', 'Nghi Lộc, Nghệ An'],
  ['DN-HO-XUAN-HUONG', 'Hồ Xuân Hương', 'Hồ Xuân Hương', 'Bà Chúa Thơ Nôm', 'Ho Xuan Huong', 'Danh nhân văn hóa', 'Bà Chúa Thơ Nôm', 'Thế kỷ XVIII - XIX', 'Quỳnh Lưu, Nghệ An'],
  ['DN-LE-HONG-PHONG', 'Lê Hồng Phong', 'Lê Huy Doãn', 'Lê Hồng Phong', 'Le Hong Phong', 'Nhà cách mạng', 'Tổng Bí thư Đảng Cộng sản Đông Dương', 'Hiện đại', 'Hưng Nguyên, Nghệ An'],
  ['DN-NGUYEN-THI-MINH-KHAI', 'Nguyễn Thị Minh Khai', 'Nguyễn Thị Vịnh', 'Minh Khai', 'Nguyen Thi Minh Khai', 'Nhà cách mạng', 'Nữ anh hùng cách mạng', 'Hiện đại', 'Thành phố Vinh, Nghệ An'],
  ['DN-PHAM-HONG-THAI', 'Phạm Hồng Thái', 'Phạm Thành Tích', 'Hồng Thái', 'Pham Hong Thai', 'Liệt sĩ cách mạng', 'Người anh hùng tiếng bom Sa Diện', 'Cận đại', 'Hưng Nguyên, Nghệ An'],
  ['DN-HO-TUNG-MAU', 'Hồ Tùng Mậu', 'Hồ Bá Cự', 'Ích Tắc', 'Ho Tung Mau', 'Nhà cách mạng', 'Tổng Thanh tra Chính phủ đầu tiên', 'Hiện đại', 'Quỳnh Lưu, Nghệ An'],
  ['DN-DANG-THUC-HUA', 'Đặng Thúc Hứa', 'Đặng Thúc Hứa', 'Ngọ Sinh', 'Dang Thuc Hua', 'Nhà yêu nước', 'Lãnh tụ phong trào Đông Du tại Thái Lan', 'Cận đại', 'Thanh Chương, Nghệ An'],
  ['DN-PHAN-DANG-LUU', 'Phan Đăng Lưu', 'Phan Đăng Lưu', 'Đông Tùng', 'Phan Dang Luu', 'Nhà cách mạng', 'Ủy viên Thường vụ Trung ương Đảng', 'Hiện đại', 'Yên Thành, Nghệ An'],
  ['DN-NGUYEN-DUY-TRINH', 'Nguyễn Duy Trinh', 'Nguyễn Đình Biền', 'Duy Trinh', 'Nguyen Duy Trinh', 'Nhà ngoại giao', 'Phó Thủ tướng, Bộ trưởng Ngoại giao', 'Hiện đại', 'Nghi Lộc, Nghệ An'],
  ['DN-TRAN-QUOC-HOAN', 'Trần Quốc Hoàn', 'Nguyễn Trọng Cảnh', 'Quốc Hoàn', 'Tran Quoc Hoan', 'Nhà lãnh đạo', 'Bộ trưởng Công an đầu tiên', 'Hiện đại', 'Nam Đàn, Nghệ An'],
  ['DN-DANG-THAI-MAI', 'Đặng Thai Mai', 'Đặng Thai Mai', 'Thanh Tuyền', 'Dang Thai Mai', 'Học giả - Nhà giáo', 'Giáo sư, Viện trưởng Viện Văn học', 'Hiện đại', 'Thanh Chương, Nghệ An'],
  ['DN-LE-THIET-HUNG', 'Lê Thiết Hùng', 'Lê Văn Nghiệm', 'Thiết Hùng', 'Le Thiet Hung', 'Danh tướng', 'Thiếu tướng đầu tiên của Quân đội nhân dân Việt Nam', 'Hiện đại', 'Hưng Nguyên, Nghệ An'],
  ['DN-HOANG-THI-LOAN', 'Bà Hoàng Thị Loan', 'Hoàng Thị Loan', 'Thân mẫu Bác Hồ', 'Mrs. Hoang Thi Loan', 'Nhân vật lịch sử', 'Thân mẫu Chủ tịch Hồ Chí Minh', 'Thế kỷ XIX', 'Nam Đàn, Nghệ An'],
  ['DN-LY-NHAT-QUANG', 'Lý Nhật Quang', 'Lý Nhật Quang', 'Uy Minh Vương', 'Ly Nhat Quang', 'Danh thần', 'Tri châu Nghệ An thời Lý', 'Thế kỷ XI', 'Đô Lương, Nghệ An'],
  ['DN-NGUYEN-CANH-HOAN', 'Nguyễn Cảnh Hoan', 'Nguyễn Cảnh Hoan', 'Tấn Quốc Công', 'Nguyen Canh Hoan', 'Danh tướng', 'Thái phó Tấn Quốc Công', 'Thế kỷ XVI', 'Đô Lương, Nghệ An'],
  ['DN-BACH-LIEU', 'Bạch Liêu', 'Bạch Liêu', 'Trạng nguyên Bạch Liêu', 'Bach Lieu', 'Danh sĩ', 'Trạng nguyên đầu tiên xứ Nghệ', 'Thời Trần', 'Yên Thành, Nghệ An'],
  ['DN-HO-HUU-NHAN', 'Hồ Sỹ Dương', 'Hồ Sỹ Dương', 'Đông Các Đại Học Sĩ', 'Ho Sy Duong', 'Danh thần - Sử gia', 'Thượng thư, Đông các Đại học sĩ', 'Thời Lê Trung hưng', 'Quỳnh Lưu, Nghệ An'],
  ['DN-DINH-BAT-TUY', 'Đinh Bạt Tụy', 'Đinh Bạt Tụy', 'Khê Đình', 'Dinh Bat Tuy', 'Danh thần', 'Hoàng giáp, Thượng thư thời Lê', 'Thế kỷ XVI', 'Hưng Nguyên, Nghệ An'],
  ['DN-NGUYEN-SI-SACH', 'Nguyễn Sĩ Sách', 'Nguyễn Sĩ Sách', 'Sĩ Sách', 'Nguyen Si Sach', 'Nhà cách mạng', 'Bí thư Kỳ bộ Trung Kỳ', 'Cận đại', 'Thanh Chương, Nghệ An'],
  ['DN-NGUYEN-THUC-TU', 'Nguyễn Thức Tự', 'Nguyễn Thức Tự', 'Sơn Phòng', 'Nguyen Thuc Tu', 'Nhà giáo dục', 'Bậc thầy đào tạo nhiều chí sĩ xứ Nghệ', 'Triều Nguyễn', 'Nghi Lộc, Nghệ An'],
  ['DN-PHAM-KINH-VY', 'Phạm Kinh Vỹ', 'Phạm Kinh Vỹ', 'Đô đốc Phạm Kinh Vỹ', 'Pham Kinh Vy', 'Danh tướng', 'Đô đốc thời Lê Trung hưng', 'Thế kỷ XVIII', 'Hưng Nguyên, Nghệ An'],
  ['DN-NGUYEN-CONG-TRU', 'Nguyễn Công Trứ', 'Nguyễn Công Trứ', 'Uy Viễn Tướng Công', 'Nguyen Cong Tru', 'Danh nhân - Thi sĩ', 'Dinh điền sứ, nhà thơ lớn', 'Triều Nguyễn', 'Nghệ Tĩnh'],
  ['DN-NGUYEN-THIEP', 'Nguyễn Thiếp', 'Nguyễn Thiếp', 'La Sơn Phu Tử', 'Nguyen Thiep', 'Danh sĩ', 'La Sơn Phu Tử, cố vấn Hoàng đế Quang Trung', 'Thế kỷ XVIII', 'Nghệ Tĩnh'],
  ['DN-VUONG-THUC-MAU', 'Vương Thúc Mậu', 'Vương Thúc Mậu', 'Trung Nghĩa', 'Vuong Thuc Mau', 'Thủ lĩnh Cần Vương', 'Anh hùng khởi nghĩa Chung Nghĩa binh', 'Cuối thế kỷ XIX', 'Nam Đàn, Nghệ An'],
  ['DN-NGUYEN-XUAN-ON', 'Nguyễn Xuân Ôn', 'Nguyễn Xuân Ôn', 'Ngọc Đường', 'Nguyen Xuan On', 'Thủ lĩnh Cần Vương', 'Tiến sĩ, lãnh tụ Cần Vương Nghệ An', 'Cuối thế kỷ XIX', 'Diễn Châu, Nghệ An'],
  ['DN-LE-DOAN-NHA', 'Lê Doãn Nhạ', 'Lê Doãn Nhạ', 'Cử nhân Cần Vương', 'Le Doan Nha', 'Thủ lĩnh Cần Vương', 'Phó tướng phong trào Cần Vương', 'Cuối thế kỷ XIX', 'Diễn Châu, Nghệ An'],
  ['DN-QUANG-TRUNG', 'Hoàng đế Quang Trung', 'Nguyễn Huệ', 'Quang Trung Hoàng Đế', 'Emperor Quang Trung', 'Anh hùng dân tộc', 'Người chọn núi Quyết xây Phượng Hoàng Trung Đô', 'Thế kỷ XVIII', 'Nghệ An - Tây Sơn'],
];

const FESTIVALS_DATA = [
  ['Lễ hội Làng Sen toàn quốc', 'Xã Kim Liên, Nam Đàn', 18.6756, 105.5552, 'Lễ hội văn hóa nghệ thuật quy mô lớn kỷ niệm ngày sinh Chủ tịch Hồ Chí Minh với rước ảnh Bác, hát dân ca Ví Giặm và hội trại truyền thống.', '2026-05-15', '2026-05-19'],
  ['Lễ hội Đền Cuông', 'Xã Diễn An, Diễn Châu', 18.9045, 105.6049, 'Lễ hội truyền thống tưởng nhớ Thục Phán An Dương Vương tổ chức rằm tháng Hai âm lịch với nghi lễ rước kiệu cổ truyền.', '2026-03-31', '2026-04-03'],
  ['Lễ hội Đền Cờn', 'Phường Quỳnh Phương, Hoàng Mai', 19.2309, 105.7369, 'Lễ hội nổi tiếng bậc nhất xứ Nghệ gắn với tục cầu ngư, lễ chạy ói và đua thuyền đầu xuân trên cửa biển Lạch Cờn.', '2026-03-07', '2026-03-10'],
  ['Lễ hội Đền Quả Sơn', 'Xã Bồi Sơn, Đô Lương', 18.9355, 105.2804, 'Lễ hội tưởng nhớ Uy Minh Vương Lý Nhật Quang với nghi thức rước thần bằng thuyền rồng trên dòng sông Lam.', '2026-03-08', '2026-03-10'],
  ['Lễ hội Đền Vua Mai', 'Thị trấn Nam Đàn, Nam Đàn', 18.7042, 105.5021, 'Tưởng niệm Hoàng đế Mai Hắc Đế với hội vật cổ truyền, đua thuyền, chọi gà và rước nước đầu xuân.', '2026-03-02', '2026-03-04'],
  ['Lễ hội Đền Chín Gian', 'Xã Châu Kim, Quế Phong', 19.5936, 104.8979, 'Lễ hội tâm linh lớn nhất của đồng bào dân tộc Thái miền Tây Nghệ An với nghi thức hiến trâu, nhảy sạp và cồng chiêng.', '2026-04-02', '2026-04-04'],
  ['Lễ hội Hang Bua', 'Xã Châu Tiến, Quỳ Châu', 19.5558, 105.0564, 'Lễ hội mùa xuân vùng cao Quỳ Châu với hát xuối, nhuôn, lăm, ném còn, khắc luống và thi người đẹp Hang Bua.', '2026-03-09', '2026-03-11'],
  ['Lễ hội Đền Đức Hoàng', 'Xã Phúc Thành, Yên Thành', 19.0274, 105.4690, 'Tưởng nhớ Sát Hải Đại Vương Hoàng Tá Thốn gắn với lễ rước sắc, diễn xướng dân gian và hội thả diều truyền thống.', '2026-03-18', '2026-03-20'],
  ['Lễ hội Đền Bạch Mã', 'Xã Võ Liệt, Thanh Chương', 18.7420, 105.3025, 'Lễ hội tưởng nhớ danh tướng Phan Đà thời khởi nghĩa Lam Sơn với lễ tế cổ truyền và các trò chơi dân gian vùng trung du.', '2026-03-26', '2026-03-28'],
  ['Lễ hội Đền Nguyễn Xí', 'Xã Khánh Hợp, Nghi Lộc', 18.8152, 105.6935, 'Lễ hội dòng họ và nhân dân tưởng nhớ Thái sư Cương Quốc Công Nguyễn Xí với nghi lễ dâng hương và rước kiệu trang nghiêm.', '2026-03-17', '2026-03-19'],
  ['Lễ hội Đền Vạn - Cửa Rào', 'Xã Xá Lượng, Tương Dương', 19.2858, 104.4272, 'Tưởng nhớ Đốc tướng Đoàn Nhữ Hài tại ngã ba sông Cửa Rào gắn với đua thuyền độc mộc và văn hóa đồng bào Thái, Khơ Mú.', '2026-03-08', '2026-03-10'],
  ['Lễ hội Sông nước Cửa Lò', 'Thị xã Cửa Lò', 18.8045, 105.7210, 'Lễ hội khai trương du lịch biển Cửa Lò với chương trình nghệ thuật ánh sáng, bắn pháo hoa và các giải thể thao biển.', '2026-04-28', '2026-05-02'],
  ['Lễ hội Cầu Ngư Cửa Hội', 'Phường Nghi Hải, Cửa Lò', 18.7610, 105.7520, 'Nghi lễ cầu cho mưa thuận gió hòa, tôm cá đầy khoang của ngư dân ven biển Nghệ An đầu mùa ra khơi.', '2026-03-12', '2026-03-14'],
  ['Lễ hội Chùa Đại Tuệ', 'Xã Nam Anh, Nam Đàn', 18.7584, 105.5349, 'Lễ hội tâm linh trên đỉnh núi Đại Huệ cầu quốc thái dân an, kết hợp thưởng ngoạn biển mây và vườn hồng cổ Nam Anh.', '2026-02-26', '2026-03-02'],
  ['Lễ hội Đền Hồng Sơn', 'Phường Hồng Sơn, TP Vinh', 18.6625, 105.6762, 'Lễ hội văn hóa tín ngưỡng tiêu biểu giữa lòng thành phố Vinh với lễ tế cổ truyền, hát chầu văn và trình diễn áo dài di sản.', '2026-04-12', '2026-04-14'],
  ['Lễ hội Đền - Chùa Rú Gám', 'Xã Xuân Thành, Yên Thành', 18.9850, 105.4634, 'Lễ hội mùa xuân gắn với không gian sinh thái rừng thông Rú Gám và các hoạt động lễ Phật, hát Ví Giặm.', '2026-03-05', '2026-03-07'],
  ['Lễ hội Đền Quang Trung Núi Quyết', 'Phường Trung Đô, TP Vinh', 18.6486, 105.6966, 'Kỷ niệm chiến thắng Ngọc Hồi - Đống Đa và tưởng niệm Hoàng đế Quang Trung tại Phượng Hoàng Trung Đô.', '2026-02-21', '2026-02-23'],
  ['Lễ hội Đền Đô Lương - Nậm Nơn', 'Huyện Tương Dương', 19.2950, 104.4510, 'Lễ hội văn hóa sông nước miền Tây xứ Nghệ quy tụ đội đua thuyền truyền thống các bản làng dọc sông Lam.', '2026-04-18', '2026-04-20'],
  ['Lễ hội Lồng Tồng Mường Lống', 'Xã Mường Lống, Kỳ Sơn', 19.5320, 104.3479, 'Lễ hội xuống đồng đầu năm của đồng bào Mông trên cổng trời Mường Lống với thổi khèn, ném pao và phiên chợ vùng cao.', '2026-02-24', '2026-02-26'],
  ['Lễ hội Môn Sơn - Lục Dạ', 'Xã Môn Sơn, Con Cuông', 18.9612, 104.8655, 'Lễ hội truyền thống vùng đệm Vườn Quốc gia Pù Mát tôn vinh văn hóa Thái và cội nguồn cách mạng miền Tây Nghệ An.', '2026-04-22', '2026-04-24'],
  ['Lễ hội Uống rượu cần Bản Nưa', 'Xã Yên Khê, Con Cuông', 19.0190, 104.8812, 'Sinh hoạt văn hóa cộng đồng đặc sắc của đồng bào Thái Con Cuông với điệu múa lăm vông, khắc luống và ẩm thực bản địa.', '2026-05-01', '2026-05-03'],
  ['Lễ hội Đền Làng Hiếu', 'Thị xã Thái Hòa', 19.3185, 105.4355, 'Lễ hội văn hóa vùng Phủ Quỳ với nghi thức rước kiệu, biểu diễn cồng chiêng và giao lưu văn nghệ dân gian.', '2026-03-21', '2026-03-23'],
  ['Lễ hội Cồng chiêng Phủ Quỳ', 'Huyện Nghĩa Đàn', 19.3610, 105.4512, 'Ngày hội văn hóa các dân tộc miền Tây Bắc Nghệ An kết hợp tham quan cánh đồng hoa hướng dương Nghĩa Đàn.', '2026-12-20', '2026-12-23'],
  ['Lễ hội Đền Thánh Mẫu Quỳnh Đôi', 'Xã Quỳnh Đôi, Quỳnh Lưu', 19.1543, 105.6637, 'Lễ hội làng khoa bảng Quỳnh Đôi tôn vinh truyền thống hiếu học và nghệ thuật tuồng, ca trù cổ truyền.', '2026-03-14', '2026-03-16'],
  ['Lễ hội Đền Chiêu Trưng - Bến Thủy', 'Phường Bến Thủy, TP Vinh', 18.6470, 105.6995, 'Lễ hội tưởng nhớ công đức tiền nhân bên bờ sông Lam kết hợp giao lưu dân ca Ví Giặm trên thuyền rồng.', '2026-06-12', '2026-06-14'],
  ['Lễ hội Hoa Hướng Dương Nghĩa Đàn', 'Xã Nghĩa Lâm, Nghĩa Đàn', 19.3782, 105.4025, 'Sự kiện du lịch sinh thái rực rỡ sắc vàng mỗi độ đông về thu hút hàng vạn du khách check-in và thưởng thức đặc sản Phủ Quỳ.', '2026-12-15', '2026-12-30'],
];

const EVENTS_DATA = [
  ['Tuần Văn hóa - Du lịch Nghệ An 2026', 'Quảng trường Hồ Chí Minh, TP Vinh', 18.6715, 105.6920, 'Chuỗi sự kiện quảng bá điểm đến, không gian ẩm thực xứ Nghệ, triển lãm ảnh nghệ thuật và trình diễn dân ca Ví Giặm.', '2026-05-15', '2026-05-22'],
  ['Festival Dân ca Ví Giặm Nghệ Tĩnh', 'Nhà hát Dân ca Nghệ An, TP Vinh', 18.6695, 105.6892, 'Liên hoan các câu lạc bộ dân ca Ví Giặm tiêu biểu trong và ngoài tỉnh tôn vinh Di sản văn hóa phi vật thể đại diện nhân loại.', '2026-08-05', '2026-08-10'],
  ['Giải Marathon Về nguồn Làng Sen', 'Khu di tích Kim Liên - TP Vinh', 18.6756, 105.5552, 'Giải chạy kết nối các cung đường di sản từ thành phố Vinh về quê Bác Nam Đàn với sự tham gia của hàng nghìn vận động viên.', '2026-05-17', '2026-05-17'],
  ['Hội chợ Ẩm thực & Đặc sản Xứ Nghệ', 'Công viên Trung tâm TP Vinh', 18.6682, 105.6870, 'Giới thiệu các món ngon nổi tiếng như súp lươn, nhút Thanh Chương, tương Nam Đàn, cam Vinh và sản phẩm OCOP 21 huyện thị.', '2026-06-18', '2026-06-24'],
  ['Đêm nhạc Ánh sáng Biển Cửa Lò', 'Quảng trường Bình Minh, Cửa Lò', 18.8058, 105.7215, 'Chương trình nghệ thuật mùa hè sôi động bên bờ biển Cửa Lò kết hợp trình diễn drone light và ẩm thực hải sản đêm.', '2026-06-27', '2026-06-28'],
  ['Triển lãm Di sản Xô Viết Nghệ Tĩnh', 'Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh', 18.6719, 105.6694, 'Trưng bày hơn 300 tư liệu, hiện vật gốc và trải nghiệm số hóa VR 360° về phong trào Xô Viết Nghệ Tĩnh 1930-1931.', '2026-09-02', '2026-09-20'],
  ['Ngày hội Du lịch Sinh thái Pù Mát', 'Vườn Quốc gia Pù Mát, Con Cuông', 19.0575, 104.8607, 'Trải nghiệm trekking rừng nguyên sinh, chèo thuyền sông Giăng, thưởng thức cá mát nướng và giao lưu bản Thái.', '2026-04-10', '2026-04-12'],
  ['Hành trình Tri ân Truông Bồn', 'Khu di tích lịch sử Truông Bồn, Đô Lương', 18.7863, 105.4111, 'Chương trình nghệ thuật thắp nến tri ân các anh hùng liệt sĩ thanh niên xung phong tại tọa độ lửa Truông Bồn.', '2026-10-30', '2026-10-31'],
  ['Phiên chợ Vùng cao Mường Lống', 'Xã Mường Lống, Kỳ Sơn', 19.5320, 104.3479, 'Không gian giao thương thổ cẩm, dược liệu, đào mận vùng cao và trình diễn khèn Mông giữa biển mây Kỳ Sơn.', '2026-03-07', '2026-03-08'],
  ['Ngày hội Làng nghề Dệt thổ cẩm Hoa Tiến', 'Bản Hoa Tiến, Quỳ Châu', 19.6271, 104.9988, 'Tôn vinh nghệ nhân dệt thổ cẩm, nhuộm chàm tự nhiên và trưng bày thời trang ứng dụng từ thổ cẩm người Thái.', '2026-04-25', '2026-04-26'],
  ['Giải Đua thuyền truyền thống Sông Lam', 'Bến Thủy - Cầu Cửa Hội', 18.6520, 105.7040, 'Quy tụ các đội thuyền nam nữ mạnh nhất vùng hạ lưu sông Lam tranh tài nhân dịp Quốc khánh 2/9.', '2026-09-01', '2026-09-02'],
  ['Ngày hội Sách và Văn hóa Đọc Nghệ An', 'Phố đi bộ Hồ Tùng Mậu, TP Vinh', 18.6725, 105.6910, 'Hội sách ngoài trời, tọa đàm về danh nhân xứ Nghệ và trưng bày ấn phẩm số về lịch sử văn hóa Nghệ An.', '2026-04-19', '2026-04-23'],
  ['Tuần lễ Cam Vinh & Nông sản Xứ Nghệ', 'Đại lộ Lê Nin, TP Vinh', 18.6850, 105.6895, 'Quảng bá thương hiệu cam Xã Đoài, cam Quỳ Hợp, chè Thanh Chương và kết nối du lịch nông nghiệp trải nghiệm.', '2026-11-10', '2026-11-16'],
  ['Lễ hội Cắm trại & Âm nhạc Eo Gió Nam Đàn', 'Vườn sinh thái Eo Gió, Nam Đàn', 18.7082, 105.5990, 'Không gian glamping cuối tuần, nhạc acoustic ngoài trời và trải nghiệm hái quả tại nông trại sinh thái Nam Giang.', '2026-10-10', '2026-10-12'],
  ['Triển lãm Ảnh Nghệ thuật Sắc màu Nghệ An', 'Trung tâm Văn hóa tỉnh Nghệ An', 18.6708, 105.6898, 'Giới thiệu 150 tác phẩm nhiếp ảnh xuất sắc ghi lại vẻ đẹp biển đảo, đại ngàn miền Tây và di sản con người xứ Nghệ.', '2026-07-18', '2026-07-28'],
  ['Đêm thơ Nguyên tiêu Làng Quỳnh Đôi', 'Xã Quỳnh Đôi, Quỳnh Lưu', 19.1543, 105.6637, 'Đêm thơ truyền thống tri ân Nữ sĩ Hồ Xuân Hương cùng các tác phẩm thơ ca đương đại xứ Nghệ.', '2026-03-03', '2026-03-03'],
  ['Hội thi Trình diễn Ẩm thực Biển Diễn Thành', 'Bãi biển Diễn Thành, Diễn Châu', 18.9720, 105.6080, 'Cuộc thi chế biến hải sản tươi sống và quảng bá du lịch biển kết hợp sinh thái Mường Thanh Diễn Lâm.', '2026-06-12', '2026-06-14'],
  ['Hành trình Caravan Khám phá Miền Tây Nghệ An', 'TP Vinh - Con Cuông - Tương Dương - Kỳ Sơn', 19.0575, 104.8607, 'Đoàn xe du lịch tự lái khám phá cung đường Quốc lộ 7 huyền thoại, thác Kèm, rừng săng lẻ và cổng trời Mường Lống.', '2026-11-20', '2026-11-23'],
  ['Ngày hội Du lịch Số & Trải nghiệm VR 360°', 'Quảng trường Hồ Chí Minh, TP Vinh', 18.6715, 105.6920, 'Ra mắt bản đồ du lịch thông minh, trợ lý AI du lịch và khu vực kính thực tế ảo tham quan 30 di tích Nghệ An.', '2026-09-27', '2026-09-29'],
  ['Chương trình Nghệ thuật Đêm trăng Làng Sen', 'Khu di tích Kim Liên, Nam Đàn', 18.6756, 105.5552, 'Đêm biểu diễn hát phường vải, trình diễn áo dài bên đầm sen Kim Liên phục vụ du khách mùa sen nở.', '2026-05-19', '2026-05-20'],
  ['Liên hoan Ẩm thực Dược liệu Pù Mát', 'Con Cuông, Nghệ An', 19.0492, 104.8826, 'Trải nghiệm chế biến trà cà gai leo, giảo cổ lam, mật ong rừng và các món ăn dưỡng sinh từ dược liệu Pù Mát.', '2026-08-21', '2026-08-23'],
  ['Ngày hội Thể thao Biển & Thả diều Cửa Lò', 'Bãi biển Cửa Lò', 18.8120, 105.7190, 'Thi đấu bóng chuyền bãi biển, chèo SUP, lướt ván và lễ hội diều nghệ thuật khổng lồ trên bầu trời biển Cửa Lò.', '2026-07-04', '2026-07-06'],
  ['Lễ hội Mùa hồng cổ Nam Anh', 'Xã Nam Anh, Nam Đàn', 18.7565, 105.5315, 'Mùa thu hoạch hồng giòn, hồng trứng đặc sản chân núi Đại Huệ kết hợp chụp ảnh check-in vườn hồng trăm tuổi.', '2026-10-15', '2026-11-05'],
  ['Giao lưu Văn hóa Việt - Lào Cửa khẩu Nậm Cắn', 'Huyện Kỳ Sơn, Nghệ An', 19.4640, 104.1010, 'Sự kiện giao lưu văn nghệ, ẩm thực và kết nối tour du lịch xuyên biên giới Nghệ An - Xiêng Khoảng.', '2026-12-01', '2026-12-03'],
];

const ARTIFACT_TEMPLATES = [
  ['Trống đồng Làng Vạc', 'Hiện vật khảo cổ', 'Thế kỷ II - I TCN', 'Đồng thau', 'Đường kính mặt 42 cm, cao 34 cm'],
  ['Chuông đồng cổ Chùa Cần Linh', 'Đồ thờ tự', 'Thế kỷ XVIII', 'Đồng đúc', 'Cao 115 cm, đường kính miệng 62 cm'],
  ['Bia đá cổ Đền Cuông', 'Bia ký Hán Nôm', 'Triều Lê Trung hưng', 'Đá xanh nguyên khối', '165 × 82 × 18 cm'],
  ['Sắc phong triều Nguyễn Đền Cờn', 'Tài liệu cổ', 'Năm Minh Mạng thứ 2 (1821)', 'Giấy dó vẽ rồng thếp vàng', '128 × 50 cm'],
  ['Khung cửi dệt vải bà Hoàng Thị Loan', 'Hiện vật lịch sử', 'Cuối thế kỷ XIX', 'Gỗ xoan và tre', '172 × 98 × 125 cm'],
  ['Bộ phản gỗ nhà cụ Phó bảng Nguyễn Sinh Sắc', 'Hiện vật lưu niệm', 'Đầu thế kỷ XX', 'Gỗ mít nguyên tấm', '210 × 150 × 52 cm'],
  ['Rương gỗ đựng sách chữ Hán cụ Phó bảng', 'Hiện vật sinh hoạt', 'Cuối thế kỷ XIX', 'Gỗ lim', '78 × 46 × 42 cm'],
  ['Chiếc võng gai tuổi thơ Bác Hồ', 'Hiện vật lịch sử', 'Cuối thế kỷ XIX', 'Sợi gai đan thủ công', 'Dài 225 cm'],
  ['Cờ đỏ búa liềm phong trào Xô Viết Nghệ Tĩnh', 'Hiện vật cách mạng', 'Năm 1930', 'Vải phin đỏ nhuộm thủ công', '110 × 75 cm'],
  ['Máy in đá tuyên truyền Xô Viết 1930-1931', 'Hiện vật cách mạng', 'Năm 1930', 'Đá li-tô và khung gỗ', '64 × 48 × 22 cm'],
  ['Trống thúc biểu tình nông dân Hưng Nguyên', 'Hiện vật cách mạng', 'Tháng 9/1930', 'Gỗ mít và da trâu', 'Đường kính 58 cm, cao 72 cm'],
  ['Bản thảo Việt Nam Vong Quốc Sử', 'Tư liệu lịch sử', 'Đầu thế kỷ XX', 'Giấy bản in mộc bản', '26 × 17 cm'],
  ['Kiệu bát cống sơn son thếp vàng Đền Quả Sơn', 'Đồ nghi lễ', 'Thế kỷ XIX', 'Gỗ dổi sơn son thếp vàng', '240 × 92 × 185 cm'],
  ['Hoành phi cổ “Vạn Cổ Anh Linh”', 'Mộc bản - Hoành phi', 'Thế kỷ XIX', 'Gỗ mít thếp vàng', '220 × 85 cm'],
  ['Tượng đồng Uy Minh Vương Lý Nhật Quang', 'Tượng thờ', 'Thế kỷ XVIII', 'Đồng hun cổ', 'Cao 138 cm'],
  ['Ấn đồng cổ Phượng Hoàng Trung Đô', 'Hiện vật hoàng triều', 'Cuối thế kỷ XVIII', 'Đồng nguyên chất', '11 × 11 × 14 cm'],
  ['Gạch vồ xây thành Phượng Hoàng Trung Đô', 'Hiện vật kiến trúc', 'Năm 1788', 'Đất nung già lửa', '38 × 18 × 7 cm'],
  ['Chiêng đồng cổ dân tộc Thái Quỳ Châu', 'Nhạc cụ dân tộc', 'Thế kỷ XIX', 'Đồng pha thiếc', 'Đường kính 52 cm'],
  ['Khèn bè thủ công người Thái Con Cuông', 'Nhạc cụ dân tộc', 'Thế kỷ XX', 'Nứa tép và gỗ pơ mu', 'Dài 96 cm'],
  ['Áo cóm và váy thổ cẩm cổ bản Hoa Tiến', 'Trang phục truyền thống', 'Đầu thế kỷ XX', 'Tơ tằm nhuộm chàm tự nhiên', 'Bộ 2 mảnh'],
  ['Bình gốm cổ di chỉ Quỳnh Văn', 'Hiện vật khảo cổ', 'Cách ngày nay ~4.000 năm', 'Đất nung đáy nhọn', 'Cao 28 cm, miệng 19 cm'],
  ['Rìu đá có vai văn hóa Quỳnh Văn', 'Hiện vật khảo cổ', 'Hậu kỳ Đá mới', 'Đá bazan mài nhẵn', '11,5 × 6,2 cm'],
  ['Mảnh bom và bi đông của Đại đội 317 Truông Bồn', 'Kỷ vật chiến tranh', 'Năm 1968', 'Nhôm và hợp kim thép', 'Cao 21 cm'],
  ['Nhật ký chiến trường Truông Bồn', 'Kỷ vật lịch sử', 'Năm 1968', 'Giấy vở học sinh', '18 × 13 cm'],
  ['Lư hương đá chạm rồng Đền Vua Mai', 'Đồ thờ bằng đá', 'Thế kỷ XVIII', 'Đá xanh Thanh Nghệ', 'Cao 95 cm, đường kính 68 cm'],
  ['Câu đối sơn mài cổ Nhà thờ họ Hồ Quỳnh Đôi', 'Di sản Hán Nôm', 'Thế kỷ XIX', 'Gỗ vàng tâm thếp bạc', '260 × 32 cm'],
  ['Mô hình thuyền rồng lễ hội Đền Cờn', 'Hiện vật văn hóa biển', 'Thế kỷ XX', 'Gỗ kiền kiền chạm khắc', '180 × 45 × 72 cm'],
  ['Chum sành đựng tương cổ truyền Nam Đàn', 'Hiện vật làng nghề', 'Giữa thế kỷ XX', 'Đất sét nung tráng men nâu', 'Cao 65 cm, bụng 48 cm'],
  ['Bộ chén trà gốm sứ cổ nhà lưu niệm Phan Bội Châu', 'Hiện vật lưu niệm', 'Đầu thế kỷ XX', 'Gốm men lam', 'Bộ 1 ấm 4 chén'],
  ['Đèn bão và la bàn hành quân Quân khu 4', 'Hiện vật quân sự', 'Thập niên 1960', 'Thép tráng men và đồng', 'Cao 31 cm'],
];

const AMENITY_TEMPLATES = [
  ['Bãi đỗ xe du lịch trung tâm', 'Central Tourist Parking', 'Bãi đỗ xe', 'Tiền mặt / QR', 'parking'],
  ['Trạm thông tin và hướng dẫn du khách', 'Visitor Information Desk', 'Thông tin du lịch', 'Miễn phí', 'info'],
  ['Hệ thống xe điện tham quan nội khu', 'Internal Electric Shuttle', 'Vận chuyển nội khu', 'Tiền mặt / Chuyển khoản', 'shuttle'],
  ['Nhà vệ sinh công cộng chuẩn du lịch', 'Standard Public Restroom', 'Vệ sinh công cộng', 'Miễn phí', 'restroom'],
  ['Trạm nghỉ chân và nước uống miễn phí', 'Rest Pavilion & Drinking Water', 'Điểm nghỉ chân', 'Miễn phí', 'rest'],
  ['Không gian trưng bày đặc sản OCOP Nghệ An', 'Nghe An OCOP Specialty Shop', 'Mua sắm - Lưu niệm', 'Tiền mặt / QR / Thẻ', 'shop'],
  ['Quầy bán vé và soát vé điện tử QR', 'E-Ticket & QR Gate', 'Bán vé', 'QR / Thẻ / Tiền mặt', 'ticket'],
  ['Điểm sơ cứu y tế và hỗ trợ khẩn cấp', 'First Aid & Emergency Station', 'Y tế', 'Miễn phí', 'medical'],
  ['Trạm phát Wi-Fi công cộng tốc độ cao', 'Free Public Wi-Fi Hotspot', 'Tiện ích số', 'Miễn phí', 'wifi'],
  ['Trạm sạc pin điện thoại và xe điện', 'EV & Mobile Charging Station', 'Năng lượng xanh', 'QR / Ứng dụng', 'charging'],
  ['Khu vực check-in và bảng bản đồ số QR', 'Smart QR Map & Check-in Point', 'Điểm check-in', 'Miễn phí', 'camera'],
  ['Nhà hàng ẩm thực đặc sản xứ Nghệ', 'Nghe An Traditional Restaurant', 'Ẩm thực', 'Tiền mặt / QR / Thẻ', 'dining'],
  ['Quán cà phê vườn view cảnh quan', 'Scenic Garden Coffee Lounge', 'Giải khát', 'Tiền mặt / QR', 'coffee'],
  ['Khu gửi hành lý và tủ khóa thông minh', 'Smart Luggage Locker', 'Tiện ích hành khách', 'QR / Tiền mặt', 'locker'],
  ['Lối đi và xe lăn hỗ trợ người khuyết tật', 'Accessible Ramp & Wheelchair Desk', 'Hỗ trợ tiếp cận', 'Miễn phí', 'accessible'],
  ['Điểm cho thuê áo dài và trang phục dân tộc', 'Traditional Costume Rental', 'Trải nghiệm văn hóa', 'Tiền mặt / QR', 'costume'],
  ['Khu vui chơi gia đình và trẻ em ngoài trời', 'Family & Kids Play Area', 'Giải trí gia đình', 'Miễn phí', 'family'],
  ['Trạm thuyết minh tự động đa ngôn ngữ', 'Multilingual Audio Guide Kiosk', 'Thuyết minh số', 'Miễn phí / QR', 'audio'],
  ['Bến thuyền du lịch sinh thái sông nước', 'Eco Boat Pier', 'Bến thuyền', 'Tiền mặt / QR', 'boat'],
  ['Điểm cho thuê xe đạp tham quan làng quê', 'Village Bicycle Rental', 'Xe đạp du lịch', 'Tiền mặt / QR', 'bike'],
  ['Nhà homestay cộng đồng đạt chuẩn', 'Certified Community Homestay', 'Lưu trú cộng đồng', 'Chuyển khoản / Tiền mặt', 'stay'],
  ['Khu cắm trại ngoài trời và bếp nướng BBQ', 'Outdoor Camping & BBQ Zone', 'Cắm trại', 'Tiền mặt / QR', 'camp'],
  ['Quầy bán hương hoa và lễ vật văn minh', 'Incense & Offering Counter', 'Tâm linh', 'Tiền mặt / QR', 'temple'],
  ['Bãi tắm nước ngọt và phòng thay đồ biển', 'Freshwater Shower & Changing Room', 'Tiện ích bãi biển', 'Tiền mặt / QR', 'beach'],
];

const HAN_NOM_TEMPLATES = [
  ['Hoành phi', '萬古英靈', 'Vạn cổ anh linh', 'Khí thiêng anh linh lưu truyền muôn thuở'],
  ['Hoành phi', '飲水思源', 'Ẩm thủy tư nguyên', 'Uống nước nhớ nguồn, tri ân công đức tiền nhân'],
  ['Hoành phi', '德流光大', 'Đức lưu quang đại', 'Đức độ sáng ngời lưu truyền rộng lớn'],
  ['Hoành phi', '護國庇民', 'Hộ quốc tý dân', 'Bảo vệ đất nước, che chở nhân dân'],
  ['Hoành phi', '忠義千秋', 'Trung nghĩa thiên thu', 'Tấm lòng trung nghĩa rạng rỡ ngàn thu'],
  ['Câu đối', '江山鍾秀氣；人物煥文光', 'Giang sơn chung tú khí; Nhân vật hoán văn quang', 'Non sông hun đúc khí thiêng; Nhân tài tỏa rạng ánh sáng văn hiến'],
  ['Câu đối', '紅山千古峙；藍水萬年流', 'Hồng Sơn thiên cổ trĩ; Lam Thủy vạn niên lưu', 'Núi Hồng ngàn năm sừng sững; Sông Lam muôn thuở chảy dài'],
  ['Câu đối', '靈祠光日月；盛德配乾坤', 'Linh từ quang nhật nguyệt; Thịnh đức phối càn khôn', 'Đền thiêng sáng tựa nhật nguyệt; Đức lớn sánh cùng trời đất'],
  ['Câu đối', '文獻百年傳祖德；科名奕世振家聲', 'Văn hiến bách niên truyền tổ đức; Khoa danh dịch thế chấn gia thanh', 'Văn hiến trăm năm lưu đức tổ; Khoa bảng nhiều đời rạng tiếng nhà'],
  ['Bia ký', '重修靈祠碑記', 'Trùng tu linh từ bi ký', 'Văn bia ghi chép công đức nhân dân trùng tu ngôi đền thiêng'],
  ['Sắc phong', '敕封上等神護國保民', 'Sắc phong Thượng đẳng thần Hộ quốc Bảo dân', 'Sắc phong của triều đình tôn vinh vị thần có công giữ nước giúp dân'],
  ['Đại tự', '正氣長存', 'Chính khí trường tồn', 'Khí phách ngay thẳng mãi mãi trường tồn'],
  ['Đại tự', '至誠感神', 'Chí thành cảm thần', 'Lòng thành sâu sắc cảm thông tới trời đất thần linh'],
  ['Hoành phi', '山高水長', 'Sơn cao thủy trường', 'Công đức cao như núi, dài như dòng sông'],
  ['Câu đối', '蓮村生聖哲；藍水映丹心', 'Liên Thôn sinh thánh triết; Lam Thủy ánh đan tâm', 'Làng Sen sinh bậc vĩ nhân; Sông Lam soi rọi tấm lòng son'],
];

async function main() {
  const manifest = loadManifest();
  const drive = createDriveClient();
  const client = new Client({
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 5432),
    user: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE,
  });
  await client.connect();

  try {
    // ---------------------------------------------------------
    // 0. FIX MOJIBAKE IN site_ui_translations
    // ---------------------------------------------------------
    console.log('\n[Step 0] Fixing mojibake strings in site_ui_translations...');
    const mojibakeFixes = [
      ['pattern:destination-count', '{{count}} điểm đến'],
      ['pattern:month', 'Tháng {{month}}'],
      ['pattern:page-records', 'Trang {{page}} · {{count}} bản ghi'],
      ['pattern:record-count', '{{count}} bản ghi'],
      ['pattern:removed-place', 'Đã bỏ {{place}} khỏi danh sách hành trình.'],
      ['pattern:statistics-error', 'Không thể tải thống kê (HTTP {{status}}).'],
    ];
    for (const [key, vi] of mojibakeFixes) {
      await client.query(
        `UPDATE site_ui_translations SET vi = $1, updated_at = now() WHERE translation_key = $2`,
        [vi, key],
      );
    }
    console.log(`  Fixed ${mojibakeFixes.length} UI translation patterns.`);

    // Load 40 real destinations from PostgreSQL
    const destRes = await client.query(`
      SELECT id, ma_thuc_the, ten_tieng_viet, ten_tieng_anh, loai_thuc_the, cap_do, dia_chi_cu, vi_do, kinh_do
      FROM thuc_the_diem_den
      ORDER BY CASE cap_do WHEN 'zone' THEN 0 WHEN 'sub-zone' THEN 1 ELSE 2 END, id
      LIMIT 60
    `);
    const dests = destRes.rows;
    if (dests.length < 30) {
      throw new Error(`Expected >= 30 destinations in thuc_the_diem_den, found ${dests.length}`);
    }

    // ---------------------------------------------------------
    // 1. DOWNLOAD / GENERATE REAL MEDIA FILES LOCALLY INTO database/
    // ---------------------------------------------------------
    console.log('\n[Step 1] Downloading & generating media assets locally in database/...');

    const localFallbackImgs = await listLocalFallbackImages();
    const localFallback360 = listLocalFallback360();
    const localFallbackVids = listLocalFallbackVideos();

    // Fetch Wikimedia lists sequentially (gentle rate limiting)
    const wikiImageCats = [
      'Category:Temples_in_Vietnam',
      'Category:Beaches_of_Vietnam',
      'Category:National_parks_of_Vietnam',
      'Category:Museums_in_Vietnam',
      'Category:Vietnamese_festivals',
    ];
    const wikiImages = [];
    for (const cat of wikiImageCats) {
      const list = await listWikimediaCategoryFiles(cat, { limit: 35, thumbWidth: 1200, mediaKind: 'image' });
      wikiImages.push(...list);
      await sleep(250);
    }
    const wiki360 = await listWikimediaCategoryFiles(
      'Category:360°_panoramas_with_equirectangular_projection',
      { limit: 40, thumbWidth: 2048, mediaKind: 'image' },
    );
    await sleep(250);
    const wikiVideoCats = [
      'Category:Videos_of_waterfalls',
      'Category:Videos_of_beaches',
      'Category:Videos_of_rivers',
      'Category:Videos_of_forests',
    ];
    const wikiVideos = [];
    for (const cat of wikiVideoCats) {
      const list = await listWikimediaCategoryFiles(cat, {
        limit: 25,
        mediaKind: 'video',
        maxBytes: 4 * 1024 * 1024,
      });
      wikiVideos.push(...list);
      await sleep(250);
    }
    console.log(
      `  Wikimedia catalog fetched: ${wikiImages.length} images, ${wiki360.length} 360 panoramas, ${wikiVideos.length} compact videos.`,
    );

    // Helper to ensure N local image files in a target subdir
    let wikiImgCursor = 0;
    let fallbackImgCursor = 0;
    async function prepareImageSet(groupName, targetSubdir, count) {
      const dir = path.join(DB_DIR, targetSubdir, 'auto-seed');
      await fsp.mkdir(dir, { recursive: true });
      const prepared = [];
      for (let i = 0; i < count; i++) {
        const key = `${groupName}-${String(i + 1).padStart(2, '0')}`;
        const destPath = path.join(dir, `${key}.jpg`);
        let bytes = fs.existsSync(destPath) ? fs.statSync(destPath).size : 0;
        if (bytes < 4000) {
          let downloaded = 0;
          while (wikiImgCursor < wikiImages.length && downloaded === 0) {
            const candidate = wikiImages[wikiImgCursor++];
            downloaded = await downloadFile(candidate.url, destPath, { minBytes: 5000, maxBytes: 4 * 1024 * 1024 });
            if (downloaded > 0) await sleep(120);
          }
          if (downloaded === 0 && localFallbackImgs.length > 0) {
            const src = localFallbackImgs[fallbackImgCursor++ % localFallbackImgs.length];
            await fsp.copyFile(src, destPath);
            downloaded = fs.statSync(destPath).size;
          }
          bytes = downloaded;
        }
        prepared.push({ key, filePath: destPath, mimeType: 'image/jpeg', ext: '.jpg', bytes });
      }
      console.log(`  Prepared ${prepared.length} local images in database/${targetSubdir}/auto-seed`);
      return prepared;
    }

    const imageAssets = await prepareImageSet('img-nghe-an', 'images', 30);
    const artifactImageAssets = await prepareImageSet('hien-vat', 'hien-vat', 30);
    const amenityImageAssets = await prepareImageSet('tien-ich', 'tien-ich', 30);
    const figureImageAssets = await prepareImageSet('danh-nhan', 'danh-nhan', 30);

    // Prepare 20 360° panoramas (existing 14 + 20 = 34 >= 30)
    const dir360 = path.join(DB_DIR, 'images360', 'auto-seed');
    await fsp.mkdir(dir360, { recursive: true });
    const panoAssets = [];
    let panoCursor = 0;
    for (let i = 0; i < 20; i++) {
      const key = `pano360-nghe-an-${String(i + 1).padStart(2, '0')}`;
      const destPath = path.join(dir360, `${key}.jpg`);
      let bytes = fs.existsSync(destPath) ? fs.statSync(destPath).size : 0;
      if (bytes < 10000) {
        let downloaded = 0;
        while (panoCursor < wiki360.length && downloaded === 0) {
          const cand = wiki360[panoCursor++];
          downloaded = await downloadFile(cand.url, destPath, { minBytes: 15000, maxBytes: 6 * 1024 * 1024 });
          if (downloaded > 0) await sleep(150);
        }
        if (downloaded === 0 && localFallback360.length > 0) {
          const src = localFallback360[i % localFallback360.length];
          await fsp.copyFile(src, destPath);
          downloaded = fs.statSync(destPath).size;
        }
        bytes = downloaded;
      }
      panoAssets.push({ key, filePath: destPath, mimeType: 'image/jpeg', ext: '.jpg', bytes });
    }
    console.log(`  Prepared ${panoAssets.length} local 360° panoramas in database/images360/auto-seed`);

    // Prepare 20 real playable scenic videos (existing 14 + 20 = 34 >= 30)
    const dirVid = path.join(DB_DIR, 'video', 'auto-seed');
    await fsp.mkdir(dirVid, { recursive: true });
    const videoAssets = [];
    let vidCursor = 0;
    for (let i = 0; i < 20; i++) {
      const key = `video-nghe-an-${String(i + 1).padStart(2, '0')}`;
      const existingWebm = path.join(dirVid, `${key}.webm`);
      const existingMp4 = path.join(dirVid, `${key}.mp4`);
      let destPath = existingWebm;
      let mimeType = 'video/webm';
      let ext = '.webm';
      let bytes = 0;
      if (fs.existsSync(existingWebm) && fs.statSync(existingWebm).size > 15000) {
        bytes = fs.statSync(existingWebm).size;
      } else if (fs.existsSync(existingMp4) && fs.statSync(existingMp4).size > 15000) {
        destPath = existingMp4;
        mimeType = 'video/mp4';
        ext = '.mp4';
        bytes = fs.statSync(existingMp4).size;
      } else {
        while (vidCursor < wikiVideos.length && bytes === 0) {
          const cand = wikiVideos[vidCursor++];
          const tryExt = cand.ext === '.mp4' ? '.mp4' : '.webm';
          const tryPath = path.join(dirVid, `${key}${tryExt}`);
          const dl = await downloadFile(cand.url, tryPath, { minBytes: 15000, maxBytes: 4.5 * 1024 * 1024 });
          if (dl > 0) {
            destPath = tryPath;
            ext = tryExt;
            mimeType = tryExt === '.mp4' ? 'video/mp4' : 'video/webm';
            bytes = dl;
            await sleep(180);
          }
        }
        if (bytes === 0 && localFallbackVids.length > 0) {
          const src = localFallbackVids[i % localFallbackVids.length];
          const srcExt = path.extname(src).toLowerCase() === '.mp4' ? '.mp4' : '.webm';
          destPath = path.join(dirVid, `${key}${srcExt}`);
          ext = srcExt;
          mimeType = srcExt === '.mp4' ? 'video/mp4' : 'video/webm';
          await fsp.copyFile(src, destPath);
          bytes = fs.statSync(destPath).size;
        }
      }
      videoAssets.push({ key, filePath: destPath, mimeType, ext, bytes });
    }
    console.log(`  Prepared ${videoAssets.length} local videos in database/video/auto-seed`);

    // Prepare 24 real Vietnamese spoken MP3 audio narrations (existing 11 + 24 = 35 >= 30)
    const dirAud = path.join(DB_DIR, 'audio', 'auto-seed');
    await fsp.mkdir(dirAud, { recursive: true });
    const audioAssets = [];
    for (let i = 0; i < 24; i++) {
      const d = dests[i % dests.length];
      const key = `audio-nghe-an-${String(i + 1).padStart(2, '0')}`;
      const destPath = path.join(dirAud, `${key}.mp3`);
      const sentences = [
        `Chào mừng quý khách đến với ${d.ten_tieng_viet}, điểm đến văn hóa du lịch tiêu biểu của tỉnh Nghệ An.`,
        `Nơi đây lưu giữ nhiều giá trị lịch sử, cảnh quan đặc sắc cùng nét mến khách nồng hậu của người dân xứ Nghệ.`,
      ];
      let bytes = await generateVietnameseTtsMp3(sentences, destPath);
      if (bytes === 0) {
        const existingAudios = fs
          .readdirSync(path.join(DB_DIR, 'audio'))
          .filter((n) => /\.(m4a|mp3)$/i.test(n));
        if (existingAudios.length > 0) {
          const src = path.join(DB_DIR, 'audio', existingAudios[i % existingAudios.length]);
          await fsp.copyFile(src, destPath);
          bytes = fs.statSync(destPath).size;
        }
      }
      audioAssets.push({
        key,
        filePath: destPath,
        mimeType: 'audio/mpeg',
        ext: '.mp3',
        bytes,
        dest: d,
        scriptText: sentences.join(' '),
      });
    }
    console.log(`  Prepared ${audioAssets.length} local Vietnamese MP3 audios in database/audio/auto-seed`);

    // ---------------------------------------------------------
    // 2. UPLOAD ALL ASSETS TO GOOGLE DRIVE + CACHE LOCAL MEDIA COPIES
    // ---------------------------------------------------------
    console.log('\n[Step 2] Uploading media assets to Google Drive folders...');
    const uploadJobs = [
      ...imageAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_IMAGES_FOLDER_ID, localCacheType: null })),
      ...artifactImageAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_ARTIFACTS_FOLDER_ID, localCacheType: null })),
      ...amenityImageAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_AMENITIES_FOLDER_ID, localCacheType: null })),
      ...figureImageAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_FIGURES_FOLDER_ID, localCacheType: null })),
      ...panoAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_IMAGES360_FOLDER_ID, localCacheType: null })),
      ...videoAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_VIDEO_FOLDER_ID, localCacheType: 'video' })),
      ...audioAssets.map((a) => ({ ...a, folderId: env.GOOGLE_DRIVE_AUDIO_FOLDER_ID, localCacheType: 'audio' })),
    ];

    let uploadedCount = 0;
    let reusedCount = 0;
    await runPool(uploadJobs, 4, async (job) => {
      if (manifest.uploaded[job.key]?.id) {
        reusedCount++;
      } else {
        const uploaded = await uploadToDrive(
          drive,
          job.filePath,
          job.folderId,
          job.mimeType,
          `${job.key}${job.ext}`,
        );
        manifest.uploaded[job.key] = {
          ...uploaded,
          ext: job.ext,
          localFile: path.relative(ROOT, job.filePath),
        };
        uploadedCount++;
        if (uploadedCount % 10 === 0) {
          saveManifest(manifest);
          console.log(`  Uploaded ${uploadedCount} new files to Google Drive...`);
        }
      }

      // Mirror video & audio to database/media/{video|audio}/<sha256(id).slice(0,24)><ext>
      if (job.localCacheType) {
        const entry = manifest.uploaded[job.key];
        const cacheName = `${sha256Short(entry.id)}${job.ext}`;
        const cacheDir = path.join(DB_DIR, 'phuong-tien', job.localCacheType);
        await fsp.mkdir(cacheDir, { recursive: true });
        const cachePath = path.join(cacheDir, cacheName);
        if (!fs.existsSync(cachePath)) {
          await fsp.copyFile(job.filePath, cachePath);
        }
        entry.localUrl = `/media-files/${job.localCacheType}/${cacheName}`;
      }
    });
    saveManifest(manifest);
    console.log(`  Drive sync complete: ${uploadedCount} newly uploaded, ${reusedCount} reused from manifest.`);

    const driveInfo = (asset) => manifest.uploaded[asset.key];

    // ---------------------------------------------------------
    // 3. POPULATE >= 30 RECORDS ACROSS ALL POSTGRESQL TABLES
    // ---------------------------------------------------------
    console.log('\n[Step 3] Populating >= 30 records across all PostgreSQL tables...');

    // 3.1 danh_nhan & chi_tiet_danh_nhan (>= 30)
    for (let i = 0; i < FIGURES_DATA.length; i++) {
      const [code, name, birthName, penName, enName, type, title, era, homeland] = FIGURES_DATA[i];
      const dest = dests[i % dests.length];
      const portrait = driveInfo(figureImageAssets[i % figureImageAssets.length]);
      await client.query(
        `INSERT INTO danh_nhan (
           ma_danh_nhan, ma_thuc_the, ten_chinh_thuc, ten_khai_sinh, ten_tu_hieu,
           ten_tieng_anh, loai_nhan_vat, danh_hieu, thoi_ky_lich_su, que_quan_goc,
           noi_sinh, muc_do_tin_cay, don_vi_dieu_tra, nguoi_cap_nhat, ngay_cap_nhat_gan_nhat,
           ten_chinh_thuc_en, loai_nhan_vat_en, danh_hieu_en, thoi_ky_lich_su_en, que_quan_goc_en
         ) VALUES ($1,$2,$3,$4,$5,$6::text,$7,$8,$9,$10,$11,'Cao','Sở VHTT&DL Nghệ An','auto-seed',CURRENT_DATE,$6::text,$12,$13,$14,'Nghe An, Vietnam')
         ON CONFLICT (ma_danh_nhan) DO NOTHING`,
        [
          code,
          dest.ma_thuc_the,
          name,
          birthName,
          penName,
          enName,
          type,
          title,
          era,
          homeland,
          homeland,
          'Historical Figure',
          title,
          era,
        ],
      );
      await client.query(
        `INSERT INTO chi_tiet_danh_nhan (
           ma_danh_nhan, tom_tat_tieu_su, cong_trang_noi_bat, dong_gop_xu_nghe,
           gia_tri_giao_duc, di_tich_tho_tuong, dia_diem_dang_huong,
           vi_do, kinh_do, logo, tom_tat_tieu_su_en, cong_trang_noi_bat_en, dong_gop_xu_nghe_en
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (ma_danh_nhan) DO NOTHING`,
        [
          code,
          `${name} (${penName}) là ${title.toLowerCase()} tiêu biểu của quê hương ${homeland}, gắn liền với lịch sử văn hóa xứ Nghệ thời kỳ ${era}.`,
          `Đóng góp to lớn trong lịch sử dựng nước, giữ nước và phát triển văn hóa, giáo dục Việt Nam.`,
          `Góp phần làm rạng danh truyền thống hiếu học, yêu nước và bản sắc văn hóa Nghệ An.`,
          `Tấm gương sáng về tinh thần yêu nước, ý chí vươn lên cho các thế hệ trẻ học tập.`,
          dest.ten_tieng_viet,
          dest.dia_chi_cu || homeland,
          dest.vi_do || 18.6756,
          dest.kinh_do || 105.5552,
          portrait.url,
          `${enName} is a prominent historical figure from ${homeland}, Nghe An, honored for lasting contributions to Vietnamese heritage.`,
          `Major historical and cultural contributions remembered across Nghe An and Vietnam.`,
          `Enriched Nghe An's scholarly, cultural, and patriotic traditions.`,
        ],
      );
    }
    console.log('  -> danh_nhan & chi_tiet_danh_nhan seeded.');

    // 3.2 hien_vat (>= 30) + media rows for hien_vat (>= 30)
    const artifactIds = [];
    for (let i = 0; i < ARTIFACT_TEMPLATES.length; i++) {
      const [name, kind, era, material, dims] = ARTIFACT_TEMPLATES[i];
      const code = `HV-NA-AUTO-${String(i + 1).padStart(3, '0')}`;
      const dest = dests[i % dests.length];
      const img = driveInfo(artifactImageAssets[i % artifactImageAssets.length]);
      const vid = driveInfo(videoAssets[i % videoAssets.length]);
      const aud = driveInfo(audioAssets[i % audioAssets.length]);
      const res = await client.query(
        `INSERT INTO hien_vat (
           ma_hien_vat, ma_thuc_the, ten_hien_vat, ten_tieng_anh, loai_hien_vat,
           nien_dai, chat_lieu, kich_thuoc, tinh_trang_bao_quan, vi_do, kinh_do,
           vi_tri_dat_de, gia_tri_lich_su, gia_tri_van_hoa, cau_chuyen_lich_su,
           noi_dung_thuyet_minh_ai, tu_khoa, anh, video, audio, nguon_thong_tin,
           muc_do_tin_cay, nguoi_khao_sat, ngay_khao_sat, version_data,
           ten_hien_vat_en, loai_hien_vat_en, nien_dai_en, chat_lieu_en
         ) VALUES (
           $1,$2,$3,$4::text,$5,$6::text,$7::text,$8,'Bảo quản tốt',$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,
           'Bảo tàng & BQL Di tích Nghệ An','Cao','auto-seed',CURRENT_DATE,'1.0',$4::text,'Heritage Artifact',$6::text,$7::text
         )
         ON CONFLICT (ma_hien_vat) DO UPDATE SET anh = COALESCE(hien_vat.anh, EXCLUDED.anh)
         RETURNING id`,
        [
          code,
          dest.ma_thuc_the,
          name,
          `Nghe An Artifact: ${name}`,
          kind,
          era,
          material,
          dims,
          dest.vi_do || 18.6756,
          dest.kinh_do || 105.5552,
          `Phòng trưng bày ${dest.ten_tieng_viet}`,
          `Hiện vật gốc phản ánh sinh động đời sống, lịch sử và văn hóa xứ Nghệ thời kỳ ${era}.`,
          `Mang giá trị tiêu biểu về nghệ thuật chế tác và ký ức cộng đồng Nghệ An.`,
          `Hiện vật được sưu tầm và lưu giữ tại ${dest.ten_tieng_viet}, gắn với nhiều dấu mốc lịch sử địa phương.`,
          `${name} có niên đại ${era}, chất liệu ${material}, kích thước ${dims}, hiện trưng bày tại ${dest.ten_tieng_viet}.`,
          `${name}, ${kind}, Nghệ An, di sản`,
          img.url,
          vid.url,
          aud.url,
        ],
      );
      const artifactId = res.rows[0].id;
      artifactIds.push(artifactId);

      // Ensure media row for this artifact
      const existsMedia = await client.query(
        `SELECT 1 FROM media WHERE doi_tuong_loai = 'hien_vat' AND ma_thuc_the = $1 AND duong_dan_file = $2`,
        [String(artifactId), img.url],
      );
      if (existsMedia.rowCount === 0) {
        await client.query(
          `INSERT INTO media (
             ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
             duong_dan_file, mo_ta, dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
           ) VALUES ($1,'hien_vat','image',$2,$3,$4,$5,'jpeg',$6,true,'auto-seed',false)`,
          [String(artifactId), name, `Artifact: ${name}`, img.url, `Ảnh hiện vật ${name}`, img.size],
        );
      }
    }
    console.log(`  -> hien_vat (${artifactIds.length}) & artifact media seeded.`);

    // 3.3 tien_ich & chi_tiet_tien_ich (>= 30)
    for (let i = 0; i < 30; i++) {
      const [name, enName, kind, pay, icon] = AMENITY_TEMPLATES[i % AMENITY_TEMPLATES.length];
      const dest = dests[i % dests.length];
      const code = `TI-NA-AUTO-${String(i + 1).padStart(3, '0')}`;
      const fullName = `${name} - ${dest.ten_tieng_viet}`;
      const img = driveInfo(amenityImageAssets[i % amenityImageAssets.length]);
      await client.query(
        `INSERT INTO tien_ich (
           ma_tien_ich, ma_thuc_the, ten_tien_ich, ten_tieng_anh, loai_hinh_tien_ich,
           phuong_thuc_thanh_toan, bieu_tuong_ban_do, tu_khoa_tim_kiem, cau_tra_loi_mau_ai,
           bien_chi_dan, ghi_chu_dac_biet, muc_do_tin_cay, nguoi_khao_sat, ngay_khao_sat,
           don_vi_dieu_tra, nguoi_cap_nhat, ngay_cap_nhat_gan_nhat, ten_tien_ich_en, loai_hinh_tien_ich_en
         ) VALUES ($1,$2,$3,$4::text,$5::text,$6,$7,$8,$9,$10,$11,'Cao','auto-seed',CURRENT_DATE,'Sở Du lịch Nghệ An','auto-seed',CURRENT_DATE,$4::text,$5::text)
         ON CONFLICT (ma_tien_ich) DO NOTHING`,
        [
          code,
          dest.ma_thuc_the,
          fullName,
          `${enName} - ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
          kind,
          pay,
          icon,
          `${name}, ${kind}, ${dest.ten_tieng_viet}`,
          `${fullName} phục vụ du khách hằng ngày từ 07:00 đến 18:00 với phương thức thanh toán ${pay}.`,
          `Theo biển chỉ dẫn ngay cổng vào ${dest.ten_tieng_viet}`,
          `Ảnh minh họa: ${img.url}`,
        ],
      );
      await client.query(
        `INSERT INTO chi_tiet_tien_ich (
           ma_tien_ich, vi_tri_cu_the, vi_do, kinh_do, quy_mo_cong_suat, suc_chua_cong_suat,
           trang_thiet_bi, gio_hoat_dong, tinh_trang_hoat_dong, tieu_chuan_chat_luong,
           mien_phi, muc_gia_dich_vu, ho_tro_nguoi_khuyet_tat, don_vi_van_hanh,
           so_dien_thoai_ho_tro, dac_diem_ky_thuat_dich_vu, ghi_chu
         ) VALUES ($1,$2,$3,$4,'Phục vụ đoàn và khách lẻ','150 lượt/giờ','Đầy đủ trang thiết bị đạt chuẩn du lịch','07:00 - 18:00','Đang hoạt động','Chuẩn phục vụ du lịch Nghệ An',$5,$6,'Có lối đi hỗ trợ','BQL Khu du lịch','0238 3844 521','Thiết kế thân thiện môi trường, sạch sẽ và an toàn',$7)
         ON CONFLICT (ma_tien_ich) DO NOTHING`,
        [
          code,
          `Khuôn viên ${dest.ten_tieng_viet}`,
          dest.vi_do || 18.6756,
          dest.kinh_do || 105.5552,
          pay.includes('Miễn phí') ? 'Có' : 'Theo bảng giá niêm yết',
          pay.includes('Miễn phí') ? 'Miễn phí 100%' : '10.000 - 50.000 VNĐ',
          `Hình ảnh tiện ích: ${img.url}`,
        ],
      );
    }
    console.log('  -> tien_ich & chi_tiet_tien_ich seeded.');

    // 3.4 vhttdl_le_hoi (>= 30) + media rows
    for (let i = 0; i < FESTIVALS_DATA.length; i++) {
      const [name, place, lat, lng, content, fromDate, toDate] = FESTIVALS_DATA[i];
      const id = 9001 + i;
      const img = driveInfo(imageAssets[i % imageAssets.length]);
      await client.query(
        `INSERT INTO vhttdl_le_hoi (
           id, ten_le_hoi, tu_ngay, den_ngay, ten_xa_phuong, quy_mo, noi_dung_chinh,
           is_chia_se, created_at, updated_at, files, raw_data, nguon_api, dia_diem,
           vi_do, kinh_do, logo, ten_le_hoi_en, noi_dung_chinh_en, dia_diem_en, trang_thai
         ) VALUES (
           $1,$2,$3::timestamp,$4::timestamp,$5::text,2,$6,1,now(),now(),$7::jsonb,$8::jsonb,
           '/api/v1/le-hoi-van-hoa/public',$5::text,$9,$10,$11,$12,$13,$5::text,true
         )
         ON CONFLICT (nguon_api, id) DO NOTHING`,
        [
          id,
          name,
          fromDate,
          toDate,
          place,
          content,
          JSON.stringify([{ url: img.url, title: name }]),
          JSON.stringify({ id, ten_le_hoi: name, dia_diem: place, source: 'auto-seed' }),
          lat,
          lng,
          img.url,
          `Nghe An Festival: ${name}`,
          `Traditional cultural festival held at ${place}, Nghe An.`,
        ],
      );
      const existsF = await client.query(
        `SELECT 1 FROM media WHERE doi_tuong_loai = 'vhttdl_le_hoi' AND ma_thuc_the = $1 AND duong_dan_file = $2`,
        [String(id), img.url],
      );
      if (existsF.rowCount === 0) {
        await client.query(
          `INSERT INTO media (
             ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
             duong_dan_file, mo_ta, dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
           ) VALUES ($1,'vhttdl_le_hoi','image',$2,$3,$4,$5,'jpeg',$6,true,'auto-seed',false)`,
          [String(id), name, `Festival: ${name}`, img.url, content, img.size],
        );
      }
    }
    console.log('  -> vhttdl_le_hoi & festival media seeded.');

    // 3.5 vhttdl_su_kien_van_hoa (>= 30) + media rows
    for (let i = 0; i < EVENTS_DATA.length; i++) {
      const [name, place, lat, lng, content, fromDate, toDate] = EVENTS_DATA[i];
      const id = 9101 + i;
      const img = driveInfo(imageAssets[(i + 5) % imageAssets.length]);
      await client.query(
        `INSERT INTO vhttdl_su_kien_van_hoa (
           id, ten_su_kien, tu_ngay, den_ngay, dia_diem, ten_xa_phuong, noi_dung,
           is_chia_se, created_at, updated_at, files, raw_data, vi_do, kinh_do, logo,
           ten_su_kien_en, dia_diem_en, noi_dung_en
         ) VALUES (
           $1,$2,$3::timestamp,$4::timestamp,$5::text,$5::text,$6,1,now(),now(),$7::jsonb,$8::jsonb,$9,$10,$11,$12,$5::text,$13
         )
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          name,
          fromDate,
          toDate,
          place,
          content,
          JSON.stringify([{ url: img.url, title: name }]),
          JSON.stringify({ id, ten_su_kien: name, dia_diem: place, source: 'auto-seed' }),
          lat,
          lng,
          img.url,
          `Nghe An Event: ${name}`,
          `Cultural and tourism event hosted at ${place}, Nghe An.`,
        ],
      );
      const existsE = await client.query(
        `SELECT 1 FROM media WHERE doi_tuong_loai = 'vhttdl_su_kien_van_hoa' AND ma_thuc_the = $1 AND duong_dan_file = $2`,
        [String(id), img.url],
      );
      if (existsE.rowCount === 0) {
        await client.query(
          `INSERT INTO media (
             ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
             duong_dan_file, mo_ta, dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
           ) VALUES ($1,'vhttdl_su_kien_van_hoa','image',$2,$3,$4,$5,'jpeg',$6,true,'auto-seed',false)`,
          [String(id), name, `Event: ${name}`, img.url, content, img.size],
        );
      }
    }
    console.log('  -> vhttdl_su_kien_van_hoa & event media seeded.');

    // 3.6 MEDIA: 20 new 360° panoramas, 20 new videos, 24 new audios (all >= 30 total!)
    const seeded360MediaIds = [];
    for (let i = 0; i < panoAssets.length; i++) {
      const dest = dests[i % dests.length];
      const p = driveInfo(panoAssets[i]);
      const exists = await client.query(
        `SELECT id FROM media WHERE duong_dan_file = $1 AND anh_360 = true`,
        [p.url],
      );
      if (exists.rowCount > 0) {
        seeded360MediaIds.push(exists.rows[0].id);
      } else {
        const ins = await client.query(
          `INSERT INTO media (
             ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
             duong_dan_file, mo_ta, mo_ta_en, thu_tu_hien_thi, dinh_dang_file,
             kich_thuoc_file, trang_thai, nguoi_tao, anh_360, vi_do, kinh_do
           ) VALUES ($1,'thuc_the_diem_den','image',$2,$3,$4,$5,$6,$7,'jpeg',$8,true,'auto-seed',true,$9,$10)
           RETURNING id`,
          [
            String(dest.id),
            `Toàn cảnh 360° ${dest.ten_tieng_viet}`,
            `360° Panorama of ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
            p.url,
            `Góc nhìn toàn cảnh 360 độ tại ${dest.ten_tieng_viet}, tỉnh Nghệ An.`,
            `Immersive 360-degree view of ${dest.ten_tieng_anh || dest.ten_tieng_viet}, Nghe An.`,
            i + 1,
            p.size,
            dest.vi_do || 18.6756,
            dest.kinh_do || 105.5552,
          ],
        );
        seeded360MediaIds.push(ins.rows[0].id);
      }
    }

    for (let i = 0; i < videoAssets.length; i++) {
      const dest = dests[i % dests.length];
      const v = driveInfo(videoAssets[i]);
      const exists = await client.query(
        `SELECT 1 FROM media WHERE duong_dan_file = $1 AND loai_media = 'video'`,
        [v.url],
      );
      if (exists.rowCount === 0) {
        await client.query(
          `INSERT INTO media (
             ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
             duong_dan_file, duong_dan_local, mo_ta, mo_ta_en, thu_tu_hien_thi,
             dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
           ) VALUES ($1,'thuc_the_diem_den','video',$2,$3,$4,$5,$6,$7,$8,$9,$10,true,'auto-seed',false)`,
          [
            String(dest.id),
            `Video khám phá ${dest.ten_tieng_viet}`,
            `Discovery Video: ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
            v.url,
            v.localUrl || null,
            `Thước phim giới thiệu vẻ đẹp cảnh quan và trải nghiệm tại ${dest.ten_tieng_viet}.`,
            `Scenic video tour highlighting ${dest.ten_tieng_anh || dest.ten_tieng_viet}, Nghe An.`,
            i + 1,
            v.ext.replace('.', ''),
            v.size,
          ],
        );
      }
    }

    for (let i = 0; i < audioAssets.length; i++) {
      const aAsset = audioAssets[i];
      const dest = aAsset.dest;
      const a = driveInfo(aAsset);
      const exists = await client.query(
        `SELECT 1 FROM media WHERE duong_dan_file = $1 AND loai_media = 'audio'`,
        [a.url],
      );
      if (exists.rowCount === 0) {
        await client.query(
          `INSERT INTO media (
             ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
             duong_dan_file, duong_dan_local, mo_ta, mo_ta_en, thu_tu_hien_thi,
             dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
           ) VALUES ($1,'thuc_the_diem_den','audio',$2,$3,$4,$5,$6,$7,$8,'mp3',$9,true,'auto-seed',false)`,
          [
            String(dest.id),
            `Thuyết minh âm thanh: ${dest.ten_tieng_viet}`,
            `Audio Guide: ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
            a.url,
            a.localUrl || null,
            aAsset.scriptText,
            `Vietnamese voice narration introducing ${dest.ten_tieng_anh || dest.ten_tieng_viet}.`,
            i + 1,
            a.size,
          ],
        );
      }
    }
    console.log('  -> media (360° panoramas, videos, audios) seeded.');

    // 3.7 media_360_hotspots (>= 30)
    const all360Res = await client.query(
      `SELECT id, tieu_de FROM media WHERE anh_360 = true ORDER BY id`,
    );
    const all360 = all360Res.rows;
    const curHotspots = (await client.query(`SELECT count(*)::int AS n FROM media_360_hotspots`)).rows[0].n;
    if (all360.length >= 2 && curHotspots < 30) {
      for (let i = curHotspots; i < 30; i++) {
        const src = all360[i % all360.length];
        const tgt = all360[(i + 1) % all360.length];
        const yaw = ((i * 37) % 320) - 160;
        const pitch = ((i * 7) % 16) - 8;
        await client.query(
          `INSERT INTO media_360_hotspots (source_media_id, target_media_id, yaw, pitch, tieu_de, thu_tu_hien_thi)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [src.id, tgt.id, yaw, pitch, `Chuyển tới: ${tgt.tieu_de || 'Góc nhìn 360° tiếp theo'}`, i + 1],
        );
      }
    }
    console.log('  -> media_360_hotspots seeded.');

    // 3.8 bao_ton (>= 30)
    const curBaoTon = (await client.query(`SELECT count(*)::int AS n FROM bao_ton`)).rows[0].n;
    if (curBaoTon < 30) {
      for (let i = curBaoTon; i < 30; i++) {
        const dest = dests[i % dests.length];
        await client.query(
          `INSERT INTO bao_ton (
             ma_thuc_the, trang_thai_bao_ton, hien_trang_bao_ton, so_luong_nguyen_trang,
             so_luong_tu_bo, ngay_tu_bo, don_vi_tu_bo, nguoi_phu_trach_tu_bo, ghi_chu,
             hien_trang_bao_ton_en, don_vi_tu_bo_en, ghi_chu_en
           ) VALUES ($1,$2,$3,$4,$5,$6::date,$7,$8,$9,$10,'Nghe An Heritage Conservation Board',$11)`,
          [
            dest.id,
            i % 3 === 0 ? 'Bảo tồn nguyên trạng' : 'Đã tu bổ tôn tạo',
            'Tốt - bảo vệ và vệ sinh định kỳ',
            3 + (i % 5),
            1 + (i % 3),
            `2025-${String((i % 12) + 1).padStart(2, '0')}-15`,
            'Ban Quản lý Di tích tỉnh Nghệ An',
            `Cán bộ phụ trách khu vực #${(i % 6) + 1}`,
            `Cảnh quan và kiến trúc tại ${dest.ten_tieng_viet} được kiểm tra định kỳ hàng quý, đảm bảo an toàn PCCC và vệ sinh xanh sạch.`,
            `Well-preserved heritage condition with scheduled conservation maintenance.`,
            `Quarterly inspection completed with fire safety and landscaping care.`,
          ],
        );
      }
    }
    console.log('  -> bao_ton seeded.');

    // 3.9 cam_nang_dien_tu (>= 30) + real PDF files in database/document/auto-seed/
    const docDir = path.join(DB_DIR, 'document', 'auto-seed');
    await fsp.mkdir(docDir, { recursive: true });
    const curCamNang = (await client.query(`SELECT count(*)::int AS n FROM cam_nang_dien_tu`)).rows[0].n;
    if (curCamNang < 30) {
      const maxIdRes = await client.query(`SELECT COALESCE(MAX(id), 0)::int AS m FROM cam_nang_dien_tu`);
      let nextId = maxIdRes.rows[0].m + 1;
      for (let i = curCamNang; i < 30; i++) {
        const dest = dests[i % dests.length];
        const title = `Cẩm nang khám phá ${dest.ten_tieng_viet}`;
        const titleEn = `Travel Handbook: ${dest.ten_tieng_anh || dest.ten_tieng_viet}`;
        const desc = `Hướng dẫn chi tiết đường đi, thời điểm đẹp nhất, ẩm thực địa phương và lưu ý tham quan tại ${dest.ten_tieng_viet}, Nghệ An.`;
        const descEn = `Complete visitor guide covering routes, best seasons, local cuisine, and cultural tips for ${dest.ten_tieng_anh || dest.ten_tieng_viet}.`;
        const fileName = `cam-nang-nghe-an-${String(i + 1).padStart(2, '0')}.pdf`;
        const pdfBuf = buildValidPdfBuffer(title, `Dia chi: ${dest.dia_chi_cu || 'Tinh Nghe An'}`, [
          desc,
          'Thoi diem tham quan ly tuong: Quanh nam, dep nhat tu thang 3 den thang 10.',
          'Goi y ket noi lo trinh: Ket hop Kim Lien - Cua Lo - Vinh - Pu Mat.',
          'Duong day nong ho tro du khach Nghe An: 0238 3844 521.',
        ]);
        await fsp.writeFile(path.join(docDir, fileName), pdfBuf);
        await client.query(
          `INSERT INTO cam_nang_dien_tu (
             id, title, description, category, file_name, file_size, file_data,
             is_published, display_order, title_en, description_en, category_en
           ) VALUES ($1,$2,$3,'CẨM NANG NGHỆ AN',$4,$5,$6,true,$7,$8,$9,'NGHE AN TRAVEL GUIDE')
           ON CONFLICT (id) DO NOTHING`,
          [nextId++, title, desc, fileName, pdfBuf.length, pdfBuf, i + 1, titleEn, descEn],
        );
      }
    }
    console.log('  -> cam_nang_dien_tu (30 PDF handbooks) seeded.');

    // 3.10 chi_tiet_cong_trinh_hien_vat (>= 30, UNIQUE ma_thuc_the)
    for (let i = 0; i < 30; i++) {
      const dest = dests[i];
      await client.query(
        `INSERT INTO chi_tiet_cong_trinh_hien_vat (
           ma_thuc_the, phan_loai_hang_muc, so_kiem_ke, vi_tri_dat_de, ma_qr_nfc,
           nien_dai, nguon_goc_xuat_xu, chat_lieu, kich_thuoc, tinh_trang_bao_quan,
           gia_tri_lich_su, gia_tri_van_hoa, gia_tri_nghe_thuat, cho_phep_chup_anh,
           cho_phep_so_hoa, phan_loai_hang_muc_en, tinh_trang_bao_quan_en, gia_tri_lich_su_en
         ) VALUES ($1,$2,$3,$4,$5,'Thế kỷ XIX - XX','Tỉnh Nghệ An','Gỗ truyền thống, đá xanh, gạch nung','Khuôn viên quy hoạch đồng bộ','Tốt',$6,$7,'Kiến trúc truyền thống xứ Nghệ hài hòa cảnh quan thiên nhiên',true,true,'Heritage Architecture','Good',$8)
         ON CONFLICT (ma_thuc_the) DO NOTHING`,
        [
          dest.id,
          dest.loai_thuc_the || 'Công trình di sản',
          `KK-NA-${String(dest.id).padStart(5, '0')}`,
          dest.dia_chi_cu || 'Tỉnh Nghệ An',
          `QR-NA-${dest.id}`,
          `Gắn liền với tiến trình lịch sử và đời sống tinh thần của nhân dân Nghệ An.`,
          `Không gian sinh hoạt văn hóa, lễ hội và giáo dục truyền thống tiêu biểu.`,
          `Significant historical and architectural monument in Nghe An province.`,
        ],
      );
    }
    console.log('  -> chi_tiet_cong_trinh_hien_vat seeded.');

    // 3.11 du_lieu_han_nom (>= 30)
    const curHanNom = (await client.query(`SELECT count(*)::int AS n FROM du_lieu_han_nom`)).rows[0].n;
    if (curHanNom < 30) {
      for (let i = curHanNom; i < 30; i++) {
        const dest = dests[i % dests.length];
        const [docType, orig, trans, meaning] = HAN_NOM_TEMPLATES[i % HAN_NOM_TEMPLATES.length];
        await client.query(
          `INSERT INTO du_lieu_han_nom (
             ma_thuc_the, loai_tai_lieu, van_ban_goc, phien_am, dich_nghia, ghi_chu,
             loai_tai_lieu_en, dich_nghia_en
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            dest.id,
            docType,
            orig,
            trans,
            meaning,
            `Hiện lưu giữ tại ${dest.ten_tieng_viet}, tỉnh Nghệ An.`,
            `Han-Nom ${docType}`,
            `Classical Han-Nom inscription preserved at ${dest.ten_tieng_anh || dest.ten_tieng_viet}.`,
          ],
        );
      }
    }
    console.log('  -> du_lieu_han_nom seeded.');

    // 3.12 nguon_tu_lieu (>= 30)
    const curNguon = (await client.query(`SELECT count(*)::int AS n FROM nguon_tu_lieu`)).rows[0].n;
    if (curNguon < 30) {
      for (let i = curNguon; i < 30; i++) {
        const dest = dests[i % dests.length];
        await client.query(
          `INSERT INTO nguon_tu_lieu (
             ma_thuc_the, loai_nguon, tieu_de, tac_gia, nam_xuat_ban, nha_xuat_ban,
             ghi_chu, loai_nguon_en, tieu_de_en
           ) VALUES ($1,$2,$3,'Sở Văn hóa, Thể thao và Du lịch Nghệ An',$4,'NXB Nghệ An',$5,'Archival Document',$6)`,
          [
            dest.id,
            i % 2 === 0 ? 'Hồ sơ di tích' : 'Chuyên khảo địa chí',
            `Tư liệu khảo cứu về ${dest.ten_tieng_viet}`,
            2015 + (i % 11),
            `Tài liệu lưu trữ phục vụ thuyết minh và số hóa dữ liệu du lịch Nghệ An.`,
            `Archival dossier on ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
          ],
        );
      }
    }
    console.log('  -> nguon_tu_lieu seeded.');

    // 3.13 noi_dung_thuc_the (>= 30, UNIQUE ma_thuc_the)
    for (let i = 0; i < 30; i++) {
      const dest = dests[i];
      await client.query(
        `INSERT INTO noi_dung_thuc_the (
           ma_thuc_the, lich_su_hinh_thanh, y_nghia_lich_su, gia_tri_noi_bat,
           dac_diem_kien_truc, dac_diem_canh_quan, dac_diem_sinh_thai,
           cau_chuyen_tom_tat, mo_ta_chi_tiet, gia_tri_du_lich,
           cau_chuyen_tom_tat_en, mo_ta_chi_tiet_en, gia_tri_du_lich_en
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (ma_thuc_the) DO NOTHING`,
        [
          dest.ma_thuc_the,
          `${dest.ten_tieng_viet} được hình thành và gìn giữ qua nhiều thế hệ, trở thành dấu ấn văn hóa - du lịch nổi bật của tỉnh Nghệ An.`,
          `Ghi dấu những giá trị lịch sử, tinh thần hiếu học và lòng yêu nước nồng nàn của người dân xứ Nghệ.`,
          `Kết hợp hài hòa giữa di sản văn hóa, cảnh quan đặc sắc và trải nghiệm cộng đồng chân thực.`,
          `Kiến trúc mang đậm bản sắc truyền thống Bắc Trung Bộ, hài hòa cùng không gian thiên nhiên.`,
          `Không gian thoáng đãng, giàu cây xanh và thuận tiện kết nối các tuyến du lịch trọng điểm Nghệ An.`,
          `Hệ sinh thái tự nhiên trong lành, phù hợp tham quan học tập và nghỉ dưỡng cuối tuần.`,
          `${dest.ten_tieng_viet} là điểm dừng chân không thể bỏ qua trong hành trình khám phá xứ Nghệ.`,
          `Đến với ${dest.ten_tieng_viet}, du khách có thể tìm hiểu lịch sử địa phương, chụp ảnh lưu niệm, nghe thuyết minh số và kết nối cùng các điểm lân cận.`,
          `Tiềm năng phát triển du lịch di sản, sinh thái và giáo dục trải nghiệm quanh năm.`,
          `${dest.ten_tieng_anh || dest.ten_tieng_viet} is a signature cultural and scenic destination in Nghe An.`,
          `Visitors enjoy authentic heritage stories, panoramic views, and seamless routes to nearby Nghe An highlights.`,
          `Ideal for year-round heritage, eco-tourism, and educational travel.`,
        ],
      );
    }
    console.log('  -> noi_dung_thuc_the seeded.');

    // 3.14 thong_ke_khach (>= 30)
    const curStats = (await client.query(`SELECT count(*)::int AS n FROM thong_ke_khach`)).rows[0].n;
    if (curStats < 30) {
      const seasons = ['Mùa Xuân - Lễ hội', 'Mùa Hè - Biển & Sen', 'Mùa Thu - Di sản', 'Mùa Đông - Miền Tây'];
      const seasonsEn = ['Spring Festivals', 'Summer Beach & Lotus', 'Autumn Heritage', 'Winter Highlands'];
      for (let i = curStats; i < 30; i++) {
        const dest = dests[i % dests.length];
        const totalVisitors = 1800 + ((i * 743) % 14500);
        const intlVisitors = Math.round(totalVisitors * (0.06 + (i % 5) * 0.02));
        const month = (i % 12) + 1;
        await client.query(
          `INSERT INTO thong_ke_khach (
             ma_thuc_the, ngay_thong_ke, so_khach, so_khach_quoc_te,
             quoc_tich_khach_chinh, mua_du_lich, ghi_chu,
             quoc_tich_khach_chinh_en, mua_du_lich_en
           ) VALUES ($1,$2::date,$3,$4,'Lào, Thái Lan, Hàn Quốc, Pháp',$5,$6,'Laos, Thailand, South Korea, France',$7)`,
          [
            dest.id,
            `2026-${String(month).padStart(2, '0')}-15`,
            totalVisitors,
            intlVisitors,
            seasons[i % 4],
            `Số liệu tổng hợp lượt khách tham quan tháng ${month}/2026 tại ${dest.ten_tieng_viet}.`,
            seasonsEn[i % 4],
          ],
        );
      }
    }
    console.log('  -> thong_ke_khach seeded.');

    // 3.15 thuc_the_nhan_vat (>= 30)
    const curRel = (await client.query(`SELECT count(*)::int AS n FROM thuc_the_nhan_vat`)).rows[0].n;
    if (curRel < 30) {
      for (let i = curRel; i < 30; i++) {
        const dest = dests[i % dests.length];
        const fig = FIGURES_DATA[i % FIGURES_DATA.length];
        await client.query(
          `INSERT INTO thuc_the_nhan_vat (
             ma_thuc_the, ma_nhan_vat, vai_tro, ghi_chu, vai_tro_en, ghi_chu_en
           ) VALUES ($1,$2,$3,$4,'Honored Historical Figure',$5)`,
          [
            dest.id,
            i + 1,
            fig[6],
            `${fig[1]} gắn liền với lịch sử và văn hóa tại ${dest.ten_tieng_viet}.`,
            `${fig[4]} is historically commemorated at ${dest.ten_tieng_anh || dest.ten_tieng_viet}.`,
          ],
        );
      }
    }
    console.log('  -> thuc_the_nhan_vat seeded.');

    // 3.16 thuyet_minh (>= 30, linked to real Drive MP3 audio!)
    const curTm = (await client.query(`SELECT count(*)::int AS n FROM thuyet_minh`)).rows[0].n;
    if (curTm < 30) {
      for (let i = curTm; i < 30; i++) {
        const aAsset = audioAssets[i % audioAssets.length];
        const dest = dests[i % dests.length];
        const a = driveInfo(aAsset);
        await client.query(
          `INSERT INTO thuyet_minh (
             ma_thuc_the, ngon_ngu, loai_noi_dung, tieu_de, noi_dung, file_audio,
             tieu_de_en, noi_dung_en
           ) VALUES ($1,'vi','Thuyết minh điểm đến',$2,$3,$4,$5,$6)`,
          [
            dest.id,
            `Thuyết minh giới thiệu ${dest.ten_tieng_viet}`,
            `Chào mừng quý khách đến với ${dest.ten_tieng_viet} tại Nghệ An. Đây là không gian văn hóa, lịch sử và cảnh quan tiêu biểu gắn liền với đời sống tinh thần người dân xứ Nghệ, rất thích hợp cho hành trình tham quan và trải nghiệm địa phương.`,
            a.url,
            `Audio Narration: ${dest.ten_tieng_anh || dest.ten_tieng_viet}`,
            `Welcome to ${dest.ten_tieng_anh || dest.ten_tieng_viet} in Nghe An, a remarkable destination showcasing local heritage and natural beauty.`,
          ],
        );
      }
    }
    console.log('  -> thuyet_minh seeded.');

    // 3.17 binh_luan_diem_den, luot_tham_quan, anh_luot_tham_quan (>= 30 each)
    const usersRes = await client.query(`SELECT id FROM users ORDER BY id`);
    const userIds = usersRes.rows.map((r) => Number(r.id));
    if (userIds.length > 0) {
      // binh_luan_diem_den
      const curComments = (await client.query(`SELECT count(*)::int AS n FROM binh_luan_diem_den`)).rows[0].n;
      const sampleComments = [
        'Không gian rất trang nghiêm, xanh mát và sạch đẹp, rất đáng để ghé thăm cùng gia đình.',
        'Cảnh quan tuyệt đẹp, đường đi thuận tiện và người dân địa phương vô cùng thân thiện.',
        'Trải nghiệm tuyệt vời! Có thuyết minh âm thanh và bản đồ hướng dẫn rất dễ hiểu.',
        'Điểm đến mang đậm bản sắc xứ Nghệ, lên ảnh cực đẹp vào buổi sáng sớm.',
        'Rất ấn tượng với các hiện vật và câu chuyện lịch sử được lưu giữ tại đây.',
        'Chắc chắn sẽ quay lại vào mùa lễ hội năm tới để trải nghiệm trọn vẹn hơn.',
      ];
      if (curComments < 30) {
        for (let i = curComments; i < 30; i++) {
          const dest = dests[i % dests.length];
          const uid = userIds[i % userIds.length];
          await client.query(
            `INSERT INTO binh_luan_diem_den (nguoi_dung_id, nguon_diem_den, ma_diem_den, noi_dung)
             VALUES ($1,'database',$2,$3)`,
            [uid, String(dest.id), `${sampleComments[i % sampleComments.length]} (${dest.ten_tieng_viet})`],
          );
        }
      }

      // luot_tham_quan
      const curVisits = (await client.query(`SELECT count(*)::int AS n FROM luot_tham_quan`)).rows[0].n;
      if (curVisits < 30) {
        const orderByUser = new Map();
        const maxOrders = await client.query(
          `SELECT nguoi_dung_id, COALESCE(MAX(thu_tu_tham_quan), 0)::int AS m FROM luot_tham_quan GROUP BY nguoi_dung_id`,
        );
        for (const r of maxOrders.rows) orderByUser.set(Number(r.nguoi_dung_id), Number(r.m));

        for (let i = curVisits; i < 30; i++) {
          const uid = userIds[i % userIds.length];
          const nextOrder = (orderByUser.get(uid) || 0) + 1;
          orderByUser.set(uid, nextOrder);
          const dest = dests[i % dests.length];
          await client.query(
            `INSERT INTO luot_tham_quan (
               nguoi_dung_id, nguon_diem_den, ma_diem_den, ten_diem_den,
               vi_do, kinh_do, thu_tu_tham_quan
             ) VALUES ($1,'database',$2,$3,$4,$5,$6)
             ON CONFLICT (nguoi_dung_id, thu_tu_tham_quan) DO NOTHING`,
            [uid, String(dest.id), dest.ten_tieng_viet, Number(dest.vi_do) || 18.6756, Number(dest.kinh_do) || 105.5552, nextOrder],
          );
        }
      }

      // anh_luot_tham_quan
      const visitRows = (await client.query(`SELECT ma_luot_tham_quan FROM luot_tham_quan ORDER BY ma_luot_tham_quan`)).rows;
      const curVisitPhotos = (await client.query(`SELECT count(*)::int AS n FROM anh_luot_tham_quan`)).rows[0].n;
      const travelDir = path.join(DB_DIR, 'phuong-tien', 'travel-history');
      await fsp.mkdir(travelDir, { recursive: true });
      if (curVisitPhotos < 30 && visitRows.length > 0) {
        for (let i = curVisitPhotos; i < 30; i++) {
          const visitId = visitRows[i % visitRows.length].ma_luot_tham_quan;
          const imgAsset = imageAssets[i % imageAssets.length];
          const storageKey = `auto-visit-${String(i + 1).padStart(3, '0')}.jpg`;
          const destPhotoPath = path.join(travelDir, storageKey);
          if (!fs.existsSync(destPhotoPath)) {
            await fsp.copyFile(imgAsset.filePath, destPhotoPath);
          }
          const byteSize = fs.statSync(destPhotoPath).size;
          await client.query(
            `INSERT INTO anh_luot_tham_quan (ma_luot_tham_quan, khoa_luu_tru, loai_mime, kich_thuoc_byte)
             VALUES ($1,$2,'image/jpeg',$3)
             ON CONFLICT (khoa_luu_tru) DO NOTHING`,
            [visitId, storageKey, byteSize],
          );
        }
      }
      console.log('  -> binh_luan_diem_den, luot_tham_quan & anh_luot_tham_quan seeded.');
    }

    // 3.18 tro_ly_hoi_dap (>= 30 sample Q&A rows)
    const curQa = (await client.query(`SELECT count(*)::int AS n FROM tro_ly_hoi_dap`)).rows[0].n;
    if (curQa < 30) {
      for (let i = curQa; i < 30; i++) {
        const dest = dests[i % dests.length];
        const isUser = i % 2 === 0;
        const content = isUser
          ? `Hãy giới thiệu cho tôi về ${dest.ten_tieng_viet} và gợi ý điểm tham quan gần đó.`
          : `${dest.ten_tieng_viet} là điểm đến tiêu biểu tại tỉnh Nghệ An (${dest.dia_chi_cu || 'Nghệ An'}). Bạn có thể kết hợp tham quan các di tích và danh thắng lân cận trong cùng tuyến hành trình.`;
        await client.query(
          `INSERT INTO tro_ly_hoi_dap (user_id, role, content, language, sources, itinerary_plans)
           VALUES ('demo-seed',$1,$2,'vi',$3::jsonb,'[]'::jsonb)`,
          [isUser ? 'user' : 'assistant', content, JSON.stringify([{ id: dest.id, name: dest.ten_tieng_viet }])],
        );
      }
    }
    console.log('  -> tro_ly_hoi_dap seeded.');

    // ---------------------------------------------------------
    // 4. FINAL SUMMARY REPORT
    // ---------------------------------------------------------
    console.log('\n=== FINAL POSTGRESQL ROW COUNTS ===');
    const summaryTables = [
      'thuc_the_diem_den',
      'noi_dung_chi_tiet',
      'noi_dung_thuc_the',
      'danh_nhan',
      'chi_tiet_danh_nhan',
      'hien_vat',
      'tien_ich',
      'chi_tiet_tien_ich',
      'vhttdl_le_hoi',
      'vhttdl_su_kien_van_hoa',
      'bao_ton',
      'cam_nang_dien_tu',
      'chi_tiet_cong_trinh_hien_vat',
      'du_lieu_han_nom',
      'nguon_tu_lieu',
      'thong_ke_khach',
      'thuc_the_nhan_vat',
      'thuyet_minh',
      'phuong-tien',
      'media_360_hotspots',
      'binh_luan_diem_den',
      'luot_tham_quan',
      'anh_luot_tham_quan',
      'tuong_tac_diem_den',
      'tro_ly_hoi_dap',
    ];
    for (const t of summaryTables) {
      const n = (await client.query(`SELECT count(*)::int AS n FROM "${t}"`)).rows[0].n;
      console.log(`  ${t.padEnd(32)} ${String(n).padStart(6)}`);
    }
    const mediaStats = await client.query(`
      SELECT COALESCE(doi_tuong_loai,'NULL') AS doi_tuong_loai, loai_media, anh_360, count(*)::int AS n
      FROM media GROUP BY 1,2,3 ORDER BY 2,3,1
    `);
    console.log('\n=== FINAL MEDIA BREAKDOWN ===');
    console.table(mediaStats.rows);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
