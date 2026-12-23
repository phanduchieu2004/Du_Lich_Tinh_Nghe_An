import { ConfigService } from '@nestjs/config';
import { AdminPlaceEditorService } from './quan-tri-diem-trinh-sua-dich-vu.js';
import { AreaManagerContentProposalService } from './khu-vuc-quan-ly-noi-dung-de-xuat-dich-vu.js';
import {
  AreaManagerService,
  type AreaManager,
} from './khu-vuc-quan-ly-dich-vu.js';

describe('AreaManagerContentProposalService', () => {
  const manager: AreaManager = {
    id: 8,
    email: 'manager@example.com',
    displayName: 'Nguyễn Văn A',
    regionId: 3,
    regionName: 'Khu vực mẫu',
    regionCode: 'AREA-03',
    isActive: true,
    position: 'region_manager' as const,
    parentManagerId: null,
    permissions: ['content', 'media'],
  };
  const contentRecord = {
    tableName: 'noi_dung_chi_tiet',
    title: 'Giới thiệu',
    key: { id: 11 },
    fields: [
      {
        name: 'noi_dung',
        label: 'Nội dung',
        dataType: 'text',
        nullable: true,
        editable: true,
        value: 'Nội dung hiện tại',
      },
    ],
  };
  const mediaRecord = {
    tableName: 'media',
    title: 'Ảnh điểm đến',
    key: { id: 29 },
    fields: [
      {
        name: 'ma_thuc_the',
        label: 'Địa điểm',
        dataType: 'text',
        nullable: false,
        editable: false,
        value: '44',
      },
      {
        name: 'doi_tuong_loai',
        label: 'Loại đối tượng',
        dataType: 'text',
        nullable: false,
        editable: false,
        value: 'thuc_the_diem_den',
      },
      {
        name: 'tieu_de',
        label: 'Tiêu đề',
        dataType: 'text',
        nullable: true,
        editable: true,
        value: 'Ảnh điểm đến',
      },
      {
        name: 'loai_media',
        label: 'Loại media',
        dataType: 'text',
        nullable: false,
        editable: true,
        value: 'image',
      },
      {
        name: 'anh_360',
        label: 'Ảnh 360',
        dataType: 'boolean',
        nullable: false,
        editable: false,
        value: false,
      },
      {
        name: 'trang_thai',
        label: 'Trạng thái',
        dataType: 'boolean',
        nullable: true,
        editable: true,
        value: true,
      },
      {
        name: 'duong_dan_file',
        label: 'Đường dẫn',
        dataType: 'text',
        nullable: true,
        editable: true,
        value: '/api/media/drive/old-file-id-123',
      },
      {
        name: 'duong_dan_local',
        label: 'Đường dẫn local',
        dataType: 'text',
        nullable: true,
        editable: true,
        value: '/media-files/old-image.jpg',
      },
      {
        name: 'thumbnail',
        label: 'Ảnh thu nhỏ',
        dataType: 'text',
        nullable: true,
        editable: true,
        value: null,
      },
    ],
  };

  function createService(
    payload = {
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          before: { noi_dung: 'Nội dung hiện tại' },
          values: { noi_dung: 'Nội dung đề xuất' },
        },
      ],
      mediaAdditions: [],
      mediaRemovals: [],
    },
    editorRecords = [contentRecord],
    adminProposal?: Record<string, unknown>,
    proposalStatus = 'pending',
    restoreItems: unknown[] = [],
  ) {
    const config = new ConfigService({
      DB_PASSWORD: 'test-password',
      TEST_DB_SCHEMA: 'public',
    });
    const areaManagerService = new AreaManagerService(config);
    vi.spyOn(areaManagerService, 'requirePlaceAccess').mockResolvedValue(
      manager,
    );
    const editor = new AdminPlaceEditorService(config);
    const getEditor = vi.spyOn(editor, 'getEditor').mockResolvedValue({
      groups: [{ title: 'Nội dung chi tiết', records: editorRecords }],
    });
    const updateEditor = vi
      .spyOn(editor, 'updateEditorInTransaction')
      .mockResolvedValue();
    const client = {
      query: vi.fn(async (sql: string) => {
        if (sql.includes('FOR UPDATE')) {
          return {
            rows: [
              {
                place_id: '44',
                status: proposalStatus,
                payload,
                restore_items: restoreItems,
              },
            ],
            rowCount: 1,
          };
        }
        if (sql.includes('INSERT INTO')) {
          return { rows: [{ id: '90' }], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      }),
      release: vi.fn(),
    };
    const pool = {
      query: vi.fn(async (sql: string) => {
        if (sql.includes('INSERT INTO')) {
          return { rows: [{ id: '17' }], rowCount: 1 };
        }
        if (sql.includes('proposal.id::text AS id') && adminProposal) {
          return { rows: [adminProposal], rowCount: 1 };
        }
        return { rows: [], rowCount: 1 };
      }),
      connect: vi.fn().mockResolvedValue(client),
    };
    const service = new AreaManagerContentProposalService(
      config,
      areaManagerService,
      editor,
    );
    Reflect.set(service, 'pool', pool);
    return { service, editor, getEditor, updateEditor, pool, client };
  }

  it('stores proposed values with their originals and rolls back validation writes', async () => {
    const { service, updateEditor, pool, client } = createService();
    const request = {} as Parameters<
      AreaManagerContentProposalService['submit']
    >[0];

    await expect(
      service.submit(request, 44, {
        updates: [
          {
            tableName: 'noi_dung_chi_tiet',
            key: { id: 11 },
            values: { noi_dung: 'Nội dung đề xuất' },
          },
        ],
      }),
    ).resolves.toEqual({ id: '17', status: 'pending' });

    expect(updateEditor).toHaveBeenCalledWith(client, 44, {
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          values: { noi_dung: 'Nội dung đề xuất' },
        },
      ],
    });
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    const queryValues = pool.query.mock.calls[0]?.[1];
    const savedPayload = JSON.parse(String(queryValues?.[3]));
    expect(savedPayload.updates[0]).toMatchObject({
      before: { noi_dung: 'Nội dung hiện tại' },
      values: { noi_dung: 'Nội dung đề xuất' },
    });
  });

  it('allows direct media linked by the destination code', async () => {
    const rootRecord = {
      tableName: 'thuc_the_diem_den',
      title: 'Địa điểm',
      key: { id: 44 },
      fields: [
        {
          name: 'ma_thuc_the',
          label: 'Mã địa điểm',
          dataType: 'text',
          nullable: false,
          editable: false,
          value: 'PLACE-44',
        },
      ],
    };
    const codeLinkedMediaRecord = {
      ...mediaRecord,
      fields: mediaRecord.fields.map((field) =>
        field.name === 'ma_thuc_the'
          ? { ...field, value: 'PLACE-44' }
          : field,
      ),
    };
    const { service } = createService(
      undefined,
      [rootRecord, codeLinkedMediaRecord],
    );
    const request = {} as Parameters<
      AreaManagerContentProposalService['submit']
    >[0];

    await expect(
      service.submit(request, 44, {
        updates: [
          {
            tableName: 'media',
            key: { id: '29' },
            values: { tieu_de: 'Tiêu đề mới' },
          },
        ],
      }),
    ).resolves.toEqual({ id: '17', status: 'pending' });
  });

  it('lists proposals safely when the restore column is absent', async () => {
    const { service, pool } = createService();

    await expect(service.listForAdmin('pending', '12')).resolves.toEqual([]);

    const [query] = pool.query.mock.calls[0] || [];
    expect(query).toContain("proposal.payload ? 'restoreItems'");
    expect(query).toContain("to_jsonb(proposal)->'restore_items'");
    expect(query).toContain('manager.display_name');
    expect(query).toContain('reviewer.display_name');
    expect(query).toContain('LEFT JOIN public.admin_accounts reviewer');
    expect(query).toContain('proposal.manager_id = $2');
    expect(query).toContain('ORDER BY proposal.submitted_at DESC');
    expect(query).not.toContain('proposal.restore_items');
  });

  it('stores a media update with its proposed paragraph media and new preview URL', async () => {
    const { service, pool } = createService(undefined, [
      contentRecord,
      mediaRecord,
    ]);
    const request = {} as Parameters<
      AreaManagerContentProposalService['submit']
    >[0];

    await expect(
      service.submit(request, 44, {
        updates: [
          {
            tableName: 'media',
            key: { id: 29 },
            values: {
              duong_dan_file: '/api/media/drive/new-file-id-456',
              duong_dan_local: null,
            },
          },
        ],
        mediaAdditions: [
          {
            mediaId: 29,
            sectionKey: 'gioi-thieu',
            paragraphIndex: 2,
            sectionTitle: 'Giới thiệu',
          },
        ],
      }),
    ).resolves.toEqual({ id: '17', status: 'pending' });

    const queryValues = pool.query.mock.calls[0]?.[1];
    const savedPayload = JSON.parse(String(queryValues?.[3]));
    expect(savedPayload.updates[0]).toMatchObject({
      sectionKey: 'gioi-thieu',
      paragraphIndex: 2,
    });

    expect(savedPayload.mediaAdditions[0]).toMatchObject({
      mediaId: 29,
      sourceUrl: '/api/media/drive/new-file-id-456',
      sourceLocalUrl: null,
      previewUrl: '/api/media/drive/new-file-id-456',
    });
  });

  it('loads legacy media proposals without querying the full place editor', async () => {
    const adminProposal = {
      id: '17',
      managerId: '8',
      managerName: 'Nguyễn Văn A',
      managerEmail: 'manager@example.com',
      reviewerName: null,
      regionName: 'Khu vực mẫu',
      placeId: '44',
      placeName: 'Điểm đến mẫu',
      payload: {
        updates: [
          {
            tableName: 'media',
            key: { id: 29 },
            before: { duong_dan_file: '/api/media/drive/old-file-id-123' },
            values: { duong_dan_file: '/api/media/drive/new-file-id-456' },
          },
        ],
        mediaAdditions: [
          {
            mediaId: 29,
            sectionKey: 'gioi-thieu',
            paragraphIndex: 2,
            sectionTitle: 'Giới thiệu',
          },
        ],
        mediaRemovals: [],
      },
      status: 'pending',
      submittedAt: new Date(),
      reviewedAt: null,
      reviewedBy: null,
      reviewNote: null,
    };
    const { service, getEditor } = createService(
      undefined,
      [contentRecord, mediaRecord],
      adminProposal,
    );

    const proposal = await service.getForAdmin('17');

    expect(getEditor).not.toHaveBeenCalled();
    expect(proposal.payload.mediaAdditions[0]).toMatchObject({
      mediaId: 29,
      sectionKey: 'gioi-thieu',
      paragraphIndex: 2,
    });
  });

  it('rejects records outside the selected destination', async () => {
    const { service, pool } = createService();
    const request = {} as Parameters<
      AreaManagerContentProposalService['submit']
    >[0];

    await expect(
      service.submit(request, 44, {
        updates: [
          {
            tableName: 'noi_dung_chi_tiet',
            key: { id: 999 },
            values: { noi_dung: 'Không thuộc địa điểm' },
          },
        ],
      }),
    ).rejects.toThrow('không thuộc địa điểm');
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('applies proposed values over the current field values', async () => {
    const { service, updateEditor, client } = createService();

    await expect(service.approve('17', 'admin@example.com')).resolves.toEqual({
      ok: true,
    });

    expect(updateEditor).toHaveBeenCalledWith(client, 44, {
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          values: { noi_dung: 'Nội dung đề xuất' },
        },
      ],
    });
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('approves selected proposed values even when the current content has changed', async () => {
    const { service, updateEditor, client } = createService();

    await expect(
      service.approveSelected('17', 'admin@example.com', ['u:0:noi_dung']),
    ).resolves.toEqual({ ok: true, remainingCount: 0 });

    expect(updateEditor).toHaveBeenCalledWith(client, 44, {
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          values: { noi_dung: 'Nội dung đề xuất' },
        },
      ],
    });
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('approves selected fields and leaves unchecked media pending', async () => {
    const addition = {
      mediaId: 29,
      sectionKey: 'gioi-thieu',
      paragraphIndex: 0,
      sectionTitle: 'Giới thiệu',
      mediaType: 'image',
      previewUrl: '/media/proposed-image.jpg',
    };
    const { service, updateEditor, client } = createService({
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          before: { noi_dung: 'Nội dung hiện tại' },
          values: { noi_dung: 'Nội dung đề xuất' },
          sectionKey: 'gioi-thieu',
        },
      ],
      mediaAdditions: [addition],
      mediaRemovals: [],
    });

    await expect(
      service.approveSelected('17', 'admin@example.com', ['u:0:noi_dung']),
    ).resolves.toEqual({ ok: true, remainingCount: 1 });

    expect(updateEditor).toHaveBeenCalledWith(client, 44, {
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          values: { noi_dung: 'Nội dung đề xuất' },
        },
      ],
    });
    const saved = client.query.mock.calls.find(([sql]) =>
      sql.includes('SET payload ='),
    );
    expect(JSON.parse(String(saved?.[1]?.[1]))).toEqual({
      updates: [],
      mediaAdditions: [addition],
      mediaRemovals: [],
      restoreItems: [
        {
          kind: 'field',
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          fieldName: 'noi_dung',
          label: 'noi_dung',
          originalValue: 'Nội dung hiện tại',
          approvedValue: 'Nội dung đề xuất',
        },
      ],
    });
    expect(saved?.[1]?.[2]).toBe(1);
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('restores selected approved field values and preserves unselected restore items', async () => {
    const restoreItems = [
      {
        kind: 'field',
        tableName: 'noi_dung_chi_tiet',
        key: { id: 11 },
        fieldName: 'noi_dung',
        label: 'Nội dung',
        originalValue: 'Nội dung cũ',
        approvedValue: 'Nội dung mới',
      },
      {
        kind: 'field',
        tableName: 'noi_dung_chi_tiet',
        key: { id: 12 },
        fieldName: 'noi_dung',
        label: 'Mục khác',
        originalValue: 'Giá trị trước',
        approvedValue: 'Giá trị sau',
      },
    ];
    const { service, updateEditor, client } = createService(
      undefined,
      undefined,
      undefined,
      'approved',
      restoreItems,
    );

    await expect(service.restoreSelected('17', [0])).resolves.toEqual({
      ok: true,
      remainingCount: 1,
    });

    expect(updateEditor).toHaveBeenCalledWith(client, 44, {
      updates: [
        {
          tableName: 'noi_dung_chi_tiet',
          key: { id: 11 },
          values: { noi_dung: 'Nội dung cũ' },
        },
      ],
    });
    const saved = client.query.mock.calls.find(([sql]) =>
      sql.includes("SET payload = jsonb_set(payload, '{restoreItems}'"),
    );
    expect(JSON.parse(String(saved?.[1]?.[1]))).toEqual([restoreItems[1]]);
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('deactivates an approved media addition when restoring it', async () => {
    const restoreItem = {
      kind: 'media-addition',
      mediaId: 90,
      sourceMediaId: 29,
      sectionKey: 'gioi-thieu',
      paragraphIndex: 0,
      sectionTitle: 'Giới thiệu',
      mediaType: 'image',
      previewUrl: '/media/new.jpg',
      sourceTitle: '[detail-section:gioi-thieu:p0] Giới thiệu',
      sourceUrl: '/media/new.jpg',
      sourceLocalUrl: null,
      sourceUpdates: [],
    };
    const { service, client } = createService(
      undefined,
      undefined,
      undefined,
      'approved',
      [restoreItem],
    );

    await expect(service.restoreSelected('17', [0])).resolves.toEqual({
      ok: true,
      remainingCount: 0,
    });

    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('SET trang_thai = FALSE'),
      [90, 44],
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('reactivates an approved media removal when restoring it', async () => {
    const restoreItem = {
      kind: 'media-removal',
      mediaId: 31,
      sectionKey: 'gioi-thieu',
      paragraphIndex: 2,
      sectionTitle: 'Giới thiệu',
      mediaType: 'image',
      previewUrl: '/media/old.jpg',
      sourceTitle: '[detail-section:gioi-thieu:p2] Giới thiệu',
      sourceUrl: '/media/old.jpg',
    };
    const { service, client } = createService(
      undefined,
      undefined,
      undefined,
      'approved',
      [restoreItem],
    );

    await expect(service.restoreSelected('17', [0])).resolves.toEqual({
      ok: true,
      remainingCount: 0,
    });

    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining('SET trang_thai = TRUE'),
      [31, 44, restoreItem.sourceTitle, restoreItem.sourceUrl, 'image'],
    );
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('approves a media addition and its linked media URL update as one selection', async () => {
    const payload = {
      updates: [
        {
          tableName: 'media',
          key: { id: 29 },
          before: {
            duong_dan_file: '/api/media/drive/old-file-id-123',
            duong_dan_local: '/media-files/old-image.jpg',
          },
          values: {
            duong_dan_file: '/api/media/drive/new-file-id-456',
            duong_dan_local: null,
          },
          sectionKey: 'gioi-thieu',
          paragraphIndex: 2,
        },
      ],
      mediaAdditions: [
        {
          mediaId: 29,
          sectionKey: 'gioi-thieu',
          paragraphIndex: 2,
          sectionTitle: 'Giới thiệu',
          mediaType: 'image',
          previewUrl: '/api/media/drive/new-file-id-456',
          sourceUrl: '/api/media/drive/new-file-id-456',
          sourceLocalUrl: null,
        },
      ],
      mediaRemovals: [],
    };
    const { service, updateEditor, client } = createService(payload, [
      contentRecord,
      mediaRecord,
    ]);

    await expect(
      service.approveSelected('17', 'admin@example.com', ['a:0']),
    ).resolves.toEqual({ ok: true, remainingCount: 0 });

    expect(updateEditor).toHaveBeenCalledWith(client, 44, {
      updates: [
        {
          tableName: 'media',
          key: { id: 29 },
          values: {
            duong_dan_file: '/api/media/drive/new-file-id-456',
            duong_dan_local: null,
          },
        },
      ],
    });
    const insert = client.query.mock.calls.find(([sql]) =>
      sql.includes('INSERT INTO'),
    );
    expect(insert?.[1]).toEqual([
      29,
      44,
      '[detail-section:gioi-thieu:p2] Giới thiệu',
      'Giới thiệu',
      '[detail-section:%',
      '/api/media/drive/new-file-id-456',
      null,
      'image',
    ]);
    const saved = client.query.mock.calls.find(([sql]) =>
      sql.includes('SET payload ='),
    );
    expect(
      JSON.parse(String(saved?.[1]?.[1])).restoreItems,
    ).toMatchObject([
      {
        kind: 'media-addition',
        mediaId: 90,
        sourceMediaId: 29,
        sourceUpdates: [
          {
            before: {
              duong_dan_file: '/api/media/drive/old-file-id-123',
              duong_dan_local: '/media-files/old-image.jpg',
            },
            values: {
              duong_dan_file: '/api/media/drive/new-file-id-456',
              duong_dan_local: null,
            },
          },
        ],
      },
    ]);
  });

  it('marks a proposal approved after its final selected change is applied', async () => {
    const { service, client } = createService();

    await expect(
      service.approveSelected('17', 'admin@example.com', ['u:0:noi_dung']),
    ).resolves.toEqual({ ok: true, remainingCount: 0 });

    const saved = client.query.mock.calls.find(([sql]) =>
      sql.includes('SET payload ='),
    );
    expect(saved?.[1]?.[2]).toBe(0);
    expect(
      JSON.parse(String(saved?.[1]?.[1])).restoreItems,
    ).toMatchObject([
      {
        kind: 'field',
        tableName: 'noi_dung_chi_tiet',
        key: { id: 11 },
        fieldName: 'noi_dung',
        originalValue: 'Nội dung hiện tại',
        approvedValue: 'Nội dung đề xuất',
      },
    ]);
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });

  it('rejects unknown selected change keys without applying the proposal', async () => {
    const { service, updateEditor, client } = createService();

    await expect(
      service.approveSelected('17', 'admin@example.com', ['u:12:noi_dung']),
    ).rejects.toThrow('không còn trong đề xuất');

    expect(updateEditor).not.toHaveBeenCalled();
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
  });
});
