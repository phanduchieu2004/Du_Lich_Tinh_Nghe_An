import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiManagementService } from './quan-ly-api-dich-vu.js';

describe('ApiManagementService', () => {
  let directory: string;
  let stateFilePath: string;
  let service: ApiManagementService;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'admin-api-management-'));
    stateFilePath = join(directory, 'state.json');
    service = new ApiManagementService(stateFilePath);
    await service.onModuleInit();
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('disables a documented API without closing the documentation page', async () => {
    await service.setApiEnabled('GET /api/map/places/{id}/records', false);

    expect(service.isRequestEnabled('GET', '/api/map/places/123/records')).toBe(
      false,
    );
    expect(service.isRequestEnabled('GET', '/docs')).toBe(true);
    expect(service.isRequestEnabled('GET', '/api/tai-nguyen/le-hoi')).toBe(
      true,
    );
    expect(service.isRequestEnabled('GET', '/api/admin/api-management')).toBe(
      true,
    );
  });

  it('closes only docs and persists the admin reopen action', async () => {
    await service.setDocsAccessClosed(true);
    expect(service.getStatus().docsAccessClosed).toBe(true);
    expect(service.isRequestEnabled('GET', '/docs')).toBe(false);
    expect(service.isRequestEnabled('GET', '/api/docs/openapi.json')).toBe(
      false,
    );
    expect(service.isRequestEnabled('GET', '/api/tai-nguyen/le-hoi')).toBe(
      true,
    );

    const restoredService = new ApiManagementService(stateFilePath);
    await restoredService.onModuleInit();
    expect(restoredService.getStatus().docsAccessClosed).toBe(true);
    expect(
      restoredService.isRequestEnabled('GET', '/api/tai-nguyen/le-hoi'),
    ).toBe(true);

    await restoredService.setDocsAccessClosed(false);
    expect(restoredService.getStatus().docsAccessClosed).toBe(false);
    const state = JSON.parse(await readFile(stateFilePath, 'utf8')) as {
      version: number;
      disabled: string[];
    };
    expect(state.version).toBe(2);
    expect(state.disabled).toEqual([]);
  });

  it('migrates the previous close-all state into docs-only access control', async () => {
    const disabled = [
      ...service.getStatus().apis.map((api) => api.id),
      'GET /api/docs/openapi.json',
    ];
    await writeFile(
      stateFilePath,
      JSON.stringify({ version: 1, disabled }),
      'utf8',
    );

    const migratedService = new ApiManagementService(stateFilePath);
    await migratedService.onModuleInit();

    expect(migratedService.getStatus().docsAccessClosed).toBe(true);
    expect(migratedService.getStatus().disabledCount).toBe(0);
    expect(
      migratedService.isRequestEnabled('GET', '/api/tai-nguyen/le-hoi'),
    ).toBe(true);
    const state = JSON.parse(await readFile(stateFilePath, 'utf8')) as {
      version: number;
      disabled: string[];
      docsAccessClosed: boolean;
    };
    expect(state).toMatchObject({
      version: 2,
      disabled: [],
      docsAccessClosed: true,
    });
  });

  it('rejects IDs that are not in the OpenAPI document', async () => {
    await expect(
      service.setApiEnabled('GET /api/not-documented', false),
    ).rejects.toThrow('API không tồn tại');
    await expect(
      service.setApiEnabled('GET /api/docs/openapi.json', false),
    ).rejects.toThrow('API không tồn tại');
  });
});
