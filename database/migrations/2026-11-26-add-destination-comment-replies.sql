BEGIN;

ALTER TABLE public.destination_comments
  ADD COLUMN parent_comment_id bigint,
  ADD CONSTRAINT destination_comments_parent_fkey
    FOREIGN KEY (parent_comment_id)
    REFERENCES public.destination_comments(comment_id)
    ON DELETE CASCADE;

CREATE INDEX destination_comments_parent_idx
  ON public.destination_comments (parent_comment_id)
  WHERE parent_comment_id IS NOT NULL;

COMMIT;
