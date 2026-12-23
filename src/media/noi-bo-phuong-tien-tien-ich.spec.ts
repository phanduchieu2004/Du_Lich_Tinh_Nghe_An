import { join } from 'node:path';
import { localMediaByteRange, localMediaRootDirectory } from './noi-bo-phuong-tien-tien-ich.js';

describe('local-media-utils', () => {
  it('stores the default local media archive under database/media', () => {
    expect(localMediaRootDirectory()).toBe(
      join(process.cwd(), 'database', 'media'),
    );
  });

  it('parses valid byte ranges and ignores invalid ranges', () => {
    expect(localMediaByteRange('bytes=2-5', 10)).toEqual({ start: 2, end: 5 });
    expect(localMediaByteRange('bytes=-3', 10)).toEqual({ start: 7, end: 9 });
    expect(localMediaByteRange('bytes=invalid', 10)).toBeNull();
  });
});
