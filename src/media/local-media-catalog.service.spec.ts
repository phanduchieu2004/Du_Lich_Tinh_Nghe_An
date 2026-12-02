import { BadRequestException } from '@nestjs/common';
import { LocalMediaCatalogService } from './local-media-catalog.service.js';

describe('LocalMediaCatalogService', () => {
  const service = new LocalMediaCatalogService();

  it('finds existing images and media under the repository asset folders', async () => {
    const result = await service.list('nghien-muc', 'image');

    expect(result.total).toBeGreaterThan(0);
    expect(result.rows[0]).toMatchObject({
      name: 'NA-DD-01-Z01-S01-OB02-nghien-muc.png',
      url: '/media-files/hien-vat/NA-DD-01-Z01-S01-OB02-nghien-muc.png',
      mediaType: 'image',
      source: 'Hiện vật',
    });
  });

  it('rejects invalid media type filters', async () => {
    await expect(service.list('', 'document')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
