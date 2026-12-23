import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';

describe('AdminPlaceEditorService figure CRUD', () => {
  const validFigure = {
    name: 'Danh nhân thử nghiệm',
    nameEn: 'Test figure',
    birthDate: '1900-01-02',
    deathDate: '1980-03-04',
    biography: 'Tiểu sử thử nghiệm',
    imageUrl: '/api/media/drive/AbCdEf1234567890',
  };

  function createService(
    query: (sql: string, values?: unknown[]) => { rows: unknown[] },
  ) {
    const client = {
      query: vi.fn(async (sql: string, values?: unknown[]) =>
        query(sql, values),
      ),
      release: vi.fn(),
    };
    const service = new AdminPlaceEditorService(
      new ConfigService({ DB_PASSWORD: 'unit-test' }),
    );
    Reflect.set(service, 'pool', {
      connect: vi.fn().mockResolvedValue(client),
      end: vi.fn(),
    });
    return { service, client };
  }

  function queryResult(sql: string) {
    if (sql.includes('SELECT id, ma_thuc_the, vi_do, kinh_do')) {
      return {
        rows: [
          {
            id: 44,
            ma_thuc_the: 'PLACE-44',
            vi_do: null,
            kinh_do: null,
          },
        ],
      };
    }
    if (sql.includes('SELECT ma_thuc_the AS code FROM')) {
      return { rows: [{ code: 'PLACE-44' }, { code: 'CHILD-44' }] };
    }
    if (sql.includes('RETURNING ma_danh_nhan')) {
      return { rows: [{ ma_danh_nhan: 'DN-44-TEST' }] };
    }
    if (sql.includes('SELECT ma_danh_nhan')) {
      return { rows: [{ ma_danh_nhan: 'DN-44-TEST' }] };
    }
    return { rows: [] };
  }

  it('creates a figure, detail record, and linked Drive image in one transaction', async () => {
    const { service, client } = createService((sql) => queryResult(sql));

    await expect(service.createFigure(44, validFigure)).resolves.toMatchObject({
      ok: true,
      code: expect.stringMatching(/^DN-44-/u),
    });

    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."danh_nhan"'),
      expect.any(Array),
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "public"."chi_tiet_danh_nhan"'),
      expect.any(Array),
    );
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("'danh_nhan'"),
      expect.any(Array),
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('updates and deletes only figures within the selected destination tree', async () => {
    const { service, client } = createService((sql) => queryResult(sql));

    await expect(
      service.updateFigure(44, 'DN-44-TEST', { ...validFigure, imageUrl: '' }),
    ).resolves.toEqual({ ok: true, code: 'DN-44-TEST' });
    await expect(service.deleteFigure(44, 'DN-44-TEST')).resolves.toEqual({
      ok: true,
      code: 'DN-44-TEST',
    });

    const updateCall = client.query.mock.calls.find(([sql]) =>
      sql.includes('UPDATE "public"."danh_nhan"'),
    );
    expect(updateCall?.[0]).toContain('ma_thuc_the = ANY($2::text[])');
    expect(updateCall?.[1]?.[1]).toEqual(['PLACE-44', 'CHILD-44']);
    expect(
      client.query.mock.calls.some(
        ([sql]) =>
          sql.includes('DELETE FROM "public"."danh_nhan"') &&
          sql.includes('ma_thuc_the = ANY($2::text[])'),
      ),
    ).toBe(true);
  });

  it('rejects invalid birth dates before opening a database transaction', async () => {
    const { service, client } = createService((sql) => queryResult(sql));

    await expect(
      service.createFigure(44, { ...validFigure, birthDate: '1900-02-30' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(client.query).not.toHaveBeenCalled();
  });
});
