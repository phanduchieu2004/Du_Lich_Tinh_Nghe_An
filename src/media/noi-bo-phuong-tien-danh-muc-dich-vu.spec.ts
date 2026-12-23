import { BadRequestException } from '@nestjs/common';
import { LocalMediaCatalogService } from './noi-bo-phuong-tien-danh-muc-dich-vu.js';

describe('LocalMediaCatalogService', () => {
  const service = new LocalMediaCatalogService();

  it('does not expose local images in the media catalog', async () => {
    await expect(service.list('', 'image')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects invalid media type filters', async () => {
    await expect(service.list('', 'document')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
