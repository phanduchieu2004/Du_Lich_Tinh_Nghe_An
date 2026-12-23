import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { Pool } from 'pg';

if (existsSync('.env')) loadEnvFile('.env');
if (!process.env.DB_PASSWORD) {
  throw new Error('Hãy cấu hình DB_PASSWORD để đọc cấu trúc CSDL.');
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE || 'du_lich_na',
});

const tableOverrides = {
  admin_accounts: {
    vi: 'Tài khoản quản trị',
    en: 'Administrator accounts',
    lo: 'ບັນຊີຜູ້ດູແລ',
  },
  admin_sessions: {
    vi: 'Phiên đăng nhập quản trị',
    en: 'Administrator sessions',
    lo: 'ເຊສຊັນຜູ້ດູແລ',
  },
  anh_luot_tham_quan: {
    vi: 'Ảnh lượt tham quan',
    en: 'Visit images',
    lo: 'ຮູບພາບການຢ້ຽມຊົມ',
  },
  area_manager_accounts: {
    vi: 'Tài khoản quản lý khu vực',
    en: 'Area manager accounts',
    lo: 'ບັນຊີຜູ້ຈັດການເຂດ',
  },
  area_manager_content_proposals: {
    vi: 'Đề xuất nội dung của quản lý khu vực',
    en: 'Area manager content proposals',
    lo: 'ຂໍ້ສະເໜີເນື້ອຫາຈາກຜູ້ຈັດການເຂດ',
  },
  area_manager_content_requests: {
    vi: 'Yêu cầu nội dung của quản lý khu vực',
    en: 'Area manager content requests',
    lo: 'ຄຳຮ້ອງຂໍເນື້ອຫາຈາກຜູ້ຈັດການເຂດ',
  },
  area_manager_sessions: {
    vi: 'Phiên đăng nhập quản lý khu vực',
    en: 'Area manager sessions',
    lo: 'ເຊສຊັນຜູ້ຈັດການເຂດ',
  },
  bao_ton: {
    vi: 'Bảo tồn',
    en: 'Conservation',
    lo: 'ການອະນຸລັກ',
  },
  binh_luan_diem_den: {
    vi: 'Bình luận điểm đến',
    en: 'Destination comments',
    lo: 'ຄຳເຫັນສະຖານທີ່ທ່ອງທ່ຽວ',
  },
  cam_nang_dien_tu: {
    vi: 'Cẩm nang điện tử',
    en: 'Digital handbook',
    lo: 'ຄູ່ມືດິຈິຕອນ',
  },
  du_lieu_han_nom: {
    vi: 'Dữ liệu Hán Nôm',
    en: 'Han Nom data',
    lo: 'ຂໍ້ມູນຮັນນົມ',
  },
  luot_tham_quan: {
    vi: 'Lượt tham quan',
    en: 'Visits',
    lo: 'ຈຳນວນການຢ້ຽມຊົມ',
  },
  media: {
    vi: 'Thư viện đa phương tiện',
    en: 'Media library',
    lo: 'ຄັງສື່ມັນຕິມີເດຍ',
  },
  media_360_hotspots: {
    vi: 'Điểm tương tác media 360°',
    en: '360° media hotspots',
    lo: 'ຈຸດໂຕ້ຕອບສື່ 360°',
  },
  media_feature_items: {
    vi: 'Mục thư viện nổi bật',
    en: 'Featured media items',
    lo: 'ລາຍການສື່ແນະນຳ',
  },
  media_feature_settings: {
    vi: 'Cấu hình thư viện nổi bật',
    en: 'Featured media settings',
    lo: 'ການຕັ້ງຄ່າສື່ແນະນຳ',
  },
  noi_dung_thuc_the: {
    vi: 'Nội dung thực thể',
    en: 'Entity content',
    lo: 'ເນື້ອຫາຂອງວັດຖຸ',
  },
  site_ui_pages: {
    vi: 'Danh mục trang giao diện',
    en: 'Interface page catalog',
    lo: 'ລາຍການໜ້າຈໍຜູ້ໃຊ້',
  },
  site_ui_translation_pages: {
    vi: 'Liên kết bản dịch và trang',
    en: 'Translation-to-page links',
    lo: 'ລິ້ງຄຳແປກັບໜ້າຈໍ',
  },
  site_ui_translations: {
    vi: 'Bản dịch giao diện',
    en: 'Interface translations',
    lo: 'ຄຳແປສ່ວນຕິດຕໍ່',
  },
  tuong_tac_diem_den: {
    vi: 'Tương tác điểm đến',
    en: 'Destination interactions',
    lo: 'ການໂຕ້ຕອບກັບສະຖານທີ່',
  },
  user_sessions: {
    vi: 'Phiên đăng nhập người dùng',
    en: 'User sessions',
    lo: 'ເຊສຊັນຜູ້ໃຊ້',
  },
  users: {
    vi: 'Người dùng',
    en: 'Users',
    lo: 'ຜູ້ໃຊ້',
  },
};

try {
  const source = readFileSync(
    new URL('../src/public/js/quan-tri-co-so-du-lieu.js', import.meta.url),
    'utf8',
  );
  const definitionsStart = source.indexOf('const databaseState =');
  const constantsEnd = source.indexOf(
    '\nfunction setDatabaseNotice',
    definitionsStart,
  );
  const columnStart = source.indexOf(
    '\nfunction databaseColumnLabel',
    constantsEnd,
  );
  const columnEnd = source.indexOf('\nfunction databaseCellText', columnStart);
  if (
    [definitionsStart, constantsEnd, columnStart, columnEnd].some(
      (index) => index < 0,
    )
  ) {
    throw new Error('Không tìm thấy quy tắc nhãn bảng và cột CSDL hiện tại.');
  }

  const labelDefinitions =
    source.slice(definitionsStart, constantsEnd) +
    source.slice(columnStart, columnEnd);
  const createLabelFunctions = new Function(
    'language',
    `const window = { siteLanguage: language }; ${labelDefinitions}; databaseState.language = language; return { databaseTableLabel, databaseColumnLabel };`,
  );
  const labelFunctions = Object.fromEntries(
    ['vi', 'en', 'lo'].map((language) => [
      language,
      createLabelFunctions(language),
    ]),
  );
  const schema = await pool.query(
    `SELECT table_name AS "tableName", column_name AS "columnName"
     FROM information_schema.columns
     WHERE table_schema = 'public'
     ORDER BY table_name, ordinal_position`,
  );
  const tables = [...new Set(schema.rows.map(({ tableName }) => tableName))];
  const columns = [...new Set(schema.rows.map(({ columnName }) => columnName))];
  const entries = [];

  for (const table of tables) {
    entries.push({
      translation_key: `key:admin.database.table.${table}`,
      element_type: 'text',
      vi:
        tableOverrides[table]?.vi ||
        labelFunctions.vi.databaseTableLabel(table),
      en:
        tableOverrides[table]?.en ||
        labelFunctions.en.databaseTableLabel(table),
      lo:
        tableOverrides[table]?.lo ||
        labelFunctions.lo.databaseTableLabel(table),
      page_key: 'admin',
    });
  }

  for (const column of columns) {
    entries.push({
      translation_key: `key:admin.database.column.${column}`,
      element_type: 'text',
      vi: labelFunctions.vi.databaseColumnLabel(column),
      en: labelFunctions.en.databaseColumnLabel(column),
      lo: labelFunctions.lo.databaseColumnLabel(column),
      page_key: 'admin',
    });
  }

  writeFileSync(
    new URL('../database/seeds/trang-giao-dien-co-so-du-lieu-nhan.json', import.meta.url),
    `${JSON.stringify(entries, null, 2)}\n`,
    'utf8',
  );
  console.log(
    `Đã tạo ${entries.length} nhãn cho ${tables.length} bảng và ${columns.length} cột.`,
  );
} finally {
  await pool.end();
}
