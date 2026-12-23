import { mkdtemp, readFile, rm } from 'node:fs/promises';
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

  it('disables a documented parameterized route and the docs page', async () => {
    await service.setApiEnabled('GET /api/map/places/{id}/records', false);

    expect(service.isRequestEnabled('GET', '/api/map/places/123/records')).toBe(
      false,
    );
    await service.setApiEnabled('GET /api/docs/openapi.json', false);
    expect(service.isRequestEnabled('GET', '/docs')).toBe(false);
    expect(service.isRequestEnabled('GET', '/api/admin/api-management')).toBe(
      true,
    );
  });

  it('closes all documented APIs and persists an admin re-enable action', async () => {
    await service.setAllEnabled(false);
    expect(service.getStatus().disabledCount).toBeGreaterThan(0);

    const restoredService = new ApiManagementService(stateFilePath);
    await restoredService.onModuleInit();
    expect(restoredService.getStatus().enabledCount).toBe(0);

    await restoredService.setAllEnabled(true);
    expect(restoredService.getStatus().disabledCount).toBe(0);
    const state = JSON.parse(await readFile(stateFilePath, 'utf8')) as {
      disabled: string[];
    };
    expect(state.disabled).toEqual([]);
  });

  it('rejects IDs that are not in the OpenAPI document', async () => {
    await expect(
      service.setApiEnabled('GET /api/not-documented', false),
    ).rejects.toThrow('API không tồn tại');
  });
});
