import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const MAX_PROFILE_AVATAR_BYTES = 5 * 1024 * 1024;
export const PROFILE_AVATAR_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

interface ProfileAvatarFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

const IMAGE_TYPES = {
  'image/jpeg': {
    extension: '.jpg',
    matches: (buffer: Buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  'image/png': {
    extension: '.png',
    matches: (buffer: Buffer) =>
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  'image/webp': {
    extension: '.webp',
    matches: (buffer: Buffer) =>
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP',
  },
} as const;

export async function storeProfileAvatar(
  file: ProfileAvatarFile,
): Promise<string> {
  const mimeType = file.mimetype.toLowerCase();
  const imageType = IMAGE_TYPES[mimeType as keyof typeof IMAGE_TYPES];
  if (
    !imageType ||
    file.size < 1 ||
    file.size > MAX_PROFILE_AVATAR_BYTES ||
    file.buffer.length !== file.size ||
    !imageType.matches(file.buffer)
  ) {
    throw new BadRequestException(
      'Ảnh đại diện phải là JPEG, PNG hoặc WebP và không vượt quá 5 MB.',
    );
  }

  const fileName = `${randomUUID()}${imageType.extension}`;
  const directory = join(
    process.cwd(),
    'database',
    'images',
    'profile-avatars',
  );
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, fileName), file.buffer, { flag: 'wx' });
  return `/media-files/profile-avatars/${fileName}`;
}
