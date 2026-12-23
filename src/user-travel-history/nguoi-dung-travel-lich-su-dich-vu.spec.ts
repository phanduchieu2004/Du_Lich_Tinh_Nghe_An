import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserTravelHistoryService } from './nguoi-dung-travel-lich-su-dich-vu.js';

describe('UserTravelHistoryService', () => {
  it('rejects image data whose bytes do not match its declared image type', async () => {
    const service = new UserTravelHistoryService(new ConfigService());

    await expect(
      service.addPhoto('18', '3', {
        buffer: Buffer.from('not a PNG'),
        mimetype: 'image/png',
        originalname: 'visit.png',
        size: 9,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
