import { Injectable, OnModuleInit } from '@nestjs/common';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const API_METHODS = new Set([
  'delete',
  'get',
  'head',
  'options',
  'patch',
  'post',
  'put',
  'trace',
]);

interface ApiDefinition {
  id: string;
  method: string;
  path: string;
  summary: string;
  matcher: RegExp;
}

export interface ManagedApi {
  id: string;
  method: string;
  path: string;
  summary: string;
  enabled: boolean;
}

export interface ApiManagementStatus {
  apis: ManagedApi[];
  enabledCount: number;
  disabledCount: number;
}

interface ApiManagementState {
  version: 1;
  disabled: string[];
}

interface OpenApiDocument {
  paths?: Record<string, Record<string, unknown>>;
}

function pathMatcher(path: string): RegExp {
  const expression = path
    .split('/')
    .map((segment) => {
      if (segment.startsWith('{') && segment.endsWith('}')) return '[^/]+';
      return segment.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    })
    .join('/');
  return new RegExp(`^${expression}/?$`, 'u');
}

function isApiManagementState(value: unknown): value is ApiManagementState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const state = value as Record<string, unknown>;
  return (
    state.version === 1 &&
    Array.isArray(state.disabled) &&
    state.disabled.every((id) => typeof id === 'string')
  );
}

@Injectable()
export class ApiManagementService implements OnModuleInit {
  private readonly definitions: ApiDefinition[] = [];
  private disabled = new Set<string>();
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly stateFilePath = join(
      process.cwd(),
      'database',
      'admin-api-management.json',
    ),
    private readonly openApiFilePath = join(
      process.cwd(),
      'docs',
      'openapi.json',
    ),
  ) {}

  async onModuleInit(): Promise<void> {
    const document = JSON.parse(
      await readFile(this.openApiFilePath, 'utf8'),
    ) as OpenApiDocument;
    if (!document.paths || typeof document.paths !== 'object') {
      throw new Error('OpenAPI document must define a paths object.');
    }

    for (const [path, pathItem] of Object.entries(document.paths)) {
      if (!path.startsWith('/api/')) continue;
      for (const [method, operation] of Object.entries(pathItem)) {
        if (!API_METHODS.has(method.toLowerCase())) continue;
        const normalizedMethod = method.toUpperCase();
        const summary =
          typeof operation === 'object' &&
          operation !== null &&
          'summary' in operation &&
          typeof operation.summary === 'string'
            ? operation.summary
            : '';
        this.definitions.push({
          id: `${normalizedMethod} ${path}`,
          method: normalizedMethod,
          path,
          summary,
          matcher: pathMatcher(path),
        });
      }
    }

    try {
      const savedState = JSON.parse(
        await readFile(this.stateFilePath, 'utf8'),
      ) as unknown;
      if (!isApiManagementState(savedState)) {
        throw new Error('Saved API management state has an invalid format.');
      }
      this.disabled = new Set(savedState.disabled);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }

  getStatus(): ApiManagementStatus {
    const apis = this.definitions.map(({ matcher: _matcher, ...api }) => ({
      ...api,
      enabled: !this.disabled.has(api.id),
    }));
    return {
      apis,
      enabledCount: apis.filter((api) => api.enabled).length,
      disabledCount: apis.filter((api) => !api.enabled).length,
    };
  }

  isRequestEnabled(method: string, requestPath: string): boolean {
    const normalizedPath =
      requestPath.split('?')[0].replace(/\/+$/u, '') || '/';
    if (normalizedPath === '/docs' && ['GET', 'HEAD'].includes(method)) {
      return !this.disabled.has('GET /api/docs/openapi.json');
    }
    const normalizedMethod = method === 'HEAD' ? 'GET' : method.toUpperCase();
    const api = this.definitions.find(
      (definition) =>
        definition.method === normalizedMethod &&
        definition.matcher.test(normalizedPath),
    );
    return !api || !this.disabled.has(api.id);
  }

  async setApiEnabled(id: string, enabled: boolean): Promise<void> {
    if (!this.definitions.some((api) => api.id === id)) {
      throw new Error('API không tồn tại trong tài liệu OpenAPI.');
    }
    await this.updateDisabled((disabled) => {
      if (enabled) disabled.delete(id);
      else disabled.add(id);
      return disabled;
    });
  }

  async setAllEnabled(enabled: boolean): Promise<void> {
    await this.updateDisabled(
      () => new Set(enabled ? [] : this.definitions.map((api) => api.id)),
    );
  }

  private async updateDisabled(
    change: (disabled: Set<string>) => Set<string>,
  ): Promise<void> {
    const operation = this.writeQueue.then(async () => {
      const updated = change(new Set(this.disabled));
      const temporaryPath = `${this.stateFilePath}.tmp`;
      await mkdir(dirname(this.stateFilePath), { recursive: true });
      await writeFile(
        temporaryPath,
        JSON.stringify({ version: 1, disabled: [...updated] }, null, 2),
        { encoding: 'utf8', mode: 0o600 },
      );
      await rename(temporaryPath, this.stateFilePath);
      this.disabled = updated;
    });
    this.writeQueue = operation.catch(() => undefined);
    await operation;
  }
}
