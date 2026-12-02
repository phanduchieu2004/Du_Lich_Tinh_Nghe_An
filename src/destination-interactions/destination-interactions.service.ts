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
  ratingCount: number;
  averageRating: number | null;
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
  ratingCount: number | string;
  averageRating: number | string | null;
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
           action.destination_source,
           action.destination_id,
           COUNT(*) FILTER (WHERE action.action = 'like') AS like_count,
           COUNT(*) FILTER (WHERE action.action = 'rating') AS rating_count,
           AVG(action.rating) FILTER (WHERE action.action = 'rating') AS average_rating,
           MAX(action.rating) FILTER (
             WHERE action.action = 'rating' AND action.user_id::text = $3
           ) AS user_rating,
           BOOL_OR(action.user_id::text = $3)
             FILTER (WHERE action.action = 'like') AS liked,
           BOOL_OR(action.user_id::text = $3)
             FILTER (WHERE action.action = 'pin') AS pinned
         FROM public.destination_user_actions AS action
         JOIN requested USING (destination_source, destination_id)
         GROUP BY action.destination_source, action.destination_id
       ),
       comment_stats AS (
         SELECT
           comment.destination_source,
           comment.destination_id,
           COUNT(*) AS comment_count
         FROM public.destination_comments AS comment
         JOIN requested USING (destination_source, destination_id)
         GROUP BY comment.destination_source, comment.destination_id
       )
       SELECT
         requested.destination_source AS source,
         requested.destination_id AS id,
         COALESCE(action_stats.like_count, 0)::integer AS "likeCount",
         COALESCE(comment_stats.comment_count, 0)::integer AS "commentCount",
         COALESCE(action_stats.rating_count, 0)::integer AS "ratingCount",
         action_stats.average_rating AS "averageRating",
         action_stats.user_rating AS "userRating",
         COALESCE(action_stats.liked, FALSE) AS liked,
         COALESCE(action_stats.pinned, FALSE) AS pinned
       FROM requested
       LEFT JOIN action_stats USING (destination_source, destination_id)
       LEFT JOIN comment_stats USING (destination_source, destination_id)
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
      ratingCount: Number(row.ratingCount),
      averageRating:
        row.averageRating === null ? null : Number(row.averageRating),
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
         SELECT comment_id
         FROM public.destination_comments
         WHERE destination_source = $1
           AND destination_id = $2
         ORDER BY created_at DESC, comment_id DESC
         LIMIT 50
       ),
       selected_comments AS (
         SELECT comment_id
         FROM recent_comments
         UNION
         SELECT comment.parent_comment_id
         FROM public.destination_comments AS comment
         JOIN recent_comments AS recent
           ON recent.comment_id = comment.comment_id
         WHERE comment.parent_comment_id IS NOT NULL
       )
       SELECT
         comment.comment_id::text AS id,
         comment.parent_comment_id::text AS parent_comment_id,
         account.full_name AS author,
         comment.content,
         comment.created_at
       FROM public.destination_comments AS comment
       JOIN selected_comments AS selected
         ON selected.comment_id = comment.comment_id
       JOIN public.users AS account ON account.id = comment.user_id
       ORDER BY comment.created_at DESC, comment.comment_id DESC`,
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
      `INSERT INTO public.destination_user_actions
         (user_id, destination_source, destination_id, action, rating)
       VALUES ($1, $2, $3, 'rating', $4)
       ON CONFLICT (user_id, destination_source, destination_id, action)
       DO UPDATE SET rating = EXCLUDED.rating`,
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
        `INSERT INTO public.destination_comments
           (user_id, destination_source, destination_id, content)
         VALUES ($1, $2, $3, $4)`,
        [userId, destination.source, destination.id, content],
      );
      return;
    }

    const result = await this.getPool().query(
      `INSERT INTO public.destination_comments
         (user_id, destination_source, destination_id, content, parent_comment_id)
       SELECT $1, $2, $3, $4, parent.comment_id
       FROM public.destination_comments AS parent
       WHERE parent.comment_id = $5::bigint
         AND parent.destination_source = $2
         AND parent.destination_id = $3
         AND parent.parent_comment_id IS NULL
       RETURNING comment_id`,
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
        `INSERT INTO public.destination_user_actions
           (user_id, destination_source, destination_id, action)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, destination_source, destination_id, action)
         DO NOTHING`,
        [userId, destination.source, destination.id, action],
      );
      return;
    }
    await this.getPool().query(
      `DELETE FROM public.destination_user_actions
       WHERE user_id = $1
         AND destination_source = $2
         AND destination_id = $3
         AND action = $4`,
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
