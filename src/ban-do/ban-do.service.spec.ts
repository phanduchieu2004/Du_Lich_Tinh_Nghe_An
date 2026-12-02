import { NotFoundException } from '@nestjs/common';
import { BanDoService } from './ban-do.service.js';

describe('BanDoService', () => {
  let service: BanDoService;

  beforeEach(() => {
    service = new BanDoService();
  });

  it('does not import featured places from an external API', async () => {
    await expect(service.getFeaturedPlaces()).resolves.toEqual([]);
  });

  it('does not import heritage records from an external API', async () => {
    await expect(service.getHeritageSites()).resolves.toEqual([]);
  });

  it('rejects external image proxy requests', async () => {
    await expect(
      service.getImage('https://example.com/image.jpg'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
