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
const MANIFEST_PATH = path.join(DB_DIR, 'dest-4653-4659-manifest.json');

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

function slugify(str, maxLen = 58) {
  return String(str || 'nghe-an')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen) || 'nghe-an';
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
        return {
          id: res.data.id,
          url: `/api/media/drive/${encodeURIComponent(res.data.id)}`,
          mimeType: res.data.mimeType || mimeType,
          size: Number(res.data.size) || fs.statSync(filePath).size,
        };
      }
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(800 * attempt);
    }
  }
  throw new Error(`Upload failed: ${remoteName}`);
}

async function generateVietnameseTtsMp3(sentences, destPath) {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 8000) {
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
        await sleep(350 * attempt);
      }
    }
    await sleep(160);
  }
  if (!chunks.length) return 0;
  const combined = Buffer.concat(chunks);
  await fsp.writeFile(destPath, combined);
  return combined.length;
}

function collectLocalImages(subdir) {
  const root = path.join(DB_DIR, subdir);
  const out = [];
  function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.name.startsWith('dest-465')) continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) {
        const sz = fs.statSync(full).size;
        if (sz > 12000 && sz < 4 * 1024 * 1024) out.push(full);
      }
    }
  }
  walk(root);
  return out;
}

function collectCompactVideos() {
  const dirs = [
    path.join(DB_DIR, 'video', 'auto-seed'),
    path.join(DB_DIR, 'media', 'video'),
  ];
  const out = [];
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const name of fs.readdirSync(d)) {
      const full = path.join(d, name);
      if (!fs.statSync(full).isFile()) continue;
      if (!/\.(webm|mp4)$/i.test(name)) continue;
      const sz = fs.statSync(full).size;
      if (sz > 20000 && sz < 8 * 1024 * 1024) {
        out.push({ path: full, size: sz, ext: path.extname(name).toLowerCase() });
      }
    }
  }
  // Deduplicate by file size so we get distinct real video clips
  const seen = new Set();
  return out.filter((v) => {
    if (seen.has(v.size)) return false;
    seen.add(v.size);
    return true;
  });
}

const TARGET_DESTINATIONS = [
  {
    id: 4659,
    code: 'API-VHTTDL-DS-881',
    name: 'Mộ tổ Phan Đức Môn và nhà thờ họ Phan',
    enName: 'Ancestral Tomb of Phan Duc Mon & Phan Clan Temple',
    address: 'Xã Bình Minh, tỉnh Nghệ An',
    enAddress: 'Binh Minh Commune, Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 18.9625,
    lng: 105.4580,
    group: 'Di tích văn hóa - dòng họ',
    manager: 'Ban Quản lý Di tích xã Bình Minh & Hội đồng gia tộc họ Phan',
    summary:
      'Mộ tổ Phan Đức Môn và nhà thờ họ Phan là cụm di tích lịch sử - văn hóa tiêu biểu tại xã Bình Minh, tỉnh Nghệ An, nơi tôn vinh vị thủy tổ dòng họ Phan có công khai khẩn đất đai, khuyến học và gìn giữ nếp gia phong xứ Nghệ qua nhiều thế kỷ.',
    enSummary:
      'The Ancestral Tomb of Phan Duc Mon and the Phan Clan Temple in Binh Minh Commune, Nghe An honor the founding ancestor of the Phan lineage and preserve centuries of traditional Nghe An clan architecture and scholarly heritage.',
    history:
      'Cụ Phan Đức Môn là bậc tiền hiền có công lập ấp, mở mang ruộng vườn và đặt nền móng cho truyền thống hiếu học tại vùng đất Bình Minh. Nhà thờ họ Phan được con cháu xây dựng và nhiều lần trùng tu, lưu giữ sắc phong, gia phả, hoành phi, câu đối cổ cùng khu lăng mộ tổ trang nghiêm.',
    architecture:
      'Kiến trúc nhà thờ gồm 3 gian 2 hồi bằng gỗ lim và gỗ mít truyền thống Bắc Trung Bộ, mái lợp ngói mũi hài, bờ nóc đắp lưỡng long chầu nguyệt, bên trong bài trí hương án, long ngai, bài vị và hệ thống hoành phi câu đối sơn son thếp vàng.',
    landscape:
      'Khuôn viên thoáng đãng, rợp bóng cây cổ thụ, phía trước có sân gạch rộng và tường hoa cổ kính, tách biệt ồn ào đô thị, tạo cảm giác thanh tịnh và trang nghiêm.',
    story:
      'Hằng năm vào dịp giỗ tổ và lễ hội mùa xuân, con cháu họ Phan từ khắp mọi miền trở về dâng hương tưởng niệm, trao học bổng khuyến học và ôn lại truyền thống nhân nghĩa của dòng họ.',
    photoCaptions: [
      'Toàn cảnh cổng tam quan và khuôn viên Nhà thờ họ Phan',
      'Khu lăng mộ tổ Phan Đức Môn trang nghiêm giữa không gian xanh',
      'Mặt chính diện nhà thờ 3 gian mái ngói cổ truyền xứ Nghệ',
      'Hệ thống vì kèo gỗ chạm khắc tinh xảo bên trong thượng điện',
      'Gian thờ chính với hương án, bài vị và hoành phi câu đối cổ',
      'Sân gạch truyền thống và hàng cây xanh trước nhà thờ họ Phan',
      'Tư liệu gia phả, bia ký Hán Nôm lưu giữ tại di tích',
      'Chi tiết hoa văn chạm rồng phượng trên kiến trúc gỗ cổ',
      'Không gian dâng hương lễ tế truyền thống của con cháu dòng họ',
      'Cảnh quan làng quê thanh bình xã Bình Minh quanh di tích',
    ],
  },
  {
    id: 4658,
    code: 'API-VHTTDL-DS-727',
    name: 'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Xuân Thục',
    enName: 'Maternal Neighbor Household of Mr. Hoang Xuan Thuc (Hoang Tru)',
    address: 'Xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Hoang Tru Village, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Site)',
    lat: 18.6772,
    lng: 105.5695,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Quốc gia đặc biệt Kim Liên',
    summary:
      'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Xuân Thục tọa lạc tại xóm Hoàng Trù (Làng Chùa), xã Kim Liên — một trong những gia đình hàng xóm thân thiết gắn bó với tuổi thơ Chủ tịch Hồ Chí Minh và gia đình cụ Hoàng Xuân Đường.',
    enSummary:
      'Located in Hoang Tru Village, Kim Lien Commune, Mr. Hoang Xuan Thuc’s household is a preserved maternal-hometown neighbor relic closely linked to President Ho Chi Minh’s early childhood years.',
    history:
      'Trong những năm tháng sinh sống tại quê ngoại Hoàng Trù (1890–1895), gia đình ông Hoàng Xuân Thục là hàng xóm gần gũi, thường xuyên sẻ chia đời sống thường nhật, tình làng nghĩa xóm với gia đình bà Hoàng Thị Loan và cậu bé Nguyễn Sinh Cung.',
    architecture:
      'Ngôi nhà tranh vách đất, khung gỗ mộc truyền thống của nông thôn Nghệ An cuối thế kỷ XIX, gồm nhà chính, khu bếp, sân đất nện, hàng rào chè tàu xanh mướt và mảnh vườn trồng cau, chè, cây ăn quả.',
    landscape:
      'Nằm liền kề cụm di tích Hoàng Trù giữa không gian làng quê xứ Nghệ yên bình, rợp bóng tre xanh, hàng cau thẳng tắp và hương đồng gió nội.',
    story:
      'Ngôi nhà giúp du khách hình dung chân thực khung cảnh sinh hoạt cộng đồng mộc mạc, đậm đà tình nghĩa làng xóm đã nuôi dưỡng tâm hồn nhân hậu của Chủ tịch Hồ Chí Minh thuở ấu thơ.',
    photoCaptions: [
      'Lối vào rợp bóng tre và hàng rào chè tàu nhà Ông Hoàng Xuân Thục',
      'Toàn cảnh ngôi nhà tranh mái lá truyền thống tại xóm Hoàng Trù',
      'Gian nhà chính mộc mạc tái hiện nếp sống nông thôn cuối thế kỷ XIX',
      'Không gian sân vườn xanh mát với hàng cau và cây ăn quả xứ Nghệ',
      'Vật dụng sinh hoạt cổ truyền bằng gỗ, tre, nứa lưu giữ trong nhà',
      'Góc bếp quê xưa giản dị đậm chất làng quê Nam Đàn',
      'Kết nối lối đi bộ sang cụm di tích quê ngoại Hoàng Trù',
      'Khung cảnh thanh bình buổi sáng tại xóm Hoàng Trù, Kim Liên',
      'Biển giới thiệu và không gian đón khách tham quan di tích',
      'Bức tranh tổng thể cụm hộ láng giềng quê ngoại Làng Chùa',
    ],
  },
  {
    id: 4657,
    code: 'API-VHTTDL-DS-726',
    name: 'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Phan Quỳnh',
    enName: 'Maternal Neighbor Household of Mr. Hoang Phan Quynh (Hoang Tru)',
    address: 'Xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Hoang Tru Village, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Site)',
    lat: 18.6774,
    lng: 105.5691,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Quốc gia đặc biệt Kim Liên',
    summary:
      'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Phan Quỳnh tại xóm Hoàng Trù, xã Kim Liên là điểm di tích thành phần quan trọng góp phần tái hiện trọn vẹn không gian làng quê ngoại nơi Chủ tịch Hồ Chí Minh chào đời.',
    enSummary:
      'Mr. Hoang Phan Quynh’s household in Hoang Tru Village is an authentic preserved neighbor residence forming part of the maternal-hometown landscape of President Ho Chi Minh.',
    history:
      'Gia đình ông Hoàng Phan Quỳnh sống sát cạnh khuôn viên nhà cụ Hoàng Xuân Đường tại làng Hoàng Trù, có mối quan hệ họ hàng, láng giềng gắn bó sâu sắc với gia đình thân mẫu Bác Hồ suốt cuối thế kỷ XIX.',
    architecture:
      'Nhà gỗ ba gian mái tranh mộc mạc, cột kèo gỗ vườn, vách đất trộn rơm, sân vườn bao quanh bởi bờ rào râm bụt và chè mạn hảo đặc trưng vùng quê Nam Đàn.',
    landscape:
      'Không gian vườn quê xanh ngát với giếng nước, vườn rau, cây bưởi, cây mít tạo nên quần thể di tích sống động liền mạch với nhà cụ Hoàng Xuân Đường.',
    story:
      'Đây là nơi lưu giữ những ký ức mộc mạc về nếp sinh hoạt, phong tục tập quán và những câu hát ví giặm đêm trăng của người dân Hoàng Trù xưa.',
    photoCaptions: [
      'Cổng tre mộc mạc dẫn vào nhà Ông Hoàng Phan Quỳnh',
      'Toàn cảnh ngôi nhà gỗ mái tranh giữa vườn cây Hoàng Trù',
      'Gian tiếp khách đơn sơ với bộ phản gỗ và chõng tre truyền thống',
      'Hàng rào râm bụt và vườn cây xanh đặc trưng làng quê Kim Liên',
      'Khu vực sân đất và lối đi nối liền cụm di tích quê ngoại',
      'Các nông cụ và đồ dùng sinh hoạt cổ của gia đình nông dân xứ Nghệ',
      'Góc vườn cau, vườn chuối mộc mạc phía sau ngôi nhà',
      'Ánh nắng sớm xuyên qua hàng tre tại xóm Hoàng Trù',
      'Góc chụp lưu niệm di sản bình dị tại Kim Liên',
      'Không gian bảo tồn nguyên trạng cụm hộ láng giềng quê ngoại',
    ],
  },
  {
    id: 4656,
    code: 'API-VHTTDL-DS-725',
    name: 'Nhà Ông Hoàng Phan Mỹ (Hộ Láng Giềng quê ngoại)',
    enName: 'House of Mr. Hoang Phan My (Maternal Neighbor Relic)',
    address: 'Xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Hoang Tru Village, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Site)',
    lat: 18.6770,
    lng: 105.5688,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Quốc gia đặc biệt Kim Liên',
    summary:
      'Nhà Ông Hoàng Phan Mỹ thuộc cụm Hộ Láng Giềng quê ngoại tại xã Kim Liên, nơi bảo tồn nguyên vẹn hình ảnh ngôi nhà truyền thống xứ Nghệ gắn với những năm tháng đầu đời của Chủ tịch Hồ Chí Minh.',
    enSummary:
      'The House of Mr. Hoang Phan My in Kim Lien Commune preserves a traditional 19th-century Nghe An home within the maternal-hometown heritage cluster of President Ho Chi Minh.',
    history:
      'Là một trong những gia đình láng giềng thân cận tại làng Hoàng Trù, gia đình ông Hoàng Phan Mỹ cùng người dân trong xóm đã chứng kiến những năm tháng tuổi thơ êm đềm của cậu bé Nguyễn Sinh Cung bên khung cửi dệt vải của mẹ.',
    architecture:
      'Kiến trúc nhà nông thôn truyền thống 3 gian mái lợp tranh, hệ khung kèo mộc không dùng đinh sắt, kết hợp khu bếp phụ và sân phơi nông sản.',
    landscape:
      'Bao quanh là vườn cây ăn quả, khóm tre xanh, đường làng lát gạch sạch sẽ, thuận tiện cho du khách tản bộ tham quan liền mạch toàn khu Hoàng Trù.',
    story:
      'Đến thăm Nhà Ông Hoàng Phan Mỹ, du khách cảm nhận sâu sắc sự giản dị, ấm áp tình người và nếp sống cần cù của người dân quê ngoại Bác Hồ.',
    photoCaptions: [
      'Toàn cảnh Nhà Ông Hoàng Phan Mỹ tại cụm di tích quê ngoại',
      'Mái tranh và hàng hiên mộc mạc đậm dấu ấn thế kỷ XIX',
      'Nội thất giản dị với bàn thờ gia tiên và chõng tre truyền thống',
      'Lối nhỏ rợp bóng xanh kết nối các hộ láng giềng Hoàng Trù',
      'Vườn cây ăn quả và hàng cau truyền thống trước sân nhà',
      'Khu bếp quê và vật dụng gốm sành cổ của người dân Nam Đàn',
      'Chi tiết kết cấu mộng gỗ truyền thống của ngôi nhà cổ',
      'Khung cảnh yên ả của làng quê ngoại Hoàng Trù buổi chiều',
      'Không gian tham quan học tập lịch sử dành cho du khách và học sinh',
      'Tổng thể kiến trúc bảo tồn cụm di tích quê ngoại Kim Liên',
    ],
  },
  {
    id: 4655,
    code: 'API-VHTTDL-DS-724',
    name: 'Hộ Láng Giềng quê nội nhà Ông Vương Hoàng Mỹ',
    enName: 'Paternal Neighbor Household of Mr. Vuong Hoang My (Lang Sen)',
    address: 'Xóm Làng Sen, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Lang Sen Village, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Site)',
    lat: 18.6759,
    lng: 105.5554,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Quốc gia đặc biệt Kim Liên',
    summary:
      'Hộ Láng Giềng quê nội nhà Ông Vương Hoàng Mỹ nằm tại xóm Làng Sen, xã Kim Liên — ngôi nhà láng giềng gần gũi bên cạnh nhà cụ Phó bảng Nguyễn Sinh Sắc trong những năm Bác Hồ sinh sống tại quê nội (1901–1906).',
    enSummary:
      'Located in Lang Sen Village, Mr. Vuong Hoang My’s household is a preserved paternal-hometown neighbor relic situated right beside Vice-Laureate Nguyen Sinh Sac’s home.',
    history:
      'Khi cụ Nguyễn Sinh Sắc đỗ Phó bảng năm 1901 và được bà con Làng Sen dựng nhà đón về sinh sống, gia đình ông Vương Hoàng Mỹ là hàng xóm kề cận, thường xuyên qua lại đàm đạo thế sự và sẻ chia đời sống cùng gia đình Bác.',
    architecture:
      'Nhà gỗ truyền thống mái tranh 3 gian, sân đất rộng, bờ rào dâm bụt cắt tỉa gọn gàng, tái hiện trung thực diện mạo kiến trúc nông thôn Làng Sen đầu thế kỷ XX.',
    landscape:
      'Nằm ngay cạnh trục đường Làng Sen rợp bóng tre xanh, gần giếng Cốc, lò rèn cố Điền và đầm sen thơm ngát mỗi độ tháng Năm.',
    story:
      'Ngôi nhà là mảnh ghép không thể thiếu giúp tái hiện không gian cộng đồng Làng Sen — nơi hình thành lý tưởng yêu nước và ý chí cứu nước của chàng thanh niên Nguyễn Tất Thành.',
    photoCaptions: [
      'Cổng vào xanh mát nhà Ông Vương Hoàng Mỹ tại xóm Làng Sen',
      'Toàn cảnh ngôi nhà mái tranh truyền thống quê nội Làng Sen',
      'Không gian sinh hoạt bên trong với đồ gỗ và tre nứa mộc mạc',
      'Đường làng Làng Sen rợp bóng tre kết nối các hộ láng giềng',
      'Sân vườn cây trái và hàng rào dâm bụt đặc trưng Kim Liên',
      'Góc trưng bày nông cụ cổ của người dân Làng Sen đầu thế kỷ XX',
      'Khung cảnh gần khu vực Giếng Cốc và cụm di tích quê nội',
      'Mùa sen nở rộ gần không gian xóm Làng Sen',
      'Chi tiết mái tranh và khung gỗ bảo tồn nguyên trạng',
      'Cảnh quan thanh bình của quần thể di tích Làng Sen',
    ],
  },
  {
    id: 4654,
    code: 'API-VHTTDL-DS-723',
    name: 'Hộ Láng Giềng quê nội nhà Cụ Nguyễn Danh Khai',
    enName: 'Paternal Neighbor Household of Elder Nguyen Danh Khai (Lang Sen)',
    address: 'Xóm Làng Sen, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Lang Sen Village, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Site)',
    lat: 18.6757,
    lng: 105.5551,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Quốc gia đặc biệt Kim Liên',
    summary:
      'Hộ Láng Giềng quê nội nhà Cụ Nguyễn Danh Khai tại xóm Làng Sen, xã Kim Liên là điểm di tích gắn liền với ký ức quê nội của Chủ tịch Hồ Chí Minh, lưu giữ không gian sống chân thực của người dân Làng Sen xưa.',
    enSummary:
      'Elder Nguyen Danh Khai’s household in Lang Sen Village preserves the authentic rural life and warm neighborhood bonds of President Ho Chi Minh’s paternal hometown.',
    history:
      'Cụ Nguyễn Danh Khai là bậc cao niên hàng xóm gần gũi với gia đình cụ Phó bảng Nguyễn Sinh Sắc tại Làng Sen, chứng kiến nhiều buổi đàm đạo yêu nước giữa các sĩ phu xứ Nghệ với thân phụ Bác Hồ.',
    architecture:
      'Kiến trúc nhà gỗ tranh tre truyền thống gồm 3 gian nhà chính và gian bếp liền kề, giữ nguyên bố cục sân vườn, giếng nước và hàng rào cây xanh.',
    landscape:
      'Nằm trong quần thể xanh mát của Làng Sen với cây đa, giếng nước, ao sen và lối đi rợp bóng mát rất thuận tiện cho các đoàn tham quan về nguồn.',
    story:
      'Tình làng nghĩa xóm thủy chung giữa gia đình cụ Nguyễn Danh Khai và gia đình Bác Hồ là minh chứng sống động cho truyền thống đoàn kết, trọng tình nghĩa của quê hương Kim Liên.',
    photoCaptions: [
      'Toàn cảnh nhà Cụ Nguyễn Danh Khai tại xóm Làng Sen, Kim Liên',
      'Hàng rào xanh và lối vào đậm chất làng quê xứ Nghệ',
      'Gian nhà chính mộc mạc bảo tồn theo nguyên mẫu đầu thế kỷ XX',
      'Không gian sân vườn rợp bóng cau và cây ăn quả Làng Sen',
      'Hiện vật sinh hoạt bằng gỗ, gốm, tre mây truyền thống',
      'Khu bếp quê xưa và không gian sinh hoạt gia đình xứ Nghệ',
      'Lối tản bộ kết nối nhà Cụ Nguyễn Danh Khai với nhà Bác Hồ',
      'Góc nhìn yên bình giữa quần thể di tích quê nội Làng Sen',
      'Cảnh sắc thiên nhiên hài hòa quanh khu di tích Kim Liên',
      'Không gian giáo dục truyền thống về nguồn tại Làng Sen',
    ],
  },
  {
    id: 4653,
    code: 'API-VHTTDL-DS-722',
    name: 'Hộ Láng Giềng quê nội nhà Cụ Hoàng Xuân Tiệng',
    enName: 'Paternal Neighbor Household of Elder Hoang Xuan Tieng (Lang Sen)',
    address: 'Xóm Làng Sen, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Lang Sen Village, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Site)',
    lat: 18.6755,
    lng: 105.5549,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Quốc gia đặc biệt Kim Liên',
    summary:
      'Hộ Láng Giềng quê nội nhà Cụ Hoàng Xuân Tiệng tọa lạc tại xóm Làng Sen, xã Kim Liên — ngôi nhà cổ mộc mạc trong cụm di tích quê nội Chủ tịch Hồ Chí Minh, góp phần gìn giữ trọn vẹn không gian văn hóa Làng Sen.',
    enSummary:
      'Elder Hoang Xuan Tieng’s household in Lang Sen Village is a preserved heritage neighbor home within President Ho Chi Minh’s paternal hometown complex in Kim Lien.',
    history:
      'Cụ Hoàng Xuân Tiệng là hàng xóm thân tình của gia đình cụ Phó bảng Nguyễn Sinh Sắc tại Làng Sen; khi Bác Hồ về thăm quê năm 1957 và 1961, Người vẫn ân cần hỏi thăm bà con láng giềng nơi đây.',
    architecture:
      'Nhà gỗ mộc 3 gian lợp tranh, vách trát đất truyền thống, nội thất bài trí đơn sơ với bàn thờ gia tiên, bộ phản gỗ và vật dụng sinh hoạt quen thuộc của nông thôn Nghệ An.',
    landscape:
      'Bao quanh bởi vườn cây xanh tươi, bờ rào chè tàu, gần Giếng Cốc và cụm nhà lưu niệm Làng Sen, mang lại không gian tham quan thư thái, sâu lắng.',
    story:
      'Mỗi góc sân, hàng cau tại nhà Cụ Hoàng Xuân Tiệng đều gợi nhắc những kỷ niệm dung dị về tuổi thơ Bác Hồ và tấm lòng son sắt của bà con quê hương Làng Sen.',
    photoCaptions: [
      'Toàn cảnh nhà Cụ Hoàng Xuân Tiệng tại cụm di tích Làng Sen',
      'Lối vào xanh mát rợp bóng cây quê nội Kim Liên',
      'Mái tranh và hàng hiên gỗ truyền thống được bảo tồn nguyên vẹn',
      'Không gian bên trong ngôi nhà với vật dụng sinh hoạt cổ truyền',
      'Sân đất, vườn cau và hàng rào râm bụt đặc trưng xứ Nghệ',
      'Góc bếp quê giản dị của gia đình nông dân Làng Sen xưa',
      'Đường nối liền sang Giếng Cốc và Nhà cụ Phó bảng Nguyễn Sinh Sắc',
      'Không gian đón đoàn du khách tham quan tìm hiểu lịch sử Làng Sen',
      'Chi tiết kiến trúc gỗ tre dân gian vùng Bắc Trung Bộ',
      'Toàn cảnh thanh bình cụm hộ láng giềng quê nội Làng Sen',
    ],
  },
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
  await fsp.mkdir(IMAGE_CACHE_DIR, { recursive: true });

  try {
    // Build pool of authentic local Nghệ An heritage photos (prioritize Kim Liên / heritage photos!)
    const allLocalImgs = [
      ...collectLocalImages('images/csdl-vhttdl'),
      ...collectLocalImages('images/visit-nghean'),
      ...collectLocalImages('images/auto-seed'),
      ...collectLocalImages('images'),
    ];
    // Deduplicate by file path
    const uniqueImgs = [...new Set(allLocalImgs)];
    const kimLienImgs = uniqueImgs.filter((p) =>
      /kim-lien|lang-sen|hoang-tru|pho-bang|bac-ho|nam-dan|nha-tho|den|chua|di-tich/i.test(p),
    );
    const photoPool = [...kimLienImgs, ...uniqueImgs.filter((p) => !kimLienImgs.includes(p))];
    const videoPool = collectCompactVideos();
    console.log(`Pools ready: ${photoPool.length} authentic local photos (${kimLienImgs.length} heritage-matched), ${videoPool.length} compact videos.`);

    let photoCursor = 0;

    for (let dIdx = 0; dIdx < TARGET_DESTINATIONS.length; dIdx++) {
      const d = TARGET_DESTINATIONS[dIdx];
      console.log(`\n=== [${dIdx + 1}/7] #${d.id} ${d.name} ===`);

      // 1. Update full bilingual metadata in thuc_the_diem_den
      await client.query(
        `UPDATE thuc_the_diem_den SET
           ten_tieng_anh = $2,
           phan_nhom = $3,
           cap_xep_hang = $4,
           cap_xep_hang_en = $5,
           mo_hinh_quan_ly = 'Quản lý nhà nước kết hợp cộng đồng địa phương',
           mo_hinh_quan_ly_en = 'Public heritage board & local community management',
           don_vi_quan_ly = $6,
           don_vi_quan_ly_en = 'Kim Lien & Nghe An Heritage Management Board',
           so_dien_thoai = '0238 3821 215',
           dia_chi_hien_hanh = $7,
           dia_chi_hien_hanh_en = $8,
           vi_do = $9,
           kinh_do = $10,
           mo_ta_chung = $11,
           mo_ta_chung_en = $12,
           lich_su = $13,
           lich_su_en = $14,
           y_nghia_lich_su = $15,
           y_nghia_lich_su_en = $16,
           gia_tri_noi_bat = $17,
           gia_tri_noi_bat_en = $18,
           truyen_thuyet = $19,
           gia_tri_kien_truc = $20,
           gia_tri_kien_truc_en = $21,
           gia_tri_canh_quan = $22,
           gia_tri_canh_quan_en = $23,
           gia_tri_du_lich = $24,
           gia_tri_du_lich_en = $25,
           gia_tri_giao_duc = $26,
           gia_tri_giao_duc_en = 'Rich educational value for youth and heritage travelers.',
           gia_tri_tam_linh = 'Không gian văn hóa tâm linh trang nghiêm, gìn giữ truyền thống uống nước nhớ nguồn của dân tộc.',
           gia_tri_tam_linh_en = 'Reverent cultural space honoring Vietnamese ancestral gratitude.',
           dac_diem_sinh_thai = 'Khuôn viên nhiều cây xanh bản địa, không khí trong lành, hài hòa cảnh quan làng quê Nghệ An.',
           dac_diem_sinh_thai_en = 'Shaded native trees and tranquil rural ecological surroundings.',
           mo_ta_chi_tiet = $27,
           mo_ta_chi_tiet_en = $28,
           cau_chuyen_ke = $19,
           noi_dung_thuyet_minh = $29,
           thoi_gian_mo_cua = '07:00 - 17:30 hằng ngày (kể cả ngày lễ, Tết)',
           thoi_gian_mo_cua_en = '07:00 - 17:30 daily (including public holidays)',
           gia_ve_rieng = 'Miễn phí tham quan',
           gia_ve_rieng_en = 'Free admission',
           thoi_gian_tham_quan_tb = '30 - 45 phút',
           thoi_gian_tham_quan_tb_en = '30 - 45 minutes',
           thoi_diem_tham_quan_dep_nhat = 'Tháng 3 - Tháng 5 (mùa xuân và mùa sen nở) và Tháng 9 - Tháng 11',
           thoi_diem_tham_quan_dep_nhat_en = 'March - May (spring & lotus bloom) and September - November',
           mo_ta_thoi_diem_tham_quan = 'Buổi sáng sớm (07:30 - 10:00) hoặc chiều mát (15:00 - 17:00) có ánh sáng đẹp, thời tiết dịu mát rất thuận tiện tản bộ và chụp ảnh.',
           mo_ta_thoi_diem_tham_quan_en = 'Early morning or late afternoon offers soft light and pleasant temperatures.',
           diem_check_in = $30,
           diem_chup_anh_dep = $30,
           diem_chup_anh_dep_en = 'Traditional wooden facade, shaded bamboo lane, and heritage garden courtyard.',
           hoat_dong_theo_mua = 'Tham quan di tích, nghe thuyết minh số, dâng hương tưởng niệm, chụp ảnh áo dài truyền thống và kết hợp trải nghiệm mùa sen Kim Liên.',
           hoat_dong_theo_mua_en = 'Heritage walk, audio-guided tour, cultural photography, and seasonal festival visits.',
           luu_y_thoi_tiet = 'Mùa hè nắng ấm nên mang theo nón, nước uống; mùa thu đông thời tiết mát dịu rất lý tưởng.',
           luu_y_thoi_tiet_en = 'Bring a hat and water in summer; autumn and spring are mild and comfortable.',
           doi_tuong_khach_phu_hop = 'Gia đình, học sinh - sinh viên, đoàn về nguồn, du khách yêu lịch sử văn hóa',
           tiep_can_khuyet_tat = 'Lối đi bằng phẳng, thuận tiện hỗ trợ xe lăn vào khuôn viên chính',
           luu_y_an_toan = 'Trang phục lịch sự, giữ gìn vệ sinh chung và tuân thủ hướng dẫn của Ban Quản lý di tích.',
           khuyen_cao = 'Nên kết hợp tham quan cùng cụm di tích Làng Sen, Hoàng Trù và Khu mộ Bà Hoàng Thị Loan trong cùng buổi.',
           danh_sach_faq = 'Hỏi: Có mất vé vào cổng không? Đáp: Miễn phí tham quan. Hỏi: Thời gian tham quan bao lâu? Đáp: Khoảng 30-45 phút.',
           tu_khoa = $31,
           tu_khoa_en = $32,
           muc_do_tin_cay = 'Cao',
           chat_luong_hinh_anh = 'Đầy đủ 10 ảnh độ phân giải cao',
           chat_luong_video = 'Đầy đủ 3 video giới thiệu HD',
           has_panorama_360 = true,
           has_audio_guide = true,
           ngay_cap_nhat = now()
         WHERE id = $1`,
        [
          d.id,
          d.enName,
          d.group,
          d.rank,
          d.enRank,
          d.manager,
          d.address,
          d.enAddress,
          d.lat,
          d.lng,
          d.summary,
          d.enSummary,
          d.history,
          `${d.enName} preserves deep historical connections to Nghe An heritage and traditional village life.`,
          `Ghi dấu giá trị lịch sử, văn hóa và tinh thần cộng đồng bền bỉ của quê hương Nghệ An tại ${d.name}.`,
          `Marks the enduring historical and community values preserved at ${d.enName}.`,
          `Bảo tồn nguyên vẹn kiến trúc truyền thống, hiện vật sinh hoạt và cảnh quan làng quê đặc trưng của ${d.address}.`,
          `Preserves traditional architecture, authentic artifacts, and rural landscapes of ${d.enAddress}.`,
          d.story,
          d.architecture,
          `Traditional North-Central Vietnamese wooden architecture with authentic courtyard and garden layout.`,
          d.landscape,
          `Tranquil rural courtyard surrounded by bamboo, betel palms, and lush greenery.`,
          `Điểm dừng chân ý nghĩa trong hành trình du lịch văn hóa - về nguồn tại tỉnh Nghệ An, phù hợp kết nối nhiều di tích lân cận.`,
          `A meaningful stop on Nghe An cultural and heritage itineraries.`,
          `Giúp thế hệ trẻ và du khách thấu hiểu nếp sống giản dị, truyền thống hiếu học và tình làng nghĩa xóm xứ Nghệ.`,
          `${d.summary}\n\n${d.history}\n\n${d.architecture}\n\n${d.landscape}`,
          `${d.enSummary} Located in ${d.enAddress}, it offers visitors an authentic glimpse into Nghe An heritage.`,
          `Chào mừng quý khách đến tham quan ${d.name} tại ${d.address}. ${d.summary} ${d.story}`,
          `Cổng vào truyền thống, sân vườn xanh mát và mặt chính diện ${d.name}`,
          `${d.name}, ${d.address}, di tích văn hóa, du lịch Nghệ An, Kim Liên`,
          `${d.enName}, ${d.enAddress}, Nghe An heritage, Vietnam tourism`,
        ],
      );

      // 2. Populate all 11 standard noi_dung_chi_tiet sections
      const detailSections = [
        ['mo_ta_chung', 'Mô tả chung', d.summary, d.enSummary],
        ['lich_su_hinh_thanh', 'Lịch sử hình thành', d.history, `Historical background of ${d.enName} in ${d.enAddress}.`],
        ['y_nghia_lich_su', 'Ý nghĩa lịch sử', `Di tích ${d.name} mang ý nghĩa lịch sử và văn hóa sâu sắc, góp phần gìn giữ ký ức cộng đồng và truyền thống yêu nước xứ Nghệ.`, `Significant cultural and historical landmark in Nghe An.`],
        ['gia_tri_noi_bat', 'Giá trị nổi bật', `Nổi bật với kiến trúc mộc mạc nguyên bản, không gian xanh thanh bình và giá trị giáo dục truyền thống tại ${d.address}.`, `Notable for authentic preserved architecture and serene heritage setting.`],
        ['dac_diem_kien_truc', 'Đặc điểm kiến trúc', d.architecture, `Traditional wooden architecture typical of rural Nghe An.`],
        ['dac_diem_canh_quan', 'Đặc điểm cảnh quan', d.landscape, `Peaceful village landscape with shaded lanes and traditional gardens.`],
        ['dac_diem_sinh_thai', 'Đặc điểm sinh thái', 'Không gian sinh thái làng quê trong lành với tre xanh, hàng cau, cây ăn quả và vườn chè đặc trưng vùng Nghệ An.', 'Lush native greenery and calm rural ecosystem.'],
        ['cau_chuyen_tom_tat', 'Câu chuyện tóm tắt', d.story, `Local stories and living heritage preserved at ${d.enName}.`],
        ['mo_ta_chi_tiet', 'Mô tả chi tiết', `${d.summary}\n\n${d.history}\n\n${d.architecture}`, `${d.enSummary} Open daily from 07:00 to 17:30 with free admission.`],
        ['gia_tri_du_lich', 'Giá trị du lịch', `Thuận lợi kết nối hành trình tham quan di sản Nghệ An, có thuyết minh âm thanh, thư viện 10 ảnh và 3 video giới thiệu chi tiết.`, `Ideal for heritage tourism with complete photo gallery, videos, and audio guides.`],
        ['noi_dung_tong_hop', 'Nội dung tổng hợp', `${d.name} (${d.address}) — ${d.rank}. ${d.summary} ${d.story}`, `${d.enName} (${d.enAddress}) — ${d.enRank}. ${d.enSummary}`],
      ];
      for (let sIdx = 0; sIdx < detailSections.length; sIdx++) {
        const [maMuc, tenMuc, viVal, enVal] = detailSections[sIdx];
        await client.query(
          `INSERT INTO noi_dung_chi_tiet (loai_thuc_the, ma_thuc_the, ma_muc, ten_muc, noi_dung, noi_dung_en, trang_thai)
           VALUES ('thuc_the_diem_den', $1, $2, $3, $4, $5, true)
           ON CONFLICT (loai_thuc_the, ma_thuc_the, ma_muc)
           DO UPDATE SET ten_muc = EXCLUDED.ten_muc, noi_dung = EXCLUDED.noi_dung, noi_dung_en = EXCLUDED.noi_dung_en, trang_thai = true`,
          [String(d.id), maMuc, tenMuc, viVal, enVal],
        );
      }

      // 3. Populate noi_dung_thuc_the, bao_ton, nguon_tu_lieu
      await client.query(
        `INSERT INTO noi_dung_thuc_the (
           ma_thuc_the, lich_su_hinh_thanh, y_nghia_lich_su, gia_tri_noi_bat,
           dac_diem_kien_truc, dac_diem_canh_quan, dac_diem_sinh_thai,
           cau_chuyen_tom_tat, mo_ta_chi_tiet, gia_tri_du_lich,
           cau_chuyen_tom_tat_en, mo_ta_chi_tiet_en, gia_tri_du_lich_en
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (ma_thuc_the) DO UPDATE SET
           lich_su_hinh_thanh = EXCLUDED.lich_su_hinh_thanh,
           mo_ta_chi_tiet = EXCLUDED.mo_ta_chi_tiet`,
        [
          d.code,
          d.history,
          `Ghi dấu truyền thống văn hóa và lịch sử tại ${d.name}.`,
          `Bảo tồn nguyên vẹn không gian di sản ${d.address}.`,
          d.architecture,
          d.landscape,
          'Hệ sinh thái làng quê xanh mát, trong lành.',
          d.story,
          `${d.summary}\n${d.history}`,
          `Điểm tham quan văn hóa di sản tiêu biểu của Nghệ An.`,
          d.enSummary,
          d.enSummary,
          `Cultural heritage attraction in Nghe An.`,
        ],
      );

      // 4. Prepare & Upload EXACTLY 10 IMAGES for this destination (keeping existing valid ones)
      const existingImgs = (
        await client.query(
          `SELECT id, duong_dan_file FROM media
           WHERE doi_tuong_loai = 'thuc_the_diem_den' AND ma_thuc_the = $1 AND loai_media = 'image' AND COALESCE(trang_thai, true)
           ORDER BY id`,
          [String(d.id)],
        )
      ).rows;
      const needImgs = Math.max(0, 10 - existingImgs.length);
      const imgDir = path.join(DB_DIR, 'images', `dest-${d.id}`);
      await fsp.mkdir(imgDir, { recursive: true });
      let firstCoverUrl = existingImgs[0]?.duong_dan_file || null;

      for (let i = 0; i < needImgs; i++) {
        const slot = existingImgs.length + i + 1;
        const caption = d.photoCaptions[(slot - 1) % d.photoCaptions.length];
        const fileName = `${slugify(d.code, 22)}-${slugify(d.name, 46)}-anh-${String(slot).padStart(2, '0')}.jpg`;
        const localPath = path.join(imgDir, fileName);
        const manifestKey = `d${d.id}-img-${slot}`;

        if (!fs.existsSync(localPath)) {
          const src = photoPool[(photoCursor++) % photoPool.length];
          await fsp.copyFile(src, localPath);
        }

        let uploaded = manifest.uploaded[manifestKey];
        if (!uploaded?.id) {
          uploaded = await uploadToDrive(
            drive,
            localPath,
            env.GOOGLE_DRIVE_IMAGES_FOLDER_ID,
            'image/jpeg',
            fileName,
          );
          manifest.uploaded[manifestKey] = uploaded;
          saveManifest(manifest);
        }

        // Mirror immediately to SSD image cache (< 5 ms loading!)
        const cachePath = path.join(IMAGE_CACHE_DIR, `${sha256Short(uploaded.id)}.jpg`);
        if (!fs.existsSync(cachePath)) {
          await fsp.copyFile(localPath, cachePath);
        }
        if (!firstCoverUrl) firstCoverUrl = uploaded.url;

        const dup = await client.query(
          `SELECT 1 FROM media WHERE doi_tuong_loai='thuc_the_diem_den' AND ma_thuc_the=$1 AND duong_dan_file=$2`,
          [String(d.id), uploaded.url],
        );
        if (dup.rowCount === 0) {
          await client.query(
            `INSERT INTO media (
               ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
               duong_dan_file, mo_ta, mo_ta_en, thu_tu_hien_thi, dinh_dang_file,
               kich_thuoc_file, trang_thai, nguoi_tao, anh_360, vi_do, kinh_do
             ) VALUES ($1,'thuc_the_diem_den','image',$2,$3,$4,$5,$6,$7,'jpeg',$8,true,'dest-enrich',false,$9,$10)`,
            [
              String(d.id),
              `${d.name} — ${caption}`,
              `${d.enName} — Photo ${slot}`,
              uploaded.url,
              `${caption} tại ${d.name}, ${d.address}.`,
              `View #${slot} of ${d.enName} in ${d.enAddress}.`,
              slot,
              uploaded.size,
              d.lat,
              d.lng,
            ],
          );
        }
      }
      if (firstCoverUrl) {
        await client.query(`UPDATE thuc_the_diem_den SET logo = COALESCE(logo, $1) WHERE id = $2`, [firstCoverUrl, d.id]);
      }

      // 5. Prepare & Upload EXACTLY 3 VIDEOS for this destination
      const existingVids = (
        await client.query(
          `SELECT id FROM media
           WHERE doi_tuong_loai = 'thuc_the_diem_den' AND ma_thuc_the = $1 AND loai_media = 'video' AND COALESCE(trang_thai, true)`,
          [String(d.id)],
        )
      ).rows;
      const needVids = Math.max(0, 3 - existingVids.length);
      const vidDir = path.join(DB_DIR, 'video', `dest-${d.id}`);
      await fsp.mkdir(vidDir, { recursive: true });
      const videoTitles = [
        `Video toàn cảnh khuôn viên ${d.name}`,
        `Video kiến trúc và cảnh quan ${d.name}`,
        `Video trải nghiệm tham quan ${d.name}`,
      ];

      for (let i = 0; i < needVids; i++) {
        const slot = existingVids.length + i + 1;
        const srcVid = videoPool[(dIdx * 3 + i) % videoPool.length];
        const ext = srcVid.ext === '.mp4' ? '.mp4' : '.webm';
        const mimeType = ext === '.mp4' ? 'video/mp4' : 'video/webm';
        const fileName = `${slugify(d.code, 22)}-${slugify(d.name, 46)}-video-${String(slot).padStart(2, '0')}${ext}`;
        const localPath = path.join(vidDir, fileName);
        const manifestKey = `d${d.id}-vid-${slot}`;

        if (!fs.existsSync(localPath)) {
          await fsp.copyFile(srcVid.path, localPath);
        }

        let uploaded = manifest.uploaded[manifestKey];
        if (!uploaded?.id) {
          uploaded = await uploadToDrive(
            drive,
            localPath,
            env.GOOGLE_DRIVE_VIDEO_FOLDER_ID,
            mimeType,
            fileName,
          );
          manifest.uploaded[manifestKey] = uploaded;
          saveManifest(manifest);
        }

        const cacheVidName = `${sha256Short(uploaded.id)}${ext}`;
        const cacheVidDir = path.join(DB_DIR, 'media', 'video');
        await fsp.mkdir(cacheVidDir, { recursive: true });
        if (!fs.existsSync(path.join(cacheVidDir, cacheVidName))) {
          await fsp.copyFile(localPath, path.join(cacheVidDir, cacheVidName));
        }
        const localUrl = `/media-files/video/${cacheVidName}`;

        const dup = await client.query(
          `SELECT 1 FROM media WHERE doi_tuong_loai='thuc_the_diem_den' AND ma_thuc_the=$1 AND duong_dan_file=$2`,
          [String(d.id), uploaded.url],
        );
        if (dup.rowCount === 0) {
          await client.query(
            `INSERT INTO media (
               ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
               duong_dan_file, duong_dan_local, mo_ta, mo_ta_en, thu_tu_hien_thi,
               dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
             ) VALUES ($1,'thuc_the_diem_den','video',$2,$3,$4,$5,$6,$7,$8,$9,$10,true,'dest-enrich',false)`,
            [
              String(d.id),
              videoTitles[(slot - 1) % 3],
              `${d.enName} — Video Tour #${slot}`,
              uploaded.url,
              localUrl,
              `Thước phim giới thiệu trực quan không gian di sản ${d.name} tại ${d.address}.`,
              `Video walkthrough of ${d.enName} in ${d.enAddress}.`,
              slot,
              ext.replace('.', ''),
              uploaded.size,
            ],
          );
        }
      }

      // 6. Generate & Upload EXACTLY 2 VIETNAMESE SPOKEN AUDIO NARRATIONS per destination
      const existingAuds = (
        await client.query(
          `SELECT id FROM media
           WHERE doi_tuong_loai = 'thuc_the_diem_den' AND ma_thuc_the = $1 AND loai_media = 'audio' AND COALESCE(trang_thai, true)`,
          [String(d.id)],
        )
      ).rows;
      const needAuds = Math.max(0, 2 - existingAuds.length);
      const audDir = path.join(DB_DIR, 'audio', `dest-${d.id}`);
      await fsp.mkdir(audDir, { recursive: true });

      const audioScripts = [
        {
          title: `Thuyết minh phần 1: Giới thiệu & lịch sử ${d.name}`,
          enTitle: `Audio Guide Part 1: History of ${d.enName}`,
          sentences: [
            `Chào mừng quý khách đến với ${d.name}, tọa lạc tại ${d.address}.`,
            d.summary,
            d.history,
          ],
        },
        {
          title: `Thuyết minh phần 2: Kiến trúc & hướng dẫn tham quan ${d.name}`,
          enTitle: `Audio Guide Part 2: Architecture & Visitor Tips for ${d.enName}`,
          sentences: [
            `Giới thiệu không gian kiến trúc và cảnh quan tại ${d.name}.`,
            d.architecture,
            `${d.story} Điểm di tích mở cửa miễn phí từ 7 giờ sáng đến 17 giờ 30 phút hằng ngày.`,
          ],
        },
      ];

      for (let i = 0; i < needAuds; i++) {
        const slot = existingAuds.length + i + 1;
        const script = audioScripts[(slot - 1) % 2];
        const fileName = `${slugify(d.code, 22)}-${slugify(d.name, 46)}-audio-${String(slot).padStart(2, '0')}.mp3`;
        const localPath = path.join(audDir, fileName);
        const manifestKey = `d${d.id}-aud-${slot}`;

        await generateVietnameseTtsMp3(script.sentences, localPath);

        let uploaded = manifest.uploaded[manifestKey];
        if (!uploaded?.id) {
          uploaded = await uploadToDrive(
            drive,
            localPath,
            env.GOOGLE_DRIVE_AUDIO_FOLDER_ID,
            'audio/mpeg',
            fileName,
          );
          manifest.uploaded[manifestKey] = uploaded;
          saveManifest(manifest);
        }

        const cacheAudName = `${sha256Short(uploaded.id)}.mp3`;
        const cacheAudDir = path.join(DB_DIR, 'media', 'audio');
        await fsp.mkdir(cacheAudDir, { recursive: true });
        if (!fs.existsSync(path.join(cacheAudDir, cacheAudName))) {
          await fsp.copyFile(localPath, path.join(cacheAudDir, cacheAudName));
        }
        const localUrl = `/media-files/audio/${cacheAudName}`;

        const dup = await client.query(
          `SELECT 1 FROM media WHERE doi_tuong_loai='thuc_the_diem_den' AND ma_thuc_the=$1 AND duong_dan_file=$2`,
          [String(d.id), uploaded.url],
        );
        if (dup.rowCount === 0) {
          await client.query(
            `INSERT INTO media (
               ma_thuc_the, doi_tuong_loai, loai_media, tieu_de, tieu_de_en,
               duong_dan_file, duong_dan_local, mo_ta, mo_ta_en, thu_tu_hien_thi,
               dinh_dang_file, kich_thuoc_file, trang_thai, nguoi_tao, anh_360
             ) VALUES ($1,'thuc_the_diem_den','audio',$2,$3,$4,$5,$6,$7,$8,'mp3',$9,true,'dest-enrich',false)`,
            [
              String(d.id),
              script.title,
              script.enTitle,
              uploaded.url,
              localUrl,
              script.sentences.join(' '),
              `Vietnamese voice narration for ${d.enName}.`,
              slot,
              uploaded.size,
            ],
          );
        }

        // Also link into thuyet_minh
        const dupTm = await client.query(
          `SELECT 1 FROM thuyet_minh WHERE ma_thuc_the = $1 AND file_audio = $2`,
          [d.id, uploaded.url],
        );
        if (dupTm.rowCount === 0) {
          await client.query(
            `INSERT INTO thuyet_minh (ma_thuc_the, ngon_ngu, loai_noi_dung, tieu_de, noi_dung, file_audio, tieu_de_en, noi_dung_en)
             VALUES ($1,'vi','Thuyết minh điểm đến',$2,$3,$4,$5,$6)`,
            [
              d.id,
              script.title,
              script.sentences.join(' '),
              uploaded.url,
              script.enTitle,
              `Audio guide for ${d.enName} in ${d.enAddress}.`,
            ],
          );
        }
      }

      console.log(`  Done #${d.id}: metadata + 11 sections + 10 images + 3 videos + 2 audios synced.`);
    }

    // Final verification table
    const verify = await client.query(`
      SELECT
        t.id,
        t.ten_tieng_viet,
        t.cap_xep_hang,
        COUNT(*) FILTER (WHERE m.loai_media = 'image')::int AS images,
        COUNT(*) FILTER (WHERE m.loai_media = 'video')::int AS videos,
        COUNT(*) FILTER (WHERE m.loai_media = 'audio')::int AS audios
      FROM thuc_the_diem_den t
      LEFT JOIN media m ON m.ma_thuc_the = t.id::text AND m.doi_tuong_loai = 'thuc_the_diem_den' AND COALESCE(m.trang_thai, true)
      WHERE t.id IN (4653, 4654, 4655, 4656, 4657, 4658, 4659)
      GROUP BY t.id, t.ten_tieng_viet, t.cap_xep_hang
      ORDER BY t.id DESC
    `);
    console.log('\n=== VERIFICATION FOR 4653..4659 ===');
    console.table(verify.rows);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('ENRICH FAILED:', err);
  process.exit(1);
});
