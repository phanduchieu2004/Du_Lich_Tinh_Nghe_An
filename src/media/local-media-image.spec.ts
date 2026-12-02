import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  localMediaByteRange,
  localMediaImageDirectory,
  localMediaRootDirectory,
  resolveLocalMedia360Image,
  resolveLocalMediaImage,
} from './local-media-image.js';

describe('local-media-image', () => {
  it('stores the default local media archive under database/media', () => {
    expect(localMediaRootDirectory()).toBe(
      join(process.cwd(), 'database', 'media'),
    );
    expect(localMediaImageDirectory()).toBe(
      join(process.cwd(), 'database', 'media', 'images'),
    );
  });

  it('resolves a local image URL inside the configured image directory', () => {
    const imageDirectory = join(tmpdir(), 'media-images');
    expect(
      resolveLocalMediaImage(
        '/media-files/diem-den/photo%20one.webp',
        imageDirectory,
      ),
    ).toEqual({
      path: join(imageDirectory, 'diem-den', 'photo one.webp'),
      mimeType: 'image/webp',
    });
  });

  it('resolves an existing 360 image URL inside its image directory', () => {
    const imageDirectory = join(tmpdir(), 'media-images360');
    expect(
      resolveLocalMedia360Image(
        '/media-files/images360/panorama%20one.jpg',
        imageDirectory,
      ),
    ).toEqual({
      path: join(imageDirectory, 'panorama one.jpg'),
      mimeType: 'image/jpeg',
    });
  });

  it('rejects paths outside the local image directory and non-image files', () => {
    const imageDirectory = join(tmpdir(), 'media-images');
    expect(
      resolveLocalMediaImage(
        '/media-files/%2e%2e/private/photo.jpg',
        imageDirectory,
      ),
    ).toBeNull();
    expect(
      resolveLocalMediaImage(
        'https://example.com/photo.jpg',
        imageDirectory,
      ),
    ).toBeNull();
    expect(
      resolveLocalMediaImage(
        '/media-files/video/movie.mp4',
        imageDirectory,
      ),
    ).toBeNull();
  });

  it('parses valid byte ranges and ignores invalid ranges', () => {
    expect(localMediaByteRange('bytes=2-5', 10)).toEqual({ start: 2, end: 5 });
    expect(localMediaByteRange('bytes=-3', 10)).toEqual({ start: 7, end: 9 });
    expect(localMediaByteRange('bytes=invalid', 10)).toBeNull();
  });
});
