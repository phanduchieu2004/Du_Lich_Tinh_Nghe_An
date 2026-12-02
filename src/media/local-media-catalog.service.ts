import { BadRequestException, Injectable } from '@nestjs/common';
import { readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import {
  localMediaImageDirectory,
  localMediaRootDirectory,
} from './local-media-image.js';

const PAGE_SIZE = 60;
const MEDIA_EXTENSIONS = {
  image: new Set([
    '.avif',
    '.bmp',
    '.gif',
    '.jpeg',
    '.jpg',
    '.png',
    '.svg',
    '.webp',
  ]),
  audio: new Set([
    '.aac',
    '.flac',
    '.m4a',
    '.mp3',
    '.oga',
    '.ogg',
    '.opus',
    '.wav',
    '.wma',
  ]),
  video: new Set(['.avi', '.m4v', '.mkv', '.mov', '.mp4', '.webm']),
} as const;

type LocalCatalogMediaType = keyof typeof MEDIA_EXTENSIONS;

export interface LocalCatalogFile {
  name: string;
  url: string;
  mediaType: LocalCatalogMediaType;
  source: string;
}

@Injectable()
export class LocalMediaCatalogService {
  private readonly sources: Array<{
    directory: string;
    urlPrefix: string;
    label: string;
  }>;

  constructor() {
    const databaseDirectory = join(process.cwd(), 'database');
    const mediaRoot = localMediaRootDirectory(
      process.env.MEDIA_STORAGE_DIRECTORY,
    );
    this.sources = [
      {
        directory: join(databaseDirectory, 'images'),
        urlPrefix: '/media-files/',
        label: 'Ảnh',
      },
      {
        directory: join(databaseDirectory, 'hien-vat'),
        urlPrefix: '/media-files/hien-vat/',
        label: 'Hiện vật',
      },
      {
        directory: join(process.cwd(), 'images360'),
        urlPrefix: '/media-files/images360/',
        label: 'Ảnh 360°',
      },
      {
        directory: join(databaseDirectory, 'images360'),
        urlPrefix: '/media-files/images360/',
        label: 'Ảnh 360°',
      },
      {
        directory: join(databaseDirectory, 'audio'),
        urlPrefix: '/media-files/audio/',
        label: 'Âm thanh',
      },
      {
        directory: join(databaseDirectory, 'video'),
        urlPrefix: '/media-files/video/',
        label: 'Video',
      },
      {
        directory: join(databaseDirectory, 'migrations', 'images'),
        urlPrefix: '/media-files/',
        label: 'Ảnh migration',
      },
      {
        directory: join(databaseDirectory, 'migrations', 'audio'),
        urlPrefix: '/media-files/audio/',
        label: 'Âm thanh migration',
      },
      {
        directory: join(databaseDirectory, 'migrations', 'video'),
        urlPrefix: '/media-files/video/',
        label: 'Video migration',
      },
      {
        directory: localMediaImageDirectory(
          process.env.MEDIA_IMAGE_DIRECTORY || join(mediaRoot, 'images'),
        ),
        urlPrefix: '/media-files/',
        label: 'Ảnh tải lên cục bộ',
      },
      {
        directory: join(mediaRoot, 'audio'),
        urlPrefix: '/media-files/audio/',
        label: 'Âm thanh tải lên cục bộ',
      },
      {
        directory: join(mediaRoot, 'video'),
        urlPrefix: '/media-files/video/',
        label: 'Video tải lên cục bộ',
      },
    ];
  }

  async list(
    search = '',
    mediaType = '',
    page = 1,
  ): Promise<{
    rows: LocalCatalogFile[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new BadRequestException('Trang phải là số nguyên dương.');
    }
    const files = await this.scan(search, mediaType);

    const offset = (page - 1) * PAGE_SIZE;
    return {
      rows: files.slice(offset, offset + PAGE_SIZE),
      total: files.length,
      page,
      pageSize: PAGE_SIZE,
    };
  }

  async scan(
    search = '',
    mediaType = '',
  ): Promise<LocalCatalogFile[]> {
    if (
      mediaType &&
      mediaType !== 'image' &&
      mediaType !== 'audio' &&
      mediaType !== 'video'
    ) {
      throw new BadRequestException('Loại media lọc không hợp lệ.');
    }

    const files = (
      await Promise.all(
        this.sources.map(async (source) =>
          this.readSource(source.directory, source.urlPrefix, source.label),
        ),
      )
    )
      .flat()
      .filter((file) => !mediaType || file.mediaType === mediaType)
      .filter((file) => {
        const term = search.trim().toLocaleLowerCase('vi-VN');
        return (
          !term ||
          file.name.toLocaleLowerCase('vi-VN').includes(term) ||
          file.url.toLocaleLowerCase('vi-VN').includes(term)
        );
      })
      .sort((left, right) => left.url.localeCompare(right.url, 'vi'));
    return [...new Map(files.map((file) => [file.url, file])).values()];
  }

  private async readSource(
    directory: string,
    urlPrefix: string,
    source: string,
  ): Promise<LocalCatalogFile[]> {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (this.hasErrorCode(error, 'ENOENT')) return [];
      throw error;
    }

    const files: LocalCatalogFile[] = [];
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        files.push(
          ...(await this.readSource(
            path,
            `${urlPrefix}${encodeURIComponent(entry.name)}/`,
            source,
          )),
        );
        continue;
      }
      if (!entry.isFile()) continue;

      const extension = extname(entry.name).toLowerCase();
      const mediaType = (
        Object.entries(MEDIA_EXTENSIONS) as Array<
          [LocalCatalogMediaType, Set<string>]
        >
      ).find(([, extensions]) => extensions.has(extension))?.[0];
      if (!mediaType) continue;

      const relativePath = relative(directory, path);
      files.push({
        name: entry.name,
        url: `${urlPrefix}${relativePath
          .split(/[\\/]/u)
          .map(encodeURIComponent)
          .join('/')}`,
        mediaType,
        source,
      });
    }
    return files;
  }

  private hasErrorCode(error: unknown, code: string): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === code
    );
  }
}
