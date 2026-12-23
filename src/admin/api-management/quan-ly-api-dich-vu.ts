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
  docsAccessClosed: boolean;
}

interface ApiManagementState {
  version: 1 | 2;
  disabled: string[];
  docsAccessClosed?: boolean;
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
  if (
    (state.version !== 1 && state.version !== 2) ||
    !Array.isArray(state.disabled) ||
    !state.disabled.every((id) => typeof id === 'string')
  ) {
    return false;
  }
  return state.version === 1 || typeof state.docsAccessClosed === 'boolean';
}

const OPENAPI_DOCUMENT_ENDPOINT = 'GET /api/docs/openapi.json';

@Injectable()
export class ApiManagementService implements OnModuleInit {
  private readonly definitions: ApiDefinition[] = [];
  private disabled = new Set<string>();
  private docsAccessClosed = false;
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
      if (savedState.version === 1) {
        const previousDisabled = new Set(savedState.disabled);
        const legacyCloseAll =
          this.definitions.length > 0 &&
          this.definitions.every((api) => previousDisabled.has(api.id));
        this.disabled = legacyCloseAll
          ? new Set()
          : new Set(
              savedState.disabled.filter((id) => this.isManageableApi(id)),
            );
        this.docsAccessClosed =
          legacyCloseAll || previousDisabled.has(OPENAPI_DOCUMENT_ENDPOINT);
        await this.writeState(this.disabled, this.docsAccessClosed);
      } else {
        this.disabled = new Set(savedState.disabled);
        this.docsAccessClosed = savedState.docsAccessClosed ?? false;
      }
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
    const apis = this.definitions
      .filter((api) => api.id !== OPENAPI_DOCUMENT_ENDPOINT)
      .map(({ matcher: _matcher, ...api }) => ({
        ...api,
        enabled: !this.disabled.has(api.id),
      }));
    return {
      apis,
      enabledCount: apis.filter((api) => api.enabled).length,
      disabledCount: apis.filter((api) => !api.enabled).length,
      docsAccessClosed: this.docsAccessClosed,
    };
  }

  isDocsResource(requestPath: string): boolean {
    const normalizedPath =
      requestPath.split('?')[0].replace(/\/+$/u, '') || '/';
    return (
      normalizedPath === '/docs' || normalizedPath === '/api/docs/openapi.json'
    );
  }

  isDocsAccessClosedNow(): boolean {
    return this.docsAccessClosed;
  }

  isRequestEnabled(method: string, requestPath: string): boolean {
    const normalizedPath =
      requestPath.split('?')[0].replace(/\/+$/u, '') || '/';
    if (this.isDocsResource(normalizedPath)) return !this.docsAccessClosed;
    const normalizedMethod = method === 'HEAD' ? 'GET' : method.toUpperCase();
    const api = this.definitions.find(
      (definition) =>
        definition.id !== OPENAPI_DOCUMENT_ENDPOINT &&
        definition.method === normalizedMethod &&
        definition.matcher.test(normalizedPath),
    );
    return !api || !this.disabled.has(api.id);
  }

  async setApiEnabled(id: string, enabled: boolean): Promise<void> {
    if (!this.isManageableApi(id)) {
      throw new Error('API không tồn tại trong tài liệu OpenAPI.');
    }
    await this.updateDisabled((disabled) => {
      if (enabled) disabled.delete(id);
      else disabled.add(id);
      return disabled;
    });
  }

  async setDocsAccessClosed(closed: boolean): Promise<void> {
    await this.updateState(() => ({
      disabled: new Set(this.disabled),
      docsAccessClosed: closed,
    }));
  }

  private isManageableApi(id: string): boolean {
    return (
      id !== OPENAPI_DOCUMENT_ENDPOINT &&
      this.definitions.some((api) => api.id === id)
    );
  }

  private async updateDisabled(
    change: (disabled: Set<string>) => Set<string>,
  ): Promise<void> {
    await this.updateState(() => ({
      disabled: change(new Set(this.disabled)),
      docsAccessClosed: this.docsAccessClosed,
    }));
  }

  private async updateState(
    change: () => { disabled: Set<string>; docsAccessClosed: boolean },
  ): Promise<void> {
    const operation = this.writeQueue.then(async () => {
      const state = change();
      await this.writeState(state.disabled, state.docsAccessClosed);
      this.disabled = state.disabled;
      this.docsAccessClosed = state.docsAccessClosed;
    });
    this.writeQueue = operation.catch(() => undefined);
    await operation;
  }

  private async writeState(
    disabled: Set<string>,
    docsAccessClosed: boolean,
  ): Promise<void> {
    const temporaryPath = `${this.stateFilePath}.tmp`;
    await mkdir(dirname(this.stateFilePath), { recursive: true });
    await writeFile(
      temporaryPath,
      JSON.stringify(
        { version: 2, disabled: [...disabled], docsAccessClosed },
        null,
        2,
      ),
      { encoding: 'utf8', mode: 0o600 },
    );
    await rename(temporaryPath, this.stateFilePath);
  }
}
