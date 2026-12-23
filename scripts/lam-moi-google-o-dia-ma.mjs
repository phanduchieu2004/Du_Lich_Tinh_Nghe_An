import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from 'node:process';
import { google } from 'googleapis';

const projectDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(projectDirectory, '.env');
const redirectUri = 'http://localhost:53682/oauth2callback';
const driveScope = 'https://www.googleapis.com/auth/drive';
const callbackPath = '/oauth2callback';
const port = 53682;

if (!existsSync(envPath)) {
  throw new Error('Không tìm thấy tệp .env trong thư mục dự án.');
}

loadEnvFile(envPath);

const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  throw new Error(
    'Hãy cấu hình GOOGLE_OAUTH_CLIENT_ID và GOOGLE_OAUTH_CLIENT_SECRET trong .env.',
  );
}

const oauth = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
const state = randomBytes(32).toString('base64url');
const authorizationUrl = oauth.generateAuthUrl({
  access_type: 'offline',
  include_granted_scopes: true,
  prompt: 'consent select_account',
  scope: [driveScope],
  state,
});
const server = createServer((request, response) => {
  const callbackUrl = new URL(request.url ?? '/', redirectUri);
  if (callbackUrl.pathname !== callbackPath) {
    response.writeHead(404);
    response.end('Not found.');
    return;
  }

  const returnedState = callbackUrl.searchParams.get('state') ?? '';
  const expectedState = Buffer.from(state);
  const actualState = Buffer.from(returnedState);
  if (
    actualState.length !== expectedState.length ||
    !timingSafeEqual(actualState, expectedState)
  ) {
    response.writeHead(400, { 'Cache-Control': 'no-store' });
    response.end('Invalid OAuth state. You can close this tab.');
    return;
  }

  const authorizationError = callbackUrl.searchParams.get('error');
  if (authorizationError) {
    response.writeHead(400, { 'Cache-Control': 'no-store' });
    response.end('Google authorization was not completed. You can close this tab.');
    finish(new Error(`Google authorization failed: ${authorizationError}`));
    return;
  }

  const code = callbackUrl.searchParams.get('code');
  if (!code) {
    response.writeHead(400, { 'Cache-Control': 'no-store' });
    response.end('Google did not return an authorization code.');
    finish(new Error('Google did not return an authorization code.'));
    return;
  }

  response.writeHead(200, {
    'Cache-Control': 'no-store',
    'Content-Type': 'text/plain; charset=utf-8',
  });
  response.end('Authorization received. You can close this tab.');
  finish(undefined, code);
});

let settled = false;
let timeout;
let resolveAuthorization;
let rejectAuthorization;
const authorizationCode = new Promise((resolve, reject) => {
  resolveAuthorization = resolve;
  rejectAuthorization = reject;
});

function finish(error, code) {
  if (settled) return;
  settled = true;
  clearTimeout(timeout);
  if (server.listening) server.close();
  if (error) rejectAuthorization(error);
  else resolveAuthorization(code);
}

server.once('error', finish);
server.listen(port, '127.0.0.1', () => {
  timeout = setTimeout(
    () => finish(new Error('Xác thực hết thời gian chờ sau 5 phút.')),
    5 * 60 * 1000,
  );
  console.log(
    `Mở liên kết sau, đăng nhập đúng tài khoản Google sở hữu các thư mục Drive rồi chấp thuận quyền:\n${authorizationUrl}`,
  );
  console.log(
    `Đảm bảo OAuth client đã khai báo redirect URI: ${redirectUri}`,
  );
});

const code = await authorizationCode;
const { tokens } = await oauth.getToken(code);
if (!tokens.refresh_token) {
  throw new Error(
    'Google không trả refresh token. Hãy thu hồi quyền ứng dụng cũ trong tài khoản Google rồi chạy lại lệnh.',
  );
}

const envContents = await readFile(envPath, 'utf8');
const newline = envContents.includes('\r\n') ? '\r\n' : '\n';
const envLines = envContents.split(/\r?\n/u);
const tokenLines = envLines.filter((line) =>
  line.startsWith('GOOGLE_OAUTH_REFRESH_TOKEN='),
);
if (tokenLines.length !== 1) {
  throw new Error(
    'Tệp .env phải có đúng một dòng GOOGLE_OAUTH_REFRESH_TOKEN để cập nhật.',
  );
}

const updatedEnv = envLines
  .map((line) =>
    line.startsWith('GOOGLE_OAUTH_REFRESH_TOKEN=')
      ? `GOOGLE_OAUTH_REFRESH_TOKEN=${tokens.refresh_token}`
      : line,
  )
  .join(newline);
await writeFile(envPath, updatedEnv, 'utf8');
console.log('Đã cập nhật refresh token trong .env. Không chia sẻ tệp này.');
