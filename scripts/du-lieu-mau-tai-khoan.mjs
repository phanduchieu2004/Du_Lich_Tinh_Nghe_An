import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { promisify } from 'node:util';
import { Pool } from 'pg';

if (existsSync('.env')) loadEnvFile('.env');
if (process.env.NODE_ENV === 'production') {
  throw new Error('Không cho phép tạo tài khoản mẫu trong môi trường production.');
}
if (!process.env.DB_PASSWORD) {
  throw new Error('Hãy cấu hình DB_PASSWORD trước khi tạo tài khoản mẫu.');
}

const scrypt = promisify(scryptCallback);
const DEMO_PASSWORD = '1';
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE || 'du_lich_na',
});

async function createSampleAccount(client, table, fields, values, password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  const passwordHash = `scrypt$${salt.toString('base64url')}$${Buffer.from(derivedKey).toString('base64url')}`;
  const result = await client.query(
    `INSERT INTO public.${table} (${fields.join(', ')}, password_hash)
     VALUES (${values.map((_, index) => `$${index + 1}`).join(', ')}, $${values.length + 1})
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash`,
    [...values, passwordHash],
  );
  return result.rowCount === 1;
}

try {
  const client = await pool.connect();
  const created = [];
  try {
    await client.query('BEGIN');
    if (
      await createSampleAccount(
        client,
        'admin_accounts',
        ['email'],
        ['demo.admin@dulich.local'],
        DEMO_PASSWORD,
      )
    ) {
      created.push({
        label: 'Cổng quản trị (/admin/login)',
        email: 'demo.admin@dulich.local',
        password: DEMO_PASSWORD,
      });
    }

    if (
      await createSampleAccount(
        client,
        'users',
        ['full_name', 'email', 'is_active'],
        ['Tài khoản người dùng mẫu', 'demo.user@dulich.local', true],
        DEMO_PASSWORD,
      )
    ) {
      created.push({
        label: 'Cổng người dùng (/dang-nhap)',
        email: 'demo.user@dulich.local',
        password: DEMO_PASSWORD,
      });
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  if (created.length === 0) {
    console.log(
      'Không cập nhật được tài khoản mẫu.',
    );
  } else {
    console.log('Đã tạo/cập nhật tài khoản mẫu. Chỉ dùng trong môi trường phát triển:');
    for (const account of created) {
      console.log(`${account.label}\n  Email: ${account.email}\n  Mật khẩu: ${account.password}`);
    }
  }
} finally {
  await pool.end();
}
