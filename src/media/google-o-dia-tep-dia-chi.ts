import { BadRequestException } from '@nestjs/common';

const LOCAL_ORIGIN = 'https://du-lich.local';
const DRIVE_FILE_ID = /^[A-Za-z0-9_-]{10,200}$/u;

export function googleDriveFileId(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value, LOCAL_ORIGIN);
  } catch {
    return null;
  }

  if (url.origin === LOCAL_ORIGIN) {
    const proxyMatch = /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u.exec(
      url.pathname,
    );
    return proxyMatch?.[1] ?? null;
  }
  if (url.hostname !== 'drive.google.com') return null;
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new BadRequestException('Link Google Drive không hợp lệ.');
  }
  if (url.pathname.includes('/folders/')) {
    throw new BadRequestException(
      'Đây là link thư mục Drive. Hãy dán link chia sẻ của một tệp trong thư mục.',
    );
  }

  const pathId = url.pathname.match(/(?:^|\/)file\/d\/([A-Za-z0-9_-]+)/u)?.[1];
  const fileId = pathId ?? url.searchParams.get('id');
  if (!fileId || !DRIVE_FILE_ID.test(fileId)) {
    throw new BadRequestException(
      'Link Drive chưa trỏ tới một tệp media hợp lệ.',
    );
  }
  return fileId;
}

export function googleDriveProxyUrl(fileId: string): string {
  return `/api/media/drive/${encodeURIComponent(fileId)}`;
}
