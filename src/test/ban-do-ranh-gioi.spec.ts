import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('province map boundary data', () => {
  it('includes Hòn Mắt and its nearby islet without the maritime boundary', () => {
    const boundary = JSON.parse(
      readFileSync(
        join(process.cwd(), 'src', 'public', 'ranh-gioi-nghe-an.geojson'),
        'utf8',
      ),
    ) as {
      type: string;
      geometry: {
        type: string;
        coordinates: number[][][][];
      };
    };

    expect(boundary.type).toBe('Feature');
    expect(boundary.geometry.type).toBe('MultiPolygon');
    expect(boundary.geometry.coordinates.length).toBeGreaterThanOrEqual(4);

    const polygonBounds = boundary.geometry.coordinates.map((polygon) => {
      const positions = polygon.flat();
      return {
        minLongitude: Math.min(...positions.map(([longitude]) => longitude)),
        maxLongitude: Math.max(...positions.map(([longitude]) => longitude)),
        minLatitude: Math.min(...positions.map(([, latitude]) => latitude)),
        maxLatitude: Math.max(...positions.map(([, latitude]) => latitude)),
      };
    });

    expect(
      polygonBounds.some(
        ({ minLongitude, maxLongitude, minLatitude, maxLatitude }) =>
          minLongitude < 105.953 &&
          maxLongitude > 105.965 &&
          minLatitude < 18.791 &&
          maxLatitude > 18.804,
      ),
    ).toBe(true);
    expect(
      polygonBounds.some(
        ({ minLongitude, maxLongitude, minLatitude, maxLatitude }) =>
          minLongitude < 105.989 &&
          maxLongitude > 105.989 &&
          minLatitude < 18.791 &&
          maxLatitude > 18.790,
      ),
    ).toBe(true);

    const maxLongitude = polygonBounds.reduce(
      (maximum, { maxLongitude }) => Math.max(maximum, maxLongitude),
      -Infinity,
    );
    expect(maxLongitude).toBeLessThan(106);
  });
});
