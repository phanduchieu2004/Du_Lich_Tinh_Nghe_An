import { join, resolve } from 'node:path';

export function localMediaRootDirectory(configuredDirectory?: string): string {
  return resolve(
    configuredDirectory?.trim() || join(process.cwd(), 'database', 'media'),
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
