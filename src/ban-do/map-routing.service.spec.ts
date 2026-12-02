import { BadRequestException } from '@nestjs/common';
import { MapRoutingService } from './map-routing.service.js';

describe('MapRoutingService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('uses the public driving router and returns its route geometry', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 1250,
              duration: 300,
              geometry: {
                coordinates: [
                  [104.8, 19.1],
                  [104.9, 19.2],
                ],
              },
              legs: [
                {
                  steps: [
                    {
                      distance: 0,
                      duration: 0,
                      maneuver: { type: 'depart' },
                    },
                    {
                      distance: 1250,
                      duration: 300,
                      name: 'Quốc lộ 7',
                      maneuver: { type: 'turn', modifier: 'right' },
                    },
                  ],
                },
              ],
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.getRoute([
        { lat: 19.1, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
      ]),
    ).resolves.toEqual({
      coordinates: [
        [104.8, 19.1],
        [104.9, 19.2],
      ],
      distanceMeters: 1250,
      durationSeconds: 300,
      steps: [
        {
          instruction: 'Xuất phát',
          roadName: '',
          distanceMeters: 0,
          durationSeconds: 0,
        },
        {
          instruction: 'Rẽ phải vào Quốc lộ 7',
          roadName: 'Quốc lộ 7',
          distanceMeters: 1250,
          durationSeconds: 300,
        },
      ],
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://routing.openstreetmap.de/routed-car/route/v1/driving/104.8,19.1;104.9,19.2?overview=full&geometries=geojson&steps=true',
      { signal: expect.any(AbortSignal) },
    );
  });

  it('uses the public foot router when walking is selected', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 500,
              duration: 600,
              geometry: { coordinates: [[104.8, 19.1], [104.9, 19.2]] },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await service.getRoute(
      [
        { lat: 19.1, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
      ],
      'walking',
    );

    expect(fetch).toHaveBeenCalledWith(
      'https://routing.openstreetmap.de/routed-foot/route/v1/foot/104.8,19.1;104.9,19.2?overview=full&geometries=geojson&steps=true',
      { signal: expect.any(AbortSignal) },
    );
  });

  it('rejects invalid coordinates before contacting the route service', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.getRoute([
        { lat: 91, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects unsupported route profiles before contacting the route service', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.getRoute(
        [
          { lat: 19.1, lng: 104.8 },
          { lat: 19.2, lng: 104.9 },
        ],
        'cycling',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fetch).not.toHaveBeenCalled();
  });
});
