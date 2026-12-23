export const MAX_TRAVEL_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_TRAVEL_PHOTOS_PER_VISIT = 10;
export const TRAVEL_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export interface UploadedFile {
  buffer?: Buffer;
  mimetype: string;
}
