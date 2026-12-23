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
const USER_AGENT = 'NgheAnTourismAlignBot/1.0 (https://localhost; du-lich-nghe-an)';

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

function slugifyVietnamese(str, maxLen = 72) {
  return String(str || 'nghe-an')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen) || 'nghe-an';
}

function extractDriveId(url) {
  const m = String(url || '').match(/\/api\/media\/drive\/([A-Za-z0-9_-]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function sha256Short(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 24);
}

function createDriveClient() {
  const oauth2 = new google.auth.OAuth2(
    env.GOOGLE_OAUTH_CLIENT_ID,
    env.GOOGLE_OAUTH_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN });
  return google.drive({ version: 'v3', auth: oauth2 });
}

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      await sleep(300);
    }
  }
  return null;
}

async function findWikipediaImageUrl(queryName) {
  const cleanTitle = String(queryName || '')
    .replace(/^Di tích (lịch sử văn hóa )?(quốc gia |cấp tỉnh )?/i, '')
    .replace(/^Điểm (du lịch |tham quan(, trải nghiệm)? )?(cộng đồng |sinh thái |văn hóa tâm linh )?/i, '')
    .replace(/^Khu (di tích |du lịch |lưu niệm )?(lịch sử |sinh thái |quốc gia )?/i, '')
    .replace(/^Lễ hội /i, '')
    .replace(/,.*$/, '')
    .trim();

  // 1. Direct vi.wikipedia summary
  const summary = await fetchJson(
    `https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle.replace(/\s+/g, '_'))}`,
  );
  const directImg = summary?.originalimage?.source || summary?.thumbnail?.source;
  if (directImg && /\.(jpe?g|png|webp)(\?|$)/i.test(directImg) && !/svg|flag|map|coat/i.test(directImg)) {
    return directImg;
  }

  // 2. vi.wikipedia opensearch -> summary
  const search = await fetchJson(
    `https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanTitle + ' Nghệ An')}&srlimit=3&format=json`,
  );
  for (const hit of search?.query?.search || []) {
    const s2 = await fetchJson(
      `https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/\s+/g, '_'))}`,
    );
    const img2 = s2?.originalimage?.source || s2?.thumbnail?.source;
    if (img2 && /\.(jpe?g|png|webp)(\?|$)/i.test(img2) && !/svg|flag|map|coat|logo/i.test(img2)) {
      return img2;
    }
  }
  return null;
}

async function downloadImageBuffer(url) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 5000 || buf.length > 5 * 1024 * 1024) return null;
      return buf;
    } catch {
      await sleep(400);
    }
  }
  return null;
}

async function updateDriveFile(drive, fileId, newName, newFilePath = null, mimeType = null) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const params = {
        fileId,
        requestBody: { name: newName },
        fields: 'id,name,size',
      };
      if (newFilePath && mimeType) {
        params.media = {
          mimeType,
          body: fs.createReadStream(newFilePath),
        };
      }
      const res = await drive.files.update(params);
      return res.data;
    } catch (err) {
      if (attempt === 3) {
        console.warn(`  [warn] Drive update failed for ${fileId} (${newName}): ${err.message}`);
        return null;
      }
      await sleep(700 * attempt);
    }
  }
  return null;
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = idx++;
      await worker(items[current], current);
    }
  });
  await Promise.all(runners);
}

async function main() {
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
    // Load lookup maps for ALL entities so every media item gets the exact place name
    const destRows = (await client.query(`SELECT id, ma_thuc_the, ten_tieng_viet FROM thuc_the_diem_den`)).rows;
    const destById = new Map(destRows.map((r) => [String(r.id), r]));
    const destByCode = new Map(destRows.map((r) => [String(r.ma_thuc_the), r]));

    // Map each destination id -> its best existing real Nghệ An photo (non-auto-seed) in media
    const existingDestPhotos = new Map();
    const existingMediaImgs = (
      await client.query(`
        SELECT ma_thuc_the, duong_dan_file
        FROM media
        WHERE doi_tuong_loai = 'thuc_the_diem_den'
          AND loai_media = 'image'
          AND COALESCE(anh_360, false) = false
          AND COALESCE(nguoi_tao, '') <> 'auto-seed'
          AND duong_dan_file LIKE '/api/media/drive/%'
        ORDER BY thu_tu_hien_thi NULLS LAST, id
      `)
    ).rows;
    for (const r of existingMediaImgs) {
      if (!existingDestPhotos.has(String(r.ma_thuc_the))) {
        existingDestPhotos.set(String(r.ma_thuc_the), r.duong_dan_file);
      }
    }

    const festivalRows = (await client.query(`SELECT id, ten_le_hoi, dia_diem, logo FROM vhttdl_le_hoi`)).rows;
    const festivalById = new Map(festivalRows.map((r) => [String(r.id), r]));

    const eventRows = (await client.query(`SELECT id, ten_su_kien, dia_diem, logo FROM vhttdl_su_kien_van_hoa`)).rows;
    const eventById = new Map(eventRows.map((r) => [String(r.id), r]));

    const artifactRows = (await client.query(`SELECT id, ma_hien_vat, ma_thuc_the, ten_hien_vat, anh FROM hien_vat`)).rows;
    const artifactById = new Map(artifactRows.map((r) => [String(r.id), r]));

    const figureRows = (
      await client.query(`
        SELECT d.ma_danh_nhan, d.ten_chinh_thuc, d.ma_thuc_the, c.logo
        FROM danh_nhan d
        JOIN chi_tiet_danh_nhan c ON c.ma_danh_nhan = d.ma_danh_nhan
      `)
    ).rows;

    // -------------------------------------------------------------
    // A. Match exact Wikipedia/Wikimedia photos for Historical Figures (danh_nhan)
    //    and rename local + Drive files to exact figure name!
    // -------------------------------------------------------------
    console.log('\n[A] Aligning danh_nhan portraits & exact filenames (local + Google Drive)...');
    const figDir = path.join(DB_DIR, 'danh-nhan', 'auto-seed');
    await fsp.mkdir(figDir, { recursive: true });
    let figWikiMatched = 0;
    let figRenamed = 0;
    await runPool(figureRows, 4, async (fig) => {
      const driveId = extractDriveId(fig.logo);
      if (!driveId) return;
      const slug = `${slugifyVietnamese(fig.ma_danh_nhan, 30)}-${slugifyVietnamese(fig.ten_chinh_thuc, 48)}`;
      const exactFileName = `${slug}.jpg`;
      const exactLocalPath = path.join(figDir, exactFileName);

      // Try exact Wikipedia portrait for this historical figure
      const wikiUrl = await findWikipediaImageUrl(fig.ten_chinh_thuc);
      let updatedLocal = false;
      if (wikiUrl) {
        const buf = await downloadImageBuffer(wikiUrl);
        if (buf) {
          await fsp.writeFile(exactLocalPath, buf);
          updatedLocal = true;
          figWikiMatched++;
        }
      }
      await updateDriveFile(
        drive,
        driveId,
        exactFileName,
        updatedLocal ? exactLocalPath : null,
        updatedLocal ? 'image/jpeg' : null,
      );
      figRenamed++;
    });
    console.log(`  danh_nhan: ${figRenamed} Drive files renamed to exact figure names (${figWikiMatched} real Wikipedia portraits matched).`);

    // -------------------------------------------------------------
    // B. Align ALL auto-seeded `media` rows (images, 360°, videos, audios)
    //    -> Rename local files + Google Drive files + `media.tieu_de` to exact entity name!
    //    -> Upgrade festival/event/artifact images to real Wikipedia or exact-destination Nghệ An photos!
    // -------------------------------------------------------------
    console.log('\n[B] Aligning all auto-seed media (images, 360°, videos, audios) to exact place names...');
    const seededMedia = (
      await client.query(`
        SELECT id, ma_thuc_the, doi_tuong_loai, loai_media, anh_360, tieu_de, duong_dan_file, duong_dan_local, dinh_dang_file
        FROM media
        WHERE nguoi_tao = 'auto-seed'
        ORDER BY id
      `)
    ).rows;

    // Load manifest so we know old local paths to rename cleanly
    const manifest = fs.existsSync(MANIFEST_PATH)
      ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
      : { downloaded: {}, uploaded: {} };
    const manifestByDriveId = new Map();
    for (const [key, val] of Object.entries(manifest.uploaded || {})) {
      if (val?.id) manifestByDriveId.set(val.id, { key, ...val });
    }

    let mediaAligned = 0;
    let wikiPlaceImgMatched = 0;

    await runPool(seededMedia, 4, async (row) => {
      const driveId = extractDriveId(row.duong_dan_file);
      if (!driveId) return;

      let entityName = '';
      let entityCode = String(row.ma_thuc_the);
      let localSubdir = 'images';

      if (row.doi_tuong_loai === 'vhttdl_le_hoi') {
        const f = festivalById.get(String(row.ma_thuc_the));
        entityName = f?.ten_le_hoi || row.tieu_de || `Le-hoi-${row.ma_thuc_the}`;
        entityCode = `LH-${row.ma_thuc_the}`;
        localSubdir = 'images';
      } else if (row.doi_tuong_loai === 'vhttdl_su_kien_van_hoa') {
        const ev = eventById.get(String(row.ma_thuc_the));
        entityName = ev?.ten_su_kien || row.tieu_de || `Su-kien-${row.ma_thuc_the}`;
        entityCode = `SK-${row.ma_thuc_the}`;
        localSubdir = 'images';
      } else if (row.doi_tuong_loai === 'hien_vat') {
        const art = artifactById.get(String(row.ma_thuc_the));
        entityName = art?.ten_hien_vat || row.tieu_de || `Hien-vat-${row.ma_thuc_the}`;
        entityCode = art?.ma_hien_vat || `HV-${row.ma_thuc_the}`;
        localSubdir = 'hien-vat';
      } else {
        const d = destById.get(String(row.ma_thuc_the)) || destByCode.get(String(row.ma_thuc_the));
        entityName = d?.ten_tieng_viet || row.tieu_de || `Diem-den-${row.ma_thuc_the}`;
        entityCode = d?.ma_thuc_the || `DD-${row.ma_thuc_the}`;
        localSubdir =
          row.loai_media === 'video'
            ? 'video'
            : row.loai_media === 'audio'
              ? 'audio'
              : row.anh_360
                ? 'images360'
                : 'images';
      }

      const typeTag =
        row.loai_media === 'video'
          ? 'video'
          : row.loai_media === 'audio'
            ? 'audio'
            : row.anh_360
              ? 'panorama-360'
              : 'anh';

      const ext =
        row.loai_media === 'video'
          ? row.dinh_dang_file === 'mp4'
            ? '.mp4'
            : '.webm'
          : row.loai_media === 'audio'
            ? '.mp3'
            : '.jpg';

      const exactBase = `${slugifyVietnamese(entityCode, 28)}-${slugifyVietnamese(entityName, 56)}-${typeTag}`;
      const exactFileName = `${exactBase}${ext}`;
      const targetDir = path.join(DB_DIR, localSubdir, 'auto-seed');
      await fsp.mkdir(targetDir, { recursive: true });
      const exactLocalPath = path.join(targetDir, exactFileName);

      // Copy/rename existing local file to the exact place-named filename
      const mEntry = manifestByDriveId.get(driveId);
      if (mEntry?.localFile) {
        const oldPath = path.join(ROOT, mEntry.localFile);
        if (fs.existsSync(oldPath) && oldPath !== exactLocalPath && !fs.existsSync(exactLocalPath)) {
          await fsp.copyFile(oldPath, exactLocalPath);
        }
      }

      // For festival / event / artifact standard images, try to fetch an exact Wikipedia photo matching the entity name!
      let replacedContent = false;
      if (
        row.loai_media === 'image' &&
        !row.anh_360 &&
        ['vhttdl_le_hoi', 'vhttdl_su_kien_van_hoa', 'hien_vat'].includes(row.doi_tuong_loai)
      ) {
        const wikiUrl = await findWikipediaImageUrl(entityName);
        if (wikiUrl) {
          const buf = await downloadImageBuffer(wikiUrl);
          if (buf) {
            await fsp.writeFile(exactLocalPath, buf);
            replacedContent = true;
            wikiPlaceImgMatched++;
          }
        }
      }

      // Update Google Drive filename (and binary content if upgraded to exact Wikipedia photo)
      const mimeType =
        row.loai_media === 'video'
          ? ext === '.mp4'
            ? 'video/mp4'
            : 'video/webm'
          : row.loai_media === 'audio'
            ? 'audio/mpeg'
            : 'image/jpeg';

      await updateDriveFile(
        drive,
        driveId,
        exactFileName,
        replacedContent ? exactLocalPath : null,
        replacedContent ? mimeType : null,
      );

      // Ensure exact title in PostgreSQL `media` matches the exact entity name
      const exactTitle =
        row.loai_media === 'video'
          ? `Video: ${entityName}`
          : row.loai_media === 'audio'
            ? `Thuyết minh âm thanh: ${entityName}`
            : row.anh_360
              ? `Ảnh 360°: ${entityName}`
              : entityName;

      await client.query(`UPDATE media SET tieu_de = $1 WHERE id = $2`, [exactTitle, row.id]);
      mediaAligned++;
    });
    console.log(`  media aligned: ${mediaAligned} files renamed to exact place names on local disk & Drive (${wikiPlaceImgMatched} upgraded with exact Wikipedia photos).`);

    // -------------------------------------------------------------
    // C. For Festivals & Events whose location matches a real Nghệ An destination
    //    that ALREADY has a curated real Nghệ An photo in `media`, link that real photo too!
    // -------------------------------------------------------------
    console.log('\n[C] Matching real Nghệ An destination photos for festivals & events where available...');
    let matchedCuratedCount = 0;
    const destKeywords = destRows
      .filter((d) => existingDestPhotos.has(String(d.id)))
      .map((d) => ({
        id: String(d.id),
        name: d.ten_tieng_viet.toLowerCase(),
        photoUrl: existingDestPhotos.get(String(d.id)),
      }));

    const placeMatchRules = [
      ['làng sen', 'làng sen'],
      ['kim liên', 'kim liên'],
      ['đền cuông', 'đền cuông'],
      ['đền cờn', 'đền cờn'],
      ['đền quả sơn', 'đền quả sơn'],
      ['đền chín gian', 'đền chín gian'],
      ['đền đức hoàng', 'đền đức hoàng'],
      ['đền nguyễn xí', 'nguyễn xí'],
      ['đền vạn', 'đền vạn'],
      ['chùa đại tuệ', 'chùa đại tuệ'],
      ['rú gám', 'rú gám'],
      ['quang trung', 'quang trung'],
      ['mường lống', 'mường lống'],
      ['bản nưa', 'bản nưa'],
      ['quỳnh đôi', 'quỳnh đôi'],
      ['quảng trường hồ chí minh', 'quảng trường hồ chí minh'],
      ['xô viết nghệ tĩnh', 'xô viết nghệ tĩnh'],
      ['pù mát', 'pù mát'],
      ['truông bồn', 'truông bồn'],
      ['hoa tiến', 'hoa tiến'],
      ['eo gió', 'eo gió'],
      ['hoàng mười', 'hoàng mười'],
      ['phan bội châu', 'phan bội châu'],
      ['lê hồng phong', 'lê hồng phong'],
      ['thác kèm', 'thác kèm'],
      ['quân khu 4', 'quân khu 4'],
    ];

    function findCuratedNgheAnPhoto(title, place) {
      const hay = `${title || ''} ${place || ''}`.toLowerCase();
      for (const [needle, destNeedle] of placeMatchRules) {
        if (hay.includes(needle)) {
          const hit = destKeywords.find((d) => d.name.includes(destNeedle));
          if (hit) return hit.photoUrl;
        }
      }
      return null;
    }

    for (const f of festivalRows) {
      if (Number(f.id) < 9000) continue;
      const realPhoto = findCuratedNgheAnPhoto(f.ten_le_hoi, f.dia_diem);
      if (realPhoto) {
        await client.query(
          `UPDATE vhttdl_le_hoi SET logo = $1, files = $2::jsonb WHERE id = $3`,
          [realPhoto, JSON.stringify([{ url: realPhoto, title: f.ten_le_hoi }]), f.id],
        );
        await client.query(
          `UPDATE media SET duong_dan_file = $1 WHERE doi_tuong_loai = 'vhttdl_le_hoi' AND ma_thuc_the = $2 AND nguoi_tao = 'auto-seed'`,
          [realPhoto, String(f.id)],
        );
        matchedCuratedCount++;
      }
    }
    for (const ev of eventRows) {
      if (Number(ev.id) < 9000) continue;
      const realPhoto = findCuratedNgheAnPhoto(ev.ten_su_kien, ev.dia_diem);
      if (realPhoto) {
        await client.query(
          `UPDATE vhttdl_su_kien_van_hoa SET logo = $1, files = $2::jsonb WHERE id = $3`,
          [realPhoto, JSON.stringify([{ url: realPhoto, title: ev.ten_su_kien }]), ev.id],
        );
        await client.query(
          `UPDATE media SET duong_dan_file = $1 WHERE doi_tuong_loai = 'vhttdl_su_kien_van_hoa' AND ma_thuc_the = $2 AND nguoi_tao = 'auto-seed'`,
          [realPhoto, String(ev.id)],
        );
        matchedCuratedCount++;
      }
    }
    console.log(`  Matched ${matchedCuratedCount} festivals/events to exact real Nghệ An destination photos from CSDL.`);

    // -------------------------------------------------------------
    // D. Rename amenity (tien-ich) files on Drive & local disk to exact amenity/destination name
    // -------------------------------------------------------------
    console.log('\n[D] Aligning tien_ich amenity filenames to exact destination names...');
    const amenityRows = (
      await client.query(`SELECT ma_tien_ich, ten_tien_ich, ghi_chu_dac_biet FROM tien_ich WHERE ma_tien_ich LIKE 'TI-NA-AUTO-%'`)
    ).rows;
    const amenityDir = path.join(DB_DIR, 'tien-ich', 'auto-seed');
    let amenityRenamed = 0;
    await runPool(amenityRows, 4, async (am) => {
      const driveId = extractDriveId(am.ghi_chu_dac_biet);
      if (!driveId) return;
      const exactFileName = `${slugifyVietnamese(am.ma_tien_ich, 22)}-${slugifyVietnamese(am.ten_tien_ich, 56)}.jpg`;
      const exactLocalPath = path.join(amenityDir, exactFileName);
      const mEntry = manifestByDriveId.get(driveId);
      if (mEntry?.localFile) {
        const oldPath = path.join(ROOT, mEntry.localFile);
        if (fs.existsSync(oldPath) && !fs.existsSync(exactLocalPath)) {
          await fsp.copyFile(oldPath, exactLocalPath);
        }
      }
      await updateDriveFile(drive, driveId, exactFileName);
      amenityRenamed++;
    });
    console.log(`  tien_ich: ${amenityRenamed} Drive & local files renamed to exact amenity + destination names.`);

    // -------------------------------------------------------------
    // E. Clean up old generic-named copies (img-nghe-an-*, video-nghe-an-*, audio-nghe-an-*, etc.)
    //    so only exact place-named files remain in auto-seed folders!
    // -------------------------------------------------------------
    const genericPattern = /^(img-nghe-an|pano360-nghe-an|video-nghe-an|audio-nghe-an|hien-vat|tien-ich|danh-nhan)-\d+\./i;
    let removedGeneric = 0;
    for (const sub of ['images', 'images360', 'video', 'audio', 'hien-vat', 'tien-ich', 'danh-nhan']) {
      const dir = path.join(DB_DIR, sub, 'auto-seed');
      if (!fs.existsSync(dir)) continue;
      const files = fs.readdirSync(dir);
      const hasNamed = files.some((f) => !genericPattern.test(f));
      if (!hasNamed) continue;
      for (const f of files) {
        if (genericPattern.test(f)) {
          fs.unlinkSync(path.join(dir, f));
          removedGeneric++;
        }
      }
    }
    console.log(`  Cleaned up ${removedGeneric} old generic filenames locally; exact place-named files retained.`);

    // -------------------------------------------------------------
    // F. Ensure every `thuyet_minh` row points to the audio matching its EXACT destination!
    // -------------------------------------------------------------
    const audioByDest = new Map();
    const audioMediaRows = (
      await client.query(`
        SELECT ma_thuc_the, duong_dan_file
        FROM media
        WHERE doi_tuong_loai = 'thuc_the_diem_den' AND loai_media = 'audio' AND duong_dan_file LIKE '/api/media/drive/%'
        ORDER BY id DESC
      `)
    ).rows;
    for (const r of audioMediaRows) {
      if (!audioByDest.has(String(r.ma_thuc_the))) {
        audioByDest.set(String(r.ma_thuc_the), r.duong_dan_file);
      }
    }
    let tmFixed = 0;
    const tmRows = (await client.query(`SELECT id, ma_thuc_the FROM thuyet_minh`)).rows;
    for (const tm of tmRows) {
      const exactAudio = audioByDest.get(String(tm.ma_thuc_the));
      if (exactAudio) {
        await client.query(`UPDATE thuyet_minh SET file_audio = $1 WHERE id = $2`, [exactAudio, tm.id]);
        tmFixed++;
      }
    }
    console.log(`  thuyet_minh: synced ${tmFixed} rows to exact matching destination audio URLs.`);

    console.log('\n=== ALIGNMENT COMPLETE ===');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('ALIGN FAILED:', err);
  process.exit(1);
});
