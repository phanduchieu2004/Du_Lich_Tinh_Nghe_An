import { ConfigService } from '@nestjs/config';
import { DestinationInteractionsService } from './destination-interactions.service.js';

describe('DestinationInteractionsService', () => {
  it('includes persisted visit totals in destination interaction stats', async () => {
    const query = vi.fn().mockResolvedValue({
      rows: [
        {
          source: 'database',
          id: '4289',
          likeCount: '2',
          commentCount: '1',
          visitCount: '3',
          ratingCount: '1',
          averageRating: '4',
          visited: true,
          userRating: null,
          liked: false,
          pinned: false,
        },
      ],
      rowCount: 1,
    });
    const service = new DestinationInteractionsService(
      new ConfigService({ DB_PASSWORD: 'test-password' }),
    );
    Reflect.set(service, 'pool', { query, end: vi.fn() });

    await expect(
      service.getStats([{ source: 'database', id: '4289' }], null),
    ).resolves.toMatchObject([{ visitCount: 3, visited: true }]);

    expect(query.mock.calls[0]?.[0]).toContain(
      'FROM public.luot_tham_quan AS visit',
    );
  });
});
