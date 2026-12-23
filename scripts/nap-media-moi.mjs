import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = process.cwd();
const BATCH_DIR = path.join(ROOT, 'database', 'images', 'moi');
const MANIFEST_PATH = path.join(
  ROOT,
  'database',
  'moi',
  '.drive-upload-manifest.json',
);
const require = createRequire(path.join(ROOT, 'package.json'));
const { google } = require('googleapis');
const { Pool } = require('pg');

const PLACES = [
  {
    folder: 'Cây đa sân vận động, đền Làng Sen',
    prefix: '4647-cay-da-san-van-dong-den-lang-sen',
    id: 4647,
    code: 'API-VHTTDL-DS-657',
  },
  {
    folder: 'Khu mộ hoàng thị loan',
    prefix: '44-khu-mo-ba-hoang-thi-loan',
    id: 44,
    code: 'NA-DD-01-Z03',
  },
];

const ASSET_NAMES = {
  'Cây đa sân vận động, đền Làng Sen/images (1).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__cay-da-ben-cong-lang-sen.jpg',
  'Cây đa sân vận động, đền Làng Sen/images (2).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__bia-ghi-dau-cay-da-san-van-dong.jpg',
  'Cây đa sân vận động, đền Làng Sen/images (3).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__cay-da-ben-hang-rao-san-van-dong.jpg',
  'Cây đa sân vận động, đền Làng Sen/images (4).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__cong-di-tich-duoi-bong-cay-da.jpg',
  'Cây đa sân vận động, đền Làng Sen/images (5).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__cay-da-co-thu-trong-khuon-vien.jpg',
  'Cây đa sân vận động, đền Làng Sen/images (6).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__bia-di-tich-cay-da-co-thu.jpg',
  'Cây đa sân vận động, đền Làng Sen/images (7).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__khuon-vien-xanh-lang-sen.jpg',
  'Cây đa sân vận động, đền Làng Sen/images.jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__diem-den__toan-canh-cay-da-ben-duong.jpg',
  'Cây đa sân vận động, đền Làng Sen/danh nhan/images (1).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__danh-nhan__chu-tich-ho-chi-minh-tuong-toan-than.jpg',
  'Cây đa sân vận động, đền Làng Sen/danh nhan/images.jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__danh-nhan__chu-tich-ho-chi-minh-tuong-can.jpg',
  'Cây đa sân vận động, đền Làng Sen/hien vat/images (1).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__hien-vat__do-dong-trung-bay.jpg',
  'Cây đa sân vận động, đền Làng Sen/hien vat/images (2).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__hien-vat__tuong-chu-tich-ho-chi-minh.jpg',
  'Cây đa sân vận động, đền Làng Sen/tien ich/images.jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__tien-ich__nha-ve-sinh-wc-mien-phi.jpg',
  'Cây đa sân vận động, đền Làng Sen/tien ich/images (2).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__tien-ich__nha-ve-sinh-cong-cong.jpg',
  'Cây đa sân vận động, đền Làng Sen/tien ich/images (3).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__tien-ich__loi-vao-bai-do-xe.jpg',
  'Cây đa sân vận động, đền Làng Sen/tien ich/images (4).jpg':
    '4647-cay-da-san-van-dong-den-lang-sen__tien-ich__wifi-cong-cong.jpg',
  'Cây đa sân vận động, đền Làng Sen/audio/FDown.vn_Tai_video_Facebook_MP3_f0cb.mp4':
    '4647-cay-da-san-van-dong-den-lang-sen__audio__audio-lang-sen.mp3',
  'Cây đa sân vận động, đền Làng Sen/video/FDown.vn_Tai_video_Facebook_720p (HD)_bc9b.mp4':
    '4647-cay-da-san-van-dong-den-lang-sen__video__video-tham-quan-cay-da-lang-sen.mp4',
  'Khu mộ hoàng thị loan/images (1).jpg':
    '44-khu-mo-ba-hoang-thi-loan__diem-den__khong-gian-tho-mo-ba-hoang-thi-loan.jpg',
  'Khu mộ hoàng thị loan/images (2).jpg':
    '44-khu-mo-ba-hoang-thi-loan__diem-den__loi-bac-thang-len-khu-mo.jpg',
  'Khu mộ hoàng thị loan/images (3).jpg':
    '44-khu-mo-ba-hoang-thi-loan__diem-den__so-do-lo-trinh-tham-quan.jpg',
  'Khu mộ hoàng thị loan/images (4).jpg':
    '44-khu-mo-ba-hoang-thi-loan__diem-den__khu-mo-giua-rung-thong.jpg',
  'Khu mộ hoàng thị loan/images (5).jpg':
    '44-khu-mo-ba-hoang-thi-loan__diem-den__bac-thang-khu-di-tich.jpg',
  'Khu mộ hoàng thị loan/images.jpg':
    '44-khu-mo-ba-hoang-thi-loan__diem-den__nha-don-khach-khu-mo.jpg',
  'Khu mộ hoàng thị loan/danh nhan/images (1).jpg':
    '44-khu-mo-ba-hoang-thi-loan__danh-nhan__ba-hoang-thi-loan-anh-den-trang.jpg',
  'Khu mộ hoàng thị loan/danh nhan/images.jpg':
    '44-khu-mo-ba-hoang-thi-loan__danh-nhan__ba-hoang-thi-loan-chan-dung.jpg',
  'Khu mộ hoàng thị loan/hien vat/images (6).jpg':
    '44-khu-mo-ba-hoang-thi-loan__hien-vat__tuong-voi-trang.jpg',
  'Khu mộ hoàng thị loan/hien vat/images (7).jpg':
    '44-khu-mo-ba-hoang-thi-loan__hien-vat__ban-tho-mo-ba-hoang-thi-loan.jpg',
  'Khu mộ hoàng thị loan/tien ich/images.jpg':
    '44-khu-mo-ba-hoang-thi-loan__tien-ich__bai-do-xe-rong.jpg',
  'Khu mộ hoàng thị loan/tien ich/images (1).jpg':
    '44-khu-mo-ba-hoang-thi-loan__tien-ich__loi-do-xe-duoi-hang-cay.jpg',
  'Khu mộ hoàng thị loan/tien ich/images (2).jpg':
    '44-khu-mo-ba-hoang-thi-loan__tien-ich__chot-bao-ve-bai-do-xe.jpg',
  'Khu mộ hoàng thị loan/tien ich/images (3).jpg':
    '44-khu-mo-ba-hoang-thi-loan__tien-ich__nha-ve-sinh-cong-cong.jpg',
  'Khu mộ hoàng thị loan/audio/YTSave.to_YouTube_Media_93Nd-3KU_Cc_Mộ-mẹ-Bác-Hồ-to-và-đẹp-quá-Mộ-bà-Hoàng-Thị-Loan-trên-đỉnh-núi-Nghệ-An_007_48k.m4a':
    '44-khu-mo-ba-hoang-thi-loan__audio__thuyet-minh-mo-ba-hoang-thi-loan.m4a',
  'Khu mộ hoàng thị loan/video/YTSave.to_YouTube_Media_93Nd-3KU_Cc_Mộ-mẹ-Bác-Hồ-to-và-đẹp-quá-Mộ-bà-Hoàng-Thị-Loan-trên-đỉnh-núi-Nghệ-An_002_720p.mp4':
    '44-khu-mo-ba-hoang-thi-loan__video__video-gioi-thieu-mo-ba-hoang-thi-loan.mp4',
};

const DRIVE_FOLDERS = {
  'diem-den': 'GOOGLE_DRIVE_IMAGES_FOLDER_ID',
  'danh-nhan': 'GOOGLE_DRIVE_FIGURES_FOLDER_ID',
  'hien-vat': 'GOOGLE_DRIVE_ARTIFACTS_FOLDER_ID',
  'tien-ich': 'GOOGLE_DRIVE_AMENITIES_FOLDER_ID',
  audio: 'GOOGLE_DRIVE_AUDIO_FOLDER_ID',
  video: 'GOOGLE_DRIVE_VIDEO_FOLDER_ID',
};

const BASIC_ARTIFACTS = [
  {
    suffix: '__hien-vat__do-dong-trung-bay.jpg',
    code: 'HV-NA-MOI-4647-DO-DONG',
    placeId: 4647,
    placeCode: 'API-VHTTDL-DS-657',
    name: 'Đồ đồng trưng bày tại Cây đa sân vận động, đền Làng Sen',
    category: 'Đồ đồng trưng bày',
  },
  {
    suffix: '__hien-vat__tuong-chu-tich-ho-chi-minh.jpg',
    code: 'HV-NA-MOI-4647-TUONG-HCM',
    placeId: 4647,
    placeCode: 'API-VHTTDL-DS-657',
    name: 'Tượng Chủ tịch Hồ Chí Minh tại Cây đa sân vận động, đền Làng Sen',
    category: 'Tượng',
  },
  {
    suffix: '__hien-vat__ban-tho-mo-ba-hoang-thi-loan.jpg',
    code: 'HV-NA-MOI-44-BAN-THO',
    placeId: 44,
    placeCode: 'NA-DD-01-Z03',
    name: 'Bàn thờ tại khu mộ Bà Hoàng Thị Loan',
    category: 'Đồ thờ',
  },
  {
    suffix: '__hien-vat__tuong-voi-trang.jpg',
    code: 'HV-NA-MOI-44-TUONG-VOI-TRANG',
    placeId: 44,
    placeCode: 'NA-DD-01-Z03',
    name: 'Tượng voi trắng tại khu mộ Bà Hoàng Thị Loan',
    category: 'Tượng voi',
  },
];

const BASIC_AMENITY = {
  code: 'NA-DD-01-Z03-WC01',
  placeCode: 'NA-DD-01-Z03',
  name: 'Nhà vệ sinh công cộng tại Khu mộ Bà Hoàng Thị Loan',
  category: 'Nhà vệ sinh công cộng',
};

const AMENITY_TARGETS = [
  {
    suffix: '__tien-ich__loi-vao-bai-do-xe.jpg',
    code: 'TI-TOP20-4647-OTO',
    placePrefix: '4647-',
  },
  {
    suffix: '__tien-ich__nha-ve-sinh-cong-cong.jpg',
    code: 'TI-TOP20-4647-WC',
    placePrefix: '4647-',
  },
  {
    suffix: '__tien-ich__nha-ve-sinh-wc-mien-phi.jpg',
    code: 'TI-TOP20-4647-WC',
    placePrefix: '4647-',
  },
  {
    suffix: '__tien-ich__wifi-cong-cong.jpg',
    code: 'TI-TOP20-4647-WIFI',
    placePrefix: '4647-',
  },
  {
    suffix: '__tien-ich__bai-do-xe-rong.jpg',
    code: 'NA-DD-01-Z03-AM01',
  },
  {
    suffix: '__tien-ich__chot-bao-ve-bai-do-xe.jpg',
    code: 'NA-DD-01-Z03-AM01',
  },
  {
    suffix: '__tien-ich__loi-do-xe-duoi-hang-cay.jpg',
    code: 'NA-DD-01-Z03-AM01',
  },
  {
    suffix: '__tien-ich__nha-ve-sinh-cong-cong.jpg',
    code: BASIC_AMENITY.code,
    placePrefix: '44-',
  },
];

const FIGURE_PHOTOS = [
  {
    suffix: '__danh-nhan__chu-tich-ho-chi-minh-tuong-can.jpg',
    code: 'DN-HO-CHI-MINH',
    title: 'Tượng bán thân Chủ tịch Hồ Chí Minh',
  },
  {
    suffix: '__danh-nhan__chu-tich-ho-chi-minh-tuong-toan-than.jpg',
    code: 'DN-HO-CHI-MINH',
    title: 'Tượng toàn thân Chủ tịch Hồ Chí Minh',
  },
  {
    suffix: '__danh-nhan__ba-hoang-thi-loan-anh-den-trang.jpg',
    code: 'DN-HOANG-THI-LOAN',
    title: 'Ảnh đen trắng Bà Hoàng Thị Loan',
  },
  {
    suffix: '__danh-nhan__ba-hoang-thi-loan-chan-dung.jpg',
    code: 'DN-HOANG-THI-LOAN',
    title: 'Chân dung Bà Hoàng Thị Loan',
  },
];

function readEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) {
    throw new Error('Không tìm thấy .env ở thư mục gốc dự án.');
  }
  return Object.fromEntries(
    fs
      .readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .filter(
        (line) =>
          line && !line.trimStart().startsWith('#') && line.includes('='),
      )
      .map((line) => {
        const index = line.indexOf('=');
        return [
          line.slice(0, index).trim(),
          line
            .slice(index + 1)
            .trim()
            .replace(/^['"]|['"]$/g, ''),
        ];
      }),
  );
}

function relativePath(filePath) {
  return path.relative(BATCH_DIR, filePath).split(path.sep).join('/');
}

function getCategory(relative) {
  const parts = relative.split('/');
  const subfolder = parts.length > 2 ? parts[1] : '';
  return (
    {
      'danh nhan': 'danh-nhan',
      'hien vat': 'hien-vat',
      'tien ich': 'tien-ich',
      audio: 'audio',
      video: 'video',
    }[subfolder] || 'diem-den'
  );
}

function getMimeType(filePath, category) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.mp4': category === 'audio' ? 'audio/mp4' : 'video/mp4',
    '.webm': category === 'audio' ? 'audio/webm' : 'video/webm',
  };
  const mimeType = types[ext];
  if (!mimeType)
    throw new Error(`Định dạng file chưa được hỗ trợ: ${filePath}`);
  return mimeType;
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return { version: 1, uploaded: {} };
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (manifest.version !== 1 || typeof manifest.uploaded !== 'object') {
    throw new Error(`Manifest không hợp lệ: ${MANIFEST_PATH}`);
  }
  return manifest;
}

function saveManifest(manifest) {
  const tempPath = `${MANIFEST_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(manifest, null, 2), 'utf8');
  fs.renameSync(tempPath, MANIFEST_PATH);
}

function plannedRenames() {
  return Object.entries(ASSET_NAMES).map(([source, name]) => ({
    source: path.join(BATCH_DIR, ...source.split('/')),
    target: path.join(BATCH_DIR, ...source.split('/').slice(0, -1), name),
  }));
}

function prepareFileNames({ dryRun = false } = {}) {
  const renames = plannedRenames();
  const missing = [];
  const conflicts = [];
  let renamed = 0;

  for (const { source, target } of renames) {
    if (!fs.existsSync(source)) {
      if (!fs.existsSync(target)) missing.push(relativePath(source));
      continue;
    }
    if (fs.existsSync(target)) {
      conflicts.push(relativePath(target));
      continue;
    }
    if (!dryRun) fs.renameSync(source, target);
    renamed++;
  }

  if (missing.length || conflicts.length) {
    const details = [
      ...missing.map((file) => `Thiếu file nguồn: ${file}`),
      ...conflicts.map((file) => `Tên đích đã tồn tại: ${file}`),
    ];
    throw new Error(details.join('\n'));
  }
  return renamed;
}

async function collectAssets() {
  const assets = [];
  for (const place of PLACES) {
    const placeDir = path.join(BATCH_DIR, place.folder);
    if (!fs.existsSync(placeDir))
      throw new Error(`Không tìm thấy thư mục: ${place.folder}`);

    async function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const filePath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(filePath);
          continue;
        }
        if (!entry.isFile()) continue;

        const relative = relativePath(filePath);
        const category = getCategory(relative);
        const envKey = DRIVE_FOLDERS[category];
        const name = path.basename(filePath);
        if (!name.startsWith(`${place.prefix}__${category}__`)) {
          throw new Error(
            `Tên file chưa gắn đúng điểm đến/nhóm nội dung: ${relative}`,
          );
        }
        assets.push({
          path: filePath,
          relative,
          category,
          envKey,
          name,
          mimeType: getMimeType(filePath, category),
          hash: await sha256File(filePath),
        });
      }
    }

    await walk(placeDir);
  }
  if (assets.length !== Object.keys(ASSET_NAMES).length) {
    throw new Error(
      `Số file không khớp danh sách đã kiểm duyệt: tìm thấy ${assets.length}, ` +
        `danh sách có ${Object.keys(ASSET_NAMES).length}.`,
    );
  }
  return assets.sort((a, b) => a.relative.localeCompare(b.relative));
}

function createDriveClient(env) {
  const required = [
    'GOOGLE_OAUTH_CLIENT_ID',
    'GOOGLE_OAUTH_CLIENT_SECRET',
    'GOOGLE_OAUTH_REFRESH_TOKEN',
    ...new Set(Object.values(DRIVE_FOLDERS)),
  ];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Thiếu cấu hình trong .env: ${missing.join(', ')}`);
  }

  const auth = new google.auth.OAuth2(
    env.GOOGLE_OAUTH_CLIENT_ID,
    env.GOOGLE_OAUTH_CLIENT_SECRET,
  );
  auth.setCredentials({ refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN });
  return google.drive({ version: 'v3', auth });
}

function escapeDriveQuery(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function findExistingDriveFile(drive, name, folderId) {
  const query =
    `'${escapeDriveQuery(folderId)}' in parents and ` +
    `name = '${escapeDriveQuery(name)}' and trashed = false`;
  const result = await drive.files.list({
    q: query,
    pageSize: 10,
    fields: 'files(id,name)',
  });
  const files = result.data.files || [];
  if (files.length > 1) {
    throw new Error(
      `Có nhiều file trùng tên trên Drive: ${name}; cần xử lý thủ công.`,
    );
  }
  return files[0] || null;
}

async function uploadAsset(drive, asset, folderId, existing) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const media = {
        mimeType: asset.mimeType,
        body: fs.createReadStream(asset.path),
      };
      if (existing) {
        const result = await drive.files.update({
          fileId: existing.id,
          requestBody: { name: asset.name },
          media,
          fields: 'id,name,mimeType,size',
        });
        return result.data;
      }
      const result = await drive.files.create({
        requestBody: { name: asset.name, parents: [folderId] },
        media,
        fields: 'id,name,mimeType,size',
      });
      return result.data;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 800));
    }
  }
  throw new Error(`Không tải được file: ${asset.name}`);
}

async function uploadAll(assets, env) {
  const drive = createDriveClient(env);
  const manifest = loadManifest();
  let uploaded = 0;
  let skipped = 0;

  for (const asset of assets) {
    const folderId = env[asset.envKey];
    const prior = manifest.uploaded[asset.relative];
    if (prior?.sha256 === asset.hash && prior.folderId === folderId) {
      console.log(`[Bỏ qua] ${asset.name} (nội dung không đổi)`);
      skipped++;
      continue;
    }

    const existing = prior?.id
      ? { id: prior.id }
      : await findExistingDriveFile(drive, asset.name, folderId);
    const result = await uploadAsset(drive, asset, folderId, existing);
    if (!result.id)
      throw new Error(`Drive không trả về mã file: ${asset.name}`);

    manifest.uploaded[asset.relative] = {
      id: result.id,
      name: result.name,
      category: asset.category,
      folderId,
      mimeType: result.mimeType || asset.mimeType,
      size: Number(result.size) || fs.statSync(asset.path).size,
      sha256: asset.hash,
      uploadedAt: new Date().toISOString(),
    };
    saveManifest(manifest);
    console.log(`[Đã tải] ${asset.name}`);
    uploaded++;
  }
  console.log(
    `Hoàn tất: ${uploaded} tải lên/cập nhật, ${skipped} file không đổi.`,
  );
  await syncDatabase(assets, env, manifest);
}

function findAsset(assets, suffix, placePrefix = '') {
  const matches = assets.filter(
    (asset) =>
      asset.name.endsWith(suffix) &&
      (!placePrefix || asset.name.startsWith(placePrefix)),
  );
  if (matches.length !== 1) {
    throw new Error(
      `Không xác định duy nhất được file cho dữ liệu CSDL: ${suffix}`,
    );
  }
  return matches[0];
}

function getAssetPlace(asset) {
  const folder = asset.relative.split('/')[0];
  const place = PLACES.find((candidate) => candidate.folder === folder);
  if (!place) {
    throw new Error(`Không xác định được địa điểm của file: ${asset.relative}`);
  }
  return place;
}

function createDatabaseMediaRows(assets, manifest) {
  const orderByTarget = new Map();
  return assets.map((asset) => {
    const place = getAssetPlace(asset);
    const upload = manifest.uploaded[asset.relative];
    if (!upload?.id) {
      throw new Error(
        `Thiếu mã Google Drive trong manifest: ${asset.relative}`,
      );
    }
    const url = `/api/media/drive/${encodeURIComponent(upload.id)}`;
    let targetCode = place.code;
    let objectType = 'thuc_the_diem_den';
    let title = asset.name;
    let mediaType =
      asset.category === 'audio'
        ? 'audio'
        : asset.category === 'video'
          ? 'video'
          : 'image';
    let displayOrder = 1;

    if (asset.category === 'danh-nhan') {
      const photo = FIGURE_PHOTOS.find((candidate) =>
        asset.name.endsWith(candidate.suffix),
      );
      if (!photo) {
        throw new Error(`Chưa gán được ảnh danh nhân: ${asset.name}`);
      }
      targetCode = photo.code;
      objectType = 'danh_nhan';
      title = photo.title;
      const key = `${objectType}:${targetCode}`;
      displayOrder = orderByTarget.get(key) || 0;
      orderByTarget.set(key, displayOrder + 1);
    } else if (asset.category === 'hien-vat') {
      const artifact = BASIC_ARTIFACTS.find((candidate) =>
        asset.name.endsWith(candidate.suffix),
      );
      if (!artifact) {
        throw new Error(`Chưa gán được ảnh hiện vật: ${asset.name}`);
      }
      targetCode = artifact.code;
      objectType = 'hien_vat';
      title = artifact.name;
      displayOrder = 0;
    } else if (asset.category === 'tien-ich') {
      const amenity = AMENITY_TARGETS.find(
        (candidate) =>
          asset.name.endsWith(candidate.suffix) &&
          (!candidate.placePrefix ||
            asset.name.startsWith(candidate.placePrefix)),
      );
      if (!amenity) {
        throw new Error(`Chưa gán được ảnh tiện ích: ${asset.name}`);
      }
      targetCode = amenity.code;
      objectType = 'tien_ich';
      const key = `${objectType}:${targetCode}`;
      displayOrder = orderByTarget.get(key) || 0;
      orderByTarget.set(key, displayOrder + 1);
    } else if (asset.category === 'diem-den') {
      const key = `${objectType}:${targetCode}`;
      displayOrder = 100 + (orderByTarget.get(key) || 0);
      orderByTarget.set(key, displayOrder - 99);
      const stem = asset.name
        .replace(`${place.prefix}__${asset.category}__`, '')
        .replace(/\.[^.]+$/u, '')
        .replaceAll('-', ' ');
      title = `${place.folder}: ${stem}`;
    } else if (asset.category === 'audio') {
      title = `Thuyết minh: ${place.folder}`;
    } else if (asset.category === 'video') {
      title = `Video giới thiệu: ${place.folder}`;
    } else {
      throw new Error(`Nhóm nội dung chưa được hỗ trợ: ${asset.category}`);
    }

    return {
      asset,
      place,
      targetCode,
      objectType,
      mediaType,
      title,
      url,
      displayOrder,
    };
  });
}

async function syncDatabase(assets, env, manifest) {
  if (!env.DB_PASSWORD) {
    throw new Error('Thiếu cấu hình DB_PASSWORD trong .env để cập nhật CSDL.');
  }
  const schema = env.TEST_DB_SCHEMA || 'public';
  if (!/^[A-Za-z_][A-Za-z0-9_$]*$/u.test(schema)) {
    throw new Error('Tên schema CSDL không hợp lệ.');
  }
  const quote = (identifier) => `"${identifier.replaceAll('"', '""')}"`;
  const table = (name) => `${quote(schema)}.${quote(name)}`;
  const mediaRows = createDatabaseMediaRows(assets, manifest);
  const artifactRows = BASIC_ARTIFACTS.map((artifact) => ({
    ...artifact,
    asset: findAsset(assets, artifact.suffix),
  }));
  const amenityPhotoRows = AMENITY_TARGETS.map((amenity) => ({
    ...amenity,
    asset: findAsset(assets, amenity.suffix, amenity.placePrefix || ''),
  }));
  const figureCodes = [...new Set(FIGURE_PHOTOS.map((photo) => photo.code))];
  const pool = new Pool({
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT) || 5432,
    user: env.DB_USERNAME || 'postgres',
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE || 'du_lich_na',
  });
  const client = await pool.connect();
  let insertedMedia = 0;
  let databaseStep = 'kết nối';

  try {
    await client.query('BEGIN');
    for (const place of PLACES) {
      databaseStep = `kiểm tra địa điểm ${place.code}`;
      const result = await client.query(
        `SELECT 1 FROM ${table('thuc_the_diem_den')}
         WHERE id = $1 AND ma_thuc_the = $2`,
        [place.id, place.code],
      );
      if (!result.rows[0]) {
        throw new Error(`Không tìm thấy địa điểm trong CSDL: ${place.folder}`);
      }
    }

    databaseStep = 'kiểm tra hồ sơ danh nhân';
    const existingFigures = await client.query(
      `SELECT ma_danh_nhan FROM ${table('danh_nhan')}
       WHERE ma_danh_nhan = ANY($1::text[])`,
      [figureCodes],
    );
    const existingFigureCodes = new Set(
      existingFigures.rows.map((row) => row.ma_danh_nhan),
    );
    const missingFigures = figureCodes.filter(
      (code) => !existingFigureCodes.has(code),
    );
    if (missingFigures.length) {
      throw new Error(
        `Thiếu hồ sơ danh nhân cần gắn media: ${missingFigures.join(', ')}`,
      );
    }

    for (const artifact of artifactRows) {
      databaseStep = `ghi hiện vật ${artifact.code}`;
      const url = `/api/media/drive/${encodeURIComponent(
        manifest.uploaded[artifact.asset.relative].id,
      )}`;
      const result = await client.query(
        `INSERT INTO ${table('hien_vat')} (
           ma_hien_vat, ma_thuc_the, ten_hien_vat, loai_hien_vat, anh,
           ngay_tao, ngay_cap_nhat
         ) VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
         ON CONFLICT (ma_hien_vat) DO UPDATE
           SET anh = EXCLUDED.anh, ngay_cap_nhat = NOW()
           WHERE ${table('hien_vat')}.ma_thuc_the = EXCLUDED.ma_thuc_the
         RETURNING ma_hien_vat`,
        [
          artifact.code,
          artifact.placeCode,
          artifact.name,
          artifact.category,
          url,
        ],
      );
      if (!result.rows[0]) {
        throw new Error(
          `Mã hiện vật ${artifact.code} đang thuộc địa điểm khác; không tự ghi đè.`,
        );
      }
    }

    databaseStep = `ghi tiện ích ${BASIC_AMENITY.code}`;
    await client.query(
      `INSERT INTO ${table('tien_ich')} (
         ma_tien_ich, ma_thuc_the, ten_tien_ich, loai_hinh_tien_ich,
         muc_do_tin_cay, ngay_khao_sat, ngay_cap_nhat_gan_nhat,
         created_at, updated_at
       ) VALUES ($1, $2, $3, $4, 'Cao', CURRENT_DATE, CURRENT_DATE, NOW(), NOW())
       ON CONFLICT (ma_tien_ich) DO NOTHING`,
      [
        BASIC_AMENITY.code,
        BASIC_AMENITY.placeCode,
        BASIC_AMENITY.name,
        BASIC_AMENITY.category,
      ],
    );
    databaseStep = `kiểm tra tiện ích ${BASIC_AMENITY.code}`;
    const newAmenity = await client.query(
      `SELECT ma_thuc_the FROM ${table('tien_ich')}
       WHERE ma_tien_ich = $1`,
      [BASIC_AMENITY.code],
    );
    if (newAmenity.rows[0]?.ma_thuc_the !== BASIC_AMENITY.placeCode) {
      throw new Error(
        `Mã tiện ích ${BASIC_AMENITY.code} đang thuộc địa điểm khác; không tự ghi đè.`,
      );
    }
    databaseStep = `tạo chi tiết tiện ích ${BASIC_AMENITY.code}`;
    await client.query(
      `INSERT INTO ${table('chi_tiet_tien_ich')} (
         ma_tien_ich, created_at, updated_at
       ) VALUES ($1, NOW(), NOW())
       ON CONFLICT (ma_tien_ich) DO NOTHING`,
      [BASIC_AMENITY.code],
    );
    databaseStep = 'cập nhật ghi chú bãi đỗ xe';
    await client.query(
      `UPDATE ${table('tien_ich')}
       SET ghi_chu_dac_biet = COALESCE(
             NULLIF(BTRIM(ghi_chu_dac_biet), ''),
             'Bộ ảnh ghi nhận bãi đỗ xe rộng, có chốt bảo vệ và lối đi dưới hàng cây.'
           ),
           updated_at = NOW()
       WHERE ma_tien_ich = 'NA-DD-01-Z03-AM01'
         AND ma_thuc_the = 'NA-DD-01-Z03'`,
    );

    for (const row of mediaRows) {
      databaseStep = `liên kết media ${row.asset.name}`;
      const isImage = row.mediaType === 'image';
      const existing = await client.query(
        `SELECT id FROM ${table('media')}
         WHERE ma_thuc_the = $1
           AND doi_tuong_loai = $2
           AND duong_dan_file = $3
         LIMIT 1`,
        [row.targetCode, row.objectType, row.url],
      );
      if (existing.rows[0]) continue;
      const result = await client.query(
        `INSERT INTO ${table('media')} (
           ma_thuc_the, doi_tuong_loai, loai_media, tieu_de,
           duong_dan_file, thumbnail, mo_ta, thu_tu_hien_thi,
           anh_360, trang_thai, ngay_tao
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE, TRUE, NOW())`,
        [
          row.targetCode,
          row.objectType,
          row.mediaType,
          row.title,
          row.url,
          isImage ? row.url : null,
          row.asset.relative,
          row.displayOrder,
        ],
      );
      insertedMedia += result.rowCount || 0;
    }

    for (const figure of FIGURE_PHOTOS) {
      databaseStep = `cập nhật ảnh danh nhân ${figure.code}`;
      const asset = findAsset(assets, figure.suffix);
      const url = `/api/media/drive/${encodeURIComponent(
        manifest.uploaded[asset.relative].id,
      )}`;
      await client.query(
        `UPDATE ${table('chi_tiet_danh_nhan')}
         SET logo = $2
         WHERE ma_danh_nhan = $1 AND NULLIF(BTRIM(logo), '') IS NULL`,
        [figure.code, url],
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Lỗi tại bước CSDL "${databaseStep}": ${message}`, {
      cause: error,
    });
  } finally {
    client.release();
    await pool.end();
  }

  console.log(
    `CSDL: đã đồng bộ ${insertedMedia} media mới; ${artifactRows.length} hồ sơ hiện vật và 1 tiện ích cơ bản đã được kiểm tra/tạo.`,
  );
}

async function main() {
  const mode = process.argv[2];
  if (!['--prepare-only', '--dry-run', '--upload'].includes(mode)) {
    throw new Error(
      'Cách dùng: node scripts/nap-media-moi.mjs --prepare-only | --dry-run | --upload',
    );
  }

  if (mode === '--prepare-only') {
    const renamed = prepareFileNames();
    console.log(`Đã đặt tên ${renamed} file theo địa điểm và nhóm nội dung.`);
    return;
  }

  if (mode === '--upload') {
    const renamed = prepareFileNames();
    if (renamed) console.log(`Đã chuẩn hóa tên ${renamed} file trước khi tải.`);
  }

  const assets = await collectAssets();
  if (mode === '--dry-run') {
    for (const asset of assets) {
      console.log(
        `[${asset.category}] ${asset.name} -> .env:${asset.envKey} (${asset.mimeType})`,
      );
    }
    console.log(
      `Kiểm tra xong ${assets.length} file; chưa kết nối hoặc tải lên Drive.`,
    );
    return;
  }

  const env = readEnv();
  await uploadAll(assets, env);
}

main().catch((error) => {
  console.error(`Lỗi nạp media: ${error.message}`);
  process.exitCode = 1;
});
