import { Injectable, NotFoundException } from '@nestjs/common';

export type MapPlaceSource =
  | 'database'
  | 'featured'
  | 'heritage'
  | 'tourism'
  | 'festivals'
  | 'cultural-events'
  | 'family-culture'
  | 'traditional-sports'
  | 'public-sports'
  | 'elite-sports'
  | 'industry'
  | 'tours'
  | 'travel-companies'
  | 'accommodation'
  | 'visit-events'
  | 'articles'
  | 'videos'
  | 'handbooks'
  | 'faqs';

export type MapPlaceGroup =
  'destinations' | 'events' | 'services' | 'culture' | 'media' | 'faq';

export interface MapPlaceMedia {
  id?: string;
  type: 'audio' | 'video';
  title: string | null;
  url: string;
  thumbnail: string | null;
}

export interface MapPlaceSectionImage {
  id: string;
  sectionKey: string;
  paragraphIndex: number;
  url: string;
}

export interface MapPlaceSectionMedia extends MapPlaceSectionImage {
  type: 'image' | 'video';
  thumbnail: string | null;
}

export interface MapPlace {
  id: string;
  source: MapPlaceSource;
  name: string;
  description: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  imageUrl: string | null;
  bestTime?: string | null;
  seasonDescription?: string | null;
  photoSpots?: string | null;
  seasonalActivities?: string | null;
  weatherNotes?: string | null;
  images?: string[];
  coverImages?: string[];
  media?: MapPlaceMedia[];
  type: string | null;
  status: string | null;
  group?: MapPlaceGroup;
  sourceLabel?: string;
  details?: { label: string; value: string }[];
  contentSections?: { key: string; title: string; value: string }[];
  sectionImages?: MapPlaceSectionImage[];
  sectionMedia?: MapPlaceSectionMedia[];
  linkUrl?: string | null;
}

interface ApiEnvelope {
  isSuccess?: unknown;
  message?: unknown;
  data?: unknown;
}

@Injectable()
export class BanDoService {
  async getFeaturedPlaces(): Promise<MapPlace[]> {
    return [];
  }

  async getHeritageSites(): Promise<MapPlace[]> {
    return [];
  }

  async getImage(_path: string | undefined): Promise<never> {
    throw new NotFoundException('Ảnh API ngoài không được hỗ trợ.');
  }
}
