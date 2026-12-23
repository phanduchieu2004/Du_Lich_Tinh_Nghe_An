import { BadRequestException } from '@nestjs/common';
import { storeProfileAvatar } from './ho-so-anh-dai-dien.js';

describe('profile avatar storage', () => {
  it('rejects a file with an image MIME type but invalid image bytes', async () => {
    await expect(
      storeProfileAvatar({
        buffer: Buffer.from('not an image'),
        mimetype: 'image/png',
        size: 12,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
