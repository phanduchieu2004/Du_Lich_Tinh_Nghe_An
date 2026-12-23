import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { Client } = require('pg');
const { google } = require('googleapis');

const ROOT = process.cwd();
const CACHE_DIR = path.join(ROOT, 'database', 'media', 'images-cache');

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

function hashId(fileId) {
  return crypto.createHash('sha256').update(String(fileId)).digest('hex').slice(0, 24);
}

function extractDriveId(url) {
  const m = String(url || '').match(/\/api\/(?:public\/)?media\/drive\/([A-Za-z0-9_-]+)/);
  if (m) return decodeURIComponent(m[1]);
  const g = String(url || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([A-Za-z0-9_-]+)/);
  return g ? g[1] : null;
}

function hasCachedFile(fileId) {
  const base = hashId(fileId);
  for (const ext of ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']) {
    const p = path.join(CACHE_DIR, `${base}${ext}`);
    if (fs.existsSync(p) && fs.statSync(p).size > 0) return true;
  }
  return false;
}

async function main() {
  await fsp.mkdir(CACHE_DIR, { recursive: true });

  // 1. Copy already-local auto-seed images into images-cache in < 1s
  const manifestPath = path.join(ROOT, 'database', 'auto-seed-manifest.json');
  let copiedLocal = 0;
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    for (const entry of Object.values(manifest.uploaded || {})) {
      if (!entry?.id || !entry?.localFile) continue;
      if (!/\.(jpe?g|png|webp|gif|avif)$/i.test(entry.ext || entry.localFile)) continue;
      if (hasCachedFile(entry.id)) continue;
      const src = path.join(ROOT, entry.localFile);
      if (fs.existsSync(src)) {
        const ext = (entry.ext || '.jpg').toLowerCase();
        await fsp.copyFile(src, path.join(CACHE_DIR, `${hashId(entry.id)}${ext}`));
        copiedLocal++;
      }
    }
  }
  console.log(`Copied ${copiedLocal} local manifest images into images-cache.`);

  // 2. Collect top distinct cover image Drive IDs from PostgreSQL
  const client = new Client({
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 5432),
    user: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE,
  });
  await client.connect();
  const rows = (
    await client.query(`
      SELECT DISTINCT ON (doi_tuong_loai, ma_thuc_the)
             COALESCE(NULLIF(BTRIM(thumbnail), ''), duong_dan_file) AS url
      FROM media
      WHERE loai_media = 'image'
        AND COALESCE(trang_thai, TRUE)
        AND (duong_dan_file LIKE '/api/media/drive/%' OR thumbnail LIKE '/api/media/drive/%')
      ORDER BY doi_tuong_loai, ma_thuc_the, anh_360 ASC, thu_tu_hien_thi NULLS LAST, id ASC
    `)
  ).rows;
  await client.end();

  const fileIds = [...new Set(rows.map((r) => extractDriveId(r.url)).filter(Boolean))];
  const missing = fileIds.filter((id) => !hasCachedFile(id));
  console.log(`Total distinct cover images: ${fileIds.length} | Already cached: ${fileIds.length - missing.length} | To warm: ${missing.length}`);

  if (missing.length === 0) return;

  const oauth2 = new google.auth.OAuth2(env.GOOGLE_OAUTH_CLIENT_ID, env.GOOGLE_OAUTH_CLIENT_SECRET);
  oauth2.setCredentials({ refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN });
  const drive = google.drive({ version: 'v3', auth: oauth2 });

  let idx = 0;
  let warmed = 0;
  let failed = 0;
  const concurrency = 8;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (idx < missing.length) {
        const fileId = missing[idx++];
        try {
          const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
          const ct = String(res.headers?.['content-type'] || 'image/jpeg').toLowerCase();
          const ext = ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : '.jpg';
          const finalPath = path.join(CACHE_DIR, `${hashId(fileId)}${ext}`);
          const tmpPath = `${finalPath}.tmp`;
          await pipeline(res.data, fs.createWriteStream(tmpPath));
          await fsp.rename(tmpPath, finalPath);
          warmed++;
          if (warmed % 25 === 0) console.log(`  Warmed ${warmed}/${missing.length} images...`);
        } catch {
          failed++;
        }
      }
    }),
  );
  console.log(`Warm complete: ${warmed} newly cached, ${failed} skipped/failed.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
