import {
  BadRequestException,
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

export interface DestinationIdentity {
  source: string;
  id: string;
}

export interface DestinationInteractionStats extends DestinationIdentity {
  likeCount: number;
  commentCount: number;
  visitCount: number;
  ratingCount: number;
  averageRating: number | null;
  visited: boolean;
  userRating: number | null;
  liked: boolean;
  pinned: boolean;
}

export interface DestinationComment {
  id: string;
  parentCommentId: string | null;
  author: string;
  content: string;
  createdAt: Date;
}

interface DestinationStatsRow {
  source: string;
  id: string;
  likeCount: number | string;
  commentCount: number | string;
  visitCount: number | string;
  ratingCount: number | string;
  averageRating: number | string | null;
  visited: boolean | null;
  userRating: number | null;
  liked: boolean | null;
  pinned: boolean | null;
}

@Injectable()
export class DestinationInteractionsService implements OnModuleDestroy {
  private pool: Pool | undefined;

  constructor(private readonly configService: ConfigService) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool?.end();
  }

  async getStats(
    destinations: DestinationIdentity[],
    userId: string | null,
  ): Promise<DestinationInteractionStats[]> {
    const uniqueDestinations = [
      ...new Map(
        destinations.map((destination) => [
          this.identityKey(destination),
          destination,
        ]),
      ).values(),
    ];
    if (uniqueDestinations.length === 0) return [];

    const result = await this.getPool().query<DestinationStatsRow>(
      `WITH requested AS (
         SELECT *
         FROM unnest($1::text[], $2::text[]) AS requested(destination_source, destination_id)
       ),
       action_stats AS (
         SELECT
           action.nguon_diem_den AS destination_source,
           action.ma_diem_den AS destination_id,
           COUNT(*) FILTER (WHERE action.loai_tuong_tac = 'like') AS like_count,
           COUNT(*) FILTER (WHERE action.loai_tuong_tac = 'rating') AS rating_count,
      //  
           AVG(action.so_sao) FILTER (WHERE action.loai_tuong_tac = 'rating') AS average_rating,
           MAX(action.so_sao) FILTER (
             WHERE action.loai_tuong_tac = 'rating' AND action.nguoi_dung_id::text = $3
           ) AS user_rating,
           BOOL_OR(action.nguoi_dung_id::text = $3)
             FILTER (WHERE action.loai_tuong_tac = 'like') AS liked,
           BOOL_OR(action.nguoi_dung_id::text = $3)
             FILTER (WHERE action.loai_tuong_tac = 'pin') AS pinned
         FROM public.tuong_tac_diem_den AS action
         JOIN requested
           ON requested.destination_source = action.nguon_diem_den
          AND requested.destination_id = action.ma_diem_den
         GROUP BY action.nguon_diem_den, action.ma_diem_den
       ),
       comment_stats AS (
         SELECT
           comment.nguon_diem_den AS destination_source,
           comment.ma_diem_den AS destination_id,
           COUNT(*) AS comment_count
         FROM public.binh_luan_diem_den AS comment
         JOIN requested
           ON requested.destination_source = comment.nguon_diem_den
          AND requested.destination_id = comment.ma_diem_den
         GROUP BY comment.nguon_diem_den, comment.ma_diem_den
       ),
       visit_stats AS (
         SELECT
           visit.nguon_diem_den AS destination_source,
           visit.ma_diem_den AS destination_id,
             COUNT(*) AS visit_count,
             BOOL_OR(visit.nguoi_dung_id::text = $3) AS visited
         FROM public.luot_tham_quan AS visit
         JOIN requested
           ON requested.destination_source = visit.nguon_diem_den
          AND requested.destination_id = visit.ma_diem_den
         GROUP BY visit.nguon_diem_den, visit.ma_diem_den
       )
       SELECT
         requested.destination_source AS source,
         requested.destination_id AS id,
         COALESCE(action_stats.like_count, 0)::integer AS "likeCount",
         COALESCE(comment_stats.comment_count, 0)::integer AS "commentCount",
         COALESCE(visit_stats.visit_count, 0)::integer AS "visitCount",
         COALESCE(visit_stats.visited, FALSE) AS visited,
         COALESCE(action_stats.rating_count, 0)::integer AS "ratingCount",
         action_stats.average_rating AS "averageRating",
         action_stats.user_rating AS "userRating",
         COALESCE(action_stats.liked, FALSE) AS liked,
         COALESCE(action_stats.pinned, FALSE) AS pinned
       FROM requested
       LEFT JOIN action_stats USING (destination_source, destination_id)
       LEFT JOIN comment_stats USING (destination_source, destination_id)
       LEFT JOIN visit_stats USING (destination_source, destination_id)
       ORDER BY requested.destination_source, requested.destination_id`,
      [
        uniqueDestinations.map((destination) => destination.source),
        uniqueDestinations.map((destination) => destination.id),
        userId,
      ],
    );

    return result.rows.map((row) => ({
      source: row.source,
      id: row.id,
      likeCount: Number(row.likeCount),
      commentCount: Number(row.commentCount),
      visitCount: Number(row.visitCount),
      ratingCount: Number(row.ratingCount),
      averageRating:
        row.averageRating === null ? null : Number(row.averageRating),
      visited: row.visited ?? false,
      userRating: row.userRating === null ? null : Number(row.userRating),
      liked: row.liked ?? false,
      pinned: row.pinned ?? false,
    }));
  }

  async getComments(
    destination: DestinationIdentity,
  ): Promise<DestinationComment[]> {
    const result = await this.getPool().query<{
      id: string;
      parent_comment_id: string | null;
      author: string;
      content: string;
      created_at: Date;
    }>(
      `WITH recent_comments AS (
         SELECT ma_binh_luan
         FROM public.binh_luan_diem_den
         WHERE nguon_diem_den = $1
           AND ma_diem_den = $2
         ORDER BY thoi_gian_tao DESC, ma_binh_luan DESC
         LIMIT 50
       ),
       selected_comments AS (
         SELECT ma_binh_luan
         FROM recent_comments
         UNION
         SELECT comment.ma_binh_luan_cha
         FROM public.binh_luan_diem_den AS comment
         JOIN recent_comments AS recent
           ON recent.ma_binh_luan = comment.ma_binh_luan
         WHERE comment.ma_binh_luan_cha IS NOT NULL
       )
       SELECT
         comment.ma_binh_luan::text AS id,
         comment.ma_binh_luan_cha::text AS parent_comment_id,
         account.full_name AS author,
         comment.noi_dung AS content,
         comment.thoi_gian_tao AS created_at
       FROM public.binh_luan_diem_den AS comment
       JOIN selected_comments AS selected
         ON selected.ma_binh_luan = comment.ma_binh_luan
       JOIN public.users AS account ON account.id = comment.nguoi_dung_id
       ORDER BY comment.thoi_gian_tao DESC, comment.ma_binh_luan DESC`,
      [destination.source, destination.id],
    );
    return result.rows.map((row) => ({
      id: row.id,
      parentCommentId: row.parent_comment_id,
      author: row.author,
      content: row.content,
      createdAt: row.created_at,
    }));
  }

  async setLike(
    userId: string,
    destination: DestinationIdentity,
    liked: boolean,
  ): Promise<void> {
    await this.setFlag(userId, destination, 'like', liked);
  }

  async setPin(
    userId: string,
    destination: DestinationIdentity,
    pinned: boolean,
  ): Promise<void> {
    await this.setFlag(userId, destination, 'pin', pinned);
  }

  async setRating(
    userId: string,
    destination: DestinationIdentity,
    rating: number,
  ): Promise<void> {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Đánh giá phải từ 1 đến 5 sao.');
    }
    await this.getPool().query(
      `INSERT INTO public.tuong_tac_diem_den
         (nguoi_dung_id, nguon_diem_den, ma_diem_den, loai_tuong_tac, so_sao)
       VALUES ($1, $2, $3, 'rating', $4)
       ON CONFLICT (nguoi_dung_id, nguon_diem_den, ma_diem_den, loai_tuong_tac)
       DO UPDATE SET so_sao = EXCLUDED.so_sao`,
      [userId, destination.source, destination.id, rating],
    );
  }

  async addComment(
    userId: string,
    destination: DestinationIdentity,
    contentInput: unknown,
    parentCommentId: string | null,
  ): Promise<void> {
    if (typeof contentInput !== 'string') {
      throw new BadRequestException('Nội dung bình luận không hợp lệ.');
    }
    const content = contentInput.trim();
    if (!content || content.length > 1000) {
      throw new BadRequestException('Bình luận phải có từ 1 đến 1000 ký tự.');
    }
    if (parentCommentId === null) {
      await this.getPool().query(
        `INSERT INTO public.binh_luan_diem_den
           (nguoi_dung_id, nguon_diem_den, ma_diem_den, noi_dung)
         VALUES ($1, $2, $3, $4)`,
        [userId, destination.source, destination.id, content],
      );
      return;
    }

    const result = await this.getPool().query(
      `INSERT INTO public.binh_luan_diem_den
         (nguoi_dung_id, nguon_diem_den, ma_diem_den, noi_dung, ma_binh_luan_cha)
       SELECT $1, $2, $3, $4, parent.ma_binh_luan
       FROM public.binh_luan_diem_den AS parent
       WHERE parent.ma_binh_luan = $5::bigint
         AND parent.nguon_diem_den = $2
         AND parent.ma_diem_den = $3
         AND parent.ma_binh_luan_cha IS NULL
       RETURNING ma_binh_luan`,
      [userId, destination.source, destination.id, content, parentCommentId],
    );
    if (result.rowCount !== 1) {
      throw new BadRequestException(
        'Không tìm thấy bình luận gốc để phản hồi.',
      );
    }
  }

  private async setFlag(
    userId: string,
    destination: DestinationIdentity,
    action: 'like' | 'pin',
    enabled: boolean,
  ): Promise<void> {
    if (enabled) {
      await this.getPool().query(
        `INSERT INTO public.tuong_tac_diem_den
           (nguoi_dung_id, nguon_diem_den, ma_diem_den, loai_tuong_tac)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (nguoi_dung_id, nguon_diem_den, ma_diem_den, loai_tuong_tac)
         DO NOTHING`,
        [userId, destination.source, destination.id, action],
      );
      return;
    }
    await this.getPool().query(
      `DELETE FROM public.tuong_tac_diem_den
       WHERE nguoi_dung_id = $1
         AND nguon_diem_den = $2
         AND ma_diem_den = $3
         AND loai_tuong_tac = $4`,
      [userId, destination.source, destination.id, action],
    );
  }

  private identityKey(destination: DestinationIdentity): string {
    return JSON.stringify([destination.source, destination.id]);
  }

  private getPool(): Pool {
    const password = this.configService.get<string>('DB_PASSWORD');
    if (!password) {
      throw new ServiceUnavailableException(
        'Chưa cấu hình DB_PASSWORD cho tương tác điểm đến.',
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
