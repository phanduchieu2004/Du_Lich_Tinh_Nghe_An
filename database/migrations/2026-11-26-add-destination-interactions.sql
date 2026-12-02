-- Stores per-user likes, ratings, pinned destinations, and comments.
BEGIN;

CREATE TABLE public.destination_user_actions AS
SELECT
  id AS user_id,
  ''::text AS destination_source,
  ''::text AS destination_id,
  ''::text AS action,
  NULL::smallint AS rating,
  NOW() AS created_at
FROM public.users
WITH NO DATA;

ALTER TABLE public.destination_user_actions
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN destination_source SET NOT NULL,
  ALTER COLUMN destination_id SET NOT NULL,
  ALTER COLUMN action SET NOT NULL,
  ALTER COLUMN created_at SET DEFAULT NOW();

ALTER TABLE public.destination_user_actions
  ADD CONSTRAINT destination_user_actions_pkey
    PRIMARY KEY (user_id, destination_source, destination_id, action),
  ADD CONSTRAINT destination_user_actions_user_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT destination_user_actions_action_check
    CHECK (action IN ('like', 'pin', 'rating')),
  ADD CONSTRAINT destination_user_actions_rating_check
    CHECK (
      (action = 'rating' AND rating BETWEEN 1 AND 5)
      OR (action IN ('like', 'pin') AND rating IS NULL)
    ),
  ADD CONSTRAINT destination_user_actions_identity_check
    CHECK (
      char_length(destination_source) BETWEEN 1 AND 50
      AND char_length(destination_id) BETWEEN 1 AND 200
    );

CREATE INDEX destination_user_actions_destination_idx
  ON public.destination_user_actions
    (destination_source, destination_id, action);

CREATE TABLE public.destination_comments AS
SELECT
  id AS user_id,
  ''::text AS destination_source,
  ''::text AS destination_id,
  ''::text AS content,
  NOW() AS created_at
FROM public.users
WITH NO DATA;

ALTER TABLE public.destination_comments
  ADD COLUMN comment_id bigint GENERATED ALWAYS AS IDENTITY,
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN destination_source SET NOT NULL,
  ALTER COLUMN destination_id SET NOT NULL,
  ALTER COLUMN content SET NOT NULL,
  ALTER COLUMN created_at SET DEFAULT NOW();

ALTER TABLE public.destination_comments
  ADD CONSTRAINT destination_comments_pkey PRIMARY KEY (comment_id),
  ADD CONSTRAINT destination_comments_user_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT destination_comments_content_check
    CHECK (char_length(content) BETWEEN 1 AND 1000),
  ADD CONSTRAINT destination_comments_identity_check
    CHECK (
      char_length(destination_source) BETWEEN 1 AND 50
      AND char_length(destination_id) BETWEEN 1 AND 200
    );

CREATE INDEX destination_comments_destination_created_idx
  ON public.destination_comments
    (destination_source, destination_id, created_at DESC, comment_id DESC);

COMMIT;
