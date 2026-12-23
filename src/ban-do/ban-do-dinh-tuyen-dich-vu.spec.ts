import { BadRequestException } from '@nestjs/common';
import { MapRoutingService } from './ban-do-dinh-tuyen-dich-vu.js';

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

  it('minimizes route distance with duration as a tie-breaker', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'Ok',
          distances: [
            [0, 1000, 5000, 5000, 5000],
            [1000, 0, 3000, 500, 5000],
            [5000, 3000, 0, 3000, 500],
            [5000, 500, 500, 0, 3000],
            [1000, 5000, 500, 3000, 0],
          ],
          durations: [
            [0, 100, 300, 300, 300],
            [100, 0, 100, 200, 300],
            [300, 100, 0, 100, 200],
            [300, 200, 200, 0, 100],
            [100, 300, 300, 100, 0],
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.optimizeRoute([
        { lat: 19.1, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
        { lat: 19.3, lng: 105.0 },
        { lat: 19.4, lng: 105.1 },
        { lat: 19.5, lng: 105.2 },
      ]),
    ).resolves.toEqual({
      stopIndexes: [1, 3, 2, 4],
      distanceMeters: 3500,
      durationSeconds: 800,
    });
  });

  it('finds the shortest closed route from the user location', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'Ok',
          distances: [
            [0, 1000, 5000, 3000],
            [1000, 0, 3000, 2000],
            [2000, 3000, 0, 1000],
            [3000, 2000, 1000, 0],
          ],
          durations: [
            [0, 120, 600, 360],
            [120, 0, 360, 240],
            [240, 360, 0, 120],
            [360, 240, 120, 0],
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.optimizeRoute([
        { lat: 19.1, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
        { lat: 19.3, lng: 105.0 },
        { lat: 19.4, lng: 105.1 },
      ]),
    ).resolves.toEqual({
      stopIndexes: [1, 3, 2],
      distanceMeters: 6000,
      durationSeconds: 720,
    });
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

  it('optimizes a closed route with an exact travel-matrix search', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'Ok',
          distances: [
            [0, 1000, 3000, 5000],
            [1000, 0, 1500, 4000],
            [3000, 1500, 0, 1000],
            [5000, 4000, 1000, 0],
          ],
          durations: [
            [0, 120, 360, 600],
            [120, 0, 180, 480],
            [360, 180, 0, 120],
            [600, 480, 120, 0],
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.optimizeRoute([
        { lat: 19.1, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
        { lat: 19.3, lng: 105.0 },
        { lat: 19.4, lng: 105.1 },
      ]),
    ).resolves.toEqual({
      stopIndexes: [3, 2, 1],
      distanceMeters: 8500,
      durationSeconds: 1020,
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://routing.openstreetmap.de/routed-car/table/v1/driving/104.8,19.1;104.9,19.2;105,19.3;105.1,19.4?annotations=distance%2Cduration',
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

  it('rejects optimization above the 10-stop safety limit', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();
    const points = Array.from({ length: 12 }, (_, index) => ({
      lat: 19 + index / 100,
      lng: 104 + index / 100,
    }));

    await expect(service.optimizeRoute(points)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('optimizes a route containing one stop', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'Ok',
          distances: [
            [0, 1000],
            [1000, 0],
          ],
          durations: [
            [0, 120],
            [120, 0],
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetch);
    const service = new MapRoutingService();

    await expect(
      service.optimizeRoute([
        { lat: 19.1, lng: 104.8 },
        { lat: 19.2, lng: 104.9 },
      ]),
    ).resolves.toEqual({
      stopIndexes: [1],
      distanceMeters: 2000,
      durationSeconds: 240,
    });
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
