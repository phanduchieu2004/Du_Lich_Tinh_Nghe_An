import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { Pool } from 'pg';
import {
  AdminPlaceEditorService,
  type EditorRecord,
} from './quan-tri-diem-trinh-sua-dich-vu.js';
import {
  AreaManagerService,
  type AreaManager,
} from './khu-vuc-quan-ly-dich-vu.js';
import type { SiteLanguage } from '../ngon-ngu/ngon-ngu-dich-vu.js';

type JsonRecord = Record<string, unknown>;

interface ProposalUpdate {
  tableName: string;
  key: Record<string, unknown>;
  values: Record<string, unknown>;
  before: Record<string, unknown>;
  labels?: Record<string, string>;
  recordTitle?: string;
  sectionKey?: string;
  paragraphIndex?: number;
}

interface ProposalMediaAddition {
  mediaId: number;
  sectionKey: string;
  paragraphIndex: number;
  sectionTitle: string;
  mediaType?: string;
  previewUrl?: string | null;
  sourceUrl?: string | null;
  sourceLocalUrl?: string | null;
}

interface ProposalMediaRemoval {
  mediaId: number;
  sectionTitle?: string;
  sectionKey?: string;
  paragraphIndex?: number;
  mediaType?: string;
  previewUrl?: string | null;
  sourceTitle?: string | null;
  sourceUrl?: string | null;
}

interface ProposalPayload {
  updates: ProposalUpdate[];
  mediaAdditions: ProposalMediaAddition[];
  mediaRemovals: ProposalMediaRemoval[];
  restoreItems?: ProposalRestoreItem[];
}

type ProposalRestoreItem =
  | {
      kind: 'field';
      tableName: string;
      key: Record<string, unknown>;
      fieldName: string;
      label: string;
      originalValue: unknown;
      approvedValue: unknown;
      mediaType?: string;
    }
  | {
      kind: 'media-addition';
      mediaId: number;
      sourceMediaId: number;
      sectionKey: string;
      paragraphIndex: number;
      sectionTitle: string;
      mediaType: string;
      previewUrl: string | null;
      sourceTitle: string;
      sourceUrl: string | null;
      sourceLocalUrl: string | null;
      sourceUpdates: ProposalUpdate[];
    }
  | {
      kind: 'media-removal';
      mediaId: number;
      sectionKey?: string;
      paragraphIndex?: number;
      sectionTitle: string;
      mediaType: string;
      previewUrl: string | null;
      sourceTitle: string | null;
      sourceUrl: string | null;
    };

export interface AreaManagerContentProposal {
  id: string;
  managerId: string;
  managerName: string;
  managerEmail: string;
  reviewerName: string | null;
  regionName: string;
  placeId: string;
  placeName: string;
  payload: ProposalPayload;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: Date;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  restoreItems?: ProposalRestoreItem[];
}

const PROPOSAL_TABLE = 'area_manager_content_proposals';
const EDITABLE_TABLES = new Set([
  'thuc_the_diem_den',
  'noi_dung_chi_tiet',
  'media',
]);
const SECTION_KEY_PATTERN = /^[a-z0-9_-]{1,80}$/u;
const SECTION_MEDIA_TITLE_PREFIX = '[detail-section:';

@Injectable()
export class AreaManagerContentProposalService implements OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly areaManagerService: AreaManagerService,
    private readonly placeEditor: AdminPlaceEditorService,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async getManagerEditor(request: Request, placeId: number) {
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    this.requireEditorPermission(manager);
    const editor = await this.placeEditor.getEditor(placeId);
    return {
      canManageMedia: manager.permissions.includes('media'),
      groups: editor.groups
        .filter((group) =>
          [
            'Thông tin địa điểm',
            'Nội dung chi tiết',
            'Ảnh, âm thanh và video',
          ].includes(group.title),
        )
        .map((group) => ({
          ...group,
          records: group.records.filter((record) => {
            if (!EDITABLE_TABLES.has(record.tableName)) return false;
            if (record.tableName !== 'media') {
              return manager.permissions.some((permission) =>
                ['content', 'places'].includes(permission),
              );
            }
            if (!manager.permissions.includes('media')) return false;
            return (
              String(this.recordFieldValue(record, 'ma_thuc_the')) ===
                String(placeId) &&
              this.recordFieldValue(record, 'doi_tuong_loai') ===
                'thuc_the_diem_den'
            );
          }),
        }))
        .filter((group) => group.records.length > 0),
    };
  }

  async submit(
    request: Request,
    placeId: number,
    input: unknown,
  ): Promise<{ id: string; status: 'pending' }> {
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    const parsed = this.readPayload(input);
    this.requireSubmissionPermissions(manager, parsed);
    const editor = await this.placeEditor.getEditor(placeId);
    const rootRecord = editor.groups
      .flatMap((group) => group.records)
      .find(
        (record) =>
          record.tableName === 'thuc_the_diem_den' &&
          String(record.key.id) === String(placeId),
      );
    const placeCode = rootRecord?.fields.find(
      (field) => field.name === 'ma_thuc_the',
    )?.value;
    const placeIdentifiers = new Set([
      String(placeId),
      ...(typeof placeCode === 'string' && placeCode
        ? [placeCode]
        : []),
    ]);
    const records = new Map<string, EditorRecord>(
      editor.groups.flatMap((group) =>
        group.records.map((record) => [
          this.recordKey(record.tableName, record.key),
          record,
        ]),
      ),
    );

    const updates = parsed.updates.map((update) => {
      if (!EDITABLE_TABLES.has(update.tableName)) {
        throw new BadRequestException(
          'Chỉ được đề xuất nội dung và media của địa điểm.',
        );
      }
      const record = records.get(this.recordKey(update.tableName, update.key));
      if (!record) {
        throw new BadRequestException(
          'Bản ghi không thuộc địa điểm đang được chỉnh sửa.',
        );
      }
      if (
        update.tableName === 'media' &&
        (!placeIdentifiers.has(
          String(this.recordFieldValue(record, 'ma_thuc_the')),
        ) ||
          this.recordFieldValue(record, 'doi_tuong_loai') !==
            'thuc_the_diem_den')
      ) {
        throw new BadRequestException(
          'Chỉ được đề xuất chỉnh sửa media gắn trực tiếp với địa điểm này.',
        );
      }
      const before: Record<string, unknown> = {};
      const labels: Record<string, string> = {};
      for (const [fieldName, value] of Object.entries(update.values)) {
        const field = record.fields.find((item) => item.name === fieldName);
        if (!field?.editable) {
          throw new BadRequestException(
            `Không thể đề xuất chỉnh sửa trường ${fieldName}.`,
          );
        }
        before[fieldName] = field.value;
        labels[fieldName] = field.label;
        if (this.valuesEqual(field.value, value)) {
          throw new BadRequestException(
            `Trường ${fieldName} không có thay đổi mới.`,
          );
        }
      }
      const sectionKey = this.stringFieldValue(record, 'ma_muc');
      const marker = this.sectionMediaMarker(
        this.stringFieldValue(record, 'tieu_de'),
      );
      return {
        ...update,
        before,
        labels,
        recordTitle: record.title,
        ...(sectionKey ? { sectionKey } : {}),
        ...(marker?.sectionKey ? { sectionKey: marker.sectionKey } : {}),
        ...(marker?.paragraphIndex !== undefined
          ? { paragraphIndex: marker.paragraphIndex }
          : {}),
      };
    });

    const mediaChanges = this.validateMediaChanges(parsed, records, placeId);
    const proposalUpdates = updates.map((update) => {
      if (update.tableName !== 'media') return update;
      const addition = mediaChanges.additions.find(
        (media) => media.mediaId === Number(update.key.id),
      );
      return addition
        ? {
            ...update,
            recordTitle: addition.sectionTitle,
            sectionKey: addition.sectionKey,
            paragraphIndex: addition.paragraphIndex,
          }
        : update;
    });
    const proposalAdditions = this.withProposedMediaUpdates(
      mediaChanges.additions,
      updates,
    );
    await this.validateEditorUpdates(placeId, updates);

    const result = await this.getPool().query<{ id: string }>(
      `INSERT INTO ${this.qualifiedTable(PROPOSAL_TABLE)}
         (manager_id, region_id, place_id, payload)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING id::text AS id`,
      [
        manager.id,
        manager.regionId,
        placeId,
        JSON.stringify({
          updates: proposalUpdates,
          mediaAdditions: proposalAdditions,
          mediaRemovals: mediaChanges.removals,
        } satisfies ProposalPayload),
      ],
    );
    return { id: result.rows[0]!.id, status: 'pending' };
  }

  async listForManager(
    request: Request,
    placeId: number,
  ): Promise<AreaManagerContentProposal[]> {
    const manager = await this.areaManagerService.requirePlaceAccess(
      request,
      placeId,
    );
    const result = await this.getPool().query<AreaManagerContentProposal>(
      `SELECT proposal.id::text AS id,
              proposal.manager_id::text AS "managerId",
              COALESCE(NULLIF(BTRIM(manager.display_name), ''),
                       SPLIT_PART(manager.email, '@', 1)) AS "managerName",
              manager.email AS "managerEmail",
              COALESCE(NULLIF(BTRIM(reviewer.display_name), ''),
                       NULLIF(SPLIT_PART(proposal.reviewed_by, '@', 1), ''),
                       proposal.reviewed_by) AS "reviewerName",
              region.ten_tieng_viet AS "regionName",
              proposal.place_id::text AS "placeId",
              place.ten_tieng_viet AS "placeName",
              proposal.payload,
              proposal.status,
              proposal.submitted_at AS "submittedAt",
              proposal.reviewed_at AS "reviewedAt",
              proposal.reviewed_by AS "reviewedBy",
              proposal.review_note AS "reviewNote",
              CASE
                WHEN proposal.payload ? 'restoreItems'
                  THEN proposal.payload->'restoreItems'
                ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
              END AS "restoreItems"
       FROM ${this.qualifiedTable(PROPOSAL_TABLE)} proposal
       JOIN public.area_manager_accounts manager ON manager.id = proposal.manager_id
       LEFT JOIN public.admin_accounts reviewer
         ON LOWER(reviewer.email) = LOWER(proposal.reviewed_by)
       JOIN public.thuc_the_diem_den region ON region.id = proposal.region_id
       JOIN public.thuc_the_diem_den place ON place.id = proposal.place_id
       WHERE proposal.manager_id = $1 AND proposal.place_id = $2
       ORDER BY proposal.submitted_at DESC
       LIMIT 50`,
      [manager.id, placeId],
    );
    return result.rows;
  }

  async listHistoryForManager(
    request: Request,
    language: SiteLanguage = 'vi',
  ): Promise<AreaManagerContentProposal[]> {
    const manager = await this.areaManagerService.requireManager(request);
    const result = await this.getPool().query<AreaManagerContentProposal>(
      `SELECT proposal.id::text AS id,
              proposal.manager_id::text AS "managerId",
              COALESCE(NULLIF(BTRIM(manager.display_name), ''),
                       SPLIT_PART(manager.email, '@', 1)) AS "managerName",
              manager.email AS "managerEmail",
              COALESCE(NULLIF(BTRIM(reviewer.display_name), ''),
                       NULLIF(SPLIT_PART(proposal.reviewed_by, '@', 1), ''),
                       proposal.reviewed_by) AS "reviewerName",
              ${this.localizedPlaceName('region', language)} AS "regionName",
              proposal.place_id::text AS "placeId",
              ${this.localizedPlaceName('place', language)} AS "placeName",
              proposal.payload,
              proposal.status,
              proposal.submitted_at AS "submittedAt",
              proposal.reviewed_at AS "reviewedAt",
              proposal.reviewed_by AS "reviewedBy",
              proposal.review_note AS "reviewNote",
              CASE
                WHEN proposal.payload ? 'restoreItems'
                  THEN proposal.payload->'restoreItems'
                ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
              END AS "restoreItems"
       FROM ${this.qualifiedTable(PROPOSAL_TABLE)} proposal
       JOIN public.area_manager_accounts manager ON manager.id = proposal.manager_id
       LEFT JOIN public.admin_accounts reviewer
         ON LOWER(reviewer.email) = LOWER(proposal.reviewed_by)
       JOIN public.thuc_the_diem_den region ON region.id = proposal.region_id
       JOIN public.thuc_the_diem_den place ON place.id = proposal.place_id
       WHERE proposal.manager_id = $1
       ORDER BY proposal.submitted_at DESC
       LIMIT 100`,
      [manager.id],
    );
    return result.rows;
  }

  private localizedPlaceName(alias: string, language: SiteLanguage): string {
    if (language === 'vi') return `${alias}.ten_tieng_viet`;
    const localizedName =
      language === 'en'
        ? `${alias}.ten_tieng_anh`
        : `to_jsonb(${alias})->>'ten_tieng_lao'`;
    return `COALESCE(NULLIF(${localizedName}, ''), ${alias}.ten_tieng_viet)`;
  }

  async listForAdmin(
    statusValue = 'pending',
    managerIdValue?: string,
  ): Promise<AreaManagerContentProposal[]> {
    const status = this.readStatus(statusValue);
    const managerId =
      managerIdValue === undefined ? undefined : this.readId(managerIdValue);
    const managerFilter =
      managerId === undefined ? '' : ' AND proposal.manager_id = $2';
    const result = await this.getPool().query<AreaManagerContentProposal>(
      `SELECT proposal.id::text AS id,
              proposal.manager_id::text AS "managerId",
              COALESCE(NULLIF(BTRIM(manager.display_name), ''),
                       SPLIT_PART(manager.email, '@', 1)) AS "managerName",
              manager.email AS "managerEmail",
              COALESCE(NULLIF(BTRIM(reviewer.display_name), ''),
                       NULLIF(SPLIT_PART(proposal.reviewed_by, '@', 1), ''),
                       proposal.reviewed_by) AS "reviewerName",
              region.ten_tieng_viet AS "regionName",
              proposal.place_id::text AS "placeId",
              place.ten_tieng_viet AS "placeName",
              proposal.payload,
              proposal.status,
              proposal.submitted_at AS "submittedAt",
              proposal.reviewed_at AS "reviewedAt",
              proposal.reviewed_by AS "reviewedBy",
              proposal.review_note AS "reviewNote",
              CASE
                WHEN proposal.payload ? 'restoreItems'
                  THEN proposal.payload->'restoreItems'
                ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
              END AS "restoreItems"
       FROM ${this.qualifiedTable(PROPOSAL_TABLE)} proposal
       JOIN public.area_manager_accounts manager ON manager.id = proposal.manager_id
       LEFT JOIN public.admin_accounts reviewer
         ON LOWER(reviewer.email) = LOWER(proposal.reviewed_by)
       JOIN public.thuc_the_diem_den region ON region.id = proposal.region_id
       JOIN public.thuc_the_diem_den place ON place.id = proposal.place_id
       WHERE proposal.status = $1
       ${managerFilter}
       ORDER BY proposal.submitted_at DESC
       LIMIT 100`,
      managerId === undefined ? [status] : [status, managerId],
    );
    return result.rows;
  }

  async getForAdmin(idValue: string): Promise<AreaManagerContentProposal> {
    const id = this.readId(idValue);
    const result = await this.getPool().query<AreaManagerContentProposal>(
      `SELECT proposal.id::text AS id,
              proposal.manager_id::text AS "managerId",
              COALESCE(NULLIF(BTRIM(manager.display_name), ''),
                       SPLIT_PART(manager.email, '@', 1)) AS "managerName",
              manager.email AS "managerEmail",
              COALESCE(NULLIF(BTRIM(reviewer.display_name), ''),
                       NULLIF(SPLIT_PART(proposal.reviewed_by, '@', 1), ''),
                       proposal.reviewed_by) AS "reviewerName",
              region.ten_tieng_viet AS "regionName",
              proposal.place_id::text AS "placeId",
              place.ten_tieng_viet AS "placeName",
              proposal.payload,
              proposal.status,
              proposal.submitted_at AS "submittedAt",
              proposal.reviewed_at AS "reviewedAt",
              proposal.reviewed_by AS "reviewedBy",
              proposal.review_note AS "reviewNote",
              CASE
                WHEN proposal.payload ? 'restoreItems'
                  THEN proposal.payload->'restoreItems'
                ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
              END AS "restoreItems"
       FROM ${this.qualifiedTable(PROPOSAL_TABLE)} proposal
       JOIN public.area_manager_accounts manager ON manager.id = proposal.manager_id
       LEFT JOIN public.admin_accounts reviewer
         ON LOWER(reviewer.email) = LOWER(proposal.reviewed_by)
       JOIN public.thuc_the_diem_den region ON region.id = proposal.region_id
       JOIN public.thuc_the_diem_den place ON place.id = proposal.place_id
       WHERE proposal.id = $1`,
      [id],
    );
    const proposal = result.rows[0];
    if (!proposal) throw new NotFoundException('Không tìm thấy đề xuất.');
    return proposal;
  }

  async approveSelected(
    idValue: string,
    reviewedBy: string,
    selectionInput: unknown,
  ): Promise<{ ok: true; remainingCount: number }> {
    const id = this.readId(idValue);
    const selections = this.readSelections(selectionInput);
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      const result = await client.query<{
        place_id: string;
        payload: ProposalPayload;
        status: string;
        restore_items: ProposalRestoreItem[];
      }>(
        `SELECT place_id::text AS place_id, payload, status,
                CASE
                  WHEN payload ? 'restoreItems' THEN payload->'restoreItems'
                  ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
                END AS restore_items
         FROM ${this.qualifiedTable(PROPOSAL_TABLE)}
         AS proposal
         WHERE id = $1
         FOR UPDATE`,
        [id],
      );
      const proposal = result.rows[0];
      if (!proposal) throw new NotFoundException('Không tìm thấy đề xuất.');
      if (proposal.status !== 'pending') {
        throw new ConflictException('Đề xuất này đã được xử lý.');
      }

      const { selected, remaining } = this.partitionPayload(
        proposal.payload,
        selections,
      );
      const placeId = Number(proposal.place_id);
      if (!Number.isSafeInteger(placeId) || placeId < 1) {
        throw new BadRequestException(
          'Mã địa điểm trong đề xuất không hợp lệ.',
        );
      }
      if (selected.updates.length > 0) {
        await this.placeEditor.updateEditorInTransaction(client, placeId, {
          updates: selected.updates.map((update) =>
            this.toEditorUpdate(update),
          ),
        });
      }
      const insertedMediaIds = await this.applyMediaChanges(
        client,
        placeId,
        selected.mediaAdditions,
        selected.mediaRemovals,
      );
      const approvedRestoreItems = this.createRestoreItems(
        proposal.payload,
        selected,
        selections,
        insertedMediaIds,
      );
      const restoreItems = [
        ...(Array.isArray(proposal.payload.restoreItems)
          ? proposal.payload.restoreItems
          : Array.isArray(proposal.restore_items)
            ? proposal.restore_items
            : []),
        ...approvedRestoreItems,
      ];
      const remainingCount = this.countPayloadItems(remaining);
      await client.query(
        `UPDATE ${this.qualifiedTable(PROPOSAL_TABLE)}
         SET payload = $2::jsonb,
             status = CASE WHEN $3 = 0 THEN 'approved' ELSE 'pending' END,
             reviewed_by = $4, reviewed_at = now()
         WHERE id = $1`,
        [
          id,
          JSON.stringify({ ...remaining, restoreItems }),
          remainingCount,
          reviewedBy,
        ],
      );
      await client.query('COMMIT');
      transactionStarted = false;
      return { ok: true, remainingCount };
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async approve(idValue: string, reviewedBy: string): Promise<{ ok: true }> {
    const id = this.readId(idValue);
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      const result = await client.query<{
        place_id: string;
        payload: ProposalPayload;
        status: string;
        restore_items: ProposalRestoreItem[];
      }>(
        `SELECT place_id::text AS place_id, payload, status,
                CASE
                  WHEN payload ? 'restoreItems' THEN payload->'restoreItems'
                  ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
                END AS restore_items
         FROM ${this.qualifiedTable(PROPOSAL_TABLE)}
         AS proposal
         WHERE id = $1
         FOR UPDATE`,
        [id],
      );
      const proposal = result.rows[0];
      if (!proposal) throw new NotFoundException('Không tìm thấy đề xuất.');
      if (proposal.status !== 'pending') {
        throw new ConflictException('Đề xuất này đã được xử lý.');
      }
      const placeId = Number(proposal.place_id);
      if (!Number.isSafeInteger(placeId) || placeId < 1) {
        throw new BadRequestException(
          'Mã địa điểm trong đề xuất không hợp lệ.',
        );
      }
      if (proposal.payload.updates.length > 0) {
        await this.placeEditor.updateEditorInTransaction(client, placeId, {
          updates: proposal.payload.updates.map((update) =>
            this.toEditorUpdate(update),
          ),
        });
      }
      const insertedMediaIds = await this.applyMediaChanges(
        client,
        placeId,
        proposal.payload.mediaAdditions,
        proposal.payload.mediaRemovals,
      );
      const selections = this.getAllSelectionKeys(proposal.payload);
      const approvedRestoreItems = this.createRestoreItems(
        proposal.payload,
        proposal.payload,
        new Set(selections),
        insertedMediaIds,
      );
      const restoreItems = [
        ...(Array.isArray(proposal.payload.restoreItems)
          ? proposal.payload.restoreItems
          : Array.isArray(proposal.restore_items)
            ? proposal.restore_items
            : []),
        ...approvedRestoreItems,
      ];
      await client.query(
        `UPDATE ${this.qualifiedTable(PROPOSAL_TABLE)}
         SET status = 'approved', reviewed_by = $2, reviewed_at = now(),
             payload = jsonb_set(payload, '{restoreItems}', $3::jsonb, TRUE)
         WHERE id = $1`,
        [id, reviewedBy, JSON.stringify(restoreItems)],
      );
      await client.query('COMMIT');
      transactionStarted = false;
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return { ok: true };
  }

  async restoreSelected(
    idValue: string,
    selectionInput: unknown,
  ): Promise<{ ok: true; remainingCount: number }> {
    const id = this.readId(idValue);
    const client = await this.getPool().connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;
      const result = await client.query<{
        place_id: string;
        status: string;
        payload: ProposalPayload;
        restore_items: ProposalRestoreItem[];
      }>(
        `SELECT place_id::text AS place_id, status, payload,
                CASE
                  WHEN payload ? 'restoreItems' THEN payload->'restoreItems'
                  ELSE COALESCE(to_jsonb(proposal)->'restore_items', '[]'::jsonb)
                END AS restore_items
         FROM ${this.qualifiedTable(PROPOSAL_TABLE)}
         AS proposal
         WHERE id = $1
         FOR UPDATE`,
        [id],
      );
      const proposal = result.rows[0];
      if (!proposal) throw new NotFoundException('Không tìm thấy đề xuất.');
      if (proposal.status !== 'approved') {
        throw new ConflictException(
          'Chỉ có thể khôi phục đề xuất đã được duyệt.',
        );
      }

      const restoreItems = Array.isArray(proposal.payload.restoreItems)
        ? proposal.payload.restoreItems
        : Array.isArray(proposal.restore_items)
          ? proposal.restore_items
          : [];
      const selections = this.readRestoreSelections(
        selectionInput,
        restoreItems.length,
      );
      const selectedItems = restoreItems.filter((_, index) =>
        selections.has(index),
      );
      const remainingItems = restoreItems.filter(
        (_, index) => !selections.has(index),
      );
      const placeId = this.readPositiveInteger(
        proposal.place_id,
        'Mã địa điểm',
      );
      const updatesByRecord = new Map<
        string,
        { tableName: string; key: Record<string, unknown>; values: JsonRecord }
      >();
      const addUpdateValues = (
        tableName: string,
        key: Record<string, unknown>,
        values: JsonRecord,
      ) => {
        const keyValue = this.recordKey(tableName, key);
        const existing = updatesByRecord.get(keyValue);
        if (existing) Object.assign(existing.values, values);
        else updatesByRecord.set(keyValue, { tableName, key, values });
      };

      for (const item of [...selectedItems].reverse()) {
        if (item.kind === 'field') {
          addUpdateValues(item.tableName, item.key, {
            [item.fieldName]: item.originalValue,
          });
        } else if (item.kind === 'media-addition') {
          for (const update of item.sourceUpdates) {
            addUpdateValues(update.tableName, update.key, update.before);
          }
        }
      }
      if (updatesByRecord.size > 0) {
        await this.placeEditor.updateEditorInTransaction(client, placeId, {
          updates: [...updatesByRecord.values()],
        });
      }

      for (const item of selectedItems) {
        if (item.kind === 'media-addition') {
          const result = await client.query(
            `UPDATE ${this.qualifiedTable('media')}
             SET trang_thai = FALSE
             WHERE id = $1
               AND ma_thuc_the = $2::text
               AND doi_tuong_loai = 'thuc_the_diem_den'
               AND COALESCE(anh_360, FALSE) IS FALSE
               AND COALESCE(trang_thai, TRUE) IS TRUE`,
            [item.mediaId, placeId],
          );
          if (!result.rowCount) {
            throw new ConflictException(
              'Media đã thêm không còn ở trạng thái có thể khôi phục.',
            );
          }
        } else if (item.kind === 'media-removal') {
          const result = await client.query(
            `UPDATE ${this.qualifiedTable('media')}
             SET trang_thai = TRUE
             WHERE id = $1
               AND ma_thuc_the = $2::text
               AND doi_tuong_loai = 'thuc_the_diem_den'
               AND tieu_de IS NOT DISTINCT FROM $3
               AND duong_dan_file IS NOT DISTINCT FROM $4
               AND loai_media IS NOT DISTINCT FROM $5
               AND COALESCE(anh_360, FALSE) IS FALSE`,
            [
              item.mediaId,
              placeId,
              item.sourceTitle,
              item.sourceUrl,
              item.mediaType,
            ],
          );
          if (!result.rowCount) {
            throw new ConflictException(
              'Media đã gỡ không còn ở trạng thái có thể khôi phục.',
            );
          }
        }
      }

      await client.query(
        `UPDATE ${this.qualifiedTable(PROPOSAL_TABLE)}
         SET payload = jsonb_set(payload, '{restoreItems}', $2::jsonb, TRUE)
         WHERE id = $1`,
        [id, JSON.stringify(remainingItems)],
      );
      await client.query('COMMIT');
      transactionStarted = false;
      return { ok: true, remainingCount: remainingItems.length };
    } catch (error) {
      if (transactionStarted) await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async reject(
    idValue: string,
    reviewedBy: string,
    noteValue: unknown,
  ): Promise<{ ok: true }> {
    const id = this.readId(idValue);
    const note = this.readReviewNote(noteValue);
    const result = await this.getPool().query(
      `UPDATE ${this.qualifiedTable(PROPOSAL_TABLE)}
       SET status = 'rejected', reviewed_by = $2, reviewed_at = now(),
           review_note = $3
       WHERE id = $1 AND status = 'pending'`,
      [id, reviewedBy, note],
    );
    if (!result.rowCount) {
      const exists = await this.getPool().query(
        `SELECT id FROM ${this.qualifiedTable(PROPOSAL_TABLE)} WHERE id = $1`,
        [id],
      );
      if (!exists.rows[0])
        throw new NotFoundException('Không tìm thấy đề xuất.');
      throw new ConflictException('Đề xuất này đã được xử lý.');
    }
    return { ok: true };
  }

  private async validateEditorUpdates(
    placeId: number,
    updates: ProposalUpdate[],
  ): Promise<void> {
    if (!updates.length) return;
    const client = await this.getPool().connect();
    try {
      await client.query('BEGIN');
      await this.placeEditor.updateEditorInTransaction(client, placeId, {
        updates: updates.map(({ tableName, key, values }) => ({
          tableName,
          key,
          values,
        })),
      });
      await client.query('ROLLBACK');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private readRestoreSelections(
    input: unknown,
    itemCount: number,
  ): Set<number> {
    if (
      !Array.isArray(input) ||
      input.length === 0 ||
      input.length > 200 ||
      input.some(
        (value) =>
          !Number.isSafeInteger(value) ||
          Number(value) < 0 ||
          Number(value) >= itemCount,
      )
    ) {
      throw new BadRequestException(
        'Hãy chọn ít nhất một mục hợp lệ để khôi phục.',
      );
    }
    const selections = new Set(input as number[]);
    if (selections.size !== input.length) {
      throw new BadRequestException('Danh sách mục khôi phục bị trùng.');
    }
    return selections;
  }

  private getAllSelectionKeys(payload: ProposalPayload): string[] {
    const additionMediaIds = new Set(
      payload.mediaAdditions.map((addition) => addition.mediaId),
    );
    const selections = payload.updates.flatMap((update, updateIndex) =>
      Object.keys(update.values || {})
        .filter(
          () =>
            update.tableName !== 'media' ||
            !additionMediaIds.has(Number(update.key.id)),
        )
        .map((fieldName) => `u:${updateIndex}:${fieldName}`),
    );
    payload.mediaAdditions.forEach((_, index) => selections.push(`a:${index}`));
    payload.mediaRemovals.forEach((_, index) => selections.push(`r:${index}`));
    return selections;
  }

  private createRestoreItems(
    payload: ProposalPayload,
    selected: ProposalPayload,
    selections: Set<string>,
    insertedMediaIds: number[],
  ): ProposalRestoreItem[] {
    const insertedIdBySourceMediaId = new Map<number, number>();
    selected.mediaAdditions.forEach((addition, index) => {
      insertedIdBySourceMediaId.set(
        addition.mediaId,
        this.readPositiveInteger(insertedMediaIds[index], 'Mã media mới'),
      );
    });
    const selectedAdditionMediaIds = new Set(
      selected.mediaAdditions.map((addition) => addition.mediaId),
    );
    const restoreItems: ProposalRestoreItem[] = [];

    for (const selection of selections) {
      const fieldMatch = selection.match(/^u:(\d+):([a-zA-Z0-9_]+)$/u);
      if (fieldMatch) {
        const update = payload.updates[Number(fieldMatch[1])];
        const fieldName = fieldMatch[2]!;
        if (
          !update ||
          (update.tableName === 'media' &&
            selectedAdditionMediaIds.has(Number(update.key.id)))
        ) {
          continue;
        }
        restoreItems.push({
          kind: 'field',
          tableName: update.tableName,
          key: update.key,
          fieldName,
          label: update.labels?.[fieldName] || fieldName,
          originalValue: update.before[fieldName],
          approvedValue: update.values[fieldName],
          ...(update.tableName === 'media'
            ? {
                mediaType: String(
                  update.values.loai_media ||
                    update.before.loai_media ||
                    'image',
                ),
              }
            : {}),
        });
        continue;
      }

      const additionMatch = selection.match(/^a:(\d+)$/u);
      if (additionMatch) {
        const addition = payload.mediaAdditions[Number(additionMatch[1])];
        if (!addition) continue;
        const mediaId = insertedIdBySourceMediaId.get(addition.mediaId);
        if (!mediaId) {
          throw new BadRequestException(
            'Không lưu được mã media đã thêm để khôi phục.',
          );
        }
        const sourceTitle = `${SECTION_MEDIA_TITLE_PREFIX}${addition.sectionKey}:p${addition.paragraphIndex}] ${addition.sectionTitle}`;
        restoreItems.push({
          kind: 'media-addition',
          mediaId,
          sourceMediaId: addition.mediaId,
          sectionKey: addition.sectionKey,
          paragraphIndex: addition.paragraphIndex,
          sectionTitle: addition.sectionTitle,
          mediaType: addition.mediaType || '',
          previewUrl:
            addition.previewUrl ||
            addition.sourceUrl ||
            addition.sourceLocalUrl ||
            null,
          sourceTitle,
          sourceUrl: addition.sourceUrl || null,
          sourceLocalUrl: addition.sourceLocalUrl || null,
          sourceUpdates: selected.updates.filter(
            (update) =>
              update.tableName === 'media' &&
              Number(update.key.id) === addition.mediaId,
          ),
        });
        continue;
      }

      const removalMatch = selection.match(/^r:(\d+)$/u);
      if (removalMatch) {
        const removal = payload.mediaRemovals[Number(removalMatch[1])];
        if (!removal) continue;
        restoreItems.push({
          kind: 'media-removal',
          mediaId: removal.mediaId,
          ...(removal.sectionKey ? { sectionKey: removal.sectionKey } : {}),
          ...(removal.paragraphIndex !== undefined
            ? { paragraphIndex: removal.paragraphIndex }
            : {}),
          sectionTitle: removal.sectionTitle || '',
          mediaType: removal.mediaType || '',
          previewUrl: removal.previewUrl || removal.sourceUrl || null,
          sourceTitle: removal.sourceTitle || null,
          sourceUrl: removal.sourceUrl || null,
        });
      }
    }
    return restoreItems;
  }

  private readSelections(input: unknown): Set<string> {
    if (
      !Array.isArray(input) ||
      input.length === 0 ||
      input.length > 200 ||
      input.some(
        (value) =>
          typeof value !== 'string' ||
          !/^(?:u:\d+:[a-zA-Z0-9_]+|a:\d+|r:\d+)$/u.test(value),
      )
    ) {
      throw new BadRequestException(
        'Hãy chọn ít nhất một phần hợp lệ để duyệt.',
      );
    }
    const selections = new Set(input as string[]);
    if (selections.size !== input.length) {
      throw new BadRequestException('Danh sách phần được chọn bị trùng.');
    }
    return selections;
  }

  private partitionPayload(
    payload: ProposalPayload,
    selections: Set<string>,
  ): {
    selected: ProposalPayload;
    remaining: ProposalPayload;
  } {
    if (
      !payload ||
      !Array.isArray(payload.updates) ||
      !Array.isArray(payload.mediaAdditions) ||
      !Array.isArray(payload.mediaRemovals)
    ) {
      throw new BadRequestException('Nội dung đề xuất không hợp lệ.');
    }
    const consumed = new Set<string>();
    const selected: ProposalPayload = {
      updates: [],
      mediaAdditions: [],
      mediaRemovals: [],
    };
    const remaining: ProposalPayload = {
      updates: [],
      mediaAdditions: [],
      mediaRemovals: [],
    };
    const additionSelectionByMediaId = new Map<number, string>();
    payload.mediaAdditions.forEach((addition, index) => {
      additionSelectionByMediaId.set(addition.mediaId, `a:${index}`);
    });

    payload.updates.forEach((update, updateIndex) => {
      const selectedValues: Record<string, unknown> = {};
      const remainingValues: Record<string, unknown> = {};
      const selectedBefore: Record<string, unknown> = {};
      const remainingBefore: Record<string, unknown> = {};
      const selectedLabels: Record<string, string> = {};
      const remainingLabels: Record<string, string> = {};
      const linkedAdditionSelection =
        update.tableName === 'media'
          ? additionSelectionByMediaId.get(Number(update.key.id))
          : undefined;
      for (const [fieldName, value] of Object.entries(update.values || {})) {
        const selection =
          linkedAdditionSelection || `u:${updateIndex}:${fieldName}`;
        if (selections.has(selection)) {
          consumed.add(selection);
          selectedValues[fieldName] = value;
          selectedBefore[fieldName] = update.before?.[fieldName];
          if (update.labels?.[fieldName]) {
            selectedLabels[fieldName] = update.labels[fieldName]!;
          }
        } else {
          remainingValues[fieldName] = value;
          remainingBefore[fieldName] = update.before?.[fieldName];
          if (update.labels?.[fieldName]) {
            remainingLabels[fieldName] = update.labels[fieldName]!;
          }
        }
      }
      if (Object.keys(selectedValues).length > 0) {
        selected.updates.push({
          ...update,
          values: selectedValues,
          before: selectedBefore,
          labels: selectedLabels,
        });
      }
      if (Object.keys(remainingValues).length > 0) {
        remaining.updates.push({
          ...update,
          values: remainingValues,
          before: remainingBefore,
          labels: remainingLabels,
        });
      }
    });

    payload.mediaAdditions.forEach((addition, index) => {
      const selection = `a:${index}`;
      if (selections.has(selection)) {
        consumed.add(selection);
        selected.mediaAdditions.push(addition);
      } else {
        remaining.mediaAdditions.push(addition);
      }
    });
    payload.mediaRemovals.forEach((removal, index) => {
      const selection = `r:${index}`;
      if (selections.has(selection)) {
        consumed.add(selection);
        selected.mediaRemovals.push(removal);
      } else {
        remaining.mediaRemovals.push(removal);
      }
    });
    if (consumed.size !== selections.size) {
      throw new BadRequestException(
        'Một hoặc nhiều phần được chọn không còn trong đề xuất.',
      );
    }
    return { selected, remaining };
  }

  private countPayloadItems(payload: ProposalPayload): number {
    const linkedMediaIds = new Set(
      payload.mediaAdditions.map((addition) => addition.mediaId),
    );
    return (
      payload.updates.reduce(
        (count, update) =>
          count +
          (update.tableName === 'media' &&
          linkedMediaIds.has(Number(update.key.id))
            ? 0
            : Object.keys(update.values || {}).length),
        0,
      ) +
      payload.mediaAdditions.length +
      payload.mediaRemovals.length
    );
  }

  private toEditorUpdate(update: ProposalUpdate) {
    return {
      tableName: update.tableName,
      key: update.key,
      values: update.values,
    };
  }

  private sectionMediaMarker(title: string | null): {
    sectionKey: string;
    paragraphIndex: number;
  } | null {
    const match = title?.match(
      /^\[detail-section:([a-z0-9_-]+)(?::p([0-9]+))?\]/u,
    );
    if (!match) return null;
    return {
      sectionKey: match[1]!,
      paragraphIndex: Number(match[2] || 0),
    };
  }

  private async applyMediaChanges(
    client: import('pg').PoolClient,
    placeId: number,
    additions: ProposalMediaAddition[],
    removals: ProposalMediaRemoval[],
  ): Promise<number[]> {
    const insertedMediaIds: number[] = [];
    for (const addition of additions) {
      const result = await client.query<{ id: string }>(
        `INSERT INTO ${this.qualifiedTable('media')}
           (ma_thuc_the, doi_tuong_loai, loai_media, tieu_de,
            duong_dan_file, duong_dan_local, tieu_de_en, mo_ta, mo_ta_en,
            thumbnail, thu_tu_hien_thi, file_3d, so_diem_360, anh_360,
            vi_do, kinh_do, dinh_dang_file, kich_thuoc_file, trang_thai,
            nguoi_tao)
         SELECT source.ma_thuc_the, source.doi_tuong_loai, source.loai_media,
                $3, source.duong_dan_file, source.duong_dan_local,
                source.tieu_de_en, $4, source.mo_ta_en, source.thumbnail,
                source.thu_tu_hien_thi, source.file_3d, source.so_diem_360,
                FALSE, source.vi_do, source.kinh_do, source.dinh_dang_file,
                source.kich_thuoc_file, TRUE, source.nguoi_tao
         FROM ${this.qualifiedTable('media')} source
         WHERE source.id = $1
           AND source.ma_thuc_the = $2::text
           AND source.doi_tuong_loai = 'thuc_the_diem_den'
           AND source.loai_media IN ('image', 'video')
           AND COALESCE(source.trang_thai, TRUE)
           AND COALESCE(source.anh_360, FALSE) IS FALSE
           AND COALESCE(source.tieu_de, '') NOT LIKE $5
           AND source.duong_dan_file IS NOT DISTINCT FROM $6
           AND source.duong_dan_local IS NOT DISTINCT FROM $7
           AND source.loai_media = $8
         RETURNING id`,
        [
          addition.mediaId,
          placeId,
          `${SECTION_MEDIA_TITLE_PREFIX}${addition.sectionKey}:p${addition.paragraphIndex}] ${addition.sectionTitle}`,
          addition.sectionTitle,
          `${SECTION_MEDIA_TITLE_PREFIX}%`,
          addition.sourceUrl ?? null,
          addition.sourceLocalUrl ?? null,
          addition.mediaType,
        ],
      );
      if (!result.rowCount) {
        throw new ConflictException(
          'Một ảnh/video được chọn không còn khả dụng.',
        );
      }
      insertedMediaIds.push(
        this.readPositiveInteger(result.rows[0]?.id, 'Mã media mới'),
      );
    }
    for (const removal of removals) {
      const result = await client.query(
        `UPDATE ${this.qualifiedTable('media')}
         SET trang_thai = FALSE
         WHERE id = $1
           AND ma_thuc_the = $2::text
           AND doi_tuong_loai = 'thuc_the_diem_den'
           AND COALESCE(tieu_de, '') LIKE $3
           AND tieu_de IS NOT DISTINCT FROM $4
           AND duong_dan_file IS NOT DISTINCT FROM $5
           AND loai_media IS NOT DISTINCT FROM $6
           AND COALESCE(anh_360, FALSE) IS FALSE`,
        [
          removal.mediaId,
          placeId,
          `${SECTION_MEDIA_TITLE_PREFIX}%`,
          removal.sourceTitle ?? null,
          removal.sourceUrl ?? null,
          removal.mediaType,
        ],
      );
      if (!result.rowCount) {
        throw new ConflictException(
          'Một media cần gỡ không còn thuộc đoạn nội dung này.',
        );
      }
    }
    return insertedMediaIds;
  }

  private validateMediaChanges(
    payload: ProposalPayload,
    records: Map<string, EditorRecord>,
    placeId: number,
  ): {
    additions: ProposalMediaAddition[];
    removals: ProposalMediaRemoval[];
  } {
    const mediaRecords = new Map<number, EditorRecord>();
    for (const record of records.values()) {
      if (record.tableName !== 'media') continue;
      const mediaId = Number(record.key.id);
      if (Number.isSafeInteger(mediaId) && mediaId > 0)
        mediaRecords.set(mediaId, record);
    }
    for (const addition of payload.mediaAdditions) {
      const record = mediaRecords.get(addition.mediaId);
      const title = this.recordFieldValue(record, 'tieu_de');
      if (
        !record ||
        String(this.recordFieldValue(record, 'ma_thuc_the')) !==
          String(placeId) ||
        this.recordFieldValue(record, 'doi_tuong_loai') !==
          'thuc_the_diem_den' ||
        !['image', 'video'].includes(
          String(this.recordFieldValue(record, 'loai_media')),
        ) ||
        this.recordFieldValue(record, 'anh_360') === true ||
        this.recordFieldValue(record, 'trang_thai') === false ||
        (typeof title === 'string' &&
          title.startsWith(SECTION_MEDIA_TITLE_PREFIX)) ||
        !SECTION_KEY_PATTERN.test(addition.sectionKey) ||
        !Number.isSafeInteger(addition.paragraphIndex) ||
        addition.paragraphIndex < 0 ||
        !addition.sectionTitle.trim() ||
        addition.sectionTitle.length > 200
      ) {
        throw new BadRequestException(
          'Ảnh/video cần gắn vào đoạn không hợp lệ.',
        );
      }
    }
    for (const removal of payload.mediaRemovals) {
      const record = mediaRecords.get(removal.mediaId);
      const title = this.recordFieldValue(record, 'tieu_de');
      if (
        !record ||
        String(this.recordFieldValue(record, 'ma_thuc_the')) !==
          String(placeId) ||
        this.recordFieldValue(record, 'doi_tuong_loai') !==
          'thuc_the_diem_den' ||
        typeof title !== 'string' ||
        !title.startsWith(SECTION_MEDIA_TITLE_PREFIX)
      ) {
        throw new BadRequestException(
          'Media cần gỡ không thuộc đoạn nội dung.',
        );
      }
    }
    return {
      additions: payload.mediaAdditions.map((addition) => {
        const record = mediaRecords.get(addition.mediaId)!;
        return {
          ...addition,
          mediaType: this.stringFieldValue(record, 'loai_media') || '',
          previewUrl: this.mediaPreviewUrl(record),
          sourceUrl: this.stringFieldValue(record, 'duong_dan_file'),
          sourceLocalUrl: this.stringFieldValue(record, 'duong_dan_local'),
        };
      }),
      removals: payload.mediaRemovals.map((removal) => {
        const record = mediaRecords.get(removal.mediaId)!;
        const title = this.stringFieldValue(record, 'tieu_de');
        const marker = (title || '').match(
          /^\[detail-section:[a-z0-9_-]+(?::p[0-9]+)?\]\s*(.*)$/u,
        );
        const sectionMarker = this.sectionMediaMarker(title);
        return {
          ...removal,
          sectionTitle: marker?.[1] || '',
          ...(sectionMarker
            ? {
                sectionKey: sectionMarker.sectionKey,
                paragraphIndex: sectionMarker.paragraphIndex,
              }
            : {}),
          mediaType: this.stringFieldValue(record, 'loai_media') || '',
          previewUrl: this.mediaPreviewUrl(record),
          sourceTitle: this.stringFieldValue(record, 'tieu_de'),
          sourceUrl: this.stringFieldValue(record, 'duong_dan_file'),
        };
      }),
    };
  }

  private recordFieldValue(
    record: EditorRecord | undefined,
    name: string,
  ): unknown {
    return record?.fields.find((field) => field.name === name)?.value;
  }

  private mediaPreviewUrl(record: EditorRecord): string | null {
    const mediaType = this.recordFieldValue(record, 'loai_media');
    const value =
      mediaType === 'video'
        ? this.recordFieldValue(record, 'thumbnail') ||
          this.recordFieldValue(record, 'duong_dan_file')
        : this.recordFieldValue(record, 'duong_dan_file') ||
          this.recordFieldValue(record, 'duong_dan_local');
    return typeof value === 'string' ? value : null;
  }

  private withProposedMediaUpdates(
    additions: ProposalMediaAddition[],
    updates: ProposalUpdate[],
  ): ProposalMediaAddition[] {
    return additions.map((addition) => {
      const update = updates.find(
        (item) =>
          item.tableName === 'media' &&
          Number(item.key.id) === addition.mediaId,
      );
      if (!update) return addition;
      const hasMediaType = Object.hasOwn(update.values, 'loai_media');
      const hasSourceUrl = Object.hasOwn(update.values, 'duong_dan_file');
      const hasLocalUrl = Object.hasOwn(update.values, 'duong_dan_local');
      const mediaType = update.values.loai_media;
      const sourceUrl = update.values.duong_dan_file;
      const sourceLocalUrl = update.values.duong_dan_local;
      const effectiveSourceUrl = hasSourceUrl
        ? typeof sourceUrl === 'string'
          ? sourceUrl
          : null
        : addition.sourceUrl;
      const effectiveLocalUrl = hasLocalUrl
        ? typeof sourceLocalUrl === 'string'
          ? sourceLocalUrl
          : null
        : addition.sourceLocalUrl;
      const effectiveType =
        typeof mediaType === 'string' ? mediaType : addition.mediaType;
      const previewUrl =
        effectiveType === 'video'
          ? (Object.hasOwn(update.values, 'thumbnail')
              ? typeof update.values.thumbnail === 'string'
                ? update.values.thumbnail
                : null
              : addition.previewUrl) ||
            effectiveSourceUrl ||
            effectiveLocalUrl
          : effectiveSourceUrl || effectiveLocalUrl;
      return {
        ...addition,
        ...(hasMediaType ? { mediaType: effectiveType } : {}),
        ...(hasSourceUrl ? { sourceUrl: effectiveSourceUrl } : {}),
        ...(hasLocalUrl ? { sourceLocalUrl: effectiveLocalUrl } : {}),
        ...(hasSourceUrl || hasLocalUrl || hasMediaType ? { previewUrl } : {}),
      };
    });
  }

  private stringFieldValue(record: EditorRecord, name: string): string | null {
    const value = this.recordFieldValue(record, name);
    return typeof value === 'string' ? value : null;
  }

  private readPayload(input: unknown): ProposalPayload {
    const body = this.readObject(input, 'Dữ liệu đề xuất không hợp lệ.');
    const rawUpdates = body.updates ?? [];
    const rawAdditions = body.mediaAdditions ?? [];
    const rawRemovals = body.mediaRemovals ?? [];
    if (
      !Array.isArray(rawUpdates) ||
      !Array.isArray(rawAdditions) ||
      !Array.isArray(rawRemovals) ||
      rawUpdates.length > 100 ||
      rawAdditions.length > 50 ||
      rawRemovals.length > 50
    ) {
      throw new BadRequestException('Danh sách nội dung đề xuất không hợp lệ.');
    }
    const updates = rawUpdates.map((raw) => {
      const item = this.readObject(raw, 'Bản ghi chỉnh sửa không hợp lệ.');
      if (
        typeof item.tableName !== 'string' ||
        !EDITABLE_TABLES.has(item.tableName)
      ) {
        throw new BadRequestException('Bảng dữ liệu đề xuất không hợp lệ.');
      }
      const key = this.readObject(item.key, 'Khóa bản ghi không hợp lệ.');
      const values = this.readObject(
        item.values,
        'Giá trị chỉnh sửa không hợp lệ.',
      );
      if (Object.keys(values).length === 0) {
        throw new BadRequestException('Mỗi bản ghi cần có trường thay đổi.');
      }
      return { tableName: item.tableName, key, values, before: {} };
    });
    const mediaAdditions = rawAdditions.map((raw) => {
      const item = this.readObject(raw, 'Media đề xuất không hợp lệ.');
      return {
        mediaId: this.readPositiveInteger(item.mediaId, 'Mã media'),
        sectionKey: this.readString(item.sectionKey, 'Mục nội dung', 80),
        paragraphIndex: this.readNonNegativeInteger(
          item.paragraphIndex,
          'Số thứ tự đoạn',
        ),
        sectionTitle: this.readString(item.sectionTitle, 'Tiêu đề mục', 200),
      };
    });
    if (
      new Set(mediaAdditions.map((addition) => addition.mediaId)).size !==
      mediaAdditions.length
    ) {
      throw new BadRequestException(
        'Không thể đề xuất cùng một media ở nhiều vị trí trong một lần gửi.',
      );
    }
    const mediaRemovals = rawRemovals.map((raw) => {
      const item = this.readObject(raw, 'Media đề xuất không hợp lệ.');
      return { mediaId: this.readPositiveInteger(item.mediaId, 'Mã media') };
    });
    if (
      updates.length === 0 &&
      mediaAdditions.length === 0 &&
      mediaRemovals.length === 0
    ) {
      throw new BadRequestException(
        'Hãy thay đổi ít nhất một nội dung hoặc media.',
      );
    }
    return { updates, mediaAdditions, mediaRemovals };
  }

  private requireEditorPermission(manager: AreaManager): void {
    if (
      !manager.permissions.some((permission) =>
        ['content', 'places', 'media'].includes(permission),
      )
    ) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền chỉnh sửa nội dung hoặc media.',
      );
    }
  }

  private requireSubmissionPermissions(
    manager: AreaManager,
    payload: ProposalPayload,
  ): void {
    if (
      payload.updates.some((update) => update.tableName !== 'media') &&
      !manager.permissions.some((permission) =>
        ['content', 'places'].includes(permission),
      )
    ) {
      throw new ForbiddenException(
        'Bạn không được cấp quyền đề xuất nội dung.',
      );
    }
    if (
      (payload.mediaAdditions.length > 0 ||
        payload.mediaRemovals.length > 0 ||
        payload.updates.some((update) => update.tableName === 'media')) &&
      !manager.permissions.includes('media')
    ) {
      throw new ForbiddenException('Bạn không được cấp quyền đề xuất media.');
    }
  }

  private readStatus(value: string): 'pending' | 'approved' | 'rejected' {
    if (value !== 'pending' && value !== 'approved' && value !== 'rejected') {
      throw new BadRequestException('Trạng thái đề xuất không hợp lệ.');
    }
    return value;
  }

  private readReviewNote(value: unknown): string | null {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'string' || value.length > 1000) {
      throw new BadRequestException('Lý do từ chối không hợp lệ.');
    }
    return value.trim() || null;
  }

  private readId(value: string): number {
    return this.readPositiveInteger(value, 'Mã đề xuất');
  }

  private readPositiveInteger(value: unknown, label: string): number {
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 1) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return number;
  }

  private readNonNegativeInteger(value: unknown, label: string): number {
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < 0) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return number;
  }

  private readString(value: unknown, label: string, maxLength: number): string {
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      value.length > maxLength
    ) {
      throw new BadRequestException(`${label} không hợp lệ.`);
    }
    return value.trim();
  }

  private readObject(value: unknown, message: string): JsonRecord {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException(message);
    }
    return value as JsonRecord;
  }

  private recordKey(tableName: string, key: Record<string, unknown>): string {
    const entries: [string, unknown][] = Object.entries(key).map(
      ([name, value]) => [
        name,
        typeof value === 'number' ? String(value) : value,
      ],
    );
    return `${tableName}:${JSON.stringify(
      entries.sort(([left], [right]) => left.localeCompare(right)),
    )}`;
  }

  private valuesEqual(left: unknown, right: unknown): boolean {
    return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }

  private qualifiedTable(tableName: string): string {
    return `${this.quoteIdentifier(this.schemaName)}.${this.quoteIdentifier(tableName)}`;
  }

  private get schemaName(): string {
    return this.configService.get<string>('TEST_DB_SCHEMA') || 'public';
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho hàng đợi đề xuất nội dung.',
      );
    }
    this.pool ??= new Pool({
      host: this.configService.get<string>('DB_HOST') || 'localhost',
      port: Number(this.configService.get<string>('DB_PORT')) || 5432,
      user: this.configService.get<string>('DB_USERNAME') || 'postgres',
      password,
      database: this.configService.get<string>('DB_DATABASE') || 'du_lich_na',
    });
    return this.pool;
  }
}
