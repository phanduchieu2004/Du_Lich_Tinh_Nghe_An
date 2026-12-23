import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

interface RoutePoint {
  lat: number;
  lng: number;
}

interface OsrmRouteStep {
  distance?: number;
  duration?: number;
  name?: string;
  maneuver?: {
    type?: string;
    modifier?: string;
    exit?: number;
  };
}

interface OsrmRouteResponse {
  code?: string;
  message?: string;
  routes?: {
    distance?: number;
    duration?: number;
    geometry?: {
      coordinates?: [number, number][];
    };
    legs?: {
      steps?: OsrmRouteStep[];
    }[];
  }[];
}

interface OsrmTableResponse {
  code?: string;
  message?: string;
  distances?: number[][];
  durations?: number[][];
}

export interface MapRouteStep {
  instruction: string;
  roadName: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface MapRoute {
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  steps: MapRouteStep[];
}

export interface OptimizedRoute {
  stopIndexes: number[];
  distanceMeters: number;
  durationSeconds: number;
}

const MAX_ROUTE_POINTS = 26;
const MAX_OPTIMIZED_ROUTE_POINTS = 11;
const ROUTE_TIMEOUT_MS = 15_000;
const ROUTING_ENDPOINTS = {
  driving: {
    baseUrl: 'https://routing.openstreetmap.de/routed-car',
    profile: 'driving',
  },
  walking: {
    baseUrl: 'https://routing.openstreetmap.de/routed-foot',
    profile: 'foot',
  },
} as const;

@Injectable()
export class MapRoutingService {
  async getRoute(
    points: unknown,
    profile: unknown = 'driving',
  ): Promise<MapRoute> {
    const routePoints = this.validatePoints(points);
    if (profile !== 'driving' && profile !== 'walking') {
      throw new BadRequestException(
        'Phương tiện phải là ô tô/xe máy hoặc đi bộ.',
      );
    }

    const endpoint = ROUTING_ENDPOINTS[profile];
    const url = new URL(
      `${endpoint.baseUrl}/route/v1/${endpoint.profile}/${routePoints.map(({ lat, lng }) => `${lng},${lat}`).join(';')}`,
    );
    url.searchParams.set('overview', 'full');
    url.searchParams.set('geometries', 'geojson');
    url.searchParams.set('steps', 'true');

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      ROUTE_TIMEOUT_MS,
    );
    let response: Response;
    try {
      response = await fetch(url.toString(), { signal: controller.signal });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ServiceUnavailableException(
          'Dịch vụ định tuyến OSM không phản hồi kịp thời.',
        );
      }
      throw new ServiceUnavailableException(
        'Không kết nối được với dịch vụ định tuyến OSM.',
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Dịch vụ định tuyến OSM trả về lỗi HTTP ${response.status}.`,
      );
    }

    let result: OsrmRouteResponse;
    try {
      result = (await response.json()) as OsrmRouteResponse;
    } catch {
      throw new BadGatewayException(
        'Dịch vụ định tuyến OSM trả về dữ liệu không hợp lệ.',
      );
    }
    if (!result || typeof result !== 'object') {
      throw new BadGatewayException(
        'Dịch vụ định tuyến OSM trả về dữ liệu không hợp lệ.',
      );
    }
    const route = result.routes?.[0];
    if (result.code !== 'Ok' || !route) {
      throw new UnprocessableEntityException(
        result.message || 'Không tìm thấy tuyến đường phù hợp.',
      );
    }

    const coordinates = route.geometry?.coordinates;
    if (
      !Array.isArray(coordinates) ||
      coordinates.length < 2 ||
      coordinates.some(
        (coordinate) =>
          !Array.isArray(coordinate) ||
          coordinate.length !== 2 ||
          !Number.isFinite(coordinate[0]) ||
          !Number.isFinite(coordinate[1]) ||
          coordinate[0] < -180 ||
          coordinate[0] > 180 ||
          coordinate[1] < -90 ||
          coordinate[1] > 90,
      ) ||
      typeof route.distance !== 'number' ||
      typeof route.duration !== 'number' ||
      !Number.isFinite(route.distance) ||
      !Number.isFinite(route.duration) ||
      route.distance < 0 ||
      route.duration < 0
    ) {
      throw new BadGatewayException(
        'Dịch vụ định tuyến OSM không trả về hình học tuyến đường hợp lệ.',
      );
    }

    return {
      coordinates,
      distanceMeters: route.distance,
      durationSeconds: route.duration,
      steps: (route.legs ?? [])
        .flatMap((leg) => leg.steps ?? [])
        .map((step) => this.mapStep(step))
        .filter((step): step is MapRouteStep => step !== null),
    };
  }
// thuat toan
  async optimizeRoute(
    points: unknown,
    profile: unknown = 'driving',
  ): Promise<OptimizedRoute> {
    const routePoints = this.validatePoints(points);
    if (profile !== 'driving' && profile !== 'walking') {
      throw new BadRequestException(
        'Phương tiện phải là ô tô/xe máy hoặc đi bộ.',
      );
    }
    if (routePoints.length < 2) {
      throw new BadRequestException(
        'Cần vị trí xuất phát và ít nhất 1 điểm dừng để tối ưu lộ trình.',
      );
    }
    if (routePoints.length > MAX_OPTIMIZED_ROUTE_POINTS) {
      throw new BadRequestException(
        'Tối đa 10 điểm dừng để tối ưu lộ trình.',
      );
    }

    const endpoint = ROUTING_ENDPOINTS[profile];
    const url = new URL(
      `${endpoint.baseUrl}/table/v1/${endpoint.profile}/${routePoints.map(({ lat, lng }) => `${lng},${lat}`).join(';')}`,
    );
    url.searchParams.set('annotations', 'distance,duration');
    const matrix = await this.fetchMatrix(url);
    const stopCount = routePoints.length - 1;
    const stateCount = 1 << stopCount;
    const maxDistance = Math.max(...matrix.distances.flatMap((row) => row));
    const edgeCost = (from: number, to: number): number => {
      const distance = matrix.distances[from]![to]!;
      return maxDistance > 0 ? distance / maxDistance : 0;
    };
    const costs = Array.from({ length: stateCount }, () =>
      Array<number>(stopCount).fill(Number.POSITIVE_INFINITY),
    );
    const durations = Array.from({ length: stateCount }, () =>
      Array<number>(stopCount).fill(Number.POSITIVE_INFINITY),
    );
    const distances = Array.from({ length: stateCount }, () =>
      Array<number>(stopCount).fill(Number.POSITIVE_INFINITY),
    );
    const previous = Array.from({ length: stateCount }, () =>
      Array<number>(stopCount).fill(-1),
    );

    for (let stop = 0; stop < stopCount; stop += 1) {
      const mask = 1 << stop;
      costs[mask][stop] = edgeCost(0, stop + 1);
      durations[mask][stop] = matrix.durations[0]![stop + 1]!;
      distances[mask][stop] = matrix.distances[0]![stop + 1]!;
    }
// vòng lặp thuat toan
    for (let mask = 1; mask < stateCount; mask += 1) {
      for (let last = 0; last < stopCount; last += 1) {
        if (
          !(mask & (1 << last)) ||
          costs[mask][last] === Number.POSITIVE_INFINITY
        ) {
          continue;
        }
        for (let next = 0; next < stopCount; next += 1) {
          if (mask & (1 << next)) continue;
          const nextMask = mask | (1 << next);
          const nextCost =
            costs[mask][last]! + edgeCost(last + 1, next + 1);
          const nextDuration =
            durations[mask][last]! +
            matrix.durations[last + 1]![next + 1]!;
          const nextDistance =
            distances[mask][last]! +
            matrix.distances[last + 1]![next + 1]!;
          if (
            nextCost < costs[nextMask][next]! ||
            (nextCost === costs[nextMask][next]! &&
              (nextDuration < durations[nextMask][next]! ||
                (nextDuration === durations[nextMask][next]! &&
                  nextDistance < distances[nextMask][next]!)))
          ) {
            costs[nextMask][next] = nextCost;
            durations[nextMask][next] = nextDuration;
            distances[nextMask][next] = nextDistance;
            previous[nextMask][next] = last;
          }
        }
      }
    }

    const fullMask = stateCount - 1;
    let last = 0;
    for (let candidate = 1; candidate < stopCount; candidate += 1) {
      const candidateCost =
        costs[fullMask][candidate]! + edgeCost(candidate + 1, 0);
      const candidateDuration =
        durations[fullMask][candidate]! +
        matrix.durations[candidate + 1]![0]!;
      const candidateDistance =
        distances[fullMask][candidate]! +
        matrix.distances[candidate + 1]![0]!;
      const currentDuration =
        durations[fullMask][last]! + matrix.durations[last + 1]![0]!;
      const currentDistance =
        distances[fullMask][last]! + matrix.distances[last + 1]![0]!;
      const currentCost =
        costs[fullMask][last]! + edgeCost(last + 1, 0);
      if (
        candidateCost < currentCost ||
        (candidateCost === currentCost &&
          (candidateDuration < currentDuration ||
            (candidateDuration === currentDuration &&
              candidateDistance < currentDistance)))
      ) {
        last = candidate;
      }
    }

    const finalLast = last;
    const stopIndexes: number[] = [];
    let mask = fullMask;
    while (last >= 0) {
      stopIndexes.push(last + 1);
      const previousStop = previous[mask][last]!;
      mask ^= 1 << last;
      last = previousStop;
    }
    stopIndexes.reverse();

    if (stopIndexes.length !== stopCount) {
      return {
        stopIndexes: Array.from(
          { length: stopCount },
          (_, index) => index + 1,
        ),
        distanceMeters: matrix.distances
          .slice(1)
          .reduce((total, row) => total + row[0]!, 0),
        durationSeconds: matrix.durations
          .slice(1)
          .reduce((total, row) => total + row[0]!, 0),
      };
    }

    return {
      stopIndexes,
      distanceMeters:
        distances[fullMask][finalLast]! +
        matrix.distances[finalLast + 1]![0]!,
      durationSeconds:
        durations[fullMask][finalLast]! +
        matrix.durations[finalLast + 1]![0]!,
    };
  }

  private mapStep(step: OsrmRouteStep): MapRouteStep | null {
    if (
      typeof step.distance !== 'number' ||
      typeof step.duration !== 'number' ||
      !Number.isFinite(step.distance) ||
      !Number.isFinite(step.duration) ||
      step.distance < 0 ||
      step.duration < 0
    ) {
      return null;
    }

    const roadName = step.name?.trim() ?? '';
    const modifierInstructions: Record<string, string> = {
      'sharp left': 'Rẽ gắt trái',
      left: 'Rẽ trái',
      'slight left': 'Chếch trái',
      straight: 'Đi thẳng',
      'slight right': 'Chếch phải',
      right: 'Rẽ phải',
      'sharp right': 'Rẽ gắt phải',
      uturn: 'Quay đầu',
    };
    let instruction: string;
    switch (step.maneuver?.type) {
      case 'depart':
        instruction = `Xuất phát${roadName ? ` trên ${roadName}` : ''}`;
        break;
      case 'arrive':
        instruction = 'Đến điểm tham quan';
        break;
      case 'turn':
      case 'end of road':
      case 'fork':
        instruction =
          `${modifierInstructions[step.maneuver.modifier ?? ''] ?? 'Tiếp tục'}` +
          `${roadName ? ` vào ${roadName}` : ''}`;
        break;
      case 'roundabout':
      case 'rotary':
        instruction =
          `Vào vòng xuyến${step.maneuver.exit ? `, chọn lối ra ${step.maneuver.exit}` : ''}` +
          `${roadName ? ` vào ${roadName}` : ''}`;
        break;
      case 'merge':
        instruction = `Nhập vào${roadName ? ` ${roadName}` : ' làn đường'}`;
        break;
      case 'on ramp':
        instruction = `Vào đường dẫn${roadName ? ` ${roadName}` : ''}`;
        break;
      case 'off ramp':
        instruction = `Ra khỏi đường dẫn${roadName ? ` ${roadName}` : ''}`;
        break;
      default:
        instruction = `Đi tiếp${roadName ? ` trên ${roadName}` : ''}`;
    }

    return {
      instruction,
      roadName,
      distanceMeters: step.distance,
      durationSeconds: step.duration,
    };
  }

  private async fetchMatrix(url: URL): Promise<{
    distances: number[][];
    durations: number[][];
  }> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      ROUTE_TIMEOUT_MS,
    );
    let response: Response;
    try {
      response = await fetch(url.toString(), { signal: controller.signal });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ServiceUnavailableException(
          'Dịch vụ tối ưu lộ trình không phản hồi kịp thời.',
        );
      }
      throw new ServiceUnavailableException(
        'Không kết nối được với dịch vụ tối ưu lộ trình.',
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Dịch vụ tối ưu lộ trình trả về lỗi HTTP ${response.status}.`,
      );
    }

    let result: OsrmTableResponse;
    try {
      result = (await response.json()) as OsrmTableResponse;
    } catch {
      throw new BadGatewayException(
        'Dịch vụ tối ưu lộ trình không trả về dữ liệu hợp lệ.',
      );
    }
    if (
      result.code !== 'Ok' ||
      !Array.isArray(result.distances) ||
      !Array.isArray(result.durations) ||
      result.distances.length !== result.durations.length ||
      result.distances.some(
        (row, index) =>
          !Array.isArray(row) ||
          !Array.isArray(result.durations?.[index]) ||
          row.length !== result.distances?.length ||
          row.some((value) => !Number.isFinite(value) || value < 0) ||
          result.durations?.[index]?.some(
            (value) => !Number.isFinite(value) || value < 0,
          ),
      )
    ) {
      throw new BadGatewayException(
        result.message || 'Dịch vụ tối ưu lộ trình không trả về ma trận hợp lệ.',
      );
    }
    return {
      distances: result.distances,
      durations: result.durations,
    };
  }

  private validatePoints(value: unknown): RoutePoint[] {
    if (
      !Array.isArray(value) ||
      value.length < 2 ||
      value.length > MAX_ROUTE_POINTS
    ) {
      throw new BadRequestException(
        `Cần từ 2 đến ${MAX_ROUTE_POINTS} điểm để tính tuyến đường.`,
      );
    }

    return value.map((point) => {
      if (typeof point !== 'object' || point === null) {
        throw new BadRequestException('Tọa độ tuyến đường không hợp lệ.');
      }
      const candidate = point as { lat?: unknown; lng?: unknown };
      if (
        typeof candidate.lat !== 'number' ||
        typeof candidate.lng !== 'number' ||
        !Number.isFinite(candidate.lat) ||
        !Number.isFinite(candidate.lng) ||
        candidate.lat < -90 ||
        candidate.lat > 90 ||
        candidate.lng < -180 ||
        candidate.lng > 180
      ) {
        throw new BadRequestException('Tọa độ tuyến đường không hợp lệ.');
      }
      return { lat: candidate.lat, lng: candidate.lng };
    });
  }
}
