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

const MAX_ROUTE_POINTS = 26;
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
