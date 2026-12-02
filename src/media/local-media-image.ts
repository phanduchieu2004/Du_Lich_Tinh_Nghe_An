import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const MEDIA_FILES_PREFIX = '/media-files/';
const IMAGE_MIME_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

export function localMediaImageDirectory(configuredDirectory?: string): string {
  return resolve(
    configuredDirectory?.trim() ||
      join(process.cwd(), 'database', 'media', 'images'),
  );
}

export function localMediaRootDirectory(configuredDirectory?: string): string {
  return resolve(
    configuredDirectory?.trim() || join(process.cwd(), 'database', 'media'),
  );
}

export function resolveLocalMediaImage(
  value: string,
  imageDirectory: string,
): { path: string; mimeType: string } | null {
  if (
    !value.startsWith(MEDIA_FILES_PREFIX) ||
    value.includes('\\') ||
    value.includes('?') ||
    value.includes('#')
  ) {
    return null;
  }

  let segments: string[];
  try {
    segments = value
      .slice(MEDIA_FILES_PREFIX.length)
      .split('/')
      .map((segment) => decodeURIComponent(segment));
  } catch {
    return null;
  }

  if (
    segments.length === 0 ||
    segments.some(
      (segment) =>
        !segment ||
        segment === '.' ||
        segment === '..' ||
        segment.includes('/') ||
        segment.includes('\\') ||
        segment.includes('\0'),
    )
  ) {
    return null;
  }

  const root = resolve(imageDirectory);
  const path = resolve(root, ...segments);
  const relativePath = relative(root, path);
  if (
    !relativePath ||
    relativePath === '..' ||
    relativePath.startsWith(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    return null;
  }

  const mimeType = IMAGE_MIME_TYPES[extname(path).toLowerCase()];
  return mimeType ? { path, mimeType } : null;
}

export function resolveLocalMedia360Image(
  value: string,
  imageDirectory: string,
): { path: string; mimeType: string } | null {
  const prefix = '/media-files/images360/';
  if (!value.startsWith(prefix)) return null;
  return resolveLocalMediaImage(
    `/media-files/${value.slice(prefix.length)}`,
    imageDirectory,
  );
}

export function localMediaByteRange(
  range: string | undefined,
  size: number,
): { start: number; end: number } | null {
  if (!range || size < 1) return null;
  const match = /^bytes=(\d*)-(\d*)$/iu.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return null;

  let start: number;
  let end: number;
  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength < 1) return null;
    start = Math.max(size - suffixLength, 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : size - 1;
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      start >= size ||
      end < start
    ) {
      return null;
    }
    end = Math.min(end, size - 1);
  }
  return { start, end };
}
