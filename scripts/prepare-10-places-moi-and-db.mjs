import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { Client } = require('pg');

const ROOT = process.cwd();
const DB_DIR = path.join(ROOT, 'database');
const MOI_DIR = path.join(DB_DIR, 'images', 'moi');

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
          'User-Agent': 'NgheAnTourismPortal/2.0 (contact@ngheantourism.vn; heritage archive)',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        await sleep(500 * attempt);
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
      await sleep(500 * attempt);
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
          'User-Agent': 'NgheAnTourismPortal/2.0 (contact@ngheantourism.vn; heritage archive)',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429) {
        await sleep(1100 * attempt);
        continue;
      }
      if (!res.ok) {
        await sleep(350 * attempt);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 6000 || buf.length > 8 * 1024 * 1024) continue;
      const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
      const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
      if (!isJpg && !isPng && !isWebp) continue;
      await fsp.writeFile(destPath, buf);
      return buf.length;
    } catch {
      await sleep(400 * attempt);
    }
  }
  return 0;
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

function listLocalFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => exts.some((e) => f.toLowerCase().endsWith(e)))
    .map((f) => path.join(dir, f))
    .filter((p) => fs.statSync(p).isFile() && fs.statSync(p).size > 6000);
}

async function ensurePhotosInFolder(destDir, fileSpecs, usedUrls, localFallbacks = []) {
  await fsp.mkdir(destDir, { recursive: true });
  let saved = 0;
  let fbIdx = 0;

  for (const spec of fileSpecs) {
    const outPath = path.join(destDir, spec.fileName);
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 6000) {
      saved += 1;
      continue;
    }
    let bytes = 0;
    for (const q of spec.queries || []) {
      const candidates = await searchWikimediaImages(q, 14);
      for (const candidateUrl of candidates) {
        if (usedUrls.has(candidateUrl)) continue;
        usedUrls.add(candidateUrl);
        bytes = await downloadImageToFile(candidateUrl, outPath);
        if (bytes > 0) break;
      }
      if (bytes > 0) break;
      await sleep(150);
    }
    if (!bytes && localFallbacks.length > 0) {
      const src = localFallbacks[fbIdx % localFallbacks.length];
      fbIdx += 1;
      if (src && fs.existsSync(src)) {
        await fsp.copyFile(src, outPath);
        bytes = fs.statSync(outPath).size;
      }
    }
    if (bytes > 0) saved += 1;
  }
  return saved;
}

// =============================================================================
// 10 TARGET PLACES (exact folder names & DB IDs/codes)
// =============================================================================
const TEN_PLACES = [
  {
    id: 4659,
    extraIds: [],
    code: 'API-VHTTDL-DS-881',
    folder: 'Mộ tổ Phan Đức Môn và nhà thờ họ Phan',
    prefix: '4659-mo-to-phan-duc-mon-va-nha-tho-ho-phan',
    name: 'Mộ tổ Phan Đức Môn và nhà thờ họ Phan',
    enName: 'Ancestral Tomb of Phan Duc Mon & Phan Clan Temple',
    address: 'Xã Bình Minh, tỉnh Nghệ An',
    enAddress: 'Binh Minh Commune, Nghe An Province',
    rank: 'Di tích lịch sử văn hóa cấp tỉnh',
    enRank: 'Provincial Historical & Cultural Relic',
    lat: 18.9625,
    lng: 105.458,
    group: 'Di tích văn hóa - dòng họ',
    manager: 'Ban Quản lý Di tích xã Bình Minh & Hội đồng gia tộc họ Phan',
    summary:
      'Mộ tổ Phan Đức Môn và nhà thờ họ Phan là cụm di tích lịch sử - văn hóa tiêu biểu tại xã Bình Minh, tỉnh Nghệ An, nơi tôn vinh vị thủy tổ dòng họ Phan có công khai khẩn đất đai, khuyến học và gìn giữ nếp gia phong xứ Nghệ qua nhiều thế kỷ.',
    enSummary:
      'The Ancestral Tomb of Phan Duc Mon and the Phan Clan Temple in Binh Minh Commune, Nghe An honor the founding ancestor of the Phan lineage and preserve centuries of traditional Nghe An clan architecture and scholarly heritage.',
    history:
      'Cụ Phan Đức Môn là bậc tiền hiền có công lập ấp, mở mang ruộng vườn và đặt nền móng cho truyền thống hiếu học tại vùng đất Bình Minh. Nhà thờ họ Phan được con cháu xây dựng và trùng tu trang nghiêm, lưu giữ sắc phong, gia phả, hoành phi và câu đối cổ.',
    architecture:
      'Kiến trúc nhà thờ 3 gian 2 hồi bằng gỗ lim và gỗ mít truyền thống Bắc Trung Bộ, mái ngói mũi hài, bờ nóc đắp lưỡng long chầu nguyệt cùng hệ thống hương án, long ngai, bài vị sơn son thếp vàng.',
    landscape:
      'Khuôn viên thoáng đãng, rợp bóng cây cổ thụ, sân gạch rộng và tường hoa cổ kính giữa làng quê thanh bình.',
    story:
      'Hằng năm vào dịp giỗ tổ và lễ hội mùa xuân, con cháu họ Phan từ khắp mọi miền trở về dâng hương tưởng niệm, trao học bổng khuyến học và ôn lại truyền thống nhân nghĩa của dòng họ.',
    destPhotos: [
      { slug: 'toan-canh-cong-tam-quan-nha-tho-ho-phan', queries: ['Vietnamese ancestral temple gate', 'nha tho ho Vietnam'] },
      { slug: 'khu-lang-mo-to-phan-duc-mon', queries: ['Vietnamese historical tomb stone', 'ancient Vietnamese tomb shrine'] },
      { slug: 'mat-chinh-dien-nha-tho-3-gian', queries: ['Vietnamese wooden temple facade', 'traditional Vietnamese temple roof'] },
      { slug: 'gian-tho-chinh-huong-an-hoanh-phi', queries: ['Vietnamese temple altar incense', 'traditional ancestral altar Vietnam'] },
      { slug: 'san-gach-va-khuon-vien-cay-xanh', queries: ['Vietnamese temple courtyard trees', 'historic temple garden Vietnam'] },
      { slug: 'hoa-van-cham-khac-go-co', queries: ['Vietnamese wood carving temple dragon', 'traditional temple wood architecture Vietnam'] },
    ],
    figurePhotos: [
      { slug: 'bac-tien-hien-si-tu-xu-nghe', queries: ['Vietnamese traditional scholar statue', 'Confucian scholar temple Vietnam'] },
      { slug: 'bia-ky-tuong-niem-thuy-to-phan-duc-mon', queries: ['Vietnamese ancient stone stele', 'stone stele temple Vietnam'] },
    ],
    artifactPhotos: [
      { slug: 'sac-phong-co-trieu-nguyen-ho-phan', queries: ['Vietnamese ancient calligraphy scroll', 'imperial decree Vietnam'] },
      { slug: 'huong-an-go-mit-cham-rong', queries: ['Vietnamese carved wooden altar', 'gilded wooden altar Vietnam'] },
    ],
    videoQueries: ['database/video/dest-4659', 'database/video/auto-seed/API-VHTTDL-DL-153-Diem-du-lich-Lang-Quynh-Doi-huyen-Quynh-Luu-tinh-Nghe-An-video.webm'],
    narration: [
      'Chào mừng quý khách đến với cụm di tích Mộ tổ Phan Đức Môn và Nhà thờ họ Phan tại xã Bình Minh, tỉnh Nghệ An.',
      'Đây là di tích lịch sử văn hóa cấp tỉnh tôn vinh bậc tiền hiền Phan Đức Môn có công khai ấp, mở mang ruộng vườn và gây dựng truyền thống hiếu học.',
      'Nhà thờ mang kiến trúc gỗ lim truyền thống ba gian hai hồi, mái ngói mũi hài và lưu giữ nhiều sắc phong, gia phả, hoành phi câu đối quý giá.',
    ],
  },
  {
    id: 4658,
    extraIds: [],
    code: 'API-VHTTDL-DS-727',
    folder: 'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Xuân Thục',
    prefix: '4658-ho-lang-gieng-que-ngoai-nha-ong-hoang-xuan-thuc',
    name: 'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Xuân Thục',
    enName: 'Maternal Neighbor Household of Mr. Hoang Xuan Thuc (Hoang Tru)',
    address: 'Xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Hoang Tru Hamlet, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6772,
    lng: 105.5695,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Xuân Thục thuộc cụm di tích Hoàng Trù (xã Kim Liên) là ngôi nhà truyền thống tái hiện trọn vẹn không gian làng quê xứ Nghệ gắn với 5 năm tuổi thơ đầu đời của Chủ tịch Hồ Chí Minh.',
    enSummary:
      'The neighbor household of Mr. Hoang Xuan Thuc in Hoang Tru Hamlet preserves the authentic 19th-century Nghe An village setting surrounding President Ho Chi Minh’s maternal birthplace.',
    history:
      'Gia đình ông Hoàng Xuân Thục là hộ láng giềng thân thiết bên cạnh nhà cụ Hoàng Xuân Đường (ông ngoại Bác Hồ). Căn nhà góp phần bảo tồn nguyên vẹn cấu trúc xóm làng truyền thống Hoàng Trù cuối thế kỷ XIX.',
    architecture:
      'Nhà tranh vách đất, cột kèo gỗ xoan, hàng rào dâm bụt xanh mướt và khoảng sân đất nện bình dị đậm chất nông thôn Bắc Trung Bộ.',
    landscape:
      'Nằm giữa vườn cau, bụi tre, cây ăn quả và lối ngõ rợp bóng mát của xóm Hoàng Trù yên bình.',
    story:
      'Tình làng nghĩa xóm đầm ấm ở Hoàng Trù đã hun đúc tâm hồn nhân ái và lòng yêu thương con người sâu sắc trong cậu bé Nguyễn Sinh Cung từ thuở ấu thơ.',
    destPhotos: [
      { slug: 'nha-tranh-truyen-thong-xom-hoang-tru', queries: ['Hoang Tru Kim Lien house', 'traditional thatched house Vietnam'] },
      { slug: 'hang-rao-dam-but-ngo-lang-hoang-tru', queries: ['Kim Lien village Vietnam garden', 'Vietnamese rural village path bamboo'] },
      { slug: 'san-vuon-cay-an-qua-que-ngoai', queries: ['Vietnamese village courtyard garden', 'traditional rural house garden Vietnam'] },
      { slug: 'khong-gian-sinh-hoat-nha-co', queries: ['traditional Vietnamese wooden house interior', 'Kim Lien Ho Chi Minh house interior'] },
      { slug: 'nha-ngang-va-nong-cu-truyen-thong', queries: ['traditional Vietnamese farmhouse kitchen', 'rural Vietnam wooden house'] },
      { slug: 'canh-quan-xom-hoang-tru-kim-lien', queries: ['Hoang Tru village Nghe An', 'Nghe An countryside village'] },
    ],
    figurePhotos: [
      { slug: 'ba-hoang-thi-loan-que-ngoai-hoang-tru', queries: ['Hoang Thi Loan Vietnam', 'Ho Chi Minh mother memorial'] },
      { slug: 'chu-tich-ho-chi-minh-thoi-nien-thieu', queries: ['Ho Chi Minh portrait Vietnam', 'Ho Chi Minh statue Nghe An'] },
    ],
    artifactPhotos: [
      { slug: 'bo-phan-go-va-am-chen-hoang-tru', queries: ['traditional Vietnamese wooden bed house', 'antique Vietnamese ceramic tea set'] },
      { slug: 'coi-da-gia-gao-va-nong-nia-tre', queries: ['traditional stone rice mortar Vietnam', 'Vietnamese woven bamboo basket tray'] },
    ],
    videoQueries: ['database/video/dest-4658', 'database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Chào mừng quý khách đến tham quan Hộ Láng Giềng quê ngoại nhà ông Hoàng Xuân Thục tại xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An.',
      'Ngôi nhà nằm trong quần thể Di tích quốc gia đặc biệt Kim Liên, tái hiện sinh động không gian xóm làng truyền thống nơi Chủ tịch Hồ Chí Minh cất tiếng khóc chào đời và sống năm năm tuổi thơ đầu đời.',
      'Nếp nhà tranh mộc mạc, hàng rào dâm bụt xanh và những vật dụng sinh hoạt cổ truyền giúp du khách cảm nhận sâu sắc tình làng nghĩa xóm đầm ấm của quê ngoại Bác Hồ.',
    ],
  },
  {
    id: 4657,
    extraIds: [],
    code: 'API-VHTTDL-DS-726',
    folder: 'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Phan Quỳnh',
    prefix: '4657-ho-lang-gieng-que-ngoai-nha-ong-hoang-phan-quynh',
    name: 'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Phan Quỳnh',
    enName: 'Maternal Neighbor Household of Mr. Hoang Phan Quynh (Hoang Tru)',
    address: 'Xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Hoang Tru Hamlet, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6774,
    lng: 105.5691,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Hộ Láng Giềng quê ngoại nhà Ông Hoàng Phan Quỳnh là một thành phần quan trọng của cụm di tích Hoàng Trù – xã Kim Liên, bảo lưu trọn vẹn kiến trúc nhà gỗ mái tranh và nghề dệt vải thủ công xưa của người dân xứ Nghệ.',
    enSummary:
      'Mr. Hoang Phan Quynh’s neighbor household in Hoang Tru preserves traditional thatched-roof architecture and folk weaving heritage beside Ho Chi Minh’s maternal home.',
    history:
      'Cùng với nhà cụ Hoàng Xuân Đường, hộ gia đình ông Hoàng Phan Quỳnh tạo nên quần thể cư trú liền kề của cộng đồng xóm Hoàng Trù cuối thế kỷ XIX, gắn với ký ức tuổi thơ Bác Hồ.',
    architecture:
      'Kiến trúc nhà 3 gian lợp tranh, cột gỗ xoan, vách tre trát đất, sân gạch mộc và giàn trầu xanh trước hiên.',
    landscape:
      'Bao quanh bởi vườn chuối, hàng cau, giếng nước trong và lối đi lát gạch thanh bình.',
    story:
      'Âm thanh thoi đưa bên khung cửi và những câu hát ví giặm của các bà, các mẹ ở Hoàng Trù đã nuôi dưỡng tâm hồn nghệ thuật và lòng yêu quê hương của Bác Hồ.',
    destPhotos: [
      { slug: 'ngo-vao-nha-ong-hoang-phan-quynh', queries: ['Vietnamese thatched roof cottage', 'Hoang Tru Kim Lien Nghe An'] },
      { slug: 'mai-tranh-nha-3-gian-hoang-tru', queries: ['traditional wooden thatched house Vietnam', 'Kim Lien Ho Chi Minh village'] },
      { slug: 'vuon-cau-hang-tre-que-ngoai', queries: ['areca palm garden Vietnam village', 'bamboo lane rural Vietnam'] },
      { slug: 'khong-gian-hien-nha-truyen-thong', queries: ['Vietnamese traditional house porch', 'rural house Vietnam'] },
      { slug: 'khuon-vien-cay-xanh-kim-lien', queries: ['Nghe An village garden trees', 'Kim Lien heritage park'] },
      { slug: 'goc-trung-bay-doi-song-lang-que', queries: ['Vietnamese folk village museum', 'traditional rural courtyard Vietnam'] },
    ],
    figurePhotos: [
      { slug: 'chan-dung-ba-hoang-thi-loan', queries: ['Hoang Thi Loan memorial', 'Vietnamese traditional mother loom'] },
      { slug: 'gia-dinh-cu-hoang-xuan-duong', queries: ['Ho Chi Minh Kim Lien memorial', 'Ho Chi Minh museum portrait'] },
    ],
    artifactPhotos: [
      { slug: 'khung-cui-det-vai-hoang-tru', queries: ['traditional wooden weaving loom Vietnam', 'handloom textile weaving Asia'] },
      { slug: 'chum-sanh-dung-nuoc-mua-co', queries: ['Vietnamese terracotta water jar', 'traditional earthenware ceramic jar Asia'] },
    ],
    videoQueries: ['database/video/dest-4657', 'database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Quý khách đang dừng chân tại Hộ Láng Giềng quê ngoại nhà ông Hoàng Phan Quỳnh, xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An.',
      'Đây là ngôi nhà truyền thống góp phần bảo tồn nguyên vẹn cảnh quan xóm làng quê ngoại của Chủ tịch Hồ Chí Minh từ cuối thế kỷ mười chín.',
      'Bên trong còn lưu giữ khung cửi dệt vải, chum sành và nhiều vật dụng quen thuộc gắn với đời sống lao động cần cù của người dân Hoàng Trù.',
    ],
  },
  {
    id: 4656,
    extraIds: [],
    code: 'API-VHTTDL-DS-725',
    folder: 'Nhà Ông Hoàng Phan Mỹ (Hộ Láng Giềng quê ngoại)',
    prefix: '4656-nha-ong-hoang-phan-my-ho-lang-gieng-que-ngoai',
    name: 'Nhà Ông Hoàng Phan Mỹ (Hộ Láng Giềng quê ngoại)',
    enName: 'House of Mr. Hoang Phan My (Hoang Tru Maternal Neighbor)',
    address: 'Xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Hoang Tru Hamlet, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.677,
    lng: 105.5688,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Nhà Ông Hoàng Phan Mỹ (Hộ Láng Giềng quê ngoại) thuộc cụm di tích Hoàng Trù, xã Kim Liên – nơi bảo tồn không gian sinh hoạt, gia phong hiếu học và tình cảm gắn bó của cộng đồng làng quê ngoại Bác Hồ.',
    enSummary:
      'The House of Mr. Hoang Phan My in Hoang Tru Hamlet reflects the scholarly spirit and close-knit rural community around President Ho Chi Minh’s maternal birthplace.',
    history:
      'Nằm liền kề khu di tích quê ngoại Hoàng Trù, ngôi nhà ông Hoàng Phan Mỹ được bảo tồn và phục dựng theo đúng nguyên mẫu nhà cổ xứ Nghệ cuối thế kỷ XIX.',
    architecture:
      'Nhà 3 gian 2 chái gỗ mộc, mái tranh dày, bàn thờ gia tiên trang nghiêm cùng tủ sách chữ Hán và bộ đồ đồng sinh hoạt xưa.',
    landscape:
      'Sân đất sạch sẽ, bờ rào cây xanh và hàng cau thẳng tắp hòa cùng không gian yên ả của xã Kim Liên.',
    story:
      'Mỗi khi du khách ghé thăm Hoàng Trù, dạo bước qua các hộ láng giềng sẽ cảm nhận trọn vẹn bầu không khí chân quê từng nâng bước tuổi thơ của Bác Hồ.',
    destPhotos: [
      { slug: 'toan-canh-nha-ong-hoang-phan-my', queries: ['Vietnamese traditional wooden cottage', 'Kim Lien Nghe An thatched house'] },
      { slug: 'loi-vao-san-vuon-que-ngoai', queries: ['Vietnamese rural garden gate', 'traditional village path Vietnam'] },
      { slug: 'gian-giua-tiep-khach-nha-co', queries: ['traditional Vietnamese house interior table', 'Vietnamese wooden house hall'] },
      { slug: 'hang-cau-vuon-cay-xom-hoang-tru', queries: ['Vietnam rural palm trees garden', 'Nghe An countryside house'] },
      { slug: 'khong-gian-nha-bep-truyen-thong', queries: ['traditional Vietnamese village kitchen', 'Vietnamese rural architecture'] },
      { slug: 'canh-quan-di-tich-hoang-tru', queries: ['Kim Lien historical site Vietnam', 'Hoang Tru Kim Lien'] },
    ],
    figurePhotos: [
      { slug: 'chu-tich-ho-chi-minh-va-que-ngoai', queries: ['Ho Chi Minh Nghe An', 'Ho Chi Minh historic photo'] },
      { slug: 'cu-hoang-xuan-duong-nho-si-hoang-tru', queries: ['Vietnamese traditional scholar portrait', 'Vietnam historical scholar'] },
    ],
    artifactPhotos: [
      { slug: 'tu-sach-chu-han-va-nghien-muc-da', queries: ['traditional calligraphy inkstone brush', 'antique wooden bookshelf Asia'] },
      { slug: 'bo-mam-dong-va-bat-dia-gom-co', queries: ['antique brass tray traditional Asia', 'traditional Vietnamese ceramic bowls'] },
    ],
    videoQueries: ['database/video/dest-4656', 'database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Chào mừng quý khách đến thăm Nhà ông Hoàng Phan Mỹ, hộ láng giềng quê ngoại tại xóm Hoàng Trù, xã Kim Liên, tỉnh Nghệ An.',
      'Ngôi nhà nằm trong quần thể Di tích quốc gia đặc biệt Kim Liên, lưu giữ trọn vẹn kiến trúc nhà gỗ mái tranh cùng truyền thống hiếu học xứ Nghệ.',
      'Tham quan ngôi nhà giúp du khách hiểu rõ hơn về môi trường văn hóa, gia phong và tình cảm gắn bó của cộng đồng làng quê ngoại Chủ tịch Hồ Chí Minh.',
    ],
  },
  {
    id: 1199,
    extraIds: [4282],
    code: 'BTNA-XVNT-001',
    folder: 'Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh',
    prefix: '1199-bao-tang-nghe-an-xo-viet-nghe-tinh',
    name: 'Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh',
    enName: 'Nghe An - Nghe Tinh Soviet Museum',
    address: 'Số 07 đường Đào Tấn, phường Thành Vinh, tỉnh Nghệ An',
    enAddress: 'No. 07 Dao Tan Street, Thanh Vinh Ward, Nghe An Province',
    rank: 'Bảo tàng hạng I quốc gia – Di tích lịch sử tiêu biểu tỉnh Nghệ An',
    enRank: 'Grade-I National Museum & Iconic Historical Landmark of Nghe An',
    lat: 18.671935,
    lng: 105.669404,
    group: 'Bảo tàng - trưng bày lịch sử',
    manager: 'Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh (Sở VHTTDL Nghệ An)',
    summary:
      'Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh tọa lạc gần Thành cổ Vinh, là trung tâm lưu giữ, nghiên cứu và trưng bày hơn 35.000 tài liệu, hiện vật quý giá về lịch sử tự nhiên, văn hóa các dân tộc Nghệ An và cao trào cách mạng Xô Viết Nghệ Tĩnh 1930–1931.',
    enSummary:
      'Located near the Ancient Citadel of Vinh, the Nghe An - Nghe Tinh Soviet Museum preserves over 35,000 artifacts chronicling Nghe An’s natural history, ethnic cultures, and the heroic 1930–1931 Nghe Tinh Soviet revolutionary movement.',
    history:
      'Tiền thân là Bảo tàng Xô Viết Nghệ Tĩnh thành lập ngày 15/01/1960 và Bảo tàng Tổng hợp Nghệ An. Nơi đây lưu giữ hệ thống hiện vật gốc đồ sộ từ thời tiền sử Quỳnh Văn – Làng Vạc đến phong trào Xô Viết Nghệ Tĩnh 1930–1931 và hai cuộc kháng chiến giải phóng dân tộc.',
    architecture:
      'Quần thể kiến trúc bề thế gồm tòa nhà trưng bày chính nhiều tầng, tượng đài Xô Viết Nghệ Tĩnh trang nghiêm ngoài trời, khu nhà trưng bày chuyên đề và quảng trường xanh rộng rãi.',
    landscape:
      'Nằm ngay trung tâm thành phố Vinh, kế bên hào nước Thành cổ Vinh cổ kính, rợp bóng cây xanh và thuận tiện kết nối các điểm tham quan nội đô.',
    story:
      'Mỗi hiện vật tại bảo tàng – từ trống đồng Đông Sơn, sắc phong cổ đến lá cờ đỏ búa liềm và truyền đơn năm 1930 – đều kể lại trang sử hào hùng, bất khuất của con người xứ Nghệ.',
    destPhotos: [
      { slug: 'mat-tien-bao-tang-xo-viet-nghe-tinh', queries: ['Xo Viet Nghe Tinh museum Vinh', 'Bao tang Nghe An Vinh', 'Vietnam museum building facade'] },
      { slug: 'tuong-dai-xo-viet-nghe-tinh', queries: ['Vietnam revolutionary monument museum', 'Nghe Tinh Soviet monument', 'Vietnam war memorial monument'] },
      { slug: 'khong-gian-trung-bay-lich-su', queries: ['Vietnam history museum exhibition hall', 'Vietnamese museum interior gallery'] },
      { slug: 'phong-trung-bay-van-hoa-cac-dan-toc', queries: ['Vietnam museum ethnology display', 'Vietnamese cultural museum exhibit'] },
      { slug: 'khuon-vien-cay-xanh-bao-tang', queries: ['Vinh City museum park Vietnam', 'Vietnamese museum courtyard garden', 'Vietnam museum building park'] },
      { slug: 'trung-bay-ngoai-troi-hien-vat-lich-su', queries: ['Vietnam military museum outdoor display', 'Vietnam historical museum courtyard', 'Vietnam museum exhibition'] },
    ],
    figurePhotos: [
      { slug: 'cac-chien-si-cach-mang-xo-viet-nghe-tinh', queries: ['Vietnam revolutionary leaders portrait museum', 'Ho Chi Minh museum Vinh'] },
      { slug: 'tuong-dai-cong-nong-binh-1930-1931', queries: ['Vietnam revolutionary statue sculpture', 'Vietnamese historical monument statue'] },
    ],
    artifactPhotos: [
      { slug: 'trong-dong-co-va-hien-vat-khao-co-nghe-an', queries: ['Dong Son bronze drum Vietnam museum', 'ancient Vietnamese bronze drum'] },
      { slug: 'truyen-don-va-co-do-xo-viet-nghe-tinh-1930', queries: ['Vietnam historical archive document museum', 'Vietnamese revolutionary exhibit museum'] },
    ],
    videoQueries: [
      'database/video/auto-seed/BTNA-XVNT-001-Bao-tang-Nghe-An-Xo-Viet-Nghe-Tinh-video.webm',
      'database/video/auto-seed/API-VHTTDL-DL-149-Bao-tang-Nghe-An-Xo-Viet-Nghe-Tinh-video.webm',
    ],
    narration: [
      'Chào mừng quý khách đến với Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh tại số bảy đường Đào Tấn, thành phố Vinh, tỉnh Nghệ An.',
      'Bảo tàng là nơi lưu giữ hơn ba mươi lăm nghìn tài liệu và hiện vật quý giá, tái hiện toàn diện lịch sử tự nhiên, bản sắc văn hóa các dân tộc xứ Nghệ và cao trào Xô Viết Nghệ Tĩnh một chín ba mươi - một chín ba mốt.',
      'Với hệ thống phòng trưng bày sinh động từ khảo cổ học đến lịch sử cách mạng, đây là điểm đến không thể bỏ qua khi khám phá thành phố Vinh.',
    ],
    artifacts: [
      {
        code: 'HV-MOI-1199-01',
        nameVi: 'Trống đồng và bộ hiện vật văn hóa Đông Sơn – Làng Vạc',
        nameEn: 'Dong Son & Lang Vac Ancient Bronze Drum Collection',
        typeVi: 'Hiện vật khảo cổ',
        typeEn: 'Archaeological Artifact',
        periodVi: 'Cách ngày nay khoảng 2.000 - 2.500 năm',
        periodEn: '2,000 - 2,500 Years Ago',
        materialVi: 'Đồng hợp kim đúc thủ công tinh xảo',
        materialEn: 'Finely cast ancient bronze alloy',
        sizeVi: 'Đường kính mặt 52 cm, cao 44 cm',
        locationVi: 'Phòng trưng bày Tiền sử & Sơ sử, Bảo tàng Nghệ An - Xô Viết Nghệ Tĩnh',
        storyVi: 'Minh chứng rực rỡ cho trình độ luyện kim và đời sống văn hóa phát triển cao của cư dân cổ vùng sông Lam – Nghệ An.',
      },
      {
        code: 'HV-MOI-1199-02',
        nameVi: 'Lá cờ đỏ búa liềm và truyền đơn cao trào Xô Viết Nghệ Tĩnh 1930-1931',
        nameEn: '1930-1931 Nghe Tinh Soviet Red Flag & Archival Leaflets',
        typeVi: 'Hiện vật lịch sử cách mạng',
        typeEn: 'Revolutionary Historical Artifact',
        periodVi: '1930 - 1931',
        periodEn: '1930 - 1931',
        materialVi: 'Vải nhuộm đỏ và giấy in mộc bản',
        materialEn: 'Dyed red cloth and woodblock-printed paper',
        sizeVi: 'Cờ 120 cm × 80 cm',
        locationVi: 'Phòng trưng bày Cao trào Xô Viết Nghệ Tĩnh 1930-1931',
        storyVi: 'Kỷ vật thiêng liêng gắn với các cuộc biểu tình đấu tranh kiên cường của công nông Nghệ Tĩnh dưới sự lãnh đạo của Đảng năm 1930–1931.',
      },
    ],
  },
  {
    id: 47,
    extraIds: [],
    code: 'NA-DD-01-Z01-S02',
    folder: 'Khu vực Giếng Cốc',
    prefix: '47-khu-vuc-gieng-coc',
    name: 'Khu vực Giếng Cốc',
    enName: 'Coc Well Area (Gieng Coc - Lang Sen)',
    address: 'Xóm Làng Sen, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Lang Sen Hamlet, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6755,
    lng: 105.5548,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Khu vực Giếng Cốc nằm ngay đầu ngõ vào nhà cụ Phó bảng Nguyễn Sinh Sắc tại Làng Sen (xã Kim Liên) – giếng nước trong mát gắn với sinh hoạt hằng ngày của gia đình Bác Hồ và bà con xóm Sen xưa.',
    enSummary:
      'Coc Well near the entrance to Vice-Laureate Nguyen Sinh Sac’s house in Lang Sen provided cool spring water for President Ho Chi Minh’s family and neighboring villagers.',
    history:
      'Giếng Cốc do nhân dân Làng Sen đào từ lâu đời, có mạch nước ngầm quanh năm trong vắt. Thuở nhỏ, cậu bé Nguyễn Tất Thành cùng anh chị thường ra giếng gánh nước phụ giúp gia đình. Hai lần về thăm quê (1957 và 1961), Bác Hồ đều xúc động hỏi thăm Giếng Cốc.',
    architecture:
      'Giếng đào thành đất và bậc đá tự nhiên uốn cong xuống mặt nước, xung quanh có bờ kè đá vững chắc, hàng rào tre và cây cổ thụ che bóng mát quanh năm.',
    landscape:
      'Không gian xanh rợp bóng cây cốc, bụi tre và thảm cỏ mềm, mang đậm vẻ đẹp mộc mạc, thanh bình của làng quê Bắc Trung Bộ.',
    story:
      'Năm 1961 khi về thăm quê lần thứ hai, nhìn thấy đường vào nhà lát sạch sẽ, Bác vẫn ân cần nhắc lại kỷ niệm gánh nước tại Giếng Cốc thuở thiếu thời.',
    destPhotos: [
      { slug: 'toan-canh-gieng-coc-lang-sen', queries: ['Gieng Coc Kim Lien', 'Vietnamese ancient village well trees'] },
      { slug: 'bac-da-xuong-mat-nuoc-gieng-coc', queries: ['traditional stone well Vietnam village', 'ancient well pond trees Vietnam'] },
      { slug: 'bia-gioi-thieu-di-tich-gieng-coc', queries: ['Kim Lien Lang Sen heritage sign', 'Lang Sen Kim Lien park'] },
      { slug: 'tan-cay-xanh-bong-mat-quanh-gieng', queries: ['green pond ancient tree Vietnam', 'Vietnamese village pond bamboo'] },
      { slug: 'loi-di-tu-gieng-coc-vao-nha-bac', queries: ['Lang Sen Kim Lien path', 'Vietnamese rural village lane trees'] },
      { slug: 'canh-quan-thanh-binh-xom-lang-sen', queries: ['Kim Lien Nghe An countryside', 'Sen Village Nghe An'] },
    ],
    figurePhotos: [
      { slug: 'chu-tich-ho-chi-minh-ve-tham-que-1961', queries: ['Ho Chi Minh visiting Kim Lien', 'Ho Chi Minh smiling portrait'] },
      { slug: 'cu-pho-bang-nguyen-sinh-sac', queries: ['Nguyen Sinh Sac memorial', 'Ho Chi Minh father memorial'] },
    ],
    artifactPhotos: [
      { slug: 'doi-ganh-nuoc-tre-va-thung-go-xua', queries: ['traditional Vietnamese bamboo shoulder pole', 'Vietnamese rural water bucket craft'] },
      { slug: 'gao-dua-va-chum-sanh-dung-nuoc-lang-sen', queries: ['traditional ceramic water jar Vietnam', 'earthenware jar village Vietnam'] },
    ],
    videoQueries: ['database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Chào mừng quý khách đến với Khu vực Giếng Cốc, điểm di tích thân thương thuộc Quê Nội Làng Sen, xã Kim Liên, tỉnh Nghệ An.',
      'Giếng Cốc có mạch nước ngầm trong mát quanh năm, từng là nguồn nước sinh hoạt hằng ngày của gia đình cụ Phó bảng Nguyễn Sinh Sắc và bà con láng giềng.',
      'Thuở nhỏ, cậu bé Nguyễn Tất Thành thường ra đây gánh nước giúp cha và chị; hai lần về thăm quê, Bác Hồ đều xúc động hỏi thăm và nhắc lại kỷ niệm bên Giếng Cốc.',
    ],
    artifacts: [
      {
        code: 'HV-MOI-47-01',
        nameVi: 'Đôi quang gánh tre và thùng gánh nước cổ truyền Làng Sen',
        nameEn: 'Traditional Bamboo Shoulder Pole & Water Buckets of Lang Sen',
        typeVi: 'Hiện vật sinh hoạt nông thôn',
        typeEn: 'Traditional Rural Utensil',
        periodVi: 'Cuối thế kỷ XIX - Đầu thế kỷ XX',
        periodEn: 'Late 19th - Early 20th Century',
        materialVi: 'Tre già uốn lửa và gỗ sơn ta chống thấm',
        materialEn: 'Fire-bent bamboo and lacquered wood',
        sizeVi: 'Đòn gánh dài 135 cm',
        locationVi: 'Khu vực Giếng Cốc - Làng Sen, xã Kim Liên',
        storyVi: 'Gợi nhớ hình ảnh giản dị của anh chị em Nguyễn Tất Thành gánh nước từ Giếng Cốc về nhà mỗi buổi sớm chiều.',
      },
      {
        code: 'HV-MOI-47-02',
        nameVi: 'Bia đá giới thiệu di tích lịch sử Giếng Cốc',
        nameEn: 'Historical Information Stele of Coc Well',
        typeVi: 'Bia ký di tích',
        typeEn: 'Heritage Information Stele',
        periodVi: 'Thế kỷ XX - XXI',
        periodEn: '20th - 21st Century',
        materialVi: 'Đá tự nhiên khắc chữ song ngữ',
        materialEn: 'Engraved natural stone',
        sizeVi: '120 cm × 80 cm',
        locationVi: 'Lối vào Khu vực Giếng Cốc, Làng Sen',
        storyVi: 'Cung cấp tư liệu lịch sử chính xác giúp du khách hiểu rõ giá trị văn hóa của Giếng Cốc trong quần thể Kim Liên.',
      },
    ],
  },
  {
    id: 46,
    extraIds: [],
    code: 'NA-DD-01-Z01-S01',
    folder: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc',
    prefix: '46-nha-cu-pho-bang-nguyen-sinh-sac',
    name: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc',
    enName: 'House of Vice-Laureate Nguyen Sinh Sac',
    address: 'Xóm Làng Sen, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Lang Sen Hamlet, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6816,
    lng: 105.5663,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Nhà cụ Phó Bảng Nguyễn Sinh Sắc tại Làng Sen (xã Kim Liên) là ngôi nhà tranh 5 gian đơn sơ do nhân dân Làng Sen góp công dựng tặng năm 1901 mừng cụ đỗ Phó bảng – nơi Chủ tịch Hồ Chí Minh sống từ năm 1901 đến 1906.',
    enSummary:
      'Built by Lang Sen villagers in 1901 to celebrate Nguyen Sinh Sac’s doctoral degree, this humble five-bay thatched house was President Ho Chi Minh’s childhood home from 1901 to 1906.',
    history:
      'Năm 1901, sau khi cụ Nguyễn Sinh Sắc đỗ Phó bảng khoa Tân Sửu, bà con Làng Sen đã trích công quỹ mua lại ngôi nhà gỗ 5 gian lợp tranh dựng trên mảnh đất quê hương để mừng vị tân khoa. Chính tại ngôi nhà này, từ 1901 đến 1906, Nguyễn Tất Thành đã lớn lên, chứng kiến các buổi đàm đạo yêu nước của cha cùng các sĩ phu như Phan Bội Châu, Vương Thúc Quý.',
    architecture:
      'Nhà gỗ 5 gian lợp tranh giản dị: hai gian ngoài đặt bàn thờ bà Hoàng Thị Loan và bộ phản tiếp khách; gian thứ ba là nơi nghỉ của bà Nguyễn Thị Thanh; hai gian trong là nơi nghỉ và học tập của cụ Phó bảng cùng hai con trai. Phía sau có nhà bếp nhỏ và vườn cây trái.',
    landscape:
      'Bao quanh bởi hàng rào dâm bụt, hàng cau thẳng tắp, cây bưởi, cây ổi và khu vườn xanh mướt đậm hồn quê xứ Nghệ.',
    story:
      'Hai lần về thăm lại ngôi nhà cũ năm 1957 và 1961, Bác Hồ xúc động đứng lặng rất lâu bên bộ phản gỗ, rương đựng lương thực và nhắc từng kỷ niệm với cha, mẹ và anh chị.',
    destPhotos: [
      { slug: 'toan-canh-nha-cu-pho-bang-nguyen-sinh-sac', queries: ['Nguyen Sinh Sac house Kim Lien', 'Lang Sen Ho Chi Minh house'] },
      { slug: 'mat-tien-nha-tranh-5-gian-lang-sen', queries: ['Kim Lien Ho Chi Minh birthplace house', 'Ho Chi Minh house Nghe An'] },
      { slug: 'hang-rao-dam-but-va-cong-tre-lang-sen', queries: ['Lang Sen Kim Lien gate garden', 'Kim Lien village Vietnam'] },
      { slug: 'ben-trong-gian-tho-va-bo-phan-go', queries: ['Ho Chi Minh house interior Kim Lien', 'traditional wooden house interior Vietnam'] },
      { slug: 'vuon-cay-trai-va-hang-cau-lang-sen', queries: ['Kim Lien garden palm trees', 'Vietnamese traditional village garden'] },
      { slug: 'nha-bep-truyen-thong-phia-sau-nha', queries: ['traditional Vietnamese thatched kitchen', 'rural Vietnam thatched house'] },
    ],
    figurePhotos: [
      { slug: 'cu-pho-bang-nguyen-sinh-sac', queries: ['Nguyen Sinh Sac statue Vietnam', 'Nguyen Sinh Sac portrait'] },
      { slug: 'chu-tich-ho-chi-minh-tai-lang-sen', queries: ['Ho Chi Minh Kim Lien', 'Ho Chi Minh portrait Vietnam'] },
    ],
    artifactPhotos: [
      { slug: 'bo-phan-go-va-ban-tiep-khach-si-phu', queries: ['traditional Vietnamese wooden bed platform', 'antique wooden table Vietnam'] },
      { slug: 'ruong-go-va-bo-nghi-le-gia-dinh-cu-pho-bang', queries: ['antique wooden chest Vietnam museum', 'Vietnamese traditional altar wood'] },
    ],
    videoQueries: ['database/video/auto-seed/NA-DD-01-Z01-S01-Nha-cu-Pho-Bang-Nguyen-Sinh-Sac-video.webm'],
    narration: [
      'Chào mừng quý khách đến thăm Nhà cụ Phó Bảng Nguyễn Sinh Sắc tại Làng Sen, xã Kim Liên, tỉnh Nghệ An.',
      'Ngôi nhà tranh năm gian mộc mạc này được nhân dân Làng Sen góp công dựng tặng năm một chín không một để mừng cụ Nguyễn Sinh Sắc đỗ Phó bảng.',
      'Từ năm một chín không một đến một chín không sáu, cậu bé Nguyễn Tất Thành đã sống tại đây, lắng nghe những cuộc đàm đạo yêu nước của cha cùng các bậc sĩ phu, hun đúc ý chí ra đi tìm đường cứu nước.',
    ],
    artifacts: [
      {
        code: 'HV-MOI-46-01',
        nameVi: 'Bộ phản gỗ tiếp khách của cụ Phó bảng Nguyễn Sinh Sắc',
        nameEn: 'Wooden Reception Platform of Vice-Laureate Nguyen Sinh Sac',
        typeVi: 'Hiện vật gốc di tích',
        typeEn: 'Original Heritage Artifact',
        periodVi: 'Cuối thế kỷ XIX - Đầu thế kỷ XX',
        periodEn: 'Late 19th - Early 20th Century',
        materialVi: 'Gỗ mộc nguyên tấm',
        materialEn: 'Solid natural wood planks',
        sizeVi: '190 cm × 150 cm × 50 cm',
        locationVi: 'Gian thứ hai, Nhà cụ Phó bảng Nguyễn Sinh Sắc, Làng Sen',
        storyVi: 'Nơi cụ Nguyễn Sinh Sắc thường tiếp đón các nhà yêu nước như cụ Phan Bội Châu, cụ Vương Thúc Quý đàm đạo việc nước trước sự lắng nghe chăm chú của cậu bé Nguyễn Tất Thành.',
      },
      {
        code: 'HV-MOI-46-02',
        nameVi: 'Rương gỗ đựng lương thực và tủ đứng hai ngăn của gia đình Bác Hồ',
        nameEn: 'Wooden Grain Chest & Two-Tier Cabinet of Ho Chi Minh’s Family',
        typeVi: 'Hiện vật gốc gia đình',
        typeEn: 'Original Family Artifact',
        periodVi: 'Đầu thế kỷ XX',
        periodEn: 'Early 20th Century',
        materialVi: 'Gỗ xoan mộc ghép mộng',
        materialEn: 'Mortised chinaberry wood',
        sizeVi: '125 cm × 62 cm × 74 cm',
        locationVi: 'Gian trong, Nhà cụ Phó bảng Nguyễn Sinh Sắc, Làng Sen',
        storyVi: 'Kỷ vật gốc mộc mạc phản ánh nếp sống thanh bạch, liêm khiết của gia đình cụ Phó bảng Nguyễn Sinh Sắc.',
      },
    ],
  },
  {
    id: 42,
    extraIds: [],
    code: 'NA-DD-01-Z01',
    folder: 'Khu vực Quê Nội - Làng Sen',
    prefix: '42-khu-vuc-que-noi-lang-sen',
    name: 'Khu vực Quê Nội - Làng Sen',
    enName: 'Paternal Homeland Complex - Lang Sen (Sen Village)',
    address: 'Xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt',
    enRank: 'Special National Historical Relic',
    lat: 18.675662,
    lng: 105.555203,
    group: 'Di tích lưu niệm Chủ tịch Hồ Chí Minh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Khu vực Quê Nội - Làng Sen (xã Kim Liên) là trung tâm thiêng liêng của Khu di tích Quốc gia đặc biệt Kim Liên, bao gồm Nhà cụ Phó bảng Nguyễn Sinh Sắc, Giếng Cốc, Ao Sen, Nhà thờ họ Nguyễn Sinh, Cây đa sân vận động và các hộ láng giềng cổ truyền.',
    enSummary:
      'The Lang Sen Paternal Homeland Complex is the sacred heart of the Kim Lien Special National Relic, uniting Nguyen Sinh Sac’s house, Coc Well, Lotus Pond, the Nguyen Sinh Clan Temple, and surrounding village heritage.',
    history:
      'Làng Sen (tên chữ là Kim Liên) là quê cha của Chủ tịch Hồ Chí Minh. Năm 2012, Khu di tích lịch sử Kim Liên được Thủ tướng Chính phủ xếp hạng Di tích quốc gia đặc biệt, đón hàng triệu lượt du khách trong và ngoài nước về nguồn mỗi năm.',
    architecture:
      'Quần thể bảo tồn đồng bộ không gian làng Việt truyền thống với những mái nhà tranh, rặng tre xanh, ao sen tỏa hương, nhà thờ họ và đường làng lát gạch sạch đẹp.',
    landscape:
      'Đặc biệt rực rỡ vào tháng 5 – tháng 7 khi những đầm sen hồng nở rộ ngát hương khắp lối vào Làng Sen.',
    story:
      'Về Làng Sen là hành trình trở về cội nguồn đầy xúc động, nơi mỗi mái nhà, gốc cây, giếng nước đều lưu giữ bóng dáng giản dị và tình yêu quê hương sâu nặng của Chủ tịch Hồ Chí Minh.',
    destPhotos: [
      { slug: 'cong-chao-khu-di-tich-lang-sen-kim-lien', queries: ['Kim Lien Lang Sen entrance Nghe An', 'Lang Sen Kim Lien Vietnam'] },
      { slug: 'duong-lang-sen-rop-bong-tre-va-hoa-sen', queries: ['Sen Village Kim Lien lotus', 'Kim Lien Ho Chi Minh homeland'] },
      { slug: 'nha-tho-ho-nguyen-sinh-lang-sen', queries: ['Nguyen Sinh clan temple Kim Lien', 'Vietnamese ancestral temple Kim Lien'] },
      { slug: 'khuon-vien-que-noi-lang-sen', queries: ['Kim Lien historical site park', 'Nghe An Kim Lien tourism'] },
      { slug: 'ho-sen-va-nha-tranh-que-bac', queries: ['lotus pond Vietnamese village', 'Ho Chi Minh homeland Nghe An'] },
      { slug: 'doan-khach-ve-nguon-tai-lang-sen', queries: ['Kim Lien memorial visitors Vietnam', 'Vietnamese heritage site courtyard'] },
    ],
    figurePhotos: [
      { slug: 'chu-tich-ho-chi-minh-que-huong-lang-sen', queries: ['Ho Chi Minh portrait official', 'Ho Chi Minh Nghe An statue'] },
      { slug: 'cu-nguyen-sinh-sac-va-dong-ho-nguyen-sinh', queries: ['Nguyen Sinh Sac Vietnam', 'Ho Chi Minh family memorial'] },
    ],
    artifactPhotos: [
      { slug: 'mo-hinh-tong-the-lang-sen-xua', queries: ['Vietnamese village model museum', 'historical exhibition model Vietnam'] },
      { slug: 'bo-do-tho-co-nha-tho-ho-nguyen-sinh', queries: ['Vietnamese ancestral altar temple', 'antique bronze incense burner Vietnam'] },
    ],
    videoQueries: ['database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Chào mừng quý khách đến với Khu vực Quê Nội Làng Sen, trái tim của Khu di tích Quốc gia đặc biệt Kim Liên, tỉnh Nghệ An.',
      'Làng Sen là nơi lưu giữ những năm tháng thiếu thời đầy ý nghĩa của Chủ tịch Hồ Chí Minh cùng quần thể Nhà cụ Phó bảng Nguyễn Sinh Sắc, Giếng Cốc, Ao Sen và Nhà thờ họ Nguyễn Sinh.',
      'Mỗi mùa sen nở tháng năm, Làng Sen lại đón hàng vạn bước chân du khách trong và ngoài nước về dâng hương và tri ân vị lãnh tụ kính yêu của dân tộc.',
    ],
    artifacts: [
      {
        code: 'HV-MOI-42-01',
        nameVi: 'Hoành phi, câu đối cổ Nhà thờ họ Nguyễn Sinh tại Làng Sen',
        nameEn: 'Antique Gilded Boards & Couplets of Nguyen Sinh Clan Temple',
        typeVi: 'Di sản Hán Nôm - Đồ thờ cổ',
        typeEn: 'Han-Nom Heritage Artifact',
        periodVi: 'Cuối thế kỷ XIX',
        periodEn: 'Late 19th Century',
        materialVi: 'Gỗ mít sơn son thếp vàng',
        materialEn: 'Gilded lacquered jackfruit wood',
        sizeVi: '180 cm × 60 cm',
        locationVi: 'Nhà thờ họ Nguyễn Sinh, Quê Nội Làng Sen',
        storyVi: 'Ghi dấu truyền thống hiếu học, trọng nghĩa của dòng họ Nguyễn Sinh – cái nôi văn hóa của gia đình Chủ tịch Hồ Chí Minh.',
      },
      {
        code: 'HV-MOI-42-02',
        nameVi: 'Cổng tre và biển chỉ dẫn di tích cổ Làng Sen',
        nameEn: 'Traditional Bamboo Gate & Heritage Markers of Lang Sen',
        typeVi: 'Hiện vật kiến trúc làng quê',
        typeEn: 'Traditional Village Architecture',
        periodVi: 'Thế kỷ XX',
        periodEn: '20th Century',
        materialVi: 'Tre già và gỗ tự nhiên',
        materialEn: 'Mature bamboo and natural timber',
        sizeVi: 'Cao 260 cm, rộng 220 cm',
        locationVi: 'Lối vào Khu vực Quê Nội - Làng Sen',
        storyVi: 'Tạo nên nét thân thuộc, bình dị đặc trưng của làng quê xứ Nghệ mỗi khi du khách bước vào Làng Sen.',
      },
    ],
  },
  {
    id: 45,
    extraIds: [],
    code: 'NA-DD-01-Z04',
    folder: 'Nhà tưởng niệm Chủ tịch Hồ Chí Minh',
    prefix: '45-nha-tuong-niem-chu-tich-ho-chi-minh',
    name: 'Nhà tưởng niệm Chủ tịch Hồ Chí Minh',
    enName: 'President Ho Chi Minh Memorial House (Kim Lien)',
    address: 'Xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6742,
    lng: 105.5546,
    group: 'Khu tưởng niệm - tâm linh',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Nhà tưởng niệm Chủ tịch Hồ Chí Minh nằm trong Khu di tích Quốc gia đặc biệt Kim Liên là công trình văn hóa – tâm linh trang nghiêm, nơi các đoàn lãnh đạo, nhân dân cả nước và bạn bè quốc tế dâng hoa, dâng hương tưởng niệm Bác Hồ.',
    enSummary:
      'The President Ho Chi Minh Memorial House at the Kim Lien Complex is a solemn sanctuary where national delegations, citizens, and international guests offer flowers and incense in tribute to President Ho Chi Minh.',
    history:
      'Được khởi công xây dựng năm 1970 ngay sau khi Chủ tịch Hồ Chí Minh đi xa và được tu bổ khang trang nhiều đợt, Nhà tưởng niệm là điểm dừng chân thiêng liêng nhất trong hành trình về nguồn tại Kim Liên.',
    architecture:
      'Kiến trúc truyền thống Việt Nam kết hợp nét uy nghi hiện đại: mái ngói đỏ cong vút, cột gỗ quý, sảnh hành lễ rộng và gian chính đặt tượng đồng Chủ tịch Hồ Chí Minh uy nghiêm.',
    landscape:
      'Quảng trường dâng hoa rộng rãi, bao quanh bởi hàng cây lưu niệm do các đồng chí lãnh đạo và bạn bè quốc tế trồng cùng hồ sen xanh mát.',
    story:
      'Không khí trầm mặc, thiêng liêng trong tiếng nhạc chiêu hồn và hương trầm lan tỏa khiến bất kỳ ai đặt chân tới đây đều dâng trào niềm xúc động, tự hào.',
    destPhotos: [
      { slug: 'mat-tien-nha-tuong-niem-chu-tich-ho-chi-minh', queries: ['Ho Chi Minh Memorial House Kim Lien', 'Nha tuong niem Ho Chi Minh Kim Lien'] },
      { slug: 'san-hanh-le-dang-hoa-tuong-niem', queries: ['Kim Lien memorial courtyard Vietnam', 'Ho Chi Minh memorial temple Vietnam'] },
      { slug: 'gian-tho-tuong-dong-chu-tich-ho-chi-minh', queries: ['Ho Chi Minh bronze statue memorial', 'Ho Chi Minh statue temple Vietnam'] },
      { slug: 'khuon-vien-cay-luu-niem-quanh-nha-tuong-niem', queries: ['Kim Lien memorial park trees', 'Vietnamese memorial garden'] },
      { slug: 'mai-ngoi-kien-truc-nha-tuong-niem', queries: ['Vietnamese traditional memorial roof', 'Vietnam temple red roof architecture'] },
      { slug: 'loi-vao-nha-tuong-niem-kim-lien', queries: ['Kim Lien Ho Chi Minh site path', 'Ho Chi Minh memorial entrance'] },
    ],
    figurePhotos: [
      { slug: 'chan-dung-chu-tich-ho-chi-minh', queries: ['Ho Chi Minh portrait Vietnam', 'Ho Chi Minh 1946 portrait'] },
      { slug: 'tuong-dong-chu-tich-ho-chi-minh', queries: ['Ho Chi Minh statue Vinh Nghe An', 'Ho Chi Minh bronze bust'] },
    ],
    artifactPhotos: [
      { slug: 'so-vang-luu-but-cac-doan-khach-quoc-te', queries: ['guestbook museum Vietnam', 'historical book display museum'] },
      { slug: 'lu-huong-dong-va-do-tho-tuong-niem', queries: ['Vietnamese bronze incense burner temple', 'temple brass censer Vietnam'] },
    ],
    videoQueries: ['database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Chào mừng quý khách đến với Nhà tưởng niệm Chủ tịch Hồ Chí Minh tại Khu di tích Quốc gia đặc biệt Kim Liên, tỉnh Nghệ An.',
      'Công trình được xây dựng trang nghiêm từ năm một chín bảy mươi với kiến trúc truyền thống Việt Nam, đặt tượng đồng Chủ tịch Hồ Chí Minh tại gian chính điện.',
      'Đây là nơi hội tụ tấm lòng thành kính của đồng bào cả nước và bạn bè quốc tế mỗi khi về thăm quê hương Bác Hồ.',
    ],
    artifacts: [
      {
        code: 'HV-MOI-45-01',
        nameVi: 'Tượng đồng Chủ tịch Hồ Chí Minh tại Gian chính Nhà tưởng niệm',
        nameEn: 'Bronze Statue of President Ho Chi Minh in the Main Sanctuary',
        typeVi: 'Tác phẩm điêu khắc tưởng niệm',
        typeEn: 'Commemorative Bronze Sculpture',
        periodVi: 'Thế kỷ XX',
        periodEn: '20th Century',
        materialVi: 'Đồng đỏ đúc nguyên khối',
        materialEn: 'Solid cast bronze',
        sizeVi: 'Cao 185 cm',
        locationVi: 'Gian chính điện Nhà tưởng niệm Chủ tịch Hồ Chí Minh, Kim Liên',
        storyVi: 'Tác phẩm khắc họa thần thái hiền từ, ung dung và gần gũi của Chủ tịch Hồ Chí Minh – nơi các đoàn khách trang trọng dâng hoa tưởng niệm.',
      },
      {
        code: 'HV-MOI-45-02',
        nameVi: 'Bộ sổ vàng lưu bút của lãnh đạo Đảng, Nhà nước và nguyên thủ quốc tế',
        nameEn: 'Golden Guestbooks of National Leaders & International Dignitaries',
        typeVi: 'Tư liệu lưu niệm',
        typeEn: 'Commemorative Archive',
        periodVi: '1970 - nay',
        periodEn: '1970 - Present',
        materialVi: 'Giấy mỹ thuật đóng bìa da nhũ vàng',
        materialEn: 'Fine archival paper in gold-embossed leather binding',
        sizeVi: '38 cm × 28 cm',
        locationVi: 'Sảnh tưởng niệm Chủ tịch Hồ Chí Minh, Kim Liên',
        storyVi: 'Lưu giữ hàng nghìn dòng cảm tưởng xúc động của đồng bào cả nước và bạn bè năm châu dành cho Chủ tịch Hồ Chí Minh.',
      },
    ],
  },
  {
    id: 48,
    extraIds: [],
    code: 'NA-DD-01-Z01-S03',
    folder: 'Khu vực Ao Sen',
    prefix: '48-khu-vuc-ao-sen',
    name: 'Khu vực Ao Sen',
    enName: 'Lotus Pond Area (Ao Sen - Lang Sen)',
    address: 'Xóm Làng Sen, xã Kim Liên, tỉnh Nghệ An',
    enAddress: 'Lang Sen Hamlet, Kim Lien Commune, Nghe An Province',
    rank: 'Di tích quốc gia đặc biệt (Khu di tích Kim Liên)',
    enRank: 'Special National Relic (Kim Lien Historical Complex)',
    lat: 18.6813,
    lng: 105.5665,
    group: 'Di tích cảnh quan - lịch sử',
    manager: 'Ban Quản lý Khu di tích Kim Liên',
    summary:
      'Khu vực Ao Sen nằm trong không gian Quê Nội Làng Sen (xã Kim Liên), là biểu tượng cảnh quan thanh cao gắn với tên gọi Làng Sen – Kim Liên và mùa hoa sen hồng nở rộ rực rỡ mỗi dịp tháng 5 kỷ niệm sinh nhật Bác Hồ.',
    enSummary:
      'The Lotus Pond in Lang Sen embodies the poetic namesake of Kim Lien (Golden Lotus) Village, blooming vibrantly with pink lotuses every May for President Ho Chi Minh’s birthday.',
    history:
      'Từ xa xưa, vùng đất Kim Liên nổi tiếng với nhiều ao đầm trồng sen. Hình ảnh hoa sen “gần bùn mà chẳng hôi tanh mùi bùn” đã trở thành biểu tượng gần gũi gắn liền với nhân cách thanh cao của Chủ tịch Hồ Chí Minh và tên gọi thân thương Làng Sen.',
    architecture:
      'Hồ sen rộng được kè bờ đá tự nhiên gọn gàng, có lối đi dạo lát gạch ven hồ, chòi nghỉ chân mái ngói và cầu gỗ nhỏ phục vụ du khách ngắm sen, chụp ảnh lưu niệm.',
    landscape:
      'Mặt hồ phủ kín lá xanh mướt điểm xuyết hàng nghìn đóa sen hồng, sen trắng tỏa hương thơm dịu mát suốt mùa hè, phía xa là bóng tre và mái nhà tranh Làng Sen.',
    story:
      'Mỗi dịp tháng 5 – tháng 7, du khách về thăm quê Bác đều dừng chân bên Ao Sen để thưởng thức hương sen ngát gió Nam Đàn và lưu lại những khung hình đặc trưng nhất của xứ Nghệ.',
    destPhotos: [
      { slug: 'toan-canh-ao-sen-lang-sen-kim-lien', queries: ['lotus pond Vietnam pink flowers', 'Nelumbo nucifera pond Vietnam'] },
      { slug: 'hoa-sen-hong-no-ro-thang-5-lang-sen', queries: ['pink lotus flower Vietnam bloom', 'lotus blossom Vietnam'] },
      { slug: 'loi-dao-ven-ho-sen-kim-lien', queries: ['lotus lake garden pathway Vietnam', 'Vietnamese village lotus lake'] },
      { slug: 'la-sen-xanh-va-nu-sen-som-mai', queries: ['lotus leaves dew morning Vietnam', 'lotus flower close up pond'] },
      { slug: 'khong-gian-sen-va-lang-que-nam-dan', queries: ['Vietnam countryside lotus pond', 'Nghe An lotus field'] },
      { slug: 'goc-check-in-ao-sen-que-bac', queries: ['blooming lotus pond garden Asia', 'sacred lotus pond temple'] },
    ],
    figurePhotos: [
      { slug: 'chu-tich-ho-chi-minh-bieu-tuong-hoa-sen', queries: ['Ho Chi Minh lotus Vietnam', 'Ho Chi Minh portrait'] },
      { slug: 'que-huong-lang-sen-kim-lien', queries: ['Kim Lien Nghe An statue', 'Ho Chi Minh homeland memorial'] },
    ],
    artifactPhotos: [
      { slug: 'tra-sen-va-bo-am-chen-thuong-tra-kim-lien', queries: ['Vietnamese lotus tea set ceramic', 'traditional tea pot lotus Vietnam'] },
      { slug: 'thuyen-go-nho-hai-sen-lang-sen', queries: ['traditional small wooden boat lotus pond', 'wooden rowboat pond Vietnam'] },
    ],
    videoQueries: ['database/video/auto-seed/NA-DD-01-Z01-Khu-vuc-Que-Noi-Lang-Sen-video.webm'],
    narration: [
      'Chào mừng quý khách đến với Khu vực Ao Sen thuộc Quê Nội Làng Sen, xã Kim Liên, tỉnh Nghệ An.',
      'Ao Sen là biểu tượng cảnh quan gắn liền với tên gọi Kim Liên – Làng Sen, tỏa hương thơm ngát mỗi dịp tháng năm kỷ niệm ngày sinh Chủ tịch Hồ Chí Minh.',
      'Đứng bên bờ Ao Sen lộng gió, ngắm những đóa sen hồng vươn mình trong nắng sớm, du khách sẽ cảm nhận trọn vẹn vẻ đẹp thanh bình, thuần khiết của quê hương xứ Nghệ.',
    ],
    artifacts: [
      {
        code: 'HV-MOI-48-01',
        nameVi: 'Bộ ấm chén gốm pha trà ướp hoa sen truyền thống Kim Liên',
        nameEn: 'Traditional Ceramic Tea Set for Kim Lien Lotus-Scented Tea',
        typeVi: 'Hiện vật văn hóa trà sen',
        typeEn: 'Traditional Tea Culture Artifact',
        periodVi: 'Thế kỷ XX',
        periodEn: '20th Century',
        materialVi: 'Gốm men lam vẽ họa tiết hoa sen',
        materialEn: 'Blue-and-white lotus-motif ceramic',
        sizeVi: 'Ấm cao 14 cm, bộ 6 chén',
        locationVi: 'Nhà nghỉ chân bên Khu vực Ao Sen, Làng Sen',
        storyVi: 'Tái hiện nét văn hóa thưởng trà sen tao nhã của người dân Kim Liên vào mỗi mùa sen nở.',
      },
      {
        code: 'HV-MOI-48-02',
        nameVi: 'Thuyền gỗ mộc hái sen truyền thống vùng Làng Sen',
        nameEn: 'Traditional Wooden Lotus-Harvesting Boat of Lang Sen',
        typeVi: 'Hiện vật nông ngư cụ truyền thống',
        typeEn: 'Traditional Wooden Boat',
        periodVi: 'Thế kỷ XX',
        periodEn: '20th Century',
        materialVi: 'Gỗ ván đóng thủ công trét dầu rái',
        materialEn: 'Hand-built planked wood sealed with natural resin',
        sizeVi: 'Dài 310 cm, rộng 85 cm',
        locationVi: 'Ven bờ Khu vực Ao Sen, xã Kim Liên',
        storyVi: 'Dùng để chăm sóc đầm sen và thu hái hoa sen, hạt sen vào sáng sớm tinh mơ tại Làng Sen.',
      },
    ],
  },
];

// 6 standard amenities for destinations that don't yet have all 6
const AMENITY_SPECS = [
  { suffix: 'WC', nameVi: 'Nhà vệ sinh công cộng đạt chuẩn du lịch', nameEn: 'Standard Public Restroom', typeVi: 'Nhà vệ sinh công cộng', typeEn: 'Public Restroom', icon: 'restroom', hours: '06:30 - 18:00 hằng ngày', free: 'Miễn phí', price: '0 VNĐ (Miễn phí)', dLat: 0.00025, dLng: 0.0002 },
  { suffix: 'ATM', nameVi: 'Cây ATM rút tiền tự động 24/7', nameEn: '24/7 ATM Machine', typeVi: 'Cây ATM & Ngân hàng', typeEn: 'ATM & Banking', icon: 'atm', hours: 'Hoạt động 24/7', free: 'Theo biểu phí ngân hàng', price: 'Miễn phí nội mạng', dLat: -0.00028, dLng: 0.0003 },
  { suffix: 'OTO', nameVi: 'Bãi đậu xe ô tô du lịch và xe gia đình', nameEn: 'Tour Bus & Car Parking Lot', typeVi: 'Bãi đậu xe ô tô', typeEn: 'Car Parking', icon: 'parking', hours: '06:00 - 20:00 hằng ngày', free: 'Thu phí theo quy định', price: '15.000 - 30.000 VNĐ/lượt', dLat: 0.00038, dLng: -0.00032 },
  { suffix: 'XM', nameVi: 'Bãi giữ xe máy có mái che', nameEn: 'Covered Motorbike Parking', typeVi: 'Bãi giữ xe máy', typeEn: 'Motorbike Parking', icon: 'motorbike', hours: '06:00 - 20:00 hằng ngày', free: 'Thu phí theo quy định', price: '5.000 VNĐ/lượt', dLat: -0.00022, dLng: -0.00026 },
  { suffix: 'WIFI', nameVi: 'Trạm phát Wi-Fi du lịch miễn phí tốc độ cao', nameEn: 'Free High-Speed Tourist Wi-Fi', typeVi: 'Wi-Fi miễn phí', typeEn: 'Free Wi-Fi', icon: 'wifi', hours: 'Hoạt động 24/7', free: 'Miễn phí', price: '0 VNĐ (Miễn phí)', dLat: 0.00014, dLng: 0.00015 },
  { suffix: 'INFO', nameVi: 'Quầy thông tin & hướng dẫn du khách', nameEn: 'Tourist Information Desk', typeVi: 'Thông tin du lịch', typeEn: 'Tourist Information', icon: 'info', hours: '07:00 - 17:30 hằng ngày', free: 'Miễn phí tư vấn', price: 'Tư vấn miễn phí', dLat: -0.00012, dLng: 0.00012 },
];

async function copyLocalAmenityPhotosToMoi(placeDir, prefix) {
  const tienIchDir = path.join(placeDir, 'tien ich');
  await fsp.mkdir(tienIchDir, { recursive: true });
  const mapping = [
    { srcDir: path.join(DB_DIR, 'images', 'amenities', 'wc'), outName: `${prefix}__tien-ich__nha-ve-sinh-cong-cong.jpg` },
    { srcDir: path.join(DB_DIR, 'images', 'amenities', 'atm'), outName: `${prefix}__tien-ich__cay-atm-rut-tien.jpg` },
    { srcDir: path.join(DB_DIR, 'images', 'amenities', 'oto'), outName: `${prefix}__tien-ich__bai-dau-xe-o-to.jpg` },
    { srcDir: path.join(DB_DIR, 'images', 'amenities', 'wifi'), outName: `${prefix}__tien-ich__wifi-du-lich-mien-phi.jpg` },
    { srcDir: path.join(DB_DIR, 'images', 'amenities', 'xm'), outName: `${prefix}__tien-ich__bai-giu-xe-may.jpg` },
    { srcDir: path.join(DB_DIR, 'images', 'amenities', 'info'), outName: `${prefix}__tien-ich__quay-thong-tin-du-khach.jpg` },
  ];
  let count = 0;
  for (const m of mapping) {
    const outPath = path.join(tienIchDir, m.outName);
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 6000) {
      count += 1;
      continue;
    }
    const candidates = listLocalFiles(m.srcDir, ['.jpg', '.jpeg', '.png', '.webp']);
    if (candidates.length > 0) {
      await fsp.copyFile(candidates[0], outPath);
      count += 1;
    }
  }
  return count;
}

async function copyPlaceVideoToMoi(place, placeDir) {
  const videoDir = path.join(placeDir, 'video');
  await fsp.mkdir(videoDir, { recursive: true });
  for (const candidateRel of place.videoQueries || []) {
    const full = path.join(ROOT, candidateRel);
    let srcFile = null;
    if (fs.existsSync(full)) {
      if (fs.statSync(full).isDirectory()) {
        const clips = listLocalFiles(full, ['.mp4', '.webm']);
        if (clips.length) srcFile = clips[0];
      } else if (fs.statSync(full).isFile() && fs.statSync(full).size > 10000) {
        srcFile = full;
      }
    }
    if (srcFile) {
      const ext = path.extname(srcFile).toLowerCase() || '.mp4';
      const outPath = path.join(videoDir, `${place.prefix}__video__video-gioi-thieu-${place.prefix.replace(/^\d+-/, '')}${ext}`);
      if (!fs.existsSync(outPath)) {
        await fsp.copyFile(srcFile, outPath);
      }
      return path.basename(outPath);
    }
  }
  return null;
}

async function enrichDatabaseForPlace(client, place) {
  const targetIds = [place.id, ...(place.extraIds || [])];
  for (const dbId of targetIds) {
    const rowRes = await client.query(
      `SELECT id, ma_thuc_the FROM public.thuc_the_diem_den WHERE id = $1`,
      [dbId],
    );
    if (!rowRes.rows.length) continue;
    const dbCode = rowRes.rows[0].ma_thuc_the;

    const faqVi =
      `Hỏi: ${place.name} mở cửa khung giờ nào?\nĐáp: Mở cửa đón khách từ 07:00 đến 17:30 hằng ngày (kể cả Thứ 7, Chủ nhật và ngày lễ).\n` +
      `Hỏi: Tham quan ${place.name} có mất vé không?\nĐáp: Miễn phí vé tham quan; du khách có thể đăng ký thuyết minh viên tại quầy thông tin.`;
    const faqEn =
      `Q: What are the opening hours of ${place.enName}?\nA: Open daily from 07:00 to 17:30, including weekends and holidays.\n` +
      `Q: Is admission free?\nA: General admission is free; guided tours are available upon request.`;
    const narrationVi = place.narration.join(' ');
    const narrationEn = `Welcome to ${place.enName} in ${place.enAddress}. ${place.enSummary}`;

    await client.query(
      `UPDATE public.thuc_the_diem_den
       SET ten_tieng_anh = $2,
           dia_chi_hien_hanh = COALESCE(NULLIF(dia_chi_hien_hanh, ''), $3),
           dia_chi_hien_hanh_en = $4,
           vi_do = COALESCE(vi_do, $5),
           kinh_do = COALESCE(kinh_do, $6),
           cap_xep_hang = $7,
           cap_xep_hang_en = $8,
           phan_nhom = $9,
           phan_nhom_en = 'Historical & Cultural Heritage',
           don_vi_quan_ly = $10,
           don_vi_quan_ly_en = 'Nghe An Heritage Management Board',
           mo_ta_chung = $11,
           mo_ta_chung_en = $12,
           lich_su = $13,
           lich_su_en = $12,
           y_nghia_lich_su = $14,
           y_nghia_lich_su_en = $15,
           gia_tri_noi_bat = $16,
           gia_tri_noi_bat_en = $17,
           gia_tri_kien_truc = $18,
           gia_tri_kien_truc_en = $19,
           gia_tri_canh_quan = $20,
           gia_tri_canh_quan_en = $21,
           gia_tri_du_lich = 'Điểm dừng chân tiêu biểu trên tuyến du lịch về nguồn – di sản văn hóa Nghệ An.',
           gia_tri_du_lich_en = 'A signature highlight along Nghe An cultural and heritage tourism routes.',
           gia_tri_giao_duc = 'Địa chỉ đỏ giáo dục truyền thống yêu nước, lịch sử và bản sắc văn hóa xứ Nghệ.',
           gia_tri_giao_duc_en = 'An important educational landmark for Vietnamese history and cultural heritage.',
           gia_tri_tam_linh = 'Không gian trang nghiêm, thanh tịnh để tưởng niệm và chiêm bái.',
           gia_tri_tam_linh_en = 'A solemn, peaceful space for commemoration and reflection.',
           dac_diem_sinh_thai = 'Cảnh quan cây xanh bản địa hài hòa với kiến trúc di tích truyền thống.',
           dac_diem_sinh_thai_en = 'Native greenery blended harmoniously with traditional heritage grounds.',
           mo_ta_chi_tiet = $22,
           mo_ta_chi_tiet_en = $12,
           cau_chuyen_ke = $23,
           cau_chuyen_ke_en = $12,
           noi_dung_thuyet_minh = $24,
           noi_dung_thuyet_minh_en = $25,
           thoi_gian_mo_cua = '07:00 - 17:30 hằng ngày',
           thoi_gian_mo_cua_en = '07:00 - 17:30 daily',
           gia_ve_rieng = 'Miễn phí tham quan',
           gia_ve_rieng_en = 'Free admission',
           thoi_gian_tham_quan_tb = '45 - 60 phút',
           thoi_gian_tham_quan_tb_en = '45 - 60 minutes',
           thoi_diem_tham_quan_dep_nhat = 'Tháng 2 - Tháng 5 (mùa lễ hội & sen nở) và Tháng 9 - Tháng 11 (tiết trời mát mẻ)',
           thoi_diem_tham_quan_dep_nhat_en = 'February - May (festival & lotus season) and September - November',
           diem_check_in = $26,
           diem_check_in_en = $27,
           hoat_dong_theo_mua = 'Mùa xuân: dâng hương lễ hội; Mùa hè: ngắm sen & tìm hiểu lịch sử; Mùa thu - đông: tham quan về nguồn',
           hoat_dong_theo_mua_en = 'Spring: traditional ceremonies; Summer: lotus viewing & heritage visits; Autumn-Winter: cultural tours',
           luu_y_thoi_tiet = 'Nên mang mũ nón, nước uống vào mùa hè và trang phục lịch sự khi vào khu di tích',
           luu_y_thoi_tiet_en = 'Bring sun protection in summer and wear respectful attire inside heritage grounds',
           danh_sach_faq = $28,
           danh_sach_faq_en = $29,
           tu_khoa = $30,
           tu_khoa_en = $31,
           has_audio_guide = TRUE,
           has_panorama_360 = TRUE,
           ngay_cap_nhat = NOW()
       WHERE id = $1`,
      [
        dbId, place.enName, place.address, place.enAddress, place.lat, place.lng,
        place.rank, place.enRank, place.group, place.manager,
        place.summary, place.enSummary, place.history,
        `Gìn giữ giá trị lịch sử - văn hóa sâu sắc của quê hương Nghệ An tại ${place.name}.`,
        `Preserves deep historical and cultural heritage of Nghe An at ${place.enName}.`,
        `${place.rank}, giàu bản sắc văn hóa xứ Nghệ.`,
        `${place.enRank}, rich in authentic Nghe An heritage.`,
        place.architecture,
        `Traditional Vietnamese heritage architecture at ${place.enName}.`,
        place.landscape,
        `Peaceful heritage landscape surrounding ${place.enName}.`,
        `${place.summary}\n\n${place.history}\n\n${place.architecture}`,
        place.story, narrationVi, narrationEn,
        `Cổng chính, không gian trung tâm và khuôn viên xanh ${place.name}`,
        `Main gate, central sanctuary, and scenic grounds of ${place.enName}`,
        faqVi, faqEn,
        `${place.name}, Nghệ An, Kim Liên, du lịch văn hóa, di tích lịch sử`,
        `${place.enName}, Nghe An, Kim Lien, cultural tourism, historical relic`,
      ],
    );

    // Ensure 11 standard sections in noi_dung_chi_tiet
    const existingSec = new Set(
      (await client.query(`SELECT ten_muc FROM public.noi_dung_chi_tiet WHERE ma_thuc_the = $1`, [dbCode])).rows.map((r) => r.ten_muc),
    );
    const sections = [
      ['gioi_thieu_chung', 'Giới thiệu chung', 'Overview', place.summary, place.enSummary],
      ['lich_su_hinh_thanh', 'Lịch sử hình thành', 'History', place.history, place.enSummary],
      ['kien_truc_nghe_thuat', 'Kiến trúc & Nghệ thuật', 'Architecture & Art', place.architecture, `Traditional architecture at ${place.enName}.`],
      ['canh_quan_khong_gian', 'Cảnh quan & Không gian', 'Landscape & Setting', place.landscape, `Scenic grounds of ${place.enName}.`],
      ['gia_tri_lich_su_van_hoa', 'Giá trị lịch sử - văn hóa', 'Historical & Cultural Value', `${place.rank}. ${place.summary}`, `${place.enRank}. ${place.enSummary}`],
      ['cau_chuyen_giai_thoai', 'Câu chuyện & Giai thoại', 'Stories & Traditions', place.story, place.enSummary],
      ['thoi_gian_gia_ve', 'Thời gian mở cửa & Giá vé', 'Opening Hours & Tickets', 'Mở cửa 07:00 - 17:30 hằng ngày. Miễn phí vé tham quan.', 'Open daily 07:00 - 17:30. Free admission.'],
      ['thoi_diem_tham_quan', 'Thời điểm tham quan đẹp nhất', 'Best Time to Visit', 'Tháng 2 - Tháng 5 và Tháng 9 - Tháng 11 thời tiết đẹp, thuận lợi tham quan.', 'February - May and September - November offer ideal weather.'],
      ['diem_check_in', 'Điểm check-in nổi bật', 'Check-in Highlights', `Cổng chính, không gian trung tâm và khuôn viên xanh ${place.name}.`, `Main entrance, central grounds, and gardens of ${place.enName}.`],
      ['tien_ich_du_khach', 'Tiện ích phục vụ du khách', 'Visitor Amenities', 'Có đầy đủ nhà vệ sinh công cộng, cây ATM, bãi đậu xe ô tô, bãi giữ xe máy, Wi-Fi miễn phí và quầy thông tin du khách.', 'Equipped with public restrooms, ATM, car & motorbike parking, free Wi-Fi, and tourist information desk.'],
      ['luu_y_tham_quan', 'Lưu ý khi tham quan', 'Visitor Guidelines', 'Trang phục lịch sự, giữ gìn vệ sinh chung và tuân thủ hướng dẫn của Ban Quản lý di tích.', 'Dress respectfully, keep the grounds clean, and follow site staff guidance.'],
    ];
    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const [maMuc, tenMuc, tenMucEn, noiDung, noiDungEn] = sections[sIdx];
      if (existingSec.has(tenMuc)) continue;
      await client.query(
        `INSERT INTO public.noi_dung_chi_tiet (loai_thuc_the, ma_thuc_the, ma_muc, ten_muc, ten_muc_en, noi_dung, noi_dung_en, thu_tu, ngay_tao)
         VALUES ('thuc_the_diem_den', $1, $2, $3, $4, $5, $6, $7, NOW())
         ON CONFLICT (loai_thuc_the, ma_thuc_the, ma_muc) DO UPDATE SET
           ten_muc = EXCLUDED.ten_muc,
           ten_muc_en = EXCLUDED.ten_muc_en,
           noi_dung = EXCLUDED.noi_dung,
           noi_dung_en = EXCLUDED.noi_dung_en`,
        [dbCode, maMuc, tenMuc, tenMucEn, noiDung, noiDungEn, sIdx + 1],
      );
    }

    // Ensure 6 standard amenities if destination has fewer than 6
    const existingTiCnt = (await client.query(`SELECT COUNT(*)::int AS c FROM public.tien_ich WHERE ma_thuc_the = $1`, [dbCode])).rows[0].c;
    if (existingTiCnt < 6) {
      for (const a of AMENITY_SPECS) {
        const maTienIch = `TI-MOI-${dbId}-${a.suffix}`;
        await client.query(
          `INSERT INTO public.tien_ich (
             ma_tien_ich, ma_thuc_the, ten_tien_ich, ten_tieng_anh, ten_tien_ich_en,
             loai_hinh_tien_ich, loai_hinh_tien_ich_en, bieu_tuong_ban_do,
             phuong_thuc_thanh_toan, bien_chi_dan, muc_do_tin_cay,
             ngay_khao_sat, ngay_cap_nhat_gan_nhat, created_at, updated_at
           ) VALUES (
             $1, $2, $3, $4::varchar, $4::text,
             $5, $6, $7,
             'Tiền mặt / VietQR / Miễn phí', 'Biển chỉ dẫn song ngữ Việt - Anh tại cổng chính', 'Cao',
             CURRENT_DATE, CURRENT_DATE, NOW(), NOW()
           )
           ON CONFLICT (ma_tien_ich) DO NOTHING`,
          [maTienIch, dbCode, `${a.nameVi} - ${place.name}`, `${a.nameEn} - ${place.enName}`, a.typeVi, a.typeEn, a.icon],
        );
        const detExists = (await client.query(`SELECT 1 FROM public.chi_tiet_tien_ich WHERE ma_tien_ich = $1 LIMIT 1`, [maTienIch])).rows.length > 0;
        if (!detExists) {
          await client.query(
            `INSERT INTO public.chi_tiet_tien_ich (
               ma_tien_ich, vi_tri_cu_the, vi_do, kinh_do,
               gio_hoat_dong, tinh_trang_hoat_dong, mien_phi, muc_gia_dich_vu,
               don_vi_van_hanh, so_dien_thoai_ho_tro, created_at, updated_at
             ) VALUES ($1, $2, $3, $4, $5, 'Đang hoạt động tốt', $6, $7, $8, '0238 3844 510', NOW(), NOW())`,
            [
              maTienIch,
              `Khuôn viên ${place.name}, ${place.address}`,
              Number((place.lat + a.dLat).toFixed(6)),
              Number((place.lng + a.dLng).toFixed(6)),
              a.hours, a.free, a.price, place.manager,
            ],
          );
        }
      }
    }

    // Ensure artifacts for places that define them
    for (const art of place.artifacts || []) {
      const code = dbId === place.id ? art.code : `${art.code}-${dbId}`;
      const exists = (await client.query(`SELECT 1 FROM public.hien_vat WHERE ma_hien_vat = $1 LIMIT 1`, [code])).rows.length > 0;
      if (!exists) {
        await client.query(
          `INSERT INTO public.hien_vat (
             ma_hien_vat, ma_thuc_the, ten_hien_vat, ten_tieng_anh, ten_hien_vat_en,
             loai_hien_vat, loai_hien_vat_en, nien_dai, nien_dai_en,
             chat_lieu, chat_lieu_en, kich_thuoc, kich_thuoc_en,
             tinh_trang_bao_quan, vi_do, kinh_do, vi_tri_dat_de,
             gia_tri_lich_su, gia_tri_van_hoa, cau_chuyen_lich_su, noi_dung_thuyet_minh_ai,
             cho_phep_chup_anh, muc_do_tin_cay, ngay_khao_sat, ngay_tao, ngay_cap_nhat
           ) VALUES (
             $1, $2, $3, $4::varchar, $4::text,
             $5, $6, $7, $8,
             $9, $10, $11::text, $11::text,
             'Bảo quản tốt, trưng bày thường xuyên', $12, $13, $14,
             $15, 'Phản ánh sâu sắc giá trị lịch sử và văn hóa xứ Nghệ.', $16, $16,
             TRUE, 'Cao', CURRENT_DATE, NOW(), NOW()
           )`,
          [
            code, dbCode, art.nameVi, art.nameEn,
            art.typeVi, art.typeEn, art.periodVi, art.periodEn,
            art.materialVi, art.materialEn, art.sizeVi,
            place.lat, place.lng, art.locationVi,
            `Hiện vật tiêu biểu gắn liền với ${place.name}.`,
            art.storyVi,
          ],
        );
      }
    }
  }
}

async function main() {
  const client = new Client({
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 5432),
    user: env.DB_USERNAME || 'postgres',
    password: env.DB_PASSWORD || '',
    database: env.DB_DATABASE || 'du_lich_na',
  });
  await client.connect();

  const usedUrls = new Set();
  const report = [];

  try {
    for (const place of TEN_PLACES) {
      const placeDir = path.join(MOI_DIR, place.folder);
      console.log(`\n=== [${place.id}] ${place.name} ===`);

      // 1. Destination photos (6) in root of placeDir
      const localDestFallbacks = listLocalFiles(path.join(DB_DIR, 'images', `dest-${place.id}`), ['.jpg', '.jpeg', '.png', '.webp']);
      const destSpecs = place.destPhotos.map((p) => ({
        fileName: `${place.prefix}__diem-den__${p.slug}.jpg`,
        queries: p.queries,
      }));
      const destCount = await ensurePhotosInFolder(placeDir, destSpecs, usedUrls, localDestFallbacks);

      // 2. Danh nhan photos (2) in danh nhan/
      const figSpecs = place.figurePhotos.map((p) => ({
        fileName: `${place.prefix}__danh-nhan__${p.slug}.jpg`,
        queries: p.queries,
      }));
      const figCount = await ensurePhotosInFolder(path.join(placeDir, 'danh nhan'), figSpecs, usedUrls, localDestFallbacks);

      // 3. Hien vat photos (2) in hien vat/
      const localArtFallbacks = listLocalFiles(path.join(DB_DIR, 'images', 'artifacts', `dest-${place.id}`), ['.jpg', '.jpeg', '.png', '.webp']);
      const artSpecs = place.artifactPhotos.map((p) => ({
        fileName: `${place.prefix}__hien-vat__${p.slug}.jpg`,
        queries: p.queries,
      }));
      const artCount = await ensurePhotosInFolder(path.join(placeDir, 'hien vat'), artSpecs, usedUrls, localArtFallbacks);

      // 4. Tien ich photos (6 exact amenity types) in tien ich/
      const tiCount = await copyLocalAmenityPhotosToMoi(placeDir, place.prefix);

      // 5. Audio (Vietnamese TTS narration MP3) in audio/
      const audioFile = `${place.prefix}__audio__thuyet-minh-${place.prefix.replace(/^\d+-/, '')}.mp3`;
      const audioBytes = await generateVietnameseTtsMp3(place.narration, path.join(placeDir, 'audio', audioFile));

      // 6. Video in video/
      const videoName = await copyPlaceVideoToMoi(place, placeDir);

      // 7. Enrich PostgreSQL automatically (NO Google Drive upload as requested!)
      await enrichDatabaseForPlace(client, place);

      const summary = {
        id: place.id,
        folder: place.folder,
        destPhotos: destCount,
        danhNhan: figCount,
        hienVat: artCount,
        tienIch: tiCount,
        audio: audioBytes > 0 ? audioFile : 'missing',
        video: videoName || 'missing',
      };
      report.push(summary);
      console.log(`  ✓ Saved to moi/: ${destCount} ảnh điểm đến, ${figCount} danh nhân, ${artCount} hiện vật, ${tiCount} tiện ích, audio:${audioBytes > 0 ? 'OK' : 'NO'}, video:${videoName ? 'OK' : 'NO'} | DB updated`);
    }

    console.log('\n=== ALL 10 PLACES COMPLETED ===');
    console.table(report);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
