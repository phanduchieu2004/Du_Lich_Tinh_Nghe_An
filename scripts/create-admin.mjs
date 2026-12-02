import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { promisify } from 'node:util';
import { Pool } from 'pg';

if (existsSync('.env')) loadEnvFile('.env');

const scrypt = promisify(scryptCallback);
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
  throw new Error('Hãy đặt ADMIN_EMAIL thành một địa chỉ email hợp lệ.');
}
if (!password || password.length < 12 || password.length > 128) {
  throw new Error('ADMIN_PASSWORD phải có từ 12 đến 128 ký tự.');
}
if (!process.env.DB_PASSWORD) {
  throw new Error('Hãy cấu hình DB_PASSWORD trước khi tạo tài khoản admin.');
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE || 'du_lich_na',
});

try {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  const passwordHash = `scrypt$${salt.toString('base64url')}$${Buffer.from(derivedKey).toString('base64url')}`;
  await pool.query(
    `INSERT INTO public.admin_accounts (email, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING`,
    [email, passwordHash],
  );
  await pool.query('DELETE FROM public.admin_sessions WHERE expires_at <= NOW()');
  const result = await pool.query(
    'SELECT id FROM public.admin_accounts WHERE email = $1',
    [email],
  );
  console.log(
    result.rowCount === 1
      ? 'Tài khoản admin sẵn sàng.'
      : 'Không tạo được tài khoản admin.',
  );
} finally {
  await pool.end();
}
